import * as THREE from 'three';
import { mkOfficialLogoMat, mountLogoOnEdge, mountLogoOnFrame, mountLogoFlushOnRing, pickEdgeFacing } from './official-logos.js';

/**
 * Curated metadata & real-world heights for Wave 2: Bundaran HI & Thamrin Nine Showcase.
 * Exported and spread into `PETOJO_CURATION` in `osm-buildings.js` so zero OSM boxes clip!
 */
export const THAMRIN_NINE_HI_CURATION = {
  w120691276: { n: 'Hotel Indonesia Kempinski Jakarta', h: 56, st: 3, t: 'hotel', own: true, note: 'Hotel Indonesia Kempinski Jakarta (1962, Abel Sorensen / Bung Karno Heritage): sayap T-shape berjendela pita hijau-toska, sirip balkon sun-breaker putih 14 lantai, mahkota deret kanopi lengkung barrel-vault scalloped putih, & lambang resmi emas Kempinski.' },
  w1340527906:{ n: 'Kempinski Private Residences', h: 215, st: 3, t: 'apartments', own: true, note: 'Kempinski Private Residences (57 lantai, 215 m): menara hunian ultra-mewah sampanye-kaca hangat di kompleks Grand Indonesia / Hotel Indonesia.' },
  w374263985: { n: 'Mandarin Oriental Jakarta', h: 114, st: 3, t: 'hotel', own: true, note: 'Mandarin Oriental Jakarta (27 lantai, 114 m, Bundaran HI): menara grid beton putih-krem 11-bay jendela gelap, logo resmi kipas emas 11 bilah MANDARIN ORIENTAL, podium sudut chamfer berbungkus kisi diamond putih 3D, 3 panel LED videotron sudut, & taman kolam tropis Level 5.' },
  w120691360: { n: 'Wisma Nusantara', h: 117.5, st: 3, t: 'office', own: true, note: 'Wisma Nusantara (1972, 30 lantai, 117,5 m): pencakar langit rangka baja pertama Jakarta berpanel komposit putih-krem bersih, dinding geser samping putih pejal, 3 modul bertingkat, & lobi kaca double-height berpalem raja.' },
  w120691230: { n: 'Pullman Jakarta Indonesia Thamrin CBD', h: 45, st: 3, t: 'hotel', own: true, note: 'Pullman Jakarta Indonesia (14 lantai, 45 m, Jl. M.H. Thamrin): fasad putih-perak berpita sunshade horizontal tipis, podium kaca lebar bertiang putih, & huruf atap 3D resmi pullman.' },
  w851599141: { n: 'Autograph Tower · Thamrin Nine', h: 383, st: 3, t: 'office', own: true, note: 'Autograph Tower Thamrin Nine (KPF, 383 m, 75 lantai — gedung tertinggi di Indonesia & Belahan Bumi Selatan): fasad kaca biru-perak ber-louver horizontal halus, lekukan vertikal bertingkat, kotak kaca observatorium kantilever UP at Thamrin Nine, & spire bercahaya.' },
  w120827509: { n: 'UOB Plaza · Thamrin Nine', h: 194, st: 3, t: 'office', own: true, note: 'UOB Plaza Thamrin Nine (42 lantai, 194 m): arsitektur ikonik tumpukan kubus kaca biru-toska bergeser (offset stacked cubes), sabuk mekanikal gelap, mahkota biru navy, & logo resmi UOB.' },
  w120827474: { n: 'Chubb Square · Thamrin Nine', h: 60, st: 3, t: 'office', own: true, note: 'Chubb Square Thamrin Nine: menara podium kaca reflektif gelap berbingkai pilar batu terang, kanopi kisi atap kantilever, & logo resmi Chubb.' },
  w120691263: { n: 'The City Tower (ICBC Tower)', h: 150, st: 3, t: 'office', own: true, note: 'The City Tower / ICBC Tower (32 lantai, 150 m, Jl. M.H. Thamrin No. 81): fasad kaca biru kobalt melengkung, mahkota rangka space-frame perak miring diagonal ikonik, & logo resmi ICBC.' },
  w120827503: { n: 'Graha Mandiri (Imam Bonjol)', h: 143, st: 3, t: 'office', own: true, note: 'Graha Mandiri (32 lantai, 143 m, Jl. Imam Bonjol No. 61): menara oktagonal putih-biru berpita horizontal khas & logo resmi Bank Mandiri di mahkota.' },
};

/**
 * Wave 2: Photo-Verified Bundaran HI & Thamrin Nine Architectural Showcase.
 * Uses `archSolidPBR` and `archGlassPBR` exclusively so every tower automatically
 * inherits 512px PBR bump, analytical micro-bevel, tropical rain weathering, and
 * 3D Interior Parallax (`evalInteriorV2`) synced to Time-of-Day `uHour`.
 */
