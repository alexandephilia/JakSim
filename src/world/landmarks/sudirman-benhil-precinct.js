import * as THREE from 'three';
import { mkOfficialLogoMat, mountLogoOnFrame } from './official-logos.js';
import { put3DText, put3DTextOnRing, mk3DChannelMat } from './text-3d.js';
import { createJakartaUrbanProps } from './jakarta-urban-props.js';
import { registerParcelExclusion } from '../arch/parcel-ledger.js';
import { resolveTreeSpeciesIndex } from '../vegetation/tree-clearance.js';
import { buildLouveredMepYard, buildBmuAndRoofSafety } from './tectonic-grammar.js';
import { safeRoofBox } from '../arch/tectonic-kernel.js';
import {
  SUDIRMAN_BENHIL_NO_TREE_RECTS,
  SUDIRMAN_BENHIL_TREES,
} from './sudirman-benhil-precinct-plan.js';

export { SUDIRMAN_BENHIL_PRECINCT_CURATION } from './sudirman-benhil-precinct-plan.js';

/**
 * Jl. Jenderal Sudirman · Bendungan Hilir · Karet · Sampoerna Strategic Square ·
 * Jakarta Mori · Wisma Intiland · RDTX Square Complete Architectural & Environmental Overhaul.
 *
 * Zero new literal patch() shader keys (reuses archSolidPBR, archGlassPBR, mk3DChannelMat,
 * mkOfficialLogoMat, & shared urban prop/tectonic kits). Zero Math.random() calls.
 */
