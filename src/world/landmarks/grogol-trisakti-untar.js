import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mkOfficialLogoMat, mountLogoOnFrame, mountLogoFlushOnRing } from './official-logos.js';
import { mk3DChannelMat, put3DText } from './text-3d.js';
import { createGroundGrammar } from './ground-grammar.js';

/**
 * ============================================================================
 * GROGOL CAMPUS & HOSPITALITY SUPERBLOCK (PHOTO-VERIFIED TECTONIC REFINEMENT)
 * Bounds: x in [-4320..-3860], z in [-1865..-1530]
 *   Subzone 1: Universitas Trisakti Kampus A (19 buildings, Gerbang Utama Kyai Tapa,
 *              New Gate S. Parman, Monumen Tragedi 12 Mei 1998, Masjid Asy-Syuhada,
 *              GEMA Auditorium, Lapangan Basket NW, internal plazas & parking)
 *   Subzone 2: Universitas Tarumanagara (UNTAR) Kampus 1 (Gedung Utama 74m sloped
 *              travertine sail + 4 sky-boxes, Gedung M / Graha Swara 36m, Gedung P
 *              26m blue arched roof, Gedung J&L 34m pediment, Gedung K 32m, Gedung R
 *              38m curved wing, 5 anchored skybridges, T-Space plaza & gates)
 *   Subzone 3: Aston Kartika Grogol Hotel & Conference Center / Kartika Towers
 *              (82m rounded-portal tower + vertical zigzag mullions, synthesized
 *              3-story curved Idachi Fitness & Ballroom podium, 3rd-floor rooftop
 *              pool & palm garden, 3D KARTIKA TOWERS wall, ASTON pylons & parking)
 *   Subzone 4: Interconnected Ground Grammar, Trisakti-UNTAR Boundary Boulevard,
 *              Jl. Taman S. Parman & Jl. Tanjung Gedong 1 + Masjid Al-Mu'minn
 *
 * Performance & Invariants:
 *   - ZERO new literal patch() shader keys (reuses archSolidPBR/archGlassPBR &
 *     existing mk3DChannelMat shader cache keys 'sp3DWht', 'sp3DGld', 'sp3DNvy').
 *   - All fins, mullions, X-braces & louvers merged via mergePutLmk() into
 *     mergedSolidMacro -> 100% immune to _stampRkFade zoom-out Z-fighting!
 *   - All non-rectangular roofs use dominantWallAngle / polyLimasan / hollowParapet.
 *   - All foundations grounded to -0.15 m; zero floating canopies, signs, or bridges.
 * ============================================================================
 */
