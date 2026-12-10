import * as THREE from 'three';
import { mk3DChannelMat, put3DText } from './text-3d.js';
import { mkOfficialLogoMat, mountLogoFlushOnRing, mountLogoOnFrame } from './official-logos.js';
import { createGroundGrammar } from './ground-grammar.js';
import {
  putMiteredBasePlinth,
  putRecessedFacadeRing,
  buildLouveredMepYard,
} from './tectonic-grammar.js';

/**
 * Photo-Verified Architectural & Urban Corridor Reconstruction:
 * JL. TOMANG RAYA CORRIDOR (Simpang Susun Tomang -> JPO Halte Tomang Raya / Gedung Mandala)
 *
 * Epistemic Verification Summary:
 * - VERIFIED via Street-View & Archival Photos + Google Maps Satellite:
 *   1) Kredivo Operations Office / Gedung FinAccel (w121716559, No. 1): 3F chamfered-corner matte-grey ACP
 *      massing, recessed orange/teal ground floor, low-poly cyan/blue/orange window graphics, inset metal
 *      hipped roof, conblock east/front car lot, motorcycle flank, & west-side green/purple Tennis Court.
 *   2) PermataBank KCP Tomang Raya (w521178707 + w521178708, No. 3-5): 4F white/silver ACP & lime-green fascia.
 *   3) XO Suki & Low-Rise Pitched-Roof Culinary/Commercial Block (w121716544 & w521178706, No. 5A-7):
 *      2-3F overhanging dark-brown/terracotta hipped roofs matching satellite & JNE street-view left flank.
 *   4) JNE Express Head Office Campus (No. 9-11):
 *      - w521178705 (No. 9A Sorting & Logistics Hub): wide-span light-silver standing-seam logistics hall,
 *        deep loading canopy, JNE pylon totem, fleet of white-navy-red JNE box/blind vans & courier motorbikes.
 *      - w521178704 (No. 9B JNE Learning Center): 4F slanted dark-charcoal trapezoidal portal frame, sky-blue
 *        curtain wall, recessed L3 glass-railed terrace, & yellow 3D "LEARNING CENTER" lettering.
 *      - w156926485 (No. 11 Kantor Pusat JNE Express): 7F silver-white ACP & sky-blue glass tower with 3
 *        sculpted origami diagonal silver ACP upper fin bays, rooftop white sign-housing with official JNE
 *        logo + 3D extruded "JNE EXPRESS" & red swoosh, slanted dark-anthracite lobby portico with angled
 *        white 3D JNE plaque, & iconic sculpted silver "Gunungan Wayang" conical monument out front!
 *   5) Optik Melawai Flagship Ruko Tomang (w521162584, No. 15): 4F ivory classical commercial building with
 *      crimson-red & white Optik Melawai showroom fascia, official round emblem, & forecourt parking.
 *   6) Gedung Mayora / PT Mayora Indah Tbk Head Office (w121716539, No. 21-23): 9F modernist corporate tower
 *      with alternating silver-white & charcoal-grey stepped ACP spandrel bands, twin vertical facade notches,
 *      red Mayora crown emblem, black granite podium with "Bank MAYORA" storefront, arched stainless-and-glass
 *      entry canopy, "GEDUNG MAYORA" stone monument wall, bonsai topiaries, boom gate & flagpoles.
 *   7) PT Halim Sakti Pratama (w500586567, No. 4): 4F neo-classical white ceramic-tile facade with 4 fluted
 *      pilasters, curved right-hand ribbon-window corner bay, projecting white cornice, curved "PT. HALIM SAKTI"
 *      entry portico, manicured green front hedge wall & red fire hydrant.
 *   8) JNE Tomang 6 Flagship 24h Counter (w497108668, No. 6): 3F JNE navy-red-white storefront, covered
 *      customer/kurir drop-off canopy, Western Union accent badge, JNE totem, kurir motorbikes & blind vans.
 *   9) Kanwil DJP Jakarta Barat (w122160004 + w122159896, No. 16-18): 7F stepped-crown square tower + 5F east
 *      wing in light-silver ACP & luminous aqua-teal ribbon glass, wide Kemenkeu/DJP porte-cochere, polished
 *      black granite "KANTOR WILAYAH DJP JAKARTA BARAT" monument sign with official Kemenkeu emblem, & row of
 *      Royal Palms along a stone planter wall.
 *  10) JAGAT Office Building / JOB (w156915063, No. 28, Sindhu Hadiprana & Studio Sa_e): 10F asymmetrical
 *      interlocking blue curtain-wall & vertical concrete brise-soleil fin volumes with landscaped setback
 *      terraces, warm-lit recessed lobby, steel-glass canopy, & giant freestanding 3D "JAGAT" ground letters.
 */
