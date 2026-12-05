import * as THREE from 'three';
import { mkOfficialLogoMat, mountLogoOnEdge, mountLogoOnFrame, mountLogoFlushOnRing } from './official-logos.js';

/**
 * Photo-verified Medan Merdeka South, West, & East Ring Landmarks:
 * - Jl. Medan Merdeka Selatan: Kementerian ESDM, BSI Tower (108m), Menara Danareksa (98m),
 *   Kementerian BUMN (94m), Telkom STO Gambir, Perpustakaan Nasional RI (126.3m + Heritage Mansion),
 *   Lemhannas RI, Balai Kota DKI Jakarta (Pendopo + Star Fountain + Blok G 96m + DPRD 70m),
 *   Istana Wakil Presiden RI.
 * - Hotels & Cultural/Institutional Ring: Hotel Aryaduta Menteng (68m + lagoon pool),
 *   Hotel Mercure Jakarta Sabang (34m + courtyard pool), Mahkamah Konstitusi RI (9 columns + copper dome + ziggurat),
 *   Galeri Nasional Indonesia (colonial galleries + modernist sculpture + royal palms),
 *   Gedung Pertamina Pusat (77m), & KKP Gedung Mina Bahari 1-4.
 */
export function initMonasSouthAndRing(ctx) {
  const { frame } = ctx.LK;
  const {
    BID, LMK, LMSKIP, OCC, REC,
    addDet, archGlassPBR, archSolidPBR, box, centroid, cyl, edges, ext, flatPoly,
    gable, goldM, hip, insetRing, lampLM, matAndesite, matBrassPBR, matDarkCharc, matLeafD,
    matLeafL, matTerra, matWhiteClean, mkArchSign, monasMarble, obbOf, orient,
    patch, placeSignOnEdge, pts2, putArchSign, rep, scene, spireM, stoneLM,
    w1Champ, w1PO, w1Pool, w1SkyGlass, waterMat, woodLM,
  } = ctx;

  /* ---- Bespoke Photo-Verified PBR Materials ---- */
  const matBsiGlass    = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x0f7572, roughness: 0.06, metalness: 0.16, ...w1PO }), 'bsiGls',    { floorH: 4.0, bayW: 2.2, envBoost: 2.00, nightLit: 1.25 });
  const matBsiChamp    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd9cbb2, roughness: 0.34, metalness: 0.46 }), 'bsiChamp',  { scale: 0.36, wetK: 0.16 });
  const matDanaWhite   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xf4f3ef, roughness: 0.44, metalness: 0.06 }), 'danaWhite', { scale: 0.32, wetK: 0.18 });
  const matBumnGlass   = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x165e6b, roughness: 0.07, metalness: 0.18, ...w1PO }), 'bumnGls',   { floorH: 3.9, bayW: 2.2, envBoost: 1.90, nightLit: 1.15 });
  const matPerpDarkGls = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1d1a16, roughness: 0.06, metalness: 0.22, ...w1PO }), 'perpDkGls', { floorH: 4.1, bayW: 2.2, envBoost: 1.75, nightLit: 1.30 });
  const matPerpCanopy  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe6e0d0, roughness: 0.38, metalness: 0.24 }), 'perpCan',   { scale: 0.34, wetK: 0.18 });
  const matBalaiGls    = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x2f607d, roughness: 0.07, metalness: 0.14, ...w1PO }), 'balaiGls',  { floorH: 3.6, bayW: 2.1, envBoost: 1.80, nightLit: 1.10 });
  const matHotelWarmG  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x3b4852, roughness: 0.07, metalness: 0.12, ...w1PO }), 'hotWarmG',  { floorH: 3.3, bayW: 2.0, envBoost: 1.65, nightLit: 1.75 });
  const matMercTealG   = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x266c7c, roughness: 0.06, metalness: 0.16, ...w1PO }), 'mercTealG', { floorH: 3.4, bayW: 2.1, envBoost: 1.95, nightLit: 1.55 });
  const matMkMarble    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe4dfd3, roughness: 0.46, metalness: 0.04 }), 'mkMarble',  { scale: 0.34, wetK: 0.20 });
  const matMkCopper    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4d7b68, roughness: 0.40, metalness: 0.34 }), 'mkCopper',  { scale: 0.40, wetK: 0.20 });
  const matMkSkyGls    = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x4c89b8, roughness: 0.06, metalness: 0.16, ...w1PO }), 'mkSkyGls',  { floorH: 3.8, bayW: 2.0, envBoost: 1.95, nightLit: 1.15 });
  const matKkpBlueGls  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x165a96, roughness: 0.06, metalness: 0.18, ...w1PO }), 'kkpBluGls', { floorH: 3.8, bayW: 2.2, envBoost: 1.95, nightLit: 1.15 });
  const matBlackGran   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.22, metalness: 0.20 }), 'blkGranMR', { scale: 0.32, wetK: 0.14 });
  const matAluSilver   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd4dae0, roughness: 0.28, metalness: 0.64 }), 'aluSilMR2', { scale: 0.36, wetK: 0.14 });
  const matRedFlag     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc21e1e, roughness: 0.54, metalness: 0.02 }), 'redFlgMR2', { scale: 0.50, wetK: 0.16 });
  const matWarmSoffit  = patch(new THREE.MeshStandardMaterial({ color: 0xffe4aa, roughness: 0.28, emissive: 0xffb84d, emissiveIntensity: 0.18 }), 'warmSofMR', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.35, 0.88, 0.36) * (0.22 + 1.35 * uNight);');
  });
  const matJetGlow     = patch(new THREE.MeshStandardMaterial({ color: 0xeaf8ff, roughness: 0.14, metalness: 0.06 }), 'mrJetGlow2', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.45, 0.82, 1.0) * (0.16 + 1.0 * uNight);');
  });

  const hipBox = (fr, uMid, vMid, y0, uw, vw, rise) =>
    hip(fr, uMid - uw * 0.5, uMid + uw * 0.5, vMid - vw * 0.5, vMid + vw * 0.5, y0, y0 + rise);

  const makeSign = (key, title, sub, bg, fg, accent = null, wPx = 1024, hPx = 224) =>
    mkArchSign(wPx, hPx, key, (c, w, h) => {
      c.fillStyle = bg; c.fillRect(0, 0, w, h);
      if (accent) { c.fillStyle = accent; c.fillRect(0, h - 20, w, 20); }
      c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `bold ${sub ? 62 : 84}px sans-serif`;
      c.fillText(title, w * 0.5, sub ? h * 0.40 : h * 0.52, w - 44);
      if (sub) {
        c.font = 'bold 34px sans-serif';
        c.globalAlpha = 0.90;
        c.fillText(sub, w * 0.5, h * 0.75, w - 52);
        c.globalAlpha = 1;
      }
    }, 'vec3(1.0, 0.98, 0.92)', 1.55);

  const pickFacingEdge = (ring, cx, cz, dirX, dirZ, minL = 10) => {
    const es = edges(ring, minL);
    let best = null, bestS = -1e9;
    for (const e of es) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
      const dot = nx * dirX + nz * dirZ;
      const sc = dot * 3.0 + Math.min(e.l, 55) * 0.025;
      if (sc > bestS) { bestS = sc; best = { ...e, ox: nx, oz: nz, mx, mz }; }
    }
    return best;
  };

  const addFlagpole = (x, z, y0, H, fid, yaw = 0) => {
    LMK.put(matWhiteClean, cyl(x, z, y0, 0.55, 0.42, 0.30, 8), fid);
    LMK.put(matAluSilver,  cyl(x, z, y0 + 0.55, H - 0.55, 0.11, 0.06, 8), fid);
    LMK.put(goldM, new THREE.SphereGeometry(0.18, 8, 6).translate(x, y0 + H + 0.12, z), fid);
    const fFr = frame(x, z, yaw);
    LMK.put(matRedFlag,    box(fFr, 1.55, 0, y0 + H - 1.15, 3.0, 0.96, 0.08), fid);
    LMK.put(matWhiteClean, box(fFr, 1.55, 0, y0 + H - 2.11, 3.0, 0.96, 0.08), fid);
  };

  const addPalm = (x, z, y0, H, fid) => {
    LMK.put(stoneLM, cyl(x, z, y0, 0.50, 0.60, 0.50, 6), fid);
    LMK.put(woodLM,  cyl(x, z, y0 + 0.50, H, 0.24, 0.14, 7), fid);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const f = frame(x, z, a);
      LMK.put(k % 2 === 0 ? matLeafL : matLeafD, box(f, 1.5, 0, y0 + H + 0.14, 2.7, 0.22, 0.72), fid);
    }
  };

  /* Helper for pure-white Dutch-Indies colonial heritage buildings with Tuscan columns & bright terracotta hip roofs */
  const buildColonialHeritage = (id, H, faceX, faceZ, signTitle = null, signSub = null) => {
    addDet(id, ({ r, fid, ring, o, cx, cz, scaleR }) => {
      const uS = o.u1 - o.u0, vS = o.v1 - o.v0, uM = (o.u0 + o.u1) * 0.5, vM = (o.v0 + o.v1) * 0.5;
      LMK.put(matAndesite,   ext([scaleR(ring, 1.012)], 0, 1.1), fid);
      LMK.put(matHotelWarmG, ext([scaleR(ring, 0.980)], 1.1, H - 3.6), fid);
      LMK.put(matWhiteClean, ext([scaleR(ring, 1.002)], 1.1, 2.6), fid);
      LMK.put(matWhiteClean, ext([scaleR(ring, 1.002)], H - 5.2, H - 3.6), fid);
      LMK.put(matWhiteClean, ext([scaleR(ring, 1.018)], H - 4.1, H - 3.3), fid);
      for (const e of edges(ring, 8)) {
        const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
        const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
        for (let s = 1.8; s < e.l - 1.2; s += 3.4) {
          LMK.put(matWhiteClean, box(e.fr, s, -0.22 * outS, 1.1, 0.85, H - 4.7, 0.42), fid);
        }
      }
      /* Bright terracotta-red colonial hipped roof (polygon-exact pitched tiers for L/U/T wings so zero roof overhang!) */
      if (ring.length > 6 && insetRing) {
        let cur = scaleR(ring, 1.025);
        const rise = 4.2, steps = 4, dh = rise / steps;
        for (let st = 0; st < steps; st++) {
          LMK.put(matTerra, ext([cur], H - 3.3 + st * dh, H - 3.3 + (st + 1) * dh + 0.04), fid);
          const nxt = insetRing(cur, 1.15);
          if (!nxt) break;
          cur = nxt;
        }
      } else {
        LMK.put(matTerra, hipBox(o, uM, vM, H - 3.3, uS * 1.03, vS * 1.03, Math.min(4.8, Math.min(uS, vS) * 0.20)), fid);
      }
      /* Ceremonial front Tuscan colonnade & pediment facing street — embedded -0.8m INTO wall! */
      const eF = pickFacingEdge(ring, cx, cz, faceX, faceZ, 8);
      if (eF) {
        const pW = Math.min(eF.l * 0.62, 18.0);
        const pFr = frame(eF.mx + eF.ox * 1.6, eF.mz + eF.oz * 1.6, Math.atan2(-eF.ox, eF.oz));
        LMK.put(monasMarble,   box(pFr, 0, 0, 0, pW, 0.95, 4.8), fid);
        LMK.put(matWhiteClean, box(pFr, 0, 0, H - 4.4, pW + 0.6, 1.1, 4.8), fid);
        for (let k = 0; k < 6; k++) {
          const u = -pW * 0.42 + (k / 5) * (pW * 0.84);
          LMK.put(matWhiteClean, cyl(...pFr.P(u, 1.8), 0.95, H - 5.35, 0.32, 0.28, 10), fid);
        }
        if (signTitle) {
          const sm = makeSign('colSign_' + id, signTitle, signSub, '#f6f3eb', '#1c242c', '#b48a38');
          mountLogoOnEdge(ctx, eF, cx, cz, H - 3.85, Math.min(14, pW * 0.82), 1.55, sm, 4.08, { mat: matWhiteClean, backOff: 3.4, fid, label: 'Colonial_' + id });
        }
      }
    });
  };

  /* ============================================================================
     PART D: JL. MEDAN MERDEKA SELATAN CIVIC & FINANCIAL CORRIDOR
     ============================================================================ */

  /* D1) KEMENTERIAN ESDM RI (w492899459 Colonial Corner + w28715623 11F White Grid Tower — danareksa.jpg!) */
  buildColonialHeritage('w492899459', 13.5, 0, -1, 'KEMENTERIAN ESDM', 'REPUBLIK INDONESIA');
  addDet('w28715623', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = 46;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.006)], 0, 2.5), fid);
    LMK.put(matBalaiGls,   ext([scaleR(ring, 0.980)], 2.5, H - 4.0), fid);
    LMK.put(matDanaWhite,  ext([scaleR(ring, 1.004)], H - 4.0, H), fid);
    for (const e of edges(ring, 10)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      for (let y = 2.5; y < H - 3.5; y += 3.6) LMK.put(matDanaWhite, box(e.fr, e.l * 0.5, -0.22 * outS, y, e.l + 0.2, 1.45, 0.42), fid);
      for (let s = 2.0; s < e.l - 1.5; s += 3.2) LMK.put(matDanaWhite, box(e.fr, s, -0.28 * outS, 2.5, 0.72, H - 2.5, 0.46), fid);
    }
    const sEsdm = mkOfficialLogoMat(ctx, 'esdm', {
      mode: 'badge-text', title: 'KEMENTERIAN ESDM', sub: 'REPUBLIK INDONESIA',
      bg: '#f4f3ef', fg: '#1a2028', accent: '#d9a426', badgeFrac: 0.22, wPx: 1024, hPx: 240,
    });
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.004), cx, cz, 0, -1, H - 2.2, 16, 3.0, sEsdm, {
      minL: 10, off: 0.54, backing: { mat: matDarkCharc, fid }, label: 'ESDM_Tower',
    });
  });

  /* D2) BSI TOWER — BANK SYARIAH INDONESIA FLAGSHIP HQ (w1466121937, 108m / 22F!)
         Emerald-teal unitized reflective curtain wall + vertical champagne-silver 5-pillar fins + glowing BSI crown! */
  addDet('w1466121937', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = 108, podH = 18;
    const uS = o.u1 - o.u0, vS = o.v1 - o.v0, uM = (o.u0 + o.u1) * 0.5, vM = (o.v0 + o.v1) * 0.5;
    /* Landscaped green podium & colonnade base facing Jl. Medan Merdeka Selatan */
    LMK.put(matAndesite, ext([scaleR(ring, 1.006)], 0, 2.2), fid);
    LMK.put(matBsiGlass, ext([scaleR(ring, 0.992)], 2.2, podH), fid);
    LMK.put(matBsiChamp, ext([scaleR(ring, 1.012)], podH - 1.2, podH + 0.6), fid);
    LMK.put(matLeafL,    box(o, uM, vM, podH + 0.6, uS * 0.88, 0.65, vS * 0.88), fid); // podium green sky-deck
    /* Slender 22-story emerald-teal unitized glass shaft rising cleanly inside footprint */
    const twU = Math.min(uS * 0.84, 58), twV = Math.min(vS * 0.86, 30);
    LMK.put(matBsiGlass, box(o, uM, vM, podH, twU, H - podH - 6.5, twV), fid);
    /* Signature rhythmic vertical champagne-silver aluminum fins (5-pillar sharia/Pancasila verticality!) */
    for (let u = -twU * 0.46; u <= twU * 0.46; u += 2.6) {
      for (const sd of [-1, 1]) {
        LMK.put(matBsiChamp, box(o, uM + u, vM + sd * (twV * 0.5 + 0.25), podH, 0.28, H - podH - 2.5, 0.65), fid);
      }
    }
    for (let v = -twV * 0.44; v <= twV * 0.44; v += 2.6) {
      for (const sd of [-1, 1]) {
        LMK.put(matBsiChamp, box(o, uM + sd * (twU * 0.5 + 0.25), vM + v, podH, 0.65, H - podH - 2.5, 0.28), fid);
      }
    }
    /* Horizontal champagne-gold mid-height & crown collar bands + beveled sculptural top */
    for (const y of [46, 76, H - 6.5]) {
      LMK.put(matBsiChamp, box(o, uM, vM, y, twU + 1.0, 0.85, twV + 1.0), fid);
    }
    LMK.put(matBsiGlass, box(o, uM, vM, H - 6.5, twU * 0.94, 6.5, twV * 0.94), fid);
    LMK.put(matDarkCharc, box(o, uM, vM, H - 0.5, twU * 0.92, 0.55, twV * 0.92), fid);
    for (const sv of [-twV * 0.48, twV * 0.48]) LMK.put(goldM, box(o, uM, vM + sv, H - 0.4, twU * 0.98, 0.72, 0.65), fid);
    for (const su of [-twU * 0.48, twU * 0.48]) LMK.put(goldM, box(o, uM + su, vM, H - 0.4, 0.65, 0.72, twV * 0.98), fid);
    /* Glowing authentic official BSI Bank Syariah Indonesia logo mounted cleanly at crown! */
    const sBsi = mkOfficialLogoMat(ctx, 'bsi', {
      mode: 'fascia', bg: '#f6f8f7', accent: '#00a39d', border: '#f8ad3c',
      wPx: 1024, hPx: 300, glowCol: 'vec3(0.92, 1.0, 0.97)', nightGain: 1.70,
    });
    /* Mounted on proud champagne fascia bridge clearing vertical fins (tw*0.5 + 0.58) & embedded deeply into 0.94 crown! */
    mountLogoOnFrame(ctx, o, uM - twU * 0.5 - 0.72, vM, H - 3.6, Math.min(18, twV * 0.72), 4.4, -Math.PI * 0.5, sBsi, { mat: matBsiChamp, depth: 2.6, fid, label: 'BSI_Crown_W' });
    mountLogoOnFrame(ctx, o, uM, vM - twV * 0.5 - 0.72, H - 3.6, Math.min(20, twU * 0.46), 4.6, Math.PI, sBsi, { mat: matBsiChamp, depth: 2.6, fid, label: 'BSI_Crown_N' });
    mountLogoOnFrame(ctx, o, uM, vM + twV * 0.5 + 0.72, H - 3.6, Math.min(20, twU * 0.46), 4.6, 0, sBsi, { mat: matBsiChamp, depth: 2.6, fid, label: 'BSI_Crown_S' });
  });

  /* D3) MENARA DANAREKSA (w1244102882, 98m) + PODIUM (w1244102881) — 1:1 DANAREKSA.JPG!
         Luminous pure-white pleated vertical-fin monolith + iconic recessed vertical aperture slit facing Monas! */
  addDet('w1244102882', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = 98;
    const uS = o.u1 - o.u0, vS = o.v1 - o.v0, uM = (o.u0 + o.u1) * 0.5, vM = (o.v0 + o.v1) * 0.5;
    LMK.put(matBlackGran, ext([scaleR(ring, 1.005)], 0, 6.2), fid);
    LMK.put(matBumnGlass, ext([scaleR(ring, 0.968)], 6.2, H - 1.5), fid);
    LMK.put(matDanaWhite, ext([scaleR(ring, 0.996)], 6.2, H), fid);
    /* Dense luminous pure-white vertical pleated louver fins wrapping the entire monolith! */
    for (const e of edges(ring, 10)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      for (let s = 1.0; s < e.l - 0.8; s += 1.65) {
        LMK.put(matDanaWhite, box(e.fr, s, -0.34 * outS, 6.2, 0.36, H - 6.2, 0.72), fid);
      }
    }
    /* Signature sculpted dark perforated vertical arch/aperture slit on the upper Monas-facing north facade (danareksa.jpg!) */
    const eN = pickFacingEdge(ring, cx, cz, 0, -1, 10);
    if (eN) {
      const slitFr = frame(eN.mx + eN.ox * 0.35, eN.mz + eN.oz * 0.35, Math.atan2(-eN.ox, eN.oz));
      LMK.put(matDarkCharc, box(slitFr, 0, 0, H * 0.46, 5.2, H * 0.50, 0.95), fid);
      LMK.put(matAluSilver, box(slitFr, 0, 0, H * 0.52, 3.8, H * 0.40, 1.05), fid);
      /* Warm wood/bronze lobby porte-cochere embedded -0.8m INTO lobby wall */
      LMK.put(matBrassPBR,  box(slitFr, 0, 1.6, 5.8, Math.min(20, eN.l * 0.62), 0.42, 4.8), fid);
      const sDan = makeSign('danareksaSign', 'MENARA DANAREKSA', null, '#1a2433', '#ffffff', '#c9a24b');
      mountLogoOnEdge(ctx, eN, cx, cz, 7.6, Math.min(16, eN.l * 0.58), 2.1, sDan, 0.80, { mat: matDarkCharc, fid, label: 'Danareksa_Sign' });
    }
    /* Subtle recessed rooftop parapet crown */
    LMK.put(matDanaWhite, box(o, uM, vM, H, uS * 0.98, 2.4, vS * 0.98), fid);
  });
  addDet('w1244102881', ({ r, fid, ring, cx, cz, scaleR }) => {
    const H = 28;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.004)], 0, 2.0), fid);
    LMK.put(matDarkCharc, ext([scaleR(ring, 0.980)], 2.0, H), fid);
    for (let y = 2.0; y < H; y += 3.1) LMK.put(matDanaWhite, ext([scaleR(ring, 1.002)], y, y + 1.8), fid);
  });

  /* D4) KEMENTERIAN BUMN RI (w120691271, 94m) & TELKOM STO GAMBIR (w229033908, 30m) */
  addDet('w120691271', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = 94;
    const uS = o.u1 - o.u0, vS = o.v1 - o.v0, uM = (o.u0 + o.u1) * 0.5, vM = (o.v0 + o.v1) * 0.5;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.008)], 0, 2.8), fid);
    LMK.put(matBumnGlass, ext([scaleR(ring, 0.982)], 2.8, H - 8), fid);
    LMK.put(matAluSilver, ext([scaleR(ring, 1.004)], 2.8, 5.2), fid);
    LMK.put(matAluSilver, ext([scaleR(ring, 1.004)], 14.0, 16.2), fid);
    /* Stepped upper glass crown + crisp silver horizontal spandrels */
    for (let y = 18; y < H - 8; y += 4.0) LMK.put(matAluSilver, ext([scaleR(ring, 1.002)], y, y + 0.65), fid);
    LMK.put(matBumnGlass, box(o, uM, vM, H - 8, uS * 0.78, 8.0, vS * 0.78), fid);
    LMK.put(matAluSilver, box(o, uM, vM, H - 0.5, uS * 0.82, 1.1, vS * 0.82), fid);
    const sBumn = mkOfficialLogoMat(ctx, 'bumn', {
      mode: 'fascia', bg: '#f6f7f8', accent: '#128fa3',
      wPx: 1024, hPx: 320, glowCol: 'vec3(0.95, 0.99, 1.0)', nightGain: 1.65,
    });
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.996), cx, cz, 0, -1, H - 10.5, 22, 4.4, sBumn, {
      minL: 10, backing: { mat: matAluSilver, fid }, label: 'BUMN_RI_N',
    });
  });
  addDet('w229033908', ({ r, fid, ring, cx, cz, scaleR }) => {
    const H = 30;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.004)], 0, 2.2), fid);
    LMK.put(matBalaiGls,   ext([scaleR(ring, 0.980)], 2.2, H - 2.0), fid);
    for (let y = 2.2; y < H - 2.0; y += 3.8) LMK.put(matWhiteClean, ext([scaleR(ring, 1.002)], y, y + 1.9), fid);
    LMK.put(matWhiteClean, ext([scaleR(ring, 1.006)], H - 2.2, H), fid);
    const sTel = makeSign('telStoSign', 'TELKOM INDONESIA', 'STO GAMBIR', '#eceae4', '#c81c24', '#1a2838');
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.004), cx, cz, 0, -1, H - 2.6, 18, 2.4, sTel, {
      minL: 10, backing: { mat: matWhiteClean, fid }, label: 'Telkom_STO',
    });
  });

  /* D5) PERPUSTAKAAN NASIONAL REPUBLIK INDONESIA — NATIONAL LIBRARY (126.3m, WORLD'S TALLEST LIBRARY!)
         1:1 REAL PHOTOS (perpusnas_0.jpg DAY + perpusnas_1.jpg NIGHT!):
         - w598383262: 24-story dark charcoal-green glass tower wrapped in 45-DEGREE INWARD-CHAMFERED CREAM-WHITE
           STONE U-PORTAL FRAME (giant open-book architectural reveal!), narrow stepped dark-glass side louver wings,
           DRAMATIC INVERTED-TRAPEZOID WIDE CANTILEVERED CROWN SLAB glowing radiant GOLDEN-AMBER underneath at night,
           REAL OFFICIAL CYAN-GREEN 5-POINTED OPEN-BOOK STAR EMBLEM (`perpusnas.png`) mounted right on the sloped
           crown fascia, & crisp backlit white `PERPUSTAKAAN NASIONAL RI` lettering directly beneath!
         - w481723488: Sculpted 22m Auditorium Podium with dramatic angled cantilevered trapezoidal white overhang
           hovering over exposed white steel-truss glass lobby!
         - w481728138: Restored Colonial Heritage Mansion right on Jl. Medan Merdeka Selatan! */
  const matPerpCrownGold = patch(new THREE.MeshStandardMaterial({
    color: 0xb6b2a6, roughness: 0.34, metalness: 0.32,
  }), 'perpCrownGold', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float _pUp = smoothstep(113.5, 125.5, vWPos.y);
      totalEmissiveRadiance += vec3(1.42, 0.94, 0.24) * _pUp * mix(0.02, 1.55, smoothstep(0.05, 0.65, uNight));`);
  });

  addDet('w598383262', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = 126.3, yPortalTop = 113.2, yCrownBot = 115.2, yCrownTop = 125.4;
    const uS = o.u1 - o.u0, vS = o.v1 - o.v0, uM = (o.u0 + o.u1) * 0.5, vM = (o.v0 + o.v1) * 0.5;
    /* Full-height deep recessed dark charcoal-emerald glass core + narrow stepped dark side wings */
    LMK.put(matPerpDarkGls, ext([scaleR(ring, 0.965)], 18, yCrownBot), fid);
    for (let y = 21.5; y < yCrownBot - 1.5; y += 3.9) {
      LMK.put(matDarkCharc, ext([scaleR(ring, 0.984)], y, y + 0.34), fid);
    }
    /* Narrow flanking vertical side louver ribs on East & West narrow faces (perpusnas_0.jpg!) */
    for (const eSide of [pickFacingEdge(ring, cx, cz, 1, 0, 10), pickFacingEdge(ring, cx, cz, -1, 0, 10)]) {
      if (!eSide) continue;
      const sFr = frame(eSide.mx + eSide.ox * 0.32, eSide.mz + eSide.oz * 0.32, Math.atan2(-eSide.ox, eSide.oz));
      for (let y = 22; y < yPortalTop; y += 3.9) {
        LMK.put(matDarkCharc, box(sFr, 0, 0, y, eSide.l * 0.96, 0.55, 0.85), fid);
      }
      for (const sd of [-0.46, 0.46]) {
        LMK.put(matDanaWhite, box(sFr, sd * eSide.l, 0, 20, 1.45, yPortalTop - 20, 1.15), fid);
      }
    }
    /* ICONIC 45-DEGREE INWARD-CHAMFERED WHITE STONE U-PORTAL FRAME on North (Monas) & South broad faces! */
    const buildChamferPortal = (e) => {
      if (!e) return;
      const pFr = frame(e.mx + e.ox * 0.25, e.mz + e.oz * 0.25, Math.atan2(-e.ox, e.oz));
      const pw = e.l * 0.84, pierW = pw * 0.27, bayW = pw - pierW * 2;
      const y0 = 20.5, yH = 104.5, yTop = 113.4;
      /* 4 stepped-inward stone tiers forming a crisp 45-degree beveled chamfer frame around the deep central glass bay */
      for (let st = 0; st < 4; st++) {
        const t = st / 3;
        const depthOut = 2.05 - t * 1.45;
        const inset = t * 2.15;
        const pwSt = pierW + inset;
        /* Left & right chamfered cream-white piers */
        LMK.put(matDanaWhite, box(pFr, -pw * 0.5 + pwSt * 0.5, depthOut * 0.5, y0, pwSt, yTop - y0, depthOut), fid);
        LMK.put(matDanaWhite, box(pFr,  pw * 0.5 - pwSt * 0.5, depthOut * 0.5, y0, pwSt, yTop - y0, depthOut), fid);
        /* Top mitered horizontal chamfer header closing the U-frame cleanly */
        const hdrH = (yTop - yH) + inset;
        LMK.put(matDanaWhite, box(pFr, 0, depthOut * 0.5, yTop - hdrH, pw, hdrH, depthOut), fid);
      }
      /* Recessed central dark-glass bay mullions inside the U-portal */
      for (let y = 24; y < yH - 1; y += 3.9) {
        LMK.put(matDarkCharc, box(pFr, 0, 0.22, y, bayW + 0.4, 0.36, 0.42), fid);
      }
      /* Crisp dark architectural frieze strip right above the U-frame holding backlit PERPUSTAKAAN NASIONAL RI */
      LMK.put(matBlackGran, box(pFr, 0, 1.02, yTop - 0.1, e.l * 0.94, 2.25, 1.45), fid);
    };
    const eN = pickFacingEdge(ring, cx, cz, 0, -1, 14);
    const eS = pickFacingEdge(ring, cx, cz, 0, 1, 14);
    buildChamferPortal(eN);
    buildChamferPortal(eS);

    /* TRUE INVERTED-TRAPEZOID CANTILEVERED WIDE-WINGED CROWN OVERHANG (6 stepped flared prism tiers aligned to OBB!)
       Glows radiant GOLDEN-AMBER underneath at night — 1:1 perpusnas_0.jpg & perpusnas_1.jpg! */
    const stepsC = 6;
    const hStep = (yCrownTop - yCrownBot) / stepsC;
    for (let i = 0; i < stepsC; i++) {
      const t = (i + 0.5) / stepsC;
      const wU = uS * (0.94 + t * 0.34);
      const wV = vS * (0.92 + t * 0.30);
      LMK.put(matPerpCrownGold, box(o, uM, vM, yCrownBot + i * hStep, wU, hStep + 0.08, wV), fid);
    }
    /* Thin crisp white upper roof fascia rim cap + recessed rooftop MEP screen */
    LMK.put(matDanaWhite, box(o, uM, vM, yCrownTop, uS * 1.29, 0.95, vS * 1.23), fid);
    LMK.put(matDarkCharc, box(o, uM, vM, yCrownTop + 0.95, uS * 0.62, 2.2, vS * 0.56), fid);

    /* REAL OFFICIAL PERPUSNAS 5-POINTED BLUE-GREEN OPEN-BOOK STAR EMBLEM (`perpusnas.png`) on sloped crown fascia! */
    const sPerpStar = mkOfficialLogoMat(ctx, 'perpusnas', {
      mode: 'cutout', crop: [0.10, 0.02, 0.80, 0.72],
      wPx: 512, hPx: 512, glowCol: 'vec3(0.70, 1.15, 1.12)', nightGain: 2.35, dayGlow: 0.14,
    });
    /* Crisp backlit white lettering PERPUSTAKAAN NASIONAL RI (transparent cutout directly on dark frieze!) */
    const sPerpText = mkArchSign(1024, 144, 'perpusnasBacklitText', (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.shadowColor = 'rgba(255,244,210,0.85)'; c.shadowBlur = 10;
      c.font = '800 58px "Helvetica Neue", Arial, sans-serif';
      c.fillText('PERPUSTAKAAN NASIONAL RI', w * 0.5, h * 0.52, w - 32);
    }, 'vec3(1.0, 0.98, 0.92)', 2.45);
    /* Mount text strictly flush onto the dark granite frieze (0.25 + 1.02 + 0.725 = 1.995 -> off = 2.12!) */
    for (const eFace of [eN, eS]) {
      if (!eFace) continue;
      mountLogoOnEdge(ctx, eFace, cx, cz, yPortalTop + 1.05, Math.min(34, eFace.l * 0.86), 2.2, sPerpText, 2.12, { label: 'Perpusnas_Text' });
    }
    /* Mount official cyan-green 5-pointed star strictly flush onto the flared OBB crown face at tier i=3..4 (ZERO air gap!) */
    const starY = 121.4;
    const tStar = Math.max(0, Math.min(1, (starY - yCrownBot) / (yCrownTop - yCrownBot)));
    const wUStar = uS * (0.94 + tStar * 0.34);
    const wVStar = vS * (0.92 + tStar * 0.30);
    /* Determine which OBB face (±v vs ±u) faces North/South (-Z/+Z) so star sits dead-center on the Monas & South crown faces */
    if (Math.abs(o.v[1]) >= Math.abs(o.u[1])) {
      for (const [sgn, rot] of [[-1, Math.PI], [1, 0]]) {
        LMK.put(matPerpCrownGold, box(o, uM, vM + sgn * (wVStar * 0.5 - 0.15), starY - 3.6, 8.4, 7.2, 1.4), fid);
        mountLogoOnFrame(ctx, o, uM, vM + sgn * (wVStar * 0.5 + 0.62), starY, 7.8, 7.2, rot, sPerpStar, { label: 'Perpusnas_Star' });
      }
    } else {
      for (const [sgn, rot] of [[-1, -Math.PI * 0.5], [1, Math.PI * 0.5]]) {
        LMK.put(matPerpCrownGold, box(o, uM + sgn * (wUStar * 0.5 - 0.15), vM, starY - 3.6, 1.4, 7.2, 8.4), fid);
        mountLogoOnFrame(ctx, o, uM + sgn * (wUStar * 0.5 + 0.62), vM, starY, 7.8, 7.2, rot, sPerpStar, { label: 'Perpusnas_Star' });
      }
    }
  });
  addDet('w481723488', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = 22;
    const uS = o.u1 - o.u0, vS = o.v1 - o.v0, uM = (o.u0 + o.u1) * 0.5, vM = (o.v0 + o.v1) * 0.5;
    /* Recessed double-height dark-glass lobby base with exposed white diagonal structural steel truss */
    LMK.put(matAndesite,    ext([scaleR(ring, 1.006)], 0, 1.6), fid);
    LMK.put(matPerpDarkGls, ext([scaleR(ring, 0.945)], 1.6, 13.8), fid);
    for (const e of edges(ring, 14)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      for (let s = 3.0; s < e.l - 2.0; s += 5.5) {
        LMK.put(matDanaWhite, box(e.fr, s, -0.45 * outS, 1.6, 0.52, 12.6, 0.65), fid);
      }
      LMK.put(matDanaWhite, box(e.fr, e.l * 0.5, -0.55 * outS, 12.6, e.l * 0.96, 0.72, 0.95), fid);
    }
    /* Dramatic angled cantilevered trapezoidal white stone upper auditorium podium overhang (perpusnas_0.jpg!) */
    for (let st = 0; st < 4; st++) {
      const t = st / 3;
      LMK.put(matPerpCanopy, ext([scaleR(ring, 0.98 + t * 0.065)], 13.8 + st * 2.05, 13.8 + (st + 1) * 2.05 + 0.05), fid);
    }
    LMK.put(matDanaWhite, box(o, uM, vM, H, uS * 1.03, 0.65, vS * 1.03), fid);
  });
  /* Restored Colonial Heritage Front Pavilion of Perpustakaan Nasional RI (w481728138) + official Perpusnas emblem plaque */
  buildColonialHeritage('w481728138', 13.5, 0, -1, 'PERPUSTAKAAN NASIONAL', 'GEDUNG CAGAR BUDAYA');

  /* D6) GEDUNG LEMHANNAS RI (w229033904 Pancagatra + w481723481 52m + w500623592 42m) */
  addDet('w229033904', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const uS = o.u1 - o.u0, vS = o.v1 - o.v0, uM = (o.u0 + o.u1) * 0.5, vM = (o.v0 + o.v1) * 0.5;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.008)], 0, 1.5), fid);
    LMK.put(matBalaiGls,   ext([scaleR(ring, 0.980)], 1.5, 10.2), fid);
    LMK.put(matWhiteClean, ext([scaleR(ring, 1.002)], 1.5, 3.2), fid);
    LMK.put(matWhiteClean, ext([scaleR(ring, 1.002)], 8.4, 10.2), fid);
    /* Traditional Javanese-modern 2-tier terracotta limasan roof (Gedung Pancagatra Lemhannas!) */
    LMK.put(matTerra, hipBox(o, uM, vM, 10.2, uS * 1.03, vS * 1.03, 4.4), fid);
    LMK.put(matWhiteClean, box(o, uM, vM, 14.2, uS * 0.44, 1.5, vS * 0.44), fid);
    LMK.put(matTerra, hipBox(o, uM, vM, 15.7, uS * 0.52, vS * 0.52, 4.2), fid);
    const sLem = makeSign('lemhSign', 'LEMHANNAS RI', 'LEMBAGA KETAHANAN NASIONAL', '#1d324d', '#ffffff', '#d4a63a');
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.002), cx, cz, 0, -1, 9.2, 18, 2.0, sLem, {
      minL: 10, backing: { mat: matWhiteClean, fid }, label: 'Lemhannas',
    });
  });
  for (const [id, H] of [['w481723481', 52], ['w500623592', 42]]) {
    addDet(id, ({ r, fid, ring, cx, cz, scaleR }) => {
      LMK.put(matAndesite,   ext([scaleR(ring, 1.006)], 0, 2.2), fid);
      LMK.put(matBalaiGls,   ext([scaleR(ring, 0.980)], 2.2, H - 1.2), fid);
      for (let y = 2.2; y < H - 1.2; y += 3.8) LMK.put(matWhiteClean, ext([scaleR(ring, 1.002)], y, y + 1.85), fid);
      LMK.put(w1Champ, ext([scaleR(ring, 1.010)], H - 1.2, H + 0.5), fid);
    });
  }

  /* D7) BALAI KOTA DKI JAKARTA — JAKARTA CITY HALL (1:1 BALAIKOTA.JPG!)
         - w492898070: Pendopo Heritage Governor's Mansion (white Betawi gigi balang eaves, terracotta hip roof,
           corner square belvedere tower, STAR-SHAPED BLACK GRANITE REFLECTING FOUNTAIN POOL + dancing water jets + Merah-Putih flagpole!)
         - w481723475: Blok G 24-story Governor's Tower (96m white horizontal ribbon bands + blue-grey glass + ribbed core!)
         - w481723458: Gedung DPRD DKI Jakarta (70m) + Blok B/C/F heritage wings! */
  addDet('w492898070', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const uS = o.u1 - o.u0, vS = o.v1 - o.v0, uM = (o.u0 + o.u1) * 0.5, vM = (o.v0 + o.v1) * 0.5;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.010)], 0, 1.1), fid);
    LMK.put(matHotelWarmG, ext([scaleR(ring, 0.980)], 1.1, 8.6), fid);
    LMK.put(matDanaWhite,  ext([scaleR(ring, 1.002)], 1.1, 2.5), fid);
    LMK.put(matDanaWhite,  ext([scaleR(ring, 1.002)], 6.8, 8.6), fid);
    /* Crisp white Betawi gigi-balang fascia overhang + rich terracotta hipped roof */
    LMK.put(matDanaWhite,  ext([scaleR(ring, 1.040)], 8.4, 9.2), fid);
    LMK.put(matTerra,      hipBox(o, uM, vM, 9.2, uS * 1.05, vS * 1.05, 4.6), fid);
    /* Iconic square colonial belvedere cupola tower on west shoulder of Balai Kota Pendopo (balaikota.jpg!) */
    const [bx, bz] = o.P(uM - uS * 0.24, vM + vS * 0.14);
    LMK.put(matDanaWhite,  new THREE.BoxGeometry(6.4, 6.5, 6.4).translate(bx, 11.8, bz), fid);
    LMK.put(matBalaiGls,   new THREE.BoxGeometry(6.6, 2.2, 6.6).translate(bx, 12.6, bz), fid);
    LMK.put(matTerra,      new THREE.ConeGeometry(5.2, 2.8, 4).rotateY(Math.PI * 0.25).translate(bx, 16.4, bz), fid);
    /* STAR-SHAPED BLACK GRANITE REFLECTING FOUNTAIN POOL + DANCING WATER JETS + MERAH-PUTIH FLAGPOLE right in front (-Z, 1:1 balaikota.jpg!) */
    const fx = cx, fz = cz - 34.5;
    LMK.put(monasMarble,  new THREE.BoxGeometry(22.0, 0.55, 14.0).translate(fx, 0.28, fz), fid);
    const fWater = new THREE.Mesh(flatPoly([[[fx - 10.2, fz - 6.2], [fx + 10.2, fz - 6.2], [fx + 10.2, fz + 6.2], [fx - 10.2, fz + 6.2]]], 0.44, fid), waterMat);
    fWater.receiveShadow = true; scene.add(fWater);
    /* Black granite 8-point stepped star fountain island + vertical dancing water jet curtain */
    LMK.put(matBlackGran, new THREE.BoxGeometry(7.6, 0.95, 7.6).translate(fx, 0.52, fz), fid);
    LMK.put(matBlackGran, new THREE.BoxGeometry(7.6, 0.95, 7.6).rotateY(Math.PI * 0.25).translate(fx, 0.52, fz), fid);
    for (let k = -4; k <= 4; k++) {
      LMK.put(matJetGlow, cyl(fx + k * 1.45, fz - 2.2, 0.48, 3.8 + (Math.abs(k) % 2) * 0.9, 0.12, 0.24, 6), fid);
      LMK.put(matJetGlow, cyl(fx + k * 1.45, fz + 2.2, 0.48, 3.8 + ((Math.abs(k) + 1) % 2) * 0.9, 0.12, 0.24, 6), fid);
    }
    addFlagpole(fx, fz, 0.95, 16.5, fid, 0.25);
    const sBk = makeSign('balaiKotaSign', 'BALAI KOTA DKI JAKARTA', 'PEMERINTAH PROVINSI DKI JAKARTA', '#f4f3ef', '#1a2430', '#d9a426');
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.002), cx, cz, 0, -1, 7.3, 17, 1.6, sBk, {
      minL: 10, off: 0.42, backing: { mat: matDanaWhite, fid }, label: 'Balai_Kota',
    });
  });
  addDet('w481723475', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = 96;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.008)], 0, 3.0), fid);
    LMK.put(matBalaiGls,  ext([scaleR(ring, 0.985)], 3.0, H - 3.5), fid);
    /* Crisp white horizontal ribbon floor bands (every 3.7m, right side of balaikota.jpg!) */
    for (let y = 3.2; y < H - 2.0; y += 3.7) {
      LMK.put(matDanaWhite, ext([scaleR(ring, 1.006)], y, y + 1.55), fid);
    }
    /* Narrow vertical ribbed elevator core spine on side flank so horizontal white-and-blue ribbon bands face Monas cleanly! */
    const uM = (o.u0 + o.u1) * 0.5, vM = (o.v0 + o.v1) * 0.5, uS = o.u1 - o.u0, vS = o.v1 - o.v0;
    LMK.put(matWhiteClean, box(o, uM, vM + vS * 0.42, 3.0, uS * 0.24, H - 1.0, vS * 0.18), fid);
    LMK.put(matDanaWhite,  box(o, uM, vM, H - 3.5, uS * 0.92, 4.2, vS * 0.92), fid);
    const sBg = makeSign('blokGSign', 'BALAI KOTA · BLOK G', 'DKI JAKARTA', '#183454', '#ffffff', '#e67e22');
    mountLogoOnFrame(ctx, o, uM, vM - vS * 0.46 - 0.22, H - 1.4, Math.min(18, uS * 0.62), 2.6, Math.PI, sBg, { mat: matDanaWhite, depth: 0.65, fid, label: 'BlokG_N' });
  });
  addDet('w481723458', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = 70;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.006)], 0, 2.5), fid);
    LMK.put(matBalaiGls,   ext([scaleR(ring, 0.988)], 2.5, H - 2.0), fid);
    for (let y = 4.5; y < H - 2.0; y += 3.9) LMK.put(matWhiteClean, ext([scaleR(ring, 1.004)], y, y + 1.15), fid);
    LMK.put(matDanaWhite,  ext([scaleR(ring, 1.012)], H - 2.4, H + 0.8), fid);
    const sDprd = makeSign('dprdSign', 'DPRD PROVINSI DKI JAKARTA', null, '#152e4d', '#ffffff', '#d4a63a');
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.012), cx, cz, 0, 1, H - 0.8, 20, 2.4, sDprd, {
      minL: 12, backing: { mat: matDanaWhite, fid }, label: 'DPRD_DKI',
    });
  });
  for (const [id, H] of [['w483595350', 15], ['w483595349', 15], ['w483595351', 16], ['w483595359', 14]]) {
    buildColonialHeritage(id, H, 0, -1);
  }

  /* D8) ISTANA / SEKRETARIAT WAKIL PRESIDEN RI (w155110897, w229033902, w492898074) */
  buildColonialHeritage('w229033902', 13.5, 0, -1, 'ISTANA WAKIL PRESIDEN', 'REPUBLIK INDONESIA');
  buildColonialHeritage('w155110897', 14.0, 0, -1);
  buildColonialHeritage('w492898074', 12.0, 0, -1);
  addFlagpole(253.5, -315.5, 0.15, 16.5, BID.get('w229033902') ?? -1, 0);

  /* ============================================================================
     PART E: NOTABLE HOTELS, MAHKAMAH KONSTITUSI, GALERI NASIONAL, PERTAMINA & KKP
     ============================================================================ */

  /* E1) HOTEL ARYADUTA MENTENG (r8386188 Podium + Tropical Pool & w487370403 68m Split-Wing Tower — 1:1 ARYADUTA.JPG!) */
  addDet('r8386188', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const podH = 12.5;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.006)], 0, 1.8), fid);
    LMK.put(matHotelWarmG, ext([scaleR(ring, 0.980)], 1.8, podH - 0.8), fid);
    LMK.put(matMkMarble,   ext([scaleR(ring, 1.002)], 1.8, 3.4), fid);
    LMK.put(matMkMarble,   ext([scaleR(ring, 1.002)], 6.4, 8.2), fid);
    LMK.put(matDanaWhite,  ext([scaleR(ring, 1.012)], podH - 0.8, podH + 0.5), fid);
    /* Tropical resort lagoon swimming pool deck on the west-facing terrace (visible from Tugu Tani!) */
    const px = cx - 22, pz = cz - 14;
    LMK.put(woodLM,  new THREE.BoxGeometry(24, 0.35, 14).translate(px, podH + 0.55, pz), fid);
    LMK.put(w1Pool,  new THREE.BoxGeometry(20, 0.25, 10.5).translate(px, podH + 0.72, pz), fid);
    for (const dx of [-13.5, 13.5]) addPalm(px + dx, pz, podH + 0.55, 6.2, fid);
    /* Grand entrance porte-cochere facing Tugu Tani (-X / -Z), embedded -0.8m INTO podium! */
    const eW = pickFacingEdge(ring, cx, cz, -1, -0.4, 12);
    if (eW) {
      const cFr = frame(eW.mx + eW.ox * 3.0, eW.mz + eW.oz * 3.0, Math.atan2(-eW.ox, eW.oz));
      LMK.put(matMkMarble,   box(cFr, 0, 0, 5.2, 18.0, 0.85, 7.6), fid);
      LMK.put(matWarmSoffit, box(cFr, 0, 0, 4.95, 16.5, 0.22, 6.4), fid);
      for (const sd of [-7.2, 7.2]) LMK.put(matMkMarble, cyl(...cFr.P(sd, 3.0), -0.2, 5.45, 0.46, 0.42, 8), fid);
    }
  });
  addDet('w487370403', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = 68, podH = 12.5;
    const uS = o.u1 - o.u0, vS = o.v1 - o.v0, uM = (o.u0 + o.u1) * 0.5, vM = (o.v0 + o.v1) * 0.5;
    /* ICONIC SPLIT TWIN-WING WHITE TOWER LINKED BY RECESSED DARK-BRONZE SKY-BRIDGE TOP CONNECTOR (aryaduta.jpg!) */
    const wingW = uS * 0.41, gapW = uS * 0.16;
    for (const sd of [-1, 1]) {
      const wu = uM + sd * (gapW * 0.5 + wingW * 0.5);
      LMK.put(matDanaWhite,  box(o, wu, vM, podH, wingW, H - podH, vS * 0.92), fid);
      /* Warm amber-lit horizontal guestroom window ribbons */
      for (let y = podH + 2.4; y < H - 4.2; y += 3.35) {
        LMK.put(matHotelWarmG, box(o, wu, vM, y, wingW * 0.86, 1.55, vS * 0.94), fid);
      }
      /* Projecting top executive attic crown band (aryaduta.jpg!) */
      LMK.put(matDanaWhite, box(o, wu, vM, H - 4.2, wingW + 1.2, 4.4, vS * 0.98), fid);
      LMK.put(matHotelWarmG, box(o, wu, vM, H - 3.4, wingW + 1.35, 1.35, vS * 0.995), fid);
    }
    /* Recessed dark-bronze glass sky-bridge connecting the two wings near the top + recessed vertical spine! */
    LMK.put(matDarkCharc,  box(o, uM, vM, podH, gapW + 0.6, H - podH - 12.0, vS * 0.52), fid);
    LMK.put(matHotelWarmG, box(o, uM, vM, podH + 2.0, gapW * 0.62, H - podH - 15.0, vS * 0.56), fid);
    LMK.put(matDarkCharc,  box(o, uM, vM, H - 12.0, gapW + 1.4, 9.8, vS * 0.82), fid);
    LMK.put(matHotelWarmG, box(o, uM, vM, H - 10.5, gapW + 1.5, 4.2, vS * 0.86), fid);
    /* Signature curved semi-cylindrical bay-window column running up the right wing (aryaduta.jpg!) */
    const [bx, bz] = o.P(uM + uS * 0.24, vM - vS * 0.47);
    LMK.put(matDanaWhite,  cyl(bx, bz, podH, H - podH - 4.2, 2.25, 2.25, 14), fid);
    for (let y = podH + 2.4; y < H - 4.5; y += 3.35) {
      LMK.put(matHotelWarmG, cyl(bx, bz, y, 1.55, 2.34, 2.34, 14), fid);
    }
    /* Crisp deep-navy backed glowing white ARYADUTA rooftop sign facing Tugu Tani (-Z / -X)! */
    const sArya = mkArchSign(1024, 192, 'aryadutaSign', (c, w, h) => {
      c.fillStyle = '#182433'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#d4a63a'; c.fillRect(0, h - 14, w, 14);
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.shadowColor = '#ffffff'; c.shadowBlur = 14;
      c.font = 'bold 104px sans-serif';
      c.fillText('ARYADUTA', w * 0.5, h * 0.48);
    }, 'vec3(1.0, 0.98, 0.94)', 2.1);
    /* Mount ARYADUTA strictly flush on the split-wing attic boxes (depth vS*0.98 -> half vS*0.49!) */
    const wuLeft = uM - (gapW * 0.5 + wingW * 0.5);
    mountLogoOnFrame(ctx, o, wuLeft, vM - vS * 0.49 - 0.16, H - 2.0, Math.min(18, wingW * 0.88), 3.0, Math.PI, sArya, { mat: matDanaWhite, depth: 0.48, fid, label: 'Aryaduta_N' });
    mountLogoOnFrame(ctx, o, wuLeft - wingW * 0.5 - 0.72, vM, H - 2.0, Math.min(18, vS * 0.72), 3.0, -Math.PI * 0.5, sArya, { mat: matDanaWhite, depth: 0.48, fid, label: 'Aryaduta_W' });
  });

  /* E2) HOTEL MERCURE JAKARTA SABANG (r8386148, 34m — 1:1 MERCURE_SABANG.JPG!)
         Reflective teal-blue glass + warm guestroom glow + projecting stepped glass bays +
         white perforated batik screen + glowing coffered entrance canopy + central courtyard pool! */
  addDet('r8386148', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = 34;
    const rings = orient(r.r.map(pts2));
    /* Build hollow perimeter walls preserving the real central courtyard hole (holes: 1) OPEN TO THE SKY! */
    LMK.put(matBlackGran,  ext(rings, 0, 4.2), fid);
    LMK.put(matMercTealG,  ext(rings, 4.2, H - 1.4), fid);
    LMK.put(matAluSilver,  ext(rings, H - 1.4, H), fid);
    /* Crisp silver curtain-wall floor mullions keeping the courtyard hole open */
    const outExp = [scaleR(ring, 1.004), ...rings.slice(1)];
    for (let y = 7.6; y < H - 1.5; y += 3.5) {
      LMK.put(matAluSilver, ext(outExp, y, y + 0.34), fid);
    }
    /* Central courtyard turquoise swimming pool right inside the real OSM courtyard hole! */
    if (rings.length > 1) {
      const holeC = centroid(rings[1]);
      LMK.put(woodLM,  new THREE.BoxGeometry(16, 0.35, 14).translate(holeC[0], 0.25, holeC[1]), fid);
      LMK.put(w1Pool,  new THREE.BoxGeometry(12.5, 0.25, 9.5).translate(holeC[0], 0.44, holeC[1]), fid);
      addPalm(holeC[0] - 6.8, holeC[1], 0.40, 5.8, fid);
      addPalm(holeC[0] + 6.8, holeC[1], 0.40, 5.8, fid);
    }
    /* Street-facing Jl. H. Agus Salim (-X) signature: white batik lattice panel on left, projecting glass bays on right,
       wide silver canopy with glowing warm coffered soffit & burgundy Mercure HOTEL sign! */
    const eW = pickFacingEdge(ring, cx, cz, -1, 0, 14);
    if (eW) {
      const fW = frame(eW.mx, eW.mz, Math.atan2(-eW.ox, eW.oz));
      /* Left white decorative perforated batik screen panel embedded into facade */
      LMK.put(matDanaWhite, box(fW, -eW.l * 0.32, 0.22, 4.5, eW.l * 0.24, H - 6.5, 0.72), fid);
      /* Right projecting stepped glass bay modules embedded into facade */
      for (const lv of [10, 18, 25]) {
        LMK.put(matMercTealG, box(fW, eW.l * 0.26, 0.65, lv, eW.l * 0.30, 5.6, 1.65), fid);
        LMK.put(matAluSilver, box(fW, eW.l * 0.26, 0.70, lv + 5.5, eW.l * 0.31, 0.32, 1.72), fid);
      }
      /* Wide cantilevered metallic entrance canopy embedded -0.8m INTO facade (-0.8 -> +6.0m) + slim steel columns! */
      LMK.put(matAluSilver,  box(fW, 0, 2.6, 5.4, 14.5, 0.65, 6.8), fid);
      LMK.put(matWarmSoffit, box(fW, 0, 2.5, 5.15, 13.0, 0.22, 5.6), fid);
      for (const du of [-6.0, 6.0]) LMK.put(matAluSilver, cyl(...fW.P(du, 5.2), -0.2, 5.65, 0.26, 0.24, 8), fid);
      const sMerc = mkOfficialLogoMat(ctx, 'mercure', {
        mode: 'fascia', bg: '#4e1f2d', accent: '#d4a63a', invertDarkToWhite: true,
        wPx: 1024, hPx: 320, glowCol: 'vec3(1.0, 0.94, 0.96)', nightGain: 1.85,
      });
      /* Mounted squarely ON TOP of canopy fascia (dv = 5.85, y = 6.05 -> 8.45) embedded into canopy slab! */
      mountLogoOnEdge(ctx, eW, cx, cz, 7.15, 10.2, 2.3, sMerc, 5.95, {
        mat: matAluSilver, backOff: 5.35, fid, label: 'Mercure_Canopy',
      });
      const sMercRoof = mkOfficialLogoMat(ctx, 'mercure', {
        mode: 'cutout', invertDarkToWhite: true,
        wPx: 768, hPx: 320, glowCol: 'vec3(1.0, 0.92, 0.96)', nightGain: 2.15,
      });
      mountLogoOnEdge(ctx, eW, cx, cz, H - 2.6, 11.5, 4.0, sMercRoof, 0.26, { label: 'Mercure_Roof' });
    }
  });

  /* E3) MAHKAMAH KONSTITUSI REPUBLIK INDONESIA (w497570492, 68m — 1:1 MK_RI.JPG!)
         9 monumental fluted cream-marble Corinthian columns on grand granite steps, bold carved MAHKAMAH KONSTITUSI
         entablature, green-copper ribbed neoclassical dome, & stepped white-and-sky-blue ziggurat tower behind! */
  addDet('w497570492', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = 68;
    const uS = o.u1 - o.u0, vS = o.v1 - o.v0, uM = (o.u0 + o.u1) * 0.5, vM = (o.v0 + o.v1) * 0.5;
    /* Stepped neoclassical white-and-sky-blue ziggurat office tower occupying western 68% of footprint */
    LMK.put(matMkSkyGls, ext([scaleR(ring, 0.980)], 0, 22), fid);
    LMK.put(matMkMarble, ext([scaleR(ring, 1.002)], 0, 4.2), fid);
    LMK.put(matMkMarble, ext([scaleR(ring, 1.002)], 19.2, 22), fid);
    const tU = uM - uS * 0.14;
    /* Tier 1 (y=22..46m), Tier 2 (y=46..58m), Tier 3 (y=58..66m) stepped classical ziggurat! */
    LMK.put(matMkSkyGls, box(o, tU, vM, 22, uS * 0.52, 24, vS * 0.92), fid);
    LMK.put(matMkMarble, box(o, tU, vM, 45.2, uS * 0.56, 1.4, vS * 0.96), fid);
    LMK.put(matMkSkyGls, box(o, tU, vM, 46.6, uS * 0.38, 11.4, vS * 0.72), fid);
    LMK.put(matMkMarble, box(o, tU, vM, 57.6, uS * 0.42, 1.2, vS * 0.76), fid);
    LMK.put(matMkMarble, box(o, tU, vM, 58.8, uS * 0.24, 6.2, vS * 0.46), fid);
    LMK.put(matAluSilver, cyl(...o.P(tU, vM), 65.0, 9.5, 0.45, 0.08, 6), fid); // crowning spire mast
    /* Dense crisp classical white pilasters up the stepped ziggurat faces (mk_ri.jpg!) */
    for (let v = -vS * 0.42; v <= vS * 0.42; v += 2.8) {
      LMK.put(matMkMarble, box(o, tU + uS * 0.265, vM + v, 22, 0.75, 23.5, 0.58), fid);
    }
    /* GREEN-COPPER RIBBED NEOCLASSICAL DOME sitting right behind the front portico (mk_ri.jpg!) */
    const [dmX, dmZ] = o.P(uM + uS * 0.14, vM);
    const dmR = Math.min(vS * 0.36, 9.2);
    LMK.put(matMkMarble, cyl(dmX, dmZ, 22.0, 2.2, dmR + 0.6, dmR + 0.3, 24), fid);
    LMK.put(matMkCopper, new THREE.SphereGeometry(dmR, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(1, 0.78, 1).translate(dmX, 24.0, dmZ), fid);
    LMK.put(matMkMarble, cyl(dmX, dmZ, 24.0 + dmR * 0.74, 2.6, 2.1, 1.9, 12), fid);
    LMK.put(matMkCopper, new THREE.SphereGeometry(1.9, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5).translate(dmX, 26.5 + dmR * 0.74, dmZ), fid);
    /* MONUMENTAL 9-COLUMN CORINTHIAN PORTICO & GRAND GRANITE STEPS facing Monas East (+X), embedded -0.8m INTO wall! */
    const eE = pickFacingEdge(ring, cx, cz, 1, 0, 12);
    if (eE) {
      const pFr = frame(eE.mx + eE.ox * 2.8, eE.mz + eE.oz * 2.8, Math.atan2(-eE.ox, eE.oz));
      const pW = Math.min(eE.l * 0.94, 26.0);
      /* Grand granite monumental approach steps */
      for (let st = 0; st < 5; st++) {
        LMK.put(stoneLM, box(pFr, 0, 3.2 + st * 0.95, 0, pW + 1.2, 2.6 - st * 0.48, 1.15), fid);
      }
      LMK.put(matMkMarble, box(pFr, 0, 0, 0, pW + 0.8, 2.6, 7.2), fid);
      /* EXACTLY 9 MONUMENTAL FLUTED CREAM-MARBLE CORINTHIAN COLUMNS (symbol of the 9 Constitutional Justices!) */
      for (let k = 0; k < 9; k++) {
        const u = -pW * 0.45 + (k / 8) * (pW * 0.90);
        LMK.put(matMkMarble, box(pFr, u, 2.4, 2.6, 1.15, 1.4, 1.15), fid);
        LMK.put(matMkMarble, cyl(...pFr.P(u, 2.4), 4.0, 13.8, 0.54, 0.46, 12), fid);
        LMK.put(matMkMarble, box(pFr, u, 2.4, 17.8, 1.32, 0.85, 1.32), fid);
      }
      /* Bold classical entablature cornice holding MAHKAMAH KONSTITUSI lettering (front face at 2.8 + 3.6 = 6.4m!) */
      LMK.put(matMkMarble, box(pFr, 0, 0, 18.65, pW + 1.4, 3.4, 7.2), fid);
      const sMk = makeSign('mkRiSign', 'MAHKAMAH KONSTITUSI', null, '#e4dfd3', '#1c1e22', '#b89642');
      mountLogoOnEdge(ctx, eE, cx, cz, 20.3, Math.min(22.5, pW * 0.88), 2.4, sMk, 6.52, { mat: matMkMarble, backOff: 5.9, fid, label: 'MK_RI_Portico' });
    }
  });

  /* E4) GALERI NASIONAL INDONESIA (w201183548, w201183537, w157490014 — 1:1 GALNAS.JPG!)
         Pure-white Dutch-Indies colonial art galleries, bright terracotta hipped/gabled roofs + white gable dormer,
         dark basalt stepped front courtyard, iconic silver geometric steel sculpture, & twin rows of tall royal palms! */
  buildColonialHeritage('w201183548', 12.2, -1, 0, 'GALERI NASIONAL INDONESIA', 'JL. MEDAN MERDEKA TIMUR NO. 14');
  buildColonialHeritage('w201183537', 11.5, -1, 0);
  buildColonialHeritage('w157490014', 12.0, -1, 0);
  /* Signature Galeri Nasional entrance plaza: dark basalt steps, silver modernist sculpture, & twin royal palm avenue (galnas.jpg!) */
  {
    const fid = BID.get('w201183548') ?? -1;
    const gx = 482.5, gz = -588.0;
    LMK.put(matAndesite,  new THREE.BoxGeometry(20, 0.48, 15).translate(gx, 0.24, gz), fid);
    LMK.put(matBlackGran, new THREE.BoxGeometry(2.6, 2.4, 2.6).translate(gx, 1.65, gz), fid);
    /* Modernist twisted silver geometric steel sculpture on black granite plinth (center of galnas.jpg!) */
    LMK.put(matAluSilver, new THREE.TorusGeometry(2.1, 0.28, 6, 6).rotateY(0.45).translate(gx, 4.9, gz), fid);
    LMK.put(matAluSilver, new THREE.BoxGeometry(5.6, 0.32, 0.32).rotateZ(0.68).translate(gx + 0.6, 5.1, gz), fid);
    /* Twin avenue of tall royal palms flanking the entrance walkway */
    for (const dx of [-6, 0, 6]) for (const dz of [-7.5, 7.5]) {
      addPalm(gx + dx, gz + dz, 0.20, 12.5, fid);
    }
  }

  /* E5) GEDUNG PERTAMINA PUSAT (w314516557 parts w659012887 77m & w1551879323 28m — MONAS_SELATAN.JPG!)
         Skip raw OSM parts via LMSKIP and build the unmistakable crisp-white vertical-slit Pertamina HQ monolith + arrow logo! */
  {
    const pTower = REC.p.find(p => p.id === 'w659012887');
    const pPod   = REC.p.find(p => p.id === 'w1551879323');
    const fid    = BID.get('w314516557') ?? -1;
    if (pTower) {
      LMSKIP.add('w659012887');
      const rg = orient(pTower.r.map(pts2))[0];
      const o = obbOf(rg), [cx, cz] = centroid(rg), H = 77;
      LMK.put(matAndesite,  ext([rg], 0, 3.0), fid);
      LMK.put(matDanaWhite, ext([rg], 3.0, H), fid);
      /* Iconic recessed dark vertical window slits on front/back faces, clean pure-white side shear walls (monas_selatan.jpg!) */
      for (const e of edges(rg, 16)) {
        const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
        const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
        if (e.l > 42) {
          for (let s = 4.0; s < e.l - 3.5; s += 3.6) {
            LMK.put(matPerpDarkGls, box(e.fr, s, -0.18 * outS, 8.0, 1.35, H - 14.0, 0.36), fid);
          }
        }
      }
      LMK.put(matDarkCharc, box(o, (o.u0 + o.u1) * 0.5, (o.v0 + o.v1) * 0.5, H, (o.u1 - o.u0) * 0.88, 2.2, (o.v1 - o.v0) * 0.88), fid);
      /* REAL OFFICIAL PERTAMINA 3-arrow emblem + lettering on the iconic white wall facing Monas (-X / +Z)! */
      const sPert = mkOfficialLogoMat(ctx, 'pertamina', {
        mode: 'fascia', bg: '#f4f3ef', wPx: 1024, hPx: 320,
        glowCol: 'vec3(1.0, 0.98, 0.95)', nightGain: 1.55,
      });
      mountLogoFlushOnRing(ctx, rg, cx, cz, -1, 0.3, H - 10.5, 18.5, 5.6, sPert, {
        minL: 14, backing: { mat: matDanaWhite, fid }, label: 'Pertamina_HQ',
      });
    }
    if (pPod) {
      LMSKIP.add('w1551879323');
      const rg = orient(pPod.r.map(pts2))[0];
      const [pcx, pcz] = centroid(rg);
      const rgIn = rg.map(([x, z]) => [pcx + (x - pcx) * 0.980, pcz + (z - pcz) * 0.980]);
      LMK.put(matAndesite,  ext([rg], 0, 2.2), fid);
      LMK.put(matBalaiGls,  ext([rgIn], 2.2, 28), fid);
      for (let y = 2.2; y < 28; y += 4.2) LMK.put(matDanaWhite, ext([rg], y, y + 2.2), fid);
    }
  }

  /* E6) KEMENTERIAN KELAUTAN DAN PERIKANAN — GEDUNG MINA BAHARI 1-4 (visible behind Galeri Nasional in galnas.jpg!) */
  for (const [id, H, label] of [
    ['w157490761', 48, 'MINA BAHARI I'],
    ['w29991024',  58, 'MINA BAHARI II'],
    ['w122152078', 54, 'MINA BAHARI III'],
    ['w490024506', 58, 'MINA BAHARI IV · KKP RI'],
  ]) {
    addDet(id, ({ r, fid, ring, o, cx, cz, scaleR }) => {
      LMK.put(matAndesite,   ext([scaleR(ring, 1.006)], 0, 2.5), fid);
      LMK.put(matKkpBlueGls, ext([scaleR(ring, 0.980)], 2.5, H - 2.2), fid);
      for (let y = 2.5; y < H - 2.2; y += 3.8) {
        LMK.put(matDanaWhite, ext([scaleR(ring, 1.002)], y, y + 1.35), fid);
      }
      for (const e of edges(ring, 12)) {
        const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
        const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
        /* Crisp white flanking structural piers with central deep ocean-blue glass bay (galnas.jpg right background!) */
        LMK.put(matDanaWhite, box(e.fr, e.l * 0.16, -0.32 * outS, 2.5, e.l * 0.28, H - 2.5, 0.52), fid);
        LMK.put(matDanaWhite, box(e.fr, e.l * 0.84, -0.32 * outS, 2.5, e.l * 0.28, H - 2.5, 0.52), fid);
      }
      LMK.put(matDanaWhite, ext([scaleR(ring, 1.012)], H - 2.2, H + 0.6), fid);
      if (id === 'w29991024' || id === 'w490024506') {
        const sKkp = makeSign('kkpSign_' + id, 'KEMENTERIAN KELAUTAN & PERIKANAN', label, '#f4f3ef', '#0f4c81', '#1687c7');
        mountLogoFlushOnRing(ctx, scaleR(ring, 1.012), cx, cz, -1, 0, H - 0.8, 22, 2.4, sKkp, {
          minL: 12, off: 0.46, backing: { mat: matDanaWhite, fid }, label: 'KKP_' + id,
        });
      }
    });
  }
}