export function initGrogolTrisaktiUntar(ctx) {
  const { frame, polyLimasan, hollowParapet, safeInset } = ctx.LK;
  const {
    BID, LMK, WORLD_ANCHORS,
    addDet, archGlassPBR, archSolidPBR, box, cyl, edges, ext,
    goldM, lbGlow, matAndesite, matBrassPBR, matDarkCharc, matLeafD, matLeafL,
    matSolar, matTerra, matWhiteClean, patch, rep, spbuBlu, spbuRed, spbuYel,
    spireM, w1Bronze, w1Champ, w1Green, w1PO, w1Pool, w1SkyGlass, woodLM,
  } = ctx;

  const gg = createGroundGrammar(ctx);
  const {
    matPedGranite, matConcreteSlab, matDriveAsphalt, matPavingBlock,
    matLawnTurf, matSoilMulch, matGraniteCurb, matCurbDark, matSteelBollard,
  } = gg.mats;

  /* ---- Shared Zero-New-Shader PBR Materials (archSolidPBR_shared / archGlassPBR_shared) ---- */
  const matUsaWhite   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd3cfc4, roughness: 0.62, metalness: 0.04 }), 'gtuUsaWht',   { scale: 0.34, wetK: 0.22 });
  const matUsaCream   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe2ddd2, roughness: 0.54, metalness: 0.04 }), 'gtuUsaCrm',   { scale: 0.36, wetK: 0.22 });
  const matUsaNavy    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x16346e, roughness: 0.38, metalness: 0.16 }), 'gtuUsaNvy',   { scale: 0.40, wetK: 0.18 });
  const matUsaSlate   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x6f7b86, roughness: 0.52, metalness: 0.10 }), 'gtuUsaSlt',   { scale: 0.38, wetK: 0.20 });
  const matUsaBlue    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2462a6, roughness: 0.38, metalness: 0.18 }), 'gtuUsaBlu',   { scale: 0.38, wetK: 0.20 });
  const matUsaTeal    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2e8882, roughness: 0.42, metalness: 0.14 }), 'gtuUsaTel',   { scale: 0.40, wetK: 0.20 });
  const matUsaCanG    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1d6c55, roughness: 0.44, metalness: 0.16 }), 'gtuUsaCan',   { scale: 0.42, wetK: 0.20 });
  const matUsaRawCon  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x6c6e70, roughness: 0.68, metalness: 0.04 }), 'gtuRawCon',   { scale: 0.42, wetK: 0.24 });
  const matUsaGemaRf  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xbfbab0, roughness: 0.66, metalness: 0.06 }), 'gtuGemaRf',   { scale: 0.36, wetK: 0.20 });
  const matUsaSilverR = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc2c8ce, roughness: 0.42, metalness: 0.28 }), 'gtuSilvRf',   { scale: 0.36, wetK: 0.20 });
  const matMosqRoof   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4b3b34, roughness: 0.52, metalness: 0.16 }), 'gtuMosqRf',   { scale: 0.38, wetK: 0.22 });
  const matDomeEm     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1a7c56, roughness: 0.34, metalness: 0.26 }), 'gtuDomeEm',   { scale: 0.36, wetK: 0.20 });
  const matUsaDarkG   = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1a2936, roughness: 0.08, metalness: 0.14, ...w1PO }), 'gtuUsaGls',   { floorH: 3.55, bayW: 2.2, envBoost: 1.55, nightLit: 0.88 });

  const matUntarTrav  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd8d2c5, roughness: 0.58, metalness: 0.06 }), 'gtuUntTrav',  { scale: 0.34, wetK: 0.20 });
  const matUntarBlueG = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x115da6, roughness: 0.05, metalness: 0.18, ...w1PO }), 'gtuUntGls',   { floorH: 3.65, bayW: 2.0, envBoost: 2.05, nightLit: 1.15 });
  const matUntarRoofB = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x265482, roughness: 0.36, metalness: 0.34 }), 'gtuUntRfB',   { scale: 0.36, wetK: 0.20 });
  const matUntarAlu   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xbac2ca, roughness: 0.34, metalness: 0.44 }), 'gtuUntAlu',   { scale: 0.34, wetK: 0.18 });

  const matAstCharc   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x454341, roughness: 0.46, metalness: 0.22 }), 'gtuAstChrc',  { scale: 0.36, wetK: 0.20 });
  const matAstTaupe   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x6b6661, roughness: 0.44, metalness: 0.26 }), 'gtuAstTpe',   { scale: 0.36, wetK: 0.20 });
  const matAstWood    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9b6b42, roughness: 0.46, metalness: 0.10 }), 'gtuAstWd',    { scale: 0.38, wetK: 0.18 });
  const matAstSlate   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x383c42, roughness: 0.58, metalness: 0.08 }), 'gtuAstSlt',   { scale: 0.42, wetK: 0.26 });
  const matAstGlass   = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1a4162, roughness: 0.06, metalness: 0.20, ...w1PO }), 'gtuAstGls',   { floorH: 3.25, bayW: 2.2, envBoost: 1.95, nightLit: 1.38 });
  const matAstLobG    = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x2a3b48, roughness: 0.06, metalness: 0.14, ...w1PO }), 'gtuAstLbG',   { floorH: 4.5,  bayW: 2.4, envBoost: 1.65, nightLit: 1.75 });

  const matCourtBlue  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x265c96, roughness: 0.78, metalness: 0.02 }), 'gtuCrtBlu',   { scale: 0.46, wetK: 0.24 });
  const matCourtRed   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb64a3a, roughness: 0.78, metalness: 0.02 }), 'gtuCrtRed',   { scale: 0.46, wetK: 0.24 });
  const matRoofDeck   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x77756e, roughness: 0.88, metalness: 0.04 }), 'gtuRfDeck',   { scale: 0.40, wetK: 0.24 });
  const matCarBlk     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1f242c, roughness: 0.22, metalness: 0.50 }), 'gtuCarBlk',   { scale: 0.30, wetK: 0.18 });
  const matCarSilv    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc2c8d0, roughness: 0.26, metalness: 0.52 }), 'gtuCarSlv',   { scale: 0.30, wetK: 0.18 });
  const matCarRed     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xa62628, roughness: 0.26, metalness: 0.42 }), 'gtuCarRed',   { scale: 0.30, wetK: 0.18 });
  const matCarPal     = [matCarBlk, matWhiteClean, matCarSilv, matCarBlk, matCarRed, matCarSilv, matWhiteClean];

  /* Reuse existing 3D channel shader cache keys (zero new shader compiles!) */
  const mat3DWhite    = mk3DChannelMat(patch, rep, 'sp3DWht', 0xf6f8fc, 'vec3(1.12, 1.14, 1.18)', { roughness: 0.20, metalness: 0.18, dayGlow: 0.14, nightGlow: 1.15 });
  const mat3DGold     = mk3DChannelMat(patch, rep, 'sp3DGld', 0xf8c316, 'vec3(1.22, 0.96, 0.22)', { roughness: 0.22, metalness: 0.32, dayGlow: 0.16, nightGlow: 1.35 });
  const mat3DNavy     = mk3DChannelMat(patch, rep, 'sp3DNvy', 0x14326b, 'vec3(0.45, 0.70, 1.15)', { roughness: 0.24, metalness: 0.24, dayGlow: 0.04, nightGlow: 0.85 });

  /* Official Transparent Institutional Logos (public/logos/trisakti.png, untar.png, aston.png) */
  const logoTrisulaNavy = mkOfficialLogoMat(ctx, 'trisakti', {
    mode: 'cutout', forceMonoColor: '#17387a', wPx: 512, hPx: 512,
    glowCol: 'vec3(0.45, 0.72, 1.15)', nightGain: 1.25, dayGlow: 0.04,
  });
  const logoTrisulaWhite = mkOfficialLogoMat(ctx, 'trisakti', {
    mode: 'cutout', forceMonoColor: '#f6f8fc', wPx: 512, hPx: 512,
    glowCol: 'vec3(0.95, 0.98, 1.0)', nightGain: 1.55, dayGlow: 0.10,
  });
  const logoUntarRelief = mkOfficialLogoMat(ctx, 'untar', {
    mode: 'cutout', forceMonoColor: '#253142', wPx: 512, hPx: 512,
    glowCol: 'vec3(0.75, 0.85, 0.98)', nightGain: 0.85, dayGlow: 0.02,
  });
  const logoUntarRed = mkOfficialLogoMat(ctx, 'untar', {
    mode: 'cutout', wPx: 512, hPx: 512,
    glowCol: 'vec3(1.10, 0.35, 0.32)', nightGain: 1.35, dayGlow: 0.06,
  });
  const logoAstonPylon = mkOfficialLogoMat(ctx, 'aston', {
    mode: 'fascia', bg: '#1544a4', forceMonoColor: '#ffffff', accent: '#62a4ff',
    wPx: 512, hPx: 180, glowCol: 'vec3(0.85, 0.95, 1.0)', nightGain: 1.55,
  });

  /* ---- Core Tectonic & Anti-Z-Fighting Geometry Helpers ---- */
  const mergePutLmk = (mat, parts, fid, auditMeta = null) => {
    if (!parts || !parts.length) return;
    const norm = [];
    for (let g0 of parts) {
      const g = g0.index ? g0.toNonIndexed() : g0;
      if (g !== g0) g0.dispose();
      for (const k of Object.keys(g.attributes)) {
        if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      }
      if (!g.attributes.normal) g.computeVertexNormals();
      norm.push(g);
    }
    const mg = mergeGeometries(norm, false);
    for (const g of norm) g.dispose();
    if (mg) LMK.put(mat, mg, fid, auditMeta);
  };

  const outInfo = (e, cx, cz) => {
    const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
    let ox = e.n[0], oz = e.n[1];
    if ((mx - cx) * ox + (mz - cz) * oz < 0) { ox = -ox; oz = -oz; }
    const nL = Math.hypot(ox, oz) || 1;
    ox /= nL; oz /= nL;
    const vOut = (e.fr.v[0] * ox + e.fr.v[1] * oz >= 0) ? 1 : -1;
    return { mx, mz, ox, oz, vOut };
  };

  const pickFacingEdge = (ring, cx, cz, dx, dz, minL = 10) => {
    let best = null, bestSc = -1e9;
    for (const e of edges(ring, minL)) {
      const info = outInfo(e, cx, cz);
      const dot = info.ox * dx + info.oz * dz;
      const sc = dot * 100 + Math.min(e.l, 80) * 0.25;
      if (dot > 0.35 && sc > bestSc) { bestSc = sc; best = { ...e, ...info }; }
    }
    return best;
  };

  const dominantWallAngle = (rg) => {
    const bins = new Float64Array(90);
    for (let i = 0; i < rg.length; i++) {
      const a = rg[i], b = rg[(i + 1) % rg.length];
      const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
      if (len < 1.0) continue;
      let th = Math.atan2(dz, dx) % (Math.PI * 0.5);
      if (th < 0) th += Math.PI * 0.5;
      bins[Math.min(89, Math.floor((th / (Math.PI * 0.5)) * 90))] += len * len;
    }
    let bestI = 0;
    for (let i = 1; i < 90; i++) if (bins[i] > bins[bestI]) bestI = i;
    return ((bestI + 0.5) / 90) * (Math.PI * 0.5);
  };

  const inRing = (x, z, rg) => {
    let inside = false;
    for (let i = 0, j = rg.length - 1; i < rg.length; j = i++) {
      const xi = rg[i][0], zi = rg[i][1], xj = rg[j][0], zj = rg[j][1];
      if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-9) + xi)) inside = !inside;
    }
    return inside;
  };

  /* Safe interior roof core placement (never overhangs L/U/T edges!) */
  const putSafeRoofCore = (ring, cx, cz, yBase, wMax, hCore, dMax, matWall, matCap, fid) => {
    const th = dominantWallAngle(ring);
    const fr = frame(cx, cz, th);
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const p of ring) {
      const du = (p[0] - cx) * fr.u[0] + (p[1] - cz) * fr.u[1];
      const dv = (p[0] - cx) * fr.v[0] + (p[1] - cz) * fr.v[1];
      if (du < u0) u0 = du; if (du > u1) u1 = du;
      if (dv < v0) v0 = dv; if (dv > v1) v1 = dv;
    }
    let best = null, bestArea = 0;
    for (let iu = 0; iu <= 4; iu++) {
      for (let iv = 0; iv <= 4; iv++) {
        const pu = u0 + 2.5 + (iu / 4) * Math.max(0, u1 - u0 - 5.0);
        const pv = v0 + 2.5 + (iv / 4) * Math.max(0, v1 - v0 - 5.0);
        const [wx, wz] = fr.P(pu, pv);
        if (!inRing(wx, wz, ring)) continue;
        for (const sc of [1.0, 0.72, 0.50]) {
          const hw = Math.min(wMax, (u1 - u0) * 0.42) * 0.5 * sc;
          const hd = Math.min(dMax, (v1 - v0) * 0.42) * 0.5 * sc;
          if (hw < 2.2 || hd < 2.2) continue;
          const corners = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
          if (corners.every(([cu, cv]) => inRing(...fr.P(pu + cu, pv + cv), ring))) {
            const area = hw * hd * 4;
            if (area > bestArea) { bestArea = area; best = { pu, pv, w: hw * 2, d: hd * 2 }; }
            break;
          }
        }
      }
    }
    /* Condensers, water tanks and panels spread over the deck, clear of the core */
    for (let pu = u0 + 4; pu < u1 - 3; pu += 5) for (let pv = v0 + 4; pv < v1 - 3; pv += 5) {
      const h = Math.abs(Math.round(pu * 7 + pv * 13)) % 7;
      if (h > 4 || (best && Math.abs(pu - best.pu) < best.w / 2 + 2.4 && Math.abs(pv - best.pv) < best.d / 2 + 2.4)) continue;
      if (![[-2.6, -2.6], [2.6, -2.6], [2.6, 2.6], [-2.6, 2.6]].every(([a, b]) => inRing(...fr.P(pu + a, pv + b), ring))) continue;
      const [x, z] = fr.P(pu, pv);
      if (h === 0) { LMK.put(spbuBlu, cyl(x, z, yBase, 1.9, 0.8, 0.8, 12), fid); LMK.put(matDarkCharc, box(fr, pu, pv, yBase, 1.9, 0.2, 1.9), fid); }
      else if (h === 1) for (const d of [-1, 1]) LMK.put(matSolar, box(fr, pu, pv + d, yBase + 0.4, 3.2, 0.1, 1.5), fid);
      else { LMK.put(matUsaSilverR, box(fr, pu, pv, yBase, 1.7, 1.1, 1.2), fid); LMK.put(matDarkCharc, cyl(x, z, yBase + 1.1, 0.1, 0.45, 0.45, 10), fid); }
    }
    if (best) {
      LMK.put(matWall, box(fr, best.pu, best.pv, yBase, best.w, hCore, best.d), fid);
      LMK.put(matCap,  box(fr, best.pu, best.pv, yBase + hCore, best.w + 0.45, 0.28, best.d + 0.45), fid);
    }
  };

  /* Grounded Architectural Ceremonial Flagpole (2-tier stepped plinth + tapered stainless mast + collar + halyard + gold finial + 3-segment wave flag, keepMacro: true so ZERO poles vanish on mobile!) */
  const putFlagpole = (wx, wz, y0, H, flagMat, fid = -1, dualBand = true, yawFlag = 0.28) => {
    const keep = { keepMacro: true };
    const fF = frame(wx, wz, yawFlag);
    /* Stepped grounded andesite + granite pedestal plinth + dusk uplight collar */
    LMK.put(matAndesite,   cyl(wx, wz, y0 - 0.15, 0.38, 0.48, 0.42, 10), fid, keep);
    LMK.put(matPedGranite, cyl(wx, wz, y0 + 0.23, 0.26, 0.36, 0.30, 10), fid, keep);
    LMK.put(lbGlow,        cyl(wx, wz, y0 + 0.49, 0.04, 0.27, 0.25, 10), fid, keep);
    /* Properly tapered brushed stainless steel mast (rBot=0.145 -> rTop=0.085) + flange base + mid-collar + halyard cleat + pulley truck */
    const metalParts = [
      cyl(wx, wz, y0 + 0.49, 0.26, 0.22, 0.16, 10),
      cyl(wx, wz, y0 + 0.72, H - 0.42, 0.145, 0.085, 10),
      cyl(wx, wz, y0 + 2.15, 0.14, 0.165, 0.165, 10),
      cyl(wx, wz, y0 + H + 0.24, 0.14, 0.135, 0.11, 10),
      box(fF, 0.15, 0, y0 + 1.45, 0.12, 0.26, 0.10),
      box(fF, 0.12, 0, y0 + 1.60, 0.045, H - 1.45, 0.045),
    ];
    mergePutLmk(spireM, metalParts, fid, keep);
    LMK.put(goldM, new THREE.SphereGeometry(0.21, 10, 8).translate(wx, y0 + H + 0.56, wz), fid, keep);
    /* 3-segment gently billowing 3D flag attached flush to the mast top (ZERO floating gap!) */
    const segs = [
      { u: 0.52, v: 0.00, len: 0.90 },
      { u: 1.38, v: 0.07, len: 0.88 },
      { u: 2.22, v: -0.05, len: 0.84 },
    ];
    if (dualBand === true || dualBand === 'id') {
      const rParts = [], wParts = [];
      for (const s of segs) {
        rParts.push(box(fF, s.u, s.v, y0 + H - 0.78, s.len, 0.76, 0.075));
        wParts.push(box(fF, s.u, s.v, y0 + H - 1.54, s.len, 0.76, 0.075));
      }
      mergePutLmk(spbuRed, rParts, fid, keep);
      mergePutLmk(matWhiteClean, wParts, fid, keep);
    } else if (dualBand === 'banner') {
      const mParts = [], trimParts = [];
      for (const s of segs) {
        mParts.push(box(fF, s.u, s.v, y0 + H - 1.34, s.len, 1.12, 0.075));
        trimParts.push(box(fF, s.u, s.v, y0 + H - 0.22, s.len, 0.16, 0.08));
        trimParts.push(box(fF, s.u, s.v, y0 + H - 1.50, s.len, 0.16, 0.08));
      }
      mergePutLmk(matWhiteClean, mParts, fid, keep);
      mergePutLmk(flagMat || matUsaNavy, trimParts, fid, keep);
    } else {
      const mParts = [], gParts = [];
      for (const s of segs) {
        mParts.push(box(fF, s.u, s.v, y0 + H - 1.46, s.len, 1.36, 0.075));
        gParts.push(box(fF, s.u, s.v, y0 + H - 0.10, s.len, 0.09, 0.08));
        gParts.push(box(fF, s.u, s.v, y0 + H - 1.55, s.len, 0.09, 0.08));
      }
      mergePutLmk(flagMat, mParts, fid, keep);
      mergePutLmk(goldM, gParts, fid, keep);
    }
  };

  /* Detailed Parked Jakarta Vehicle Helper (sedan / MPV / SUV with tinted cabin glass, wheels, bumpers & lamps!) */
  const putParkedCar = (wx, wz, yaw, bodyMat, yBase = 0.34, kind = 'sedan') => {
    const fc = frame(wx, wz, yaw);
    const isSuv = kind === 'suv', isMpv = kind === 'mpv';
    const len = isSuv ? 4.55 : (isMpv ? 4.45 : 4.35);
    const bodyH = isSuv ? 0.68 : (isMpv ? 0.64 : 0.56);
    const cabL = isSuv ? 2.85 : (isMpv ? 2.75 : 2.25);
    const cabH = isSuv ? 0.60 : (isMpv ? 0.58 : 0.48);
    const cabOff = isSuv ? -0.32 : (isMpv ? -0.25 : -0.18);
    /* Tires & lower dark chassis skirt grounded cleanly at yBase */
    const darkParts = [box(fc, 0, 0, yBase + 0.16, len - 0.12, 0.14, 1.72)];
    const hubParts = [];
    for (const du of [-len * 0.31, len * 0.31]) for (const dv of [-0.84, 0.84]) {
      darkParts.push(box(fc, du, dv, yBase + 0.01, 0.62, 0.46, 0.24));
      hubParts.push(box(fc, du, dv + Math.sign(dv) * 0.06, yBase + 0.13, 0.32, 0.22, 0.14));
    }
    mergePutLmk(matDarkCharc, darkParts, -1);
    mergePutLmk(matCarSilv, hubParts, -1);
    /* Main sculpted body + roof panel */
    LMK.put(bodyMat, box(fc, 0, 0, yBase + 0.28, len, bodyH, 1.84), -1);
    LMK.put(matUsaDarkG, box(fc, cabOff, 0, yBase + 0.28 + bodyH, cabL, cabH, 1.58), -1);
    LMK.put(bodyMat, box(fc, cabOff, 0, yBase + 0.28 + bodyH + cabH, cabL - 0.26, 0.09, 1.50), -1);
    /* Headlights & taillights */
    LMK.put(lbGlow,  box(fc,  len * 0.5 + 0.01, 0, yBase + 0.52, 0.05, 0.14, 1.44), -1);
    LMK.put(spbuRed, box(fc, -len * 0.5 - 0.01, 0, yBase + 0.54, 0.05, 0.14, 1.44), -1);
  };

  /* Realistic Multi-Colored Indonesian Campus Motorcycle Row (scooter fairing, tires, saddle, handlebars & cowl — ZERO black brick caterpillars!) */
  const putMotoRow = (fr, u0, u1, vPos, yBase, step = 1.05, faceDir = 1) => {
    const motoPal = [matCarBlk, matCarRed, matWhiteClean, matUsaNavy, matCarSilv, matDarkCharc];
    const bins = motoPal.map(() => []);
    const darkParts = [], seatParts = [], lampParts = [];
    let idx = 0;
    for (let u = u0; u <= u1 + 0.01; u += step) {
      const mIdx = Math.abs(idx * 5 + Math.round(u * 3 + vPos * 7)) % motoPal.length;
      const fd = faceDir >= 0 ? 1 : -1;
      /* Front & rear tires + rear fender */
      darkParts.push(box(fr, u, vPos + fd * 0.54, yBase + 0.01, 0.16, 0.44, 0.44));
      darkParts.push(box(fr, u, vPos - fd * 0.54, yBase + 0.01, 0.18, 0.44, 0.44));
      /* Handlebar crossbar + stem */
      darkParts.push(box(fr, u, vPos + fd * 0.38, yBase + 0.94, 0.62, 0.06, 0.08));
      /* Colored scooter body fairing + front leg-shield cowl */
      bins[mIdx].push(box(fr, u, vPos - fd * 0.10, yBase + 0.34, 0.44, 0.40, 1.02));
      bins[mIdx].push(box(fr, u, vPos + fd * 0.44, yBase + 0.38, 0.42, 0.58, 0.30));
      /* Stepped black saddle seat */
      seatParts.push(box(fr, u, vPos - fd * 0.16, yBase + 0.74, 0.36, 0.14, 0.76));
      /* Front headlamp & rear taillight */
      lampParts.push(box(fr, u, vPos + fd * 0.60, yBase + 0.78, 0.22, 0.12, 0.06));
      idx++;
    }
    for (let i = 0; i < motoPal.length; i++) if (bins[i].length) mergePutLmk(motoPal[i], bins[i], -1);
    mergePutLmk(matDarkCharc, darkParts, -1);
    mergePutLmk(matCarBlk, seatParts, -1);
    mergePutLmk(lbGlow, lampParts, -1);
  };

  /* Grounded Campus Lamp Post (keepMacro: true + proper upward taper so ZERO poles vanish on mobile!) */
  const putLampPost = (wx, wz, y0 = 0.15, hPole = 5.6, twin = false) => {
    const keep = { keepMacro: true };
    LMK.put(matAndesite,  cyl(wx, wz, y0 - 0.15, 0.48, 0.24, 0.19, 8), -1, keep);
    const poleParts = [cyl(wx, wz, y0 + 0.30, hPole, 0.13, 0.08, 8)];
    if (twin) {
      poleParts.push(new THREE.BoxGeometry(1.55, 0.11, 0.12).translate(wx, y0 + hPole + 0.22, wz));
      poleParts.push(cyl(wx - 0.68, wz, y0 + hPole + 0.60, 0.10, 0.28, 0.18, 8));
      poleParts.push(cyl(wx + 0.68, wz, y0 + hPole + 0.60, 0.10, 0.28, 0.18, 8));
      mergePutLmk(matDarkCharc, poleParts, -1, keep);
      LMK.put(lbGlow, new THREE.SphereGeometry(0.24, 8, 6).translate(wx - 0.68, y0 + hPole + 0.44, wz), -1, keep);
      LMK.put(lbGlow, new THREE.SphereGeometry(0.24, 8, 6).translate(wx + 0.68, y0 + hPole + 0.44, wz), -1, keep);
    } else {
      poleParts.push(cyl(wx, wz, y0 + hPole + 0.56, 0.10, 0.30, 0.18, 8));
      mergePutLmk(matDarkCharc, poleParts, -1, keep);
      LMK.put(lbGlow, new THREE.SphereGeometry(0.25, 8, 6).translate(wx, y0 + hPole + 0.40, wz), -1, keep);
    }
  };

  const putCampusBench = (fr, u, v, y0 = 0.15, seats = null, dir = 0) => {
    LMK.put(matAndesite, box(fr, u - 0.82, v, y0 - 0.05, 0.24, 0.46, 0.54), -1);
    LMK.put(matAndesite, box(fr, u + 0.82, v, y0 - 0.05, 0.24, 0.46, 0.54), -1);
    LMK.put(matAstWood,  box(fr, u, v, y0 + 0.41, 2.2, 0.09, 0.58), -1);
    LMK.put(matAstWood,  box(fr, u, v - 0.22, y0 + 0.50, 2.2, 0.36, 0.08), -1);
    if (seats) {
      const [sx, sz] = fr.P(u, v);
      seats.push({ x: sx, z: sz, dir, y: y0 + 0.50 });
    }
  };

  /* Anchored Architectural Skybridge (flush collars + steel box girder + glass corridor + ribs!) */
  const putAnchoredSkybridge = (pA, pB, yDeck, sbW, sbH, matRoof, matGlass, matFrame, fid = -1) => {
    const dx = pB[0] - pA[0], dz = pB[1] - pA[1], spanL = Math.hypot(dx, dz);
    if (spanL < 3.0) return;
    const sbFr = frame((pA[0] + pB[0]) * 0.5, (pA[1] + pB[1]) * 0.5, Math.atan2(dz, dx));
    LMK.put(matDarkCharc, box(sbFr, 0, 0, yDeck - 0.62, spanL + 2.4, 0.62, sbW - 0.4), fid);
    LMK.put(matFrame,     box(sbFr, 0, 0, yDeck - 0.12, spanL + 2.6, 0.32, sbW + 0.3), fid);
    LMK.put(matGlass,     box(sbFr, 0, 0, yDeck + 0.20, spanL + 1.4, sbH - 0.48, sbW - 0.42), fid);
    LMK.put(lbGlow,       box(sbFr, 0, 0, yDeck + sbH - 0.40, spanL + 0.6, 0.10, sbW - 1.2), fid);
    LMK.put(matRoof,      box(sbFr, 0, 0, yDeck + sbH - 0.28, spanL + 2.8, 0.42, sbW + 0.55), fid);
    const ribs = [];
    for (let u = -spanL * 0.42; u <= spanL * 0.42; u += 3.2) {
      ribs.push(box(sbFr, u, -sbW * 0.5 - 0.06, yDeck - 0.08, 0.24, sbH + 0.08, 0.30));
      ribs.push(box(sbFr, u,  sbW * 0.5 + 0.06, yDeck - 0.08, 0.24, sbH + 0.08, 0.30));
    }
    /* Flush reception anchor collars into both host buildings */
    for (const uEnd of [-spanL * 0.48, spanL * 0.48]) {
      ribs.push(box(sbFr, uEnd, 0, yDeck - 0.95, 2.0, sbH + 1.65, sbW + 1.3));
    }
    mergePutLmk(matFrame, ribs, fid);
  };

  /* Covered Campus Pedestrian Breezeway / Canopy Walkway (grounded columns + pitched/flat metal roof) */
  const putCoveredWalkway = (pA, pB, wid, hClear, matRoof, matPost = matAndesite) => {
    const dx = pB[0] - pA[0], dz = pB[1] - pA[1], len = Math.hypot(dx, dz);
    if (len < 3.0) return;
    const fw = frame((pA[0] + pB[0]) * 0.5, (pA[1] + pB[1]) * 0.5, Math.atan2(dz, dx));
    LMK.put(matPedGranite, box(fw, 0, 0, 0.04, len + 0.6, 0.14, wid + 0.8), -1);
    LMK.put(matRoof,       box(fw, 0, 0, hClear, len + 0.6, 0.24, wid + 0.5), -1);
    LMK.put(matWhiteClean, box(fw, 0, 0, hClear - 0.08, len, 0.08, wid - 0.2), -1);
    const posts = [];
    const nSpan = Math.max(2, Math.round(len / 5.5));
    for (let i = 0; i <= nSpan; i++) {
      const u = -len * 0.46 + (i / nSpan) * (len * 0.92);
      for (const sd of [-1, 1]) {
        const [px, pz] = fw.P(u, sd * (wid * 0.42));
        posts.push(cyl(px, pz, -0.10, hClear + 0.12, 0.11, 0.13, 6));
      }
      posts.push(box(fw, u, 0, hClear - 0.14, 0.16, 0.14, wid * 0.90));
    }
    mergePutLmk(matPost, posts, -1);
  };

  /* ============================================================================
     SUBZONE 1: UNIVERSITAS TRISAKTI KAMPUS A (19 BUILDINGS + GATES + MONUMENT + COURT)
     ============================================================================ */

  /* 1A) GEDUNG M — DR. SJARIF THAJEB (w518483250, 46m — 1:1 11_trisakti_gedungM.jpg!) */
  addDet('w518483250', ({ r, fid, ring, cx, cz }) => {
    const H = 46.0;
    const fGM = frame(cx, cz, -0.031);
    /* Grounded dark granite lobby base + recessed lobby glass + 6 wide entrance steps + handrails */
    LMK.put(matAndesite, box(fGM, 0, 0, -0.15, 29.8, 5.65, 28.8), fid);
    LMK.put(matUsaDarkG, box(fGM, 0, -14.42, 0.45, 22.6, 4.95, 0.35), fid);
    for (const du of [-5.2, 5.2]) LMK.put(matDarkCharc, box(fGM, du, -14.55, 0.45, 2.2, 3.8, 0.55), fid);
    for (let st = 0; st < 6; st++) {
      LMK.put(matAndesite, box(fGM, 0, -15.4 - st * 0.65, -0.10, 17.5, 1.48 - st * 0.22, 0.72), fid);
    }
    for (const du of [-4.2, -0.8, 0.8, 4.2]) {
      LMK.put(matUntarAlu, box(fGM, du, -17.2, 1.45, 0.08, 0.95, 3.8), fid);
    }
    /* Iconic Cantilevered White Tiled Porte-Cochere + 3D Waffle-Coffered Soffit + Exposed Concrete Support Piers (11_trisakti_gedungM.jpg!) */
    LMK.put(matUsaWhite,   box(fGM, 0, -18.8, 5.05, 16.4, 2.05, 9.2), fid);
    LMK.put(matWhiteClean, box(fGM, 0, -18.8, 4.82, 15.6, 0.26, 8.6), fid);
    const cofParts = [];
    for (let gu = -6.0; gu <= 6.0; gu += 2.4) cofParts.push(box(fGM, gu, -18.8, 4.56, 0.28, 0.28, 8.2));
    for (let gv = -15.2; gv >= -22.4; gv -= 1.8) cofParts.push(box(fGM, 0, gv, 4.56, 15.0, 0.28, 0.28));
    /* Exposed Brutalist raw-concrete piers carrying the upper cantilevered floor gallery */
    for (const du of [-11.8, 11.8]) {
      cofParts.push(box(fGM, du, -14.8, -0.15, 1.35, 10.6, 1.45));
      cofParts.push(box(fGM, du, -11.2, -0.15, 1.25, 10.6, 1.25));
    }
    mergePutLmk(matUsaRawCon, cofParts, fid);
    for (const du of [-4.2, 0, 4.2]) LMK.put(lbGlow, box(fGM, du, -19.0, 4.78, 1.1, 0.08, 1.1), fid);

    /* True 3D Extruded Channel Lettering on Porte-Cochere Fascia (`GEDUNG / DR. SJARIF THAJEB`, 11_trisakti_gedungM.jpg!) */
    const [ncx, ncz] = fGM.P(0, -23.42);
    const nxN = -fGM.v[0], nzN = -fGM.v[1];
    put3DText(LMK, matDarkCharc, 'GEDUNG',            ncx, 6.26, ncz, nxN, nzN, 0.54, 0.16, fid, 0.14, 0.08);
    put3DText(LMK, matDarkCharc, 'DR. SJARIF THAJEB', ncx, 5.42, ncz, nxN, nzN, 0.66, 0.18, fid, 0.12, 0.08);

    /* 10-Story Stepped-Flare Modernist Tower (Recessed Dark Glass + Merged Ceramic White Spandrel Bands -> ZERO zoom-out flicker!) */
    LMK.put(matUsaDarkG, box(fGM, 0, 0, 5.4, 28.0, H - 8.8, 27.0), fid);
    const bandParts = [], shadowParts = [];
    for (let fl = 0; fl < 10; fl++) {
      const y = 6.2 + fl * 3.55;
      const flare = fl >= 7 ? (fl - 6) * 0.48 : 0;
      bandParts.push(box(fGM, 0, 0, y, 31.4 + flare, 1.92, 30.4 + flare));
      shadowParts.push(box(fGM, 0, 0, y - 0.18, 31.0 + flare, 0.20, 30.0 + flare));
    }
    mergePutLmk(matUsaWhite,  bandParts, fid);
    mergePutLmk(matUsaRawCon, shadowParts, fid);

    /* Cantilevered White Crown Attic + Recessed Roof Well + 3D `UNIVERSITAS TRISAKTI` + Official Trisula Emblem (North & West, zero corner overlap!) */
    LMK.put(matUsaWhite, box(fGM, 0, 0, H - 3.8, 34.0, 3.8, 33.0), fid);
    LMK.put(matUsaNavy,  box(fGM, 0, 0, H, 34.2, 0.52, 33.2), fid);
    LMK.put(matRoofDeck, box(fGM, 0, 0, H + 0.10, 31.0, 0.35, 30.0), fid);
    LMK.put(matUsaWhite, box(fGM, 0, 0, H + 0.45, 15.5, 4.2, 13.5), fid);
    LMK.put(matUsaNavy,  box(fGM, 0, 0, H + 4.65, 16.0, 0.32, 14.0), fid);

    const [tnX, tnZ] = fGM.P(-1.8, -16.52);
    put3DText(LMK, mat3DNavy, 'UNIVERSITAS TRISAKTI', tnX, H - 2.65, tnZ, nxN, nzN, 1.08, 0.24, fid, 0.11, 0.10);
    mountLogoOnFrame(ctx, fGM, 11.8, -16.60, H - 1.95, 3.0, 2.7, Math.PI, logoTrisulaNavy, { fid, label: 'Trisakti_GM_N' });

    const [twX, twZ] = fGM.P(-17.02, 1.8);
    const nxW = -fGM.u[0], nzW = -fGM.u[1];
    put3DText(LMK, mat3DNavy, 'UNIVERSITAS TRISAKTI', twX, H - 2.65, twZ, nxW, nzW, 1.05, 0.24, fid, 0.11, 0.10);
    mountLogoOnFrame(ctx, fGM, -17.10, -11.4, H - 1.95, 3.0, 2.7, -Math.PI * 0.5, logoTrisulaNavy, { fid, label: 'Trisakti_GM_W' });
  });

  /* 1B) GEDUNG C — ELANG MULIA LESMANA / FTSP (w518483260, 36m — 1:1 12_trisakti_campus.jpg: White X-Braced Seismic Frame + Mint-Teal Galleries + Twin Raw-Grey Core Shafts!) */
  addDet('w518483260', ({ r, fid, ring, cx, cz }) => {
    const H = 36.0;
    LMK.put(matAndesite, ext([safeInset(ring, 0.15)], -0.15, 3.6), fid);
    LMK.put(matUsaDarkG, ext([safeInset(ring, 1.25)], 3.6, H - 0.8), fid);

    const slabParts = [], tealParts = [], xBraceParts = [];
    for (let y = 3.6; y < H - 0.6; y += 3.6) {
      slabParts.push(ext([safeInset(ring, 0.10)], y, y + 0.62));
      tealParts.push(ext([safeInset(ring, 0.35)], y + 0.62, y + 1.08));
    }
    for (const e of edges(ring, 14)) {
      const { ox, oz, vOut } = outInfo(e, cx, cz);
      const isBroad = Math.abs(oz) > 0.65;
      const nCols = Math.max(5, Math.round(e.l / 6.2));
      const step = (e.l - 2.4) / nCols;
      for (let i = 0; i <= nCols; i++) {
        const s = 1.2 + i * step;
        slabParts.push(box(e.fr, s, -0.35 * vOut, 3.4, 0.58, H - 3.0, 1.15));
      }
      /* Iconic exterior white diagonal X-braced seismic frame on two structural bays (12_trisakti_campus.jpg center!) */
      if (isBroad) {
        for (const bayIdx of [1, nCols - 2]) {
          const uMid = 1.2 + (bayIdx + 0.5) * step;
          for (let tier = 0; tier < 4; tier++) {
            const y0 = 4.2 + tier * 7.2, yH = 7.2;
            const diagLen = Math.hypot(step, yH);
            const ang = Math.atan2(yH, step);
            for (const sg of [-1, 1]) {
              const gX = new THREE.BoxGeometry(diagLen * 0.96, 0.42, 0.46);
              gX.rotateZ(sg * ang);
              gX.rotateY(e.fr.ry);
              const [lx, lz] = e.fr.P(uMid, 0.12 * vOut);
              gX.translate(lx, y0 + yH * 0.5, lz);
              xBraceParts.push(gX);
            }
          }
        }
      }
      void ox;
    }
    mergePutLmk(matUsaWhite, slabParts, fid);
    mergePutLmk(matUsaTeal,  tealParts, fid);
    mergePutLmk(matWhiteClean, xBraceParts, fid);

    /* Twin Monolithic Raw-Grey Concrete Stair/Elevator Core Towers rising cleanly above roof (12_trisakti_campus.jpg!) */
    const eS = pickFacingEdge(ring, cx, cz, 0, 1, 14);
    const eN = pickFacingEdge(ring, cx, cz, 0, -1, 14);
    for (const [eFace, frac] of [[eS, 0.82], [eN, 0.18]]) {
      if (!eFace) continue;
      const [px, pz] = eFace.fr.P(eFace.l * frac, -1.8 * eFace.vOut);
      LMK.put(matUsaRawCon, box(frame(px, pz, eFace.fr.ry), 0, 0, -0.15, 7.6, H + 4.4, 5.4), fid);
      LMK.put(matUsaWhite,  box(frame(px, pz, eFace.fr.ry), 0, 0, H + 4.25, 7.9, 0.28, 5.7), fid);
    }
    LMK.put(matRoofDeck, ext([safeInset(ring, 0.85)], H - 0.5, H + 0.15), fid);
    LMK.put(matUsaWhite, hollowParapet(safeInset(ring, 0.06), H - 0.5, H + 1.25, 0.04, 0.90), fid);
    putSafeRoofCore(ring, cx, cz, H + 0.15, 13.0, 2.8, 12.0, matUsaWhite, matUsaRawCon, fid);
  });

  /* 1C) GEMA — GELANGGANG MAHASISWA / GEDUNG T (w518483259, 17m — 1:1 12_trisakti_campus.jpg & Satellite: Wide-Span Low-Pitched White-Sage Auditorium Hall!) */
  addDet('w518483259', ({ r, fid, ring, cx, cz }) => {
    const wallH = 11.4, roofRise = 6.2;
    LMK.put(matAndesite,  ext([safeInset(ring, 0.10)], -0.15, 1.5), fid);
    LMK.put(matUsaCream,  ext([safeInset(ring, 0.35)], 1.5, wallH - 2.6), fid);
    LMK.put(matUsaDarkG,  ext([safeInset(ring, 0.72)], wallH - 2.6, wallH - 0.6), fid); // upper clerestory glazing band
    LMK.put(matUsaBlue,   ext([safeInset(ring, 0.02)], wallH - 0.6, wallH + 0.85), fid); // signature blue fascia band!

    const pilParts = [];
    for (const e of edges(ring, 12)) {
      const { vOut } = outInfo(e, cx, cz);
      const nP = Math.max(4, Math.round(e.l / 5.4));
      const step = (e.l - 1.6) / nP;
      for (let i = 0; i <= nP; i++) {
        pilParts.push(box(e.fr, 0.8 + i * step, -0.22 * vOut, 1.5, 0.65, wallH - 2.0, 0.85));
      }
    }
    mergePutLmk(matUsaWhite, pilParts, fid);

    /* Wide-span pale sage-white corrugated hipped auditorium roof (matches satellite white roof 1:1!) */
    LMK.put(matUsaGemaRf, polyLimasan(ring, wallH + 0.85, roofRise, 0.45, 7.5, 4), fid);

    /* Grounded southern student entrance porch facing Masjid Asy-Syuhada courtyard */
    const eS = pickFacingEdge(ring, cx, cz, 0, 1, 14);
    if (eS) {
      const fPor = frame(eS.mx + eS.ox * 2.4, eS.mz + eS.oz * 2.4, Math.atan2(-eS.ox, eS.oz));
      LMK.put(matUsaWhite, box(fPor, 0, 0, 4.4, 15.0, 0.55, 5.2), fid);
      LMK.put(matUsaBlue,  box(fPor, 0, 0, 4.95, 15.2, 0.25, 5.4), fid);
      for (const du of [-6.4, -2.2, 2.2, 6.4]) {
        const [px, pz] = fPor.P(du, 1.9);
        LMK.put(matAndesite, cyl(px, pz, -0.15, 4.58, 0.26, 0.28, 8), fid);
      }
      const [gx, gz] = fPor.P(0, 2.65);
      put3DText(LMK, mat3DWhite, 'GEMA TRISAKTI', gx, 4.48, gz, eS.ox, eS.oz, 0.55, 0.14, fid, 0.12, 0.06);
    }
  });

  /* 1D) GEDUNG S — HENDRIAWAN SIE / FEB (w518483249, 32m — 1:1 02_trisakti_feb.jpg & 12_trisakti_campus.jpg: Slate-Grey Facade + Cobalt Mansard Parapet + Blue Core Tower!) */
  addDet('w518483249', ({ r, fid, ring, cx, cz }) => {
    const H = 28.4;
    LMK.put(matAndesite, ext([safeInset(ring, 0.12)], -0.15, 3.4), fid);
    LMK.put(matUsaDarkG, ext([safeInset(ring, 1.05)], 3.4, H), fid);

    const spandParts = [], trimParts = [];
    for (let y = 3.4; y < H - 0.5; y += 3.55) {
      spandParts.push(ext([safeInset(ring, 0.24)], y, y + 1.45));
      trimParts.push(ext([safeInset(ring, 0.14)], y + 1.45, y + 1.72));
    }
    for (const e of edges(ring, 10)) {
      const { vOut } = outInfo(e, cx, cz);
      const nP = Math.max(3, Math.round(e.l / 6.2));
      const step = (e.l - 1.6) / nP;
      for (let i = 0; i <= nP; i++) {
        spandParts.push(box(e.fr, 0.8 + i * step, -0.25 * vOut, 3.4, 0.62, H - 3.4, 0.85));
      }
    }
    mergePutLmk(matUsaSlate, spandParts, fid);
    mergePutLmk(matUsaWhite, trimParts, fid);

    /* Signature Sloped Cobalt-Blue Corrugated Metal Mansard Parapet (02_trisakti_feb.jpg!) */
    LMK.put(matUsaBlue,  polyLimasan(ring, H, 3.6, 0.35, 3.8, 3), fid);
    LMK.put(matRoofDeck, ext([safeInset(ring, 3.2)], H + 3.2, H + 3.65), fid);

    /* Projecting Central Blue Core Tower on West & East Faces carrying Official White Trisula + 3D `FEB TRISAKTI` (02_trisakti_feb.jpg!) */
    const eW = pickFacingEdge(ring, cx, cz, -1, 0, 20);
    if (eW) {
      const fCore = frame(eW.mx + eW.ox * 0.45, eW.mz + eW.oz * 0.45, Math.atan2(-eW.ox, eW.oz));
      LMK.put(matUsaBlue,  box(fCore, 0, 0, 3.4, 10.6, H + 2.6, 2.4), fid);
      for (let y = 6.8; y < H + 4.5; y += 6.2) LMK.put(matUsaWhite, box(fCore, 0, 0.12, y, 10.8, 0.42, 2.48), fid);
      mountLogoOnFrame(ctx, fCore, 0, 1.26, H + 2.4, 3.6, 3.2, 0, logoTrisulaWhite, { fid, label: 'Trisakti_FEB_Core' });
      const [fx, fz] = fCore.P(0, 1.24);
      put3DText(LMK, mat3DWhite, 'FEB TRISAKTI', fx, H - 1.4, fz, eW.ox, eW.oz, 0.92, 0.20, fid, 0.10, 0.08);
    }
  });

  /* 1E) MASJID ASY-SYUHADA — GEDUNG U (w518483246, 14m — 1:1 12_trisakti_campus.jpg Center Foreground!) */
  addDet('w518483246', ({ r, fid, ring, cx, cz }) => {
    const wallH = 9.8;
    const th = dominantWallAngle(ring);
    const fM = frame(cx, cz, th);
    /* Grounded dark granite plinth + crisp modernist white prayer cube + recessed tall vertical louver bays */
    LMK.put(matAndesite,  ext([safeInset(ring, 0.0)], -0.15, 1.85), fid);
    LMK.put(matUsaDarkG,  ext([safeInset(ring, 1.05)], 1.85, wallH - 0.5), fid);
    LMK.put(matUsaWhite,  hollowParapet(safeInset(ring, 0.12), 1.85, wallH + 0.85, 0.05, 1.15), fid);

    const pierParts = [], louvParts = [];
    for (const e of edges(ring, 10)) {
      const { vOut } = outInfo(e, cx, cz);
      /* 4 rhythmic tall recessed vertical bays framed by bold white modernist piers (12_trisakti_campus.jpg!) */
      for (let i = 0; i <= 4; i++) {
        const s = 0.8 + (i / 4) * (e.l - 1.6);
        pierParts.push(box(e.fr, s, -0.30 * vOut, 1.85, 1.05, wallH - 1.6, 1.15));
      }
      pierParts.push(box(e.fr, e.l * 0.5, -0.25 * vOut, wallH - 1.35, e.l - 0.4, 1.65, 1.10));
      /* Upper louver screen panels inside the 4 bays */
      for (let b = 0; b < 4; b++) {
        const sM = 0.8 + ((b + 0.5) / 4) * (e.l - 1.6);
        louvParts.push(box(e.fr, sM, -0.78 * vOut, 5.2, (e.l - 1.6) / 4 - 1.15, 3.2, 0.26));
      }
    }
    mergePutLmk(matUsaWhite,  pierParts, fid);
    mergePutLmk(matUntarAlu,  louvParts, fid);

    /* Roof terrace slab + Iconic Dark Chocolate-Bronze Pyramidal Joglo/Limasan Roof + Finial (12_trisakti_campus.jpg!) */
    LMK.put(matRoofDeck, ext([safeInset(ring, 0.85)], wallH - 0.25, wallH + 0.25), fid);
    LMK.put(matMosqRoof, polyLimasan(safeInset(ring, 3.2), wallH + 0.25, 5.2, 0.25, 0.2, 5), fid);
    LMK.put(goldM,       cyl(cx, cz, wallH + 5.35, 1.65, 0.06, 0.18, 8), fid);

    /* Wide ceremonial granite entrance stair descending from south/east side + Tall Slender Raw-Concrete Minaret Tower (21.5m!) */
    const eS = pickFacingEdge(ring, cx, cz, 0.2, 1.0, 10);
    if (eS) {
      const fSt = frame(eS.mx + eS.ox * 2.2, eS.mz + eS.oz * 2.2, Math.atan2(-eS.ox, eS.oz));
      for (let st = 0; st < 7; st++) {
        LMK.put(matAndesite, box(fSt, 0, st * 0.45, -0.10, 8.6, 1.80 - st * 0.24, 0.52), fid);
      }
      const [mx, mz] = fSt.P(6.8, 1.8);
      LMK.put(matUsaRawCon, box(frame(mx, mz, fSt.ry), 0, 0, -0.15, 1.75, 21.6, 1.75), fid);
      LMK.put(matUsaWhite,  box(frame(mx, mz, fSt.ry), 0, 0, 19.2, 1.92, 0.45, 1.92), fid);
      LMK.put(lbGlow,       box(frame(mx, mz, fSt.ry), 0, 0, 19.8, 1.05, 1.25, 1.05), fid);
      LMK.put(goldM,        cyl(mx, mz, 21.45, 1.8, 0.05, 0.14, 6), fid);
    }
    void fM;
  });

  /* 1F) GEDUNG F & G — HERY HARTANTO / FTI (w518483255, 30m, U-shaped — 12_trisakti_campus.jpg right!) */
  addDet('w518483255', ({ r, fid, ring, cx, cz }) => {
    const H = 30.0;
    LMK.put(matAndesite, ext([safeInset(ring, 0.08)], -0.15, 3.2), fid);
    LMK.put(matUsaDarkG, ext([safeInset(ring, 1.15)], 3.2, H - 0.8), fid);

    const wallParts = [], finParts = [];
    for (let y = 3.2; y < H - 0.6; y += 3.6) {
      wallParts.push(ext([safeInset(ring, 0.18)], y, y + 1.35));
    }
    for (const e of edges(ring, 10)) {
      const { ox, oz, vOut } = outInfo(e, cx, cz);
      /* Solid off-white precast shear end-walls on narrow North/South flanks (12_trisakti_campus.jpg right!) */
      if (e.l < 24 && Math.abs(ox) > 0.65) {
        wallParts.push(box(e.fr, e.l * 0.5, -0.15 * vOut, 3.2, e.l - 0.3, H - 2.6, 0.95));
      } else {
        const nP = Math.max(4, Math.round(e.l / 5.2));
        const step = (e.l - 1.6) / nP;
        for (let i = 0; i <= nP; i++) finParts.push(box(e.fr, 0.8 + i * step, -0.30 * vOut, 3.2, 0.50, H - 3.6, 0.92));
      }
      void oz;
    }
    mergePutLmk(matUsaWhite, wallParts, fid);
    mergePutLmk(matUsaCream, finParts, fid);

    LMK.put(matRoofDeck, ext([safeInset(ring, 0.85)], H - 0.5, H + 0.15), fid);
    LMK.put(matUsaWhite, hollowParapet(safeInset(ring, 0.06), H - 0.5, H + 1.25, 0.04, 0.88), fid);
    putSafeRoofCore(ring, cx, cz, H + 0.15, 9.0, 2.8, 9.0, matUsaCream, matUsaSlate, fid);
    /* Signature Rooftop Steel Truss Awning / Pergola along East Wing (12_trisakti_campus.jpg right!) */
    const fPerg = frame(cx + 12.0, cz, 0.02);
    LMK.put(matUsaSilverR, box(fPerg, 0, 0, H + 2.8, 12.5, 0.22, 34.0), fid);
    const trussP = [];
    for (let dv = -15.5; dv <= 15.5; dv += 5.2) {
      for (const du of [-5.4, 5.4]) trussP.push(box(fPerg, du, dv, H + 0.15, 0.26, 2.7, 0.26));
      trussP.push(box(fPerg, 0, dv, H + 2.62, 11.4, 0.22, 0.22));
    }
    mergePutLmk(matWhiteClean, trussP, fid);
  });

  /* 1G) GEDUNG H, I, K — 167.5m ARTICULATED 3-SEGMENT ACADEMIC COMPLEX (w518483254: H=32m East FH, I=20m Center FEB Terrace, K=32m West FALTL Rooftop Garden!) */
  addDet('w518483254', ({ r, fid, ring, cx, cz }) => {
    const HLow = 20.4, HHigh = 32.0;
    /* Continuous grounded ground-to-5F colonnade & core across full 167.5m OSM footprint */
    LMK.put(matAndesite, ext([safeInset(ring, 0.08)], -0.15, 3.4), fid);
    LMK.put(matUsaDarkG, ext([safeInset(ring, 1.10)], 3.4, HLow - 0.6), fid);

    const spand = [], fins = [];
    for (let y = 3.4; y < HLow - 0.4; y += 3.55) spand.push(ext([safeInset(ring, 0.22)], y, y + 1.38));
    for (const e of edges(ring, 12)) {
      const { vOut } = outInfo(e, cx, cz);
      const nP = Math.max(4, Math.round(e.l / 6.0));
      const step = (e.l - 1.6) / nP;
      for (let i = 0; i <= nP; i++) fins.push(box(e.fr, 0.8 + i * step, -0.28 * vOut, 3.4, 0.56, HLow - 3.6, 0.92));
    }
    mergePutLmk(matUsaWhite, spand, fid);
    mergePutLmk(matUsaCream, fins, fid);
    LMK.put(matRoofDeck, ext([safeInset(ring, 0.80)], HLow - 0.4, HLow + 0.16), fid);
    LMK.put(matUsaWhite, hollowParapet(safeInset(ring, 0.06), HLow - 0.4, HLow + 1.05, 0.04, 0.80), fid);

    /* Center Building I Landscaped Terrace Deck (y = 20.5m, x = -4152..-4096) */
    const fI = frame(-4124.0, -1673.0, -0.035);
    LMK.put(w1Green, box(fI, 0, 0, HLow + 0.16, 48.0, 0.36, 15.5), fid);

    /* Articulated Twin Upper 9-Story Towers: West = Gedung K (FALTL, rooftop garden) & East = Gedung H (FH, mechanical crown) */
    for (const [ux, uz, lenU, isK] of [[-4182.0, -1670.0, 50.0, true], [-4066.5, -1674.5, 48.0, false]]) {
      const fT = frame(ux, uz, -0.035);
      const tH = HHigh - HLow;
      LMK.put(matUsaDarkG, box(fT, 0, 0, HLow, lenU - 2.4, tH - 0.5, 20.6), fid);
      const tSp = [];
      for (let y = HLow + 0.5; y < HHigh - 0.4; y += 3.55) tSp.push(box(fT, 0, 0, y, lenU, 1.38, 22.4));
      for (let du = -lenU * 0.46; du <= lenU * 0.46; du += 5.4) {
        for (const sd of [-1, 1]) tSp.push(box(fT, du, sd * 10.9, HLow, 0.58, tH, 0.88));
      }
      mergePutLmk(matUsaWhite, tSp, fid);
      LMK.put(matUsaNavy,  box(fT, 0, 0, HHigh - 0.2, lenU + 0.4, 0.72, 22.8), fid);
      LMK.put(matRoofDeck, box(fT, 0, 0, HHigh + 0.10, lenU - 1.8, 0.32, 20.6), fid);
      if (isK) {
        /* FALTL Rooftop Landscape Garden + Pergola Trellis (verified!) */
        LMK.put(w1Green,       box(fT, 0, 0, HHigh + 0.42, lenU - 7.0, 0.36, 14.0), fid);
        LMK.put(matWhiteClean, box(fT, -8.0, 0, HHigh + 2.8, 16.0, 0.24, 9.5), fid);
        for (const du of [-15, -1]) for (const dv of [-4.2, 4.2]) LMK.put(matAndesite, box(fT, du, dv, HHigh + 0.42, 0.34, 2.4, 0.34), fid);
      } else {
        LMK.put(matUsaRawCon, box(fT, 0, 0, HHigh + 0.42, 16.0, 3.0, 10.5), fid);
        LMK.put(matSolar,     box(fT, 14.0, 0, HHigh + 0.55, 11.0, 0.24, 9.0), fid);
      }
    }
  });

  /* 1H) GEDUNG D (w518483262, 30m) & GEDUNG E (w518483261, 24m) — East Engineering Wings + Connecting Skybridge */
  addDet('w518483262', ({ r, fid, ring, cx, cz }) => {
    const H = 30.0;
    LMK.put(matAndesite, ext([safeInset(ring, 0.10)], -0.15, 3.2), fid);
    LMK.put(matUsaDarkG, ext([safeInset(ring, 1.05)], 3.2, H - 0.6), fid);
    const finP = [];
    for (let y = 3.2; y < H - 0.5; y += 3.65) finP.push(ext([safeInset(ring, 0.35)], y, y + 0.85));
    for (const e of edges(ring, 10)) {
      const { vOut } = outInfo(e, cx, cz);
      const nP = Math.max(4, Math.round(e.l / 3.4));
      const step = (e.l - 1.2) / nP;
      for (let i = 0; i <= nP; i++) finP.push(box(e.fr, 0.6 + i * step, -0.28 * vOut, 3.2, 0.42, H - 3.4, 0.88));
    }
    mergePutLmk(matUsaCream, finP, fid);
    LMK.put(matRoofDeck,  ext([safeInset(ring, 0.85)], H - 0.5, H + 0.14), fid);
    LMK.put(matUsaSlate,  hollowParapet(safeInset(ring, 0.06), H - 0.5, H + 1.25, 0.04, 0.82), fid);
    putSafeRoofCore(ring, cx, cz, H + 0.14, 10.0, 2.8, 12.0, matUsaCream, matUsaSlate, fid);
  });

  addDet('w518483261', ({ r, fid, ring, cx, cz }) => {
    const H = 24.0;
    LMK.put(matAndesite, ext([safeInset(ring, 0.10)], -0.15, 3.2), fid);
    LMK.put(matUsaDarkG, ext([safeInset(ring, 1.00)], 3.2, H - 0.6), fid);
    const sp = [];
    for (let y = 3.2; y < H - 0.5; y += 3.45) sp.push(ext([safeInset(ring, 0.14)], y, y + 1.32));
    for (const e of edges(ring, 10)) {
      const { vOut } = outInfo(e, cx, cz);
      const nP = Math.max(3, Math.round(e.l / 5.8));
      const step = (e.l - 1.4) / nP;
      for (let i = 0; i <= nP; i++) sp.push(box(e.fr, 0.7 + i * step, -0.28 * vOut, 3.2, 0.54, H - 3.4, 0.88));
    }
    mergePutLmk(matUsaWhite, sp, fid);
    LMK.put(matRoofDeck, ext([safeInset(ring, 0.85)], H - 0.5, H + 0.14), fid);
    LMK.put(matUsaBlue,  hollowParapet(safeInset(ring, 0.06), H - 0.5, H + 1.15, 0.04, 0.82), fid);
    putSafeRoofCore(ring, cx, cz, H + 0.14, 9.5, 2.4, 10.5, matUsaWhite, matUsaSlate, fid);
    /* Structural skybridge bridging Gedung D (z=-1749) <-> Gedung E (z=-1739) cleanly */
    putAnchoredSkybridge([-3978.0, -1749.5], [-3980.0, -1738.5], 10.6, 4.0, 3.4, matUsaWhite, matUsaDarkG, matUsaSlate, fid);
  });

  /* 1I) LOW-RISE PITCHED-ROOF ACADEMIC WINGS: Gedung N/O/P (FEB, Pale-Silver Gable Roofs) + Gedung A1/A2 (Terracotta Hipped Roofs) + Gedung R + Gedung L! */
  for (const [id, wallH, roofRise, roofMat, accMat] of [
    ['w518483251', 10.4, 3.4, matUsaSilverR, matUsaBlue],  // Gedung N
    ['w518483252', 10.4, 3.4, matUsaSilverR, matUsaBlue],  // Gedung O
    ['w518483253', 10.4, 3.4, matUsaSilverR, matUsaBlue],  // Gedung P
    ['w518483257',  9.6, 3.2, matUsaGemaRf,  matUsaWhite], // Gedung A2
    ['w518483258',  9.6, 3.2, matUsaGemaRf,  matUsaWhite], // Gedung A1
    ['w519523107', 10.8, 3.2, matUsaSilverR, matUsaNavy],  // Gedung R
  ]) {
    addDet(id, ({ r, fid, ring, cx, cz }) => {
      LMK.put(matAndesite, ext([safeInset(ring, 0.08)], -0.15, 1.2), fid);
      LMK.put(matUsaDarkG, ext([safeInset(ring, 0.92)], 1.2, wallH - 0.3), fid);
      const parts = [];
      for (let y = 1.2; y < wallH - 0.4; y += 3.2) parts.push(ext([safeInset(ring, 0.14)], y, y + 1.15));
      for (const e of edges(ring, 8)) {
        const { vOut } = outInfo(e, cx, cz);
        const nP = Math.max(3, Math.round(e.l / 5.4));
        const step = (e.l - 1.2) / nP;
        for (let i = 0; i <= nP; i++) parts.push(box(e.fr, 0.6 + i * step, -0.24 * vOut, 1.2, 0.46, wallH - 1.2, 0.78));
      }
      mergePutLmk(matUsaCream, parts, fid);
      LMK.put(accMat,  ext([safeInset(ring, 0.02)], wallH - 0.35, wallH + 0.35), fid);
      LMK.put(roofMat, polyLimasan(ring, wallH + 0.35, roofRise, 0.55, 2.6, 4), fid);
    });
  }

  /* Gedung L (w519523108, 77x25m SW Studio Wing facing Boulevard Trisakti-UNTAR & New Gate S. Parman!) */
  addDet('w519523108', ({ r, fid, ring, cx, cz }) => {
    const H = 16.0;
    LMK.put(matAndesite, ext([safeInset(ring, 0.08)], -0.15, 2.8), fid);
    LMK.put(matUsaDarkG, ext([safeInset(ring, 0.95)], 2.8, H - 0.6), fid);
    const finP = [];
    for (let y = 2.8; y < H - 0.5; y += 3.4) finP.push(ext([safeInset(ring, 0.16)], y, y + 1.05));
    for (const e of edges(ring, 10)) {
      const { vOut } = outInfo(e, cx, cz);
      const nP = Math.max(4, Math.round(e.l / 4.2));
      const step = (e.l - 1.4) / nP;
      for (let i = 0; i <= nP; i++) finP.push(box(e.fr, 0.7 + i * step, -0.26 * vOut, 2.8, 0.44, H - 3.0, 0.85));
    }
    mergePutLmk(matUsaWhite, finP, fid);
    LMK.put(matRoofDeck, ext([safeInset(ring, 0.75)], H - 0.4, H + 0.14), fid);
    LMK.put(matUsaNavy,  hollowParapet(safeInset(ring, 0.04), H - 0.4, H + 1.05, 0.04, 0.78), fid);
    LMK.put(w1Green,     ext([safeInset(ring, 3.8)], H + 0.14, H + 0.46), fid);
  });

  /* 1J) STUDENT CANTEEN & UKM PAVILIONS (Gedung J w518483244, X w518483245, W w518483247) */
  for (const pid of ['w518483244', 'w518483245', 'w518483247']) {
    addDet(pid, ({ r, fid, ring, cx, cz }) => {
      const wallH = 4.6;
      LMK.put(matAndesite, ext([safeInset(ring, 0.04)], -0.15, 0.55), fid);
      LMK.put(matUsaDarkG, ext([safeInset(ring, 0.85)], 0.55, wallH), fid);
      const colP = [];
      for (const e of edges(ring, 6)) {
        const { vOut } = outInfo(e, cx, cz);
        for (let i = 0; i <= 3; i++) colP.push(box(e.fr, 0.6 + (i / 3) * (e.l - 1.2), -0.22 * vOut, 0.55, 0.42, wallH - 0.55, 0.42));
      }
      mergePutLmk(matUsaCream, colP, fid);
      LMK.put(matTerra, polyLimasan(ring, wallH, 2.4, 0.75, 1.4, 4), fid);
    });
  }

  /* 1K) TRISAKTI LANDMARK GATES, MONUMEN 12 MEI 1998, LAPANGAN BASKET NW & CAMPUS WALKWAYS */
  {
    const gmFid = BID.get('w518483250') ?? -1;

    /* Gerbang Utama Jl. Kyai Tapa (-4172, -1832 — 1:1 10_trisakti_kompas.png!) */
    const fGateA = frame(-4172.0, -1832.0, -0.075);
    LMK.put(matUsaWhite, box(fGateA, 0, 0, 5.35, 25.4, 4.9, 1.75), -1);
    /* Smoothly curved 6-segment stepped wing arches left & right (replaces 3 boxy blocks!) */
    for (const su of [-1, 1]) {
      LMK.put(matAndesite, box(fGateA, su * 15.6, 0, -0.15, 5.8, 3.85, 2.3), -1);
      for (let k = 0; k < 6; k++) {
        const frac = k / 5;
        const hSeg = 8.2 * Math.sqrt(Math.max(0.08, 1 - frac * frac * 0.88));
        LMK.put(matUsaWhite, box(fGateA, su * (13.4 + k * 1.22), 0, 3.7, 1.32, hSeg, 1.85 - k * 0.04), -1);
      }
    }
    /* Two-lane driveway under the gapura: sliding bar gates parked open behind the wings, boom barriers and a kerbed island */
    LMK.put(matDarkCharc, box(fGateA, 1.6, 1.2, -0.1, 14.4, 0.37, 27), -1);
    LMK.put(matAndesite, box(fGateA, 1.6, 0.5, 0, 1.2, 0.44, 9), -1);
    for (const v of [-11, -8, -5, 6, 9, 12]) LMK.put(matUsaWhite, box(fGateA, 1.6, v, 0.27, 0.15, 0.02, 1.8), -1);
    for (const su of [-1, 1]) {
      for (let u = 0; u < 6; u += 0.3) LMK.put(matDarkCharc, box(fGateA, su * 12.9 + su * u, 1.7, 0.2, 0.06, 2.1, 0.06), -1);
      for (const y of [0.25, 1.2, 2.2]) LMK.put(matDarkCharc, box(fGateA, su * 15.85, 1.7, y, 6, 0.09, 0.08), -1);
      LMK.put(spbuYel, box(fGateA, 1.6 + su * 0.2, -2.5, 0.4, 0.36, 0.95, 0.36), -1);
      LMK.put(spbuRed, box(fGateA, 1.6 + su * 3.4, -2.5, 1.2, 6, 0.1, 0.1), -1);
    }
    for (const v of [-3.8, 0.5, 4.8]) LMK.put(spbuYel, cyl(...fGateA.P(1.6, v), 0.44, 0.75, 0.1, 0.1, 8), -1);
    /* Dark-stone guard post, west side */
    LMK.put(matAndesite, box(fGateA, -11.4, 0.9, -0.15, 4.4, 3.75, 3.9), -1);
    LMK.put(matUsaDarkG, box(fGateA, -11.4, -0.95, 1.1, 3.0, 1.75, 0.28), -1);
    LMK.put(matUsaWhite, box(fGateA, -11.4, 0.9, 3.60, 5.1, 0.55, 4.6), -1);

    /* True 3D Extruded Navy Letters `UNIVERSITAS / TRISAKTI` + Official Trisula Left (East +u) + `PAHLAWAN REFORMASI` Right (West -u) — 1:1 10_trisakti_kompas.png! */
    const nxG = -fGateA.v[0], nzG = -fGateA.v[1];
    const [g1x, g1z] = fGateA.P(0, -0.92);
    put3DText(LMK, mat3DNavy, 'UNIVERSITAS', g1x, 8.20, g1z, nxG, nzG, 1.38, 0.24, -1, 0.16, 0.10);
    put3DText(LMK, mat3DNavy, 'TRISAKTI',    g1x, 5.95, g1z, nxG, nzG, 1.96, 0.28, -1, 0.22, 0.10);
    mountLogoOnFrame(ctx, fGateA, 15.6, -0.98, 7.6, 4.2, 3.8, Math.PI, logoTrisulaNavy, { fid: -1, label: 'Trisakti_GateA_Trisula' });
    const [grx, grz] = fGateA.P(-15.5, -0.94);
    put3DText(LMK, matDarkCharc, 'PAHLAWAN',  grx, 7.85, grz, nxG, nzG, 0.44, 0.14, -1, 0.08, 0.06);
    put3DText(LMK, matDarkCharc, 'REFORMASI', grx, 7.10, grz, nxG, nzG, 0.44, 0.14, -1, 0.08, 0.06);

    /* Inter-building covered walkways stitching P <-> O <-> N & C <-> A1 <-> A2 <-> F */
    putCoveredWalkway([-4180.0, -1734.0], [-4180.0, -1705.0], 3.4, 3.10, matUsaCanG, matUsaWhite);
    putCoveredWalkway([-4048.0, -1783.0], [-4048.0, -1737.0], 3.4, 3.10, matUsaCanG, matUsaWhite);
    putCoveredWalkway([-4139.0, -1768.0], [-4113.0, -1768.0], 3.2, 3.10, matUsaCanG, matUsaWhite);

    /* Monumen Tragedi 12 Mei 1998 (Tugu Reformasi) + Ceremonial Flagpole Plaza — 100% road-free inside fMonPlz (-4235.5, -1771.5)!
       Strict Zero-Z-Fight Elevation Ladder: terrain 0.00 < OSM service roads 0.302 < granite plaza 0.340 < monument stepped drum 0.880 < marble plinth 1.240! */
    const fMonPlzRef = frame(-4235.5, -1771.5, -0.04);
    const [m12x, m12z] = fMonPlzRef.P(1.5, 2.5);
    const fMon12 = frame(m12x, m12z, -0.04);
    LMK.put(matAndesite, cyl(m12x, m12z, 0.34, 0.54, 6.2, 5.6, 24), gmFid);
    LMK.put(matUsaWhite, cyl(m12x, m12z, 0.88, 0.36, 4.6, 4.3, 24), gmFid);
    LMK.put(matBrassPBR, cyl(m12x, m12z, 1.24, 0.05, 4.38, 4.35, 24), gmFid);
    /* 4 Soaring Commemorative Pillars (4 Pahlawan Reformasi) with recessed shadow flutes, brass capitals & dusk uplight collars */
    for (const [pu, pv, ph] of [[-1.95, -0.95, 9.4], [-0.65, -1.45, 10.8], [0.65, -1.45, 10.8], [1.95, -0.95, 9.4]]) {
      LMK.put(matAndesite, box(fMon12, pu, pv, 1.24, 0.96, 0.42, 0.96), gmFid);
      LMK.put(lbGlow,      box(fMon12, pu, pv, 1.66, 0.84, 0.06, 0.84), gmFid);
      LMK.put(matUsaWhite, box(fMon12, pu, pv, 1.72, 0.76, ph, 0.76), gmFid);
      LMK.put(matDarkCharc, box(fMon12, pu, pv + 0.36, 3.8, 0.16, ph * 0.42, 0.08), gmFid);
      LMK.put(matBrassPBR, box(fMon12, pu, pv, 1.72 + ph, 0.88, 0.38, 0.88), gmFid);
    }
    /* Front Commemorative Prasasti 12 Mei 1998 Wall + Engraved Brass Relief Tablet */
    LMK.put(matAndesite, box(fMon12, 0, 1.65, 1.24, 5.0, 1.75, 0.72), gmFid);
    LMK.put(matBrassPBR, box(fMon12, 0, 2.02, 1.56, 4.1, 0.96, 0.09), gmFid);
    LMK.put(matBrassPBR, box(fMon12, 0, 1.28, 1.56, 4.1, 0.96, 0.09), gmFid);
    /* 2-Tier Stepped Ceremonial Flagpole Dais (directly north behind Tugu 12 Mei on Gedung M ceremonial axis, zero road overlap!) */
    LMK.put(matAndesite,   box(fMonPlzRef, 1.5, -8.2, 0.34, 12.4, 0.22, 4.2), gmFid);
    LMK.put(matPedGranite, box(fMonPlzRef, 1.5, -8.2, 0.56, 11.0, 0.18, 3.0), gmFid);
    LMK.put(matAndesite,   box(fMonPlzRef, 1.5, -5.85, 0.34, 4.6, 0.14, 0.55), gmFid);
    /* 3 Hero Ceremonial Flagpoles: Trisakti Royal Navy (West) + Sang Saka Merah Putih Centerpiece (14.0m) + Reformasi/Faculty Banner (East) */
    putFlagpole(...fMonPlzRef.P(-2.3, -8.2), 0.74, 12.0, matUsaNavy, gmFid, false, 0.26);
    putFlagpole(...fMonPlzRef.P( 1.5, -8.5), 0.74, 14.0, spbuRed,    gmFid, true,  0.28);
    putFlagpole(...fMonPlzRef.P( 5.3, -8.2), 0.74, 12.0, matUsaNavy, gmFid, 'banner', 0.26);

    /* Lapangan Basket Outdoor NW Trisakti — Relocated into exact road-free Pocket A (-4203.0, -1790.2, ang=+0.25, roadClear=+0.73m!)
       Zero OSM road slicing through the court! Strict stepped zero-z-fight deck: apron 0.340 < blue acrylic 0.376 < terracotta paint 0.400 < FIBA white lines 0.424! */
    const fBsk = frame(-4203.0, -1790.2, 0.25);
    const bskKeep = { keepMacro: true };
    LMK.put(matAndesite,  box(fBsk, 0, 0, -0.15, 16.0, 0.490, 28.6), -1); // Grounded raised apron + perimeter curb (top 0.340m)
    LMK.put(matCourtBlue, box(fBsk, 0, 0,  0.340, 15.0, 0.036, 27.6), -1); // Royal-blue acrylic sports surface (top 0.376m)
    /* Terracotta-red painted keys (paint) & center jump circle (top 0.400m -> +2.4cm proud over blue!) */
    LMK.put(matCourtRed,  box(fBsk, 0, -9.3, 0.376, 4.0, 0.024, 5.0), -1);
    LMK.put(matCourtRed,  box(fBsk, 0,  9.3, 0.376, 4.0, 0.024, 5.0), -1);
    LMK.put(matCourtRed,  cyl(-4203.0, -1790.2, 0.376, 0.024, 1.75, 1.75, 22), -1);
    /* Complete FIBA Crisp White Court Markings (y=0.400..0.424m -> +2.4cm ABOVE red paint & +4.8cm ABOVE blue -> ZERO z-fight on mobile!) */
    const courtLines = [
      box(fBsk, 0, 0, 0.400, 13.20, 0.024, 0.14), // Half-court line
    ];
    /* Center circle ring (20 segments, r=1.75m) */
    for (let k = 0; k < 20; k++) {
      const a0 = (k / 20) * Math.PI * 2, a1 = ((k + 1) / 20) * Math.PI * 2;
      const am = (a0 + a1) * 0.5, segL = 2 * 1.75 * Math.sin(Math.PI / 20) + 0.04;
      const [sx, sz] = fBsk.P(Math.cos(am) * 1.75, Math.sin(am) * 1.75);
      const fs = frame(sx, sz, 0.25 + am + Math.PI * 0.5);
      courtLines.push(box(fs, 0, 0, 0.400, segL, 0.024, 0.13));
    }
    for (const sd of [-1, 1]) {
      /* Sidelines & baselines */
      courtLines.push(box(fBsk, sd * 6.60, 0, 0.400, 0.14, 0.024, 23.74));
      courtLines.push(box(fBsk, 0, sd * 11.80, 0.400, 13.34, 0.024, 0.14));
      /* Free-throw key outlines + free-throw line */
      courtLines.push(box(fBsk, -2.0, sd * 9.30, 0.400, 0.13, 0.024, 5.06));
      courtLines.push(box(fBsk,  2.0, sd * 9.30, 0.400, 0.13, 0.024, 5.06));
      courtLines.push(box(fBsk,  0.0, sd * 6.80, 0.400, 4.14, 0.024, 0.13));
      /* Free-throw semicircle (10 segments, r=1.65m facing half-court) */
      for (let k = 0; k < 10; k++) {
        const a0 = (k / 10) * Math.PI, a1 = ((k + 1) / 10) * Math.PI;
        const am = (a0 + a1) * 0.5, segL = 2 * 1.65 * Math.sin(Math.PI / 20) + 0.04;
        const [sx, sz] = fBsk.P(Math.cos(am) * 1.65, sd * (6.80 - Math.sin(am) * 1.65));
        const fs = frame(sx, sz, 0.25 + (sd > 0 ? -am : am) + Math.PI * 0.5);
        courtLines.push(box(fs, 0, 0, 0.400, segL, 0.024, 0.12));
      }
      /* Curved FIBA 3-Point Arc (14 segments, r=5.45m centered at hoop v=sd*10.55) + straight corner-3 wings to baseline */
      courtLines.push(box(fBsk, -5.45, sd * 11.18, 0.400, 0.13, 0.024, 1.32));
      courtLines.push(box(fBsk,  5.45, sd * 11.18, 0.400, 0.13, 0.024, 1.32));
      for (let k = 0; k < 14; k++) {
        const a0 = (k / 14) * Math.PI, a1 = ((k + 1) / 14) * Math.PI;
        const am = (a0 + a1) * 0.5, segL = 2 * 5.45 * Math.sin(Math.PI / 28) + 0.06;
        const [sx, sz] = fBsk.P(Math.cos(am) * 5.45, sd * (10.55 - Math.sin(am) * 5.45));
        const fs = frame(sx, sz, 0.25 + (sd > 0 ? -am : am) + Math.PI * 0.5);
        courtLines.push(box(fs, 0, 0, 0.400, segL, 0.024, 0.13));
      }
    }
    mergePutLmk(matWhiteClean, courtLines, -1, bskKeep);

    /* Pro-Grade 3D Basketball Hoops at BOTH Baselines (padded base, gooseneck mast, boom, tempered glass backboard + aluminum frame, orange torus rim + cord net!) */
    const hoopSteel = [], hoopPad = [], hoopFrame = [], hoopGlass = [], hoopRim = [], hoopNet = [];
    for (const sd of [-1, 1]) {
      /* Heavy padded dark-navy stanchion base bolted outside baseline */
      hoopPad.push(box(fBsk, 0, sd * 12.85, 0.34, 0.76, 1.22, 0.82));
      /* Upright gooseneck steel post + cantilevered overhead boom + angled brace */
      hoopSteel.push(box(fBsk, 0, sd * 12.85, 0.34, 0.28, 3.65, 0.28));
      hoopSteel.push(box(fBsk, 0, sd * 11.98, 3.62, 0.24, 0.24, 1.88));
      hoopSteel.push(box(fBsk, 0, sd * 12.22, 2.75, 0.14, 0.88, 0.14));
      /* Tempered glass backboard + 4-bar crisp white aluminum perimeter frame (zero coplanar overlap!) */
      hoopGlass.push(box(fBsk, 0, sd * 11.06, 2.96, 1.72, 1.00, 0.07));
      hoopFrame.push(box(fBsk, 0, sd * 11.06, 3.96, 1.88, 0.08, 0.10)); // top bar
      hoopFrame.push(box(fBsk, 0, sd * 11.06, 2.88, 1.88, 0.08, 0.10)); // bottom pad bar
      hoopFrame.push(box(fBsk, -0.90, sd * 11.06, 2.96, 0.08, 1.00, 0.10)); // left bar
      hoopFrame.push(box(fBsk,  0.90, sd * 11.06, 2.96, 0.08, 1.00, 0.10)); // right bar
      /* Orange shooter's square target on front face + 3D Torus breakaway rim + tapered white cord net */
      hoopRim.push(box(fBsk, 0, sd * 11.00, 3.08, 0.56, 0.06, 0.05));
      hoopRim.push(box(fBsk, 0, sd * 11.00, 3.48, 0.56, 0.06, 0.05));
      const [rx, rz] = fBsk.P(0, sd * 10.68);
      hoopRim.push(new THREE.TorusGeometry(0.25, 0.036, 6, 14).rotateX(Math.PI * 0.5).translate(rx, 3.06, rz));
      hoopNet.push(cyl(rx, rz, 2.62, 0.44, 0.13, 0.24, 10));
    }
    mergePutLmk(matDarkCharc,  hoopSteel, -1, bskKeep);
    mergePutLmk(matUsaNavy,    hoopPad,   -1, bskKeep);
    mergePutLmk(matWhiteClean, hoopFrame, -1, bskKeep);
    mergePutLmk(w1SkyGlass,    hoopGlass, -1, bskKeep);
    mergePutLmk(spbuRed,       hoopRim,   -1, bskKeep);
    mergePutLmk(matWhiteClean, hoopNet,   -1, bskKeep);

    /* Full Perimeter Steel-Framed Ball-Stop Fencing (h=3.45m, 2 open player gates facing Monument Plaza & Gedung R) + 4 Twin-Head Corner Floodlight Towers */
    const fencePosts = [], floodPoles = [], floodGlow = [];
    for (const sdU of [-1, 1]) {
      /* Sideline posts along u = ±7.75m, leaving 2.8m open entry gate at v in [-1.4..+1.4] */
      for (const vP of [-14.0, -10.5, -7.0, -3.5, -1.5, 1.5, 3.5, 7.0, 10.5, 14.0]) {
        const [px, pz] = fBsk.P(sdU * 7.75, vP);
        fencePosts.push(cyl(px, pz, 0.34, 3.42, 0.075, 0.065, 6));
      }
      /* Top, mid & lower rails flanking gate opening */
      for (const yR of [0.62, 2.02, 3.68]) {
        fencePosts.push(box(fBsk, sdU * 7.75, -7.75, yR, 0.08, 0.08, 12.55));
        fencePosts.push(box(fBsk, sdU * 7.75,  7.75, yR, 0.08, 0.08, 12.55));
      }
      /* Gate header portal beam at y=3.10m */
      fencePosts.push(box(fBsk, sdU * 7.75, 0, 3.05, 0.10, 0.12, 3.08));
    }
    for (const sdV of [-1, 1]) {
      /* Endline ball-stop grille behind hoops (posts + top/mid/bottom rails + protective vertical pickets) */
      for (let uP = -6.4; uP <= 6.41; uP += 1.6) {
        const [px, pz] = fBsk.P(uP, sdV * 14.0);
        fencePosts.push(cyl(px, pz, 0.34, 3.42, 0.055, 0.05, 6));
      }
      for (const yR of [0.62, 1.55, 2.55, 3.68]) {
        fencePosts.push(box(fBsk, 0, sdV * 14.0, yR, 15.56, 0.08, 0.08));
      }
      /* 4 Corner Twin-Head Galvanized LED Court Floodlight Towers (h=8.4m, keepMacro: true!) */
      for (const sdU of [-1, 1]) {
        const [fx, fz] = fBsk.P(sdU * 7.65, sdV * 13.85);
        floodPoles.push(cyl(fx, fz, 0.34, 8.4, 0.145, 0.085, 8));
        floodPoles.push(box(fBsk, sdU * 7.65, sdV * 13.85, 8.62, 1.65, 0.14, 0.16));
        for (const df of [-0.52, 0.52]) {
          floodPoles.push(box(fBsk, sdU * 7.65 + df, sdV * 13.55, 8.50, 0.44, 0.28, 0.34));
          floodGlow.push(box(fBsk,  sdU * 7.65 + df, sdV * 13.36, 8.52, 0.38, 0.20, 0.07));
        }
      }
    }
    mergePutLmk(matDarkCharc,  fencePosts, -1, bskKeep);
    mergePutLmk(spireM,        floodPoles, -1, bskKeep);
    mergePutLmk(lbGlow,        floodGlow,  -1, bskKeep);
    /* Player Team Benches (West sideline) & 2-Tier Timber/Concrete Spectator Step Bleachers (East sideline) */
    for (const vBn of [-4.8, 4.8]) {
      /* West player bench inside sideline apron */
      LMK.put(matAndesite, box(fBsk, -7.25, vBn - 1.2, 0.34, 0.44, 0.42, 0.24), -1);
      LMK.put(matAndesite, box(fBsk, -7.25, vBn + 1.2, 0.34, 0.44, 0.42, 0.24), -1);
      LMK.put(matUsaNavy,  box(fBsk, -7.25, vBn,       0.76, 0.48, 0.09, 3.0),  -1);
      /* East 2-tier spectator bleachers */
      LMK.put(matAndesite, box(fBsk, 7.12, vBn, 0.34, 0.46, 0.44, 3.6), -1);
      LMK.put(matAstWood,  box(fBsk, 7.12, vBn, 0.78, 0.44, 0.07, 3.6), -1);
      LMK.put(matAndesite, box(fBsk, 7.46, vBn, 0.34, 0.36, 0.84, 3.6), -1);
      LMK.put(matAstWood,  box(fBsk, 7.46, vBn, 1.18, 0.36, 0.07, 3.6), -1);
    }

    /* New Gate S. Parman (-4292, -1738) + Sculpted Curved White Crescent Pedestrian Shelter (-4302, -1670 — VERIFIED satellite!) */
    const fGateSP = frame(-4308.5, -1671.8, Math.PI * 0.5);
    LMK.put(matAndesite, box(fGateSP, -8.8, 0, -0.15, 2.4, 5.5, 2.8), -1);
    LMK.put(matAndesite, box(fGateSP,  8.8, 0, -0.15, 2.4, 5.5, 2.8), -1);
    LMK.put(matUsaNavy,  box(fGateSP, 0, 0, 5.2, 20.4, 2.4, 3.4), -1);
    LMK.put(matUsaWhite, box(fGateSP, 0, 0, 7.6, 21.2, 0.58, 3.9), -1);
    LMK.put(matSolar,    box(fGateSP, 0, 0, 8.18, 16.5, 0.22, 2.6), -1);
    LMK.put(matUsaDarkG, box(fGateSP, 6.1, 0, 0.05, 2.8, 3.4, 2.6), -1);
    const [spTx, spTz] = fGateSP.P(-1.2, 1.74);
    put3DText(LMK, mat3DWhite, 'UNIVERSITAS TRISAKTI', spTx, 5.88, spTz, fGateSP.v[0], fGateSP.v[1], 0.92, 0.20, -1, 0.12, 0.08);
    mountLogoOnFrame(ctx, fGateSP, 7.8, 1.76, 6.4, 2.1, 1.9, 0, logoTrisulaWhite, { fid: -1, label: 'Trisakti_GateSP' });

    /* SW Curved White Pedestrian Canopy & Bus-Stop Plaza Shelter at S. Parman x Boundary Boulevard (-4302, -1670) */
    const fSW = frame(-4310.5, -1694.0, Math.PI * 0.5 - 0.08);
    const swCan = [];
    for (let i = 0; i < 8; i++) {
      const t = (i / 7) - 0.5;
      const gSeg = box(fSW, t * 22.0, Math.cos(t * 2.4) * 2.2 - 1.5, 4.15, 3.2, 0.34, 5.4);
      swCan.push(gSeg);
      if (i % 2 === 0 || i === 7) {
        const [px, pz] = fSW.P(t * 22.0, Math.cos(t * 2.4) * 2.2 - 2.6);
        swCan.push(cyl(px, pz, -0.15, 4.35, 0.18, 0.22, 8));
      }
    }
    mergePutLmk(matUsaWhite, swCan, -1);
    LMK.put(lbGlow, box(fSW, 0, 0.4, 4.04, 18.5, 0.08, 0.32), -1);
  }

  /* ============================================================================
     SUBZONE 2: UNIVERSITAS TARUMANAGARA (UNTAR) KAMPUS 1 (6 BUILDINGS + 5 SKYBRIDGES + GATES)
     ============================================================================ */

  /* 2A) GEDUNG UTAMA UNTAR — MAIN BUILDING (w518483242, 74m + 84.5m Sloped Travertine Sail! — 1:1 03_untar_utama.jpg & 04_untar_gedung1.jpg!) */
  addDet('w518483242', ({ r, fid, ring, cx, cz }) => {
    const H = 74.0;
    const fU = frame(cx, cz, -0.028); // -u = West (S. Parman), +v = South (Taman S. Parman)
    const uW = 58.0, vD = 46.5;

    /* Grounded stone & horizontal acoustic-louver 2-story podium (03_untar_utama.jpg bottom!) */
    LMK.put(matAndesite,  box(fU, 0, 0, -0.15, uW + 0.6, 2.2, vD + 0.6), fid);
    LMK.put(matUntarTrav, box(fU, 0, 0, 2.05, uW, 5.4, vD), fid);
    const podLouv = [];
    for (let y = 2.6; y <= 6.8; y += 0.55) {
      podLouv.push(box(fU, -uW * 0.5 - 0.18, -4.0, y, 0.42, 0.18, vD * 0.68));
      podLouv.push(box(fU, -4.0, vD * 0.5 + 0.18, y, uW * 0.68, 0.18, 0.42));
    }
    mergePutLmk(matUntarAlu, podLouv, fid);

    /* Main Cobalt-Blue Unitized Curtain-Wall Shaft (recessed cleanly inside structural mullions -> ZERO zoom-out flicker!) */
    LMK.put(matUntarBlueG, box(fU, -3.5, 1.5, 7.45, uW - 9.0, H - 7.45, vD - 5.0), fid);
    const gridParts = [];
    for (let y = 11.2; y < H - 1.5; y += 3.65) {
      gridParts.push(box(fU, -3.5, 1.5, y, uW - 8.2, 0.34, vD - 4.2));
    }
    mergePutLmk(matUntarAlu, gridParts, fid);

    /* 4 TRUE STAGGERED 3-STORY RECESSED WHITE-FRAMED SKY-BOXES on West (S. Parman) & South (Taman S. Parman) Faces (04_untar_gedung1.jpg!) */
    const skyBoxFrames = [], skyBoxVoids = [];
    /* West facade (facing Jl. Letjen S. Parman, proud crisp white 4-sided architectural portal frames!) */
    for (const [dv, sy] of [[-11.5, 14.0], [-0.5, 28.0], [10.5, 42.0], [-3.5, 54.0]]) {
      const uFace = -uW * 0.5 + 0.85;
      skyBoxFrames.push(box(fU, uFace, dv, sy, 2.4, 11.4, 5.6));
      skyBoxVoids.push( box(fU, uFace - 0.65, dv, sy + 0.70, 1.45, 10.0, 4.2));
    }
    /* South facade (facing Jl. Taman S. Parman) */
    for (const [du, sy] of [[-17.5, 16.0], [-6.5, 32.0], [4.5, 44.0], [-10.5, 55.0]]) {
      const vFace = vD * 0.5 - 0.85;
      skyBoxFrames.push(box(fU, du, vFace, sy, 5.6, 11.4, 2.4));
      skyBoxVoids.push( box(fU, du, vFace + 0.65, sy + 0.70, 4.2, 10.0, 1.45));
    }
    mergePutLmk(matUntarTrav, skyBoxFrames, fid);
    mergePutLmk(matDarkCharc, skyBoxVoids, fid);

    /* Exposed Glass-and-Louver Stairwell Tower tucked next to the White Sail Fin (04_untar_gedung1.jpg!) */
    const uStair = 12.5, vStair = vD * 0.5 - 0.6;
    LMK.put(matUntarBlueG, box(fU, uStair, vStair, 7.45, 7.4, H - 10.5, 4.2), fid);
    const stairRibs = [];
    for (let y = 9.0; y < H - 3.5; y += 2.8) stairRibs.push(box(fU, uStair, vStair + 0.45, y, 8.2, 0.34, 4.8));
    stairRibs.push(box(fU, uStair, vStair + 0.5, H - 3.2, 8.8, 0.85, 5.6)); // cantilevered stairwell slab cap
    mergePutLmk(matUntarTrav, stairRibs, fid);

    /* ICONIC SMOOTH DIAGONALLY-SLOPED RISING WHITE TRAVERTINE SAIL BLADES (True ExtrudeGeometry diagonal blades, ZERO sawtooth stairs! 1:1 03_untar_utama.jpg!) */
    /* North-West Sail Fin (facing S. Parman: vertical base + smooth razor-sharp triangular crest rising +10.6m at NW corner!) */
    LMK.put(matUntarTrav, box(fU, -uW * 0.5 + 1.4, -vD * 0.5 + 6.4, 7.4, 3.0, H - 6.8, 12.0), fid);
    {
      const shW = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(12.0, 0), new THREE.Vector2(0, 10.6)]);
      const gW = new THREE.ExtrudeGeometry(shW, { depth: 3.0, bevelEnabled: false });
      gW.translate(-6.0, 0, -1.5);
      gW.rotateY(fU.ry + Math.PI * 0.5);
      const [sxW, szW] = fU.P(-uW * 0.5 + 1.4, -vD * 0.5 + 6.4);
      gW.translate(sxW, H + 0.55, szW);
      LMK.put(matUntarTrav, gW, fid);
    }
    /* South-East Sail Fin (facing Taman S. Parman: vertical white travertine panel + smooth rising diagonal crest!) */
    LMK.put(matUntarTrav, box(fU, 22.8, vD * 0.5 - 2.6, 7.4, 11.8, H - 6.8, 8.6), fid);
    {
      const shS = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(11.8, 0), new THREE.Vector2(11.8, 9.8)]);
      const gS = new THREE.ExtrudeGeometry(shS, { depth: 8.6, bevelEnabled: false });
      gS.translate(-5.9, 0, -4.3);
      gS.rotateY(fU.ry);
      const [sxS, szS] = fU.P(22.8, vD * 0.5 - 2.6);
      gS.translate(sxS, H + 0.55, szS);
      LMK.put(matUntarTrav, gS, fid);
    }

    /* Official UNTAR Pentagon Emblem (authentic crimson-on-white emblem, ZERO solid black silhouette!) mounted flush on BOTH travertine sail fins */
    mountLogoOnFrame(ctx, fU, -uW * 0.5 - 0.16, -vD * 0.5 + 6.4, H - 1.2, 7.4, 7.2, -Math.PI * 0.5, logoUntarRed, { fid, label: 'UNTAR_Utama_Crest_W' });
    mountLogoOnFrame(ctx, fU, 22.8, vD * 0.5 + 1.82, H - 1.2, 7.4, 7.2, 0, logoUntarRed, { fid, label: 'UNTAR_Utama_Crest_S' });

    /* TRUE 3D EXTRUDED BRUSHED-SILVER CHANNEL LETTERS `U N T A R` across upper cobalt glass (NO box sticker, NO overlap!) */
    const [uwX, uwZ] = fU.P(-uW * 0.5 + 1.0, 5.5);
    put3DText(LMK, mat3DWhite, 'UNTAR', uwX, H - 6.6, uwZ, -fU.u[0], -fU.u[1], 4.2, 0.45, fid, 0.36, 0.14);
    const [usX, usZ] = fU.P(-7.5, vD * 0.5 - 1.0);
    put3DText(LMK, mat3DWhite, 'UNTAR', usX, H - 6.6, usZ, fU.v[0], fU.v[1], 4.2, 0.45, fid, 0.36, 0.14);

    /* Clean roof parapet, landscaped green sky terrace (visible on satellite!) & mechanical core */
    LMK.put(matUntarTrav, box(fU, -3.5, 1.5, H - 0.6, uW - 8.2, 1.2, vD - 4.2), fid);
    LMK.put(matRoofDeck,  box(fU, -3.5, 1.5, H + 0.10, uW - 10.0, 0.35, vD - 6.0), fid);
    LMK.put(w1Green,      box(fU, -11.0, 2.0, H + 0.45, 22.0, 0.38, 22.0), fid);
    LMK.put(matAndesite,  box(fU, 6.0, -3.0, H + 0.45, 16.0, 3.6, 14.0), fid);

    /* Grounded S. Parman VIP Drop-off Canopy */
    LMK.put(matUntarTrav, box(fU, -uW * 0.5 - 3.6, 4.0, 5.4, 7.2, 0.62, 18.0), fid);
    LMK.put(lbGlow,       box(fU, -uW * 0.5 - 3.6, 4.0, 5.26, 5.8, 0.10, 16.2), fid);
    for (const dv of [-3.5, 11.5]) {
      const [px, pz] = fU.P(-uW * 0.5 - 6.2, dv);
      LMK.put(matAndesite, cyl(px, pz, -0.15, 5.6, 0.36, 0.40, 10), fid);
    }
  });

  /* 2B) GEDUNG M & GRAHA SWARA AUDITORIUM (w518483241, 36m — 8-story Rectorate + Concert Hall, VERIFIED!) */
  addDet('w518483241', ({ r, fid, ring, cx, cz }) => {
    const H = 36.0;
    LMK.put(matAndesite,   ext([safeInset(ring, 0.08)], -0.15, 4.4), fid);
    LMK.put(matUntarBlueG, ext([safeInset(ring, 1.05)], 4.4, H - 1.2), fid);

    const frameP = [], accP = [];
    for (let y = 4.4; y < H - 8.0; y += 3.65) frameP.push(ext([safeInset(ring, 0.25)], y, y + 0.92));
    /* Top double-height Graha Swara Acoustic Hall crown (y = 27.5..36.0 m) */
    frameP.push(ext([safeInset(ring, 0.08)], H - 8.5, H - 7.1));
    for (const e of edges(ring, 12)) {
      const { vOut } = outInfo(e, cx, cz);
      const nP = Math.max(5, Math.round(e.l / 5.2));
      const step = (e.l - 1.6) / nP;
      for (let i = 0; i <= nP; i++) frameP.push(box(e.fr, 0.8 + i * step, -0.26 * vOut, 4.4, 0.62, H - 4.6, 0.96));
      /* Acoustic vertical fins along Graha Swara top tier */
      for (let s = 2.0; s < e.l - 1.5; s += 2.2) accP.push(box(e.fr, s, -0.22 * vOut, H - 7.1, 0.28, 6.8, 0.72));
    }
    mergePutLmk(matUntarTrav, frameP, fid);
    mergePutLmk(matUntarAlu,  accP, fid);
    LMK.put(matRoofDeck,  ext([safeInset(ring, 0.85)], H - 0.5, H + 0.15), fid);
    LMK.put(matUntarTrav, hollowParapet(safeInset(ring, 0.04), H - 0.5, H + 1.45, 0.04, 0.95), fid);
    putSafeRoofCore(ring, cx, cz, H + 0.15, 22.0, 2.8, 11.0, matUntarTrav, matUntarRoofB, fid);

    /* Grounded north drop-off porte-cochere facing Trisakti-UNTAR boundary + 3D `GRAHA SWARA UNTAR` */
    const eN = pickFacingEdge(ring, cx, cz, 0, -1, 20);
    if (eN) {
      const fPor = frame(eN.mx + eN.ox * 2.8, eN.mz + eN.oz * 2.8, Math.atan2(-eN.ox, eN.oz));
      LMK.put(matUntarTrav, box(fPor, 0, 0, 4.8, 18.0, 0.62, 6.0), fid);
      LMK.put(lbGlow,       box(fPor, 0, 0, 4.66, 16.0, 0.10, 4.8), fid);
      for (const du of [-7.6, 7.6]) {
        const [px, pz] = fPor.P(du, 2.2);
        LMK.put(matAndesite, cyl(px, pz, -0.15, 4.98, 0.34, 0.38, 8), fid);
      }
      put3DText(LMK, mat3DWhite, 'GRAHA SWARA UNTAR', eN.mx + eN.ox * 0.20, H - 0.25, eN.mz + eN.oz * 0.20, eN.ox, eN.oz, 1.35, 0.26, fid, 0.14, 0.10);
    }
  });

  /* 2C) GEDUNG P UNTAR — HALL & PARKING (w518483240, 26m — 1:1 03_untar_utama.jpg bottom-right & Satellite: Dense Concrete Vertical Fins + ICONIC BLUE STANDING-SEAM ARCHED ROOF!) */
  addDet('w518483240', ({ r, fid, ring, cx, cz }) => {
    const wallH = 20.4, archRise = 6.4;
    LMK.put(matAndesite,   ext([safeInset(ring, 0.08)], -0.15, 3.2), fid);
    LMK.put(matUntarBlueG, ext([safeInset(ring, 1.02)], 3.2, wallH), fid);

    const finP = [], blueAccP = [];
    for (let y = 3.2; y < wallH - 0.5; y += 3.4) blueAccP.push(ext([safeInset(ring, 0.42)], y, y + 0.92));
    for (const e of edges(ring, 10)) {
      const { vOut } = outInfo(e, cx, cz);
      const nF = Math.max(6, Math.round(e.l / 2.25));
      const step = (e.l - 1.2) / nF;
      for (let i = 0; i <= nF; i++) {
        finP.push(box(e.fr, 0.6 + i * step, -0.24 * vOut, 3.2, 0.38, wallH - 2.6, 0.94));
      }
    }
    mergePutLmk(matUntarTrav,  finP, fid);
    mergePutLmk(matUntarRoofB, blueAccP, fid);

    /* ICONIC LARGE BLUE-SLATE ARCHED / BARREL-VAULT METAL ROOF aligned strictly EAST-WEST along w518483240 (-0.036 rad, ZERO 90-deg overhang!) */
    const fP = frame(cx, cz, -0.036);
    const lenU = 81.5, widV = 25.0;
    LMK.put(matUntarTrav, box(fP, 0, 0, wallH - 0.2, lenU + 1.0, 0.85, widV + 1.0), fid);
    const vaultParts = [], ribParts = [];
    const nArc = 9;
    for (let i = 0; i < nArc; i++) {
      const a0 = -Math.PI * 0.44 + (i / nArc) * (Math.PI * 0.88);
      const a1 = -Math.PI * 0.44 + ((i + 1) / nArc) * (Math.PI * 0.88);
      const am = (a0 + a1) * 0.5;
      const vPos = Math.sin(am) * (widV * 0.48);
      const yPos = wallH + 0.55 + Math.cos(am) * archRise;
      const segW = Math.hypot(
        (Math.sin(a1) - Math.sin(a0)) * (widV * 0.48),
        (Math.cos(a1) - Math.cos(a0)) * archRise
      ) + 0.25;
      const tilt = Math.atan2(
        (Math.cos(a1) - Math.cos(a0)) * archRise,
        (Math.sin(a1) - Math.sin(a0)) * (widV * 0.48)
      );
      const gV = new THREE.BoxGeometry(lenU - 1.2, 0.48, segW);
      gV.rotateX(-tilt);
      gV.rotateY(fP.ry);
      const [vx, vz] = fP.P(0, vPos);
      gV.translate(vx, yPos, vz);
      vaultParts.push(gV);
    }
    /* Crisp extruded curved gable end walls closing East & West ends of the blue barrel vault */
    for (const uEnd of [-lenU * 0.485, lenU * 0.485]) {
      const shArch = new THREE.Shape();
      shArch.moveTo(-widV * 0.48, 0);
      for (let k = 0; k <= 10; k++) {
        const a = -Math.PI * 0.45 + (k / 10) * (Math.PI * 0.90);
        shArch.lineTo(Math.sin(a) * widV * 0.48, Math.cos(a) * archRise);
      }
      shArch.lineTo(widV * 0.48, 0);
      shArch.closePath();
      const gEnd = new THREE.ExtrudeGeometry(shArch, { depth: 0.9, bevelEnabled: false });
      gEnd.translate(0, 0, -0.45);
      gEnd.rotateY(fP.ry + Math.PI * 0.5);
      const [ex, ez] = fP.P(uEnd, 0);
      gEnd.translate(ex, wallH + 0.50, ez);
      ribParts.push(gEnd);
    }
    mergePutLmk(matUntarRoofB, vaultParts, fid);
    mergePutLmk(matUntarTrav,  ribParts, fid);
  });

  /* 2D) GEDUNG J & L — FK UNTAR & TEKNIK (w518483239, 34m, U-courtyard + True Triangular Classical Pediment & Official UNTAR Emblem!) */
  addDet('w518483239', ({ r, fid, ring, cx, cz }) => {
    const H = 34.0;
    LMK.put(matAndesite,   ext([safeInset(ring, 0.08)], -0.15, 4.2), fid);
    LMK.put(matUntarBlueG, ext([safeInset(ring, 1.00)], 4.2, H - 1.0), fid);

    const colP = [];
    for (let y = 4.2; y < H - 1.0; y += 3.6) colP.push(ext([safeInset(ring, 0.22)], y, y + 0.92));
    for (const e of edges(ring, 10)) {
      const { vOut } = outInfo(e, cx, cz);
      const nP = Math.max(3, Math.round(e.l / 5.4));
      const step = (e.l - 1.4) / nP;
      for (let i = 0; i <= nP; i++) colP.push(box(e.fr, 0.7 + i * step, -0.26 * vOut, 4.2, 0.68, H - 4.4, 0.96));
    }
    mergePutLmk(matUntarTrav, colP, fid);
    LMK.put(matRoofDeck,  ext([safeInset(ring, 0.85)], H - 0.5, H + 0.15), fid);
    LMK.put(matUntarTrav, hollowParapet(safeInset(ring, 0.04), H - 0.5, H + 1.45, 0.04, 0.95), fid);
    putSafeRoofCore(ring, cx, cz, H + 0.15, 12.0, 2.8, 9.0, matUntarTrav, matUntarRoofB, fid);

    /* True Extruded Classical Triangular Pediment facing Jl. Taman S. Parman (replaces old ziggurat stacks!) */
    const eS = pickFacingEdge(ring, cx, cz, 0, 1, 24);
    if (eS) {
      const pedW = Math.min(34.0, eS.l * 0.56), pedH = 6.8;
      const pedSh = new THREE.Shape([
        new THREE.Vector2(-pedW * 0.5, 0),
        new THREE.Vector2( pedW * 0.5, 0),
        new THREE.Vector2(0, pedH),
      ]);
      const gPed = new THREE.ExtrudeGeometry(pedSh, { depth: 3.2, bevelEnabled: false });
      gPed.translate(0, 0, -1.6);
      const yawP = Math.atan2(eS.ox, eS.oz);
      gPed.rotateY(yawP);
      gPed.translate(eS.mx - eS.ox * 1.4, H + 1.35, eS.mz - eS.oz * 1.4);
      LMK.put(matUntarTrav, gPed, fid);
      const fPed = frame(eS.mx + eS.ox * 0.25, eS.mz + eS.oz * 0.25, Math.atan2(-eS.ox, eS.oz));
      mountLogoOnFrame(ctx, fPed, 0, 0.18, H + 3.85, 4.4, 4.2, 0, logoUntarRed, { fid, label: 'UNTAR_JL_Pediment' });
    }
  });

  /* 2E) GEDUNG K (w518483236, 32m — Previously Missing!) & GEDUNG R (w518483234, 38m Curved East Wing!) */
  for (const [id, H, pitch] of [['w518483236', 32.0, 4.2], ['w518483234', 38.0, 3.2]]) {
    addDet(id, ({ r, fid, ring, cx, cz }) => {
      LMK.put(matAndesite,   ext([safeInset(ring, 0.08)], -0.15, 4.0), fid);
      LMK.put(matUntarBlueG, ext([safeInset(ring, 0.98)], 4.0, H - 0.8), fid);
      const parts = [];
      for (let y = 4.0; y < H - 0.8; y += 3.6) parts.push(ext([safeInset(ring, 0.22)], y, y + 0.82));
      for (const e of edges(ring, 6)) {
        const { vOut } = outInfo(e, cx, cz);
        const nP = Math.max(2, Math.round(e.l / pitch));
        const step = (e.l - 0.8) / nP;
        for (let i = 0; i <= nP; i++) parts.push(box(e.fr, 0.4 + i * step, -0.24 * vOut, 4.0, 0.48, H - 4.2, 0.86));
      }
      mergePutLmk(matUntarTrav, parts, fid);
      LMK.put(matRoofDeck,  ext([safeInset(ring, 0.80)], H - 0.5, H + 0.15), fid);
      LMK.put(matUntarTrav, hollowParapet(safeInset(ring, 0.04), H - 0.5, H + 1.35, 0.04, 0.86), fid);
      putSafeRoofCore(ring, cx, cz, H + 0.15, 12.0, 2.8, 10.0, matUntarTrav, matUntarRoofB, fid);
    });
  }

  /* 2F) 5 ANCHORED UNTAR SKYBRIDGES + S. PARMAN & TAMAN S. PARMAN GATES */
  {
    const uFid = BID.get('w518483242') ?? -1;
    putAnchoredSkybridge([-4228.5, -1580.0], [-4219.0, -1580.0], 12.6, 4.4, 3.6, matUntarTrav, matUntarBlueG, matUntarAlu, uFid); // Utama <-> P
    putAnchoredSkybridge([-4178.0, -1611.5], [-4178.0, -1592.5], 11.4, 4.6, 3.6, matUntarTrav, matUntarBlueG, matUntarAlu, uFid); // M <-> P Lower
    putAnchoredSkybridge([-4178.0, -1611.5], [-4178.0, -1592.5], 18.8, 4.6, 3.6, matUntarTrav, matUntarBlueG, matUntarAlu, uFid); // M <-> P Upper
    putAnchoredSkybridge([-4130.5, -1624.0], [-4108.0, -1624.0], 14.5, 4.4, 3.6, matUntarTrav, matUntarBlueG, matUntarAlu, uFid); // M <-> J&L
    putAnchoredSkybridge([-4029.5, -1632.0], [-4018.0, -1632.0], 14.5, 4.2, 3.5, matUntarTrav, matUntarBlueG, matUntarAlu, uFid); // J&L <-> K
    putAnchoredSkybridge([-3966.5, -1636.0], [-3957.5, -1636.0], 14.5, 4.2, 3.5, matUntarTrav, matUntarBlueG, matUntarAlu, uFid); // K <-> R

    /* UNTAR Main Entrance Gate on Jl. Letjen S. Parman (-4295, -1618) */
    const fUGateW = frame(-4303.5, -1591.0, Math.PI * 0.5);
    LMK.put(matAndesite,  box(fUGateW, -8.5, 0, -0.15, 2.2, 5.2, 2.4), -1);
    LMK.put(matAndesite,  box(fUGateW,  8.5, 0, -0.15, 2.2, 5.2, 2.4), -1);
    LMK.put(matUntarTrav, box(fUGateW, 0, 0, 5.0, 19.6, 2.2, 3.0), -1);
    LMK.put(matUntarRoofB, box(fUGateW, 0, 0, 7.2, 20.0, 0.45, 3.2), -1);
    LMK.put(matUntarBlueG, box(fUGateW, 0, 0, 0.05, 2.4, 3.0, 2.2), -1);
    const [ugx, ugz] = fUGateW.P(-1.0, 1.54);
    put3DText(LMK, mat3DNavy, 'UNIVERSITAS TARUMANAGARA', ugx, 5.75, ugz, fUGateW.v[0], fUGateW.v[1], 0.72, 0.16, -1, 0.10, 0.06);
    mountLogoOnFrame(ctx, fUGateW, 7.8, 1.56, 6.1, 1.9, 1.8, 0, logoUntarRed, { fid: -1, label: 'UNTAR_GateW' });

    /* UNTAR South Gate on Jl. Taman S. Parman (-4122, -1561) */
    const fUGateS = frame(-4112.5, -1561.5, -0.025);
    LMK.put(matAndesite,  box(fUGateS, -7.2, 0, -0.15, 1.8, 4.6, 2.0), -1);
    LMK.put(matAndesite,  box(fUGateS,  7.2, 0, -0.15, 1.8, 4.6, 2.0), -1);
    LMK.put(matUntarTrav, box(fUGateS, 0, 0, 4.4, 16.4, 1.85, 2.6), -1);
    LMK.put(matUntarRoofB, box(fUGateS, 0, 0, 6.25, 16.8, 0.38, 2.8), -1);
    const [usgx, usgz] = fUGateS.P(0, 1.34);
    put3DText(LMK, mat3DNavy, 'UNTAR KAMPUS 1', usgx, 4.95, usgz, fUGateS.v[0], fUGateS.v[1], 0.78, 0.18, -1, 0.12, 0.06);
  }

  /* ============================================================================
     SUBZONE 3: ASTON KARTIKA GROGOL HOTEL & CONFERENCE CENTER / KARTIKA TOWERS
     (w156926457, 82m + Synthesized 3-Story Curved Idachi Fitness & Pool Podium!)
     1:1 PHOTO-VERIFIED: 07_aston_kartika.jpg, 08_aston_kartika2.jpg, 09_kartika_towers.jpg
     ============================================================================ */
  addDet('w156926457', ({ r, fid, ring, cx, cz }) => {
    const H = 82.0, podH = 12.2;
    const fAst = frame(cx, cz, -0.062); // -v faces North to Jl. Kyai Tapa, +v faces South into Podium
    const twU = 48.0, twV = 18.8;

    /* 1) 25-STORY HOTEL TOWER: Rounded-Shoulder Charcoal-Taupe Portal Frame + Deep Blue Curtain Wall + Vertical Zigzag White Mullion Ribs! */
    LMK.put(matAstGlass, box(fAst, 0, 0, podH, twU - 3.6, H - podH - 3.6, twV - 2.0), fid);

    /* Rounded-shoulder outer charcoal portal piers (West & East sides + arched crown header!) */
    const frameP = [], zigzagP = [], ledP = [];
    for (const sd of [-1, 1]) {
      frameP.push(box(fAst, sd * (twU * 0.5 - 1.1), 0, podH, 2.6, H - podH - 3.2, twV + 0.6));
      /* Smooth 3-tier rounded shoulder transition into the arched crown cap (07_aston_kartika.jpg!) */
      frameP.push(box(fAst, sd * (twU * 0.5 - 1.6), 0, H - 3.2, 2.2, 1.4, twV + 0.5));
      frameP.push(box(fAst, sd * (twU * 0.5 - 2.4), 0, H - 1.8, 2.2, 1.3, twV + 0.4));
    }
    /* Crown arch header + recessed Asoka Rooftop sky-dining loggia underneath (y = H - 6.8 .. H - 3.2) */
    frameP.push(box(fAst, 0, 0, H - 0.8, twU - 4.4, 2.4, twV + 0.4));
    frameP.push(box(fAst, 0, 0, H - 7.0, twU - 3.0, 0.9, twV + 0.2));
    for (let y = podH + 3.2; y < H - 7.0; y += 3.25) {
      frameP.push(box(fAst, 0, 0, y, twU - 3.2, 0.34, twV - 1.4));
    }
    /* Signature vertical zigzagging white geometric facade ribs + warm dusk LED tracers on North & South faces (07_aston_kartika.jpg!) */
    for (const sd of [-1, 1]) {
      const vFace = sd * (twV * 0.5 - 0.55);
      for (let i = 0; i < 11; i++) {
        const uBase = -twU * 0.40 + (i / 10) * (twU * 0.80);
        for (let seg = 0; seg < 6; seg++) {
          const y0 = podH + 1.0 + seg * 10.2;
          const shift = ((seg + i) % 2 === 0 ? 0.55 : -0.55);
          zigzagP.push(box(fAst, uBase + shift, vFace, y0, 0.28, 9.6, 0.52));
          if (seg < 5) zigzagP.push(box(fAst, uBase, vFace, y0 + 9.6, 1.35, 0.28, 0.52));
        }
        if (i % 2 === 1) ledP.push(box(fAst, uBase, vFace + sd * 0.28, podH + 4.0, 0.14, H - podH - 12.0, 0.14));
      }
      /* Warm glowing Asoka Rooftop soffit lighting right beneath the arched crown */
      ledP.push(box(fAst, 0, sd * (twV * 0.5 - 1.4), H - 1.1, twU - 9.0, 0.18, 0.45));
    }
    mergePutLmk(matAstCharc,   frameP, fid);
    mergePutLmk(matWhiteClean, zigzagP, fid);
    mergePutLmk(lbGlow,        ledP, fid);

    LMK.put(matRoofDeck, box(fAst, 0, 0, H + 1.2, twU - 8.0, 0.45, twV - 3.2), fid);
    LMK.put(matAstTaupe, box(fAst, 0, 0, H + 1.65, 16.0, 2.8, 9.5), fid);

    /* SINGLE CLEAN ILLUMINATED 3D `ASTON KARTIKA` CROWN LETTERING on North (Kyai Tapa) & South Faces (ZERO double-logo overlap!) */
    const [anX, anZ] = fAst.P(0, -twV * 0.5 - 0.22);
    put3DText(LMK, mat3DWhite, 'ASTON KARTIKA', anX, H - 0.35, anZ, -fAst.v[0], -fAst.v[1], 1.75, 0.32, fid, 0.18, 0.12);
    const [asX, asZ] = fAst.P(0,  twV * 0.5 + 0.22);
    put3DText(LMK, mat3DWhite, 'ASTON KARTIKA', asX, H - 0.35, asZ,  fAst.v[0],  fAst.v[1], 1.75, 0.32, fid, 0.18, 0.12);

    /* 2) SYNTHESIZED 3-STORY CURVED CONFERENCE, GRAND BALLROOM & IDACHI FITNESS PODIUM (z = -1826..-1746 — replaces bare grey wasteland!) */
    const fPod = frame(cx - 1.5, cz + 32.0, -0.062); // centered cleanly south of hotel tower (52 x 74 m integrated podium footprint!)
    /* Level 1 (0..5.6m): Grounded stone base + full-height lobby glazing + sweeping curved porte-cochere on wood & tilted steel columns (07_aston_kartika.jpg!) */
    LMK.put(matAndesite, box(fPod, 0, 0, -0.15, 51.0, 0.85, 74.0), fid);
    LMK.put(matAstLobG,  box(fPod, 0, 2.0, 0.70, 48.0, 5.0, 68.0), fid);
    LMK.put(matAstTaupe, box(fPod, 0, 0, 5.50, 52.4, 0.92, 75.6), fid);

    /* Sweeping curved cantilevered drop-off porte-cochere facing North-West (Jl. Kyai Tapa entrance, 07_aston_kartika.jpg!) */
    const canP = [], colWoodP = [], strutP = [];
    for (let i = 0; i < 7; i++) {
      const t = (i / 6) - 0.5;
      const du = t * 34.0;
      const dv = -39.5 - Math.cos(t * 2.5) * 4.2;
      canP.push(box(fPod, du, dv, 5.45, 5.8, 0.72, 9.2));
      if (i % 2 === 1) {
        /* Warm wood-clad monumental rectangular lobby columns (seated with 0.10m structural embed into 0.48m lobby sidewalk!) */
        colWoodP.push(box(fPod, du, dv + 2.6, 0.38, 1.35, 5.12, 1.35));
      }
      /* Slender angled architectural V-struts supporting outer porte-cochere lip (07_aston_kartika.jpg!) */
      const gSt = new THREE.CylinderGeometry(0.11, 0.13, 5.9, 7);
      gSt.rotateZ((i % 2 === 0 ? 0.14 : -0.14));
      gSt.rotateY(fPod.ry);
      const [sx, sz] = fPod.P(du, dv - 2.6);
      gSt.translate(sx, 2.75, sz);
      strutP.push(gSt);
    }
    mergePutLmk(matAstTaupe,  canP, fid);
    mergePutLmk(matAstWood,   colWoodP, fid);
    mergePutLmk(matUntarAlu,  strutP, fid);
    LMK.put(lbGlow, box(fPod, 0, -40.8, 5.34, 30.0, 0.10, 4.6), fid);

    /* Curved White Ribbed Steel-and-Glass Parking Ramp Canopy on East Flank (07_aston_kartika.jpg left!) */
    const fRamp = frame(cx + 26.8, cz - 4.0, -0.062);
    const rampP = [];
    for (let k = 0; k < 6; k++) {
      const yR = 4.2 - k * 0.22;
      rampP.push(box(fRamp, 0, -10.0 + k * 4.2, yR, 7.6, 0.24, 4.4));
      rampP.push(box(fRamp, -3.6, -10.0 + k * 4.2, -0.10, 0.22, yR + 0.15, 0.22));
      rampP.push(box(fRamp,  3.6, -10.0 + k * 4.2, -0.10, 0.22, yR + 0.15, 0.22));
    }
    mergePutLmk(matWhiteClean, rampP, fid);

    /* Level 2 (5.6..11.8m): Full-Height Glazed Idachi Fitness & Grand Ballroom Gallery wrapped in Curved Silver-Charcoal Cornices */
    LMK.put(matAstLobG,   box(fPod, 0, 2.0, 6.2, 48.6, 5.4, 68.8), fid);
    LMK.put(matAstCharc,  box(fPod, 0, 0, 11.4, 52.8, 1.15, 75.8), fid);
    LMK.put(matWhiteClean, box(fPod, 0, -37.9, 11.7, 50.0, 0.28, 0.35), fid);

    /* Level 3 Rooftop Terrace (y = 12.2m — 1:1 08_aston_kartika2.jpg: Dark Slate Deck + Resort Pool + Curved Silver Pergola + White Seating Walls + Lush Green Garden!) */
    LMK.put(matAstSlate,  box(fPod, 0, 6.0, 12.15, 49.0, 0.35, 58.0), fid);
    /* Resort outdoor swimming pool (w1Pool) + coping + silver-trimmed poolside pergola canopy */
    LMK.put(matWhiteClean, box(fPod, -11.0, 10.0, 12.35, 14.5, 0.34, 22.0), fid);
    LMK.put(w1Pool,        box(fPod, -11.0, 10.0, 12.56, 12.4, 0.20, 19.6), fid);
    LMK.put(matUntarAlu,   box(fPod, -18.5, 10.0, 15.6, 4.6, 0.32, 18.0), fid);
    for (const dv of [2.5, 10.0, 17.5]) {
      const [px, pz] = fPod.P(-18.5, dv);
      LMK.put(matUntarAlu, cyl(px, pz, 12.35, 3.25, 0.14, 0.16, 8), fid);
    }
    /* Lush Green Landscaped Rooftop Garden split by Travertine Promenade + Poolside Lounge Decks & Curved White Seating Parapets! */
    LMK.put(w1Green,       box(fPod, 11.5,  3.5, 12.42, 20.5, 0.42, 16.5), fid);
    LMK.put(w1Green,       box(fPod, 11.5, 23.0, 12.42, 20.5, 0.42, 15.0), fid);
    LMK.put(matPedGranite, box(fPod, 11.5, 13.5, 12.45, 22.0, 0.36, 3.6), fid);
    for (const dvL of [2.5, 7.5, 12.5, 17.5]) {
      LMK.put(matAstWood,    box(fPod, -2.0, dvL, 12.48, 2.2, 0.32, 0.95), fid);
      LMK.put(matWhiteClean, box(fPod, -2.0, dvL, 12.80, 1.9, 0.12, 0.80), fid);
    }
    LMK.put(matWhiteClean, box(fPod, 0, 34.0, 12.42, 46.0, 0.95, 0.72), fid);
    LMK.put(matWhiteClean, box(fPod, 23.5, 8.0, 12.42, 0.72, 0.95, 52.0), fid);
    LMK.put(matWhiteClean, box(fPod, -23.5, 8.0, 12.42, 0.72, 0.95, 52.0), fid);
    /* Subtle 3D `IDACHI FITNESS` signage on East/South podium glass fascia */
    const [idx, idz] = fPod.P(26.48, 12.0);
    put3DText(LMK, mat3DWhite, 'IDACHI FITNESS', idx, 11.65, idz, fPod.u[0], fPod.u[1], 0.72, 0.16, fid, 0.12, 0.08);

    /* 3) STREET-LEVEL ENTRY MONOLITH ON JL. KYAI TAPA: 3D Gold `KARTIKA TOWERS` Wall + Twin Blue/Silver `ASTON` Pylons (07_aston_kartika.jpg foreground!)
          Seated cleanly with 0.10m structural embed into the 0.44m Monolith Terrace (ZERO deep solid overlap!) */
    const fEnt = frame(cx - 2.0, cz - 23.5, -0.062);
    LMK.put(matAndesite, box(fEnt, 6.0, 0, 0.34, 18.5, 1.76, 2.8), -1);
    LMK.put(w1Green,     box(fEnt, 6.0, 0.2, 2.10, 17.5, 0.42, 2.2), -1);
    const [ktX, ktZ] = fEnt.P(6.0, -1.44);
    put3DText(LMK, mat3DGold, 'KARTIKA TOWERS', ktX, 0.65, ktZ, -fEnt.v[0], -fEnt.v[1], 0.98, 0.22, -1, 0.12, 0.08);
    /* Twin sculptural vertical royal-blue & brushed-silver entrance pylons */
    LMK.put(matUntarRoofB, box(fEnt, -6.5, -1.2, 0.34, 1.55, 5.71, 0.72), -1);
    LMK.put(matUntarAlu,   box(fEnt, -8.4, -0.5, 0.34, 1.45, 4.91, 0.68), -1);
    mountLogoOnFrame(ctx, fEnt, -6.5, -1.60, 4.9, 1.45, 0.62, Math.PI, logoAstonPylon, { fid: -1, label: 'Aston_Pylon_N' });
  });

  /* 3B) MASJID AL-MU'MINN (w162934216, 11m — Tanjung Gedong East Transition!) */
  addDet('w162934216', ({ r, fid, ring, cx, cz }) => {
    const wallH = 6.6;
    LMK.put(matAndesite, ext([safeInset(ring, 0.04)], -0.15, 0.75), fid);
    LMK.put(matUsaCream, ext([safeInset(ring, 0.18)], 0.75, wallH), fid);
    LMK.put(matUsaDarkG, ext([safeInset(ring, 0.12)], 1.6, 4.4), fid);
    LMK.put(matUsaWhite, hollowParapet(safeInset(ring, 0.02), wallH - 0.3, wallH + 0.95, 0.04, 0.65), fid);
    LMK.put(matDomeEm,   new THREE.SphereGeometry(4.4, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56).translate(cx, wallH + 0.65, cz), fid);
    LMK.put(goldM,       cyl(cx, cz, wallH + 5.0, 1.5, 0.05, 0.12, 6), fid);
    LMK.put(matUsaCream, cyl(cx - 6.2, cz - 5.2, -0.15, 12.2, 0.75, 0.85, 10), fid);
    LMK.put(matDomeEm,   new THREE.SphereGeometry(0.88, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55).translate(cx - 6.2, 12.05, cz - 5.2), fid);
  });

  /* ============================================================================
     SUBZONE 4: UNIFIED INTERCONNECTED GROUND GRAMMAR, BOULEVARDS, STREETSCAPE & BOTANY
     (Replaces fragmented flat green boxes & grey voids across the entire superblock!)
     ============================================================================ */
  {
    if (!window.__EXTRA_SHRUBS) window.__EXTRA_SHRUBS = [];
    ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
    ctx.CUSTOM_STERILE_RECTS = ctx.CUSTOM_STERILE_RECTS || [];
    /* Protect custom plazas, basketball court, Aston podium, front arrival garden, and internal campus driveways from random prop scatter */
    ctx.CUSTOM_STERILE_RECTS.push(
      [-4308, -3966, -1842, -1642], // Trisakti Kampus A plazas, basketball court, driveways & boundary boulevard
      [-4298, -3920, -1642, -1556], // UNTAR Kampus 1 plazas, skybridge courts & drop-off bays
      [-3962, -3872, -1865, -1726], // Aston Kartika / Kartika Towers front arrival garden, monolith, drop-off court, podium & parking bay P
    );
    const waSeats = WORLD_ANCHORS ? WORLD_ANCHORS.seats : null;

    /* 1) TRISAKTI NORTH ARRIVAL PROMENADE ALONG JL. KYAI TAPA (-4271..-3969, z=-1838..-1822 — cleanly clear of Aston Kartika west exit!) */
    const fKtProm = frame(-4120.0, -1830.0, -0.068);
    LMK.put(matPedGranite, box(fKtProm, 0, 0, 0.04, 302.0, 0.12, 16.0), -1);
    gg.emitCurbAndDrains(fKtProm, -144.0, 144.0, -7.8, 0.09, {
      style: 'bw', cuts: [[-64.0, -40.0], [114.0, 140.0]], drainOut: -0.42, fid: -1,
    });
    for (const [uPl, lenPl] of [[-122, 18], [-92, 18], [-18, 22], [22, 22], [72, 22], [100, 12]]) {
      gg.emitFramedPlanter(fKtProm, uPl, -3.2, 0.15, lenPl, 2.4, { flowers: true, fid: -1 });
    }
    for (let u = -136; u <= 136; u += 18) {
      if (Math.abs(u + 52) < 14 || Math.abs(u - 127) < 15) continue;
      const [lx, lz] = fKtProm.P(u, -6.2);
      putLampPost(lx, lz, 0.14, 5.8, true);
      if (Math.abs(u) % 36 < 18) putCampusBench(fKtProm, u + 5.5, -4.6, 0.15, waSeats, -Math.PI * 0.5);
    }

    /* 2) TRISAKTI MONUMEN 12 MEI PLAZA, GEDUNG M ARRIVAL COURT & ROAD-ALIGNED CAMPUS PARKING COMPLEX
          Strict Zero-Z-Fight Elevation Ladder (100% road-free islands, ZERO overlapping/coplanar slabs!):
            base terrain 0.000 m < OSM campus service aisles 0.302 m < raised plazas / parking islands 0.340 m (embed -0.15 m)
            < painted white stall markings & zebra stripes 0.378 m < curbs / planters / wheel stops 0.44..0.52 m! */

    /* 2A) MONUMENT 12 MEI CEREMONIAL PLAZA (-4235.5, -1771.5, 27.0 x 26.0 m — roadClear=+1.99 m!) */
    const fMonPlz = frame(-4235.5, -1771.5, -0.04);
    LMK.put(matPedGranite, box(fMonPlz, 0, 0, -0.15, 27.0, 0.490, 26.0), -1); // Grounded pale granite plaza (top 0.340 m)
    /* Crisp perimeter granite border curbs (segmented cleanly around North, South, East & West pedestrian portals!) */
    for (const [cu, cv, cw, cd] of [
      [-8.5, -12.88, 9.8, 0.24], [ 8.5, -12.88, 9.8, 0.24],
      [-8.5,  12.88, 9.8, 0.24], [ 8.5,  12.88, 9.8, 0.24],
      [-13.38, -8.5, 0.24, 8.8], [-13.38,  8.5, 0.24, 8.8],
      [ 13.38, -8.5, 0.24, 8.8], [ 13.38,  8.5, 0.24, 8.8],
    ]) {
      LMK.put(matGraniteCurb, box(fMonPlz, cu, cv, 0.340, cw, 0.12, cd), -1);
    }
    /* Symmetrical framed ornamental planters, campus benches & warm plaza corner lamps */
    gg.emitFramedPlanter(fMonPlz, -9.2, -9.6, 0.34, 6.2, 2.4, { fill: 'lawn', flowers: true, fid: -1 });
    gg.emitFramedPlanter(fMonPlz,  9.2, -9.6, 0.34, 6.2, 2.4, { fill: 'lawn', flowers: true, fid: -1 });
    gg.emitFramedPlanter(fMonPlz, -9.2,  9.6, 0.34, 6.2, 2.4, { fill: 'lawn', flowers: true, fid: -1 });
    gg.emitFramedPlanter(fMonPlz,  9.2,  9.6, 0.34, 6.2, 2.4, { fill: 'lawn', flowers: true, fid: -1 });
    putCampusBench(fMonPlz, -9.6,  0.8, 0.34, waSeats, 0);
    putCampusBench(fMonPlz,  9.8,  0.8, 0.34, waSeats, Math.PI);
    putCampusBench(fMonPlz, -9.6, -4.2, 0.34, waSeats, 0);
    for (const [lu, lv] of [[-12.0, -11.6], [12.0, -11.6], [-12.0, 11.6], [12.0, 11.6]]) {
      putLampPost(...fMonPlz.P(lu, lv), 0.34, 5.4, false);
    }
    for (const [bu, bv] of [[-2.6, 12.6], [2.6, 12.6], [13.1, -2.6], [13.1, 2.6]]) {
      gg.emitBollard(...fMonPlz.P(bu, bv), 0.34, -1, false);
    }

    /* 2B) GEDUNG M NORTH ARRIVAL FORECOURT (-4236.5, -1730.8, 24.6 x 11.4 m — strictly clear of Gedung M steps & w593634209!) */
    const fGmFore = frame(-4236.5, -1730.8, -0.03);
    LMK.put(matPedGranite, box(fGmFore, 0, 0, -0.15, 24.6, 0.490, 11.4), -1); // Top 0.340 m
    gg.emitFramedPlanter(fGmFore, -8.6, -3.5, 0.34, 6.2, 2.2, { fill: 'lawn', flowers: true, fid: -1 });
    gg.emitFramedPlanter(fGmFore,  8.6, -3.5, 0.34, 6.2, 2.2, { fill: 'lawn', flowers: true, fid: -1 });
    for (const uBl of [-4.2, -2.1, 2.1, 4.2]) gg.emitBollard(...fGmFore.P(uBl, -5.2), 0.34, -1, false);
    putLampPost(...fGmFore.P(-11.2, -4.6), 0.34, 5.4, false);
    putLampPost(...fGmFore.P( 11.2, -4.6), 0.34, 5.4, false);
    /* Architectural Campus Wayfinding Totem beside Gedung M approach */
    LMK.put(matAndesite, box(fGmFore, -6.2, -0.6, 0.34, 1.35, 0.36, 0.54), -1);
    LMK.put(matUsaNavy,  box(fGmFore, -6.2, -0.6, 0.70, 1.15, 2.15, 0.28), -1, { keepMacro: true });
    LMK.put(matBrassPBR, box(fGmFore, -6.2, -0.6, 2.85, 1.22, 0.10, 0.34), -1, { keepMacro: true });

    /* 2C) CENTRAL REKTORAT / VIP PARKING BAY (between w593634208 & w593634209, -4234.5, -1746.5, 25.4 x 6.8 m — roadClear=+0.60 m!) */
    const emitTrisaktiCarIsland = (cx, cz, ang, W, D, doubleRow, seedIdx) => {
      const fP = frame(cx, cz, ang);
      const keep = { keepMacro: true };
      const yTop = 0.340;
      LMK.put(matPavingBlock, box(fP, 0, 0, -0.15, W, yTop + 0.15, D), -1);
      /* Raised granite endcap planter islands framing East & West ends of parking island */
      for (const sdU of [-1, 1]) {
        const uEnd = sdU * (W * 0.5 - 0.85);
        LMK.put(matGraniteCurb, box(fP, uEnd, 0, yTop, 1.55, 0.20, D - 0.30), -1);
        LMK.put(matSoilMulch,   box(fP, uEnd, 0, yTop + 0.20, 1.15, 0.06, D - 0.70), -1);
        const [sx, sz] = fP.P(uEnd, 0);
        window.__EXTRA_SHRUBS.push([sx, yTop + 0.26, sz, ang, 0.95, 0.68, Math.min(2.4, D * 0.35), 0.19, 0.52, 0.20, 'shrub']);
      }
      const lineParts = [], stopParts = [];
      const usableW = W - 3.6;
      const bayW = 2.75;
      const nBays = Math.max(4, Math.floor(usableW / bayW));
      const uStart = -((nBays - 1) * bayW) * 0.5;
      if (doubleRow) {
        /* Central raised concrete median divider + parking pole lamps */
        LMK.put(matGraniteCurb, box(fP, 0, 0, yTop, W - 3.2, 0.18, 0.58), -1);
        for (const uL of [-W * 0.26, W * 0.26]) {
          putLampPost(...fP.P(uL, 0), yTop + 0.14, 5.2, true);
        }
        for (const rowS of [-1, 1]) {
          const vCar = rowS * 2.62;
          const vStop = rowS * 0.92;
          for (let i = 0; i <= nBays; i++) {
            const uLine = uStart - bayW * 0.5 + i * bayW;
            lineParts.push(box(fP, uLine, vCar, yTop, 0.12, 0.036, 4.2));
          }
          for (let i = 0; i < nBays; i++) {
            const uBay = uStart + i * bayW;
            stopParts.push(box(fP, uBay, vStop, yTop, 1.75, 0.13, 0.20));
            const hVal = (i * 7 + seedIdx * 13 + (rowS > 0 ? 3 : 0)) % 11;
            if (hVal !== 2 && hVal !== 7 && hVal !== 10) {
              const kind = hVal % 4 === 0 ? 'suv' : (hVal % 3 === 0 ? 'mpv' : 'sedan');
              const carYaw = ang + (rowS > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
              putParkedCar(...fP.P(uBay, vCar), carYaw, matCarPal[(i + seedIdx + (rowS > 0 ? 2 : 0)) % matCarPal.length], yTop, kind);
            }
          }
        }
      } else {
        /* Single-row perpendicular parking island with back curb + wheel stops */
        LMK.put(matGraniteCurb, box(fP, 0, D * 0.5 - 0.18, yTop, W - 3.2, 0.16, 0.30), -1);
        putLampPost(...fP.P(0, D * 0.5 - 0.20), yTop + 0.12, 5.2, false);
        const vCar = D * 0.5 - 2.68;
        for (let i = 0; i <= nBays; i++) {
          const uLine = uStart - bayW * 0.5 + i * bayW;
          lineParts.push(box(fP, uLine, vCar, yTop, 0.12, 0.036, Math.min(4.4, D - 1.1)));
        }
        for (let i = 0; i < nBays; i++) {
          const uBay = uStart + i * bayW;
          stopParts.push(box(fP, uBay, D * 0.5 - 0.96, yTop, 1.75, 0.13, 0.20));
          const hVal = (i * 5 + seedIdx * 11) % 9;
          if (hVal !== 2 && hVal !== 6) {
            const kind = hVal % 4 === 0 ? 'suv' : (hVal % 3 === 0 ? 'mpv' : 'sedan');
            putParkedCar(...fP.P(uBay, vCar), ang + Math.PI * 0.5, matCarPal[(i + seedIdx) % matCarPal.length], yTop, kind);
          }
        }
      }
      mergePutLmk(matWhiteClean,  lineParts, -1, keep);
      mergePutLmk(matGraniteCurb, stopParts, -1);
    };
    emitTrisaktiCarIsland(-4234.5, -1746.5, 0.02, 25.4, 6.8, false, 1); // Central VIP / Rectorate parking facing Gedung M
    emitTrisaktiCarIsland(-4265.5, -1747.8, 0.09, 24.4, 6.0, false, 2); // West Parking Island 1 (between 208 & 209)
    emitTrisaktiCarIsland(-4270.0, -1734.5, 0.16, 24.0, 9.6, true,  3); // West Parking Island 2 (double-loaded, between 209 & 604)
    emitTrisaktiCarIsland(-4275.0, -1719.0, 0.20, 24.0, 9.8, true,  4); // West Parking Island 3 (double-loaded, between 604 & 206)
    emitTrisaktiCarIsland(-4280.5, -1703.8, 0.22, 23.4, 6.2, false, 5); // West Parking Island 4 (south bay near New Gate S. Parman)

    /* 2D) COVERED STUDENT MOTORCYCLE PARKING HUB (`Parkir Motor Mahasiswa`, -4260.0, -1765.0, 17.2 x 13.2 m — roadClear=+2.04 m!) */
    const fMotoHub = frame(-4260.0, -1765.0, 0.04);
    const motoKeep = { keepMacro: true };
    LMK.put(matPavingBlock, box(fMotoHub, 0, 0, -0.15, 17.2, 0.490, 13.2), -1); // Top 0.340 m
    /* Disjoint granite walkway connecting Motorcycle Hub directly east into Monument 12 Mei Plaza's open West portal (ZERO coplanar overlap!) */
    const fLinkWalk = frame(-4250.10, -1768.2, 0.0);
    LMK.put(matPedGranite, box(fLinkWalk, 0, 0, -0.15, 2.25, 0.490, 5.6), -1);
    /* Perimeter granite curbs around MotoHub */
    for (const [cu, cv, cw, cd] of [
      [0, -6.48, 17.2, 0.24], [0, 6.48, 17.2, 0.24], [-8.48, 0, 0.24, 12.8],
    ]) LMK.put(matGraniteCurb, box(fMotoHub, cu, cv, 0.340, cw, 0.14, cd), -1);
    /* 2 Parallel Steel-Truss Sloped Motorcycle Shelter Canopies + Ordered Multi-Color Scooters */
    const shPosts = [], shRoofs = [], shPurlins = [], shGlow = [], shLines = [];
    for (const vRow of [-3.3, 3.3]) {
      const shLen = 14.8, shDep = 3.8;
      /* Corrugated campus-green steel canopy roof + fascia + silver underside purlins */
      shRoofs.push(box(fMotoHub, 0, vRow, 2.76, shLen, 0.18, shDep));
      shPurlins.push(box(fMotoHub, 0, vRow, 2.66, shLen - 0.3, 0.10, shDep - 0.3));
      shGlow.push(box(fMotoHub, 0, vRow, 2.60, shLen - 1.6, 0.06, 0.22));
      /* Grounded structural steel columns + rafters */
      for (const uCol of [-6.8, -2.25, 2.25, 6.8]) {
        for (const dvC of [-1.45, 1.45]) {
          const [px, pz] = fMotoHub.P(uCol, vRow + dvC);
          shPosts.push(cyl(px, pz, -0.15, 2.85, 0.095, 0.085, 8));
        }
        shPosts.push(box(fMotoHub, uCol, vRow, 2.58, 0.12, 0.14, 3.05));
      }
      /* White painted motorcycle parking aisle borders */
      shLines.push(box(fMotoHub, 0, vRow - 1.55, 0.340, shLen - 0.6, 0.036, 0.12));
      shLines.push(box(fMotoHub, 0, vRow + 1.55, 0.340, shLen - 0.6, 0.036, 0.12));
      putMotoRow(fMotoHub, -6.2, 6.2, vRow, 0.340, 1.12, vRow < 0 ? 1 : -1);
    }
    mergePutLmk(matDarkCharc,  shPosts,   -1, motoKeep);
    mergePutLmk(matUsaCanG,    shRoofs,   -1, motoKeep);
    mergePutLmk(matUsaSilverR, shPurlins, -1, motoKeep);
    mergePutLmk(lbGlow,        shGlow,    -1, motoKeep);
    mergePutLmk(matWhiteClean, shLines,   -1, motoKeep);

    /* 2E) CAMPUS PARKING CONTROL BOOTH (`Pos Parkir`) + AUTOMATED BOOM BARRIER (`Palang Parkir`) */
    const fParkGate = frame(-4273.0, -1759.5, 0.04);
    LMK.put(matConcreteSlab, box(fParkGate, 0, 0, -0.15, 3.0, 0.51, 3.6), -1); // Concrete booth island (top 0.36m)
    LMK.put(matAndesite,     box(fParkGate, 0, -0.25, 0.36, 2.1, 1.05, 2.3), -1);
    LMK.put(matUsaDarkG,     box(fParkGate, 0, -0.25, 1.41, 1.94, 1.15, 2.14), -1);
    LMK.put(matUsaNavy,      box(fParkGate, 0, -0.25, 2.56, 2.45, 0.26, 2.65), -1, motoKeep);
    LMK.put(matUsaWhite,     box(fParkGate, 0,  0.15, 2.82, 2.85, 0.18, 3.60), -1, motoKeep);
    LMK.put(lbGlow,          box(fParkGate, 0,  1.20, 2.75, 1.10, 0.06, 0.36), -1, motoKeep);
    /* Yellow automated barrier pedestal + red-white striped boom arm spanning cleanly south across w593634208! */
    LMK.put(spbuYel, box(fParkGate, 0.1, 1.45, 0.36, 0.40, 1.05, 0.40), -1, motoKeep);
    for (let seg = 0; seg < 6; seg++) {
      LMK.put(
        (seg & 1) === 0 ? spbuRed : matWhiteClean,
        box(fParkGate, 0.1, 1.95 + seg * 0.56, 1.05, 0.08, 0.09, 0.54),
        -1,
        motoKeep
      );
    }

    /* 2F) PEDESTRIAN ZEBRA CROSSWALKS STITCHING MONUMENT PLAZA <-> VIP PARKING <-> GEDUNG M <-> BASKETBALL COURT */
    const emitCrosswalk = (wx, wz, ang, width = 3.2) => {
      const fZ = frame(wx, wz, ang);
      const stripes = [];
      for (let s = -2; s <= 2; s++) {
        stripes.push(box(fZ, s * 0.72, 0, 0.312, 0.36, 0.028, width));
      }
      mergePutLmk(matWhiteClean, stripes, -1, motoKeep);
    };
    emitCrosswalk(-4234.5, -1752.6,  0.067, 3.2); // Monument Plaza <-> VIP Parking across w593634208
    emitCrosswalk(-4234.5, -1740.3, -0.015, 3.2); // VIP Parking <-> Gedung M Forecourt across w593634209
    emitCrosswalk(-4216.2, -1781.5,  1.78,  3.0); // Monument Plaza <-> Basketball Court West Gate across w594094605

    /* Central Mosque & FEB Student Courtyard (around Masjid Asy-Syuhada, GEMA, Gedung F, N/O/P) */
    const fCentPlz = frame(-4115.0, -1732.0, -0.04);
    LMK.put(matPavingBlock, box(fCentPlz, 0, 0, -0.10, 132.0, 0.25, 76.0), -1);
    gg.emitFramedPlanter(fCentPlz, -24.0,  16.0, 0.15, 12.0, 3.2, { fill: 'lawn', flowers: true, fid: -1 });
    gg.emitFramedPlanter(fCentPlz,  14.0,  18.0, 0.15, 12.0, 3.2, { fill: 'lawn', flowers: true, fid: -1 });
    putCampusBench(fCentPlz, -16.0, 8.0, 0.15, waSeats, 0);
    putCampusBench(fCentPlz,   6.0, 8.0, 0.15, waSeats, Math.PI);
    putLampPost(-4130, -1730, 0.14, 5.4, false);
    putLampPost(-4084, -1736, 0.14, 5.4, false);
    putLampPost(-4112, -1706, 0.14, 5.4, false);

    /* 3) SHARED BOULEVARD PERBATASAN TRISAKTI <-> UNTAR (z = -1648, x = -4295..-3955 — Interconnects BOTH campuses to S. Parman & East Loop!) */
    const fBlvd = frame(-4125.0, -1648.0, -0.025);
    for (let u = -144; u <= 144; u += 28) {
      const [lx, lz] = fBlvd.P(u, -7.8);
      putLampPost(lx, lz, 0.14, 5.6, false);
      const [bx, bz] = fBlvd.P(u + 10, 7.6);
      gg.emitBollard(bx, bz, 0.14, -1, false);
    }

    /* 4) UNTAR KAMPUS 1 STUDENT COURTYARD (T-SPACE), S. PARMAN FORECOURT & JL. TAMAN S. PARMAN PROMENADE */
    const fUntarPlz = frame(-4155.0, -1601.0, -0.025);
    LMK.put(matPedGranite,   box(fUntarPlz, 0, 0, -0.10, 162.0, 0.27, 22.0), -1); // Top 0.17 m
    LMK.put(matConcreteSlab, box(fUntarPlz, 0, 0,  0.17,  46.0, 0.06, 14.0), -1); // Stepped +6 cm (top 0.23 m — ZERO coplanar z-fight!)
    putFlagpole(-4155.0, -1602.0, 0.23, 14.0, spbuRed, -1, true);
    gg.emitFramedPlanter(fUntarPlz, -30.0,  5.6, 0.16, 12.0, 2.4, { flowers: true, fid: -1 });
    gg.emitFramedPlanter(fUntarPlz,  30.0,  5.6, 0.16, 12.0, 2.4, { flowers: true, fid: -1 });
    for (const du of [-14, -6, 6, 14]) putCampusBench(fUntarPlz, du, -5.8, 0.16, waSeats, 0);
    for (const du of [-24, 0, 24]) putLampPost(...fUntarPlz.P(du, -7.5), 0.15, 5.5, false);

    /* Jl. Taman S. Parman South Promenade connecting UNTAR directly across to Student Culinary Ruko Row (z=-1556) */
    const fTamanSP = frame(-4140.0, -1558.0, -0.025);
    LMK.put(matPedGranite, box(fTamanSP, 0, 0, 0.05, 295.0, 0.11, 14.0), -1);
    gg.emitCurbAndDrains(fTamanSP, -140.0, 140.0, 6.8, 0.09, {
      style: 'bw', cuts: [[10.0, 28.0], [-132.0, -116.0]], drainOut: 0.42, fid: -1,
    });
    /* Zebra crossings across Jl. Taman S. Parman to Ruko Mahasiswa UNTAR */
    for (const uCr of [-92.0, 18.0, 96.0]) {
      for (let s = -2; s <= 2; s++) {
        LMK.put(matWhiteClean, box(fTamanSP, uCr + s * 0.92, 10.6, 0.145, 0.44, 0.018, 6.4), -1);
      }
    }
    for (let u = -132; u <= 132; u += 22) {
      if (Math.abs(u - 18) < 12) continue;
      putLampPost(...fTamanSP.P(u, 5.2), 0.14, 5.5, false);
      if (Math.abs(u) % 44 < 22) gg.emitFramedPlanter(fTamanSP, u + 8.0, 3.2, 0.15, 8.5, 2.0, { flowers: true, fid: -1 });
    }

    /* 5) ASTON KARTIKA / KARTIKA TOWERS UNIFIED ARRIVAL GROUNDS, DROP-OFF COURT, FORMAL GARDEN,
          SECURITY GATES & NON-OVERLAPPING PARKING/SERVICE FLANKS (Shared Spatial Frame fAstSite!)
          Strict Zero-Z-Fight Elevation Ladder:
            base terrain 0.00 m < raised manicured turf 0.24 m < OSM service road w593634217/w1322376688 0.302 m
            < pedestrian promenade 0.340..0.355 m < porte-cochere driveway 0.355 m (+5.3 cm over 0.302 m road!)
            < monolith/flagpole terrace 0.440 m < lobby drop-off sidewalk 0.480 m -> lobby steps -> 0.700 m plinth!
          ZERO coplanar slabs, ZERO nested granite-under-asphalt stacks, ZERO road/planter/moto collisions! */
    const fAstSite = frame(-3908.0, -1839.0, -0.062);
    const pushAstShrub = (u, v, y, sx, sy, sz, col, kind = 'shrub', yaw = 0) => {
      const [sxW, szW] = fAstSite.P(u, v);
      window.__EXTRA_SHRUBS.push([sxW, y, szW, yaw || ((u * 0.37 + v * 0.23) % 6.28), sx, sy, sz, col[0], col[1], col[2], kind]);
    };
    const pushAstTree = (u, v, sp, sc = 0.94, rPad = 0.95) => {
      const [txW, tzW] = fAstSite.P(u, v);
      ctx.state.EXTRA_TREES.push([txW, tzW, sp, sc, rPad, 2, 0.22]);
    };

    /* 5A) PORTE-COCHERE DROP-OFF DRIVEWAY COURT (v = +2.4..+14.0, split cleanly around inlaid crosswalk — ZERO coplanar overlap!) */
    /* West asphalt bay (u = -22.5..-15.0) & East asphalt bay (u = -11.4..+24.5), top y = 0.355 m (+5.3 cm over w593634217!) */
    LMK.put(matDriveAsphalt, box(fAstSite, -18.75, 8.2, -0.10,  7.5, 0.455, 11.6), -1);
    LMK.put(matDriveAsphalt, box(fAstSite,   6.55, 8.2, -0.10, 35.9, 0.455, 11.6), -1);
    /* Flush stamped-granite security threshold speed-tables abutting East & West ends of driveway (disjoint u!) */
    LMK.put(matPavingBlock, box(fAstSite,  25.8, 6.6, -0.08, 2.6, 0.435, 8.4), -1);
    LMK.put(matPavingBlock, box(fAstSite, -23.8, 6.6, -0.08, 2.6, 0.435, 8.4), -1);
    /* Interlocking inlaid granite crosswalk (u = -15.0..-11.4, alternating full-depth dark & white bands — ZERO vertical stacking!) */
    for (let s = 0; s < 9; s++) {
      const uStrip = -14.8 + s * 0.40;
      const isWhite = (s & 1) === 1;
      LMK.put(isWhite ? matWhiteClean : matAndesite, box(fAstSite, uStrip, 8.2, -0.10, 0.39, 0.465, 11.6), -1);
    }
    /* Raised Lobby Drop-Off Granite Sidewalk (v = +14.22..+18.70, cleanly houses all porte-cochere wood columns!) */
    LMK.put(matAndesite,   box(fAstSite, -3.4, 14.11, -0.10, 50.8, 0.595, 0.22), -1);
    LMK.put(matPedGranite, box(fAstSite, -3.4, 16.46, -0.10, 50.8, 0.580, 4.48), -1);
    /* Ceremonial wide granite lobby entrance steps (0.48 -> 0.59 -> 0.70 m podium plinth) */
    LMK.put(matPedGranite, box(fAstSite, -3.4, 18.08, 0.480, 14.0, 0.110, 1.20), -1);
    /* Stainless lobby drop-off bollards & tall charcoal-planter entrance palms strictly flanking main steps */
    for (const uB of [-24.0, -19.5, -15.5, -9.8, 3.0, 7.6, 12.2, 16.8, 20.5]) {
      const [bx, bz] = fAstSite.P(uB, 14.62);
      gg.emitBollard(bx, bz, 0.48, -1, false);
    }
    for (const uPot of [-13.0, -11.3, 4.6, 6.3]) {
      LMK.put(matAstCharc,  box(fAstSite, uPot, 17.5, 0.48, 1.05, 0.72, 1.05), -1);
      LMK.put(matSoilMulch, box(fAstSite, uPot, 17.5, 1.20, 0.86, 0.05, 0.86), -1);
      pushAstShrub(uPot, 17.5, 1.25, 0.86, 1.12, 0.86, [0.16, 0.52, 0.19], 'shrubPalm');
    }
    /* Executive hotel drop-off sedans queued under porte-cochere (tires flush on 0.355 m driveway, clear of crosswalk & columns!) */
    putParkedCar(...fAstSite.P(-6.5, 11.4), -0.062, matCarBlk,  0.355);
    putParkedCar(...fAstSite.P( 1.5, 11.4), -0.062, matCarSilv, 0.355);
    putParkedCar(...fAstSite.P( 9.5, 11.4), -0.062, matCarBlk,  0.355);

    /* 5B) KARTIKA TOWERS MONOLITH TERRACE, TRIPLE FLAGPOLE PLINTH & EAST ARRIVAL POCKET (v = -4.2..+2.4, disjoint u!) */
    /* Stepped granite terrace framing KARTIKA TOWERS gold wall + twin ASTON pylons (y = 0.440 m, 21 cm below gold letters!) */
    LMK.put(matPedGranite, box(fAstSite,  3.3, -1.01, -0.10, 29.4, 0.540, 6.38), -1);
    LMK.put(matAndesite,   box(fAstSite,  3.3,  2.29, -0.10, 29.4, 0.560, 0.22), -1);
    /* Low front floral planter bed strictly NORTH of wall face (v = -2.65, top 0.615 m < 0.65 m gold text!) */
    LMK.put(matAndesite,   box(fAstSite,  5.5, -2.65, 0.440, 18.4, 0.140, 1.50), -1);
    LMK.put(matSoilMulch,  box(fAstSite,  5.5, -2.65, 0.580, 17.8, 0.035, 1.12), -1);
    for (let i = 0; i < 11; i++) {
      const uF = -2.8 + i * 1.66;
      const isAcc = i % 2 === 0;
      pushAstShrub(
        uF, -2.65, 0.62,
        0.78, isAcc ? 0.44 : 0.48, 0.72,
        isAcc ? [0.76, 0.18, 0.24] : [0.22, 0.54, 0.20],
        isAcc ? 'shrubBloom' : 'shrubGrass'
      );
    }
    /* 4 Warm dusk architectural uplights washing the KARTIKA TOWERS wall */
    for (const uUp of [-1.5, 3.0, 7.5, 12.0]) {
      LMK.put(matDarkCharc, box(fAstSite, uUp, -1.62, 0.440, 0.34, 0.10, 0.24), -1);
      LMK.put(lbGlow,       box(fAstSite, uUp, -1.62, 0.540, 0.26, 0.03, 0.16), -1);
    }
    /* Triple Ceremonial Hotel Flagpole Plinth (West of Central Axis, u = -20.6..-15.0, v = -4.2..+2.0) */
    LMK.put(matPedGranite, box(fAstSite, -17.8, -1.1, -0.10, 5.6, 0.540, 6.2), -1);
    LMK.put(matAndesite,   box(fAstSite, -17.8, -0.6,  0.440, 4.8, 0.120, 2.2), -1);
    putFlagpole(...fAstSite.P(-17.8, -0.6), 0.56, 11.5, spbuRed,       -1, true);  // Indonesia Merah-Putih (center)
    putFlagpole(...fAstSite.P(-19.4, -0.6), 0.56,  9.8, matUntarRoofB, -1, false); // Aston Royal Blue (west)
    putFlagpole(...fAstSite.P(-16.2, -0.6), 0.56,  9.8, matUsaNavy,    -1, false); // Kartika Hospitality Navy (east)
    for (const uFp of [-19.4, -17.8, -16.2]) {
      pushAstShrub(uFp, -2.8, 0.46, 0.85, 0.56, 0.82, [0.19, 0.50, 0.18], 'shrubPucuk');
    }
    /* East Arrival Corner Tropical Planter Pocket (u = +18.0..+24.4, v = -4.2..+2.0) */
    LMK.put(matGraniteCurb, box(fAstSite, 21.2, -1.1, -0.10, 6.4, 0.480, 6.2), -1);
    LMK.put(matSoilMulch,   box(fAstSite, 21.2, -1.1,  0.380, 5.8, 0.070, 5.6), -1);
    for (const [du, dv, kd, col] of [
      [19.6, -2.5, 'shrubPalm',  [0.16, 0.52, 0.20]],
      [22.4, -2.4, 'shrubBloom', [0.78, 0.20, 0.34]],
      [20.2,  0.3, 'shrubPucuk', [0.58, 0.22, 0.16]],
      [22.6,  0.4, 'shrub',      [0.18, 0.48, 0.19]],
    ]) {
      pushAstShrub(du, dv, 0.46, 1.12, 0.88, 1.08, col, kd);
    }

    /* 5C) FORMAL FRONT HOTEL ARRIVAL GARDEN, REFLECTING WATER COURT & OPERATIONAL SECURITY GATES (v = -25.2..-4.2!) */
    /* Central Ceremonial Pedestrian Promenade Axis linking Jl. Kyai Tapa sidewalk (v=-25.2) straight to crosswalk (v=+2.4) */
    LMK.put(matPedGranite, box(fAstSite, -13.2, -11.4, -0.10, 3.2, 0.455, 27.6), -1);
    LMK.put(matAndesite,   box(fAstSite, -14.9, -11.4, -0.12, 0.20, 0.520, 27.6), -1);
    LMK.put(matAndesite,   box(fAstSite, -11.5, -11.4, -0.12, 0.20, 0.520, 27.6), -1);
    for (let vBol = -22.5; vBol <= -3.0; vBol += 6.5) {
      gg.emitBollard(...fAstSite.P(-14.45, vBol), 0.355, -1, false);
      gg.emitBollard(...fAstSite.P(-11.95, vBol), 0.355, -1, false);
    }

    /* Architectural Reflecting Water Court + Disjoint Viewing Promenade directly north of KARTIKA TOWERS wall! */
    LMK.put(matPedGranite, box(fAstSite,   2.58, -12.5, -0.10, 27.84, 0.440, 2.6), -1); // North bench deck (u=-11.34..+16.5, v=-13.8..-11.2)
    LMK.put(matPedGranite, box(fAstSite,   2.58,  -5.5, -0.10, 27.84, 0.440, 2.6), -1); // South viewing deck (v=-6.8..-4.2)
    LMK.put(matPedGranite, box(fAstSite,  -6.92,  -9.0, -0.10,  8.84, 0.440, 4.4), -1); // West link court (u=-11.34..-2.5)
    LMK.put(matPedGranite, box(fAstSite,  15.00,  -9.0, -0.10,  3.00, 0.440, 4.4), -1); // East link strip (u=+13.5..+16.5)
    /* Hollow grounded reflecting pool basin (u = -2.5..+13.5, v = -11.2..-6.8 — ZERO overlapping floor/water/granite!) */
    LMK.put(matAstSlate,   box(fAstSite,   5.50,  -9.0, -0.10, 15.16, 0.360, 3.56), -1); // Basin floor top y=0.260
    LMK.put(w1Pool,        box(fAstSite,   5.50,  -9.0,  0.28, 15.12, 0.110, 3.52), -1); // Water surface y=0.390
    LMK.put(matAndesite,   box(fAstSite,   5.50, -10.99, -0.12, 16.0, 0.580, 0.42), -1); // North coping wall y=0.460
    LMK.put(matAndesite,   box(fAstSite,   5.50,  -7.01, -0.12, 16.0, 0.580, 0.42), -1); // South coping wall y=0.460
    LMK.put(matAndesite,   box(fAstSite,  -2.29,  -9.00, -0.12,  0.42, 0.580, 3.56), -1); // West coping wall
    LMK.put(matAndesite,   box(fAstSite,  13.29,  -9.00, -0.12,  0.42, 0.580, 3.56), -1); // East coping wall
    for (const uJet of [1.5, 5.5, 9.5]) {
      LMK.put(matUntarAlu, cyl(...fAstSite.P(uJet, -9.0), 0.26, 0.48, 0.16, 0.22, 8), -1);
      LMK.put(lbGlow,      cyl(...fAstSite.P(uJet, -9.0), 0.39, 0.05, 0.34, 0.34, 10), -1);
    }
    /* Modern timber-and-andesite garden benches & architectural bollards framing the reflecting court */
    for (const uBch of [-7.2, 1.5, 9.5]) {
      putCampusBench(fAstSite, uBch, -12.6, 0.34, waSeats, Math.PI);
    }
    for (const uPlB of [-8.8, -3.2, 5.5, 14.4]) {
      gg.emitBollard(...fAstSite.P(uPlB, -13.35), 0.34, -1, false);
    }

    /* Elevated Manicured Front Lawn Terrace (u = -11.34..+16.5, v = -23.76..-13.8, top y = 0.240 m — crisp +24 cm over base ground!) */
    LMK.put(matLawnTurf,    box(fAstSite,  2.58, -18.78, -0.08, 27.84, 0.320, 9.96), -1);
    /* Two symmetrical sculptural raised tropical planting islands flanking open central sightline to KARTIKA TOWERS */
    for (const [uIsl, wIsl] of [[-5.8, 8.2], [11.2, 8.6]]) {
      LMK.put(matAndesite,  box(fAstSite, uIsl, -18.8, 0.24, wIsl, 0.20, 3.4), -1);
      LMK.put(matSoilMulch, box(fAstSite, uIsl, -18.8, 0.44, wIsl - 0.46, 0.05, 2.92), -1);
      for (let k = 0; k < 5; k++) {
        const uS = uIsl - (wIsl * 0.36) + (k / 4) * (wIsl * 0.72);
        const dvS = (k % 2 === 0 ? -0.55 : 0.55);
        const kd = k === 2 ? 'shrubPalm' : (k % 2 === 0 ? 'shrubBloom' : 'shrubPucuk');
        const col = kd === 'shrubBloom' ? [0.78, 0.20, 0.34] : (kd === 'shrubPucuk' ? [0.62, 0.24, 0.16] : [0.16, 0.52, 0.20]);
        pushAstShrub(uS, -18.8 + dvS, 0.50, 1.05, kd === 'shrubPalm' ? 1.15 : 0.78, 1.02, col, kd);
      }
    }

    /* East Tropical Garden Wing (u = +16.5..+24.18 turf + +24.18..+24.40 curb, v = -23.76..-4.2) */
    LMK.put(matLawnTurf,    box(fAstSite, 20.34, -13.98, -0.08, 7.68, 0.320, 19.56), -1);
    LMK.put(matGraniteCurb, box(fAstSite, 24.29, -13.98, -0.12, 0.22, 0.420, 19.56), -1);
    for (const [vBed, dBed] of [[-19.2, 6.2], [-9.2, 6.4]]) {
      LMK.put(matAndesite,  box(fAstSite, 20.3, vBed, 0.24, 5.2, 0.20, dBed), -1);
      LMK.put(matSoilMulch, box(fAstSite, 20.3, vBed, 0.44, 4.7, 0.05, dBed - 0.5), -1);
      for (let k = 0; k < 4; k++) {
        const dv = vBed - dBed * 0.34 + (k / 3) * (dBed * 0.68);
        const du = 20.3 + (k % 2 === 0 ? -0.9 : 0.9);
        const kd = k % 3 === 0 ? 'shrubPalm' : (k % 3 === 1 ? 'shrubBloom' : 'shrubPucuk');
        const col = kd === 'shrubBloom' ? [0.80, 0.22, 0.30] : (kd === 'shrubPucuk' ? [0.58, 0.22, 0.16] : [0.17, 0.50, 0.19]);
        pushAstShrub(du, dv, 0.50, 1.15, kd === 'shrubPalm' ? 1.25 : 0.85, 1.10, col, kd);
      }
    }

    /* West Tropical Garden Wing (disjoint u = -19.98..-15.10 turf + -20.20..-19.98 curb, v = -23.76..-9.2) & West Seating Pad (v = -9.2..-4.2) */
    LMK.put(matLawnTurf,    box(fAstSite, -17.54, -16.48, -0.08, 4.88, 0.320, 14.56), -1);
    LMK.put(matGraniteCurb, box(fAstSite, -20.09, -16.48, -0.12, 0.22, 0.420, 14.56), -1);
    LMK.put(matAndesite,    box(fAstSite, -17.5,  -17.2,   0.24, 3.6,  0.20,   7.4), -1);
    LMK.put(matSoilMulch,   box(fAstSite, -17.5,  -17.2,   0.44, 3.1,  0.05,   6.9), -1);
    for (let k = 0; k < 4; k++) {
      const vS = -20.0 + k * 1.85;
      const kd = k % 2 === 0 ? 'shrubPalm' : 'shrubBloom';
      pushAstShrub(-17.5 + (k % 2 ? 0.45 : -0.45), vS, 0.50, 1.05, kd === 'shrubPalm' ? 1.18 : 0.82, 1.02, kd === 'shrubBloom' ? [0.76, 0.58, 0.18] : [0.17, 0.52, 0.19], kd);
    }
    LMK.put(matPedGranite,  box(fAstSite, -17.65, -6.7, -0.10, 5.10, 0.440,  5.0), -1);
    putCampusBench(fAstSite, -17.6, -7.2, 0.34, waSeats, 0);
    gg.emitBollard(...fAstSite.P(-19.5, -5.2), 0.34, -1, false);

    /* Jl. Kyai Tapa Architectural Low Border Wall (segmented strictly BETWEEN piers — ZERO solid/coplanar overlap!), Dusk Lantern Piers & Boulevard Lamps */
    const astPiers = [-20.1, -15.36, -11.04, -4.5, 2.5, 9.5, 16.5, 24.2];
    for (const [pA, pB] of [[-20.1, -15.36], [-11.04, -4.5], [-4.5, 2.5], [2.5, 9.5], [9.5, 16.5], [16.5, 24.2]]) {
      const uMid = (pA + pB) * 0.5;
      const wSpan = (pB - pA) - 0.72;
      LMK.put(matAndesite,   box(fAstSite, uMid, -24.15, -0.15, wSpan, 0.68, 0.40), -1);
      LMK.put(matPedGranite, box(fAstSite, uMid, -24.15,  0.53, wSpan, 0.08, 0.48), -1);
    }
    for (const uPier of astPiers) {
      LMK.put(matAstCharc, box(fAstSite, uPier, -24.15, -0.15, 0.64, 1.28, 0.64), -1);
      LMK.put(lbGlow,      box(fAstSite, uPier, -24.15,  1.13, 0.48, 0.14, 0.48), -1);
      LMK.put(matAstTaupe, box(fAstSite, uPier, -24.15,  1.27, 0.70, 0.08, 0.70), -1);
    }
    /* Continuous Pucuk Merah & flowering ornamental hedge tucked cleanly behind the low border wall (v = -23.1) */
    for (let uH = -19.2; uH <= 23.2; uH += 2.2) {
      if (uH > -15.4 && uH < -10.8) continue; // Keep central pedestrian entrance portal open!
      const isFl = Math.abs(Math.round(uH)) % 6 === 0;
      pushAstShrub(uH, -23.1, 0.26, 1.18, 0.72, 0.96, isFl ? [0.78, 0.20, 0.32] : [0.20, 0.52, 0.19], isFl ? 'shrubBloom' : 'shrubPucuk');
    }
    for (const uLmp of [-19.5, -7.8, 5.5, 19.5]) {
      putLampPost(...fAstSite.P(uLmp, -24.85), 0.14, 5.8, true);
    }

    /* Operational Hotel Security & Automated Parking Gate Complexes (`Pos Satpam` + `Palang Parkir` Boom Barriers!) */
    const emitAstSecurityGate = (uBooth, vBooth, uPed, armDir) => {
      /* Concrete gate island (strictly clear of OSM service road w593634217 & garden curbs!) */
      LMK.put(matConcreteSlab, box(fAstSite, (uBooth + uPed) * 0.5, vBooth, -0.12, Math.abs(uPed - uBooth) + 1.8, 0.48, 4.2), -1);
      /* Aston-matched charcoal/wood/glass Pos Satpam booth */
      LMK.put(matAstCharc,     box(fAstSite, uBooth, vBooth, 0.36, 2.2, 1.05, 2.8), -1);
      LMK.put(matAstLobG,      box(fAstSite, uBooth, vBooth, 1.41, 2.04, 1.25, 2.64), -1);
      LMK.put(matAstWood,      box(fAstSite, uBooth, vBooth, 2.66, 2.35, 0.18, 2.95), -1);
      LMK.put(matAstTaupe,     box(fAstSite, (uBooth + uPed) * 0.5, vBooth, 2.84, Math.abs(uPed - uBooth) + 2.4, 0.24, 3.6), -1);
      LMK.put(lbGlow,          box(fAstSite, uPed, vBooth, 2.78, 0.65, 0.06, 1.4), -1);
      /* Automated ticket dispenser & barrier motor pedestal */
      LMK.put(matUntarRoofB,   box(fAstSite, uPed, vBooth - 0.55, 0.36, 0.42, 1.22, 0.44), -1);
      LMK.put(spbuYel,         box(fAstSite, uPed, vBooth + 0.55, 0.36, 0.38, 1.02, 0.38), -1);
      /* Red-white striped boom barrier arm spanning cleanly across the 3.2 m entry/exit lane */
      for (let seg = 0; seg < 6; seg++) {
        LMK.put(
          (seg & 1) === 0 ? spbuRed : matWhiteClean,
          box(fAstSite, uPed + armDir * (0.45 + seg * 0.55), vBooth + 0.55, 1.04, 0.54, 0.08, 0.06),
          -1
        );
      }
      gg.emitBollard(...fAstSite.P(uPed, vBooth - 1.55), 0.36, -1, true);
      gg.emitBollard(...fAstSite.P(uPed, vBooth + 1.55), 0.36, -1, true);
    };
    emitAstSecurityGate( 26.2, -14.5,  28.2,  1); // East Entry Gate (`Gate Masuk`, arm spans u=+28.6..+32.0 across w593634217!)
    emitAstSecurityGate(-21.6, -14.5, -23.5, -1); // West Exit Gate  (`Gate Keluar`, arm spans u=-27.2..-23.9 across w593634217!)

    /* 5D) WEST SURFACE PARKING BAY (P) — Cleanly inside road-free bay east of w1322376688 (u = -41.2..-29.8, v = +24.5..+74.5!) */
    LMK.put(matPavingBlock, box(fAstSite, -35.62, 49.5, -0.10, 11.16, 0.440, 50.0), -1);
    LMK.put(matGraniteCurb, box(fAstSite, -29.92, 49.5, -0.12,  0.24, 0.500, 50.0), -1);
    for (let i = 0; i < 6; i++) {
      const vBay = 29.5 + i * 6.2;
      /* Raised concrete stall divider curb (0.045m proud — zero coplanar shimmer!) & concrete wheel stop */
      LMK.put(matWhiteClean,  box(fAstSite, -33.2, vBay - 2.9, 0.340, 5.2, 0.045, 0.14), -1);
      LMK.put(matGraniteCurb, box(fAstSite, -30.9, vBay,       0.340, 0.24, 0.140, 1.85), -1);
      if (i !== 2) putParkedCar(...fAstSite.P(-33.4, vBay), -0.062 + Math.PI, matCarPal[(i + 2) % matCarPal.length], 0.34);
    }
    /* Neat motorcycle parking bay tucked cleanly at South end of Parking Bay P (ZERO road/tree overlap!) */
    putMotoRow(fAstSite, -39.5, -31.5, 69.5, 0.34, 1.25);
    for (const vPL of [28.0, 48.0, 68.0]) {
      putLampPost(...fAstSite.P(-40.5, vPL), 0.34, 5.4, false);
    }

    /* 5E) EAST SERVICE SIDEWALK (flanking w1322376688 East leg — ZERO overlap with 0.302 m road or kampung buildings!) */
    LMK.put(matPedGranite, box(fAstSite, 32.0, 56.0, -0.10, 2.4, 0.480, 60.0), -1);
    for (let vE = 30.0; vE <= 78.0; vE += 16.0) {
      putLampPost(...fAstSite.P(32.5, vE), 0.38, 5.4, false);
      gg.emitBollard(...fAstSite.P(31.1, vE + 6.0), 0.38, -1, false);
    }

    /* 5F) WEST FORECOURT TRANSITION POCKET (lush tropical buffer between Trisakti & Aston Kartika west exit) */
    for (const [uB, vB, kd, col] of [
      [-31.5, -18.5, 'shrubPalm',  [0.16, 0.52, 0.20]],
      [-34.5, -14.0, 'shrub',      [0.18, 0.48, 0.18]],
      [-32.5,  -9.5, 'shrubBloom', [0.76, 0.22, 0.32]],
      [-36.0,  -5.0, 'shrubPucuk', [0.58, 0.22, 0.16]],
    ]) {
      pushAstShrub(uB, vB, 0.14, 1.35, 0.92, 1.28, col, kd);
    }

    /* 5G) CURATED MULTI-TIER HOTEL BOTANICAL ECOSYSTEM (sightline-preserving Palms + Ketapang Kencana + Tabebuya!) */
    /* Royal Palm (sp=3) ceremonial colonnade flanking East & West arrival wings */
    pushAstTree( 22.8, -20.5, 3, 0.98, 1.05);
    pushAstTree( 22.2,  -9.5, 3, 1.00, 1.05);
    pushAstTree( 21.8,  -1.2, 3, 0.96, 1.00);
    pushAstTree(-18.2, -21.0, 3, 0.98, 1.05);
    pushAstTree(-18.4, -11.5, 3, 0.96, 1.05);
    /* Architectural Ketapang Kencana (sp=11) & flowering Tabebuya Pink/Kuning (sp=4/13) framing garden corners (open central axis!) */
    pushAstTree( 18.2, -19.5, 11, 0.92, 1.00);
    pushAstTree( 18.5,  -8.5,  4, 0.88, 0.95);
    pushAstTree(-17.4, -16.8, 11, 0.90, 0.98);
    pushAstTree( -8.8, -19.5, 13, 0.86, 0.95);
    pushAstTree( 12.8, -19.8,  4, 0.84, 0.92);
    /* Lush tropical buffer trees in West transition nook between Trisakti & Aston Kartika */
    pushAstTree(-33.5, -16.0, 11, 0.94, 1.02);
    pushAstTree(-35.0,  -7.0,  3, 0.96, 1.05);

    /* Student-kos streetlife terrace & motorbike bay beside Masjid Al-Mu'minn & South Kartika (strictly north of w1322376688, grounded to -0.10m!) */
    const fMosqYard = frame(-3912.0, -1725.0, -0.04);
    LMK.put(matPavingBlock, box(fMosqYard, 0, 0, -0.10, 42.0, 0.28, 24.0), -1);
    gg.emitFramedPlanter(fMosqYard, -12.0, 7.0, 0.18, 12.0, 2.4, { fill: 'lawn', flowers: true, fid: -1 });
    putMotoRow(fMosqYard, -14.0, 8.0, -8.5, 0.18, 1.25);

    /* 6) CURATED MULTI-SPECIES WIND-ANIMATED BOTANICAL ECOSYSTEM (ZERO STATIC CONES/LOLLIPOPS!)
          Species: 0=Angsana, 1=Trembesi, 3=Palem Raja, 4=Tabebuya Pink, 11=Ketapang Kencana, 13=Tabebuya Kuning */
    const superblockTrees = [
      /* Trisakti West Parkir & New Gate S. Parman lush tropical edge (compact species clear of Monument 12 Mei & Flagpole sightline!) */
      [-4282, -1788, 11, 0.94, 1.02], [-4284, -1762,  0, 0.94, 1.02], [-4282, -1712,  3, 0.96, 1.08],
      [-4282, -1690,  3, 0.96, 1.08], [-4288, -1652, 11, 0.92, 1.02], [-4264, -1804, 13, 0.86, 0.96],
      [-4244, -1816, 11, 0.90, 1.00], [-4224, -1820, 13, 0.88, 0.98], [-4190, -1816,  3, 0.98, 1.10],
      /* Trisakti Central Campus Courtyard (Masjid Asy-Syuhada, GEMA, FEB wings, Gedung C/F/H) */
      [-4148, -1816, 11, 0.92, 1.02], [-4118, -1824,  0, 0.95, 1.05], [-4032, -1828, 11, 0.92, 1.02],
      [-4006, -1824,  1, 1.02, 1.12], [-4144, -1742, 11, 0.92, 1.04], [-4122, -1730,  1, 1.00, 1.10],
      [-4112, -1706, 13, 0.90, 1.02], [-4072, -1748,  3, 0.96, 1.10], [-4024, -1754, 11, 0.92, 1.02],
      [-4014, -1784,  4, 0.90, 1.02], [-4018, -1706, 11, 0.92, 1.02], [-4154, -1710,  3, 0.95, 1.08],
      /* Shared Boulevard Perbatasan Trisakti <-> UNTAR avenue trees */
      [-4256, -1640, 11, 0.92, 1.02], [-4216, -1640,  0, 0.95, 1.05], [-4172, -1640, 11, 0.92, 1.02],
      [-4126, -1640, 13, 0.90, 1.00], [-4080, -1644, 11, 0.92, 1.02], [-4034, -1646,  0, 0.94, 1.04],
      [-3986, -1652, 11, 0.92, 1.02],
      /* UNTAR Kampus 1 Courtyard (T-Space Royal Palms replacing static cones!) & Jl. Taman S. Parman */
      [-4194, -1601,  3, 0.98, 1.12], [-4168, -1601,  3, 0.98, 1.12], [-4142, -1601,  3, 0.98, 1.12],
      [-4124, -1596, 11, 0.90, 1.00], [-4288, -1574,  3, 0.96, 1.10], [-4268, -1552, 11, 0.92, 1.02],
      [-4224, -1552,  0, 0.94, 1.04], [-4176, -1552, 11, 0.92, 1.02], [-4100, -1556, 13, 0.90, 1.02],
      [-4050, -1558, 11, 0.92, 1.02], [-3996, -1566,  0, 0.94, 1.04],
      /* Aston Kartika Grogol Flanks & Tanjung Gedong 1 Transition (front garden palms & canopy curated in 5G via fAstSite!) */
      [-3958, -1826, 11, 0.94, 1.04],
      [-3950, -1774, 11, 0.92, 1.02], [-3946, -1742, 13, 0.90, 1.02], [-3924, -1722,  0, 0.96, 1.06],
      [-3890, -1722, 11, 0.92, 1.02], [-3871, -1788, 11, 0.90, 1.00], [-3872, -1754,  4, 0.88, 1.00],
      /* Elevated Wind-Animated Rooftop Palms on Aston Kartika 3F Pool Deck (yBase = 12.2m) & Gedung K Roof Garden (yBase = 32.5m)! */
      [-3924, -1772,  3, 0.72, 0.85, 3, 12.35], [-3924, -1758,  3, 0.72, 0.85, 3, 12.35],
      [-3898, -1784,  3, 0.76, 0.88, 3, 12.35], [-3898, -1768, 11, 0.65, 0.78, 3, 12.35],
      [-3898, -1754,  3, 0.74, 0.86, 3, 12.35], [-3912, -1752,  3, 0.72, 0.85, 3, 12.35],
      [-4188, -1670, 11, 0.62, 0.74, 3, 32.50], [-4172, -1670, 13, 0.58, 0.70, 3, 32.50],
    ];
    for (const tr of superblockTrees) {
      const [tx, tz, sp, sc, rPad, prot = 2, yBase = 0.08] = tr;
      ctx.state.EXTRA_TREES.push([tx, tz, sp, sc, rPad, prot, yBase]);
      if (yBase < 1.0) {
        const col = sp === 13 ? [0.76, 0.58, 0.18] : (sp === 4 ? [0.70, 0.26, 0.36] : [0.19, 0.54, 0.21]);
        window.__EXTRA_SHRUBS.push([tx + 1.8, 0.18, tz + 1.2, tx * 0.05, 1.35, 0.82, 1.25, col[0], col[1], col[2]]);
      }
    }
  }
}