export function initThamrinNineHI(ctx) {
  const { frame } = ctx.LK;
  const {
    BID, FT, LMK, LMSKIP, REC,
    addDet, archGlassPBR, archSolidPBR, box, centroid, cyl, edges, ext,
    goldM, hoverable, lbGlow, matAndesite, matDarkCharc, matLeafD, matLeafL,
    matWhiteClean, obbOf, orient, patch, pts2, rep, scene, spireM, stoneLM,
    w1Bronze, w1Champ, w1Green, w1PO, w1Pool, woodLM,
  } = ctx;

  /* ---- Bespoke Photo-Verified PBR Materials (Unified with City Shader Grammar!) ---- */
  const matCreamWhite = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdad5c9, roughness: 0.48, metalness: 0.05 }), 'hiCreamW', { scale: 0.34, wetK: 0.18 });
  const matPureWhite  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe0dfd8, roughness: 0.44, metalness: 0.06 }), 'hiPureW',  { scale: 0.32, wetK: 0.16 });
  const matWarmStone  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xded5c4, roughness: 0.50, metalness: 0.06 }), 'hiWarmSt', { scale: 0.36, wetK: 0.20 });
  const matAluSilver  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xcbd3dc, roughness: 0.26, metalness: 0.68 }), 'hiAluSil', { scale: 0.36, wetK: 0.14 });
  const matNavyCrown  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x162b4d, roughness: 0.34, metalness: 0.24 }), 'hiNavyCr', { scale: 0.38, wetK: 0.16 });
  const matDarkSteel  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x242a32, roughness: 0.36, metalness: 0.52 }), 'hiDkStl',  { scale: 0.40, wetK: 0.16 });
  const matTeakDeck   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8b6744, roughness: 0.68, metalness: 0.04 }), 'hiTeak',   { scale: 0.44, wetK: 0.24 });

  const matKempTealG  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x145e5c, roughness: 0.07, metalness: 0.16, ...w1PO }), 'hiKempG', { floorH: 3.4, bayW: 2.2, envBoost: 1.85, nightLit: 1.55, warmTint: true });
  const matMoDarkG    = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x162230, roughness: 0.06, metalness: 0.14, ...w1PO }), 'hiMoG',   { floorH: 3.5, bayW: 2.2, envBoost: 1.65, nightLit: 1.70, warmTint: true });
  const matWismaBlueG = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1f3a54, roughness: 0.07, metalness: 0.16, ...w1PO }), 'hiWismaG',{ floorH: 3.5, bayW: 2.1, envBoost: 1.75, nightLit: 1.15 });
  const matAutoGlass  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x4b7496, roughness: 0.05, metalness: 0.22, ...w1PO }), 'hiAutoG', { floorH: 4.0, bayW: 2.0, envBoost: 2.05, nightLit: 1.10 });
  const matUobTealG   = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1b718a, roughness: 0.05, metalness: 0.20, ...w1PO }), 'hiUobG',  { floorH: 3.8, bayW: 2.1, envBoost: 2.00, nightLit: 1.15 });
  const matIcbcBlueG  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x185fa6, roughness: 0.05, metalness: 0.22, ...w1PO }), 'hiIcbcG', { floorH: 3.9, bayW: 2.0, envBoost: 2.05, nightLit: 1.15 });
  const matChubbDarkG = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1c2b3a, roughness: 0.06, metalness: 0.18, ...w1PO }), 'hiChubG', { floorH: 3.8, bayW: 2.2, envBoost: 1.85, nightLit: 1.15 });

  const matCoolLed = patch(new THREE.MeshStandardMaterial({ color: 0xeaf6ff, roughness: 0.18, emissive: 0x90d2ff, emissiveIntensity: 0.08 }), 'hiCoolLed', sh => {
    hoverable(sh);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float _hhL = uHour < 12.0 ? uHour + 24.0 : uHour;
        float _ledOn = smoothstep(17.65, 17.95, _hhL) * (1.0 - smoothstep(29.45, 29.75, _hhL));
        totalEmissiveRadiance += vec3(0.75, 1.12, 1.55) * (0.03 + 1.35 * max(uNight * 0.5, _ledOn)); }`);
  });
  const matWarmLed = patch(new THREE.MeshStandardMaterial({ color: 0xfff0cc, roughness: 0.20, emissive: 0xffce72, emissiveIntensity: 0.08 }), 'hiWarmLed', sh => {
    hoverable(sh);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float _hhL = uHour < 12.0 ? uHour + 24.0 : uHour;
        float _ledOn = smoothstep(17.55, 17.85, _hhL) * (1.0 - smoothstep(29.55, 29.85, _hhL));
        totalEmissiveRadiance += vec3(1.25, 0.92, 0.45) * (0.03 + 1.30 * max(uNight * 0.5, _ledOn)); }`);
  });
  /* Animated Mandarin Oriental Bundaran HI 3-Panel Digital Videotron Shader (vivid daytime + luminous dusk/night!) */
  const matMoVideotron = patch(new THREE.MeshStandardMaterial({ color: 0x264488, roughness: 0.16, metalness: 0.10 }), 'moVtronMat', sh => {
    hoverable(sh);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
      { float _t = uTime * 0.22;
        float _cyc = fract(_t * 0.14);
        vec2 _uv = vec2((vWPos.x + vWPos.z) * 0.045, vWPos.y * 0.08);
        float _w = 0.5 + 0.5 * sin(_uv.x * 4.5 + _t * 2.2 + sin(_uv.y * 3.0 - _t));
        vec3 _cA = mix(vec3(0.10, 0.42, 0.88), vec3(0.76, 0.62, 0.96), smoothstep(0.25, 0.65, _cyc));
        vec3 _cB = mix(vec3(0.06, 0.72, 0.82), vec3(0.96, 0.76, 0.34), smoothstep(0.55, 0.90, _cyc));
        diffuseColor.rgb = mix(_cA, _cB, _w); }`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * mix(0.55, 1.55, smoothstep(0.05, 0.65, uNight));`);
  });

  const putCrownLed = (mat, fr, u0, v0, y, L, W, h = 0.28, fid = -1) => {
    const t = 0.52;
    LMK.put(mat, box(fr, u0, v0 + W * 0.5 - t * 0.5, y, L, h, t), fid);
    LMK.put(mat, box(fr, u0, v0 - W * 0.5 + t * 0.5, y, L, h, t), fid);
    LMK.put(mat, box(fr, u0 + L * 0.5 - t * 0.5, v0, y, t, h, Math.max(0.5, W - t * 2)), fid);
    LMK.put(mat, box(fr, u0 - L * 0.5 + t * 0.5, v0, y, t, h, Math.max(0.5, W - t * 2)), fid);
  };
  const addPalm = (x, z, y0, H, fid) => {
    LMK.put(stoneLM, cyl(x, z, y0, 0.45, 0.56, 0.48, 6), fid);
    LMK.put(woodLM,  cyl(x, z, y0 + 0.45, H, 0.22, 0.14, 7), fid);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const f = frame(x, z, a);
      LMK.put(k % 2 ? matLeafD : matLeafL, box(f, 1.45, 0, y0 + H + 0.14, 2.6, 0.20, 0.68), fid);
    }
  };

  /* ============================================================================
     1) HOTEL INDONESIA KEMPINSKI (w120691276, 56 m, 1962) + KEMPINSKI RESIDENCES (w1340527906, 215 m)
        1:1 kempinski_hi_1.jpg:
        - Emerald-teal recessed ribbon glazing wrapped by 14 crisp white cantilevered sun-breaker floor balconies
        - UNMISTAKABLE ROW OF WHITE SCALLOPED BARREL-VAULT ARCHED ROOF CANOPIES along the Bundaran HI ridge!
        - Cream-stone end-piers & porte-cochère entrance + REAL OFFICIAL GOLDEN KEMPINSKI CREST LOGO (`kempinski.png`)!
     ============================================================================ */
  addDet('w120691276', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const POD = 9.2, H = 52.5;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.005)], 0, 1.6), fid);
    LMK.put(matWarmStone, ext([scaleR(ring, 0.996)], 1.6, POD), fid);
    /* Main 14-floor heritage slab: emerald-teal continuous horizontal window glass behind white concrete brise-soleil */
    LMK.put(matKempTealG, ext([scaleR(ring, 0.980)], POD, H), fid);
    /* 14 crisp white cantilevered horizontal sun-breaker ledges wrapping the entire T-shape footprint (kempinski_hi_1.jpg!) */
    for (let y = POD + 0.4; y <= H; y += 3.15) {
      LMK.put(matPureWhite, ext([scaleR(ring, 1.008)], y, y + 0.68), fid);
    }
    /* Fine vertical structural concrete mullions + clean cream-stone shear-wall corner piers */
    for (const e of edges(ring, 12)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      for (let s = 3.2; s < e.l - 2.6; s += 4.2) {
        LMK.put(matCreamWhite, box(e.fr, s, -0.28 * outS, POD, 0.36, H - POD, 0.55), fid);
      }
      if (e.l > 28) {
        LMK.put(matWarmStone, box(e.fr, 1.4, -0.42 * outS, 1.6, 2.8, H - 1.0, 0.95), fid);
        LMK.put(matWarmStone, box(e.fr, e.l - 1.4, -0.42 * outS, 1.6, 2.8, H - 1.0, 0.95), fid);
      }
    }
    /* ICONIC WHITE SCALLOPED BARREL-VAULT ARCHED ROOFTOP CANOPIES (1:1 kempinski_hi_1.jpg!) */
    LMK.put(matDarkSteel, ext([scaleR(ring, 0.995)], H, H + 0.6), fid);
    const eFront = pickEdgeFacing(edges, ring, cx, cz, 0.72, -0.68, 22);
    if (eFront) {
      const nArch = Math.max(6, Math.min(12, Math.round(eFront.l / 8.0)));
      const aSpan = eFront.l / nArch;
      const aR = aSpan * 0.48;
      const yawE = Math.atan2(-eFront.ox, eFront.oz);
      for (let k = 0; k < nArch; k++) {
        const s = (k + 0.5) * aSpan;
        const [ax, az] = eFront.fr.P(s, 0);
        const vx = ax - eFront.ox * 3.8, vz = az - eFront.oz * 3.8;
        const vGeo = new THREE.CylinderGeometry(aR, aR, 8.8, 12, 1, false, 0, Math.PI);
        vGeo.rotateZ(Math.PI * 0.5);
        vGeo.rotateX(Math.PI * 0.5);
        vGeo.scale(1, 0.62, 1);
        vGeo.rotateY(-yawE);
        vGeo.translate(vx, H + 0.55, vz);
        LMK.put(matPureWhite, vGeo, fid);
      }
      /* Warm illuminated cove strip under roof parapet + classic Porte-Cochère embedded -0.9m INTO facade (-0.9 -> +7.3m)! */
      const fDrop = frame(eFront.mx + eFront.ox * 3.2, eFront.mz + eFront.oz * 3.2, yawE);
      LMK.put(matPureWhite, box(fDrop, 0, 0, 5.8, Math.min(26, eFront.l * 0.36), 0.72, 8.2), fid);
      LMK.put(matWarmLed,   box(fDrop, 0, 0, 5.58, Math.min(24, eFront.l * 0.33), 0.16, 7.2), fid);
      for (const su of [-9, -3, 3, 9]) LMK.put(matWarmStone, cyl(...fDrop.P(su, 3.4), -0.2, 6.05, 0.36, 0.30, 8), fid);
      /* REAL OFFICIAL KEMPINSKI GOLD LOGO (`kempinski.png`) bolted squarely ON TOP of canopy fascia + flush on upper facade! */
      const sKemp = mkOfficialLogoMat(ctx, 'kempinski', {
        mode: 'fascia', bg: '#221f1c', border: '#d4af5a', forceMonoColor: '#e8c776',
        wPx: 1024, hPx: 420, glowCol: 'vec3(1.12, 0.94, 0.54)', nightGain: 1.95,
      });
      mountLogoOnEdge(ctx, eFront, cx, cz, 8.35, 13.0, 3.8, sKemp, 7.15, {
        mat: matDarkSteel, backOff: 6.55, fid, label: 'Kempinski_Canopy',
        rooftop: { roofY: 6.45, postMat: matDarkSteel, fid },
      });
      const sKempTop = mkOfficialLogoMat(ctx, 'kempinski', {
        mode: 'cutout', forceMonoColor: '#efd082',
        wPx: 1024, hPx: 420, glowCol: 'vec3(1.18, 0.96, 0.52)', nightGain: 2.25, dayGlow: 0.15,
      });
      const mKTop = mountLogoFlushOnRing(ctx, scaleR(ring, 1.008), cx, cz, 0.72, -0.68, H - 3.6, 17.5, 5.6, sKempTop, {
        minL: 20, off: 0.62, backing: { mat: matDarkSteel, backOff: -0.45, fid }, label: 'Kempinski_Top',
      });
      const eEast = pickEdgeFacing(edges, scaleR(ring, 1.008), cx, cz, 1, 0, 14);
      if (eEast && (!mKTop || Math.hypot(eEast.mx - mKTop.edge.mx, eEast.mz - mKTop.edge.mz) > 3)) {
        const sKempSide = mkOfficialLogoMat(ctx, 'kempinski', {
          mode: 'fascia', bg: '#f4efe4', border: '#c5a14e',
          wPx: 768, hPx: 320, glowCol: 'vec3(1.08, 0.94, 0.62)', nightGain: 1.75,
        });
        mountLogoOnEdge(ctx, eEast, cx, cz, H - 5.0, Math.min(14.5, eEast.l * 0.55), 4.8, sKempSide, 0.62, {
          mat: matWarmStone, backOff: -0.45, fid, label: 'Kempinski_Side',
        });
      }
    }
    if (fid >= 0) Object.assign(FT[fid], { top: H + 6, hTxt: '56 m (14 lantai, Heritage 1962)', hSrc: 'Hotel Indonesia Kempinski Jakarta: fasad pita kaca hijau-toska + 14 lantai sun-breaker putih + mahkota kubah lengkung scalloped + logo resmi Kempinski.' });
  });

  /* Kempinski Private Residences (w1340527906, 215 m luxury high-rise tower behind Hotel Indonesia) */
  addDet('w1340527906', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = 215, POD = 24;
    LMK.put(matWarmStone, ext([scaleR(ring, 1.004)], 0, POD), fid);
    LMK.put(matMoDarkG,   ext([scaleR(ring, 0.985)], POD, H - 10), fid);
    for (let y = POD + 4; y < H - 10; y += 7.2) {
      LMK.put(matWarmStone, ext([scaleR(ring, 1.002)], y, y + 0.72), fid);
    }
    for (const e of edges(ring, 10)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      for (const frac of [0.14, 0.50, 0.86]) {
        LMK.put(w1Champ, box(e.fr, e.l * frac, -0.35 * outS, POD, 1.45, H - POD - 6, 0.85), fid);
      }
    }
    /* Stepped luxury penthouse crown + thin perimeter champagne LED halo */
    LMK.put(matWarmStone, ext([scaleR(ring, 1.012)], H - 10.5, H - 8.5), fid);
    LMK.put(matMoDarkG,   ext([scaleR(ring, 0.88)], H - 8.5, H), fid);
    LMK.put(matDarkSteel, ext([scaleR(ring, 0.87)], H, H + 0.45), fid);
    for (const e of edges(scaleR(ring, 0.89), 3)) {
      LMK.put(matWarmLed, box(e.fr, e.l * 0.5, 0, H + 0.2, e.l + 0.12, 0.38, 0.42), fid);
    }
  });

  /* ============================================================================
     2) MANDARIN ORIENTAL JAKARTA (w374263985 + w374263986, 114 m — 1:1 FOTO 2024 mandarin_oriental_0.jpg!)
        - Pure off-white/cream precast grid tower with 11-bay dark rectangular punched windows + fluted side shear walls
        - REAL OFFICIAL GOLDEN 11-BLADE MANDARIN ORIENTAL FAN + SERIF WORDMARK on the broad white attic wall facing Bundaran HI!
        - Chamfered Bundaran HI podium wrapped in 3D white perforated diamond-lattice screen + 3-PANEL GIANT CORNER VIDEOTRON!
        - Lush green Level-5 rooftop pool garden with teal umbrellas overlooking Bundaran HI!
     ============================================================================ */
  addDet('w374263985', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    LMSKIP.add('w374263986');
    const mp = REC.p.find(p => p.id === 'w374263986');
    const rShaft = mp ? orient(mp.r.map(pts2))[0] : scaleR(ring, 0.62);
    const oS = obbOf(rShaft);
    const [sx, sz] = oS.P((oS.u0 + oS.u1) * 0.5, (oS.v0 + oS.v1) * 0.5);
    /* Guarantee the broad 11-bay windowed facade (±v) + Golden Fan Logo face straight NW toward Bundaran HI (-514, 1280)! */
    const hiDx = -514 - sx, hiDz = 1280 - sz;
    const hiLen = Math.hypot(hiDx, hiDz) || 1;
    const hnx = hiDx / hiLen, hnz = hiDz / hiLen;
    const swapAxis = Math.abs(oS.u[0] * hnx + oS.u[1] * hnz) > Math.abs(oS.v[0] * hnx + oS.v[1] * hnz);
    const fMO = frame(sx, sz, swapAxis ? oS.a + Math.PI * 0.5 : oS.a);
    const ML = Math.max(36, (swapAxis ? oS.W : oS.L) - 0.8);
    const MW = Math.max(24, (swapAxis ? oS.L : oS.W) - 0.8);
    const POD = 18.0, H = 114.0, ATTIC = 101.0;

    /* 2A) Chamfered Bundaran HI Podium (0 -> 18 m): warm cream limestone base + overhanging cantilevered upper fascia! */
    LMK.put(matAndesite,  ext([scaleR(ring, 0.94)], 0, 1.8), fid);
    LMK.put(matWarmStone, ext([scaleR(ring, 0.95)], 1.8, 7.6), fid);
    LMK.put(matCreamWhite,ext([scaleR(ring, 1.005)], 7.6, POD), fid);
    LMK.put(matDarkSteel, ext([scaleR(ring, 1.010)], POD - 0.6, POD + 0.55), fid);
    /* Iconic 3D white perforated diamond-lattice facade screen wrapping the NW/W/N podium flanks (mandarin_oriental_0.jpg!) */
    for (const e of edges(ring, 10)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      LMK.put(matDarkSteel, box(e.fr, e.l * 0.5, -0.18 * outS, 7.8, e.l - 0.6, POD - 8.6, 0.24), fid);
      for (let s = 1.6; s < e.l - 1.2; s += 2.2) {
        LMK.put(matPureWhite, box(e.fr, s, -0.45 * outS, 7.8, 0.42, POD - 8.4, 0.55), fid);
      }
      for (let y = 9.2; y < POD - 0.8; y += 2.6) {
        LMK.put(matPureWhite, box(e.fr, e.l * 0.5, -0.42 * outS, y, e.l - 0.4, 0.34, 0.48), fid);
      }
    }
    /* GIANT 3-PANEL CORNER LED VIDEOTRON BILLBOARD wrapping the Bundaran HI NW corner of the podium (1:1 mandarin_oriental_0.jpg!) */
    const eNW = pickEdgeFacing(edges, ring, cx, cz, -0.72, -0.68, 12);
    const eW  = pickEdgeFacing(edges, ring, cx, cz, -1.0,  0.0,  12);
    const eN  = pickEdgeFacing(edges, ring, cx, cz,  0.0, -1.0,  12);
    for (const ev of [eNW, eW, eN]) {
      if (!ev) continue;
      const vW = Math.min(20, ev.l * 0.54), vH = 9.6;
      /* Videotron casing embedded -0.20m INTO podium wall so ZERO gap from any side angle! */
      const vFr = frame(ev.mx + ev.ox * 0.45, ev.mz + ev.oz * 0.45, Math.atan2(-ev.ox, ev.oz));
      LMK.put(matDarkSteel,   box(vFr, 0, -0.10, 7.5, vW + 0.8, vH + 0.8, 1.10), fid);
      LMK.put(matMoVideotron, box(vFr, 0,  0.46, 7.9, vW, vH, 0.18), fid);
    }
    /* Level-5 Lush Rooftop Garden Deck + Turquoise Swimming Pool + Teal Sun Umbrellas facing Bundaran HI! */
    const fPool = frame(cx - 8, cz - 14, 0.35);
    LMK.put(matTeakDeck, box(fPool, 0, 0, POD + 0.25, 34, 0.36, 22), fid);
    LMK.put(matLeafL,    box(fPool, -12, -6, POD + 0.42, 11, 0.95, 9), fid);
    LMK.put(matLeafD,    box(fPool,  12, -5, POD + 0.42, 11, 1.15, 10), fid);
    LMK.put(w1Pool,      box(fPool, 0, 1.5, POD + 0.58, 18, 0.28, 9), fid);
    for (const dx of [-5, 0, 5]) {
      LMK.put(matPureWhite, cyl(...fPool.P(dx, -4.5), POD + 0.6, 2.4, 0.08, 0.08, 6), fid);
      LMK.put(w1Pool, new THREE.ConeGeometry(1.55, 0.55, 8).translate(...(() => { const p = fPool.P(dx, -4.5); return [p[0], POD + 3.0, p[1]]; })()), fid);
    }
    addPalm(cx - 22, cz - 14, POD + 0.4, 7.5, fid);
    addPalm(cx + 12, cz - 24, POD + 0.4, 7.2, fid);

    /* 2B) MAIN TOWER (18 -> 114 m): Pure Cream-White Precast Grid + Deep Dark Rectangular Windows (1:1 mandarin_oriental_0.jpg!) */
    LMK.put(matMoDarkG,    box(fMO, 0, 0, POD, ML - 0.6, ATTIC - POD, MW - 0.6), fid);
    /* Pure white side shear walls with fine vertical flutes */
    for (const su of [-1, 1]) {
      LMK.put(matCreamWhite, box(fMO, su * (ML * 0.5 - 0.9), 0, POD, 2.4, H - POD, MW + 0.3), fid);
      for (let v = -MW * 0.42; v <= MW * 0.42; v += 3.2) {
        LMK.put(matPureWhite, box(fMO, su * (ML * 0.5 + 0.32), v, POD, 0.45, H - POD, 0.65), fid);
      }
    }
    /* Crisp cream-white 11-bay punched grid mullions + horizontal spandrels on BOTH broad faces (mandarin_oriental_0.jpg!) */
    for (const sv of [-1, 1]) {
      for (let y = POD; y <= ATTIC; y += 3.65) {
        LMK.put(matCreamWhite, box(fMO, 0, sv * (MW * 0.5 + 0.06), y, ML + 0.4, 1.38, 0.68), fid);
      }
      const nBays = 11;
      for (let k = 0; k <= nBays; k++) {
        const u = -(ML - 4.4) * 0.5 + (k / nBays) * (ML - 4.4);
        LMK.put(matCreamWhite, box(fMO, u, sv * (MW * 0.5 + 0.14), POD, 0.88, ATTIC - POD + 0.6, 0.78), fid);
      }
    }
    /* Broad Iconic Pure Cream-White Attic Crown Wall (y = 101 -> 114 m) holding the Golden Fan Logo! */
    LMK.put(matCreamWhite, box(fMO, 0, 0, ATTIC, ML + 0.6, H - ATTIC, MW + 0.6), fid);
    LMK.put(matPureWhite,  box(fMO, 0, 0, H, ML + 1.0, 0.75, MW + 1.0), fid);
    LMK.put(matCreamWhite, box(fMO, 0, 0, H + 0.75, ML * 0.46, 4.4, MW * 0.44), fid); // centered white rooftop penthouse core
    /* REAL OFFICIAL MANDARIN ORIENTAL GOLDEN 11-BLADE FAN + SERIF WORDMARK (`mandarin-oriental.png`) on BOTH broad attic faces! */
    const sMoFan = mkOfficialLogoMat(ctx, 'mandarin-oriental', {
      mode: 'cutout', crop: [0.0, 0.0, 1.0, 0.82],
      wPx: 1024, hPx: 640, glowCol: 'vec3(1.18, 0.98, 0.58)', nightGain: 2.15, dayGlow: 0.12,
    });
    const logoW = Math.min(28, ML * 0.72), logoH = 11.2;
    /* Attic depth is MW + 0.6 (half = MW*0.5 + 0.30) -> flush at +0.44 (0.14m clearance)! */
    mountLogoOnFrame(ctx, fMO, 0, -MW * 0.5 - 0.44, ATTIC + 6.4, logoW, logoH, Math.PI, sMoFan, { label: 'Mandarin_Oriental_NW' });
    mountLogoOnFrame(ctx, fMO, 0,  MW * 0.5 + 0.44, ATTIC + 6.4, logoW, logoH, 0, sMoFan, { label: 'Mandarin_Oriental_SE' });
    if (fid >= 0) Object.assign(FT[fid], { top: H + 8, hTxt: '114 m (27 lantai)', hSrc: 'Mandarin Oriental Jakarta: grid putih-krem 11-bay + logo resmi kipas emas 11 bilah + podium kisi diamond 3D & 3 panel LED Bundaran HI.' });
  });

  /* ============================================================================
     3) WISMA NUSANTARA (w120691360, 117.5 m, 1972 — 1:1 FOTO 2025 pullman_real_0.jpg!)
        - Pure CRISP OFF-WHITE COMPOSITE PANEL CLADDING (fixes old wrong dark cladding!)
        - Solid white side shear walls flanking the 22-floor side bays & 30-floor central stepped core
        - Wide double-height glass & white-column modernist lobby podium + WISMA NUSANTARA lettering + royal palms!
     ============================================================================ */
  addDet('w120691360', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const Lw = o.L, Ww = o.W, fWN = frame(o.cx, o.cz, o.a);
    const POD = 10.5, MIDH = 85.0, TOPH = 117.5;
    /* Double-height transparent glass & white-column modernist lobby podium (pullman_real_0.jpg!) */
    LMK.put(matAndesite,  ext([scaleR(ring, 1.005)], 0, 1.0), fid);
    LMK.put(matWismaBlueG,ext([scaleR(ring, 0.965)], 1.0, POD - 1.2), fid);
    LMK.put(matPureWhite, ext([scaleR(ring, 1.015)], POD - 1.2, POD + 0.4), fid);
    for (const e of edges(ring, 12)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      for (let s = 2.0; s < e.l - 1.5; s += 5.0) {
        LMK.put(matPureWhite, box(e.fr, s, -0.35 * outS, 1.0, 0.48, POD - 2.0, 0.48), fid);
      }
    }
    /* Main 22-floor body (10.5 -> 85 m): SOLID WHITE SIDE SHEAR WALLS + crisp white horizontal spandrels over dark-blue ribbon windows! */
    const bodyL = Lw - 1.6, bodyW = Ww - 1.4, cL = bodyL * 0.48;
    LMK.put(matWismaBlueG, box(fWN, 0, 0, POD, bodyL - 0.6, MIDH - POD, bodyW - 0.4), fid);
    /* Iconic solid paneled white side shear walls on the left & right flanks (pullman_real_0.jpg!) */
    for (const su of [-1, 1]) {
      LMK.put(matPureWhite, box(fWN, su * (bodyL * 0.5 - bodyL * 0.13), 0, POD, bodyL * 0.26, MIDH - POD, bodyW + 0.25), fid);
    }
    for (const sv of [-1, 1]) {
      for (let y = POD + 3.2; y < MIDH; y += 3.35) {
        LMK.put(matCreamWhite, box(fWN, 0, sv * (bodyW * 0.5 + 0.12), y, cL + 0.8, 1.15, 0.46), fid);
      }
      for (let u = -cL * 0.44; u <= cL * 0.44; u += 3.2) {
        LMK.put(matPureWhite, box(fWN, u, sv * (bodyW * 0.5 + 0.18), POD, 0.34, MIDH - POD, 0.44), fid);
      }
    }
    /* Stepped Central 30-Floor Core Tower (85 -> 117.5 m) rising cleanly above the white side shoulders! */
    LMK.put(matWismaBlueG, box(fWN, 0, 0, MIDH, cL - 0.4, TOPH - MIDH, bodyW - 0.4), fid);
    for (const sv of [-1, 1]) {
      for (let y = MIDH + 3.2; y < TOPH; y += 3.35) {
        LMK.put(matCreamWhite, box(fWN, 0, sv * (bodyW * 0.5 + 0.12), y, cL + 0.6, 1.15, 0.46), fid);
      }
      for (let u = -cL * 0.44; u <= cL * 0.44; u += 3.2) {
        LMK.put(matPureWhite, box(fWN, u, sv * (bodyW * 0.5 + 0.18), MIDH, 0.34, TOPH - MIDH, 0.44), fid);
      }
    }
    for (const su of [-1, 1]) LMK.put(matPureWhite, box(fWN, su * (cL * 0.5 + 0.1), 0, MIDH, 0.85, TOPH - MIDH, bodyW + 0.2), fid);
    LMK.put(matPureWhite, box(fWN, 0, 0, TOPH, cL + 0.8, 1.1, bodyW + 0.6), fid);
    putCrownLed(matCoolLed, fWN, 0, 0, TOPH + 1.1, cL + 0.5, bodyW + 0.3, 0.28, fid);
    LMK.put(spireM, cyl(o.cx, o.cz, TOPH + 1.4, 15, 0.32, 0.12, 8), fid);
    /* Thamrin-facing Entrance Canopy embedded -1.0m INTO lobby (-1.0 -> +6.2m) + columns + anchored WISMA NUSANTARA sign! */
    const eWest = pickEdgeFacing(edges, ring, cx, cz, -1, 0, 14);
    if (eWest) {
      const fCan = frame(eWest.mx + eWest.ox * 2.6, eWest.mz + eWest.oz * 2.6, Math.atan2(-eWest.ox, eWest.oz));
      LMK.put(matPureWhite, box(fCan, 0, 0, 5.2, 18.0, 0.65, 7.2), fid);
      LMK.put(matWarmLed,   box(fCan, 0, 0, 4.98, 16.5, 0.14, 6.2), fid);
      for (const du of [-7.8, -2.6, 2.6, 7.8]) LMK.put(matPureWhite, cyl(...fCan.P(du, 2.8), -0.2, 5.45, 0.24, 0.22, 8), fid);
      const sWN = mkOfficialLogoMat(ctx, null, {
        mode: 'cutout', wPx: 1024, hPx: 160, glowCol: 'vec3(1.0, 0.98, 0.92)', nightGain: 2.0,
        extraDraw: (c, w, h) => {
          c.fillStyle = '#e8ecf0'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.font = '800 68px Georgia, serif';
          c.fillText('WISMA  NUSANTARA', w * 0.5, h * 0.52);
        },
      });
      mountLogoOnEdge(ctx, eWest, cx, cz, 6.85, 15.0, 2.0, sWN, 6.05, {
        label: 'Wisma_Nusantara_Canopy', rooftop: { roofY: 5.80, postMat: matAluSilver, fid },
      });
      for (const dk of [-14, -5, 5, 14]) {
        addPalm(eWest.mx + eWest.ox * 9.5 - eWest.oz * dk, eWest.mz + eWest.oz * 9.5 + eWest.ox * dk, 0.12, 10.5, fid);
      }
    }
    if (fid >= 0) Object.assign(FT[fid], { top: TOPH + 16, hTxt: '117,5 m (30 lantai, 1972)', hSrc: 'Wisma Nusantara (1972): panel komposit putih-krem bersih, dinding samping pejal putih, 3 modul bertingkat, & lobi kaca Thamrin.' });
  });

  /* ============================================================================
     4) PULLMAN JAKARTA INDONESIA (w120691230, 45 m — 1:1 FOTO 2025 pullman_real_1.jpg!)
        - Crisp 14-story off-white horizontal hotel slab with slender projecting horizontal sun-shade ledges
        - Wide double-height transparent glass & slender white-column podium along Jl. Thamrin
        - REAL OFFICIAL `pullman` ROOFTOP 3D STANDING LOGO (`pullman.png`) centered atop the Thamrin facade!
     ============================================================================ */
  addDet('w120691230', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const fPM = frame(o.cx, o.cz, o.a), POD = 11.2, HPM = 45.0;
    /* Wide double-height transparent glass & slender white-column podium (pullman_real_1.jpg!) */
    LMK.put(matAndesite,  ext([scaleR(ring, 1.004)], 0, 0.9), fid);
    LMK.put(matWismaBlueG,ext([scaleR(ring, 0.970)], 0.9, POD - 1.1), fid);
    LMK.put(matPureWhite, ext([scaleR(ring, 1.012)], POD - 1.1, POD + 0.35), fid);
    for (const e of edges(ring, 12)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      for (let s = 2.0; s < e.l - 1.5; s += 4.6) {
        LMK.put(matPureWhite, box(e.fr, s, -0.35 * outS, 0.9, 0.42, POD - 1.8, 0.42), fid);
      }
    }
    /* Crisp off-white 14-story hotel slab with signature continuous thin white horizontal sunshade bands (pullman_real_1.jpg!) */
    const pL = o.L * 0.86, pW = o.W * 0.54;
    LMK.put(matMoDarkG,    box(fPM, 0, 0, POD, pL - 0.4, HPM - POD, pW - 0.4), fid);
    for (const sv of [-1, 1]) {
      for (let y = POD + 0.3; y < HPM; y += 2.95) {
        LMK.put(matCreamWhite, box(fPM, 0, sv * (pW * 0.5 + 0.14), y, pL + 0.8, 1.38, 0.55), fid);
        LMK.put(matAluSilver,  box(fPM, 0, sv * (pW * 0.5 + 0.42), y + 0.45, pL + 1.0, 0.24, 0.42), fid); // slender sunshade rib
      }
      for (let u = -pL * 0.46; u <= pL * 0.46; u += 4.4) {
        LMK.put(matCreamWhite, box(fPM, u, sv * (pW * 0.5 + 0.08), POD, 0.72, HPM - POD, 0.42), fid);
      }
    }
    for (const su of [-1, 1]) LMK.put(matCreamWhite, box(fPM, su * (pL * 0.5 + 0.1), 0, POD, 1.2, HPM - POD + 0.6, pW + 0.6), fid);
    LMK.put(matPureWhite, box(fPM, 0, 0, HPM, pL + 1.2, 1.25, pW + 1.0), fid);
    putCrownLed(matWarmLed, fPM, 0, 0, HPM + 1.25, pL + 0.8, pW + 0.6, 0.24, fid);
    /* REAL OFFICIAL PULLMAN ROOFTOP STANDING LOGO (`pullman.png`) perched cleanly above the Thamrin cornice (pullman_real_1.jpg!) */
    const sPullRoof = mkOfficialLogoMat(ctx, 'pullman', {
      mode: 'cutout', forceMonoColor: '#1b2d48', double: true,
      wPx: 1024, hPx: 224, glowCol: 'vec3(0.86, 0.96, 1.0)', nightGain: 2.35, dayGlow: 0.08,
    });
    const sPullNight = mkOfficialLogoMat(ctx, 'pullman', {
      mode: 'fascia', bg: '#152236', forceMonoColor: '#ffffff',
      wPx: 1024, hPx: 224, glowCol: 'vec3(1.0, 0.98, 0.94)', nightGain: 2.05,
    });
    const eWest = pickEdgeFacing(edges, ring, cx, cz, -1, 0, 14);
    if (eWest) {
      /* Entrance canopy embedded -1.0m INTO podium (-1.0 -> +6.2m) + columns + anchored Pullman canopy plaque! */
      const fCan = frame(eWest.mx + eWest.ox * 2.6, eWest.mz + eWest.oz * 2.6, Math.atan2(-eWest.ox, eWest.oz));
      LMK.put(matPureWhite, box(fCan, 0, 0, 5.4, 24.0, 0.65, 7.2), fid);
      LMK.put(matWarmLed,   box(fCan, 0, 0, 5.18, 22.0, 0.14, 6.2), fid);
      for (const du of [-10, -3.5, 3.5, 10]) LMK.put(matPureWhite, cyl(...fCan.P(du, 2.8), -0.2, 5.65, 0.24, 0.22, 8), fid);
      mountLogoOnEdge(ctx, eWest, cx, cz, 7.05, 10.5, 2.1, sPullNight, 6.05, {
        mat: matDarkSteel, backOff: 5.50, fid, label: 'Pullman_Canopy',
        rooftop: { roofY: 6.00, postMat: matDarkSteel, fid },
      });
      for (const dk of [-22, -11, 0, 11, 22]) {
        addPalm(eWest.mx + eWest.ox * 9.8 - eWest.oz * dk, eWest.mz + eWest.oz * 9.8 + eWest.ox * dk, 0.12, 10.2, fid);
      }
    }
    /* Standing `pullman` rooftop letters bolted directly onto the TOWER ROOF SLAB `fPM` (NOT floating off podium edge!) */
    const pullSignW = Math.min(18.0, pL * 0.55);
    const vDotW = -fPM.v[0], uDotW = -fPM.u[0];
    if (Math.abs(vDotW) >= Math.abs(uDotW)) {
      const sgn = vDotW >= 0 ? 1 : -1;
      mountLogoOnFrame(ctx, fPM, 0, sgn * (pW * 0.5 - 0.15), HPM + 3.05, pullSignW, 3.4, sgn > 0 ? 0 : Math.PI, sPullRoof, {
        label: 'Pullman_Roof', rooftop: { roofY: HPM + 1.15, postMat: matDarkSteel, fid },
      });
    } else {
      const sgn = uDotW >= 0 ? 1 : -1;
      mountLogoOnFrame(ctx, fPM, sgn * (pL * 0.5 - 0.15), 0, HPM + 3.05, Math.min(16, pW * 0.85), 3.4, sgn > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, sPullRoof, {
        label: 'Pullman_Roof', rooftop: { roofY: HPM + 1.15, postMat: matDarkSteel, fid },
      });
    }
    if (fid >= 0) Object.assign(FT[fid], { top: HPM + 8, hTxt: '45 m (14 lantai)', hSrc: 'Pullman Jakarta Indonesia: fasad putih-perak berpita sunshade horizontal tipis, lobi kaca Thamrin, & logo atap resmi pullman.' });
  });

  /* ============================================================================
     5) AUTOGRAPH TOWER THAMRIN NINE (w851599141, 383 m — TALLEST BUILDING IN INDONESIA & SOUTHERN HEMISPHERE!)
        1:1 FOTO autograph_real_1.jpg (KPF):
        - Sleek silver-blue horizontal-louvered glass supertall with crisp vertical silver corner & mid crease fins
        - Stepped asymmetric upper setbacks (280m shoulder -> 348m shaft -> 383m illuminated glass crown & spire)
        - UNMISTAKABLE CANTILEVERED OPEN-TRUSS GLASS OBSERVATORY CUBE ("UP at Thamrin Nine" sky-deck!) jutting dramatically out at y = 326..352 m!
     ============================================================================ */
  addDet('w851599141', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const uS = o.u1 - o.u0, vS = o.v1 - o.v0, uM = (o.u0 + o.u1) * 0.5, vM = (o.v0 + o.v1) * 0.5;
    const POD = 24, H1 = 268, H2 = 344, H3 = 383;
    /* Podium base connecting seamlessly into Agora Mall Thamrin Nine */
    LMK.put(matAluSilver, ext([scaleR(ring, 1.008)], 0, POD), fid);
    LMK.put(matAutoGlass, ext([scaleR(ring, 0.992)], 3.0, POD - 1.5), fid);
    /* Main supertall shaft (24 -> 268 m) + stepped slender upper tower (268 -> 383 m) */
    const twU = uS * 0.88, twV = vS * 0.88;
    LMK.put(matAutoGlass, box(o, uM, vM, POD, twU, H1 - POD, twV), fid);
    /* KPF linear horizontal silver shading louvers + crisp vertical corner & crease fins */
    for (let y = POD + 6; y < H1; y += 8.0) {
      LMK.put(matAluSilver, box(o, uM, vM, y, twU + 0.6, 0.42, twV + 0.6), fid);
    }
    for (const su of [-0.5, -0.16, 0.16, 0.5]) {
      for (const sv of [-0.5, 0.5]) LMK.put(matAluSilver, box(o, uM + su * twU, vM + sv * twV, POD, 0.62, H1 - POD, 0.72), fid);
    }
    /* Upper stepped KPF pinwheel massing (268 -> 344 m -> 383 m crown) */
    LMK.put(matAutoGlass, box(o, uM - twU * 0.05, vM, H1, twU * 0.86, H2 - H1, twV * 0.84), fid);
    LMK.put(matDarkSteel, box(o, uM - twU * 0.05, vM, H1 - 1.5, twU * 0.89, 3.6, twV * 0.87), fid); // dark sky-lobby reveal band
    for (let y = H1 + 8; y < H2; y += 8.0) {
      LMK.put(matAluSilver, box(o, uM - twU * 0.05, vM, y, twU * 0.88, 0.42, twV * 0.86), fid);
    }
    /* Illuminated occupiable crown & spire volume (344 -> 383 m) */
    LMK.put(matAutoGlass, box(o, uM - twU * 0.08, vM, H2, twU * 0.74, H3 - H2, twV * 0.72), fid);
    for (let y = H2 + 6; y < H3; y += 6.5) {
      LMK.put(matAluSilver, box(o, uM - twU * 0.08, vM, y, twU * 0.76, 0.40, twV * 0.74), fid);
    }
    LMK.put(matAluSilver, box(o, uM - twU * 0.08, vM, H3 - 1.2, twU * 0.78, 1.4, twV * 0.76), fid);
    /* Crisp glowing vertical LED corner blades flush on the upper crown corners (0.74*twU x 0.72*twV) */
    for (const su of [-0.37, 0.37]) for (const sv of [-0.36, 0.36]) {
      LMK.put(matCoolLed, box(o, uM - twU * 0.08 + su * twU, vM + sv * twV, H2, 0.55, H3 - H2 + 0.6, 0.55), fid);
    }
    /* ICONIC CANTILEVERED GLASS-AND-STEEL OBSERVATORY BOX ("UP at Thamrin Nine" — deeply embedded >6m into H2 & H3!) */
    const obU = uM + twU * 0.34, obV = vM, obY = 328, obH = 26, obW = 16.5, obD = twV * 0.52;
    LMK.put(matAutoGlass, box(o, obU, obV, obY, obW, obH, obD), fid);
    /* Exposed bright silver-white outer structural diagrid/truss frame wrapping the cantilevered observatory box! */
    for (const yTr of [obY, obY + obH * 0.5, obY + obH - 0.6]) {
      LMK.put(matPureWhite, box(o, obU, obV, yTr, obW + 1.0, 0.75, obD + 1.0), fid);
    }
    for (let k = -2; k <= 2; k++) {
      LMK.put(matPureWhite, box(o, obU + k * (obW * 0.24), obV - obD * 0.52, obY, 0.52, obH + 0.4, 0.52), fid);
      LMK.put(matPureWhite, box(o, obU + k * (obW * 0.24), obV + obD * 0.52, obY, 0.52, obH + 0.4, 0.52), fid);
    }
    LMK.put(matCoolLed, box(o, obU, obV, obY - 0.4, obW + 0.6, 0.35, obD + 0.6), fid);
    /* Subtle slender communication spire atop the 383 m summit */
    LMK.put(matAluSilver, cyl(...o.P(uM - twU * 0.08, vM), H3, 18.0, 0.65, 0.14, 8), fid);
    if (fid >= 0) Object.assign(FT[fid], { top: H3 + 18, hTxt: '383 m (75 lantai — Tertinggi di Indonesia)', hSrc: 'Autograph Tower Thamrin Nine (KPF): pencakar langit tertinggi di Indonesia & Belahan Bumi Selatan dengan kotak kaca observatorium kantilever UP at Thamrin Nine.' });
  });

  /* ============================================================================
     6) UOB PLAZA THAMRIN NINE (w120827509, 194 m) & CHUBB SQUARE (w120827474, 60 m)
        1:1 FOTO 2025 uob_plaza_1.jpg:
        - ICONIC OFFSET STACKED TEAL-BLUE GLASS CUBES (alternating shifted horizontal glass blocks every 4-5 floors!)
        - Dark charcoal recessed mechanical mid-belt (y = 96..108 m)
        - Dark navy top crown panel (y = 176..194 m) holding the REAL OFFICIAL RED 5-BAR + WHITE `UOB` LOGO!
     ============================================================================ */
  addDet('w120827509', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const uS = o.u1 - o.u0, vS = o.v1 - o.v0, uM = (o.u0 + o.u1) * 0.5, vM = (o.v0 + o.v1) * 0.5;
    const POD = 18, MID0 = 96, MID1 = 107, CROWN0 = 176, H = 194;
    LMK.put(matDarkSteel, ext([scaleR(ring, 1.004)], 0, POD), fid);
    LMK.put(matUobTealG,  ext([scaleR(ring, 0.990)], 2.5, POD - 1.5), fid);
    /* Lower offset stacked glass cubes (18 -> 96 m) */
    const lowTiers = [
      { y0: 18, y1: 37, du:  2.4, dv: -1.6, ku: 0.92, kv: 0.92 },
      { y0: 37, y1: 56, du: -2.2, dv:  1.4, ku: 0.94, kv: 0.90 },
      { y0: 56, y1: 76, du:  1.8, dv:  1.6, ku: 0.92, kv: 0.94 },
      { y0: 76, y1: 96, du: -1.6, dv: -1.4, ku: 0.94, kv: 0.90 },
    ];
    for (const T of lowTiers) {
      LMK.put(matUobTealG,  box(o, uM + T.du, vM + T.dv, T.y0, uS * T.ku, T.y1 - T.y0 - 0.35, vS * T.kv), fid);
      LMK.put(matDarkSteel, box(o, uM + T.du, vM + T.dv, T.y1 - 0.35, uS * T.ku + 0.3, 0.45, vS * T.kv + 0.3), fid);
    }
    /* Recessed dark charcoal mid-tower mechanical waist belt (96 -> 107 m, unmistakably visible in uob_plaza_1.jpg!) */
    LMK.put(matDarkSteel, box(o, uM, vM, MID0, uS * 0.88, MID1 - MID0, vS * 0.84), fid);
    /* Upper offset stacked teal-blue cantilevered glass cubes (107 -> 176 m) */
    const hiTiers = [
      { y0: 107, y1: 124, du:  2.8, dv:  1.5, ku: 0.94, kv: 0.94 },
      { y0: 124, y1: 141, du: -2.4, dv: -1.6, ku: 0.92, kv: 0.92 },
      { y0: 141, y1: 158, du:  3.0, dv: -1.2, ku: 0.96, kv: 0.94 },
      { y0: 158, y1: 176, du: -2.0, dv:  1.8, ku: 0.92, kv: 0.90 },
    ];
    for (const T of hiTiers) {
      LMK.put(matUobTealG,  box(o, uM + T.du, vM + T.dv, T.y0, uS * T.ku, T.y1 - T.y0 - 0.35, vS * T.kv), fid);
      LMK.put(matDarkSteel, box(o, uM + T.du, vM + T.dv, T.y1 - 0.35, uS * T.ku + 0.3, 0.45, vS * T.kv + 0.3), fid);
    }
    /* Dark charcoal mechanical setback + TALL DEEP-NAVY UPPER CROWN SIGNAGE WALL (176 -> 194 m, uob_plaza_1.jpg!) */
    LMK.put(matDarkSteel, box(o, uM, vM, CROWN0, uS * 0.86, 8.5, vS * 0.82), fid);
    LMK.put(matNavyCrown, box(o, uM, vM, CROWN0 + 8.5, uS * 0.84, H - CROWN0 - 8.5, vS * 0.78), fid);
    putCrownLed(matCoolLed, o, uM, vM, H - 0.15, uS * 0.86, vS * 0.80, 0.36, fid);
    /* REAL OFFICIAL RED 5-BAR + WHITE `UOB` LOGO (`uob.png`, invertNavyToWhite!) on BOTH broad navy crown faces! */
    const sUob = mkOfficialLogoMat(ctx, 'uob', {
      mode: 'cutout', invertDarkToWhite: true, invertNavyToWhite: true,
      wPx: 1024, hPx: 320, glowCol: 'vec3(1.0, 0.96, 0.96)', nightGain: 2.35, dayGlow: 0.14,
    });
    const uobW = Math.min(28, uS * 0.46), uobH = 8.4;
    /* Navy crown depth is vS*0.78 (half = vS*0.39) -> flush at +0.14m! */
    mountLogoOnFrame(ctx, o, uM - uS * 0.12, vM - vS * 0.39 - 0.14, H - 4.8, uobW, uobH, Math.PI, sUob, { label: 'UOB_Crown_N' });
    mountLogoOnFrame(ctx, o, uM - uS * 0.12, vM + vS * 0.39 + 0.14, H - 4.8, uobW, uobH, 0, sUob, { label: 'UOB_Crown_S' });
    if (fid >= 0) Object.assign(FT[fid], { top: H + 6, hTxt: '194 m (42 lantai)', hSrc: 'UOB Plaza Thamrin Nine: tumpukan kubus kaca biru-toska bergeser (offset cubes) + mahkota biru navy & logo resmi UOB.' });
  });

  /* Chubb Square Thamrin Nine (w120827474, 60 m — left foreground of uob_plaza_1.jpg!) */
  addDet('w120827474', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = 60, uS = o.u1 - o.u0, vS = o.v1 - o.v0, uM = (o.u0 + o.u1) * 0.5, vM = (o.v0 + o.v1) * 0.5;
    LMK.put(matChubbDarkG, ext([scaleR(ring, 0.985)], 0, H), fid);
    /* Crisp light-grey precast stone flanking portal wall framing the dark reflective curtain wall (uob_plaza_1.jpg!) */
    LMK.put(matCreamWhite, box(o, uM - uS * 0.36, vM, 0, uS * 0.28, H + 2.4, vS * 1.02), fid);
    for (let y = 4.2; y < H; y += 4.2) LMK.put(matDarkSteel, ext([scaleR(ring, 0.996)], y, y + 0.32), fid);
    /* Signature cantilevered dark-steel louvered roof visor */
    LMK.put(matDarkSteel, box(o, uM + uS * 0.08, vM, H, uS * 0.92, 0.85, vS * 1.08), fid);
    const sChubb = mkOfficialLogoMat(ctx, 'chubb', {
      mode: 'fascia', bg: '#f6f6f2', wPx: 1024, hPx: 240,
      glowCol: 'vec3(1.0, 0.98, 0.94)', nightGain: 1.80,
    });
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.985), cx, cz, 0, -1, H - 3.2, 17, 3.6, sChubb, {
      minL: 10, backing: { mat: matDarkSteel, fid }, label: 'Chubb_Square',
    });
  });

  /* ============================================================================
     7) THE CITY TOWER / ICBC TOWER (w120691263, 150 m — 1:1 FOTO 2025 uob_plaza_1.jpg RIGHT!)
        - Sleek royal-blue curved-front curtain wall with fine silver horizontal bands
        - UNMISTAKABLE SLOPING DIAGONAL OPEN SILVER SPACE-FRAME LATTICE CROWN rising from 134 m to 156 m!
        - REAL OFFICIAL `ICBC` + RED COIN EMBLEM (`icbc.png`, invertDarkToWhite!) mounted at upper blue glass crown!
     ============================================================================ */
  addDet('w120691263', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const uS = o.u1 - o.u0, vS = o.v1 - o.v0, uM = (o.u0 + o.u1) * 0.5, vM = (o.v0 + o.v1) * 0.5;
    const POD = 16, H_BODY = 136, H_CROWN_LO = 144, H_CROWN_HI = 158;
    LMK.put(matAluSilver, ext([scaleR(ring, 1.005)], 0, POD), fid);
    LMK.put(matIcbcBlueG, ext([scaleR(ring, 0.992)], 3.0, H_BODY), fid);
    /* Fine silver horizontal curtain-wall spandrel mullions every 3.8 m */
    for (let y = POD + 3.8; y < H_BODY; y += 3.8) {
      LMK.put(matAluSilver, ext([scaleR(ring, 1.002)], y, y + 0.32), fid);
    }
    /* ICONIC SLOPING DIAGONAL OPEN SILVER SPACE-FRAME LATTICE CROWN — clipped strictly to curved OSM polygon! */
    const crRing = scaleR(ring, 0.975);
    const ca = Math.cos(o.a), sa = Math.sin(o.a);
    const slopeAt = (x, z) => {
      const u = (x - o.cx) * ca + (z - o.cz) * sa;
      const t = Math.max(0, Math.min(1, (u - o.u0) / Math.max(1, uS)));
      return H_CROWN_LO + t * (H_CROWN_HI - H_CROWN_LO);
    };
    const putBar = (mat, x1, y1, z1, x2, y2, z2, th = 0.46) => {
      const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1;
      const len = Math.hypot(dx, dy, dz);
      if (len < 0.15) return;
      const g = new THREE.BoxGeometry(th, th, len);
      const q = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(dx / len, dy / len, dz / len),
      );
      g.applyQuaternion(q);
      g.translate((x1 + x2) * 0.5, (y1 + y2) * 0.5, (z1 + z2) * 0.5);
      LMK.put(mat, g, fid);
    };
    const crEdges = edges(crRing, 1.2);
    for (const e of crEdges) {
      const nSub = Math.max(1, Math.round(e.l / 4.2));
      for (let i = 0; i < nSub; i++) {
        const f0 = i / nSub, f1 = (i + 1) / nSub;
        const x0 = e.a[0] + (e.b[0] - e.a[0]) * f0, z0 = e.a[1] + (e.b[1] - e.a[1]) * f0;
        const x1 = e.a[0] + (e.b[0] - e.a[0]) * f1, z1 = e.a[1] + (e.b[1] - e.a[1]) * f1;
        const y0 = slopeAt(x0, z0), y1 = slopeAt(x1, z1);
        /* Vertical perimeter strut */
        putBar(matAluSilver, x0, H_BODY, z0, x0, y0, z0, 0.44);
        /* Sloped perimeter top chord + glowing rim LED */
        putBar(matAluSilver, x0, y0, z0, x1, y1, z1, 0.58);
        putBar(matCoolLed,   x0, y0 + 0.36, z0, x1, y1 + 0.36, z1, 0.24);
        /* Horizontal perimeter lattice purlins */
        for (let yl = H_BODY + 3.4; yl < Math.min(y0, y1) - 1.2; yl += 3.4) {
          putBar(matAluSilver, x0, yl, z0, x1, yl, z1, 0.28);
        }
        /* Interior tie-rib from perimeter toward scaled inner ring (stays 100% inside curved footprint!) */
        if (i === 0 && e.l > 2.5) {
          const ix = cx + (x0 - cx) * 0.38, iz = cz + (z0 - cz) * 0.38;
          putBar(matAluSilver, x0, y0 - 0.3, z0, ix, slopeAt(ix, iz) - 0.3, iz, 0.36);
        }
      }
    }
    /* REAL OFFICIAL `ICBC` + RED COIN EMBLEM mounted strictly flush on ACTUAL curved/flat polygon walls of `scaleR(ring, 0.992)` (ZERO floating off OBB corners!) */
    const sIcbc = mkOfficialLogoMat(ctx, 'icbc', {
      mode: 'cutout', invertDarkToWhite: true,
      wPx: 1024, hPx: 340, glowCol: 'vec3(1.0, 0.96, 0.96)', nightGain: 2.35, dayGlow: 0.16,
    });
    const rIcbc = scaleR(ring, 0.992);
    const mIc1 = mountLogoFlushOnRing(ctx, rIcbc, cx, cz, 0, 1, H_BODY - 7.5, 17.5, 5.6, sIcbc, {
      minL: 10, off: 0.22, label: 'ICBC_CityTower_S',
    });
    const mIc2 = mountLogoFlushOnRing(ctx, rIcbc, cx, cz, -0.7, -0.7, H_BODY - 7.5, 17.5, 5.6, sIcbc, {
      minL: 10, off: 0.22, label: 'ICBC_CityTower_NW',
    });
    if (mIc1 && mIc2 && Math.hypot(mIc1.edge.mx - mIc2.edge.mx, mIc1.edge.mz - mIc2.edge.mz) < 2) {
      scene.remove(mIc2.mesh);
    }
    if (fid >= 0) Object.assign(FT[fid], { top: H_CROWN_HI + 4, hTxt: '150 m (32 lantai)', hSrc: 'The City Tower / ICBC Tower: menara kaca biru kobalt bermahkota rangka baja space-frame miring diagonal & logo resmi ICBC.' });
  });

  /* ============================================================================
     8) GRAHA MANDIRI (w120827503 + w860284927, 143 m) & DEUTSCHE BANK BUILDING (w860284928, 118 m)
        1:1 BACKGROUND OF mandarin_oriental_0.jpg & kempinski_hi_1.jpg:
        - Graha Mandiri: crisp white-framed octagonal-chamfered blue-glass shaft with bold white horizontal stripes,
          crowned by white attic band holding the REAL OFFICIAL `mandiri` WAVE LOGO (`mandiri.png`) + white rooftop frame!
     ============================================================================ */
  addDet('w120827503', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    LMSKIP.add('w860284927');
    const mp = REC.p.find(p => p.id === 'w860284927');
    const rShaft = mp ? orient(mp.r.map(pts2))[0] : scaleR(ring, 0.36);
    const oS = obbOf(rShaft);
    const [sx, sz] = oS.P((oS.u0 + oS.u1) * 0.5, (oS.v0 + oS.v1) * 0.5);
    const fGM = frame(sx, sz, oS.a);
    const POD = 20, H = 143;

    /* Broad podium base on Jl. Imam Bonjol (recessed glass core + projecting cream stone slabs) */
    LMK.put(matWismaBlueG, ext([scaleR(ring, 0.980)], 0, POD), fid);
    for (let y = 0; y < POD; y += 4.2) LMK.put(matCreamWhite, ext([scaleR(ring, 1.002)], y, Math.min(POD, y + 2.1)), fid);
    /* Crisp white-striped blue-glass tower shaft (mandarin_oriental_0.jpg top-left background!) */
    const tL = Math.max(30, oS.L), tW = Math.max(30, oS.W);
    LMK.put(matIcbcBlueG, box(fGM, 0, 0, POD, tL - 0.5, H - POD - 9.5, tW - 0.5), fid);
    for (let y = POD + 3.6; y < H - 10; y += 3.6) {
      LMK.put(matPureWhite, box(fGM, 0, 0, y, tL + 0.3, 0.95, tW + 0.3), fid);
    }
    /* Solid crisp white vertical corner framing pilasters + white crown attic */
    for (const su of [-1, 1]) for (const sv of [-1, 1]) {
      LMK.put(matPureWhite, box(fGM, su * (tL * 0.46), sv * (tW * 0.46), POD, 3.6, H - POD, 3.6), fid);
    }
    LMK.put(matPureWhite, box(fGM, 0, 0, H - 9.5, tL + 0.6, 9.5, tW + 0.6), fid);
    /* Open white rooftop structural frame + aviation mast (visible in mandarin_oriental_0.jpg!) */
    LMK.put(matPureWhite, box(fGM, 0, 0, H, tL * 0.72, 4.8, tW * 0.72), fid);
    LMK.put(matDarkSteel, box(fGM, 0, 0, H + 0.8, tL * 0.68, 3.2, tW * 0.68), fid);
    LMK.put(matAluSilver, cyl(sx, sz, H + 4.8, 12.0, 0.34, 0.10, 6), fid);
    /* REAL OFFICIAL BANK MANDIRI WAVE LOGO (`mandiri.png`) on North (Bundaran HI) & West faces! */
    const sMandiri = mkOfficialLogoMat(ctx, 'mandiri', {
      mode: 'cutout', wPx: 1024, hPx: 320,
      glowCol: 'vec3(0.95, 0.98, 1.0)', nightGain: 2.05, dayGlow: 0.10,
    });
    /* Attic is (tL+0.6)x(tW+0.6) -> half is tW*0.5 + 0.30 -> flush at +0.44m! */
    mountLogoOnFrame(ctx, fGM, 0, -tW * 0.5 - 0.44, H - 4.8, Math.min(22, tL * 0.72), 6.2, Math.PI, sMandiri, { label: 'Graha_Mandiri_N' });
    mountLogoOnFrame(ctx, fGM, -tL * 0.5 - 0.44, 0, H - 4.8, Math.min(22, tW * 0.72), 6.2, -Math.PI * 0.5, sMandiri, { label: 'Graha_Mandiri_W' });
    if (fid >= 0) Object.assign(FT[fid], { top: H + 16, hTxt: '143 m (32 lantai)', hSrc: 'Graha Mandiri (Jl. Imam Bonjol): menara putih-biru bergaris horizontal + mahkota berlogo resmi Bank Mandiri.' });
  });

  /* Deutsche Bank Building (w860284928 part, 118 m — directly behind Mandarin Oriental!) */
  {
    const dbPart = REC.p.find(p => p.id === 'w860284928');
    if (dbPart) {
      LMSKIP.add('w860284928');
      const rDB = orient(dbPart.r.map(pts2))[0];
      const oDB = obbOf(rDB);
      const [dx, dz] = oDB.P((oDB.u0 + oDB.u1) * 0.5, (oDB.v0 + oDB.v1) * 0.5);
      const fDB = frame(dx, dz, oDB.a);
      const H = 118;
      LMK.put(matWismaBlueG, ext([rDB], 0, H - 6), -1);
      for (let y = 6; y < H - 6; y += 3.8) LMK.put(matAluSilver, ext([rDB], y, y + 0.35), -1);
      LMK.put(matAluSilver, ext([rDB], H - 6, H), -1);
      putCrownLed(matCoolLed, fDB, 0, 0, H + 0.05, oDB.L - 0.4, oDB.W - 0.4, 0.32, -1);
      const sDB = mkOfficialLogoMat(ctx, 'deutsche-bank', {
        mode: 'fascia', bg: '#f6f7fa', wPx: 512, hPx: 512,
        glowCol: 'vec3(0.92, 0.96, 1.0)', nightGain: 1.90,
      });
      mountLogoFlushOnRing(ctx, rDB, dx, dz, 0, -1, H - 3.0, 6.8, 6.8, sDB, {
        minL: 8, backing: { mat: matAluSilver, fid: -1 }, label: 'Deutsche_Bank',
      });
    }
  }
}