export function initTomangRayaCorridor(ctx) {
  const {
    LMK, REC, ROADS, TEC, archGlassPBR, archSolidPBR, box, centroid, cyl, edges, ext,
    getB, lbGlow, matAndesite, matSolar, matTerra, matWhiteClean,
    patch, rep, stoneLM, w1Bronze, w1Champ, w1Green, w1PO, w1SkyGlass, woodLM,
  } = ctx;
  const {
    frame, safeInset, recessedBayGrid, tectonicCanopy, tris, hollowParapet,
  } = ctx.LK;
  const {
    dominantWallAngle, safeRoofBox, roofAssembly, perimeterHipRoof,
    groundedPorteCochere, monumentPylon, offsetRing, polyEdges,
  } = TEC;
  const gg = createGroundGrammar(ctx);
  const addDet = (id, fn) => { const b = getB(id); if (b) fn(b); };

  /* Corridor directional unit normals:
     Jl. Tomang Raya runs SW (-3450, -510) -> NE (-2950, -810), tangent (+0.857, -0.515).
     - North-West buildings face SE toward road: (+0.515, +0.857)
     - South-East buildings face NW toward road: (-0.515, -0.857) */
  const N_FACE_DX =  0.515, N_FACE_DZ =  0.857;
  const S_FACE_DX = -0.515, S_FACE_DZ = -0.857;
  const CORR_ANG  = Math.atan2(-0.515, 0.857); // ~ -0.541 rad along Jl. Tomang Raya

  ctx.CUSTOM_STERILE_RECTS = ctx.CUSTOM_STERILE_RECTS || [];
  ctx.CUSTOM_STERILE_RECTS.push(
    [-3512, -3340, -624, -512], // Full Zone A: KPP Pratama + Wisma 101 / PT Pupuk + Tennis Court + RW 01 + Kredivo + Permata
    [-3338, -3208, -652, -568], // JNE Express Hub, Learning Center & Tomang 11 HQ Campus
    [-3218, -3122, -718, -630], // Optik Melawai + Gedung Mayora HQ forecourt
    [-3342, -3285, -528, -482], // PT Halim Sakti No. 4 + JNE Tomang 6 forecourt
    [-3232, -3162, -592, -532], // Kanwil DJP Jakarta Barat campus
    [-3078, -3012, -708, -646], // JAGAT Office Building (JOB) arrival court
    [-3405, -3348, -472, -415]  // KPP Pratama Palmerah
  );

  /* =========================================================================
     0) SHARED GEOMETRY, WALL-ALIGNED EDGE SELECTION & ROAD-CLEARANCE HELPERS
     ========================================================================= */
  const outNormal = (e, cx, cz) => {
    const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
    let nx = e.n[0], nz = e.n[1];
    if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
    return [nx, nz];
  };

  const pickBestEdge = (ring, cx, cz, targetDx, targetDz, minLen = 5.0) => {
    const es = edges(ring, minLen);
    if (!es.length) return null;
    const tl = Math.hypot(targetDx, targetDz) || 1;
    const tx = targetDx / tl, tz = targetDz / tl;
    let best = es[0], bestScore = -1e9;
    for (const e of es) {
      const [nx, nz] = outNormal(e, cx, cz);
      const score = (nx * tx + nz * tz) * 100 + e.l * 0.30;
      if (score > bestScore) { bestScore = score; best = e; }
    }
    const [nx, nz] = outNormal(best, cx, cz);
    const ang = Math.atan2(best.t[1], best.t[0]);
    const fE = frame(best.a[0], best.a[1], ang);
    const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
    const mx = (best.a[0] + best.b[0]) * 0.5, mz = (best.a[1] + best.b[1]) * 0.5;
    /* Outward-facing local frame centered at edge midpoint: u along wall, +v strictly outward toward street! */
    const fMidOut = frame(mx, mz, sOut > 0 ? ang : ang + Math.PI);
    return { e: best, nx, nz, fE, fMidOut, sOut, mx, mz, l: best.l, fr: fE, outS: sOut };
  };

  const zRoads = (ROADS || []).filter(rd => {
    const pts = rd.pl?.p;
    return pts && pts.some(p => p[0] > -3560 && p[0] < -2900 && p[1] > -870 && p[1] < -380);
  });
  const zBldgs = (REC?.b || []).filter(b => b._bb && b._bb[2] > -3540 && b._bb[0] < -2910 && b._bb[3] > -860 && b._bb[1] < -400);

  const distToAnyRoad = (x, z) => {
    let md = 1e9;
    for (const rd of zRoads) {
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

  const isInsideAnyBuilding = (x, z, pad = 1.6) => {
    for (const b of zBldgs) {
      const bb = b._bb;
      if (x > bb[0] - pad && x < bb[2] + pad && z > bb[1] - pad && z < bb[3] + pad) return true;
    }
    return false;
  };

  /* Sightline clearance anchors: keep boulevard tree trunks/crowns >= 8.2m clear of hero portals,
     3D ground wordmarks, Gunungan Wayang, and flagship storefront fascias (trees frame flanks instead!) */
  const heroSightlines = [];
  const registerSightline = (wx, wz, rad = 8.2) => { heroSightlines.push([wx, wz, rad]); };
  const hDet = (a, b) => {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  /* Measure safe forecourt depth outward from `pick` before hitting road curb (`margin` m clear of asphalt) */
  const safeForecourtDepth = (pick, maxD = 16.0, margin = 2.4) => {
    if (!pick) return 0;
    for (let d = 2.0; d <= maxD; d += 0.8) {
      for (const du of [-pick.l * 0.32, 0, pick.l * 0.32]) {
        const [px, pz] = pick.fMidOut.P(du, d);
        if (distToAnyRoad(px, pz) < margin) return Math.max(0, d - 0.9);
      }
    }
    return maxD;
  };

  /* =========================================================================
     1) REGIONAL PBR MATERIALS, OFFICIAL LOGOS & 3D CHANNEL LETTERING
        (Zero extra literal `patch()` keys — reuses shared PBR/logo shaders!)
     ========================================================================= */
  const matJneNavy     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x132f70, roughness: 0.34, metalness: 0.22 }), 'trJneNavy', { scale: 0.32, wetK: 0.16 });
  const matJneRed      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd92329, roughness: 0.30, metalness: 0.18 }), 'trJneRed', { scale: 0.32, wetK: 0.16 });
  const matDjpTealGls  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1d7076, roughness: 0.06, metalness: 0.24, ...w1PO }), 'trDjpTealG', { floorH: 3.5, bayW: 2.0, envBoost: 1.98, nightLit: 1.24 });
  const matDjpTrimTeal = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x268991, roughness: 0.36, metalness: 0.22 }), 'trDjpTrim', { scale: 0.34, wetK: 0.16 });
  const matTomSkyGls   = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x18466c, roughness: 0.06, metalness: 0.22, ...w1PO }), 'trTomSkyG', { floorH: 3.6, bayW: 2.0, envBoost: 1.92, nightLit: 1.25 });
  const matJagatGls    = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x164c78, roughness: 0.05, metalness: 0.25, ...w1PO }), 'trJagatG',  { floorH: 3.5, bayW: 1.8, envBoost: 2.05, nightLit: 1.32 });
  const matTomBronzeG  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x262420, roughness: 0.08, metalness: 0.22, ...w1PO }), 'trTomBrzG', { floorH: 3.5, bayW: 2.0, envBoost: 1.75, nightLit: 1.20 });
  const matSilverAcp   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd4dae2, roughness: 0.28, metalness: 0.46 }), 'trSilvAcp', { scale: 0.32, wetK: 0.16 });
  const matCoolGreyAcp = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9aa2ac, roughness: 0.36, metalness: 0.34 }), 'trCoolAcp', { scale: 0.32, wetK: 0.16 });
  const matCharcAcp    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x42474f, roughness: 0.38, metalness: 0.32 }), 'trCharAcp', { scale: 0.32, wetK: 0.18 });
  const matBlackGran   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: 0.22, metalness: 0.28 }), 'trBlkGran', { scale: 0.28, wetK: 0.16 });
  const matDarkMull    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x252a32, roughness: 0.50, metalness: 0.26 }), 'trDrkMull', { scale: 0.36, wetK: 0.20 });
  const matCreamStone  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe8e0cf, roughness: 0.48, metalness: 0.04 }), 'trCreamSt', { scale: 0.32, wetK: 0.20 });
  const matIvoryClass  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xf1e8d4, roughness: 0.46, metalness: 0.04 }), 'trIvoryCl', { scale: 0.30, wetK: 0.18 });
  const matMayoraRed   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc22026, roughness: 0.32, metalness: 0.18 }), 'trMayoraR', { scale: 0.32, wetK: 0.18 });
  const matMelawaiRed  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb62025, roughness: 0.32, metalness: 0.16 }), 'trMelawR',  { scale: 0.32, wetK: 0.18 });
  const matMandiriNavy = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x0c346e, roughness: 0.36, metalness: 0.24 }), 'trMandiriN', { scale: 0.34, wetK: 0.18 });
  const matPermataGrn  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x74be3b, roughness: 0.34, metalness: 0.16 }), 'trPermGrn', { scale: 0.34, wetK: 0.16 });
  const matKredivoOrg  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe56b22, roughness: 0.40, metalness: 0.12 }), 'trKredOrg', { scale: 0.34, wetK: 0.18 });
  const matKredivoCyn  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1ba2dc, roughness: 0.34, metalness: 0.18 }), 'trKredCyn', { scale: 0.34, wetK: 0.16 });
  const matDarkBrownRf = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4b382e, roughness: 0.68, metalness: 0.08 }), 'trDkBrnRf', { scale: 0.42, wetK: 0.22 });
  const matLightMetalRf= archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd8d5cc, roughness: 0.46, metalness: 0.36 }), 'trLtMetRf', { scale: 0.38, wetK: 0.16 });
  const matBikeGreen   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2c8653, roughness: 0.72, metalness: 0.04 }), 'trBikeGrn', { scale: 0.44, wetK: 0.24 });
  const matCourtGreen  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2e7a4c, roughness: 0.66, metalness: 0.04 }), 'trCrtGrn',  { scale: 0.40, wetK: 0.22 });
  const matCourtPurple = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x49466e, roughness: 0.64, metalness: 0.05 }), 'trCrtPrp',  { scale: 0.40, wetK: 0.22 });
  const matHedgeGreen  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2d6428, roughness: 0.84, metalness: 0.02 }), 'trHdgGrn',  { scale: 0.60, wetK: 0.22 });
  const matEmeraldDome = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1f724a, roughness: 0.34, metalness: 0.24 }), 'trEmrDom',  { scale: 0.32, wetK: 0.16 });
  const matGalvSteel   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb6bec8, roughness: 0.26, metalness: 0.72 }), 'trGalvStl', { scale: 0.26, wetK: 0.12 });
  const matWayangSilv  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd6dce4, roughness: 0.20, metalness: 0.82 }), 'trWygSlv',  { scale: 0.22, wetK: 0.10 });
  const matCarWht      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xf0f2f6, roughness: 0.26, metalness: 0.30 }), 'trCarWht',  { scale: 0.30, wetK: 0.16 });
  const matCarSilv     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xbec5ce, roughness: 0.26, metalness: 0.50 }), 'trCarSlv',  { scale: 0.30, wetK: 0.16 });
  const matCarBlk      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x20242a, roughness: 0.24, metalness: 0.44 }), 'trCarBlk',  { scale: 0.30, wetK: 0.16 });

  /* True 3D Extruded Channel Lettering Materials (strictly capped to 4 shared shader keys) */
  const mat3DWht = mk3DChannelMat(patch, rep, 'tr3DWht', 0xf6f8fc, 'vec3(1.10, 1.12, 1.16)', { roughness: 0.20, metalness: 0.18, dayGlow: 0.12, nightGlow: 0.98 });
  const mat3DNvy = mk3DChannelMat(patch, rep, 'tr3DNvy', 0x143378, 'vec3(0.52, 0.76, 1.20)', { roughness: 0.22, metalness: 0.24, dayGlow: 0.08, nightGlow: 0.90 });
  const mat3DRed = mk3DChannelMat(patch, rep, 'tr3DRed', 0xdc2428, 'vec3(1.22, 0.26, 0.24)', { roughness: 0.22, metalness: 0.20, dayGlow: 0.10, nightGlow: 0.98 });
  const mat3DGld = mk3DChannelMat(patch, rep, 'tr3DGld', 0xf4bd18, 'vec3(1.20, 0.94, 0.22)', { roughness: 0.22, metalness: 0.28, dayGlow: 0.14, nightGlow: 0.98 });

  /* Official Brand Logo Materials (`public/logos/`) */
  const logoJneFascia = mkOfficialLogoMat(ctx, 'jne', {
    mode: 'fascia', bg: '#f7f8fa', accent: '#d92329', padX: 0.10, padY: 0.12, wPx: 1024, hPx: 440, nightGain: 1.35,
  });
  const logoJneCutout = mkOfficialLogoMat(ctx, 'jne', {
    mode: 'cutout', padX: 0.04, padY: 0.06, wPx: 1024, hPx: 420, nightGain: 1.35,
  });
  const logoOptikMelawai = mkOfficialLogoMat(ctx, 'optik-melawai', {
    mode: 'badge-text', bg: '#b62025', fg: '#ffffff', title: 'OPTIK MELAWAI', sub: 'KACAMATA & SOFTLENS',
    badgeFrac: 0.26, padX: 0.05, padY: 0.10, wPx: 1024, hPx: 280, nightGain: 1.28,
  });
  const logoKemenkeuDjp = mkOfficialLogoMat(ctx, 'kemenkeu', {
    mode: 'badge-text', bg: '#161a20', fg: '#f4f6fa', accent: '#eab308',
    title: 'KANTOR WILAYAH DJP', sub: 'JAKARTA BARAT · KEMENKEU RI',
    badgeFrac: 0.24, padX: 0.06, padY: 0.12, wPx: 1024, hPx: 320, nightGain: 1.25,
  });
  const logoMandiri = mkOfficialLogoMat(ctx, 'mandiri', {
    mode: 'fascia', bg: '#0c346e', accent: '#f4bd18', invertDarkToWhite: true, invertNavyToWhite: true,
    padX: 0.14, padY: 0.16, wPx: 768, hPx: 240, nightGain: 1.28,
  });
  const logoSmbc = mkOfficialLogoMat(ctx, 'smbc', {
    mode: 'fascia', bg: '#f5f7f5', accent: '#2c7a3f', padX: 0.14, padY: 0.16, wPx: 768, hPx: 240, nightGain: 1.22,
  });

  /* =========================================================================
     2) GROUNDED VEHICLES, JNE FLEET, WAYANG MONUMENT & 3D SIGNAGE HELPERS
     ========================================================================= */
  const putJneBoxVan = (wx, wz, yaw, isBlindVan = false) => {
    if (distToAnyRoad(wx, wz) < 1.9) return;
    const fv = frame(wx, wz, yaw);
    if (isBlindVan) {
      /* Authentic Daihatsu Gran Max JNE Blind Van (white body + navy lower stripe + red swoosh!) */
      LMK.put(matCarWht,   box(fv, 0.0, 0, 0.24, 4.05, 1.46, 1.68), -1);
      LMK.put(matJneNavy,  box(fv, 0.0, 0, 0.28, 4.08, 0.36, 1.71), -1);
      LMK.put(matJneRed,   box(fv, -0.35, 0, 1.18, 2.85, 0.18, 1.72), -1);
      LMK.put(matTomSkyGls,box(fv, 1.48, 0, 0.96, 0.82, 0.52, 1.54), -1);
      LMK.put(lbGlow,      box(fv, 2.02, 0, 0.56, 0.06, 0.14, 1.38), -1);
    } else {
      /* Isuzu Elf / Mitsubishi Colt Diesel 4-6 Wheel JNE Logistics Box Truck */
      LMK.put(matCarWht,   box(fv, 1.55, 0, 0.28, 1.62, 1.52, 1.88), -1);
      LMK.put(matTomSkyGls,box(fv, 2.30, 0, 1.05, 0.14, 0.58, 1.68), -1);
      LMK.put(matCarWht,   box(fv, -0.85, 0, 0.44, 3.10, 1.90, 1.98), -1);
      LMK.put(matJneNavy,  box(fv, -0.85, 0, 0.46, 3.14, 0.48, 2.01), -1);
      LMK.put(matJneRed,   box(fv, -0.85, 0, 1.78, 3.14, 0.24, 2.01), -1);
      LMK.put(lbGlow,      box(fv, 2.36, 0, 0.58, 0.06, 0.16, 1.48), -1);
    }
    for (const du of [-1.35, 1.32]) for (const dv of [-0.78, 0.78]) {
      LMK.put(matAndesite, box(fv, du, dv, 0.0, 0.54, 0.44, 0.22), -1);
    }
  };

  const putCar = (wx, wz, yaw, bodyM = matCarSilv) => {
    if (distToAnyRoad(wx, wz) < 1.8) return;
    const fc = frame(wx, wz, yaw);
    LMK.put(bodyM,       box(fc, 0, 0, 0.24, 4.25, 0.64, 1.80), -1);
    LMK.put(matDarkMull, box(fc, -0.15, 0, 0.88, 2.30, 0.52, 1.52), -1);
    LMK.put(bodyM,       box(fc, -0.15, 0, 1.40, 2.05, 0.08, 1.44), -1);
    for (const du of [-1.25, 1.25]) for (const dv of [-0.82, 0.82]) {
      LMK.put(matAndesite, box(fc, du, dv, 0.0, 0.52, 0.42, 0.20), -1);
    }
  };

  const putMoto = (wx, wz, yaw, colM = matCarBlk, withCourierBag = false) => {
    if (distToAnyRoad(wx, wz) < 1.4) return;
    const fm = frame(wx, wz, yaw);
    LMK.put(matAndesite, box(fm, -0.55, 0, 0.14, 0.42, 0.42, 0.14), -1);
    LMK.put(matAndesite, box(fm,  0.55, 0, 0.14, 0.42, 0.42, 0.14), -1);
    LMK.put(colM,        box(fm,  0.04, 0, 0.40, 1.15, 0.34, 0.34), -1);
    LMK.put(matDarkMull, box(fm, -0.20, 0, 0.72, 0.62, 0.14, 0.28), -1);
    if (withCourierBag) {
      /* Red/navy JNE saddlebag ("obrok" kurir) across rear seat */
      LMK.put(matJneRed, box(fm, -0.36, 0, 0.56, 0.46, 0.42, 0.68), -1);
    }
  };

  const putFlagpoles = (wx, wz, yaw, count = 2) => {
    const ff = frame(wx, wz, yaw);
    for (let i = 0; i < count; i++) {
      const du = (i - (count - 1) * 0.5) * 2.2;
      const [fx, fz] = ff.P(du, 0);
      if (distToAnyRoad(fx, fz) < 1.6) continue;
      LMK.put(matAndesite,  cyl(fx, fz, -0.15, 0.45, 0.28, 0.24, 8), -1);
      LMK.put(matGalvSteel, cyl(fx, fz,  0.30, 8.40, 0.08, 0.05, 8), -1);
      LMK.put(matJneRed,    box(ff, du + 0.52, 0, 8.00, 1.05, 0.34, 0.04), -1);
      LMK.put(matWhiteClean,box(ff, du + 0.52, 0, 7.66, 1.05, 0.34, 0.04), -1);
    }
  };

  const putGuardPost = (wx, wz, yaw, accM = matJneNavy) => {
    if (distToAnyRoad(wx, wz) < 1.8) return;
    const fg = frame(wx, wz, yaw);
    LMK.put(matAndesite,  box(fg, 0, 0, -0.15, 2.5, 0.35, 2.2), -1);
    LMK.put(matWhiteClean,box(fg, 0, 0,  0.20, 2.2, 1.00, 1.9), -1);
    LMK.put(matTomSkyGls, box(fg, 0, 0,  1.20, 2.1, 1.08, 1.8), -1);
    LMK.put(accM,         box(fg, 0, 0,  2.28, 2.45, 0.32, 2.15), -1);
  };

  const putBonsaiTopiary = (wx, wz, y0 = 0.08, sc = 1.0) => {
    if (distToAnyRoad(wx, wz) < 1.4) return;
    LMK.put(woodLM,        cyl(wx, wz, y0, 0.95 * sc, 0.14 * sc, 0.09 * sc, 6), -1);
    LMK.put(matHedgeGreen, cyl(wx, wz, y0 + 0.85 * sc, 0.46 * sc, 0.85 * sc, 0.62 * sc, 10), -1);
    LMK.put(matHedgeGreen, cyl(wx + 0.32 * sc, wz - 0.18 * sc, y0 + 0.62 * sc, 0.36 * sc, 0.58 * sc, 0.42 * sc, 8), -1);
    LMK.put(matHedgeGreen, cyl(wx - 0.30 * sc, wz + 0.20 * sc, y0 + 0.56 * sc, 0.34 * sc, 0.54 * sc, 0.38 * sc, 8), -1);
  };

  /* Extrude custom 2D shape oriented cleanly to outward normal `(nx, nz)` */
  const putExtrudedEmblem = (mat, shapes, wx, y0, wz, nx, nz, depth, scale = 1.0, fid = -1) => {
    const arr = Array.isArray(shapes) ? shapes : [shapes];
    const g = new THREE.ExtrudeGeometry(arr, {
      depth, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.025, bevelSegments: 1, curveSegments: 10,
    });
    g.scale(scale, scale, 1);
    g.rotateY(Math.atan2(nx, nz));
    g.translate(wx, y0, wz);
    LMK.put(mat, (g.index ? g.toNonIndexed() : g), fid);
  };

  /* True 3D JNE Express Architectural Emblem:
     Bold italic Navy `JNE` + curved crimson-red speed tail piercing behind/across `JNE` + Navy `EXPRESS` sub-line!
     Matches `jne_logo_1024.png` & `jne_hq_wayang.jpg` 1:1 in real 3D relief! */
  const emit3DJneSignAssembly = (wx, yMid, wz, nx, nz, scaleH = 1.65, fid = -1, withPlaque = true) => {
    const yaw = Math.atan2(nx, nz);
    const frP = frame(wx, wz, -yaw);
    const wTot = scaleH * 3.35, hTot = scaleH * 1.48;
    if (withPlaque) {
      /* Slanted crisp white architectural trapezoid/plaque backing (`jne_hq_wayang.jpg`!) */
      const pl = new THREE.Shape();
      const hw = wTot * 0.54, hh = hTot * 0.52, sk = hTot * 0.18;
      pl.moveTo(-hw - sk * 0.4, -hh);
      pl.lineTo( hw - sk * 0.4, -hh);
      pl.lineTo( hw + sk * 0.6,  hh);
      pl.lineTo(-hw + sk * 0.6,  hh);
      pl.closePath();
      putExtrudedEmblem(matDarkMull, pl, wx - nx * 0.14, yMid, wz - nz * 0.14, nx, nz, 0.14, 1.04, fid);
      putExtrudedEmblem(matWhiteClean, pl, wx, yMid, wz, nx, nz, 0.12, 1.0, fid);
    }
    /* Signature curved red speed-tail arc sweeping from bottom-left tail tip up-right across J-N-E! */
    const sw = new THREE.Shape();
    sw.moveTo(-wTot * 0.50, -scaleH * 0.34);
    sw.quadraticCurveTo(-wTot * 0.05, scaleH * 0.08, wTot * 0.48, scaleH * 0.16);
    sw.lineTo(wTot * 0.45, -scaleH * 0.08);
    sw.quadraticCurveTo(-wTot * 0.06, -scaleH * 0.10, -wTot * 0.50, -scaleH * 0.34);
    sw.closePath();
    const dFront = withPlaque ? 0.13 : 0.02;
    putExtrudedEmblem(mat3DRed, sw, wx + nx * dFront, yMid, wz + nz * dFront, nx, nz, 0.14, 1.0, fid);
    /* Bold italic 3D Navy "JNE" standing proud in front of the red swoosh */
    put3DText(
      LMK, mat3DNvy, 'JNE',
      wx + nx * (dFront + 0.11), yMid - scaleH * 0.28, wz + nz * (dFront + 0.11),
      nx, nz, scaleH * 0.82, 0.24, fid, 0.08, 0.14, { italic: 0.20 }
    );
    /* Right-aligned "EXPRESS" sub-caption below E (`jne_logo_1024.png`!) */
    const [ex, ez] = frP.P(wTot * 0.18, dFront + 0.08);
    put3DText(
      LMK, mat3DNvy, 'EXPRESS',
      ex, yMid - scaleH * 0.60, ez,
      nx, nz, scaleH * 0.22, 0.14, fid, 0.12, 0.08, { italic: 0.16 }
    );
  };

  /* Roadside Illuminated JNE Totem Pylon (grounded plinth -> navy steel column -> white/red JNE head) */
  const putJnePylonTotem = (wx, wz, nx, nz) => {
    if (distToAnyRoad(wx, wz) < 1.8) return;
    const yaw = Math.atan2(nx, nz);
    const fp = frame(wx, wz, -yaw);
    LMK.put(matAndesite,   box(fp, 0, 0, -0.15, 1.85, 0.48, 0.95), -1);
    LMK.put(matJneNavy,    box(fp, 0, 0,  0.33, 1.38, 3.85, 0.46), -1);
    LMK.put(matJneRed,     box(fp, 0, 0,  4.18, 1.46, 0.26, 0.50), -1);
    LMK.put(matWhiteClean, box(fp, 0, 0,  4.44, 1.56, 1.45, 0.52), -1);
    LMK.put(matJneNavy,    box(fp, 0, 0,  5.89, 1.62, 0.22, 0.56), -1);
    mountLogoOnFrame(ctx, fp, 0,  0.28, 5.16, 1.38, 0.62, 0,        logoJneCutout, { label: 'jneTotemF' });
    mountLogoOnFrame(ctx, fp, 0, -0.28, 5.16, 1.38, 0.62, Math.PI,  logoJneCutout, { label: 'jneTotemB' });
  };

  /* Sculpted Silver "Gunungan Wayang" Monument in front of Kantor Pusat JNE Tomang 11 (`jne_hq_wayang.jpg`!) */
  const putJneGununganWayangMonument = (wx, wz, nx, nz) => {
    if (distToAnyRoad(wx, wz) < 1.8) return;
    const yaw = Math.atan2(nx, nz);
    const fw = frame(wx, wz, -yaw);
    /* 1) Polished black granite circular/octagonal stepped base plinth */
    LMK.put(matBlackGran, cyl(wx, wz, -0.15, 0.62, 1.68, 1.58, 12), -1);
    /* 2) Brushed stainless-steel conical pedestal ("kerucut" with handprint relief rings) */
    LMK.put(matWayangSilv, cyl(wx, wz, 0.47, 1.28, 1.36, 0.42, 16), -1);
    LMK.put(matWayangSilv, cyl(wx, wz, 1.75, 0.36, 0.26, 0.22, 10), -1);
    /* 3) Iconic 3.4m Javanese Gunungan (Kayon) leaf-blade silhouette extruded in gleaming silver! */
    const gun = new THREE.Shape();
    gun.moveTo(0.0, 0.0);
    gun.lineTo(0.68, 0.14);
    gun.quadraticCurveTo(1.18, 0.65, 1.02, 1.38);
    gun.quadraticCurveTo(0.76, 2.28, 0.0, 3.45);
    gun.quadraticCurveTo(-0.76, 2.28, -1.02, 1.38);
    gun.quadraticCurveTo(-1.18, 0.65, -0.68, 0.14);
    gun.closePath();
    putExtrudedEmblem(matWayangSilv, gun, wx - nx * 0.11, 2.10, wz - nz * 0.11, nx, nz, 0.22, 1.0, -1);
    /* Tiny gold-embossed JNE crest on the upper Gunungan face */
    LMK.put(mat3DGld, box(fw, 0, 0.15, 4.15, 0.44, 0.18, 0.06), -1);
  };

  /* Clean Architectural Fascia Text Helper (neutral dark/stone carrier, ZERO neon roof borders!) */
  const mountCleanFasciaText = (pick, mat, text, yMid, charH, depth, fid, opts = {}) => {
    if (!pick) return;
    const { nx, nz, mx, mz, e } = pick;
    const carrier = opts.carrierMat || matDarkMull;
    const off = opts.off ?? 0.14;
    const railLen = Math.min(e.l * 0.80, Math.max(charH * text.length * 0.80, 4.4));
    const fRail = frame(mx + nx * (off - 0.06), mz + nz * (off - 0.06), Math.atan2(e.t[1], e.t[0]));
    if (opts.plaque) {
      LMK.put(carrier, box(fRail, 0, 0, yMid - 0.22, railLen + 0.6, charH + 0.48, 0.22), fid);
    } else {
      LMK.put(carrier, box(fRail, 0, 0, yMid + charH * 0.20, railLen, 0.12, 0.16), fid);
      LMK.put(carrier, box(fRail, 0, 0, yMid + charH * 0.78, railLen, 0.12, 0.16), fid);
    }
    put3DText(LMK, mat, text, mx + nx * off, yMid, mz + nz * off, nx, nz, charH, depth, fid, opts.track ?? 0.12, 0.10, opts);
  };

  /* Helper: Varied Tectonic Jakarta Commercial / Bank Shophouse (ZERO crooked roof boxes, ZERO garish rims!) */
  const buildCorridorCommercial = ({ r, fid, ring, scaleR, cx, cz }, cfg) => {
    const H = cfg.H ?? Math.max(10.8, r.h || 12.0);
    const wallM = cfg.wallM || matCreamStone;
    const glassM = cfg.glassM || matTomSkyGls;
    const mullM = cfg.mullM || matDarkMull;
    const trimM = cfg.trimM || matSilverAcp;
    const bayPitch = cfg.bayPitch || 4.4;
    const floorH = cfg.floorH || 3.5;
    const faceDx = cfg.frontDx ?? N_FACE_DX;
    const faceDz = cfg.frontDz ?? N_FACE_DZ;

    LMK.put(matAndesite, ext([scaleR(ring, 1.012)], -0.15, 0.82), fid);
    LMK.put(wallM,       ext([safeInset(ring, 0.10)], 0.82, H - 0.45), fid);

    for (const e of edges(ring, 4.5)) {
      const [nx, nz] = outNormal(e, cx, cz);
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      const isFront = (nx * faceDx + nz * faceDz) > 0.55;
      const cols = Math.max(2, Math.floor((e.l - 1.2) / bayPitch));
      const floors = Math.max(1, Math.floor((H - 4.3) / floorH));
      /* Ground-floor recessed storefront glazing (>= 0.62 m recess!) */
      if (isFront || e.l > 11.0) {
        recessedBayGrid(LMK, fE, {
          u0: 0.7, u1: e.l - 0.7, y0: 0.82, y1: 4.15, vFace: 0, outDir: sOut,
          cols: Math.max(2, Math.floor((e.l - 1.4) / 4.8)), floors: 1, pierW: 0.56, spandrelH: 0.48,
          recessD: 0.66, wallMat: wallM, glassMat: glassM, fid,
        });
      }
      if (floors >= 1 && H > 7.2) {
        recessedBayGrid(LMK, fE, {
          u0: 0.7, u1: e.l - 0.7, y0: 4.25, y1: H - 0.85, vFace: 0, outDir: sOut,
          cols, floors, pierW: cfg.pierW ?? 0.52, spandrelH: cfg.spandrelH ?? 0.82,
          recessD: 0.52, wallMat: wallM, glassMat: glassM, fid,
        });
      }
      if (cfg.fins && isFront) {
        const nF = Math.max(3, Math.floor(e.l / 3.2));
        for (let k = 1; k < nF; k++) {
          LMK.put(trimM, box(fE, (k / nF) * e.l, sOut * 0.20, 4.25, 0.16, H - 5.1, 0.38), fid);
        }
      }
    }

    /* Tectonic Roof: EITHER overhanging tropical hipped roof OR wall-aligned flat parapet (`safeRoofBox`!) */
    if (cfg.roofKind === 'hip') {
      roofAssembly(ring, H - 0.35, fid, {
        kind: 'hip_eaves',
        matParapet: wallM,
        matCoping: trimM,
        matRoofTile: cfg.roofTileM || matTerra,
        matWood: woodLM,
        eaveOverhang: cfg.eaveOverhang ?? 0.95,
        ridgeRise: cfg.ridgeRise ?? 3.2,
      });
    } else {
      roofAssembly(ring, H - 0.45, fid, {
        kind: 'flat_parapet',
        matParapet: wallM,
        matCoping: trimM,
        matDeck: mullM,
        matMech: matSilverAcp,
        matLouver: mullM,
        parapetH: 1.05,
        parapetT: 0.50,
        withPenthouse: H >= 12.5,
        penthouseH: 2.0,
      });
    }

    const front = pickBestEdge(ring, cx, cz, faceDx, faceDz, 4.5);
    if (front && cfg.fasciaMat) {
      /* Storefront L1/L2 architectural fascia band strictly on the street-facing elevation */
      LMK.put(cfg.fasciaMat, box(front.fMidOut, 0, 0.18, 3.85, front.l * 0.92, 0.92, 0.32), fid);
    }
    if (front && front.l >= 7.5 && cfg.canopy !== false) {
      tectonicCanopy(LMK, front.fE, {
        uMid: front.l * 0.5, vWall: 0, outDir: front.sOut, yCanopy: 3.95,
        width: Math.min(front.l * 0.58, 10.5), depth: 2.8, thick: 0.30,
        support: cfg.canopySupport || 'tie-rods', yAnchor: Math.min(H - 1.0, 6.2), nSupports: 3,
        fasciaMat: cfg.fasciaMat || trimM, soffitMat: mullM, glassMat: w1SkyGlass, steelMat: matGalvSteel, fid,
      });
    }

    /* Ground-to-building paved commercial forecourt apron */
    const fcD = safeForecourtDepth(front, cfg.maxForecourtD ?? 13.5, 2.2);
    if (front && fcD >= 4.2) {
      gg.composeCommercialForecourt(front.fMidOut, {
        len: Math.max(8.0, front.l * 0.96),
        depth: fcD,
        pedDepth: Math.min(4.2, fcD * 0.38),
        parkingBays: fcD >= 8.5 && front.l >= 16,
        bollards: front.l >= 14,
        planters: cfg.planters !== false && front.l >= 18,
        fid,
      });
    }
    return { H, front, fcD };
  };

  /* =========================================================================
     3) NORTH-WEST SIDE OF JL. TOMANG RAYA (SW -> NE, ODD NUMBERS No. 1 -> 27)
     ========================================================================= */

  /* 3A & 3B) w521178709: PT PUPUK INDONESIA LOGISTIK / WISMA 101 (West Half) + LAPANGAN TENIS TOMANG (East Half)
         VERIFIED 1:1 via 2026 Google Maps Satellite (`zoneA_sat.png`) & Mar 2019 Jl. Gelong Baru Selatan Street View (`step_48.png`):
         - West half: 3F white/silver modernist office building (`Wisma 101 / PT Pupuk Indonesia Logistik`) with deep recessed
           blue-grey ribbon windows, overhanging white entry portico, closed parapet + louvered MEP penthouse, & paved SW car park!
         - East half: Real blue-and-green ITF hardcourt tennis court enclosed by concrete perimeter wall + tall dark-green mesh
           fence, 4 floodlight masts, & terracotta-roofed north viewing pavilion! ZERO bare dirt patches! */
  addDet('w521178709', ({ fid, ring, cx, cz }) => {
    const wAng = dominantWallAngle(ring);
    let fBlk = frame(cx, cz, wAng);
    let uv = ring.map(([x, z]) => [(x - cx) * fBlk.u[0] + (z - cz) * fBlk.u[1], (x - cx) * fBlk.v[0] + (z - cz) * fBlk.v[1]]);
    // Orient local +u toward NE (along Jl. Tomang Raya, u dot (+0.85, -0.52) > 0) and +v toward SE (front road side)
    if (fBlk.u[0] * 0.85 + fBlk.u[1] * -0.52 < 0) fBlk = frame(cx, cz, wAng + Math.PI);
    uv = ring.map(([x, z]) => [(x - cx) * fBlk.u[0] + (z - cz) * fBlk.u[1], (x - cx) * fBlk.v[0] + (z - cz) * fBlk.v[1]]);
    const uMin = Math.min(...uv.map(p => p[0])), uMax = Math.max(...uv.map(p => p[0]));
    const vMin = Math.min(...uv.map(p => p[1])), vMax = Math.max(...uv.map(p => p[1]));
    const spanU = uMax - uMin, spanV = vMax - vMin;

    /* 1) Full cohesive parcel base (embedded -0.18 m into terrain, strict non-coplanar Z-tiers!) */
    LMK.put(gg.matDriveAsphalt, ext([offsetRing(ring, 2.2)], -0.18, 0.055), fid);
    LMK.put(gg.matPavingBlock, box(fBlk, 0, vMax - 2.6, -0.16, spanU + 3.2, 0.255, 5.2), fid);
    LMK.put(gg.matGraniteCurb, box(fBlk, 0, vMax + 0.2, -0.16, spanU + 3.4, 0.36, 0.28), fid);

    /* 2) WEST HALF (`u < -0.5`): PT PUPUK INDONESIA LOGISTIK / WISMA 101 (3F articulated modernist office, H = 11.4 m!) */
    const offU = uMin + spanU * 0.26, offV = vMin + spanV * 0.44;
    const offW = Math.min(13.8, spanU * 0.46), offD = Math.min(19.5, spanV * 0.62), H101 = 11.4;
    LMK.put(matAndesite,    box(fBlk, offU, offV, -0.15, offW + 0.55, 0.65, offD + 0.55), fid);
    /* Deeply recessed glazed core (`-0.46 m` behind structural wall plane) + horizontal floor spandrel bands */
    LMK.put(matTomSkyGls,   box(fBlk, offU, offV,  0.50, offW - 0.88, H101 - 0.65, offD - 0.88), fid);
    for (const fy of [0.50, 3.85, 7.20, 10.45]) {
      const sh = fy > 9.5 ? 0.95 : 1.08;
      LMK.put(matCreamStone, box(fBlk, offU, offV, fy, offW, sh, offD), fid);
      LMK.put(matSilverAcp,  box(fBlk, offU, offV, fy + sh - 0.14, offW + 0.34, 0.22, offD + 0.34), fid);
    }
    /* Perimeter vertical precast piers on all 4 elevations framing deep window reveals */
    for (let ku = -2; ku <= 2; ku++) {
      const pu = offU + ku * (offW * 0.24);
      const pw = Math.abs(ku) === 2 ? 0.88 : 0.44;
      LMK.put(matWhiteClean, box(fBlk, pu, offV + offD * 0.5 - 0.18, 0.50, pw, H101 - 0.50, 0.58), fid);
      LMK.put(matWhiteClean, box(fBlk, pu, offV - offD * 0.5 + 0.18, 0.50, pw, H101 - 0.50, 0.58), fid);
    }
    for (let kv = -2; kv <= 2; kv++) {
      const pv = offV + kv * (offD * 0.23);
      LMK.put(matWhiteClean, box(fBlk, offU + offW * 0.5 - 0.18, pv, 0.50, 0.58, H101 - 0.50, 0.48), fid);
      LMK.put(matWhiteClean, box(fBlk, offU - offW * 0.5 + 0.18, pv, 0.50, 0.58, H101 - 0.50, 0.48), fid);
    }
    /* True 4-sided HOLLOW parapet + recessed dark waterproof deck + louvered MEP yard + skylight + satellite dish (`step_48.png`!) */
    const pT = 0.52, pH = 0.92;
    LMK.put(matDarkMull,   box(fBlk, offU, offV, H101 - 0.22, offW - pT * 1.4, 0.26, offD - pT * 1.4), fid);
    for (const sv of [-1, 1]) {
      LMK.put(matWhiteClean, box(fBlk, offU, offV + sv * (offD * 0.5 - pT * 0.5), H101 - 0.05, offW + 0.12, pH, pT), fid);
      LMK.put(matSilverAcp,  box(fBlk, offU, offV + sv * (offD * 0.5 - pT * 0.5), H101 + pH - 0.06, offW + 0.30, 0.14, pT + 0.16), fid);
    }
    for (const su of [-1, 1]) {
      LMK.put(matWhiteClean, box(fBlk, offU + su * (offW * 0.5 - pT * 0.5), offV, H101 - 0.05, pT, pH, offD - pT * 1.8), fid);
      LMK.put(matSilverAcp,  box(fBlk, offU + su * (offW * 0.5 - pT * 0.5), offV, H101 + pH - 0.06, pT + 0.16, 0.14, offD - pT * 1.6), fid);
    }
    buildLouveredMepYard(LMK, ctx.LK, fBlk, {
      u: offU - offW * 0.12, v: offV - offD * 0.16, yRoof: H101 + 0.04,
      w: Math.min(6.4, offW * 0.52), d: Math.min(5.6, offD * 0.34), h: 2.05, nFans: 2, withDucts: false,
    }, {
      pad: matAndesite, screen: matCoolGreyAcp, dark: matDarkMull, pipe: matGalvSteel,
    }, fid);
    /* Framed rooftop atrium skylight & white parabolic VSAT satellite dish (`step_48.png`) */
    LMK.put(matDarkMull,  box(fBlk, offU + offW * 0.16, offV + offD * 0.22, H101 + 0.04, 3.2, 0.32, 3.4), fid);
    LMK.put(matTomSkyGls, box(fBlk, offU + offW * 0.16, offV + offD * 0.22, H101 + 0.36, 2.8, 0.16, 3.0), fid);
    const [dxSat, dzSat] = fBlk.P(offU - offW * 0.22, offV + offD * 0.26);
    LMK.put(matGalvSteel, cyl(dxSat, dzSat, H101 + 0.04, 1.45, 0.14, 0.08, 8), fid);
    LMK.put(matWhiteClean, cyl(dxSat, dzSat, H101 + 1.38, 0.38, 0.20, 1.05, 12), fid);
    /* Front cantilevered entry portico canopy + stainless columns facing SW/Simpang Tomang */
    LMK.put(matCharcAcp,    box(fBlk, offU, offV + offD * 0.5 + 1.85, 3.65, 6.8, 0.46, 3.6), fid);
    for (const su of [-2.8, 2.8]) {
      const [cpx, cpz] = fBlk.P(offU + su, offV + offD * 0.5 + 3.25);
      LMK.put(matGalvSteel, cyl(cpx, cpz, 0.0, 3.68, 0.14, 0.14, 8), fid);
    }
    /* SW surface car park with neat painted white bays, parked cars, & corner security booth */
    const pkV = offV + offD * 0.5 + 5.2;
    for (let ci = 0; ci < 4; ci++) {
      const cu = uMin + 2.0 + ci * 3.1;
      LMK.put(matWhiteClean, box(fBlk, cu - 1.35, pkV, 0.065, 0.10, 0.014, 4.6), fid);
      const [px, pz] = fBlk.P(cu, pkV);
      putCar(px, pz, fBlk.a + Math.PI * 0.5, ci % 3 === 0 ? matCarWht : (ci % 2 === 0 ? matCarSilv : matCarBlk));
    }
    putGuardPost(...fBlk.P(uMin + 1.6, vMax - 1.6), fBlk.a, matMandiriNavy);

    /* 3) EAST HALF (`u > +0.8`): REAL BLUE-AND-GREEN ITF TENNIS COURT + CONCRETE BASE WALL + CHAIN-LINK MESH + CLUBHOUSE */
    const tcU = uMax - spanU * 0.25, tcV = vMin + spanV * 0.50;
    const courtW = Math.min(13.6, spanU * 0.44), courtL = Math.min(25.2, spanV * 0.78);
    LMK.put(matAndesite,    box(fBlk, tcU, tcV, -0.08, courtW + 1.4, 0.18, courtL + 1.4), fid);
    LMK.put(matCourtGreen,  box(fBlk, tcU, tcV,  0.10, courtW, 0.05, courtL), fid);
    LMK.put(matCourtPurple, box(fBlk, tcU, tcV,  0.15, Math.min(10.4, courtW - 2.4), 0.03, Math.min(21.6, courtL - 3.2)), fid);
    const inW = Math.min(10.4, courtW - 2.4), inL = Math.min(21.6, courtL - 3.2);
    for (const vz of [-inL * 0.5, -inL * 0.27, inL * 0.27, inL * 0.5]) {
      LMK.put(matWhiteClean, box(fBlk, tcU, tcV + vz, 0.182, Math.abs(vz) < inL * 0.35 ? inW * 0.75 : inW, 0.016, 0.10), fid);
    }
    for (const ux of [-inW * 0.5, -inW * 0.37, inW * 0.37, inW * 0.5]) {
      LMK.put(matWhiteClean, box(fBlk, tcU + ux, tcV, 0.182, 0.10, 0.016, inL), fid);
    }
    LMK.put(matWhiteClean, box(fBlk, tcU, tcV, 0.182, 0.09, 0.016, inL * 0.54), fid);
    /* Center tennis net + steel posts */
    for (const ux of [-inW * 0.52, inW * 0.52]) {
      const [px, pz] = fBlk.P(tcU + ux, tcV);
      LMK.put(matDarkMull, cyl(px, pz, 0.15, 1.08, 0.06, 0.06, 6), fid);
    }
    LMK.put(matDarkMull,   box(fBlk, tcU, tcV, 0.20, inW * 1.04, 0.90, 0.04), fid);
    LMK.put(matWhiteClean, box(fBlk, tcU, tcV, 1.10, inW * 1.05, 0.08, 0.06), fid);
    /* Concrete perimeter dwarf wall (1.4 m) + dark-green tall mesh fence posts/rails + 4 floodlights (verified `step_48.png`!) */
    const fHalfW = courtW * 0.5 + 0.45, fHalfL = courtL * 0.5 + 0.45;
    for (const sx of [-fHalfW, fHalfW]) {
      LMK.put(matCreamStone, box(fBlk, tcU + sx, tcV, -0.05, 0.22, 1.35, courtL + 0.9), fid);
      LMK.put(matCourtGreen, box(fBlk, tcU + sx, tcV, 3.35, 0.07, 0.07, courtL + 0.9), fid);
      LMK.put(matCourtGreen, box(fBlk, tcU + sx, tcV, 2.35, 0.05, 0.05, courtL + 0.9), fid);
      for (let k = -3; k <= 3; k++) {
        const [fx, fz] = fBlk.P(tcU + sx, tcV + k * (courtL / 6.4));
        LMK.put(matCourtGreen, cyl(fx, fz, 1.25, 2.20, 0.05, 0.05, 6), fid);
      }
    }
    for (const sy of [-fHalfL, fHalfL]) {
      LMK.put(matCreamStone, box(fBlk, tcU, tcV + sy, -0.05, courtW + 1.0, 1.35, 0.22), fid);
      LMK.put(matCourtGreen, box(fBlk, tcU, tcV + sy, 3.35, courtW + 1.0, 0.07, 0.07), fid);
    }
    for (const [lu, lv] of [[-fHalfW + 0.2, -fHalfL * 0.68], [fHalfW - 0.2, -fHalfL * 0.68], [-fHalfW + 0.2, fHalfL * 0.68], [fHalfW - 0.2, fHalfL * 0.68]]) {
      const [lx, lz] = fBlk.P(tcU + lu, tcV + lv);
      LMK.put(matGalvSteel, cyl(lx, lz, 0.08, 7.6, 0.09, 0.06, 6), fid);
      LMK.put(lbGlow,       box(fBlk, tcU + lu * 0.92, tcV + lv, 7.55, 0.62, 0.20, 0.40), fid);
    }
    /* North edge manicured lawn & hedge planter framing court entrance */
    LMK.put(gg.matLawnTurf, box(fBlk, tcU, vMin + 1.6, 0.05, courtW + 1.0, 0.06, 3.0), fid);
    LMK.put(matHedgeGreen,  box(fBlk, tcU, vMin + 0.6, 0.10, courtW, 0.85, 0.85), fid);
    registerSightline(...fBlk.P(tcU, tcV), 15.5);
  });

  /* 3A2) w518301900: SEKRETARIAT RW 01 TOMANG (`step_48.png`: cream-yellow 1F community hall + terracotta hip roof + vendor lane!) */
  addDet('w518301900', ({ fid, ring, cx, cz }) => {
    const H = 3.8;
    LMK.put(gg.matPavingBlock, ext([offsetRing(ring, 3.2)], -0.10, 0.04), fid);
    LMK.put(matAndesite,       ext([offsetRing(ring, 0.16)], -0.15, 0.35), fid);
    putRecessedFacadeRing(LMK, ctx.LK, {
      wall: matIvoryClass, glass: matTomSkyGls, slab: matIvoryClass, trim: matWhiteClean, dark: matDarkMull,
    }, ring, cx, cz, 0.35, H - 0.38, fid, {
      floorH: 3.1, bayW: 3.0, recess: 0.45, spandrelH: 0.92, pierW: 0.38, minEdge: 3.5, openingMode: 'framed',
    });
    LMK.put(matMandiriNavy,    hollowParapet(ring, H - 0.38, H + 0.04, 0.10, 0.42), fid);
    perimeterHipRoof(ring, H, fid, {
      matRoofTile: matTerra, matFascia: matWhiteClean, matDeck: matDarkMull, matRidge: matDarkBrownRf,
      eaveOut: 0.72, ridgeInset: 1.6, rise: 1.95, tiered: false,
    });
    const fRw = frame(cx, cz, CORR_ANG);
    /* Yellow-red-black RW 01 gated community entrance portal & landscaped planter strip */
    LMK.put(matHedgeGreen, box(fRw, -4.5, 4.8, 0.05, 5.5, 0.75, 0.85), fid);
    LMK.put(matHedgeGreen, box(fRw,  4.5, 4.8, 0.05, 5.5, 0.75, 0.85), fid);
  });

  /* Landscape & pave the interstitial civic/parking links in Zone A (connecting KPP Pratama, Wisma 101, Tennis Court, RW 01, & Kredivo)
     so ZERO bare patchy dirt or awkward green wedge remains anywhere in Simpang Tomang NW corner! */
  {
    /* Connector asphalt parking & landscaped lawn verge between KPP Pratama (-3472,-590) and Wisma 101/Tennis Court (-3451,-543) */
    const fKppLink = frame(-3454.5, -571.0, CORR_ANG);
    LMK.put(gg.matDriveAsphalt, box(fKppLink, 0, 0, -0.18, 46.0, 0.235, 22.0), -1);
    LMK.put(gg.matPavingBlock, box(fKppLink, 14.0, -3.5, -0.16, 14.0, 0.255, 12.0), -1);
    LMK.put(gg.matLawnTurf,    box(fKppLink, -12.0, -6.5, -0.14, 16.0, 0.28, 5.5), -1);
    LMK.put(matHedgeGreen,     box(fKppLink, -12.0, -6.5, 0.12, 14.8, 0.78, 1.2), -1);
    /* Simpang Tomang SW Corner Pocket Garden & Curbed Entry Apron (embedded -0.18 m, strict Z-tiers!) */
    const fSwCorner = frame(-3464.0, -534.5, CORR_ANG);
    LMK.put(gg.matPavingBlock, box(fSwCorner, 0, 0, -0.16, 28.0, 0.255, 15.0), -1);
    LMK.put(gg.matGraniteCurb, box(fSwCorner, 0, 7.5, -0.16, 28.2, 0.36, 0.28), -1);
    LMK.put(matAndesite,       box(fSwCorner, -4.5, 3.2, -0.12, 14.5, 0.54, 5.2), -1);
    LMK.put(gg.matLawnTurf,    box(fSwCorner, -4.5, 3.2, 0.40, 13.8, 0.14, 4.5), -1);
    LMK.put(matHedgeGreen,     box(fSwCorner, -4.5, 3.2, 0.54, 12.2, 0.78, 2.2), -1);
    LMK.put(matKredivoOrg,     box(fSwCorner, -8.0, 3.2, 1.15, 2.6, 0.28, 1.2), -1);
    LMK.put(matKredivoOrg,     box(fSwCorner, -1.0, 3.2, 1.15, 2.6, 0.28, 1.2), -1);
    /* Interstitial pedestrian/parking apron between Tennis Court & Jl. Gelong Baru Selatan + Kredivo east car lot */
    const fGapW = frame(-3420.5, -552.0, CORR_ANG + Math.PI * 0.5);
    LMK.put(gg.matPavingBlock, box(fGapW, 0, 0, -0.16, 15.0, 0.255, 28.0), -1);
    LMK.put(gg.matLawnTurf,    box(fGapW, -5.2, 0, -0.12, 3.6, 0.28, 24.0), -1);
    LMK.put(matHedgeGreen,     box(fGapW, -5.2, 0, 0.14, 1.4, 0.80, 22.0), -1);
    const fKredivoEastLot = frame(-3371.5, -549.5, CORR_ANG);
    LMK.put(gg.matPavingBlock, box(fKredivoEastLot, 0, 0, -0.16, 14.5, 0.255, 22.0), -1);
    LMK.put(gg.matGraniteCurb, box(fKredivoEastLot, 0, -10.8, -0.16, 14.5, 0.36, 0.28), -1);
    for (const dv of [-6.5, -2.5, 1.5, 5.5]) {
      const [px, pz] = fKredivoEastLot.P(1.5, dv);
      putCar(px, pz, CORR_ANG, dv > 0 ? matCarWht : matCarSilv);
    }
    /* Neat commuter motorbike row parked cleanly inside Kredivo east apron (strictly off-road!) */
    for (let mi = 0; mi < 5; mi++) {
      const [mx, mz] = fKredivoEastLot.P(-4.2, -6.0 + mi * 2.1);
      putMoto(mx, mz, CORR_ANG + Math.PI * 0.5, mi % 2 === 0 ? matCarBlk : matJneRed);
    }
    /* Mature tropical shade trees framing KPP Pratama, Simpang Tomang Pocket Garden & Tennis Court perimeter */
    ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
    for (const [tx, tz, sp, sc] of [
      [-3485.0, -567.0, 11, 0.72], // KPP Pratama S. Parman garden
      [-3472.0, -555.0,  3, 0.84], // Royal palm at KPP Pratama entrance
      [-3470.5, -536.5,  3, 0.86], // Royal palm at Simpang Tomang SW corner pocket park
      [-3461.5, -531.0,  3, 0.84], // Companion Royal palm framing Simpang Tomang corner
      [-3454.5, -528.5, 11, 0.68], // Compact Ketapang Kencana at SW Wisma 101 corner
      [-3458.0, -568.0, 11, 0.68], // Shade tree between KPP & Wisma 101
      [-3436.0, -572.0, 11, 0.72], // Tree behind RW 01 & Tennis Court
      [-3422.0, -561.0,  2, 0.80], // Glodokan along Jl. Gelong Baru Selatan
      [-3417.0, -542.0, 11, 0.68], // Tree at Tennis Court SE corner
    ]) {
      if (distToAnyRoad(tx, tz) > 2.2 && !isInsideAnyBuilding(tx, tz, 2.8)) {
        ctx.state.EXTRA_TREES.push([tx, tz, sp, sc, 0.68, 2]);
      }
    }
  }

  /* 3C) HERO: w121716559 — KREDIVO OPERATIONS OFFICE / GEDUNG FINACCEL (Jl. Tomang Raya No. 1)
         1:1 `kredivo_gsv.png` + `media_1796549001750_73e3de23.jpg`! */
  addDet('w121716559', ({ fid, ring, scaleR, cx, cz }) => {
    const H = 12.2;
    /* 1) Grounded base plinth + recessed ground floor (Kredivo orange wall + teal rolling shutter bays!) */
    LMK.put(matAndesite,   ext([scaleR(ring, 1.015)], -0.15, 0.42), fid);
    const l1Ring = safeInset(ring, 0.92);
    LMK.put(matKredivoOrg, ext([l1Ring], 0.42, 3.95), fid);
    LMK.put(matCoolGreyAcp,ext([offsetRing(l1Ring, 0.04)], 3.15, 3.95), fid);

    /* 2) Beveled overhanging transition soffit collar from recessed L1 out to cantilevered L2-L3 grey ACP shell */
    const uRing = offsetRing(ring, 0.12);
    LMK.put(matCoolGreyAcp, ext([safeInset(ring, 0.42)], 3.85, 4.22), fid);
    LMK.put(matCoolGreyAcp, ext([uRing], 4.22, 5.08), fid);
    LMK.put(matTomSkyGls,   ext([safeInset(ring, 0.36)], 5.08, H - 1.05), fid);
    /* Mid-spandrel band (between L2 & L3) + top fascia parapet in matte cool-grey ACP */
    LMK.put(matCoolGreyAcp, ext([uRing], 7.85, 8.68), fid);
    LMK.put(matCoolGreyAcp, ext([uRing], H - 1.15, H + 0.25), fid);

    /* 3) Facade bays, teal L1 shutters, & signature FinAccel/Kredivo low-poly geometric blue/cyan/orange window art! */
    for (const e of polyEdges(ring, 3.8)) {
      const sn = e.outS;
      const nBays = Math.max(2, Math.round(e.l / 3.4));
      const bw = e.l / nBays;
      /* L1 recessed cyan-teal shutter doors on road/parking elevations */
      if ((e.nx * N_FACE_DX + e.nz * N_FACE_DZ) > 0.25 && e.l > 8.0) {
        for (let k = 0; k < nBays; k++) {
          const u = (k + 0.5) * bw;
          LMK.put(matDjpTrimTeal, box(e.fr, u, -sn * 0.86, 0.42, bw * 0.78, 2.85, 0.14), fid);
        }
      }
      /* Vertical matte-grey ACP mullions & low-poly triangular color accents across L2 (y=5.10) & L3 (y=8.70) */
      for (let k = 0; k <= nBays; k++) {
        const u = k * bw;
        const isMajor = (k === 0 || k === nBays || (nBays >= 5 && k === Math.floor(nBays * 0.4)));
        LMK.put(matCoolGreyAcp, box(e.fr, u, sn * 0.02, 4.22, isMajor ? 0.62 : 0.16, H - 4.0, isMajor ? 0.48 : 0.26), fid);
        if (k < nBays) {
          const uA = k * bw + 0.14, uB = (k + 1) * bw - 0.14, uM = (uA + uB) * 0.5;
          for (const yBase of [5.10, 8.70]) {
            const hPeak = 0.85 + ((k * 3 + (yBase > 7 ? 1 : 0)) % 3) * 0.36;
            const p0 = e.fr.P3(uA, -sn * 0.28, yBase);
            const p1 = e.fr.P3(uB, -sn * 0.28, yBase);
            const p2 = e.fr.P3(uM, -sn * 0.28, yBase + hPeak);
            const triG = tris(sn > 0 ? [p0, p1, p2] : [p0, p2, p1]);
            const artM = ((k + (yBase > 7 ? 1 : 0)) % 3 === 0) ? matKredivoOrg : ((k % 2 === 0) ? matKredivoCyn : matJneNavy);
            LMK.put(artM, triG, fid);
          }
        }
      }
    }

    /* 4) Inset Pyramidal / Hipped Light-Grey Metal Roof (`media_1796549001750_73e3de23.jpg` + `kredivo_gsv.png`!) */
    LMK.put(matDarkMull, ext([safeInset(ring, 0.45)], H - 0.35, H + 0.05), fid);
    perimeterHipRoof(safeInset(ring, 1.35), H + 0.02, fid, {
      matRoofTile: matLightMetalRf,
      matFascia: matCoolGreyAcp,
      matDeck: matDarkMull,
      matRidge: matSilverAcp,
      eaveOut: 0.35,
      ridgeInset: 6.5,
      rise: 3.1,
      tiered: false,
    });

    /* 5) Silver-columned flat entry canopy + 3D "Kredivo" / "FinAccel" upper-right fascia wordmark */
    const front = pickBestEdge(ring, cx, cz, N_FACE_DX, N_FACE_DZ, 6.0);
    if (front) {
      LMK.put(matCoolGreyAcp, box(front.fMidOut, 1.5, 1.55, 3.55, Math.min(8.6, front.l * 0.48), 0.56, 3.1), fid);
      for (const su of [-2.6, 5.6]) {
        if (Math.abs(su) < front.l * 0.46) {
          const [cxCol, czCol] = front.fMidOut.P(su, 2.75);
          LMK.put(matGalvSteel, cyl(cxCol, czCol, 0.0, 3.58, 0.16, 0.16, 10), fid);
        }
      }
      /* Upper-right FinAccel / Kredivo signage (`kredivo_gsv.png`!) */
      const [sx, sz] = front.fMidOut.P(front.l * 0.24, 0.20);
      put3DText(LMK, matKredivoCyn, 'KREDIVO', sx, H - 0.92, sz, front.nx, front.nz, 0.88, 0.22, fid, 0.10, 0.10);
      registerSightline(...front.fMidOut.P(1.5, 6.5), 8.0);
      /* Conblock front & east parking court + black picket fence + motorcycles on west flank */
      const fcD = safeForecourtDepth(front, 15.0, 2.2);
      if (fcD >= 5.0) {
        gg.composeCommercialForecourt(front.fMidOut, {
          len: front.l + 10.0, depth: fcD, pedDepth: 3.4, parkingBays: true, bollards: false, planters: false, fid,
        });
        for (const uC of [-3.2, 0.2, 6.4, 9.6]) {
          const [px, pz] = front.fMidOut.P(uC, Math.min(fcD - 2.6, 10.5));
          putCar(px, pz, front.fMidOut.a + Math.PI * 0.5, uC > 3 ? matCarSilv : matCarBlk);
        }
        /* Employee & ojol motorcycle cluster along west fence (`kredivo_gsv.png` left!) */
        for (let m = 0; m < 7; m++) {
          const [mx, mz] = front.fMidOut.P(-front.l * 0.48 - 1.2, 2.2 + m * 1.45);
          putMoto(mx, mz, front.fMidOut.a, m % 3 === 0 ? matJneRed : matCarBlk);
        }
      }
    }
  });

  /* 3D) w521178707 & w521178708 — PERMATABANK KCP TOMANG RAYA (Jl. Tomang Raya No. 3-5) */
  addDet('w521178707', (b) => {
    const { H, front, fcD } = buildCorridorCommercial(b, {
      H: 14.0, wallM: matWhiteClean, glassM: matTomSkyGls, trimM: matSilverAcp,
      fasciaMat: matCharcAcp, canopySupport: 'columns',
    });
    if (front) {
      /* Signature PermataBank lime-green horizontal accent bar + 3D PermataBank wordmark */
      LMK.put(matPermataGrn, box(front.fMidOut, 0, 0.34, 4.35, front.l * 0.92, 0.22, 0.12), b.fid);
      mountCleanFasciaText(front, mat3DWht, 'PermataBank', H - 1.15, 0.92, 0.24, b.fid, { carrierMat: matCharcAcp, plaque: true });
      if (fcD >= 7.5) {
        for (const u of [-4.5, 4.5]) {
          const [px, pz] = front.fMidOut.P(u, fcD - 2.6);
          putCar(px, pz, front.fMidOut.a + Math.PI * 0.5, u < 0 ? matCarWht : matCarSilv);
        }
      }
    }
  });
  addDet('w521178708', (b) => {
    buildCorridorCommercial(b, {
      H: 11.5, wallM: matSilverAcp, glassM: matTomBronzeG, trimM: matCoolGreyAcp, canopy: false, maxForecourtD: 4.0,
    });
  });

  /* 3E) w121716544 (No. 5A) & w521178706 (No. 7 XO Suki / Culinary) — Low-Rise Overhanging Dark-Brown Hipped Roofs!
         Matches BOTH `media_1796549001750_73e3de23.jpg` AND `jne_hq_2024.jpg` left edge! */
  addDet('w121716544', (b) => {
    const { front, fcD } = buildCorridorCommercial(b, {
      H: 11.8, wallM: matCreamStone, glassM: matTomBronzeG, trimM: w1Bronze,
      roofKind: 'hip', roofTileM: matDarkBrownRf, eaveOverhang: 1.10, ridgeRise: 3.6,
    });
    if (front && fcD >= 8.0) {
      for (const u of [-6.0, -2.5, 3.5, 7.0]) {
        const [px, pz] = front.fMidOut.P(u, fcD - 2.8);
        putCar(px, pz, front.fMidOut.a + Math.PI * 0.5, u > 0 ? matCarBlk : matCarWht);
      }
    }
  });
  addDet('w521178706', (b) => {
    const { H, front, fcD } = buildCorridorCommercial(b, {
      H: 11.2, wallM: matIvoryClass, glassM: matTomBronzeG, trimM: matDarkMull,
      roofKind: 'hip', roofTileM: matDarkBrownRf, eaveOverhang: 1.15, ridgeRise: 3.4,
      fasciaMat: matDarkMull,
    });
    if (front) {
      /* Iconic freestanding "XO" culinary sign seen on left of `jne_hq_2024.jpg`! */
      mountCleanFasciaText(front, mat3DGld, 'XO SUKI', H - 1.15, 0.95, 0.24, b.fid, { carrierMat: matDarkMull, plaque: true });
      if (fcD >= 8.0) {
        for (const u of [-5.2, -1.8, 2.2, 5.8]) {
          const [px, pz] = front.fMidOut.P(u, fcD - 2.8);
          putCar(px, pz, front.fMidOut.a + Math.PI * 0.5, u % 2 ? matCarSilv : matCarWht);
        }
      }
    }
  });

  /* 3F) HERO CAMPUS: JNE EXPRESS HEAD OFFICE & LOGISTICS HUB (Jl. Tomang Raya No. 9 - 11)
         1) w521178705: JNE Express Sorting & Operational Hub (No. 9A — `JNE EXPRESS` satellite pin!) */
  addDet('w521178705', ({ fid, ring, scaleR, cx, cz }) => {
    const H = 11.5;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.014)], -0.15, 0.72), fid);
    LMK.put(matWhiteClean, ext([safeInset(ring, 0.12)], 0.72, H - 0.35), fid);
    /* Wide-span light-silver standing-seam pitched logistics roof (`media_1796549001750_73e3de23.jpg`!) */
    roofAssembly(ring, H - 0.35, fid, {
      kind: 'hip_eaves',
      matParapet: matSilverAcp,
      matCoping: matJneNavy,
      matRoofTile: matLightMetalRf,
      eaveOverhang: 0.95,
      ridgeRise: 2.6,
    });

    const front = pickBestEdge(ring, cx, cz, N_FACE_DX, N_FACE_DZ, 6.0);
    if (front) {
      /* Logistics roller-shutter sorting bays + deep steel loading canopy */
      const nDocks = 4;
      for (let k = 0; k < nDocks; k++) {
        const u = ((k + 0.5) / nDocks - 0.5) * (front.l * 0.80);
        LMK.put(matCoolGreyAcp, box(front.fMidOut, u, -0.06, 0.72, 3.6, 3.4, 0.18), fid);
        LMK.put(matJneNavy,     box(front.fMidOut, u,  0.06, 4.12, 3.9, 0.38, 0.24), fid);
      }
      LMK.put(matJneNavy, box(front.fMidOut, 0, 2.4, 4.65, front.l * 0.90, 0.48, 4.8), fid);
      LMK.put(matJneRed,  box(front.fMidOut, 0, 4.82, 4.82, front.l * 0.90, 0.22, 0.12), fid);
      for (const su of [-front.l * 0.38, 0, front.l * 0.38]) {
        const [cxC, czC] = front.fMidOut.P(su, 4.4);
        LMK.put(matGalvSteel, cyl(cxC, czC, 0.0, 4.68, 0.16, 0.16, 8), fid);
      }
      mountLogoFlushOnRing(ctx, scaleR(ring, 1.01), cx, cz, N_FACE_DX, N_FACE_DZ, 8.6, 9.5, 3.6, logoJneFascia, {
        off: 0.30, backing: { mat: matJneNavy, depth: 0.34, fid }, label: 'jneHub9',
      });

      /* Service & Loading Apron + JNE Box Trucks + Blind Vans + Roadside JNE Totem! */
      const fcD = safeForecourtDepth(front, 16.5, 2.2);
      if (fcD >= 6.5) {
        gg.composeCommercialForecourt(front.fMidOut, {
          len: front.l * 0.98, depth: fcD, pedDepth: 3.2, parkingBays: false, bollards: false, planters: false, fid,
        });
        const vVan = Math.min(fcD - 3.2, 9.8);
        putJneBoxVan(...front.fMidOut.P(-8.2, vVan), front.fMidOut.a + Math.PI * 0.5, false);
        putJneBoxVan(...front.fMidOut.P(-3.4, vVan), front.fMidOut.a + Math.PI * 0.5, true);
        putJneBoxVan(...front.fMidOut.P( 3.4, vVan), front.fMidOut.a + Math.PI * 0.5, false);
        putJneBoxVan(...front.fMidOut.P( 8.2, vVan), front.fMidOut.a + Math.PI * 0.5, true);
        const [tx, tz] = front.fMidOut.P(-front.l * 0.42, fcD - 1.8);
        putJnePylonTotem(tx, tz, front.nx, front.nz);
      }
    }
  });

  /* 2) w521178704: JNE LEARNING CENTER (No. 9B — 1:1 left wing in `jne_hq_2024.jpg`!) */
  addDet('w521178704', ({ fid, ring, scaleR, cx, cz }) => {
    const H = 15.5;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.014)], -0.15, 0.78), fid);
    /* Double-height recessed sky-blue glass core + silver ACP side massing */
    LMK.put(matSilverAcp, ext([safeInset(ring, 0.14)], 0.78, 10.6), fid);
    LMK.put(matTomSkyGls, ext([safeInset(ring, 0.85)], 10.6, H - 0.65), fid);
    /* Overhanging flat silver ACP canopy roof above the L3 Learning Center terrace (`jne_hq_2024.jpg`!) */
    LMK.put(matSilverAcp, ext([offsetRing(ring, 0.35)], H - 0.65, H + 0.15), fid);
    roofAssembly(ring, H + 0.15, fid, {
      kind: 'flat_parapet',
      matParapet: matSilverAcp, matCoping: matWhiteClean, matDeck: matDarkMull,
      matMech: matCoolGreyAcp, matLouver: matDarkMull, parapetH: 0.65, parapetT: 0.45, withPenthouse: true, penthouseH: 1.8,
    });

    const front = pickBestEdge(ring, cx, cz, N_FACE_DX, N_FACE_DZ, 6.0);
    if (front) {
      /* Signature slanted dark-charcoal ACP trapezoidal frame enclosing L1-L2 blue curtain wall (`jne_hq_2024.jpg`!) */
      const wP = front.l * 0.76;
      LMK.put(matTomSkyGls, box(front.fMidOut, 0, -0.45, 0.85, wP, 9.2, 0.30), fid);
      /* White aluminum mullion grid inside blue glass */
      for (let k = -2; k <= 2; k++) {
        LMK.put(matSilverAcp, box(front.fMidOut, k * (wP * 0.19), -0.26, 0.85, 0.12, 9.2, 0.14), fid);
      }
      LMK.put(matSilverAcp, box(front.fMidOut, 0, -0.26, 5.2, wP, 0.16, 0.16), fid);
      /* Slanted charcoal trapezoidal side cheeks + lintel beam */
      const trp = new THREE.Shape();
      trp.moveTo(-wP * 0.54, 0); trp.lineTo(-wP * 0.44, 0);
      trp.lineTo(-wP * 0.36, 9.4); trp.lineTo(-wP * 0.48, 9.4); trp.closePath();
      const trpR = new THREE.Shape();
      trpR.moveTo(wP * 0.44, 0); trpR.lineTo(wP * 0.54, 0);
      trpR.lineTo(wP * 0.48, 9.4); trpR.lineTo(wP * 0.36, 9.4); trpR.closePath();
      const [fx, fz] = front.fMidOut.P(0, 0.12);
      putExtrudedEmblem(matCharcAcp, [trp, trpR], fx, 0.85, fz, front.nx, front.nz, 0.55, 1.0, fid);
      LMK.put(matCharcAcp, box(front.fMidOut, 0, 0.32, 9.85, wP * 0.98, 0.75, 0.62), fid);
      /* L3 Open Balcony Glass Balustrade + Yellow 3D "LEARNING CENTER" Channel Letters (`jne_hq_2024.jpg`!) */
      LMK.put(w1SkyGlass, box(front.fMidOut, 0, 0.15, 10.65, wP * 0.90, 1.05, 0.10), fid);
      const [lx, lz] = front.fMidOut.P(0, 0.38);
      put3DText(LMK, mat3DGld, 'LEARNING CENTER', lx, 10.75, lz, front.nx, front.nz, 0.82, 0.22, fid, 0.08, 0.10);

      /* Forecourt + Courier Motorcycle Fleet */
      const fcD = safeForecourtDepth(front, 16.0, 2.2);
      if (fcD >= 6.0) {
        gg.composeCommercialForecourt(front.fMidOut, {
          len: front.l * 0.98, depth: fcD, pedDepth: 3.8, parkingBays: true, bollards: true, planters: false, fid,
        });
        for (let m = 0; m < 8; m++) {
          const [mx, mz] = front.fMidOut.P(-10.5 + m * 2.8, Math.min(fcD - 2.4, 9.5));
          putMoto(mx, mz, front.fMidOut.a + Math.PI * 0.5, m % 2 === 0 ? matJneRed : matCarBlk, m % 2 === 0);
        }
      }
    }
  });

  /* 3) w156926485: KANTOR PUSAT JNE EXPRESS — JL. TOMANG RAYA NO. 11 (7F Sculpted HQ Tower!)
        1:1 `jne_hq_2024.jpg`, `jne_hq_wayang.jpg`, `jne_hq_x.jpg`, & `jne_logo_1024.png`! */
  addDet('w156926485', ({ fid, ring, scaleR, cx, cz }) => {
    const H = 26.5;
    /* 1) Grounded polished dark granite plinth + sky-blue reflective curtain-wall core + crisp silver-white ACP shell */
    LMK.put(matBlackGran, ext([scaleR(ring, 1.015)], -0.15, 0.95), fid);
    LMK.put(matTomSkyGls, ext([safeInset(ring, 0.58)], 0.95, H - 0.65), fid);
    /* Lower podium silver-white ACP framing + floor spandrel bands */
    const acpRing = safeInset(ring, 0.08);
    LMK.put(matSilverAcp, ext([acpRing], 0.95, 1.55), fid);
    for (const yS of [5.4, 9.2, 12.8, 16.4, 20.0, 23.4]) {
      LMK.put(matSilverAcp, ext([acpRing], yS, yS + 0.62), fid);
    }
    /* Solid silver-white ACP side shear walls on non-frontage flanks (`jne_hq_2024.jpg`!) */
    for (const e of polyEdges(ring, 5.0)) {
      const isRoadFront = (e.nx * N_FACE_DX + e.nz * N_FACE_DZ) > 0.55;
      if (!isRoadFront) {
        /* Clean architectural silver ACP panel grid with narrow recessed vertical blue window slot (`jne_hq_2024.jpg` left flank!) */
        LMK.put(matSilverAcp, box(e.fr, e.l * 0.42, -e.outS * 0.18, 0.95, e.l * 0.76, H - 1.5, 0.48), fid);
        LMK.put(matSilverAcp, box(e.fr, e.l * 0.92, -e.outS * 0.18, 0.95, e.l * 0.14, H - 1.5, 0.48), fid);
      }
    }

    /* 2) Clean Silver-White Tectonic Roof Assembly (ZERO red roof! Matches satellite white/silver roof!) */
    roofAssembly(ring, H - 0.65, fid, {
      kind: 'flat_parapet',
      matParapet: matSilverAcp,
      matCoping: matWhiteClean,
      matDeck: matDarkMull,
      matMech: matSilverAcp,
      matLouver: matDarkMull,
      parapetH: 1.10,
      parapetT: 0.52,
      withPenthouse: true,
      penthouseH: 2.2,
    });

    const front = pickBestEdge(ring, cx, cz, N_FACE_DX, N_FACE_DZ, 8.0);
    if (front) {
      const fM = front.fMidOut;
      const wF = front.l;

      /* 3) SIGNATURE SCULPTED ORIGAMI DIAGONAL SILVER ACP FINS ON UPPER FRONT FACADE (L4-L7, `jne_hq_x.jpg` & `jne_hq_2024.jpg`!)
            Left-center 62% has 3 bold faceted diagonal silver-grey ACP sails separated by deep blue glass slits;
            Right 34% steps forward as a crisp sky-blue glass curtain-wall wing! */
      const finSpan = wF * 0.56;
      const uLeft0 = -wF * 0.44;
      /* Projecting upper frame hood above the 3 origami fins */
      LMK.put(matSilverAcp, box(fM, uLeft0 + finSpan * 0.5, 0.55, H - 1.55, finSpan + 0.8, 0.95, 1.35), fid);
      LMK.put(matSilverAcp, box(fM, uLeft0 + finSpan * 0.5, 0.48, 12.45, finSpan + 0.8, 0.62, 1.20), fid);
      for (let k = 0; k < 3; k++) {
        const bayW = finSpan / 3;
        const uBay0 = uLeft0 + k * bayW + 0.25;
        const uBay1 = uBay0 + bayW - 0.95; // leaves 0.70m deep recessed blue glass slit!
        /* Lower-left lighter silver facet + diagonal darker cool-grey origami crease (`jne_hq_x.jpg`!)
           Emit `doubleSided = true` so vertical triangular facets are never backface-culled! */
        const pBL = fM.P3(uBay0, 0.18, 13.05);
        const pBR = fM.P3(uBay1, 1.05, 13.05);
        const pTR = fM.P3(uBay1, 0.26, H - 1.55);
        const pTL = fM.P3(uBay0, 0.18, H - 1.55);
        LMK.put(matSilverAcp,   tris([pBL, pTL, pTR], true), fid);
        LMK.put(matCoolGreyAcp, tris([pBL, pTR, pBR], true), fid);
        /* Side return cheek & soffit sealing the projecting triangular fin back into the glass wall */
        const pWallB = fM.P3(uBay1, -0.35, 13.05);
        const pWallT = fM.P3(uBay1, -0.35, H - 1.55);
        LMK.put(matCharcAcp, tris([pBR, pTR, pWallT, pBR, pWallT, pWallB], true), fid);
        LMK.put(matCharcAcp, tris([pBL, pBR, pWallB], true), fid);
      }
      /* Stepped-forward right-hand blue curtain-wall bay (`jne_hq_x.jpg` right!) */
      const uRight = wF * 0.27, wRight = wF * 0.30;
      LMK.put(matTomSkyGls, box(fM, uRight, 0.36, 5.8, wRight, H - 6.8, 0.92), fid);
      LMK.put(matSilverAcp, box(fM, uRight - wRight * 0.5, 0.42, 0.95, 0.58, H - 1.4, 1.05), fid);
      LMK.put(matSilverAcp, box(fM, uRight + wRight * 0.5, 0.42, 0.95, 0.58, H - 1.4, 1.05), fid);

      /* 4) ROOFTOP WHITE BILLBOARD SIGN-HOUSING WITH OFFICIAL JNE LOGO (`jne_hq_2024.jpg`!)
            Single crisp architectural rooftop housing aligned to `fM` + flush upper west-wall 3D JNE emblem! */
      const ySign0 = H + 1.05, signW = 11.4, signH = 4.6, signD = 1.65;
      for (const su of [-4.2, 0, 4.2]) {
        LMK.put(matGalvSteel, box(fM, su, -2.4, H - 0.55, 0.28, 1.85, 0.28), fid);
      }
      LMK.put(matWhiteClean, box(fM, 0, -2.4, ySign0, signW, signH, signD), fid);
      LMK.put(matSilverAcp,  box(fM, 0, -2.4, ySign0 + signH, signW + 0.3, 0.22, signD + 0.3), fid);
      mountLogoOnFrame(ctx, fM, 0, -2.4 + signD * 0.5 + 0.06, ySign0 + signH * 0.5, signW * 0.88, signH * 0.84, 0, logoJneCutout, { label: 'jneHqRoofSE' });
      mountLogoOnFrame(ctx, fM, 0, -2.4 - signD * 0.5 - 0.06, ySign0 + signH * 0.5, signW * 0.88, signH * 0.84, Math.PI, logoJneCutout, { label: 'jneHqRoofNW' });
      const westEdge = pickBestEdge(ring, cx, cz, -0.857, 0.515, 6.0);
      if (westEdge) {
        const [wxJ, wzJ] = westEdge.fMidOut.P(0, 0.16);
        emit3DJneSignAssembly(wxJ, H - 3.6, wzJ, westEdge.nx, westEdge.nz, 1.45, fid, true);
      }

      /* 5) SLANTED CANTILEVERED LOBBY PORTICO + ANGLED WHITE 3D JNE EXPRESS PLAQUE (`jne_hq_wayang.jpg` & `jne_hq_x.jpg`!) */
      const portW = Math.min(13.5, wF * 0.50), portD = 4.2;
      /*Twin crisp white square support columns + glossy dark-charcoal slanted fascia */
      for (const su of [-portW * 0.44, portW * 0.44]) {
        LMK.put(matWhiteClean, box(fM, su, portD - 0.45, -0.12, 0.68, 4.55, 0.68), fid);
      }
      LMK.put(matWhiteClean, box(fM, 0, portD * 0.5, 4.15, portW + 0.6, 0.46, portD + 0.3), fid);
      LMK.put(matBlackGran,  box(fM, 0, portD - 0.08, 4.61, portW + 0.4, 2.05, 0.56), fid);
      LMK.put(matSilverAcp,  box(fM, 0, portD - 0.04, 6.66, portW + 0.6, 0.28, 0.68), fid);
      /* True 3D extruded "JNE EXPRESS" + red speed swoosh on white trapezoid plaque right on portico face! */
      const [pxJ, pzJ] = fM.P(0, portD + 0.24);
      emit3DJneSignAssembly(pxJ, 5.58, pzJ, front.nx, front.nz, 1.38, fid, true);

      /* 6) FORECOURT: GUNUNGAN WAYANG MONUMENT, BONSAI TOPIARY, GUARD POST, FLAGPOLES & JNE FLEET! */
      const fcD = safeForecourtDepth(front, 16.5, 2.2);
      if (fcD >= 6.5) {
        gg.composeCommercialForecourt(fM, {
          len: wF * 0.98, depth: fcD, pedDepth: 4.8, parkingBays: true, bollards: true, planters: true, fid,
        });
        /* Iconic Silver Gunungan Wayang Monument centered-right of portico (`jne_hq_wayang.jpg`!) */
        const [wxW, wzW] = fM.P(portW * 0.36, Math.min(fcD - 3.6, 6.8));
        putJneGununganWayangMonument(wxW, wzW, front.nx, front.nz);
        registerSightline(...fM.P(0, 9.0), 10.5);
        putBonsaiTopiary(...fM.P(-portW * 0.32, 5.4), 0.10, 1.15);
        putBonsaiTopiary(...fM.P( portW * 0.56, 5.4), 0.10, 1.05);

        const vPark = Math.min(fcD - 3.0, 11.2);
        putJneBoxVan(...fM.P(-11.0, vPark), fM.a + Math.PI * 0.5, false);
        putJneBoxVan(...fM.P( -6.8, vPark), fM.a + Math.PI * 0.5, true);
        putCar(...fM.P(10.8, vPark), fM.a + Math.PI * 0.5, matCarBlk);
        putGuardPost(...fM.P(-wF * 0.44, Math.min(fcD - 2.4, 12.2)), fM.a, matJneNavy);
        putFlagpoles(...fM.P( wF * 0.38, Math.min(fcD - 2.5, 11.8)), fM.a, 3);
      }
    }
  });

  /* 3G) w521162584: OPTIK MELAWAI — KACAMATA & SOFTLENS TOMANG RAYA (Jl. Tomang Raya No. 15)
         `media_1796549001750_73e3de23.jpg` + `jne_hq_wayang.jpg` classical ivory building + Optik Melawai red showroom! */
  addDet('w521162584', ({ fid, ring, scaleR, cx, cz }) => {
    const H = 15.5;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.014)], -0.15, 0.80), fid);
    LMK.put(matIvoryClass, ext([safeInset(ring, 0.10)], 0.80, H - 0.45), fid);
    /* Classical warm ivory cornice ledges + recessed dark bronze/sky windows (`jne_hq_wayang.jpg` right!) */
    for (const yC of [4.8, 8.3, 11.8, H - 0.85]) {
      LMK.put(matCreamStone, ext([offsetRing(ring, 0.18)], yC, yC + 0.36), fid);
    }
    for (const e of edges(ring, 5.0)) {
      const [nx, nz] = outNormal(e, cx, cz);
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      recessedBayGrid(LMK, fE, {
        u0: 0.8, u1: e.l - 0.8, y0: 5.2, y1: H - 0.9, vFace: 0, outDir: sOut,
        cols: Math.max(3, Math.floor(e.l / 3.8)), floors: 3, pierW: 0.68, spandrelH: 0.92,
        recessD: 0.52, wallMat: matIvoryClass, glassMat: matTomBronzeG, fid,
      });
    }
    roofAssembly(ring, H - 0.45, fid, {
      kind: 'hip_eaves',
      matParapet: matIvoryClass, matCoping: matCreamStone, matRoofTile: matTerra, eaveOverhang: 0.85, ridgeRise: 3.0,
    });

    const front = pickBestEdge(ring, cx, cz, N_FACE_DX, N_FACE_DZ, 6.0);
    if (front) {
      /* Bright Double-Height Optik Melawai Optical Showroom Storefront + Official Round Red Emblem! */
      const fM = front.fMidOut;
      recessedBayGrid(LMK, front.fE, {
        u0: 0.9, u1: front.l - 0.9, y0: 0.80, y1: 4.4, vFace: 0, outDir: front.sOut,
        cols: 4, floors: 1, pierW: 0.48, spandrelH: 0.35, recessD: 0.68,
        wallMat: matWhiteClean, glassMat: w1SkyGlass, fid,
      });
      LMK.put(matWhiteClean, box(fM, 0, 0.26, 4.15, front.l * 0.94, 1.55, 0.42), fid);
      LMK.put(matMelawaiRed, box(fM, 0, 0.32, 3.98, front.l * 0.94, 0.24, 0.46), fid);
      mountLogoFlushOnRing(ctx, scaleR(ring, 1.01), cx, cz, N_FACE_DX, N_FACE_DZ, 4.95, Math.min(13.5, front.l * 0.82), 3.4, logoOptikMelawai, {
        off: 0.56, backing: { mat: matMelawaiRed, depth: 0.42, fid }, label: 'optikMelawaiTomang',
      });
      registerSightline(...fM.P(0, 8.5), 9.5);
      /* Roadside Optik Melawai round red emblem totem + customer sedans */
      const fcD = safeForecourtDepth(front, 14.5, 2.2);
      if (fcD >= 6.0) {
        gg.composeCommercialForecourt(fM, {
          len: front.l * 0.96, depth: fcD, pedDepth: 3.8, parkingBays: true, bollards: true, planters: true, fid,
        });
        for (const u of [-5.2, -1.6, 2.4, 6.0]) {
          const [px, pz] = fM.P(u, Math.min(fcD - 2.6, 9.8));
          putCar(px, pz, fM.a + Math.PI * 0.5, u < 0 ? matCarWht : matCarSilv);
        }
      }
    }
  });

  /* 3H) w521162583 (PT Karindo Alkestron No. 17) & w156926484 (White Modernist Hall No. 19, `gedung_mayora_1.jpg` left!) */
  addDet('w521162583', (b) => {
    const { H, front } = buildCorridorCommercial(b, {
      H: 15.0, wallM: matSilverAcp, glassM: matTomSkyGls, trimM: matWhiteClean, fasciaMat: matMandiriNavy,
    });
    mountCleanFasciaText(front, mat3DWht, 'KARINDO', H - 1.15, 0.92, 0.24, b.fid, { carrierMat: matMandiriNavy, plaque: true });
  });
  addDet('w156926484', (b) => {
    /* Verified in `gedung_mayora_1.jpg` left + `media_1796549001752_246868c8.jpg`: 3-4F crisp white horizontal-window building with smooth light-beige metal roof! */
    buildCorridorCommercial(b, {
      H: 14.2, wallM: matWhiteClean, glassM: matTomBronzeG, trimM: matSilverAcp,
      roofKind: 'hip', roofTileM: matLightMetalRf, eaveOverhang: 0.75, ridgeRise: 2.2,
    });
  });

  /* 3I) HERO: w121716539 — GEDUNG MAYORA / PT MAYORA INDAH TBK HEAD OFFICE (Jl. Tomang Raya No. 21-23)
         1:1 `gedung_mayora_1.jpg`, `gedung_mayora_2.jpg`, & `media_1796549001752_246868c8.jpg`! */
  addDet('w121716539', ({ fid, ring, scaleR, cx, cz }) => {
    const H = 32.0; // 9 floors matching `gedung_mayora_1.jpg`!
    /* 1) Grounded polished dark charcoal/black granite ground-floor podium (`y = -0.15 .. 5.2 m`) */
    LMK.put(matBlackGran, ext([scaleR(ring, 1.012)], -0.15, 5.20), fid);
    /* 2) Deeply recessed sky-blue reflective ribbon-glazing core (`L2 -> L9`) */
    LMK.put(matTomSkyGls, ext([safeInset(ring, 0.56)], 5.20, H - 0.85), fid);

    /* 3) Signature Alternating Silver-White & Charcoal-Grey Stepped Horizontal ACP Spandrel Bands (`gedung_mayora_1.jpg`!) */
    const spRing = offsetRing(ring, 0.06);
    const floors = 8;
    const fH = (H - 6.2) / floors;
    for (let fl = 0; fl < floors; fl++) {
      const yB = 5.20 + fl * fH;
      /* Base silver-white horizontal spandrel band + rhythmic charcoal-grey stepped flank accents! */
      LMK.put(matSilverAcp, ext([spRing], yB, yB + 1.18), fid);
      for (const e of polyEdges(ring, 8.0)) {
        const sn = e.outS;
        const flankW = e.l * 0.24 - (fl % 2) * 1.4;
        if (flankW > 2.2) {
          LMK.put(matCharcAcp, box(e.fr, flankW * 0.5, sn * 0.05, yB - 0.02, flankW, 1.22, 0.22), fid);
          LMK.put(matCharcAcp, box(e.fr, e.l - flankW * 0.5, sn * 0.05, yB - 0.02, flankW, 1.22, 0.22), fid);
        }
        /* Twin vertical shadow-reveal notch channels dividing the tower into Left-Center-Right bays (`gedung_mayora_1.jpg`!) */
        if (fl === 0) {
          for (const fU of [0.29, 0.71]) {
            LMK.put(matCharcAcp, box(e.fr, e.l * fU, -sn * 0.22, 5.20, 0.65, H - 6.0, 0.62), fid);
          }
        }
      }
    }
    /* Crisp silver-white top attic frieze + wall-aligned recessed dark roof deck (`media_1796549001752_246868c8.jpg`!) */
    LMK.put(matSilverAcp, ext([offsetRing(ring, 0.12)], H - 1.55, H - 0.25), fid);
    roofAssembly(ring, H - 0.25, fid, {
      kind: 'flat_parapet',
      matParapet: matSilverAcp,
      matCoping: matWhiteClean,
      matDeck: matDarkMull,
      matMech: matSilverAcp,
      matLouver: matCharcAcp,
      parapetH: 1.05,
      parapetT: 0.62,
      withPenthouse: true,
      penthouseH: 2.3,
    });

    const front = pickBestEdge(ring, cx, cz, N_FACE_DX, N_FACE_DZ, 10.0);
    if (front) {
      const fM = front.fMidOut;
      const wF = front.l;

      /* Ground-floor recessed lobby & showroom glazing inside polished black granite portal */
      recessedBayGrid(LMK, front.fE, {
        u0: 1.4, u1: wF - 1.4, y0: 0.45, y1: 4.55, vFace: 0, outDir: front.sOut,
        cols: 5, floors: 1, pierW: 0.78, spandrelH: 0.35, recessD: 0.72,
        wallMat: matBlackGran, glassMat: matTomBronzeG, fid,
      });

      /* Left ground-floor bay: Red & White "Bank MAYORA" storefront fascia (`gedung_mayora_1.jpg` bottom-left!) */
      const uBank = -wF * 0.28, wBank = wF * 0.30;
      LMK.put(matWhiteClean, box(fM, uBank, 0.22, 3.85, wBank, 1.05, 0.30), fid);
      LMK.put(matMayoraRed,  box(fM, uBank, 0.26, 3.72, wBank, 0.20, 0.34), fid);
      const [bmx, bmz] = fM.P(uBank + 0.4, 0.40);
      put3DText(LMK, mat3DRed, 'BANK MAYORA', bmx, 4.10, bmz, front.nx, front.nz, 0.56, 0.16, fid, 0.08, 0.08);

      /* Center: Curved Brushed Stainless-Steel & Glass Entrance Canopy on Twin Cylindrical Columns (`gedung_mayora_1.jpg`!) */
      const canW = 8.4, canD = 4.6;
      for (const su of [-canW * 0.40, canW * 0.40]) {
        const [cxC, czC] = fM.P(su, canD - 0.65);
        LMK.put(matGalvSteel, cyl(cxC, czC, -0.10, 4.85, 0.24, 0.24, 12), fid);
      }
      LMK.put(matGalvSteel, box(fM, 0, canD * 0.5, 4.55, canW, 0.48, canD), fid);
      /* Curved barrel-arch stainless crown over canopy center */
      const archG = new THREE.CylinderGeometry(2.6, 2.6, canD, 14, 1, false, -Math.PI * 0.32, Math.PI * 0.64);
      archG.rotateZ(Math.PI * 0.5);
      archG.rotateX(Math.PI * 0.5);
      archG.scale(1.15, 0.42, 1.0);
      archG.rotateY(fM.ry);
      const [acx, acz] = fM.P(0, canD * 0.5);
      archG.translate(acx, 4.35, acz);
      LMK.put(matGalvSteel, (archG.index ? archG.toNonIndexed() : archG), fid);
      LMK.put(w1SkyGlass,   box(fM, 0, canD * 0.5, 4.92, canW - 0.8, 0.12, canD - 0.6), fid);

      /* Top Center Parapet: Iconic 3D Red Mayora Circle-and-M Crown Emblem (`gedung_mayora_1.jpg` top center!) */
      const [emx, emz] = fM.P(0, 0.24);
      LMK.put(matWhiteClean, box(fM, 0, 0.16, H - 1.48, 2.2, 1.55, 0.22), fid);
      const mayM = new THREE.Shape();
      mayM.moveTo(-0.72, -0.45); mayM.lineTo(-0.72, 0.28); mayM.lineTo(-0.22, -0.08);
      mayM.lineTo(0.0, 0.12); mayM.lineTo(0.22, -0.08); mayM.lineTo(0.72, 0.28);
      mayM.lineTo(0.72, -0.45); mayM.lineTo(0.36, -0.45); mayM.lineTo(0.36, -0.06);
      mayM.lineTo(0.0, -0.32); mayM.lineTo(-0.36, -0.06); mayM.lineTo(-0.36, -0.45); mayM.closePath();
      putExtrudedEmblem(mat3DRed, mayM, emx, H - 0.88, emz, front.nx, front.nz, 0.20, 1.0, fid);
      const sunDot = new THREE.Shape();
      sunDot.absarc(0, 0.36, 0.24, 0, Math.PI * 2, false);
      putExtrudedEmblem(mat3DRed, sunDot, emx, H - 0.88, emz, front.nx, front.nz, 0.22, 1.0, fid);

      /* Forecourt: Dark Granite "GEDUNG MAYORA" Monument Wall + Twin Bonsai Topiaries + Boom Gate + Flagpoles! */
      const fcD = safeForecourtDepth(front, 16.5, 2.2);
      if (fcD >= 7.0) {
        gg.composeCommercialForecourt(fM, {
          len: wF * 0.98, depth: fcD, pedDepth: 4.8, parkingBays: true, bollards: false, planters: true, fid,
        });
        const vMon = Math.min(fcD - 2.2, 11.6);
        const [mxM, mzM] = fM.P(-4.2, vMon);
        registerSightline(mxM, mzM, 11.5);
        registerSightline(...fM.P(-wF * 0.28, 7.5), 9.5);
        const mon = monumentPylon(mxM, mzM, front.nx, front.nz, fid, {
          matBase: matAndesite, matBody: matBlackGran, matTrim: matCharcAcp, matAccent: matMayoraRed,
          w: 5.4, h: 1.75, d: 0.55,
        });
        put3DText(LMK, mat3DWht, 'GEDUNG', mon.faceX, 1.12, mon.faceZ, front.nx, front.nz, 0.30, 0.10, fid, 0.12, 0.06);
        put3DText(LMK, mat3DWht, 'MAYORA', mon.faceX, 0.62, mon.faceZ, front.nx, front.nz, 0.44, 0.12, fid, 0.12, 0.08);
        /* Twin sculpted bonsai bushes flanking the GEDUNG MAYORA stone wall (`gedung_mayora_1.jpg`!) */
        putBonsaiTopiary(...fM.P(-7.8, vMon - 0.4), 0.10, 1.35);
        putBonsaiTopiary(...fM.P(-0.8, vMon - 0.4), 0.10, 1.35);
        /* Yellow-and-black security boom barrier at driveway mouth (`gedung_mayora_2.jpg`!) */
        LMK.put(matCharcAcp,   box(fM, 2.6, vMon - 0.5, 0.08, 0.42, 1.15, 0.42), fid);
        LMK.put(mat3DGld,      box(fM, 5.2, vMon - 0.5, 1.02, 5.0, 0.10, 0.10), fid);
        putFlagpoles(...fM.P(-9.5, vMon - 2.6), fM.a, 2);
        for (const uC of [3.5, 7.2, 10.8]) {
          const [px, pz] = fM.P(uC, Math.min(fcD - 4.2, 8.2));
          putCar(px, pz, fM.a + Math.PI * 0.5, matCarBlk);
        }
      }
    }
  });

  /* 3J) w521162571 (Roemah Kopi / Garden Coffee Courtyard No. 25), w521162567 & w156926467 (PT Mobilindo No. 27) */
  addDet('w521162571', (b) => {
    const { front, fcD } = buildCorridorCommercial(b, {
      H: 12.2, wallM: matCreamStone, glassM: matTomBronzeG, trimM: woodLM,
      roofKind: 'hip', roofTileM: matLightMetalRf, eaveOverhang: 0.90, ridgeRise: 2.8,
      fasciaMat: matDarkBrownRf,
    });
    /* Outdoor Garden Coffee Terrace (orange coffee pin in `media_1796549001752_246868c8.jpg`!) */
    if (front && fcD >= 6.5) {
      const fM = front.fMidOut;
      LMK.put(woodLM, box(fM, 0, 2.8, 0.14, Math.min(14.0, front.l * 0.65), 0.14, 4.4), b.fid);
      for (const uT of [-4.2, 0.0, 4.2]) {
        const [ux, uz] = fM.P(uT, 2.8);
        if (distToAnyRoad(ux, uz) < 2.2) continue;
        LMK.put(woodLM,       cyl(ux, uz, 0.28, 0.78, 0.58, 0.58, 8), b.fid);
        LMK.put(matGalvSteel, cyl(ux, uz, 1.06, 1.55, 0.05, 0.05, 6), b.fid);
        LMK.put(matIvoryClass,new THREE.ConeGeometry(1.45, 0.52, 8).translate(ux, 2.68, uz), b.fid);
      }
      /* Compact courtyard patio Ketapang Kencana & ornamental shrub-tree at street edge (strictly >= 4.2 m clear of walls!) */
      if (fcD >= 8.2) {
        ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
        for (const [duP, spP, scP] of [[-5.6, 11, 0.62], [5.6, 15, 0.85]]) {
          const [txP, tzP] = fM.P(duP, Math.min(fcD - 1.8, 7.6));
          if (distToAnyRoad(txP, tzP) > 2.0 && !isInsideAnyBuilding(txP, tzP, 4.2)) {
            ctx.state.EXTRA_TREES.push([txP, tzP, spP, scP, 0.55, 2]);
          }
        }
      }
    }
  });
  addDet('w521162567', (b) => buildCorridorCommercial(b, {
    H: 11.0, wallM: matWhiteClean, glassM: matTomSkyGls, trimM: matSilverAcp, roofKind: 'hip', roofTileM: matTerra,
  }));
  addDet('w156926467', (b) => {
    const { H, front } = buildCorridorCommercial(b, {
      H: 14.5, wallM: matSilverAcp, glassM: matTomSkyGls, trimM: matWhiteClean, fasciaMat: matMandiriNavy, fins: true,
    });
    mountCleanFasciaText(front, mat3DWht, 'MOBILINDO', H - 1.15, 0.92, 0.24, b.fid, { carrierMat: matMandiriNavy, plaque: true });
  });

  /* =========================================================================
     4) SOUTH-EAST SIDE OF JL. TOMANG RAYA (SW -> NE, EVEN NUMBERS No. 2 -> 30)
     ========================================================================= */

  /* 4A) w121716571: GEDUNG NET WAVE (No. 2) + w500586582 + 38m BTS TELECOM LATTICE TOWER */
  addDet('w121716571', ({ fid, ring, scaleR, cx, cz }) => {
    const H = 14.5;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.014)], -0.15, 0.75), fid);
    LMK.put(matWhiteClean, ext([safeInset(ring, 0.10)], 0.75, H - 0.45), fid);
    for (const e of edges(ring, 4.0)) {
      const [nx, nz] = outNormal(e, cx, cz);
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      recessedBayGrid(LMK, fE, {
        u0: 0.5, u1: e.l - 0.5, y0: 0.75, y1: H - 0.8, vFace: 0, outDir: sOut,
        cols: Math.max(3, Math.floor(e.l / 3.4)), floors: 4, pierW: 0.28, spandrelH: 0.76,
        recessD: 0.52, wallMat: matWhiteClean, glassMat: matTomBronzeG, fid,
      });
      for (const yL of [4.2, 7.6, 11.0]) {
        LMK.put(matWhiteClean, box(fE, e.l * 0.5, sOut * 0.34, yL, e.l + 0.3, 0.38, 0.78), fid);
      }
    }
    roofAssembly(ring, H - 0.45, fid, {
      kind: 'flat_parapet',
      matParapet: matWhiteClean, matCoping: matSilverAcp, matDeck: matDarkMull,
      matMech: matSilverAcp, matLouver: matDarkMull, parapetH: 0.95, parapetT: 0.50, withPenthouse: true, penthouseH: 1.8,
    });
    const front = pickBestEdge(ring, cx, cz, S_FACE_DX, S_FACE_DZ, 4.5);
    mountCleanFasciaText(front, mat3DNvy, 'NET WAVE', H - 0.95, 0.88, 0.24, fid, { carrierMat: matWhiteClean, plaque: true });
    const fcD = safeForecourtDepth(front, 12.0, 2.2);
    if (front && fcD >= 4.5) gg.composeCommercialForecourt(front.fMidOut, { len: front.l * 0.96, depth: fcD, fid });
  });
  addDet('w500586582', (b) => buildCorridorCommercial(b, {
    H: 11.0, wallM: matWhiteClean, glassM: matTomSkyGls, trimM: matSilverAcp, frontDx: S_FACE_DX, frontDz: S_FACE_DZ,
  }));

  /* 38 m Tapered 4-Legged Steel BTS Telecom Lattice Tower behind No. 2 */
  {
    const bx = -3358.0, bz = -474.5;
    if (distToAnyRoad(bx, bz) > 2.2) {
      const fb = frame(bx, bz, CORR_ANG);
      LMK.put(matAndesite, box(fb, 0, 0, -0.15, 4.6, 0.55, 4.6), -1);
      const towerH = 36.5, rBot = 1.65, rTop = 0.46, nBays = 9;
      const legOffsets = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      const putSeg = (pA, pB, rad, mat) => {
        const dx = pB[0] - pA[0], dy = pB[1] - pA[1], dz = pB[2] - pA[2];
        const len = Math.hypot(dx, dy, dz);
        if (len < 0.05) return;
        const g = new THREE.CylinderGeometry(rad, rad, len, 6);
        g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / len, dy / len, dz / len)));
        g.translate((pA[0] + pB[0]) * 0.5, (pA[1] + pB[1]) * 0.5, (pA[2] + pB[2]) * 0.5);
        LMK.put(mat, g, -1);
      };
      for (let i = 0; i < nBays; i++) {
        const t0 = i / nBays, t1 = (i + 1) / nBays;
        const y0 = 0.40 + t0 * towerH, y1 = 0.40 + t1 * towerH;
        const r0 = THREE.MathUtils.lerp(rBot, rTop, t0), r1 = THREE.MathUtils.lerp(rBot, rTop, t1);
        const c0 = legOffsets.map(([su, sv]) => { const [wx, wz] = fb.P(su * r0, sv * r0); return [wx, y0, wz]; });
        const c1 = legOffsets.map(([su, sv]) => { const [wx, wz] = fb.P(su * r1, sv * r1); return [wx, y1, wz]; });
        for (let k = 0; k < 4; k++) {
          const kn = (k + 1) % 4;
          putSeg(c0[k], c1[k], 0.085, matGalvSteel);
          putSeg(c1[k], c1[kn], 0.055, matGalvSteel);
          putSeg(c0[k], c1[kn], 0.042, matGalvSteel);
          putSeg(c0[kn], c1[k], 0.042, matGalvSteel);
        }
      }
      LMK.put(matGalvSteel, cyl(bx, bz, 0.40 + towerH, 0.16, 1.35, 1.35, 8), -1);
      for (let a = 0; a < 4; a++) {
        const ang = (a / 4) * Math.PI * 2 + 0.3;
        const px = bx + Math.cos(ang) * 1.05, pz = bz + Math.sin(ang) * 1.05;
        LMK.put(matWhiteClean, box(frame(px, pz, ang), 0, 0, towerH - 0.6, 0.18, 1.85, 0.42), -1);
      }
      LMK.put(matWhiteClean, cyl(bx + 0.65, bz, towerH - 3.2, 0.32, 0.55, 0.55, 10), -1);
      LMK.put(matGalvSteel,  cyl(bx, bz, 0.40 + towerH, 4.2, 0.06, 0.04, 6), -1);
      LMK.put(mat3DRed,      cyl(bx, bz, 4.6 + towerH, 0.35, 0.18, 0.18, 8), -1);
    }
  }

  /* 4B) HERO: w500586567 — PT HALIM SAKTI PRATAMA (Jl. Tomang Raya No. 4, 1:1 `halim_sakti.jpg`!) */
  addDet('w500586567', ({ fid, ring, scaleR, cx, cz }) => {
    const H = 15.6;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.014)], -0.15, 0.68), fid);
    LMK.put(matWhiteClean, ext([safeInset(ring, 0.10)], 0.68, H - 1.15), fid);
    /* Bold projecting white neo-classical cornice crown (`halim_sakti.jpg`!) */
    LMK.put(matWhiteClean, ext([offsetRing(ring, 0.55)], H - 1.15, H + 0.15), fid);
    roofAssembly(ring, H + 0.15, fid, {
      kind: 'flat_parapet',
      matParapet: matWhiteClean, matCoping: matSilverAcp, matDeck: matDarkMull,
      matMech: matSilverAcp, matLouver: matDarkMull, parapetH: 0.55, parapetT: 0.48, withPenthouse: true, penthouseH: 1.8,
    });

    const front = pickBestEdge(ring, cx, cz, S_FACE_DX, S_FACE_DZ, 6.0);
    if (front) {
      const fM = front.fMidOut;
      const wF = front.l;
      /* 4 Full-height fluted white pilasters + 3 bays of punched dark-framed square windows (`halim_sakti.jpg`!) */
      const pilSpan = wF * 0.72;
      const uStart = -wF * 0.44;
      for (let k = 0; k < 4; k++) {
        const uP = uStart + (k / 3) * pilSpan;
        LMK.put(matWhiteClean, box(fM, uP, 0.24, 0.68, 1.08, H - 1.83, 0.52), fid);
        LMK.put(matCreamStone, box(fM, uP, 0.28, 0.68, 1.24, 0.55, 0.62), fid);
        LMK.put(matCreamStone, box(fM, uP, 0.28, H - 1.55, 1.28, 0.42, 0.64), fid);
        if (k < 3) {
          const uMid = uP + (pilSpan / 3) * 0.5;
          for (const yW of [4.8, 8.2, 11.6]) {
            /* Punched dark window recessed inside crisp mullion reveal */
            LMK.put(matDarkMull,    box(fM, uMid, -0.02, yW, 1.65, 1.85, 0.16), fid);
            LMK.put(matTomBronzeG,  box(fM, uMid, -0.14, yW + 0.10, 1.45, 1.65, 0.12), fid);
          }
        }
      }
      /* Curved right-hand corner drum bay with horizontal wrap-around ribbon windows (`halim_sakti.jpg` right!) */
      const [crx, crz] = fM.P(wF * 0.36, -1.8);
      LMK.put(matWhiteClean, cyl(crx, crz, 0.68, H - 1.83, 2.85, 2.85, 14), fid);
      for (const yW of [4.8, 8.2, 11.6]) {
        LMK.put(matTomBronzeG, cyl(crx, crz, yW, 1.68, 2.92, 2.92, 14), fid);
      }
      LMK.put(matWhiteClean, cyl(crx, crz, H - 1.15, 1.30, 3.35, 3.35, 14), fid);

      /* Curved white entry canopy with 3D silver "PT. HALIM SAKTI" letters */
      LMK.put(matWhiteClean, box(fM, 0.4, 1.45, 3.35, 5.8, 0.58, 2.8), fid);
      for (const su of [-2.0, 2.8]) {
        const [cxC, czC] = fM.P(su, 2.45);
        LMK.put(matWhiteClean, cyl(cxC, czC, 0.0, 3.38, 0.24, 0.24, 10), fid);
      }
      const [hsx, hsz] = fM.P(0.4, 2.88);
      put3DText(LMK, matGalvSteel, 'PT HALIM SAKTI', hsx, 3.48, hsz, front.nx, front.nz, 0.42, 0.14, fid, 0.10, 0.08);

      /* Manicured continuous green front hedge wall on white-and-charcoal plinth + red fire hydrant (`halim_sakti.jpg`!) */
      const fcD = safeForecourtDepth(front, 13.5, 2.2);
      if (fcD >= 5.5) {
        gg.composeCommercialForecourt(fM, {
          len: wF * 0.96, depth: fcD, pedDepth: 3.6, parkingBays: false, bollards: false, planters: false, fid,
        });
        const vHdg = fcD - 1.6;
        const wHdg = wF * 0.76;
        LMK.put(matDarkMull,   box(fM, -wF * 0.08, vHdg, 0.04, wHdg, 0.34, 0.42), fid);
        LMK.put(matWhiteClean, box(fM, -wF * 0.08, vHdg, 0.38, wHdg + 0.08, 0.22, 0.48), fid);
        LMK.put(matHedgeGreen, box(fM, -wF * 0.08, vHdg, 0.60, wHdg - 0.12, 1.05, 0.62), fid);
        /* Red street fire hydrant + twin red protection bollards (`halim_sakti.jpg` center foreground!) */
        const [hyx, hyz] = fM.P(-0.8, vHdg + 0.72);
        if (distToAnyRoad(hyx, hyz) > 1.5) {
          LMK.put(matJneRed, cyl(hyx, hyz, 0.05, 0.72, 0.14, 0.12, 8), fid);
          LMK.put(matJneRed, cyl(hyx - 0.36, hyz, 0.05, 0.78, 0.06, 0.06, 6), fid);
          LMK.put(matJneRed, cyl(hyx + 0.36, hyz, 0.05, 0.78, 0.06, 0.06, 6), fid);
        }
      }
    }
  });

  /* 4C) HERO: w497108668 — JNE TOMANG 6 (Jl. Tomang Raya No. 6, Flagship 24-Hour Counter & Hub!)
         `media_1796549001750_73e3de23.jpg` + `halim_sakti.jpg` left edge! */
  addDet('w497108668', ({ fid, ring, scaleR, cx, cz }) => {
    const H = 10.8;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.015)], -0.15, 0.65), fid);
    LMK.put(matWhiteClean, ext([safeInset(ring, 0.10)], 0.65, H - 0.35), fid);
    /* Pitched light-grey metal commercial roof (`media_1796549001750_73e3de23.jpg` & `halim_sakti.jpg` left!) */
    roofAssembly(ring, H - 0.35, fid, {
      kind: 'hip_eaves',
      matParapet: matJneNavy,
      matCoping: matSilverAcp,
      matRoofTile: matLightMetalRf,
      eaveOverhang: 0.85,
      ridgeRise: 2.5,
    });

    const front = pickBestEdge(ring, cx, cz, S_FACE_DX, S_FACE_DZ, 5.0);
    if (front) {
      const fM = front.fMidOut;
      const wF = front.l;
      /* Bright 24-hour customer counter glazing + upper office windows */
      recessedBayGrid(LMK, front.fE, {
        u0: 0.7, u1: wF - 0.7, y0: 0.65, y1: 3.95, vFace: 0, outDir: front.sOut,
        cols: 3, floors: 1, pierW: 0.48, spandrelH: 0.32, recessD: 0.65,
        wallMat: matWhiteClean, glassMat: w1SkyGlass, fid,
      });
      recessedBayGrid(LMK, front.fE, {
        u0: 0.7, u1: wF - 0.7, y0: 5.4, y1: H - 0.75, vFace: 0, outDir: front.sOut,
        cols: 4, floors: 1, pierW: 0.52, spandrelH: 0.68, recessD: 0.50,
        wallMat: matWhiteClean, glassMat: matTomSkyGls, fid,
      });

      /* Full-width JNE Navy + Red Storefront Fascia + Covered Customer/Kurir Drop-Off Canopy */
      LMK.put(matJneNavy,    box(fM, 0, 0.32, 4.15, wF * 0.96, 1.38, 0.48), fid);
      LMK.put(matJneRed,     box(fM, 0, 0.36, 3.92, wF * 0.96, 0.24, 0.52), fid);
      LMK.put(matSilverAcp,  box(fM, 0, 2.25, 3.82, wF * 0.92, 0.32, 4.2), fid);
      LMK.put(matJneRed,     box(fM, 0, 4.36, 3.90, wF * 0.92, 0.18, 0.12), fid);
      for (const su of [-wF * 0.38, 0, wF * 0.38]) {
        const [cxC, czC] = fM.P(su, 3.95);
        LMK.put(matGalvSteel, cyl(cxC, czC, 0.0, 3.85, 0.14, 0.14, 8), fid);
      }
      /* True 3D JNE Express Emblem + "TOMANG 6" + Western Union yellow badge (`halim_sakti.jpg` left!) */
      const [jx, jz] = fM.P(-wF * 0.16, 0.58);
      emit3DJneSignAssembly(jx, 4.88, jz, front.nx, front.nz, 1.02, fid, true);
      registerSightline(...fM.P(0, 8.0), 10.8);
      const [t6x, t6z] = fM.P(wF * 0.24, 0.60);
      put3DText(LMK, mat3DWht, 'TOMANG 6', t6x, 4.62, t6z, front.nx, front.nz, 0.56, 0.18, fid, 0.08, 0.08);
      /* Yellow-and-black Western Union sign plaque seen in `halim_sakti.jpg` far left! */
      LMK.put(mat3DGld,    box(fM, wF * 0.34, 0.44, 6.25, 2.35, 0.62, 0.16), fid);
      LMK.put(matDarkMull, box(fM, wF * 0.34, 0.48, 6.42, 2.15, 0.20, 0.18), fid);

      /* Bustling 24-Hour JNE Tomang 6 Forecourt: Roadside JNE Totem + Kurir/Ojol Motorbikes + JNE Blind Vans! */
      const fcD = safeForecourtDepth(front, 14.8, 2.0);
      if (fcD >= 5.5) {
        gg.composeCommercialForecourt(fM, {
          len: wF * 0.98, depth: fcD, pedDepth: 3.6, parkingBays: false, bollards: false, planters: false, fid,
        });
        const [tx, tz] = fM.P(-wF * 0.42, fcD - 1.5);
        putJnePylonTotem(tx, tz, front.nx, front.nz);
        for (let m = 0; m < 7; m++) {
          const [mx, mz] = fM.P(-wF * 0.34 + m * 1.65, 3.2);
          putMoto(mx, mz, fM.a + Math.PI * 0.5, m % 2 === 0 ? matJneRed : matCarBlk, m % 3 !== 1);
        }
        const vVan = Math.min(fcD - 2.8, 9.2);
        putJneBoxVan(...fM.P(-2.4, vVan), fM.a + Math.PI * 0.5, true);
        putJneBoxVan(...fM.P( 3.2, vVan), fM.a + Math.PI * 0.5, false);
      }
    }
  });

  /* 4D) SOUTH BANKING & COMMERCIAL SHOPHOUSE ROW (No. 8 - 14: Mandiri, Bank DKI, BTN, Ruko 10B/12, Maybank)
         Varied heights, mix of terracotta hipped roofs & neutral wall-aligned parapets — ZERO yellow/orange roof boxes! */
  addDet('w497108763', (b) => {
    const { front } = buildCorridorCommercial(b, {
      H: 12.2, wallM: matWhiteClean, glassM: matTomSkyGls, trimM: matSilverAcp,
      fasciaMat: matMandiriNavy, frontDx: S_FACE_DX, frontDz: S_FACE_DZ,
    });
    if (front) {
      mountLogoFlushOnRing(ctx, b.scaleR(b.ring, 1.01), b.cx, b.cz, S_FACE_DX, S_FACE_DZ, 4.35, Math.min(8.5, front.l * 0.78), 2.2, logoMandiri, {
        off: 0.42, backing: { mat: matMandiriNavy, depth: 0.34, fid: b.fid }, label: 'mandiriTomang8',
      });
    }
  });
  addDet('w497108826', (b) => {
    const { H, front } = buildCorridorCommercial(b, {
      H: 11.2, wallM: matWhiteClean, glassM: matTomSkyGls, trimM: matSilverAcp,
      roofKind: 'hip', roofTileM: matTerra, fasciaMat: matJneRed, frontDx: S_FACE_DX, frontDz: S_FACE_DZ,
    });
    mountCleanFasciaText(front, mat3DWht, 'BANK DKI', H - 1.10, 0.78, 0.20, b.fid, { carrierMat: matJneRed, plaque: true });
  });
  addDet('w497108686', (b) => {
    const { H, front } = buildCorridorCommercial(b, {
      H: 12.2, wallM: matCreamStone, glassM: matTomSkyGls, trimM: matSilverAcp,
      fasciaMat: matJneNavy, frontDx: S_FACE_DX, frontDz: S_FACE_DZ,
    });
    mountCleanFasciaText(front, mat3DGld, 'BTN', H - 1.15, 0.92, 0.24, b.fid, { carrierMat: matJneNavy, plaque: true });
  });
  addDet('w498165293', (b) => buildCorridorCommercial(b, {
    H: 10.2, wallM: matIvoryClass, glassM: matTomBronzeG, trimM: matCreamStone,
    roofKind: 'hip', roofTileM: matDarkBrownRf, frontDx: S_FACE_DX, frontDz: S_FACE_DZ,
  }));
  addDet('w498165288', (b) => buildCorridorCommercial(b, {
    H: 12.8, wallM: matCreamStone, glassM: matTomSkyGls, trimM: matSilverAcp,
    roofKind: 'hip', roofTileM: matTerra, frontDx: S_FACE_DX, frontDz: S_FACE_DZ,
  }));
  addDet('w497108844', (b) => {
    const { H, front, fcD } = buildCorridorCommercial(b, {
      H: 12.5, wallM: matSilverAcp, glassM: matTomBronzeG, trimM: matDarkMull,
      fasciaMat: matDarkMull, frontDx: S_FACE_DX, frontDz: S_FACE_DZ,
    });
    if (front) {
      LMK.put(mat3DGld, box(front.fMidOut, 0, 0.36, 4.35, front.l * 0.88, 0.36, 0.14), b.fid);
      mountCleanFasciaText(front, mat3DGld, 'Maybank', H - 1.15, 0.95, 0.24, b.fid, { carrierMat: matDarkMull, plaque: true });
      if (fcD >= 7.5) {
        for (const u of [-5.5, 0, 5.5]) {
          const [px, pz] = front.fMidOut.P(u, fcD - 2.6);
          putCar(px, pz, front.fMidOut.a + Math.PI * 0.5, u === 0 ? matCarBlk : matCarWht);
        }
      }
    }
  });

  /* 4E) HERO: w122160004 & w122159896 — KANWIL DJP JAKARTA BARAT (Jl. Tomang Raya No. 16-18)
         1:1 `kanwil_djp_1.jpg` + `media_1796549001750_73e3de23.jpg`! */
  addDet('w122160004', ({ fid, ring, scaleR, cx, cz }) => {
    const H = 24.5;
    /* 1) Grounded stone podium + recessed luminous aqua-teal ribbon-glazing core */
    LMK.put(matAndesite,   ext([scaleR(ring, 1.015)], -0.15, 1.05), fid);
    LMK.put(matSilverAcp,  ext([safeInset(ring, 0.12)], 1.05, 4.65), fid);
    LMK.put(matDjpTealGls, ext([safeInset(ring, 0.56)], 4.65, H - 0.65), fid);

    /* 2) Crisp light-silver horizontal ACP spandrel bands + turquoise-teal trim lines (`kanwil_djp_1.jpg`!) */
    const spRing = offsetRing(ring, 0.06);
    const trimRing = offsetRing(ring, 0.14);
    for (let y = 4.65; y < H - 1.2; y += 3.35) {
      LMK.put(matSilverAcp,   ext([spRing], y, y + 1.12), fid);
      LMK.put(matDjpTrimTeal, ext([trimRing], y + 1.08, y + 1.24), fid);
    }
    LMK.put(matSilverAcp, ext([offsetRing(ring, 0.10)], H - 1.35, H - 0.20), fid);

    /* Fine dark vertical mullions inside recessed ribbon windows */
    for (const e of polyEdges(ring, 5.0)) {
      const nM = Math.max(4, Math.floor(e.l / 2.4));
      for (let k = 1; k < nM; k++) {
        LMK.put(matDarkMull, box(e.fr, (k / nM) * e.l, -e.outS * 0.34, 4.65, 0.12, H - 5.9, 0.22), fid);
      }
    }

    /* 3) Stepped Square Architectural Crown (`media_1796549001750_73e3de23.jpg` concentric square roof!) */
    roofAssembly(ring, H - 0.20, fid, {
      kind: 'flat_parapet',
      matParapet: matSilverAcp, matCoping: matWhiteClean, matDeck: matDarkMull,
      parapetH: 0.95, parapetT: 0.55, withPenthouse: false,
    });
    const crownRing = scaleR(ring, 0.74);
    LMK.put(matSilverAcp,  ext([crownRing], H - 0.25, H + 2.55), fid);
    LMK.put(matDjpTealGls, ext([safeInset(crownRing, 0.38)], H + 0.35, H + 2.05), fid);
    roofAssembly(crownRing, H + 2.55, fid, {
      kind: 'flat_parapet',
      matParapet: matSilverAcp, matCoping: matWhiteClean, matDeck: matDarkMull,
      matMech: matCoolGreyAcp, matLouver: matDarkMull, parapetH: 0.72, parapetT: 0.42, withPenthouse: true, penthouseH: 1.7,
    });

    const front = pickBestEdge(ring, cx, cz, S_FACE_DX, S_FACE_DZ, 8.0);
    if (front) {
      const fM = front.fMidOut;
      const wF = front.l;
      recessedBayGrid(LMK, front.fE, {
        u0: 1.0, u1: wF - 1.0, y0: 1.05, y1: 4.55, vFace: 0, outDir: front.sOut,
        cols: 5, floors: 1, pierW: 0.62, spandrelH: 0.36, recessD: 0.68,
        wallMat: matSilverAcp, glassMat: matDjpTealGls, fid,
      });

      /* Wide Silver ACP Porte-Cochere + Dark Kemenkeu/DJP Institutional Frieze (`kanwil_djp_1.jpg`!) */
      const pc = groundedPorteCochere(front, fid, {
        matDeck: matAndesite, matColumn: matSilverAcp, matFascia: matSilverAcp,
        matSoffit: matDarkMull, matGlow: lbGlow, width: Math.min(16.0, wF * 0.58), depth: 4.6, clearH: 4.25, nCols: 4,
      });
      if (pc) {
        LMK.put(matBlackGran, box(fM, 0, 4.65, 5.28, pc.width * 0.94, 0.96, 0.36), fid);
        const [txD, tzD] = fM.P(0, 4.86);
        put3DText(LMK, mat3DWht, 'KEMENTERIAN KEUANGAN RI', txD, 5.82, tzD, front.nx, front.nz, 0.28, 0.08, fid, 0.10, 0.06);
        put3DText(LMK, mat3DGld, 'KANWIL DJP JAKARTA BARAT', txD, 5.38, tzD, front.nx, front.nz, 0.36, 0.10, fid, 0.10, 0.08);
      }

      /* Forecourt (`kanwil_djp_1.jpg`): Polished Black Granite Monument Sign + Official Kemenkeu Emblem + Row of Royal Palms! */
      const fcD = safeForecourtDepth(front, 16.5, 2.2);
      if (fcD >= 7.0) {
        gg.composeCommercialForecourt(fM, {
          len: wF * 0.98, depth: fcD, pedDepth: 5.0, parkingBays: true, bollards: false, planters: true, fid,
        });
        const vWall = fcD - 1.9;
        /* Natural grey stone retaining planter wall along sidewalk + lush green shrubs (`kanwil_djp_1.jpg` foreground!) */
        LMK.put(matAndesite,   box(fM, -wF * 0.16, vWall, 0.04, wF * 0.58, 0.62, 0.75), fid);
        LMK.put(matHedgeGreen, box(fM, -wF * 0.16, vWall - 0.15, 0.66, wF * 0.54, 0.55, 0.85), fid);
        /* Polished Black Granite Monument Sign with Official Kemenkeu Crest */
        const [mxD, mzD] = fM.P(1.2, vWall + 0.10);
        registerSightline(mxD, mzD, 9.5);
        const monD = monumentPylon(mxD, mzD, front.nx, front.nz, fid, {
          matBase: matAndesite, matBody: matBlackGran, matTrim: matCharcAcp, matAccent: mat3DGld,
          w: 5.8, h: 1.95, d: 0.52,
        });
        mountLogoOnFrame(ctx, monD.fr, 0, 0.30, 1.15, 5.4, 1.55, 0, logoKemenkeuDjp, { label: 'kanwilDjpMon' });

        /* Iconic Row of Slender Royal/Foxtail Palms (`sp = 3`) along the Kanwil DJP front garden wall (`kanwil_djp_1.jpg`!) */
        ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
        for (const uPalm of [-11.0, -7.2, -3.4, 6.2, 10.2]) {
          const [px, pz] = fM.P(uPalm, vWall - 0.4);
          if (distToAnyRoad(px, pz) > 2.2 && !isInsideAnyBuilding(px, pz, 4.0)) {
            ctx.state.EXTRA_TREES.push([px, pz, 3, 0.84, 0.55, 2]);
          }
        }
        putFlagpoles(...fM.P(-2.0, vWall - 2.4), fM.a, 2);
        for (const uC of [-8.5, -5.0, 6.8, 10.2]) {
          const [cxP, czP] = fM.P(uC, Math.min(fcD - 4.6, 8.2));
          putCar(cxP, czP, fM.a + Math.PI * 0.5, uC < 0 ? matCarBlk : matCarSilv);
        }
      }
    }
  });

  /* Kanwil DJP East Companion Wing (`w122159896`, 5F matching silver-white ACP & aqua-teal ribbon glass!) */
  addDet('w122159896', ({ fid, ring, scaleR, cx, cz }) => {
    const H = 18.5;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.014)], -0.15, 0.95), fid);
    LMK.put(matSilverAcp,  ext([safeInset(ring, 0.12)], 0.95, 4.45), fid);
    LMK.put(matDjpTealGls, ext([safeInset(ring, 0.52)], 4.45, H - 0.55), fid);
    for (let y = 4.45; y < H - 1.0; y += 3.35) {
      LMK.put(matSilverAcp,   ext([offsetRing(ring, 0.06)], y, y + 1.08), fid);
      LMK.put(matDjpTrimTeal, ext([offsetRing(ring, 0.12)], y + 1.04, y + 1.18), fid);
    }
    roofAssembly(ring, H - 0.55, fid, {
      kind: 'flat_parapet',
      matParapet: matSilverAcp, matCoping: matWhiteClean, matDeck: matDarkMull,
      matMech: matCoolGreyAcp, matLouver: matDarkMull, parapetH: 0.95, parapetT: 0.50, withPenthouse: true, penthouseH: 1.8,
    });
    const front = pickBestEdge(ring, cx, cz, S_FACE_DX, S_FACE_DZ, 6.0);
    const fcD = safeForecourtDepth(front, 15.0, 2.2);
    if (front && fcD >= 5.5) gg.composeCommercialForecourt(front.fMidOut, { len: front.l * 0.96, depth: fcD, parkingBays: true, fid });
  });

  /* 4F) w122159953 (Terracotta Skylight Pavilion No. 20), w498169426 (No. 22), w497108672 (SMBC / BTPN),
         & w498169372 + w498169367 (Kemuning Red-Roofed Garden Pavilions SW of JAGAT!) */
  addDet('w122159953', ({ fid, ring, scaleR, cx, cz }) => {
    /* Verified in `media_1796549001752_246868c8.jpg`: bright terracotta hipped roof with central blue-glass skylight! */
    const H = 11.8;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.014)], -0.15, 0.78), fid);
    LMK.put(matCreamStone, ext([safeInset(ring, 0.10)], 0.78, H - 0.35), fid);
    perimeterHipRoof(ring, H - 0.35, fid, {
      matRoofTile: matTerra, matFascia: matWhiteClean, matDeck: matTomSkyGls, matRidge: matWhiteClean,
      eaveOut: 0.95, ridgeInset: 4.8, rise: 3.4, tiered: false,
    });
    /* Central glazed atrium skylight lantern atop ridge (`media_1796549001752_246868c8.jpg`!) */
    const sb = safeRoofBox(ring, { maxW: 12.0, maxD: 6.5, margin: 4.5 });
    if (sb) {
      LMK.put(matSilverAcp, box(sb.fr, sb.cu, sb.cv, H + 2.4, sb.pw, 0.55, sb.pd), fid);
      LMK.put(w1SkyGlass,   box(sb.fr, sb.cu, sb.cv, H + 2.95, sb.pw - 0.4, 0.38, sb.pd - 0.4), fid);
    }
    const front = pickBestEdge(ring, cx, cz, S_FACE_DX, S_FACE_DZ, 6.0);
    const fcD = safeForecourtDepth(front, 14.5, 2.2);
    if (front && fcD >= 5.0) gg.composeCommercialForecourt(front.fMidOut, { len: front.l * 0.96, depth: fcD, fid });
  });

  addDet('w498169426', (b) => buildCorridorCommercial(b, {
    H: 11.2, wallM: matIvoryClass, glassM: matTomBronzeG, trimM: matCreamStone,
    roofKind: 'hip', roofTileM: matTerra, frontDx: S_FACE_DX, frontDz: S_FACE_DZ,
  }));

  addDet('w497108672', (b) => {
    const { front } = buildCorridorCommercial(b, {
      H: 12.5, wallM: matWhiteClean, glassM: matTomSkyGls, trimM: matSilverAcp,
      roofKind: 'hip', roofTileM: matLightMetalRf, fasciaMat: matHedgeGreen, frontDx: S_FACE_DX, frontDz: S_FACE_DZ,
    });
    if (front) {
      mountLogoFlushOnRing(ctx, b.scaleR(b.ring, 1.01), b.cx, b.cz, S_FACE_DX, S_FACE_DZ, 4.35, Math.min(9.5, front.l * 0.72), 2.4, logoSmbc, {
        off: 0.42, backing: { mat: matWhiteClean, depth: 0.34, fid: b.fid }, label: 'smbcTomang',
      });
    }
  });

  for (const pid of ['w498169372', 'w498169367']) {
    addDet(pid, (b) => buildCorridorCommercial(b, {
      H: 9.5, wallM: matIvoryClass, glassM: matTomBronzeG, trimM: matWhiteClean,
      roofKind: 'hip', roofTileM: matTerra, eaveOverhang: 0.95, ridgeRise: 3.1,
      frontDx: S_FACE_DX, frontDz: S_FACE_DZ, canopy: false,
    }));
  }

  /* 4G) HERO: w156915063 — JAGAT OFFICE BUILDING / JOB (Jl. Tomang Raya No. 28, Sindhu Hadiprana & Studio Sa_e)
         1:1 `jagat_1.jpg` & `jagat_archdaily.jpg`!
         5 Interlocking Asymmetrical Vertical Volumes (Blue Curtain-Wall + Vertical Concrete Brise-Soleil Fins
         + Rooftop Setback Greenery + Warm-Lit Recessed Lobby + Giant Freestanding 3D "JAGAT" Ground Wordmark)! */
  addDet('w156915063', ({ fid, ring, cx, cz }) => {
    const front = pickBestEdge(ring, cx, cz, S_FACE_DX, S_FACE_DZ, 12.0);
    if (!front) return;
    /* Local architectural frame `fJ`:
       - origin at parcel centroid `(cx, cz)`, `u` parallel to front street wall (`left -> right` when viewed from Tomang Raya!),
       - `+v` pointing strictly OUTWARD toward Jl. Tomang Raya (`front.nx, front.nz`)! */
    const fJ = frame(cx, cz, front.fMidOut.a);
    const uvPts = ring.map(([x, z]) => [(x - cx) * fJ.u[0] + (z - cz) * fJ.u[1], (x - cx) * fJ.v[0] + (z - cz) * fJ.v[1]]);
    const uMin = Math.min(...uvPts.map(p => p[0])), uMax = Math.max(...uvPts.map(p => p[0]));
    const vMin = Math.min(...uvPts.map(p => p[1])), vMax = Math.max(...uvPts.map(p => p[1]));
    const totalW = Math.max(24.0, (uMax - uMin) * 0.88);
    const bldgD  = Math.max(18.0, (vMax - vMin) * 0.62);
    const vCenter = vMax - bldgD * 0.5 - 3.2; // Set back ~3.2m inside front parcel edge for arrival court!

    /* 1) Grounded Podium & Warm-Lit Double-Height Recessed Lobby (`jagat_archdaily.jpg` golden interior glow!) */
    LMK.put(matBlackGran, box(fJ, 0, vCenter, -0.15, totalW + 0.8, 0.85, bldgD + 0.8), fid);
    LMK.put(matSilverAcp, box(fJ, 0, vCenter - 0.5, 0.70, totalW * 0.96, 4.45, bldgD * 0.92), fid);
    LMK.put(matJagatGls,  box(fJ, 0, vCenter + bldgD * 0.44, 0.75, totalW * 0.88, 4.30, 0.42), fid);
    /* Warm-lit golden architectural lobby portal & ceiling soffit wash */
    LMK.put(matIvoryClass,box(fJ, 0, vCenter + bldgD * 0.36, 0.75, totalW * 0.36, 4.10, 2.2), fid);
    LMK.put(lbGlow,       box(fJ, 0, vCenter + bldgD * 0.40, 4.65, totalW * 0.34, 0.14, 1.8), fid);

    /* 2) 5 Interlocking Asymmetrical Stepped Vertical Volumes (`jagat_archdaily.jpg` & `jagat_1.jpg`!):
          When viewed from Jl. Tomang Raya (looking -v, so left = +u or -u? Let's check handedness!):
          In `frame(cx, cz, ry)`: `u = (cos ry, sin ry)`, `v = (-sin ry, cos ry)`.
          Looking FROM street (`+v`) TOWARD building (`-v`): screen-RIGHT is `-u` and screen-LEFT is `+u`!
          Wait: check cross product `viewDir = -v = (sin ry, -cos ry)`:
          `right = viewDir x Y_up = (-cos ry, 0, -sin ry) = -u`! YES! Screen-LEFT is `+u`, Screen-RIGHT is `-u`!
          Let's arrange the 5 signature volumes across `u` from Screen-LEFT (`+u`) to Screen-RIGHT (`-u`) matching `jagat_archdaily.jpg`:
          - Vol 1 (Far Left, `u = +0.39*W`): 6F (`21.5 m`) sleek blue curtain-wall wing (stepped back slightly)
          - Vol 2 (Mid Left, `u = +0.19*W`): 8.5F (`30.5 m`) vertical concrete brise-soleil fin tower + lower 3F projecting glass bay!
          - Vol 3 (Center Spine, `u = -0.01*W`): 10F (`36.0 m` peak!) full-height sky-blue glass lantern tower!
          - Vol 4 (Mid Right, `u = -0.21*W`): 8F (`28.5 m`) dense vertical concrete brise-soleil fin tower!
          - Vol 5 (Far Right, `u = -0.39*W`): 5F (`18.5 m`) stepped blue glass wing! */
    const vols = [
      { uFrac:  0.39, wFrac: 0.19, vShift: -1.1, dFrac: 0.84, H: 21.5, style: 'glass', garden: true },
      { uFrac:  0.19, wFrac: 0.21, vShift: -0.2, dFrac: 0.92, H: 30.5, style: 'fins',  lowGlassProj: true },
      { uFrac: -0.01, wFrac: 0.20, vShift:  0.9, dFrac: 0.96, H: 36.0, style: 'glass', spine: true },
      { uFrac: -0.21, wFrac: 0.21, vShift:  0.1, dFrac: 0.92, H: 28.5, style: 'fins',  garden: true },
      { uFrac: -0.39, wFrac: 0.17, vShift: -1.2, dFrac: 0.82, H: 18.5, style: 'glass', garden: true },
    ];

    for (const v of vols) {
      const uC = v.uFrac * totalW;
      const wV = v.wFrac * totalW;
      const dV = v.dFrac * bldgD;
      const vC = vCenter + v.vShift;
      const y0 = 5.10, y1 = v.H;

      /* Inner blue reflective glass core + crisp flat roof cap */
      LMK.put(matJagatGls,  box(fJ, uC, vC, y0, wV - 0.16, y1 - y0, dV - 0.16), fid);
      LMK.put(matSilverAcp, box(fJ, uC, vC, y1, wV + 0.24, 0.55, dV + 0.24), fid);
      LMK.put(matDarkMull,  box(fJ, uC, vC, y1 + 0.55, wV - 0.55, 0.14, dV - 0.55), fid);

      /* Floor slab transom lines every 3.45 m */
      for (let yf = y0; yf < y1 - 0.5; yf += 3.45) {
        LMK.put(matSilverAcp, box(fJ, uC, vC, yf, wV + 0.10, 0.28, dV + 0.10), fid);
      }

      if (v.style === 'fins') {
        /* Signature Studio Sa_e Vertical Off-White Concrete Brise-Soleil Fins (`jagat_archdaily.jpg`!) */
        const yFin0 = v.lowGlassProj ? y0 + 10.35 : y0;
        const nFins = 5;
        for (let f = 0; f <= nFins; f++) {
          const du = uC - wV * 0.48 + (f / nFins) * (wV * 0.96);
          LMK.put(matSilverAcp, box(fJ, du, vC + dV * 0.5 + 0.18, yFin0, 0.34, y1 - yFin0 + 0.4, 0.62), fid);
          LMK.put(matSilverAcp, box(fJ, du, vC - dV * 0.5 - 0.18, yFin0, 0.34, y1 - yFin0 + 0.4, 0.62), fid);
        }
        /* Projecting 3-floor glass box at bottom of Mid-Left fin tower (`jagat_archdaily.jpg`!) */
        if (v.lowGlassProj) {
          LMK.put(matJagatGls,  box(fJ, uC, vC + 1.15, y0, wV + 0.12, 10.35, dV * 0.55), fid);
          LMK.put(matSilverAcp, box(fJ, uC, vC + 1.15, y0 + 10.30, wV + 0.32, 0.36, dV * 0.56), fid);
        }
      } else {
        /* Fine silver curtain-wall vertical mullions on glazed volumes */
        for (const mf of [-0.48, -0.16, 0.16, 0.48]) {
          LMK.put(matSilverAcp, box(fJ, uC + mf * wV, vC + dV * 0.5 + 0.04, y0, 0.14, y1 - y0, 0.18), fid);
        }
      }

      /* Rooftop Setback Sky-Garden Planters & Tropical Palms (`jagat_1.jpg` & `jagat_archdaily.jpg`!) */
      if (v.garden) {
        LMK.put(matHedgeGreen, box(fJ, uC, vC + dV * 0.32, y1 + 0.55, wV * 0.68, 0.58, 1.4), fid);
        const [gx, gz] = fJ.P(uC, vC + dV * 0.28);
        gg.emitRooftopPalm(gx, gz, y1 + 0.60, 0.92, fid);
      }
    }

    /* 3) Sleek Cantilevered Steel-and-Glass Lobby Canopy (`jagat_1.jpg`!) */
    const vFrontWall = vCenter + bldgD * 0.5;
    LMK.put(matCharcAcp,  box(fJ, 0, vFrontWall + 2.4, 4.75, totalW * 0.38, 0.36, 4.8), fid);
    LMK.put(w1SkyGlass,   box(fJ, 0, vFrontWall + 2.4, 5.12, totalW * 0.36, 0.12, 4.6), fid);
    LMK.put(lbGlow,       box(fJ, 0, vFrontWall + 2.2, 4.68, totalW * 0.30, 0.08, 3.6), fid);

    /* 4) GIANT FREESTANDING 3D BRUSHED-SILVER GROUND LETTERS "J A G A T" (`jagat_1.jpg` & `jagat_archdaily.jpg`!)
          Sitting atop the dark-granite & emerald-hedge front planter facing Jl. Tomang Raya! */
    const vFrontEdge = vMax - 0.8;
    const availD = Math.max(5.5, vFrontEdge - vFrontWall + 4.5);
    const fFront = frame(...fJ.P(0, vFrontWall), fJ.a);
    const safeD = safeForecourtDepth({ ...front, fMidOut: fFront, l: totalW }, availD, 2.0);
    if (safeD >= 5.0) {
      gg.composeCommercialForecourt(fFront, {
        len: totalW, depth: safeD, pedDepth: 4.2, parkingBays: true, bollards: false, planters: false, fid,
      });
      const vSign = Math.min(safeD - 2.2, 6.8);
      /* Manicured dark-granite & green-hedge planter wall across front court (`jagat_1.jpg`!) */
      LMK.put(matBlackGran,  box(fFront, -3.2, vSign, 0.04, totalW * 0.58, 0.72, 1.15), fid);
      LMK.put(matHedgeGreen, box(fFront, -3.2, vSign, 0.76, totalW * 0.55, 0.52, 0.95), fid);
      /* White architectural planter feature box on left (`jagat_1.jpg` & `jagat_archdaily.jpg` bottom-left!) */
      LMK.put(matWhiteClean, box(fFront, totalW * 0.28, vSign + 0.2, 0.04, 4.6, 1.25, 1.25), fid);
      LMK.put(matHedgeGreen, box(fFront, totalW * 0.28, vSign + 0.2, 1.29, 4.2, 0.48, 0.95), fid);

      /* Giant 3D freestanding illuminated "JAGAT" letters (`jagat_1.jpg` & `jagat_archdaily.jpg`!) */
      const [jx, jz] = fFront.P(-4.2, vSign + 0.35);
      put3DText(LMK, mat3DWht, 'JAGAT', jx, 1.28, jz, front.nx, front.nz, 1.48, 0.44, fid, 0.10, 0.14);
      registerSightline(jx, jz, 12.0);
      registerSightline(...fFront.P(4.0, vSign + 1.0), 10.0);
      /* Compact Ketapang Kencana & ornamental shade accents at far left/right forecourt corners (`jagat_1.jpg`!) */
      ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
      for (const [duJ, spJ, scJ] of [[totalW * 0.40, 11, 0.60], [-totalW * 0.42, 4, 0.64]]) {
        const [txJ, tzJ] = fFront.P(duJ, vSign + 0.6);
        if (distToAnyRoad(txJ, tzJ) > 2.0 && !isInsideAnyBuilding(txJ, tzJ, 4.4)) {
          ctx.state.EXTRA_TREES.push([txJ, tzJ, spJ, scJ, 0.55, 2]);
        }
      }

      if (safeD >= 9.0) {
        for (const uC of [-11.5, -7.5, -3.5, 2.5, 6.5, 10.5]) {
          const [px, pz] = fFront.P(uC, safeD - 2.6);
          putCar(px, pz, fFront.a + Math.PI * 0.38, uC < 0 ? matCarBlk : matCarWht);
        }
      }
    }
  });

  /* 4H) w497108730 (Bank Mandiri East Branch No. 30) & w156915040 (Masjid Jami' Nurul Huda on Jl. Kemuning!) */
  addDet('w497108730', (b) => {
    const { front } = buildCorridorCommercial(b, {
      H: 13.5, wallM: matWhiteClean, glassM: matTomSkyGls, trimM: matSilverAcp,
      fasciaMat: matMandiriNavy, frontDx: S_FACE_DX, frontDz: S_FACE_DZ,
    });
    if (front) {
      mountLogoFlushOnRing(ctx, b.scaleR(b.ring, 1.01), b.cx, b.cz, S_FACE_DX, S_FACE_DZ, 4.35, Math.min(9.5, front.l * 0.75), 2.3, logoMandiri, {
        off: 0.42, backing: { mat: matMandiriNavy, depth: 0.34, fid: b.fid }, label: 'mandiriTomang30',
      });
    }
  });

  addDet('w156915040', ({ fid, ring, scaleR, cx, cz }) => {
    /* Masjid Jami' Nurul Huda (`media_1796549001750_73e3de23.jpg` bottom-right on Jl. Kemuning!) */
    const H = 8.4, domeR = 5.2;
    LMK.put(matAndesite,    ext([scaleR(ring, 1.02)], -0.15, 0.72), fid);
    LMK.put(matWhiteClean,  ext([safeInset(ring, 0.16)], 0.72, H), fid);
    LMK.put(matDjpTealGls,  ext([safeInset(ring, 0.62)], 1.65, H - 1.25), fid);
    roofAssembly(ring, H, fid, {
      kind: 'flat_parapet',
      matParapet: matWhiteClean, matCoping: matEmeraldDome, matDeck: matDarkMull,
      parapetH: 0.90, parapetT: 0.48, withPenthouse: false,
    });
    LMK.put(matWhiteClean,  cyl(cx, cz, H - 0.1, 1.25, domeR + 0.25, domeR + 0.08, 18), fid);
    const gDm = new THREE.SphereGeometry(domeR, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52);
    gDm.scale(1, 0.86, 1);
    gDm.translate(cx, H + 1.10, cz);
    LMK.put(matEmeraldDome, (gDm.index ? gDm.toNonIndexed() : gDm), fid);
    LMK.put(w1Champ,        cyl(cx, cz, H + 1.10 + domeR * 0.86, 2.0, 0.22, 0.05, 8), fid);
    /* Slender white & emerald minaret tower at corner */
    const mxM = cx - domeR - 3.0, mzM = cz - domeR - 1.5;
    if (distToAnyRoad(mxM, mzM) > 1.4) {
      LMK.put(matWhiteClean,  cyl(mxM, mzM, -0.15, 16.2, 1.05, 0.78, 8), fid);
      LMK.put(matEmeraldDome, new THREE.ConeGeometry(1.15, 2.5, 8).translate(mxM, 17.3, mzM), fid);
    }
  });

  /* =========================================================================
     5) SIMPANG TOMANG TAX CAMPUSES (w518301830 KPP PRATAMA GROGOL PETAMBURAN — 1:1 APR 2025 GSV `zoneA_kpp_gsv.png`
        & w156915176 KPP PRATAMA PALMERAH)
     ========================================================================= */
  addDet('w518301830', ({ fid, ring, cx, cz }) => {
    const H = 15.6;
    /* 1) Full grounded charcoal-asphalt compound apron + mitered dark granite plinth (`-0.18 m`) */
    LMK.put(gg.matDriveAsphalt, ext([offsetRing(ring, 5.5)], -0.10, 0.03), fid);
    putMiteredBasePlinth(LMK, ctx.LK, { plinth: matBlackGran, trim: matSilverAcp }, ring, 0, 0.68, fid, { sink: 0.18, outBot: 0.24, outTop: 0.12 });
    /* 2) Articulated 4F light-silver/warm-grey ACP core + deeply recessed (`0.62 m`) dark ribbon glazing on ALL 4 sides */
    putRecessedFacadeRing(LMK, ctx.LK, {
      wall: matWhiteClean, glass: matTomSkyGls, slab: matSilverAcp, trim: matSilverAcp, dark: matDarkMull,
    }, ring, cx, cz, 0.68, H - 1.95, fid, {
      floorH: 3.32, bayW: 3.8, recess: 0.62, spandrelH: 0.96, pierW: 0.46, minEdge: 4.5, openingMode: 'framed',
    });
    /* 3) Signature Kemenkeu / DJP Royal-Blue & Golden-Yellow HOLLOW Parapet Crown + dark recessed waterproof deck! */
    LMK.put(matDarkMull,    ext([safeInset(ring, 0.45)], H - 0.60, H - 0.10), fid);
    LMK.put(mat3DGld,       hollowParapet(ring, H - 1.95, H - 1.45, 0.24, 0.58), fid);
    LMK.put(matMandiriNavy, hollowParapet(ring, H - 1.45, H + 0.58, 0.30, 0.64), fid);
    LMK.put(matSilverAcp,   hollowParapet(ring, H + 0.58, H + 0.76, 0.36, 0.76), fid);
    /* Fifth-facade roof zoning: offset louvered MEP yard + angled Solar PV array + concrete maintenance walkway */
    const rb = safeRoofBox(ring, { margin: 2.0 });
    if (rb) {
      const fR = frame(rb.cx, rb.cz, rb.ang);
      buildLouveredMepYard(LMK, ctx.LK, fR, {
        u: -rb.pw * 0.16, v: 0, yRoof: H - 0.08,
        w: Math.min(9.6, rb.pw * 0.46), d: Math.min(7.8, rb.pd * 0.62), h: 2.55, nFans: 3, withDucts: true,
      }, {
        pad: matAndesite, screen: matCoolGreyAcp, dark: matDarkMull, pipe: matGalvSteel,
      }, fid);
      /* Dual angled Solar PV arrays on east roof wing + raised concrete walkway */
      LMK.put(matSilverAcp, box(fR, rb.pw * 0.14, 0, H - 0.06, 1.45, 0.14, rb.pd * 0.72), fid);
      for (const sv of [-rb.pd * 0.24, rb.pd * 0.24]) {
        LMK.put(matGalvSteel, box(fR, rb.pw * 0.30, sv, H + 0.02, Math.min(4.8, rb.pw * 0.26), 0.32, 2.2), fid);
        LMK.put(matSolar,     box(fR, rb.pw * 0.30, sv, H + 0.34, Math.min(4.6, rb.pw * 0.25), 0.10, 2.1), fid);
      }
    }
    /* 4) Double-height front royal-blue portico facing Jl. Letjen S. Parman (-0.75, 0.66) + 3D "KPP PRATAMA" + black granite monument + terraced garden! */
    const front = pickBestEdge(ring, cx, cz, -0.78, 0.62, 6.0);
    if (front) {
      mountCleanFasciaText(front, mat3DGld, 'KPP PRATAMA', H - 0.65, 1.08, 0.28, fid, { carrierMat: matMandiriNavy, plaque: false });
      const pW = Math.min(16.0, front.l * 0.52);
      LMK.put(matCharcAcp,    box(front.fMidOut, 0, 2.6, 5.2, pW, 0.72, 5.2), fid);
      LMK.put(matMandiriNavy, box(front.fMidOut, 0, 2.6, 5.92, pW + 0.24, 0.34, 5.4), fid);
      for (const su of [-pW * 0.42, -pW * 0.16, pW * 0.16, pW * 0.42]) {
        LMK.put(matMandiriNavy, box(front.fMidOut, su, 4.65, -0.15, 0.58, 5.40, 0.58), fid);
      }
      const fcD = safeForecourtDepth(front, 13.5, 2.2);
      if (fcD >= 5.5) {
        gg.composeCommercialForecourt(front.fMidOut, {
          len: front.l + 4.0, depth: fcD, pedDepth: 3.0, parkingBays: false, bollards: true, planters: false, fid,
        });
        /* Multi-layered tropical front shrub garden + black granite Kemenkeu/DJP monument sign + black iron fence (`zoneA_kpp_gsv.png`!) */
        const gO = Math.min(fcD - 1.9, 8.8);
        LMK.put(gg.matLawnTurf, box(front.fMidOut, 0, gO, 0.05, front.l * 0.86, 0.14, 3.2), fid);
        LMK.put(matHedgeGreen,  box(front.fMidOut, -7.2, gO + 0.3, 0.18, 9.5, 0.88, 1.45), fid);
        LMK.put(matHedgeGreen,  box(front.fMidOut,  7.2, gO + 0.3, 0.18, 9.5, 0.88, 1.45), fid);
        LMK.put(matBlackGran,   box(front.fMidOut, -1.2, gO - 0.1, -0.15, 5.6, 2.15, 0.58), fid);
        LMK.put(mat3DGld,       box(front.fMidOut, -1.2, gO + 0.22, 1.35, 4.4, 0.18, 0.08), fid);
        mountLogoOnFrame(ctx, front.fMidOut, -1.2, gO + 0.32, 1.05, 4.6, 1.35, 0, logoKemenkeuDjp, { fid, label: 'kppGrogolMon' });
        /* Black iron vertical picket perimeter fence + twin flagpoles + guard post */
        for (let u = -front.l * 0.44; u <= front.l * 0.44; u += 2.2) {
          if (Math.abs(u - 6.5) < 3.4) continue; // driveway gate opening
          LMK.put(matDarkMull, box(front.fMidOut, u, fcD - 0.4, 0.0, 0.10, 1.65, 0.10), fid);
        }
        LMK.put(matDarkMull, box(front.fMidOut, -4.2, fcD - 0.4, 1.55, front.l * 0.52, 0.08, 0.08), fid);
        putFlagpoles(...front.fMidOut.P(4.2, gO - 2.2), front.fMidOut.a, 2);
        putGuardPost(...front.fMidOut.P(10.8, Math.min(fcD - 1.6, 7.2)), front.fMidOut.a, matMandiriNavy);
        /* Green-painted DKI bike lane strip along S. Parman curb */
        LMK.put(matBikeGreen, box(front.fMidOut, 0, fcD + 1.25, 0.025, front.l + 8.0, 0.014, 1.35), fid);
      }
    }
  });

  addDet('w156915176', (b) => {
    const { H, front, fcD } = buildCorridorCommercial(b, {
      H: 15.5, wallM: matCreamStone, glassM: matTomSkyGls, trimM: matSilverAcp,
      fasciaMat: matMandiriNavy, frontDx: -0.88, frontDz: -0.45, canopySupport: 'columns',
    });
    mountCleanFasciaText(front, mat3DGld, 'KPP PRATAMA', H - 1.15, 1.05, 0.28, b.fid, { carrierMat: matMandiriNavy, plaque: true });
    if (front && fcD >= 8.0) {
      putFlagpoles(...front.fMidOut.P(0, fcD - 2.8), front.fMidOut.a, 2);
      putGuardPost(...front.fMidOut.P(-8.5, fcD - 2.4), front.fMidOut.a, matMandiriNavy);
    }
  });

  /* =========================================================================
     6) CONTINUOUS JL. TOMANG RAYA STREETSCAPE, SIDEWALKS, GREEN BIKE LANE,
        BOULEVARD STREETLIGHTS & LUSH BIODIVERSE TROPICAL CANOPY TREES!
        Eliminates bare tan dirt strips on BOTH sides of Jl. Tomang Raya!
     ========================================================================= */
  {
    /* Sample exact North & South curb-side polylines (`s = 48 .. 548`) just outside road asphalt (`1.6 m` clear) */
    const ax = -3450, az = -510, bx = -2950, bz = -810;
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
    const ux = dx / L, uz = dz / L, nx = -uz, nz = ux;
    const northVergePts = [];
    const southVergePts = [];

    for (let s = 52; s <= 544; s += 16) {
      let minP = 1e9, maxP = -1e9;
      for (const rd of zRoads) {
        const rn = rd.r?.n || '';
        if (!/Tomang Raya|Busway/.test(rn)) continue;
        const pts = rd.pl.p, hw = (rd.r.w || 6) * 0.5;
        for (let k = 0; k < pts.length - 1; k++) {
          const p0 = pts[k], p1 = pts[k + 1];
          const s0 = (p0[0] - ax) * ux + (p0[1] - az) * uz;
          const s1 = (p1[0] - ax) * ux + (p1[1] - az) * uz;
          if ((s0 <= s && s1 >= s) || (s1 <= s && s0 >= s)) {
            const t = Math.abs(s1 - s0) < 1e-3 ? 0.5 : (s - s0) / (s1 - s0);
            const px = p0[0] + (p1[0] - p0[0]) * t, pz = p0[1] + (p1[1] - p0[1]) * t;
            const p = (px - ax) * nx + (pz - az) * nz;
            if (p - hw < minP) minP = p - hw;
            if (p + hw > maxP) maxP = p + hw;
          }
        }
      }
      if (minP < 1e8 && maxP > -1e8) {
        const pN = minP - 3.6; // center of North sidewalk/planting verge (clear of road!)
        const pS = maxP + 3.6; // center of South sidewalk/planting verge (clear of road!)
        northVergePts.push([ax + ux * s + nx * pN, az + uz * s + nz * pN]);
        southVergePts.push([ax + ux * s + nx * pS, az + uz * s + nz * pS]);
      }
    }

    /* Suppress stale Stage-0 wild/inferred jungle trees across the ENTIRE Jl. Tomang Raya corridor (`s = -55 .. 935 m`),
       explicitly covering Simpang Tomang, KPP Pratama, Wisma 101, and Lapangan Tenis Tomang! */
    ctx.state.TOMANG_NO_WILD_TREE_FN = (x, z) => {
      const sProj = (x - ax) * ux + (z - az) * uz;
      if (sProj < -55 || sProj > 935) return false;
      const pProj = Math.abs((x - ax) * nx + (z - az) * nz);
      return pProj < 65.0;
    };

    const isBlockedTreeOrShrub = (x, z, isTree = false) => {
      if (distToAnyRoad(x, z) < (isTree ? 2.05 : 1.85) || isInsideAnyBuilding(x, z, isTree ? 3.8 : 2.2)) return true;
      if (isTree) {
        for (let h = 0; h < heroSightlines.length; h++) {
          const [hx, hz, hr] = heroSightlines[h];
          if ((x - hx) * (x - hx) + (z - hz) * (z - hz) < hr * hr) return true;
        }
      }
      return false;
    };

    /* Emit articulated sidewalks, black-white kanstin curbs, storm-drain grates, soil-mulch beds,
       flowering Bougainvillea/Ixora hedges, and biodiverse tropical boulevard trees on BOTH sides!
       Note: Going SW -> NE (`ang ~ -0.54`), `+v` points SE (`nx, nz`).
       - On North side: road is at `+v` (SE), buildings at `-v` (NW) -> `flip: true` puts sidewalk on `+v` (road side) and planting on `-v`!
       - On South side: road is at `-v` (NW), buildings at `+v` (SE) -> `flip: false` puts sidewalk on `-v` (road side) and planting on `+v`! */
    gg.composeRoadsideVerge(northVergePts, {
      segStep: 6.8,
      sidewalkW: 2.8,
      plantW: 2.4,
      y0: 0.03,
      flip: true,
      curbStyle: 'bw',
      trees: false,
      flowers: true,
      isBlocked: (x, z) => isBlockedTreeOrShrub(x, z, false),
    });

    gg.composeRoadsideVerge(southVergePts, {
      segStep: 6.8,
      sidewalkW: 2.8,
      plantW: 2.4,
      y0: 0.03,
      flip: false,
      curbStyle: 'bw',
      trees: false,
      flowers: true,
      isBlocked: (x, z) => isBlockedTreeOrShrub(x, z, false),
    });

    /* Authentic West Jakarta Urban Commercial-Corridor Street Trees (`gedung_mayora_1.jpg`, `kanwil_djp_1.jpg`, `jagat_1.jpg`):
       Ketapang Kencana bertingkat (`11`), Glodokan Tiang columnar (`2`), Tabebuya pink/kuning (`4`/`13`),
       Palem Putri (`3`), & manicured Perdu tropis (`15`) at neat urban proportions (ZERO giant jungle Beringin/Trembesi on sidewalks!) */
    ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
    const vergeSp = [11, 2, 4, 3, 11, 13, 2, 15];
    const vergeSc = [0.66, 0.78, 0.68, 0.80, 0.64, 0.68, 0.76, 0.86];
    let vti = 0;
    for (const [pts, sideSign] of [[northVergePts, -1], [southVergePts, 1]]) {
      for (let i = 0; i < pts.length; i++) {
        const [vx, vz] = pts[i];
        const tx = vx + nx * sideSign * 0.9, tz = vz + nz * sideSign * 0.9;
        if (!isBlockedTreeOrShrub(tx, tz, true)) {
          const idx = (vti++) % vergeSp.length;
          ctx.state.EXTRA_TREES.push([tx, tz, vergeSp[idx], vergeSc[idx], 0.65, 2]);
        }
      }
    }

    /* DKI Jakarta Green Bike-Lane Edge Strip (`kredivo_gsv.png` foreground!) + Modern Single-Arm Boulevard Streetlamps */
    for (const [pts, sideSign] of [[northVergePts, 1], [southVergePts, -1]]) {
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
        const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
        const segL = Math.hypot(x1 - x0, z1 - z0);
        const ang = Math.atan2(z1 - z0, x1 - x0);
        const fS = frame(mx, mz, ang);
        /* Subtle green bike/pedestrian shoulder strip right beside kanstin curb (only when clear of cross-streets!) */
        const [bx, bz] = fS.P(0, sideSign * 2.15);
        if (distToAnyRoad(bx, bz) > 0.45) {
          LMK.put(matBikeGreen, box(fS, 0, sideSign * 2.15, 0.145, segL * 0.94, 0.02, 1.05), -1);
        }
        /* Galvanized tapered Jakarta LED streetlight every ~32 m */
        if (i % 2 === 0) {
          const [lx, lz] = fS.P(0, sideSign * 2.55);
          if (distToAnyRoad(lx, lz) > 1.35 && !isInsideAnyBuilding(lx, lz, 2.0)) {
            LMK.put(matAndesite,  cyl(lx, lz, -0.10, 0.42, 0.22, 0.18, 6), -1);
            LMK.put(matGalvSteel, cyl(lx, lz,  0.32, 8.60, 0.11, 0.06, 6), -1);
            LMK.put(matGalvSteel, box(fS, 0, sideSign * 3.35, 8.82, 0.12, 0.12, 1.75), -1);
            LMK.put(lbGlow,       box(fS, 0, sideSign * 4.05, 8.74, 0.34, 0.10, 0.62), -1);
          }
        }
      }
    }

    /* Lush Tropical Canopy Grove strictly inside Open Courtyard Lawns (`CaSa DM / Jl. Kemuning` & South Open Lots,
       `media_1796549001752_246868c8.jpg` — >= 5.2 m clear of every building roof & wall!) */
    ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
    window.__EXTRA_SHRUBS = window.__EXTRA_SHRUBS || [];
    const gardenSpots = [
      [-3132, -622, 7, 0.88], [-3118, -634, 11, 0.86], [-3104, -644, 7, 0.88],
      [-3094, -650, 11, 0.84], [-3124, -640, 4, 0.84], [-3108, -628, 13, 0.84],
      [-3148, -612, 7, 0.86], [-3086, -638, 11, 0.82], [-3062, -660, 3, 0.88],
      [-3370, -540, 11, 0.72], [-3414, -562, 11, 0.68],
    ];
    for (const [gx, gz, sp, sc] of gardenSpots) {
      if (distToAnyRoad(gx, gz) > 2.6 && !isInsideAnyBuilding(gx, gz, 5.2)) {
        ctx.state.EXTRA_TREES.push([gx, gz, sp, sc, 0.65, 2]);
        const h = hDet(gx, gz);
        const sx = gx + 1.4, sz = gz - 1.2;
        if (!isInsideAnyBuilding(sx, sz, 2.0)) {
          window.__EXTRA_SHRUBS.push([sx, 0.18, sz, h * 6.28, 1.25, 0.95, 1.20, 0.18, 0.50, 0.18]);
        }
      }
    }
    /* Purge any earlier blind-grid Stage-1 trees (e.g. from taman-anggrek-trisakti) that landed inside
       hero entrance sightlines or the outdoor Tennis Court! */
    if (Array.isArray(ctx.state.EXTRA_TREES) && heroSightlines.length) {
      ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES.filter(([tx, tz]) => {
        for (let h = 0; h < heroSightlines.length; h++) {
          const [hx, hz, hr] = heroSightlines[h];
          if ((tx - hx) * (tx - hx) + (tz - hz) * (tz - hz) < hr * hr) return false;
        }
        return true;
      });
    }
  }
}