export function initSudirmanBenhilPrecinct(ctx) {
  const { frame, safeInset, hollowParapet, polyLimasan, edges } = ctx.LK;
  const {
    LMK, ROADS, REC, addDet, addFeat, archGlassPBR, archSolidPBR, box, cyl, ext,
    matAndesite, matCyanGlass, patch, rep, spireM, w1Champ, w1PO,
  } = ctx;

  const scaleR = (rg, k) => {
    let sx = 0, sz = 0;
    for (const p of rg) { sx += p[0]; sz += p[1]; }
    sx /= rg.length; sz /= rg.length;
    return rg.map((p) => [sx + (p[0] - sx) * k, sz + (p[1] - sz) * k]);
  };

  const rectFrameOf = (ring, prefDir = null) => {
    let sx = 0, sy = 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
      if (l < 1.5) continue;
      const ang = Math.atan2(dz, dx);
      sx += Math.cos(4 * ang) * l * l;
      sy += Math.sin(4 * ang) * l * l;
    }
    let a0 = Math.atan2(sy, sx) * 0.25;
    if (prefDir) {
      let bestA = a0, bestDot = -1e9;
      const pl = Math.hypot(prefDir[0], prefDir[1]) || 1;
      const px = prefDir[0] / pl, pz = prefDir[1] / pl;
      for (let k = 0; k < 4; k++) {
        const ak = a0 + k * Math.PI * 0.5;
        const d = Math.cos(ak) * px + Math.sin(ak) * pz;
        if (d > bestDot) { bestDot = d; bestA = ak; }
      }
      a0 = bestA;
    }
    const ux = Math.cos(a0), uz = Math.sin(a0), vx = -uz, vz = ux;
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const [x, z] of ring) {
      const u = x * ux + z * uz, v = x * vx + z * vz;
      if (u < u0) u0 = u; if (u > u1) u1 = u;
      if (v < v0) v0 = v; if (v > v1) v1 = v;
    }
    const uc = (u0 + u1) * 0.5, vc = (v0 + v1) * 0.5;
    const fr = frame(uc * ux + vc * vx, uc * uz + vc * vz, a0);
    return Object.assign(fr, { L: u1 - u0, W: v1 - v0, hL: (u1 - u0) * 0.5, hW: (v1 - v0) * 0.5 });
  };

  /* Road clearance filter scoped tightly to Sudirman-Benhil precinct */
  const localRoads = (ROADS || []).filter((rd) => {
    const pts = rd.pl?.p;
    if (!pts || pts.length < 2 || rd.r?.y) return false;
    if (/^(footway|steps|pedestrian|cycleway|path)$/.test(rd.r?.c || '')) return false;
    for (let i = 0; i < pts.length; i++) {
      if (pts[i][0] >= -1660 && pts[i][0] <= -820 && pts[i][1] >= 3180 && pts[i][1] <= 3940) return true;
    }
    return false;
  });
  const hitsDriveRoad = (x, z, pad = 1.4) => {
    for (const rd of localRoads) {
      const pts = rd.pl.p, hw = (rd.r?.w || 6) * 0.5 + pad;
      for (let i = 0; i < pts.length - 1; i++) {
        const ax = pts[i][0], az = pts[i][1], bx = pts[i + 1][0], bz = pts[i + 1][1];
        const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
        const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
        const ex = ax + dx * u - x, ez = az + dz * u - z;
        if (ex * ex + ez * ez < hw * hw) return true;
      }
    }
    return false;
  };

  /* ---------- Materials (ZERO literal patch() calls!) ---------- */
  const matSbWhite   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xefede6, roughness: 0.42, metalness: 0.06 }), 'sbWht',  { scale: 0.28, wetK: 0.18, floodK: 0.88 });
  const matSbCream   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe6dccb, roughness: 0.46, metalness: 0.06 }), 'sbCrm',  { scale: 0.30, wetK: 0.20, floodK: 0.90 });
  const matSbTaupe   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8e867c, roughness: 0.46, metalness: 0.14 }), 'sbTpe',  { scale: 0.32, wetK: 0.20, floodK: 0.86 });
  const matSbSilver  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc9d1dc, roughness: 0.28, metalness: 0.64 }), 'sbSlv',  { scale: 0.34, wetK: 0.14 });
  const matSbDark    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x242a33, roughness: 0.42, metalness: 0.50 }), 'sbDk',   { scale: 0.36, wetK: 0.20 });
  const matSbRoof    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.76, metalness: 0.14 }), 'sbRf',   { scale: 0.42, wetK: 0.22 });
  const matSbAsphalt = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2d3238, roughness: 0.84, metalness: 0.04 }), 'sbAsp',  { scale: 0.46, wetK: 0.22 });
  const matSbTerra   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9b4832, roughness: 0.60, metalness: 0.06 }), 'sbTer',  { scale: 0.38, wetK: 0.22 });
  const matSbCopper  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc86428, roughness: 0.36, metalness: 0.46 }), 'sbCop',  { scale: 0.34, wetK: 0.16 });
  const matSbTeak    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8c5e3a, roughness: 0.62, metalness: 0.06 }), 'sbTek',  { scale: 0.40, wetK: 0.20 });
  const matSbLawn    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3a7a3b, roughness: 0.88, metalness: 0.01 }), 'sbLwn',  { scale: 0.48, wetK: 0.14 });
  const matSbMoss    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2b6232, roughness: 0.84, metalness: 0.02 }), 'sbMos',  { scale: 0.44, wetK: 0.14 });
  const matSbGranite = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xbcb8ae, roughness: 0.56, metalness: 0.06 }), 'sbGrn',  { scale: 0.36, wetK: 0.20 });
  const matSbBrick   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xa24c3e, roughness: 0.76, metalness: 0.02 }), 'sbBrk',  { scale: 0.42, wetK: 0.20 });
  const matSbYellow  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdca828, roughness: 0.46, metalness: 0.12 }), 'sbYel',  { scale: 0.36, wetK: 0.18 });
  const matSbWater   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2292ad, roughness: 0.08, metalness: 0.20 }), 'sbWtr',  { scale: 0.24, wetK: 0.06 });
  const matSbBlueAc  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x165aa8, roughness: 0.38, metalness: 0.28 }), 'sbBlu',  { scale: 0.36, wetK: 0.16 });

  const matSbMoriG   = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x6b90aa, roughness: 0.05, metalness: 0.24, ...w1PO }), 'sbMrG', { floorH: 3.9, bayW: 1.9, envBoost: 2.22, nightLit: 1.38 });
  const matSbRdtxG   = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x456e8c, roughness: 0.04, metalness: 0.32, ...w1PO }), 'sbRdG', { floorH: 3.9, bayW: 1.9, envBoost: 2.38, nightLit: 1.40 });
  const matSbBronzeG = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x2d3238, roughness: 0.06, metalness: 0.24, ...w1PO }), 'sbBrG', { floorH: 3.6, bayW: 1.9, envBoost: 1.95, nightLit: 1.38, warmTint: true });
  const matSbAnzG    = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x265474, roughness: 0.05, metalness: 0.26, ...w1PO }), 'sbAzG', { floorH: 3.8, bayW: 1.9, envBoost: 2.15, nightLit: 1.36 });

  const mat3dWht  = mk3DChannelMat(patch, rep, 'sb3dW', 0xf6f8fc, 'vec3(1.28, 1.32, 1.40)', { dayGlow: 0.18, nightGlow: 1.80 });
  const mat3dGold = mk3DChannelMat(patch, rep, 'sb3dG', 0xe2bc62, 'vec3(1.48, 1.18, 0.42)', { dayGlow: 0.20, nightGlow: 1.75 });
  const mat3dCop  = mk3DChannelMat(patch, rep, 'sb3dC', 0xdc6e26, 'vec3(1.48, 0.68, 0.24)', { dayGlow: 0.20, nightGlow: 1.80 });
  const mat3dWarm = mk3DChannelMat(patch, rep, 'sb3dL', 0xffe4a8, 'vec3(1.45, 1.05, 0.48)', { dayGlow: 0.12, nightGlow: 1.70 });
  const mat3dBlu  = mk3DChannelMat(patch, rep, 'sb3dB', 0x16569c, 'vec3(0.36, 0.80, 1.55)', { dayGlow: 0.18, nightGlow: 1.75 });

  const logoSampoerna = mkOfficialLogoMat(ctx, 'sampoerna', { mode: 'fascia', bg: '#1e1612', accent: '#d8b460', wPx: 512, hPx: 144, padX: 0.06, padY: 0.10 });
  const logoStarbucks = mkOfficialLogoMat(ctx, 'starbucks', { mode: 'fascia', bg: '#14382c', accent: '#00704a', wPx: 384, hPx: 160, padX: 0.12, padY: 0.10 });
  const logoFamily    = mkOfficialLogoMat(ctx, 'familymart', { mode: 'fascia', bg: '#ffffff', accent: '#008c45', wPx: 384, hPx: 144, padX: 0.10, padY: 0.14 });
  const logoKopi      = mkOfficialLogoMat(ctx, 'kopi-kenangan', { mode: 'fascia', bg: '#1a1412', accent: '#c98842', invertDarkToWhite: true, wPx: 384, hPx: 144, padX: 0.10, padY: 0.14 });

  const uProps = ctx.stoneLM ? createJakartaUrbanProps(ctx) : null;
  const exTrees = (ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || []);
  const shrubs = (window.__EXTRA_SHRUBS = window.__EXTRA_SHRUBS || []);

  if (ctx.CUSTOM_NO_TREE_RECTS) {
    for (const r of SUDIRMAN_BENHIL_NO_TREE_RECTS) ctx.CUSTOM_NO_TREE_RECTS.push(r);
  }

  /* =========================================================================
     1) JAKARTA MORI TOWER PODIUM & SKY-GARDEN DECK (w1074441132, 27 m)
        + NE CURVED GLASS ROTUNDA WING (w1098419495, 36 m) — VERIFIED SV May 2025!
     ========================================================================= */
  addDet('w1074441132', ({ fid, cx, cz, ring }) => {
    const H = 26.8;
    const rf = rectFrameOf(ring, [1, -1]);
    const outerR = safeInset(ring, 0.15) || ring;
    const glassR = safeInset(ring, 0.55) || scaleR(ring, 0.96);

    /* Dark charcoal-silver vertical-finned 9-story podium shell (replaces generic brown apartment block!) */
    LMK.put(matAndesite, ext([ring], -0.15, 2.2), fid);
    LMK.put(matSbDark,   ext([glassR], 2.2, H - 0.8), fid);
    LMK.put(matSbMoriG,  ext([safeInset(ring, 0.42) || scaleR(ring, 0.97)], 2.4, 9.2), fid);
    for (let y = 9.4; y <= H - 1.2; y += 3.5) {
      LMK.put(matSbDark, ext([outerR], y, y + 0.52), fid);
    }
    /* Crisp vertical metallic louver fins + lush green vertical living-wall strips along Sudirman podium face (SV May 2025!) */
    for (const e of edges(outerR, 5.0)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outV = ((mx - cx) * e.fr.v[0] + (mz - cz) * e.fr.v[1] >= 0) ? 1 : -1;
      const nF = Math.max(2, Math.floor(e.l / 2.2));
      for (let k = 1; k < nF; k++) {
        const uPos = (k / nF) * e.l;
        const isMoss = e.l > 40.0 && (k % 9 === 3 || k % 9 === 4);
        LMK.put(isMoss ? matSbMoss : matSbSilver, box(e.fr, uPos, outV * 0.14, 2.4, isMoss ? 0.65 : 0.24, H - 3.0, isMoss ? 0.48 : 0.56), fid);
      }
    }
    /* Capped silver parapet + timber-and-garden podium rooftop sky terrace! */
    LMK.put(matSbSilver, hollowParapet(ring, H - 0.8, H + 1.15, 0.0, 1.35), fid);
    LMK.put(matSbRoof,   ext([safeInset(ring, 1.35) || scaleR(ring, 0.92)], H - 1.0, H - 0.15), fid);
    /* Warm teak terrace promenade & lush planter beds on the NE/N podium roof deck (clear of tower w1098419496!) */
    LMK.put(matSbTeak, box(rf, +rf.hL * 0.42, -rf.hW * 0.18, H - 0.12, 24.0, 0.22, 28.0), fid);
    for (const dv of [-9.0, 0, 9.0]) {
      LMK.put(matSbWhite, box(rf, +rf.hL * 0.42, -rf.hW * 0.18 + dv, H + 0.10, 16.0, 0.52, 2.4), fid);
      LMK.put(matSbLawn,  box(rf, +rf.hL * 0.42, -rf.hW * 0.18 + dv, H + 0.60, 15.2, 0.34, 1.9), fid);
    }
    /* Real 3D instanced rooftop trees on Jakarta Mori Podium sky-garden (yBase = 27.1 m) */
    const spPalem = resolveTreeSpeciesIndex('palem');
    const spKetap = resolveTreeSpeciesIndex('ketapang_tier');
    for (const [du, dv, sp] of [
      [rf.hL * 0.32, -rf.hW * 0.28, spPalem], [rf.hL * 0.52, -rf.hW * 0.28, spKetap],
      [rf.hL * 0.32, -rf.hW * 0.06, spKetap], [rf.hL * 0.52, -rf.hW * 0.06, spPalem],
    ]) {
      const [tx, tz] = rf.P(du, dv);
      exTrees.push([tx, tz, sp, 0.72, 0.3, 3, H + 0.35]);
    }
    /* Ground retail signage on Sudirman flank */
    mountLogoOnFrame(ctx, rf, rf.hL * 0.56, rf.hW + 0.24, 5.2, 4.6, 1.4, 0, logoStarbucks, { mat: matSbDark, depth: 0.20, fid });
    mountLogoOnFrame(ctx, rf, -rf.hL * 0.44, rf.hW + 0.24, 5.2, 4.4, 1.3, 0, logoFamily,   { mat: matSbWhite, depth: 0.20, fid });
  });

  addDet('w1098419495', ({ fid, cx, cz, ring }) => {
    const H = 36.0;
    const outerR = safeInset(ring, 0.10) || ring;
    const glassR = safeInset(ring, 0.28) || scaleR(ring, 0.97);
    /* Iconic curved bright silver-blue glass rotunda wing at NE corner of Jakarta Mori (SV May 2025!) */
    LMK.put(matSbMoriG,  ext([glassR], -0.15, H - 1.2), fid);
    /* Two bold horizontal brushed-silver architectural wrap bands (distinctive in May 2025 SV!) */
    LMK.put(matSbSilver, ext([ring], 26.2, 27.5), fid);
    LMK.put(matSbSilver, ext([ring], 31.2, 32.4), fid);
    for (let y = 5.0; y <= H - 2.0; y += 3.6) {
      LMK.put(matSbSilver, ext([outerR], y, y + 0.24), fid);
    }
    for (const e of edges(outerR, 2.2)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outV = ((mx - cx) * e.fr.v[0] + (mz - cz) * e.fr.v[1] >= 0) ? 1 : -1;
      LMK.put(matSbSilver, box(e.fr, e.l * 0.5, outV * 0.08, 0.0, 0.22, H - 0.8, 0.32), fid);
    }
    LMK.put(matSbSilver, hollowParapet(ring, H - 1.2, H + 0.95, 0.0, 1.15), fid);
    LMK.put(matSbRoof,   ext([safeInset(ring, 1.15) || scaleR(ring, 0.88)], H - 1.3, H - 0.35), fid);
    const rb = safeRoofBox(safeInset(ring, 1.4) || scaleR(ring, 0.85), { margin: 1.2, maxW: 16.0, maxD: 12.0 });
    if (rb && rb.pw >= 6.0 && rb.pd >= 4.0) {
      buildLouveredMepYard(LMK, ctx.LK, frame(rb.cx, rb.cz, rb.ang), { u: 0, v: 0, w: rb.pw * 0.72, d: rb.pd * 0.68, h: 2.2, yRoof: H - 0.35 },
        { pad: matSbRoof, screen: matSbSilver, dark: matSbDark, pipe: matSbWhite }, fid);
    }
  });

  /* =========================================================================
     2) SAMPOERNA STRATEGIC SQUARE NEOCLASSICAL ATRIUM PODIUM & GLASS DOME
        (w656271465 North Atrium + w484876016 South Atrium + w1386166561 Kantin)
        1:1 Photo & Satellite Verified: Cream-white neoclassical colonnade podium,
        THE REAL central ribbed glass dome skylight between the twin towers,
        curved arrival portico with 3D gold SAMPOERNA STRATEGIC SQUARE lettering!
     ========================================================================= */
  for (const [id, isNorthPodium] of [['w656271465', true], ['w484876016', false]]) {
    addDet(id, ({ fid, cx, cz, ring }) => {
      const H = 13.5;
      const outerR = safeInset(ring, 0.12) || ring;
      const glassR = safeInset(ring, 0.72) || scaleR(ring, 0.94);

      /* Classical cream-white stone colonnade podium with deeply recessed arched bronze glazing */
      LMK.put(matAndesite,  ext([ring], -0.15, 1.35), fid);
      LMK.put(matSbBronzeG, ext([glassR], 1.35, H - 1.8), fid);
      LMK.put(matSbCream,   ext([outerR], 6.4, 7.6), fid);
      LMK.put(matSbCream,   ext([ring], H - 2.1, H + 0.15), fid);
      /* Flush classical pilasters strictly along real curved perimeter edges */
      for (const e of edges(outerR, 3.0)) {
        const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
        const outV = ((mx - cx) * e.fr.v[0] + (mz - cz) * e.fr.v[1] >= 0) ? 1 : -1;
        const nP = Math.max(1, Math.floor(e.l / 4.2));
        for (let k = 0; k <= nP; k++) {
          const uPos = (k / nP) * e.l;
          if (e.l > 6.0 && (uPos < 0.6 || uPos > e.l - 0.6)) continue;
          LMK.put(matSbCream, box(e.fr, uPos, outV * 0.14, 1.35, 0.76, H - 1.5, 0.84), fid);
          LMK.put(matSbWhite, box(e.fr, uPos, outV * 0.18, H - 2.4, 1.05, 0.52, 1.05), fid); // classical capital
        }
      }
      /* Neoclassical balustraded cornice parapet + warm dark roof deck */
      LMK.put(matSbCream, hollowParapet(ring, H - 0.2, H + 1.35, 0.0, 1.25), fid);
      LMK.put(matSbWhite, hollowParapet(ring, H + 1.25, H + 1.62, 0.0, 1.42), fid);
      LMK.put(matSbRoof,  ext([safeInset(ring, 1.25) || scaleR(ring, 0.90)], H - 0.5, H + 0.22), fid);

      if (isNorthPodium) {
        /* THE REAL CENTRAL GLASS-RIBBED ATRIUM DOME SKYLIGHT between North & South Towers! */
        const dCx = -1029.5, dCz = 3678.5, rDome = 13.8;
        LMK.put(matSbCream,  cyl(dCx, dCz, H + 0.15, 2.2, rDome + 0.9, rDome + 1.2, 24), fid);
        LMK.put(matCyanGlass, new THREE.SphereGeometry(rDome, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.48).scale(1, 0.62, 1).translate(dCx, H + 2.1, dCz), fid);
        for (let k = 0; k < 8; k++) {
          const gRib = new THREE.TorusGeometry(rDome + 0.18, 0.22, 6, 20, Math.PI).rotateY((k / 8) * Math.PI).scale(1, 0.62, 1).translate(dCx, H + 2.1, dCz);
          LMK.put(w1Champ, (gRib.index ? gRib.toNonIndexed() : gRib), fid);
        }
        LMK.put(mat3dWarm, new THREE.TorusGeometry(rDome + 0.45, 0.20, 6, 28).rotateX(Math.PI * 0.5).translate(dCx, H + 2.35, dCz), fid);
        LMK.put(w1Champ,   cyl(dCx, dCz, H + 2.1 + rDome * 0.62, 2.8, 1.2, 1.6, 12), fid);
        /* 3D Gold SAMPOERNA STRATEGIC SQUARE Entrance Marquee facing NW onto Jl. Sudirman arrival lawn! */
        const fEnt = frame(-1031.0, 3646.5, -0.52);
        LMK.put(matSbDark,  box(fEnt, 0, -0.5, 8.2, 22.0, 2.1, 1.2), fid);
        LMK.put(mat3dGold,  box(fEnt, 0, -1.12, 10.1, 22.2, 0.18, 0.22), fid);
        const [txS, tzS] = fEnt.P(0, -1.15);
        put3DText(LMK, mat3dGold, 'SAMPOERNA STRATEGIC SQUARE', txS, 8.85, tzS, -fEnt.v[0], -fEnt.v[1], 0.72, 0.18, fid, 0.10, 0.08);
        mountLogoOnFrame(ctx, fEnt, 0, -1.18, 6.2, 9.6, 2.4, Math.PI, logoSampoerna, { mat: matSbDark, depth: 0.22, fid });
      }
    });
  }

  /* KANTIN SAMPOERNA STRATEGIC SQUARE (w1386166561 — VERIFIED SV May 2025 Jl. Garnisun 1!) */
  addDet('w1386166561', ({ fid, ring }) => {
    const H = 6.2;
    const rf = rectFrameOf(ring, [0, 1]);
    LMK.put(matAndesite,  ext([ring], -0.15, 0.6), fid);
    LMK.put(matSbWhite,   ext([safeInset(ring, 0.20) || ring], 0.6, H), fid);
    LMK.put(matSbBronzeG, ext([safeInset(ring, 0.45) || scaleR(ring, 0.96)], 1.4, 4.4), fid);
    /* Crisp corrugated-white sloped shed roof + signature yellow/blue accent mural wall facing Jl. Garnisun 1! */
    LMK.put(matSbWhite,  box(rf, 0, 0, H - 0.1, rf.L * 0.96, 1.6, rf.W * 0.92), fid);
    LMK.put(matSbSilver, box(rf, 0, 0, H + 1.45, rf.L * 0.98, 0.28, rf.W * 0.95), fid);
    LMK.put(matSbYellow, box(rf, -rf.hL * 0.28, -(rf.hW + 0.12), 2.8, 12.0, 2.6, 0.28), fid);
    LMK.put(matSbBlueAc, box(rf, -rf.hL * 0.28, -(rf.hW + 0.24), 3.4, 3.2, 1.4, 0.18), fid);
    /* Shaded front dining arcade canopy */
    LMK.put(matSbDark,   box(rf, 0, -(rf.hW + 2.2), 3.8, rf.L * 0.86, 0.35, 4.2), fid);
  });

  /* =========================================================================
     3) RDTX SQUARE (w484649877, 152 m — ex-Menara Standard Chartered, VERIFIED SV May 2025!)
        Sculpted angled taupe/sandstone 6F podium + dramatic faceted prismatic mirror-blue
        glass tower on exact w484649876 shaft anchor + orange-copper RDTX SQUARE monument!
     ========================================================================= */
  addDet('w484649877', ({ fid, ring }) => {
    const H = 152.0;
    const pf = rectFrameOf(ring, [1, 0]);
    const pShaft = REC?.p?.find((p) => p.id === 'w484649876');
    const shaftRing = pShaft?.r?.[0] ? ctx.orient(pShaft.r.map(ctx.pts2))[0] : scaleR(ring, 0.56);
    const sf = rectFrameOf(shaftRing, [1, 0]);
    const sL = Math.max(34, sf.L - 1.2), sW = Math.max(30, sf.W - 1.2);

    /* 1) Sculpted Slanted Warm-Taupe 6-Story Podium (y = -0.15..22.5 m, SV May 2025 Jl. Garnisun 1!) */
    LMK.put(matAndesite,  ext([ring], -0.15, 1.5), fid);
    LMK.put(matSbBronzeG, ext([safeInset(ring, 0.55) || scaleR(ring, 0.96)], 1.5, 9.0), fid);
    LMK.put(matSbTaupe,   ext([safeInset(ring, 0.18) || ring], 8.8, 22.0), fid);
    LMK.put(matSbSilver,  ext([ring], 14.8, 15.6), fid); // signature horizontal metallic reveal stripe across podium
    LMK.put(matSbSilver,  hollowParapet(ring, 21.8, 23.2, 0.0, 1.35), fid);
    LMK.put(matSbRoof,    ext([safeInset(ring, 1.35) || scaleR(ring, 0.92)], 21.6, 22.4), fid);
    /* Podium Roof Garden Terrace on West Wing (clear of tower shaft!) */
    LMK.put(matSbLawn,  box(pf, -pf.hL * 0.46, 0, 22.42, pf.L * 0.36, 0.24, pf.W * 0.72), fid);
    LMK.put(matSbTeak,  box(pf, -pf.hL * 0.46, 0, 22.64, pf.L * 0.22, 0.12, pf.W * 0.54), fid);
    /* Orange-Copper RDTX SQUARE Arrival Monument + Porte-Cochere facing Jl. Prof. Dr. Satrio (+u) */
    LMK.put(matSbSilver, box(pf, pf.hL + 3.6, 0, 5.4, 7.6, 0.58, 18.0), fid);
    LMK.put(matSbCopper, box(pf, pf.hL + 6.8, -10.5, -0.15, 1.25, 2.8, 9.6), fid);
    const [rxM, rzM] = pf.P(pf.hL + 7.46, -10.5);
    put3DText(LMK, mat3dWht, 'RDTX SQUARE', rxM, 1.45, rzM, pf.u[0], pf.u[1], 0.72, 0.16, fid, 0.12, 0.08);
    mountLogoOnFrame(ctx, pf, pf.hL + 0.22, 12.0, 4.6, 4.6, 1.4, Math.PI * 0.5, logoKopi, { mat: matSbDark, depth: 0.20, fid });

    /* 2) Iconic Faceted Prismatic Mirror-Blue Reflective Glass Tower (y = 22.4..152 m — 1:1 SV May 2025!) */
    /* Lower & mid slightly-canting faceted glass prism segments creating real crystalline bevel planes */
    LMK.put(matSbRdtxG, box(sf, 0, 0, 22.4, sL, 62.0, sW), fid);
    LMK.put(matSbRdtxG, box(sf, 0.6, -0.5, 84.4, sL - 1.2, 60.0, sW - 1.0), fid);
    /* Signature angled prism facet glass wing blades slicing the corners (matches SV May 2025 & photo!) */
    for (const [su, sv, tilt] of [[1, 1, 0.055], [-1, -1, -0.055]]) {
      const gFacet = new THREE.BoxGeometry(sL * 0.48, 122.0, 2.2);
      gFacet.rotateZ(tilt);
      gFacet.rotateY(sf.ry + su * 0.14);
      const [fx, fz] = sf.P(su * sL * 0.26, sv * (sW * 0.48));
      gFacet.translate(fx, 83.4, fz);
      LMK.put(matSbRdtxG, gFacet.index ? gFacet.toNonIndexed() : gFacet, fid);
    }
    /* Crisp horizontal floor mullions & subtle silver corner bevel strips */
    for (let y = 26.5; y <= 142.0; y += 4.1) {
      const shrink = y > 84.4 ? 1.0 : 0.0;
      LMK.put(matSbSilver, box(sf, y > 84.4 ? 0.6 : 0, y > 84.4 ? -0.5 : 0, y, sL - shrink + 0.28, 0.28, sW - shrink + 0.28), fid);
    }
    /* Diagonal Slanted Glass & Silver Crown Parapet (144.4..152 m) + Screened Rooftop MEP + 3D RDTX */
    LMK.put(matSbRdtxG,  box(sf, 0.6, -0.5, 144.4, sL - 1.2, 6.2, sW - 1.0), fid);
    LMK.put(matSbSilver, box(sf, 0.6, -0.5, 150.4, sL - 0.8, 1.35, sW - 0.6), fid);
    LMK.put(matSbRoof,   box(sf, 0.6, -0.5, 149.2, sL - 4.4, 0.95, sW - 4.2), fid);
    buildLouveredMepYard(LMK, ctx.LK, sf, { u: 0.6, v: -0.5, w: sL * 0.56, d: sW * 0.52, h: 3.4, yRoof: 150.15 },
      { pad: matSbRoof, screen: matSbSilver, dark: matSbDark, pipe: matSbWhite }, fid);
    for (const [su, nx, nz] of [[1, sf.u[0], sf.u[1]], [-1, -sf.u[0], -sf.u[1]]]) {
      const [txR, tzR] = sf.P(0.6 + su * (sL * 0.5 - 0.4), -0.5);
      put3DText(LMK, mat3dCop, 'RDTX', txR, 145.6, tzR, nx, nz, 3.6, 0.48, fid, 0.14, 0.14);
    }
  });

  /* =========================================================================
     4) WISMA INTILAND FOLDED TROPICAL ATRIUM PODIUM (w498979312, 16 m)
        & WEST LOUVERED OFFICE/PARKING ANNEX (w122152136, 27 m)
     ========================================================================= */
  addDet('w498979312', ({ fid, ring }) => {
    const outerR = safeInset(ring, 0.12) || ring;
    const midR   = safeInset(ring, 0.85) || scaleR(ring, 0.94);
    const glassR = safeInset(ring, 1.50) || scaleR(ring, 0.90);
    LMK.put(matAndesite,  ext([ring], -0.15, 1.2), fid);
    LMK.put(matSbBronzeG, ext([glassR], 1.2, 14.2), fid);
    /* Paul Rudolph stacked cantilevered white overhanging eaves with green tropical terrace strips! */
    for (const [y0, h, rUse] of [[4.2, 1.35, outerR], [8.8, 1.35, outerR], [13.4, 1.45, midR]]) {
      LMK.put(matSbWhite, ext([rUse], y0, y0 + h), fid);
      LMK.put(matSbLawn,  ext([safeInset(rUse, 0.65) || scaleR(rUse, 0.95)], y0 + h - 0.05, y0 + h + 0.62), fid);
    }
    LMK.put(matSbWhite, hollowParapet(ring, 14.6, 16.0, 0.0, 1.35), fid);
    LMK.put(matSbRoof,  ext([safeInset(ring, 1.35) || scaleR(ring, 0.90)], 14.4, 15.2), fid);
  });

  addDet('w122152136', ({ fid, ring }) => {
    const H = 27.0;
    const rf = rectFrameOf(ring, [1, 0]);
    LMK.put(matAndesite,  ext([ring], -0.15, 1.2), fid);
    LMK.put(matSbBronzeG, ext([safeInset(ring, 0.85) || scaleR(ring, 0.94)], 1.2, H - 1.2), fid);
    for (let y = 3.6; y <= H - 1.6; y += 3.5) {
      LMK.put(matSbWhite, ext([safeInset(ring, 0.14) || ring], y, y + 1.32), fid);
    }
    LMK.put(matSbWhite, hollowParapet(ring, H - 1.2, H + 1.15, 0.0, 1.25), fid);
    LMK.put(matSbRoof,  ext([safeInset(ring, 1.25) || scaleR(ring, 0.90)], H - 1.2, H - 0.25), fid);
    buildLouveredMepYard(LMK, ctx.LK, rf, { u: 0, v: 0, w: Math.max(8, rf.L * 0.48), d: Math.max(6, rf.W * 0.45), h: 2.2, yRoof: H - 0.25 },
      { pad: matSbRoof, screen: matSbWhite, dark: matSbDark, pipe: matSbSilver }, fid);
  });

  /* =========================================================================
     5) SUDIRMAN SUITES APARTMENT (w484873756, 108 m — 35F Residential Tower + Rooftop Pool Deck!)
        & WISMA ANZ SUDIRMAN (w120827475, 100 m — Corporate Silver/Navy Curtain Wall!)
     ========================================================================= */
  addDet('w484873756', ({ fid, cx, cz, ring }) => {
    const H = 108.0;
    const rf = rectFrameOf(ring, [1, -1]);
    const outerR = safeInset(ring, 0.12) || ring;
    const glassR = safeInset(ring, 0.95) || scaleR(ring, 0.93);
    /* Ground retail podium + double-height entrance canopy */
    LMK.put(matAndesite,  ext([ring], -0.15, 1.5), fid);
    LMK.put(matSbDark,    ext([outerR], 1.5, 11.5), fid);
    LMK.put(matSbBronzeG, ext([safeInset(ring, 0.45) || scaleR(ring, 0.96)], 2.2, 10.2), fid);
    LMK.put(matSbSilver,  box(rf, 0, rf.hW + 3.4, 4.8, 16.0, 0.55, 6.8), fid);
    /* Stacked residential balconies with warm cream slabs & charcoal vertical frames */
    LMK.put(matSbBronzeG, ext([glassR], 11.5, H - 3.6), fid);
    for (let y = 14.5; y <= H - 4.2; y += 3.2) {
      LMK.put(matSbCream, ext([outerR], y, y + 0.58), fid);
    }
    for (const e of edges(outerR, 6.0)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outV = ((mx - cx) * e.fr.v[0] + (mz - cz) * e.fr.v[1] >= 0) ? 1 : -1;
      const nP = Math.max(3, Math.floor(e.l / 5.2));
      for (let k = 0; k <= nP; k++) {
        LMK.put(matSbDark, box(e.fr, (k / nP) * e.l, outV * 0.08, 11.5, 0.54, H - 14.5, 0.85), fid);
      }
    }
    /* Crown parapet + Rooftop Sky-Pool Deck, Timber Lounger Pergola & Screened MEP! */
    LMK.put(matSbDark,  hollowParapet(ring, H - 3.6, H + 1.1, 0.0, 1.45), fid);
    LMK.put(matSbRoof,  ext([safeInset(ring, 1.45) || scaleR(ring, 0.88)], H - 1.6, H - 0.5), fid);
    LMK.put(matSbTeak,  box(rf, 0, +4.0, H - 0.48, rf.L * 0.62, 0.24, rf.W * 0.40), fid);
    LMK.put(matSbWhite, box(rf, 0, +4.5, H - 0.24, 15.2, 0.35, 7.2), fid);
    LMK.put(matSbWater, box(rf, 0, +4.5, H - 0.14, 13.8, 0.28, 5.8), fid);
    LMK.put(matSbWhite, box(rf, -9.5, +4.5, H + 2.4, 5.4, 0.28, 7.6), fid); // poolside shade pergola
    buildLouveredMepYard(LMK, ctx.LK, rf, { u: 0, v: -rf.hW * 0.34, w: rf.L * 0.52, d: 9.0, h: 3.0, yRoof: H - 0.5 },
      { pad: matSbRoof, screen: matSbDark, dark: matSbDark, pipe: matSbSilver }, fid);
    put3DTextOnRing(LMK, edges, mat3dWht, 'SUDIRMAN SUITES', outerR, cx, cz, 0.65, 0.76, H - 2.6, 1.65, 0.32, fid, { wallOff: 0.16, embed: 0.18, track: 0.12 });
  });

  addDet('w120827475', ({ fid, cx, cz, ring }) => {
    const H = 100.0;
    const rf = rectFrameOf(ring, [1, -1]);
    const outerR = safeInset(ring, 0.12) || ring;
    const glassR = safeInset(ring, 0.45) || scaleR(ring, 0.96);
    LMK.put(matAndesite, ext([ring], -0.15, 1.5), fid);
    LMK.put(matSbDark,   ext([outerR], 1.5, 11.5), fid);
    LMK.put(matSbAnzG,   ext([glassR], 2.5, H - 3.6), fid);
    for (let y = 14.5; y <= H - 4.0; y += 3.9) {
      LMK.put(matSbSilver, ext([outerR], y, y + 0.44), fid);
    }
    for (const e of edges(outerR, 6.0)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outV = ((mx - cx) * e.fr.v[0] + (mz - cz) * e.fr.v[1] >= 0) ? 1 : -1;
      const nM = Math.max(3, Math.floor(e.l / 5.4));
      for (let k = 1; k < nM; k++) {
        LMK.put(matSbSilver, box(e.fr, (k / nM) * e.l, outV * 0.10, 11.5, 0.34, H - 15.0, 0.46), fid);
      }
    }
    LMK.put(matSbSilver, hollowParapet(ring, H - 3.6, H + 1.4, 0.0, 1.55), fid);
    LMK.put(matSbRoof,   ext([safeInset(ring, 1.55) || scaleR(ring, 0.88)], H - 1.6, H - 0.5), fid);
    buildLouveredMepYard(LMK, ctx.LK, rf, { u: 0, v: 0, w: rf.L * 0.54, d: rf.W * 0.48, h: 3.2, yRoof: H - 0.5 },
      { pad: matSbRoof, screen: matSbSilver, dark: matSbDark, pipe: matSbWhite }, fid);
    buildBmuAndRoofSafety(LMK, ctx.LK, ring, H - 0.5, { inset: 2.2, withCrane: true, withBeacons: true, beaconH: 2.8 },
      { steel: matSbSilver, dark: matSbDark }, fid);
    put3DTextOnRing(LMK, edges, mat3dBlu, 'WISMA ANZ', outerR, cx, cz, 0.62, 0.78, H - 2.4, 2.2, 0.38, fid, { wallOff: 0.16, embed: 0.20, track: 0.12 });
  });

  /* =========================================================================
     6) MASJID JAMI' HIDAYATULLAH (w157347175 — Traditional 2-Tier Betawi/Java Pitched Roof Mosque + Minaret!)
        + MULTI-LEVEL PARKING EAST OF SAMPOERNA (w124164164)
        + PASAR BENDUNGAN HILIR (w484874671) + SATRIO COMMERCIAL WINGS (w484876585, w484876032)
     ========================================================================= */
  addDet('w157347175', ({ fid, cx, cz, ring, o }) => {
    const H = 8.4;
    const rf = rectFrameOf(ring, [1, 0]);
    LMK.put(matSbGranite, ext([ring], -0.15, 0.85), fid);
    LMK.put(matSbCream,   ext([safeInset(ring, 0.25) || ring], 0.85, H), fid);
    LMK.put(matSbBronzeG, ext([safeInset(ring, 0.90) || scaleR(ring, 0.92)], 1.6, H - 1.2), fid);
    for (const e of edges(ring, 5.0)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outV = ((mx - cx) * e.fr.v[0] + (mz - cz) * e.fr.v[1] >= 0) ? 1 : -1;
      const nP = Math.max(2, Math.floor(e.l / 4.2));
      for (let k = 0; k <= nP; k++) {
        LMK.put(matSbWhite, box(e.fr, (k / nP) * e.l, outV * 0.10, 0.85, 0.56, H - 0.85, 0.64), fid);
      }
    }
    /* Traditional 2-Tier Terracotta Javanese Tajug/Limasan Roof + Golden Mustaka Finial (VERIFIED Sat 2026!) */
    LMK.put(matSbWhite, ext([ring], H - 0.4, H + 0.35), fid);
    LMK.put(matSbTerra, polyLimasan(ring, H + 0.30, 4.4, 0.50, Math.min(6.0, Math.min(o.L, o.W) * 0.24), 4), fid);
    const rTop = Math.min(rf.L, rf.W) * 0.26;
    LMK.put(matSbWhite, box(rf, 0, 0, H + 4.0, rTop * 1.6, 1.8, rTop * 1.6), fid);
    const gTajug = new THREE.ConeGeometry(rTop * 1.45, 4.6, 4);
    gTajug.rotateY(rf.ry + Math.PI * 0.25);
    gTajug.translate(cx, H + 5.8 + 2.3, cz);
    LMK.put(matSbTerra, gTajug.index ? gTajug.toNonIndexed() : gTajug, fid);
    LMK.put(w1Champ, cyl(cx, cz, H + 10.3, 2.2, 0.08, 0.22, 8), fid);
    /* Slender White Corner Minaret + Balcony + Golden Crescent Cap (strictly inside courtyard!) */
    const [mnX, mnZ] = rf.P(-rf.hL * 0.42, -rf.hW * 0.42);
    LMK.put(matSbWhite, cyl(mnX, mnZ, -0.15, 22.5, 1.45, 1.85, 10), fid);
    LMK.put(matSbCream, cyl(mnX, mnZ, 17.8, 0.85, 2.2, 2.0, 12), fid);
    LMK.put(w1Champ,    new THREE.SphereGeometry(1.55, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55).translate(mnX, 22.4, mnZ), fid);
    LMK.put(spireM,     cyl(mnX, mnZ, 23.9, 2.4, 0.06, 0.14, 6), fid);
  });

  /* MULTI-LEVEL PARKING DECK EAST OF SAMPOERNA / SATRIO (w124164164 — kills bare black striped roof on Image 3 right!) */
  addDet('w124164164', ({ fid, ring }) => {
    const H = 14.0;
    const rf = rectFrameOf(ring, [1, 0]);
    LMK.put(matSbDark,  ext([safeInset(ring, 0.90) || scaleR(ring, 0.94)], -0.15, H - 0.5), fid);
    LMK.put(matSbWhite, ext([safeInset(ring, 0.14) || ring], -0.15, 2.0), fid);
    for (let y = 3.2; y <= H - 1.2; y += 3.4) {
      LMK.put(matSbCream, ext([safeInset(ring, 0.12) || ring], y, y + 1.35), fid);
    }
    LMK.put(matSbCream, hollowParapet(ring, H - 0.7, H + 1.25, 0.0, 0.95), fid);
    LMK.put(matSbAsphalt, ext([safeInset(ring, 0.95) || scaleR(ring, 0.92)], H - 0.9, H - 0.10), fid);
    /* Organized open-air rooftop car bays, central dividers, ramp hood, parked cars & light poles! */
    LMK.put(matSbSilver, box(rf, -rf.hL * 0.34, 0, H - 0.10, 12.5, 2.8, 6.2), fid);
    const dU = Math.max(22, rf.L - 18), dV = Math.max(20, rf.W - 18);
    for (const rv of [-dV * 0.25, dV * 0.25]) {
      LMK.put(matSbCream, box(rf, 0, rv, H - 0.08, dU * 0.74, 0.12, 0.85), fid);
      for (let u = -dU * 0.32; u <= dU * 0.32; u += 4.6) {
        LMK.put(matSbWhite, box(rf, u, rv + 2.3, H - 0.08, 0.15, 0.04, 4.1), fid);
        const hVal = Math.abs(Math.sin(u * 1.19 + rv * 0.87));
        if (hVal > 0.38) {
          const cMat = hVal > 0.78 ? matSbWhite : hVal > 0.58 ? matSbSilver : matSbDark;
          LMK.put(cMat, box(rf, u + 2.1, rv + 2.4, H - 0.05, 1.85, 1.32, 4.0), fid);
        }
      }
      for (const lu of [-dU * 0.26, dU * 0.26]) {
        LMK.put(matSbSilver, cyl(...rf.P(lu, rv), H - 0.05, 4.8, 0.09, 0.12, 6), fid);
        LMK.put(mat3dWarm,   box(rf, lu, rv, H + 4.65, 1.5, 0.16, 0.30), fid);
      }
    }
  });

  /* PASAR BENDUNGAN HILIR (w484874671 — Traditional Jakarta Market Complex with Clerestory Ventilation Monitors!) */
  addDet('w484874671', ({ fid, ring }) => {
    const H = 10.5;
    const rf = rectFrameOf(ring, [1, -1]);
    LMK.put(matAndesite,  ext([ring], -0.15, 0.8), fid);
    LMK.put(matSbCream,   ext([safeInset(ring, 0.15) || ring], 0.8, H - 0.6), fid);
    LMK.put(matSbBronzeG, ext([safeInset(ring, 0.65) || scaleR(ring, 0.94)], 1.6, 4.2), fid);
    LMK.put(matSbTerra,   box(rf, 0, rf.hW + 1.2, 4.2, rf.L * 0.86, 0.38, 2.6), fid); // market storefront awning
    LMK.put(matSbCream,   hollowParapet(ring, H - 0.8, H + 0.95, 0.0, 1.1), fid);
    LMK.put(matSbSilver,  ext([safeInset(ring, 1.1) || scaleR(ring, 0.92)], H - 0.9, H - 0.15), fid);
    /* Raised twin ventilated clerestory gable roof monitors */
    for (const dv of [-rf.W * 0.18, rf.W * 0.18]) {
      LMK.put(matSbDark,   box(rf, 0, dv, H - 0.15, rf.L * 0.72, 1.6, 5.2), fid);
      LMK.put(matSbSilver, box(rf, 0, dv, H + 1.45, rf.L * 0.76, 0.35, 6.2), fid);
    }
    const [bxP, bzP] = rf.P(0, rf.hW + 2.55);
    put3DText(LMK, mat3dWht, 'PASAR BENHIL', bxP, 4.65, bzP, rf.v[0], rf.v[1], 0.82, 0.18, fid, 0.14, 0.08);
  });

  for (const id of ['w484876585', 'w484876032']) {
    addDet(id, ({ fid, ring }) => {
      const H = 14.0;
      const rf = rectFrameOf(ring, [1, 0]);
      LMK.put(matAndesite,  ext([ring], -0.15, 1.0), fid);
      LMK.put(matSbBronzeG, ext([safeInset(ring, 0.55) || scaleR(ring, 0.94)], 1.0, H - 1.2), fid);
      for (let y = 4.2; y <= H - 1.5; y += 3.5) {
        LMK.put(matSbCream, ext([safeInset(ring, 0.12) || ring], y, y + 0.92), fid);
      }
      LMK.put(matSbCream, hollowParapet(ring, H - 1.2, H + 0.95, 0.0, 1.15), fid);
      LMK.put(matSbRoof,  ext([safeInset(ring, 1.15) || scaleR(ring, 0.90)], H - 1.2, H - 0.3), fid);
      buildLouveredMepYard(LMK, ctx.LK, rf, { u: 0, v: 0, w: Math.max(6, rf.L * 0.45), d: Math.max(5, rf.W * 0.45), h: 2.0, yRoof: H - 0.3 },
        { pad: matSbRoof, screen: matSbSilver, dark: matSbDark, pipe: matSbWhite }, fid);
    });
  }

  /* =========================================================================
     7) COMPLETE URBAN ENVIRONMENTAL & RIPARIAN LANDSCAPE PACKAGE
        - Sampoerna Strategic Square Grand Circular Park Lawn, Classical Fountain
          Roundabout, Kopi SSS White Tensile Pavilion & Neoclassical Fence Pillars
        - Karet / Kali Krukut / MRT Bendungan Hilir Riparian Park, Sheet-Pile
          Embankments, Batik Granite Promenade & Intiland Tropical Garden Plaza
          (COMPLETELY ERADICATING THE MUDDY EMPTY VOID IN IMAGE 2!)
        - BRILiaN Park, Plaza Sentral / SPKLU Voltron Parking Courtyard,
          Sudirman Bus Shelter & Jl. Garnisun 1 Bridge Parapets
     ========================================================================= */
  {
    const fidEnv = addFeat('m', { id: 'sudirman_benhil_env', n: 'Koridor Taman Sudirman · Kali Krukut · Plaza Sampoerna & Benhil', t: 'park', h: 5 }, [-1140, 3550], 14);

    /* Helper: place road-safe ground slab/element only when completely clear of drive roads */
    const safePut = (mat, geo, x, z, pad = 1.6) => {
      if (!hitsDriveRoad(x, z, pad)) LMK.put(mat, geo, fidEnv);
    };

    /* --- A) SAMPOERNA STRATEGIC SQUARE GRAND CIRCULAR PARK LAWN, FOUNTAIN ROUNDABOUT & KOPI SSS PAVILION --- */
    /* Raised sculpted emerald park lawn clearing base terrain cleanly (y = 0.02..0.48 m, verified off Jl. Sudirman & Satrio!) */
    const sLawn = [[-1012, 3592, 24.0], [-984, 3616, 22.0], [-986, 3644, 18.0], [-1056, 3616, 15.0]];
    for (const [lx, lz, lr] of sLawn) {
      if (!hitsDriveRoad(lx, lz, 2.0)) {
        LMK.put(matSbGranite, cyl(lx, lz, 0.0, 0.46, lr + 0.9, lr + 1.1, 24), fidEnv);
        LMK.put(matSbLawn,    cyl(lx, lz, 0.08, 0.42, lr, lr + 0.2, 24), fidEnv);
      }
    }
    /* Sweeping radial curved granite footpaths across Sampoerna Park Lawn */
    const fSampP = frame(-1016, 3612, -0.52);
    for (const angOff of [0, 0.72, -0.68]) {
      const fp = frame(-1016, 3612, -0.52 + angOff);
      for (let du = -22; du <= 22; du += 5.5) {
        const [px, pz] = fp.P(du, 0);
        safePut(matSbGranite, box(fp, du, 0, 0.46, 5.2, 0.12, 3.2), px, pz, 2.2);
      }
    }
    /* Classical Circular Arrival Fountain Roundabout (-1032, 3638, VERIFIED Sat 2026 & Photos!) */
    const fX = -1032.0, fZ = 3638.0;
    if (!hitsDriveRoad(fX, fZ, 1.0)) {
      LMK.put(matSbGranite, cyl(fX, fZ, 0.0, 0.56, 13.4, 13.8, 28), fidEnv);
      LMK.put(matSbCream,   cyl(fX, fZ, 0.56, 0.72, 9.6, 10.0, 28), fidEnv);
      LMK.put(matSbWater,   cyl(fX, fZ, 0.96, 0.38, 8.6, 8.6, 24), fidEnv);
      LMK.put(matSbCream,   cyl(fX, fZ, 1.25, 1.65, 3.4, 4.0, 18), fidEnv);
      LMK.put(matSbCream,   cyl(fX, fZ, 2.85, 1.15, 1.5, 2.2, 16), fidEnv);
      LMK.put(matSbWhite,   cyl(fX, fZ, 3.95, 2.20, 0.16, 0.34, 8), fidEnv); // central water jet plume
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        LMK.put(matSbWhite, cyl(fX + Math.cos(a) * 5.2, fZ + Math.sin(a) * 5.2, 1.30, 1.85, 0.12, 0.24, 6), fidEnv);
        LMK.put(mat3dWarm,  cyl(fX + Math.cos(a) * 11.4, fZ + Math.sin(a) * 11.4, 0.56, 1.15, 0.18, 0.22, 8), fidEnv);
      }
      registerParcelExclusion(ctx, [fX - 14, fZ - 14, fX + 14, fZ + 14]);
    }
    /* Kopi SSS White Arched Tensile Garden Pavilion (-1024, 3592, VERIFIED Sat 2026!) */
    const fKopi = frame(-1024.0, 3592.0, -0.52);
    if (!hitsDriveRoad(-1024.0, 3592.0, 2.2)) {
      LMK.put(matSbGranite, box(fKopi, 0, 0, 0.0, 20.0, 0.56, 14.0), fidEnv);
      LMK.put(matSbTeak,    box(fKopi, 0, 0, 0.54, 17.5, 0.12, 11.5), fidEnv);
      for (const [su, sv] of [[-7.8, -4.8], [7.8, -4.8], [-7.8, 4.8], [7.8, 4.8]]) {
        LMK.put(matSbSilver, cyl(...fKopi.P(su, sv), 0.56, 4.4, 0.18, 0.22, 8), fidEnv);
      }
      const gTensile = new THREE.CylinderGeometry(7.2, 7.2, 18.6, 16, 1, false, 0, Math.PI);
      gTensile.rotateZ(Math.PI * 0.5);
      gTensile.scale(1, 0.34, 1);
      gTensile.rotateY(fKopi.ry);
      gTensile.translate(-1024.0, 4.85, 3592.0);
      LMK.put(matSbWhite, (gTensile.index ? gTensile.toNonIndexed() : gTensile), fidEnv);
      LMK.put(matSbDark,  box(fKopi, -4.5, 0, 0.66, 4.8, 2.6, 3.2), fidEnv); // espresso bar kiosk
      for (const du of [1.5, 5.5]) for (const dv of [-2.6, 2.6]) {
        LMK.put(matSbTeak,  cyl(...fKopi.P(du, dv), 0.66, 0.78, 0.72, 0.72, 10), fidEnv);
        LMK.put(matSbWhite, cyl(...fKopi.P(du, dv), 1.44, 1.45, 0.05, 0.05, 6), fidEnv);
        LMK.put(matSbCream, cyl(...fKopi.P(du, dv), 2.75, 0.45, 0.12, 1.45, 10), fidEnv);
      }
    }
    /* Signature Neoclassical White Square Fence Pillars along Jl. Masjid Hidayatullah (SV May 2025!) */
    for (let t = 0; t <= 10; t++) {
      const px = -1086.0 - t * 2.2, pz = 3654.0 + t * 5.2;
      if (!hitsDriveRoad(px, pz, 1.4)) {
        const fPil = frame(px, pz, 0.38);
        LMK.put(matSbCream, box(fPil, 0, 0, -0.15, 0.85, 2.45, 0.85), fidEnv);
        LMK.put(matSbWhite, box(fPil, 0, 0, 2.30, 1.05, 0.24, 1.05), fidEnv);
        LMK.put(mat3dWarm,  box(fPil, 0, 0, 2.54, 0.38, 0.42, 0.38), fidEnv);
        if (t < 10) {
          LMK.put(matSbDark, box(fPil, 0, 2.8, 0.65, 0.12, 1.35, 4.6), fidEnv);
        }
      }
    }

    /* --- B) KARET / KALI KRUKUT / MRT BENDUNGAN HILIR RIPARIAN PARK & INTILAND TROPICAL GARDEN ---
       COMPLETELY TRANSFORMS THE GIANT MUDDY EMPTY VOID (x: -1290..-1040, z: 3390..3590) INTO
       VERIFIED KALI KRUKUT SHEET-PILE EMBANKMENTS, LUSH URBAN FOREST LAWNS & BATIK GRANITE PROMENADES! */
    const krukutPts = [
      [-1322.0, 3374.0], [-1284.0, 3419.0], [-1268.0, 3442.0], [-1250.5, 3461.0],
      [-1235.5, 3482.5], [-1216.0, 3508.5], [-1202.5, 3528.0], [-1196.5, 3539.5],
      [-1193.5, 3546.0], [-1170.0, 3606.5], [-1166.5, 3620.5], [-1163.0, 3657.5],
      [-1153.5, 3695.0], [-1151.0, 3740.5], [-1142.5, 3761.0], [-1117.5, 3791.5],
      [-1100.5, 3808.5], [-1096.5, 3830.0],
    ];
    for (let i = 0; i < krukutPts.length - 1; i++) {
      const a = krukutPts[i], b = krukutPts[i + 1];
      const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
      if (len < 3.0) continue;
      const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5;
      const fSeg = frame(mx, mz, Math.atan2(dz, dx));
      const canalHalf = mz < 3545 ? 11.5 : 8.2;
      for (const sd of [-1, 1]) {
        const [bx, bz] = fSeg.P(0, sd * canalHalf);
        if (!hitsDriveRoad(bx, bz, 1.8)) {
          LMK.put(matSbGranite, box(fSeg, 0, sd * canalHalf, -0.35, len + 0.6, 1.05, 1.35), fidEnv); // sheet-pile concrete parapet wall
          LMK.put(matSbDark,    box(fSeg, 0, sd * (canalHalf + 0.15), 0.70, len, 0.92, 0.14), fidEnv); // riverbank steel safety rail
          const [wx, wz] = fSeg.P(0, sd * (canalHalf + 2.4));
          if (!hitsDriveRoad(wx, wz, 2.0)) {
            LMK.put(matSbGranite, box(fSeg, 0, sd * (canalHalf + 2.4), 0.0, len + 0.4, 0.50, 3.2), fidEnv); // riverside inspection walkway
          }
        }
      }
    }

    /* Sculpted Elevated Emerald Urban Park Terraces + Batik-Patterned Granite Promenades filling Karet / Intiland / Benhil Void! */
    const parkPatches = [
      /* [cx, cz, ang, w, d, withBatikPath] */
      [-1174, 3452, -0.66, 56.0, 34.0, true],  // Main Central Karet-Sudirman Urban Forest Lawn
      [-1128, 3492, -0.66, 48.0, 28.0, true],  // MRT Bendungan Hilir & Sudirman Green Forecourt
      [-1226, 3466, -0.66, 34.0, 24.0, false], // West Kali Krukut Riparian Meadow
      [-1096, 3448, -0.66, 36.0, 24.0, true],  // Intiland Tropical Flagpole Garden Plaza
      [-1124, 3578, -0.66, 38.0, 26.0, true],  // SE Sudirman-Sampoerna Green Buffer & Promenade
      [-1158, 3638, -0.66, 26.0, 22.0, false], // South Kali Krukut Riparian Buffer near Masjid
      [-1516, 3674, -0.66, 34.0, 26.0, true],  // BRILiaN Park Lawn (west of BRI II / Parkir BRI!)
    ];
    for (const [px, pz, pa, pw, pd, hasPath] of parkPatches) {
      const fp = frame(px, pz, pa);
      /* Tile into road-safe sub-blocks so ZERO edge ever bleeds onto Sudirman/Mas Mansyur/Benhil! */
      const nx = Math.max(2, Math.round(pw / 14)), nz = Math.max(2, Math.round(pd / 12));
      const cw = pw / nx, cd = pd / nz;
      for (let ix = 0; ix < nx; ix++) {
        for (let iz = 0; iz < nz; iz++) {
          const du = ((ix + 0.5) / nx - 0.5) * pw;
          const dv = ((iz + 0.5) / nz - 0.5) * pd;
          const [bx, bz] = fp.P(du, dv);
          if (hitsDriveRoad(bx, bz, 2.4)) continue;
          const isPathStrip = hasPath && (Math.abs(dv) < 3.8 || Math.abs(du) < 3.4);
          LMK.put(isPathStrip ? matSbGranite : matSbLawn, box(fp, du, dv, 0.0, cw + 0.35, isPathStrip ? 0.52 : 0.46, cd + 0.35), fidEnv);
          /* Batik-inspired dark-granite woven accent pavers along main pedestrian spine (SV May 2025!) */
          if (isPathStrip && (ix + iz) % 2 === 0) {
            LMK.put(matSbDark, box(fp, du, dv, 0.52, cw * 0.44, 0.04, cd * 0.44), fidEnv);
          }
          /* Raised stone planter beds, teak park benches & warm bollard lamps */
          if (!isPathStrip && (ix + iz) % 2 === 1) {
            LMK.put(matSbCream, box(fp, du, dv, 0.46, cw * 0.46, 0.42, cd * 0.36), fidEnv);
            LMK.put(matSbMoss,  box(fp, du, dv, 0.86, cw * 0.40, 0.34, cd * 0.30), fidEnv);
          } else if (isPathStrip && ix % 2 === 0) {
            LMK.put(matSbTeak,   box(fp, du, dv + 1.8, 0.52, 2.4, 0.48, 0.65), fidEnv);
            LMK.put(matSbSilver, cyl(...fp.P(du + 2.2, dv - 1.8), 0.52, 3.8, 0.08, 0.11, 6), fidEnv);
            LMK.put(mat3dWarm,   box(fp, du + 2.2, dv - 1.8, 4.25, 0.65, 0.22, 0.32), fidEnv);
          }
        }
      }
    }

    /* Intiland Ceremonial 3-Flagpole Plaza (-1088, 3454, VERIFIED Photos!) */
    const fInt = frame(-1088.0, 3454.0, -0.66);
    if (!hitsDriveRoad(-1088.0, 3454.0, 2.0)) {
      LMK.put(matSbGranite, box(fInt, 0, 0, 0.0, 14.0, 0.56, 6.0), fidEnv);
      for (const du of [-4.2, 0, 4.2]) {
        LMK.put(spireM, cyl(...fInt.P(du, 0), 0.56, 11.5, 0.06, 0.11, 6), fidEnv);
        LMK.put(matSbTerra, box(fInt, du + 0.9, 0, 10.6, 1.8, 0.62, 0.08), fidEnv);
        LMK.put(matSbWhite, box(fInt, du + 0.9, 0, 10.0, 1.8, 0.62, 0.08), fidEnv);
      }
    }

    /* Sleek Curved Silver Jl. Sudirman Modern Bus Shelter in front of Jakarta Mori / Sudirman Suites (SV May 2025!) */
    const fBus = frame(-1276.0, 3592.0, -0.66);
    if (!hitsDriveRoad(-1276.0, 3592.0, 1.6)) {
      LMK.put(matSbGranite, box(fBus, 0, 0, 0.0, 12.0, 0.36, 3.8), fidEnv);
      LMK.put(matSbSilver,  box(fBus, 0, 0, 2.85, 11.4, 0.28, 3.2), fidEnv);
      LMK.put(matSbMoriG,   box(fBus, 0, -1.35, 0.36, 10.6, 2.48, 0.14), fidEnv);
      LMK.put(matSbTeak,    box(fBus, 0, -0.55, 0.36, 6.8, 0.48, 0.55), fidEnv);
      for (const du of [-5.2, 0, 5.2]) LMK.put(matSbSilver, cyl(...fBus.P(du, -1.25), 0.36, 2.55, 0.09, 0.09, 6), fidEnv);
    }

    /* --- C) PLAZA SENTRAL / AIA CENTRAL ORGANIZED PARKING & SPKLU VOLTRON EV CANOPY (-1178, 3778, VERIFIED Sat 2026!) --- */
    const fPark = frame(-1178.0, 3778.0, -0.66);
    if (!hitsDriveRoad(-1178.0, 3778.0, 2.0)) {
      LMK.put(matSbAsphalt, box(fPark, 0, 0, 0.0, 34.0, 0.44, 24.0), fidEnv);
      LMK.put(matSbGranite, box(fPark, 0, -12.2, 0.0, 35.0, 0.54, 0.9), fidEnv);
      LMK.put(matSbGranite, box(fPark, 0, +12.2, 0.0, 35.0, 0.54, 0.9), fidEnv);
      /* SPKLU Voltron EV Charging Canopy & Green Charger Posts */
      LMK.put(matSbWhite,  box(fPark, -9.0, -6.5, 3.2, 11.0, 0.34, 5.2), fidEnv);
      LMK.put(matSbLawn,   box(fPark, -9.0, -6.5, 3.54, 11.2, 0.18, 5.3), fidEnv);
      for (const du of [-13.0, -5.0]) LMK.put(matSbDark, box(fPark, du, -8.2, 0.44, 0.42, 2.8, 0.42), fidEnv);
      for (let u = -12.0; u <= 12.0; u += 4.2) {
        LMK.put(matSbWhite, box(fPark, u, 5.5, 0.44, 0.15, 0.04, 4.4), fidEnv);
        const hC = Math.abs(Math.sin(u * 2.13));
        if (hC > 0.35) {
          LMK.put(hC > 0.72 ? matSbWhite : hC > 0.52 ? matSbSilver : matSbDark, box(fPark, u + 1.9, 5.5, 0.46, 1.85, 1.32, 4.1), fidEnv);
        }
      }
      if (uProps) {
        uProps.putScbdDoublePostLamp(...fPark.P(14.0, -10.0), fPark.a, { height: 7.5, fid: fidEnv });
        uProps.putScbdDoublePostLamp(...fPark.P(-14.0, +10.0), fPark.a, { height: 7.5, fid: fidEnv });
      }
    }

    /* --- D) JL. GARNISUN 1 BRIDGE YELLOW-AND-WHITE CONCRETE GUARDRAILS (SV May 2025!) --- */
    const fBr = frame(-1108.0, 3802.0, -0.34);
    for (const sd of [-1, 1]) {
      LMK.put(matSbWhite,  box(fBr, 0, sd * 5.8, 0.0, 24.0, 1.15, 0.42), fidEnv);
      LMK.put(matSbYellow, box(fBr, 0, sd * 5.8, 0.22, 22.8, 0.68, 0.48), fidEnv);
    }

    /* --- E) 3-LAYER TROPICAL VEGETATION (EXTRA_TREES + __EXTRA_SHRUBS strictly road-checked!) --- */
    for (const [tx, tz, spName, sc] of SUDIRMAN_BENHIL_TREES) {
      if (hitsDriveRoad(tx, tz, 2.6)) continue;
      const spIdx = resolveTreeSpeciesIndex(spName);
      if (spIdx >= 0) {
        const phase = Math.abs(Math.sin(tx * 0.13 + tz * 0.17));
        exTrees.push([tx, tz, spIdx, sc, phase, 3, 0.0]);
      }
    }
    /* Lush tropical flowering shrub & hedge clusters (Ixora / Bougainvillea / Tropical Foliage) around parks & curbs */
    const shrubAnchors = [
      [-1038, 3624], [-1024, 3622], [-1010, 3630], [-1004, 3646], [-1044, 3650], // Sampoerna fountain ring
      [-1066, 3628], [-1074, 3646], [-1088, 3670], [-1094, 3688],                 // Jl. Masjid Hidayatullah hedge
      [-1192, 3444], [-1168, 3454], [-1144, 3470], [-1122, 3488], [-1098, 3462],  // Karet / Intiland riparian beds
      [-1218, 3478], [-1238, 3456], [-1162, 3504], [-1136, 3566], [-1116, 3584],  // Kali Krukut & Sudirman buffer
      [-1356, 3654], [-1328, 3632], [-1526, 3678], [-1504, 3668],                 // Mori & BRI Park beds
      [-1246, 3726], [-1226, 3748], [-1162, 3732], [-1124, 3768],                 // Kembang Goela & AIA beds
    ];
    for (const [sx, sz] of shrubAnchors) {
      if (hitsDriveRoad(sx, sz, 2.0)) continue;
      const hS = Math.abs(Math.sin(sx * 0.23 + sz * 0.31));
      shrubs.push([sx, sz, 0.72 + hS * 0.42, hS * 6.28, hS > 0.62 ? 1 : 0]);
    }
  }
}
