import * as THREE from 'three';
import { mkOfficialLogoMat, mountLogoOnEdge, mountLogoOnFrame, mountLogoFlushOnRing, pickEdgeFacing } from './official-logos.js';

/**
 * Curated metadata & real-world heights for Wave 3: Mid-Thamrin Protocol Corridor.
 * Exported and spread into `PETOJO_CURATION` in `osm-buildings.js`.
 */
export const THAMRIN_CORRIDOR_CURATION = {
  w97550317:   { n: 'Sarinah Thamrin · Podium & Plaza (Revitalisasi 2022)', h: 16.5, st: 3, t: 'commercial', own: true, note: 'Sarinah Thamrin (1962 / Revitalisasi 2022): pusat perbelanjaan modern pertama Indonesia dengan podium layar aluminium motif anyaman emas-krem, amfiteater plaza terbuka, relief sejarah Bung Karno, & logo skrip merah resmi Sarinah.' },
  w1514023978: { n: 'Sarinah Thamrin · Menara Utama (1962)', h: 53, st: 3, t: 'commercial', own: true, note: 'Menara Utama Sarinah (14 lantai, 53 m, Jl. M.H. Thamrin No. 11): monolit modernis 1962 berkisi vertikal putih-krem bersih & atap overstek datar lebar.' },
  w483591630:  { n: 'Hotel Sari Pacific Jakarta, Autograph Collection · Podium', h: 14, st: 3, t: 'hotel', own: true, note: 'Podium, porte-cochère melengkung beraksen Gigi Balang Betawi, & Sari Delicatessen Hotel Sari Pacific Jakarta (Jl. M.H. Thamrin No. 6).' },
  w483591629:  { n: 'Hotel Sari Pacific Jakarta, Autograph Collection (18 Lantai)', h: 63, st: 3, t: 'hotel', own: true, note: 'Hotel Sari Pacific Jakarta, Autograph Collection (18 lantai, 63 m): fasad pita horizontal krem-sampanye klasik Thamrin & branding resmi Autograph Collection.' },
  w120691313:  { n: 'Menara Cakrawala (Skyline Building)', h: 63, st: 3, t: 'office', own: true, note: 'Menara Cakrawala / Skyline Building (1974, 18 lantai, Jl. M.H. Thamrin No. 9): 18 lapis sabuk beton putih horizontal kantilever, layar LED raksasa, & ritel Starbucks/Subway.' },
  w658653977:  { n: 'Djakarta Theater XXI · Skyline Complex', h: 16, st: 3, t: 'commercial', own: true, note: 'Djakarta Theater XXI di kompleks Menara Cakrawala Thamrin: fasad rusuk vertikal arang gelap & papan cahaya emas Djakarta Theater XXI.' },
  w120691249:  { n: 'Sinarmas Land Plaza · Tower 2 (Plaza BII)', h: 137, st: 3, t: 'office', own: true, note: 'Sinarmas Land Plaza Tower 2 (39 lantai, 137 m, Jl. M.H. Thamrin No. 51): fasad granit krem-salmon & kaca biru reflektif bermahkota bertingkat & logo resmi Sinar Mas.' },
  w120691311:  { n: 'Sinarmas Land Plaza · Tower 1 (Bank Sinarmas)', h: 48, st: 3, t: 'office', own: true, note: 'Sinarmas Land Plaza Tower 1 / Bank Sinarmas (Jl. M.H. Thamrin No. 51).' },
  w120691355:  { n: 'Sinarmas Land Plaza · Tower 3', h: 52, st: 3, t: 'office', own: true, note: 'Sinarmas Land Plaza Tower 3 (sayap utara Jl. M.H. Thamrin).' },
  w155111918:  { n: 'Kementerian Koordinator Bidang Kemaritiman & Investasi (Ex-BPPT I)', h: 74, st: 3, t: 'government_office', own: true, note: 'Gedung Kemenko Marves (Jl. M.H. Thamrin No. 8): menara aluminium perak chamfer dengan lambang resmi & tulisan vertikal biru menyala.' },
  w229238440:  { n: 'Kementerian Agama / Haji & Umrah RI (Menara Diagrid Thamrin)', h: 67, st: 3, t: 'government_office', own: true, note: 'Gedung Kementerian Agama / Haji & Umrah RI (Jl. M.H. Thamrin No. 6): fasad eksoskeleton diagrid belah ketupat putih penuh membungkus kaca gelap & lambang resmi Kemenag.' },
  w229238441:  { n: 'Gedung B.J. Habibie · BRIN (Badan Riset & Inovasi Nasional)', h: 84, st: 3, t: 'government_office', own: true, note: 'Gedung B.J. Habibie BRIN (Jl. M.H. Thamrin No. 8, eks BPPT II): menara panel grid komposit putih-perak, menara pendingin silinder atap khas, & logo resmi BRIN.' },
  w262167416:  { n: 'Menara Thamrin', h: 91, st: 3, t: 'office', own: true, note: 'Menara Thamrin (26 lantai, 91 m, Kajima Corp, Jl. M.H. Thamrin Kav. 3): menara perkantoran modernis krem-granit berkisi kaca vertikal rapi.' },
  w120691393:  { n: 'Wisma Mandiri II · Bank Mandiri Thamrin', h: 77, st: 3, t: 'office', own: true, note: 'Wisma Mandiri (Bank Mandiri Jl. M.H. Thamrin No. 5): arsitektur modernis-brutalis cokelat-abu berpilar vertikal kokoh & logo resmi Bank Mandiri.' },
  w120691378:  { n: 'Wisma Mandiri I · Bank Mandiri Thamrin', h: 42, st: 3, t: 'office', own: true, note: 'Wisma Mandiri I (eks Gedung BBD, Jl. M.H. Thamrin No. 5): sayap modernis cokelat-krem berpita jendela gelap.' },
  w155111929:  { n: 'Gedung Jaya Thamrin', h: 46, st: 3, t: 'office', own: true, note: 'Gedung Jaya (Jl. M.H. Thamrin No. 12): perkantoran klasik Thamrin berfasad putih-biru horizontal di seberang Menara Cakrawala.' },
  w851599142:  { n: 'Lippo Thamrin', h: 57, st: 3, t: 'office', own: true, note: 'Lippo Thamrin (Jl. M.H. Thamrin No. 20): menara butik kaca biru kontemporer bersirip atap miring perak & logo resmi Lippo.' },
  w120691385:  { n: 'Menara Topas Thamrin', h: 56, st: 3, t: 'office', own: true, note: 'Menara Topas (Jl. M.H. Thamrin Kav. 9): fasad granit hangat & kaca biru-perunggu dengan mahkota bertingkat.' },
  w120691255:  { n: 'Plasa Permata Thamrin', h: 69, st: 3, t: 'office', own: true, note: 'Plasa Permata (Jl. M.H. Thamrin Kav. 57): perkantoran bertingkat kaca biru-perak & batu krem dekat Bundaran HI.' },
  w120691287:  { n: 'Badan Pengawas Pemilu RI (Bawaslu RI)', h: 35, st: 3, t: 'government_office', own: true, note: 'Gedung Bawaslu RI (Jl. M.H. Thamrin No. 14, seberang Sarinah): gedung kenegaraan putih beraksen merah-emas & logo resmi Bawaslu RI.' },
};

/**
 * Wave 3: Photo-Verified Mid-Thamrin Protocol Corridor.
 * Every building carries its real architectural material language and official Wikimedia logo.
 */
export function initThamrinCorridor(ctx) {
  const { frame } = ctx.LK;
  const {
    FT, LMK,
    addDet, archGlassPBR, archSolidPBR, box, cyl, edges, ext,
    goldM, hoverable, matAndesite, matDarkCharc, matLeafL, matWhiteClean,
    obbOf, patch, rep, stoneLM, w1Champ, w1PO, woodLM,
  } = ctx;

  /* ---- Bespoke Photo-Verified PBR Materials for Mid-Thamrin ---- */
  const matSarCream   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xeae5da, roughness: 0.44, metalness: 0.06 }), 'tcSarCrm', { scale: 0.34, wetK: 0.18 });
  const matSarPureW   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xf4f3ee, roughness: 0.40, metalness: 0.08 }), 'tcSarWht', { scale: 0.32, wetK: 0.16 });
  const matSariChamp  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe3d7c0, roughness: 0.46, metalness: 0.10 }), 'tcSariCh', { scale: 0.36, wetK: 0.18 });
  const matCakraConc  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdad8d2, roughness: 0.56, metalness: 0.04 }), 'tcCakCon', { scale: 0.38, wetK: 0.22 });
  const matSinarGran  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd4beb0, roughness: 0.48, metalness: 0.08 }), 'tcSinGrn', { scale: 0.36, wetK: 0.20 });
  const matMarvesAlu  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc2cad2, roughness: 0.30, metalness: 0.58 }), 'tcMrvAlu', { scale: 0.36, wetK: 0.14 });
  const matBrinWhite  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe3e4e0, roughness: 0.42, metalness: 0.16 }), 'tcBrinW',  { scale: 0.34, wetK: 0.18 });
  const matMandBrut   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8d8174, roughness: 0.62, metalness: 0.06 }), 'tcMndBrt', { scale: 0.38, wetK: 0.24 });
  const matTopasStone = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb99882, roughness: 0.52, metalness: 0.06 }), 'tcTopStn', { scale: 0.36, wetK: 0.20 });
  const matBawasluRed = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb01e24, roughness: 0.40, metalness: 0.12 }), 'tcBawRed', { scale: 0.42, wetK: 0.18 });
  const matDarkRib    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1c1f24, roughness: 0.42, metalness: 0.38 }), 'tcDkRib',  { scale: 0.40, wetK: 0.18 });

  const matThamBlueG  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1b4668, roughness: 0.06, metalness: 0.18, ...w1PO }), 'tcBluG', { floorH: 3.7, bayW: 2.1, envBoost: 1.85, nightLit: 1.15 });
  const matThamDarkG  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1a2632, roughness: 0.06, metalness: 0.16, ...w1PO }), 'tcDrkG', { floorH: 3.6, bayW: 2.1, envBoost: 1.72, nightLit: 1.25 });
  const matHotelWarmG = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x2a343d, roughness: 0.07, metalness: 0.14, ...w1PO }), 'tcHotG', { floorH: 3.3, bayW: 2.0, envBoost: 1.65, nightLit: 1.75, warmTint: true });
  const matLippoSkyG  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1e6ea8, roughness: 0.05, metalness: 0.22, ...w1PO }), 'tcLipG', { floorH: 3.8, bayW: 2.1, envBoost: 2.02, nightLit: 1.15 });

  /* Custom Woven Golden-Tan Bamboo/Rattan Anyaman Screen Shader for Sarinah 2022 Podium (1:1 sarinah_new_0.jpg!) */
  const matSarinahAnyaman = patch(new THREE.MeshStandardMaterial({ color: 0xb99d6b, roughness: 0.42, metalness: 0.34 }), 'sarinahAnyaman', sh => {
    hoverable(sh);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
      { vec2 _auv = vec2((vWPos.x + vWPos.z) * 1.45, vWPos.y * 1.45);
        float _afw = max(fwidth(_auv.x), fwidth(_auv.y));
        float _afade = 1.0 - smoothstep(0.14, 0.38, _afw);
        float _w1 = abs(fract(_auv.x + _auv.y) - 0.5);
        float _w2 = abs(fract(_auv.x - _auv.y) - 0.5);
        float _weave = mix(0.86, 0.62 + 0.38 * smoothstep(0.08, 0.26, min(_w1, _w2)), _afade);
        float _slit = 1.0 - 0.55 * (1.0 - smoothstep(0.06, 0.12, abs(fract((vWPos.x + vWPos.z) * 0.18) - 0.5))) * _afade;
        diffuseColor.rgb *= _weave * _slit; }`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += vec3(0.42, 0.28, 0.10) * smoothstep(0.06, 0.65, uNight) * 0.55;`);
  });

  /* Custom White Diamond Diagrid Exoskeleton Shader for Kemenag Thamrin Tower (1:1 bawaslu_cakrawala_1.jpg left background!) */
  const matDiagridGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1a2c3d, roughness: 0.08, metalness: 0.16, ...w1PO }), 'kemenagDiagG', { floorH: 3.6, bayW: 2.0, envBoost: 1.75, nightLit: 1.10 });
  const matCakraLed = patch(new THREE.MeshStandardMaterial({ color: 0xf4f6ff, roughness: 0.16, metalness: 0.08 }), 'cakraLed', sh => {
    hoverable(sh);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
      { float _t = uTime * 0.28;
        float _p = 0.5 + 0.5 * sin((vWPos.x + vWPos.z) * 0.09 + _t * 1.8);
        diffuseColor.rgb = mix(vec3(0.95, 0.96, 1.0), vec3(0.84, 0.92, 1.0), _p); }`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * mix(0.60, 1.45, smoothstep(0.05, 0.65, uNight));`);
  });
  const matGoldLed = patch(new THREE.MeshStandardMaterial({ color: 0xffe49a, roughness: 0.20, emissive: 0xffc648, emissiveIntensity: 0.08 }), 'tcGoldLed', sh => {
    hoverable(sh);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.30, 0.95, 0.35) * (0.04 + 1.35 * uNight);');
  });
  const matCyanLed = patch(new THREE.MeshStandardMaterial({ color: 0x48c6ff, roughness: 0.20, emissive: 0x22a8ff, emissiveIntensity: 0.12 }), 'tcCyanLed', sh => {
    hoverable(sh);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.28, 0.88, 1.48) * (0.12 + 1.45 * uNight);');
  });

  const addRimLed = (mat, ring, y0, h, fid, thick = 0.40) => {
    for (const e of edges(ring, 3)) {
      LMK.put(mat, box(e.fr, e.l * 0.5, 0, y0, e.l + 0.12, h, thick), fid);
    }
  };

  /* ============================================================================
     1) SARINAH THAMRIN (w97550317 Podium + w1514023978 53m Tower — 1:1 FOTO 2022 sarinah_new_0.jpg!)
        - Podium: woven golden-tan anyaman aluminum screen over dark vertical window slits, stepped open entrance plaza,
          crisp white canopy flanked by paired square white columns, & REAL OFFICIAL RED CURSIVE `Sarinah` LOGO (`sarinah.png`)!
        - Tower (1962): off-white cream vertical fin grid + glazed corners + wide flat cantilevered top roof slab!
     ============================================================================ */
  addDet('w97550317', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const POD = 16.5;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.005)], 0, 1.2), fid);
    /* Recessed dark-glass ground floor gallery (1.2 -> 6.8 m) */
    LMK.put(matThamDarkG, ext([scaleR(ring, 0.965)], 1.2, 6.8), fid);
    LMK.put(matSarPureW,  ext([scaleR(ring, 1.008)], 6.4, 7.6), fid); // crisp white entrance canopy fascia ribbon
    /* Iconic woven golden-tan Anyaman perforated screen wrapping levels 2-3 (7.6 -> 15.8 m, sarinah_new_0.jpg!) */
    LMK.put(matSarinahAnyaman, ext([scaleR(ring, 0.996)], 7.6, POD - 0.6), fid);
    for (const e of edges(ring, 12)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      for (let s = 3.2; s < e.l - 2.5; s += 6.2) {
        LMK.put(matThamDarkG, box(e.fr, s, -0.32 * outS, 8.2, 1.35, 6.8, 0.45), fid); // dark vertical window slits breaking anyaman
      }
      for (let s = 2.5; s < e.l - 2.0; s += 7.5) {
        LMK.put(matSarPureW, box(e.fr, s, -0.52 * outS, 1.2, 0.68, 6.4, 0.68), fid); // slender cream ground columns
      }
    }
    /* Rooftop Skydeck terraced green planter rim atop Sarinah podium */
    LMK.put(matSarPureW, ext([scaleR(ring, 1.012)], POD - 0.6, POD + 0.35), fid);
    LMK.put(matLeafL,    ext([scaleR(ring, 0.96)], POD + 0.25, POD + 1.05), fid);

    /* Thamrin-facing Entrance (-X): paired monumental square white columns supporting portico slab + FLUSH RED `Sarinah` LOGO! */
    const eWest = pickEdgeFacing(edges, ring, cx, cz, -1, 0, 14);
    const sSarinah = mkOfficialLogoMat(ctx, 'sarinah', {
      mode: 'cutout', wPx: 1024, hPx: 256,
      glowCol: 'vec3(1.15, 0.36, 0.32)', nightGain: 2.15, dayGlow: 0.14,
    });
    if (eWest) {
      const fW = frame(eWest.mx + eWest.ox * 1.4, eWest.mz + eWest.oz * 1.4, Math.atan2(-eWest.ox, eWest.oz));
      LMK.put(matSarPureW, box(fW, 0, 0, 6.4, 24.0, 1.2, 4.4), fid); // projecting white canopy slab embedded -0.8m INTO podium!
      for (const du of [-11, -9.2, 9.2, 11]) {
        LMK.put(matSarPureW, box(fW, du, 1.6, -0.2, 0.72, 7.0, 0.72), fid); // grounded columns into canopy slab
      }
      /* Restored 1962 Sukarno Stone Relief Plinth inside the open front plaza */
      LMK.put(matSariChamp, box(fW, 0, -0.6, 0.0, 14.0, 4.1, 0.85), fid);
      LMK.put(matGoldLed,   box(fW, 0, -0.15, 4.1, 13.4, 0.18, 0.25), fid);
      mountLogoOnEdge(ctx, eWest, cx, cz, 9.25, 15.0, 3.2, sSarinah, 3.64, {
        label: 'Sarinah_Podium_W', rooftop: { roofY: 7.55, postMat: matSarPureW, fid },
      });
    }
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.996), cx, cz, 0, -1, 11.4, 13.5, 3.2, sSarinah, {
      minL: 14, off: 0.44, backing: { mat: matSarinahAnyaman, backOff: -0.25, fid }, label: 'Sarinah_Podium_N',
    });
  });

  addDet('w1514023978', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const POD = 16.5, H = 53.0;
    LMK.put(matThamDarkG, ext([scaleR(ring, 0.980)], POD, H - 1.8), fid);
    /* Crisp 1962 cream-white modernist vertical fin grid & horizontal floor spandrels (sarinah_new_0.jpg!) */
    for (let y = POD; y < H - 1.2; y += 3.25) {
      LMK.put(matSarCream, ext([scaleR(ring, 1.004)], y, y + 0.92), fid);
    }
    for (const e of edges(ring, 10)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      for (let s = 2.4; s < e.l - 2.0; s += 2.8) {
        LMK.put(matSarCream, box(e.fr, s, -0.26 * outS, POD, 0.54, H - POD - 1.2, 0.62), fid);
      }
      /* Solid modernist white corner structural panels flanking the glazed corner bays */
      LMK.put(matSarPureW, box(e.fr, 3.4, -0.30 * outS, POD, 2.2, H - POD - 1.2, 0.72), fid);
      LMK.put(matSarPureW, box(e.fr, e.l - 3.4, -0.30 * outS, POD, 2.2, H - POD - 1.2, 0.72), fid);
    }
    /* Iconic wide flat projecting cantilevered roof cornice overhang (sarinah_new_0.jpg!) */
    LMK.put(matSarPureW, ext([scaleR(ring, 1.055)], H - 1.5, H + 0.5), fid);
    addRimLed(matGoldLed, scaleR(ring, 1.048), H - 1.75, 0.30, fid);
    /* Official red script `Sarinah` crown logo flush on Thamrin facade (-X) */
    const sSarTop = mkOfficialLogoMat(ctx, 'sarinah', {
      mode: 'cutout', wPx: 1024, hPx: 256,
      glowCol: 'vec3(1.18, 0.34, 0.30)', nightGain: 2.25, dayGlow: 0.14,
    });
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.004), cx, cz, -1, 0, H - 4.4, 17.5, 4.4, sSarTop, {
      minL: 14, off: 0.44, backing: { mat: matSarPureW, backOff: -0.90, fid }, label: 'Sarinah_Tower_W',
    });
    if (fid >= 0) Object.assign(FT[fid], { top: H + 4, hTxt: '53 m (14 lantai, Heritage 1962)', hSrc: 'Sarinah Thamrin (Revitalisasi 2022): podium anyaman emas-krem, logo skrip merah Sarinah, & menara 1962 putih-krem.' });
  });

  /* ============================================================================
     2) HOTEL SARI PACIFIC JAKARTA, AUTOGRAPH COLLECTION (w483591630 Podium + w483591629 63m Tower)
        - Classic 18-story champagne-cream horizontal hotel slab + Betawi Gigi Balang crown detail
        - Curved grand porte-cochère facing Jl. Thamrin (-X) + REAL OFFICIAL `Autograph Collection` + SARI PACIFIC signage!
     ============================================================================ */
  addDet('w483591630', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const POD = 14.0;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.005)], 0, 1.6), fid);
    /* Recessed glass core (0.980) + opaque stone spandrels (1.002) — zero w1PO occlusion! */
    LMK.put(matHotelWarmG, ext([scaleR(ring, 0.980)], 1.6, POD - 0.8), fid);
    LMK.put(matSariChamp,  ext([scaleR(ring, 1.002)], 1.6, 3.4), fid);
    LMK.put(matSariChamp,  ext([scaleR(ring, 1.002)], 6.6, 8.2), fid);
    LMK.put(matSariChamp,  ext([scaleR(ring, 1.002)], 11.2, POD - 0.8), fid);
    LMK.put(matSarPureW,   ext([scaleR(ring, 1.014)], POD - 0.8, POD + 0.4), fid);
    const eW = pickEdgeFacing(edges, ring, cx, cz, -1, 0, 14);
    if (eW) {
      /* Porte-cochère embedded -0.8m INTO podium (-0.8 -> +6.8m) + grounded columns + anchored sign ON canopy! */
      const fW = frame(eW.mx + eW.ox * 3.0, eW.mz + eW.oz * 3.0, Math.atan2(-eW.ox, eW.oz));
      LMK.put(matSariChamp, box(fW, 0, 0, 5.4, 22.0, 0.78, 7.6), fid);
      LMK.put(matGoldLed,   box(fW, 0, 0, 5.18, 20.5, 0.16, 6.6), fid);
      for (const du of [-8, 0, 8]) LMK.put(matSariChamp, cyl(...fW.P(du, 3.0), -0.2, 5.65, 0.42, 0.36, 10), fid);
      const sSariP = mkOfficialLogoMat(ctx, 'autograph-collection', {
        mode: 'badge-text', title: 'SARI PACIFIC JAKARTA', sub: 'AUTOGRAPH COLLECTION',
        bg: '#231f1b', fg: '#f0d796', accent: '#c59b3e', badgeFrac: 0.28,
        forceMonoColor: '#f0d796', wPx: 1024, hPx: 256, glowCol: 'vec3(1.12, 0.95, 0.58)', nightGain: 1.95,
      });
      mountLogoOnEdge(ctx, eW, cx, cz, 7.65, 15.0, 3.1, sSariP, 6.65, {
        mat: matDarkRib, backOff: 6.05, fid, label: 'Sari_Pacific_Canopy',
        rooftop: { roofY: 6.10, postMat: matDarkRib, fid },
      });
    }
  });
  addDet('w483591629', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const POD = 14.0, H = 63.0;
    LMK.put(matHotelWarmG, ext([scaleR(ring, 0.985)], POD, H - 3.5), fid);
    for (let y = POD; y < H - 2.5; y += 3.1) {
      LMK.put(matSariChamp, ext([scaleR(ring, 1.008)], y, y + 1.25), fid);
    }
    for (const e of edges(ring, 10)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      for (let s = 3.0; s < e.l - 2.5; s += 5.2) {
        LMK.put(matSariChamp, box(e.fr, s, -0.30 * outS, POD, 0.85, H - POD, 0.62), fid);
      }
    }
    /* Crown cornice + warm gold cove strip + REAL OFFICIAL Autograph Collection rooftop branding flush on 1.016 crown! */
    LMK.put(matSariChamp, ext([scaleR(ring, 1.016)], H - 3.8, H + 0.6), fid);
    addRimLed(matGoldLed, scaleR(ring, 1.018), H + 0.4, 0.32, fid);
    const sSariTop = mkOfficialLogoMat(ctx, 'autograph-collection', {
      mode: 'cutout', forceMonoColor: '#fff4d4',
      wPx: 1024, hPx: 300, glowCol: 'vec3(1.18, 0.98, 0.64)', nightGain: 2.25, dayGlow: 0.12,
    });
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.016), cx, cz, -1, 0, H - 1.9, 22, 5.2, sSariTop, {
      minL: 14, off: 0.22, label: 'Sari_Pacific_Top',
    });
    if (fid >= 0) Object.assign(FT[fid], { top: H + 4, hTxt: '63 m (18 lantai)', hSrc: 'Hotel Sari Pacific Jakarta, Autograph Collection: menara 18 lantai krem-sampanye Jl. M.H. Thamrin No. 6.' });
  });

  /* ============================================================================
     3) MENARA CAKRAWALA / SKYLINE BUILDING (w120691313, 63 m) & DJAKARTA THEATER XXI (w658653977, 16 m)
        1:1 FOTO Des 2024 bawaslu_cakrawala_1.jpg:
        - 18 crisp cantilevered horizontal white concrete balcony ledges over continuous dark glass ribbons
        - Giant bright LED billboard above the front Thamrin Starbucks + Subway retail podium!
        - Adjacent dark vertical-ribbed Djakarta Theater XXI hall with illuminated gold XXI emblem!
     ============================================================================ */
  addDet('w120691313', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const POD = 11.5, H = 63.0;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.006)], 0, 1.2), fid);
    LMK.put(matThamDarkG, ext([scaleR(ring, 0.975)], 1.2, H - 1.5), fid);
    /* 18 iconic projecting horizontal white concrete slabs wrapping Menara Cakrawala (bawaslu_cakrawala_1.jpg!) */
    for (let y = POD; y <= H; y += 3.0) {
      LMK.put(matCakraConc, ext([scaleR(ring, 1.028)], y, y + 1.05), fid);
    }
    LMK.put(matCakraConc, ext([scaleR(ring, 1.032)], H - 0.8, H + 0.6), fid);
    /* Front South Thamrin retail annex embedded -1.0m INTO tower (-1.0 -> +6.6m) + grounded LED billboard + flush Starbucks/Subway! */
    const eS = pickEdgeFacing(edges, ring, cx, cz, 0, 1, 14);
    if (eS) {
      const fS = frame(eS.mx + eS.ox * 2.8, eS.mz + eS.oz * 2.8, Math.atan2(-eS.ox, eS.oz));
      LMK.put(matThamDarkG, box(fS, 0, 0, 0.0, eS.l * 0.94, 5.0, 7.6), fid);
      LMK.put(matSarPureW,  box(fS, 0, 0, 5.0, eS.l * 0.98, 1.35, 8.2), fid); // canopy fascia front edge at dv = 4.1
      /* Giant illuminated LED billboard firmly mounted on steel support legs INTO retail roof (y = 5.4 -> 16.8)! */
      const ledW = Math.min(20.0, eS.l * 0.68);
      LMK.put(matDarkRib,  box(fS, -1.5, 0.4, 6.3, ledW, 10.2, 1.0), fid);
      LMK.put(matCakraLed, box(fS, -1.5, 0.96, 6.7, ledW - 1.0, 9.4, 0.22), fid);
      for (const du of [-ledW * 0.36, 0, ledW * 0.36]) {
        LMK.put(matDarkRib, box(fS, -1.5 + du, 0.4, 5.2, 0.45, 1.5, 0.65), fid);
      }
      const sSbx = mkOfficialLogoMat(ctx, 'starbucks', {
        mode: 'badge-text', title: 'STARBUCKS', bg: '#f4f4f0', fg: '#006241', badgeFrac: 0.26,
        wPx: 768, hPx: 200, glowCol: 'vec3(0.95, 1.0, 0.96)', nightGain: 1.85,
      });
      const sSub = mkOfficialLogoMat(ctx, 'subway', {
        mode: 'fascia', bg: '#f4f4f0', wPx: 768, hPx: 200,
        glowCol: 'vec3(1.0, 0.98, 0.82)', nightGain: 1.85,
      });
      mountLogoOnFrame(ctx, fS, -eS.l * 0.22, 4.22, 5.68, Math.min(8.6, eS.l * 0.32), 1.32, 0, sSbx, { mat: matSarPureW, depth: 0.42, fid, label: 'Starbucks_Cakrawala' });
      mountLogoOnFrame(ctx, fS,  eS.l * 0.22, 4.22, 5.68, Math.min(6.8, eS.l * 0.26), 1.32, 0, sSub, { mat: matSarPureW, depth: 0.42, fid, label: 'Subway_Cakrawala' });
    }
    if (fid >= 0) Object.assign(FT[fid], { top: H + 4, hTxt: '63 m (18 lantai, 1974)', hSrc: 'Menara Cakrawala (Skyline Building): 18 sabuk beton horizontal kantilever, LED raksasa, & ritel Starbucks/Subway.' });
  });

  /* Djakarta Theater XXI (w658653977, 16 m — right side of bawaslu_cakrawala_1.jpg!) */
  addDet('w658653977', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = 16.0;
    LMK.put(matDarkRib,  ext([scaleR(ring, 0.996)], 0, H - 1.6), fid);
    LMK.put(matSarPureW, ext([scaleR(ring, 1.012)], H - 1.6, H + 0.5), fid);
    for (const e of edges(ring, 10)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      for (let s = 1.6; s < e.l - 1.2; s += 1.8) {
        LMK.put(matDarkCharc, box(e.fr, s, -0.25 * outS, 2.0, 0.36, H - 3.6, 0.52), fid);
      }
    }
    const sXxi = mkOfficialLogoMat(ctx, 'xxi', {
      mode: 'badge-text', title: 'Djakarta Theater', bg: '#181a1f', fg: '#f4c83c', badgeFrac: 0.26,
      wPx: 1024, hPx: 256, glowCol: 'vec3(1.25, 1.02, 0.36)', nightGain: 2.25,
    });
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.996), cx, cz, 0, 1, H - 4.8, 19, 4.0, sXxi, {
      minL: 12, off: 0.72, backing: { mat: matDarkRib, fid }, label: 'Djakarta_Theater_XXI',
    });
  });

  /* ============================================================================
     4) SINARMAS LAND PLAZA / PLAZA BII 1-3 (w120691249 137m, w120691311 48m, w120691355 52m)
        - Salmon-beige granite & deep blue-silver reflective glass tiered complex + REAL OFFICIAL `sinarmas.png` LOGO!
     ============================================================================ */
  const buildSinarmasTower = (id, H, isMain) => {
    addDet(id, ({ r, fid, ring, o, cx, cz, scaleR }) => {
      const POD = 16.0;
      LMK.put(matAndesite,  ext([scaleR(ring, 1.006)], 0, 2.2), fid);
      LMK.put(matSinarGran, ext([scaleR(ring, 0.996)], 2.2, POD), fid);
      LMK.put(matThamBlueG, ext([scaleR(ring, 0.978)], POD, H - (isMain ? 12 : 4)), fid);
      for (let y = POD; y < H - (isMain ? 12 : 4); y += 3.85) {
        LMK.put(matSinarGran, ext([scaleR(ring, 1.002)], y, y + 1.05), fid);
      }
      for (const e of edges(ring, 12)) {
        const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
        const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
        for (const frac of [0.10, 0.50, 0.90]) {
          LMK.put(matSinarGran, box(e.fr, e.l * frac, -0.38 * outS, 2.2, 2.2, H - (isMain ? 12 : 4) - 2.2, 0.85), fid);
        }
      }
      if (isMain) {
        /* Stepped postmodern executive crown + crisp white signage fascia holding REAL OFFICIAL Sinar Mas logo */
        LMK.put(matSinarGran, ext([scaleR(ring, 0.94)], H - 12, H - 4), fid);
        LMK.put(matThamBlueG, ext([scaleR(ring, 0.88)], H - 4, H), fid);
        addRimLed(matGoldLed, scaleR(ring, 0.945), H - 12.1, 0.38, fid);
        const sSm = mkOfficialLogoMat(ctx, 'sinarmas', {
          mode: 'fascia', bg: '#f8f7f5', accent: '#d2232a',
          wPx: 1024, hPx: 280, glowCol: 'vec3(1.0, 0.95, 0.95)', nightGain: 1.95,
        });
        /* Mounted directly onto the ACTUAL 0.94 inset granite crown ring — ZERO floating! */
        const rCr = scaleR(ring, 0.94);
        const mW = mountLogoFlushOnRing(ctx, rCr, cx, cz, -1, 0, H - 7.8, 22, 5.6, sSm, {
          minL: 12, backing: { mat: matSinarGran, fid }, label: 'Sinarmas_W',
        });
        const mN = mountLogoFlushOnRing(ctx, rCr, cx, cz, 0, -1, H - 7.8, 22, 5.6, sSm, {
          minL: 12, backing: { mat: matSinarGran, fid }, label: 'Sinarmas_N',
        });
        if (mW && mN && Math.hypot(mW.edge.mx - mN.edge.mx, mW.edge.mz - mN.edge.mz) < 2) ctx.scene.remove(mN.mesh);
      } else {
        LMK.put(matSinarGran, ext([scaleR(ring, 1.010)], H - 4.0, H + 0.5), fid);
      }
    });
  };
  buildSinarmasTower('w120691249', 137, true);
  buildSinarmasTower('w120691311', 48, false);
  buildSinarmasTower('w120691355', 52, false);

  /* ============================================================================
     5) KEMENKO MARVES (w155111918, 74m), KEMENAG DIAGRID TOWER (w229238440, 67m), & GEDUNG B.J. HABIBIE BRIN (w229238441, 84m)
        1:1 FOTO bawaslu_cakrawala_1.jpg (left background) & brin_habibie_0.jpg!
     ============================================================================ */
  /* 5A) KEMENKO MARITIM & INVESTASI (w155111918, 74m — chamfered silver aluminum tower + gold round crest + cyan vertical lettering!) */
  addDet('w155111918', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = 74.0;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.006)], 0, 2.4), fid);
    LMK.put(matThamDarkG, ext([scaleR(ring, 0.980)], 2.4, H - 7.5), fid);
    for (let y = 2.4; y < H - 7.5; y += 3.7) {
      LMK.put(matMarvesAlu, ext([scaleR(ring, 1.002)], y, y + 1.95), fid);
    }
    LMK.put(matMarvesAlu, ext([scaleR(ring, 1.004)], H - 7.5, H), fid);
    /* Solid silver aluminum crown frieze + central vertical silver spine facing Thamrin (+X), embedded into wall */
    const eE = pickEdgeFacing(edges, scaleR(ring, 1.004), cx, cz, 1, 0, 12);
    if (eE) {
      const fE = frame(eE.mx + eE.ox * 0.15, eE.mz + eE.oz * 0.15, Math.atan2(-eE.ox, eE.oz));
      LMK.put(matMarvesAlu, box(fE, 0, 0, 4.0, 7.6, H - 4.0, 1.05), fid); // front face at 0.15 + 0.525 = 0.675
      const sMarv = mkOfficialLogoMat(ctx, 'kemenko-marves', {
        mode: 'cutout', wPx: 512, hPx: 512,
        glowCol: 'vec3(1.15, 1.0, 0.55)', nightGain: 2.10, dayGlow: 0.14,
      });
      mountLogoOnEdge(ctx, eE, cx, cz, H - 5.2, 5.8, 5.8, sMarv, 0.76, { label: 'Kemenko_Marves_Crest' });
      const sMarvTxt = mkOfficialLogoMat(ctx, null, {
        mode: 'cutout', wPx: 512, hPx: 512, glowCol: 'vec3(0.35, 0.92, 1.45)', nightGain: 2.40, dayGlow: 0.25,
        extraDraw: (c, w, h) => {
          c.fillStyle = '#24b4ff'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.font = '800 44px "Helvetica Neue", Arial, sans-serif';
          ['KEMENTERIAN', 'KOORDINATOR', 'BIDANG', 'KEMARITIMAN', 'DAN INVESTASI'].forEach((t, i) => {
            c.fillText(t, w * 0.5, 95 + i * 76, w - 30);
          });
        },
      });
      mountLogoOnEdge(ctx, eE, cx, cz, H - 14.2, 7.2, 8.6, sMarvTxt, 0.76, { label: 'Kemenko_Marves_Txt' });
    }
    addRimLed(matCyanLed, scaleR(ring, 1.006), H + 0.05, 0.34, fid);
  });

  /* 5B) KEMENTERIAN AGAMA / HAJI & UMRAH RI — WHITE DIAMOND DIAGRID EXOSKELETON TOWER (w229238440, 67m — 1:1 bawaslu_cakrawala_1.jpg!) */
  addDet('w229238440', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = 67.0;
    LMK.put(matAndesite,     ext([scaleR(ring, 1.006)], 0, 2.2), fid);
    LMK.put(matDiagridGlass, ext([scaleR(ring, 0.985)], 2.2, H), fid);
    /* Crisp 3D WHITE DIAMOND DIAGRID EXOSKELETON wrapping every broad facade (1:1 bawaslu_cakrawala_1.jpg!) */
    for (const e of edges(ring, 12)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      const dFr = frame(mx + e.n[0] * 0.36 * outS, mz + e.n[1] * 0.36 * outS, Math.atan2(-e.n[0] * outS, e.n[1] * outS));
      /* Vertical framing edge ribs + diagonal X-brace struts every 7.5 m floor module */
      LMK.put(matSarPureW, box(dFr, -e.l * 0.48, 0, 2.2, 0.95, H - 2.2, 0.85), fid);
      LMK.put(matSarPureW, box(dFr,  e.l * 0.48, 0, 2.2, 0.95, H - 2.2, 0.85), fid);
      const nBays = Math.max(2, Math.round(e.l / 7.6));
      const bayW = e.l / nBays;
      const flStep = 8.0;
      for (let y = 2.5; y < H - flStep + 1; y += flStep) {
        const diagLen = Math.hypot(bayW, flStep);
        const ang = Math.atan2(flStep, bayW);
        for (let k = 0; k < nBays; k++) {
          const uC = -e.l * 0.5 + (k + 0.5) * bayW;
          for (const sg of [-1, 1]) {
            const g = new THREE.BoxGeometry(diagLen, 0.48, 0.62);
            g.rotateZ(sg * ang);
            g.rotateY(dFr.ry);
            const [px, pz] = dFr.P(uC, 0);
            g.translate(px, y + flStep * 0.5, pz);
            LMK.put(matSarPureW, g, fid);
          }
        }
      }
    }
    LMK.put(matSarPureW, ext([scaleR(ring, 1.012)], H - 1.2, H + 0.5), fid);
    const sKag = mkOfficialLogoMat(ctx, 'kemenag', {
      mode: 'badge-text', title: 'KEMENTERIAN AGAMA RI', sub: 'JL. M.H. THAMRIN NO. 6',
      bg: '#f5f6f2', fg: '#164b2c', accent: '#1b8a4b', badgeFrac: 0.22, wPx: 1024, hPx: 256,
    });
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.000), cx, cz, 1, 0, 10.5, 19, 3.6, sKag, {
      minL: 12, off: 0.68, backing: { mat: matSarPureW, fid }, label: 'Kemenag_RI',
    });
  });

  /* 5C) GEDUNG B.J. HABIBIE · BRIN (w229238441, 84 m — 1:1 FOTO brin_habibie_0.jpg!)
         White gridded composite panels + cylindrical rooftop cooling drum + FLUSH REAL BRIN LOGO! */
  addDet('w229238441', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = 84.0;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.005)], 0, 2.4), fid);
    LMK.put(matThamBlueG, ext([scaleR(ring, 0.980)], 2.4, H - 14), fid);
    for (let y = 2.4; y < H - 14; y += 3.8) {
      LMK.put(matBrinWhite, ext([scaleR(ring, 1.002)], y, y + 1.95), fid);
    }
    const rBrinTop = scaleR(ring, 1.004);
    LMK.put(matBrinWhite, ext([rBrinTop], H - 14, H), fid);
    /* Iconic cylindrical rooftop cooling tower drum seated firmly inside roof slab (y = H - 0.3) */
    LMK.put(matMarvesAlu, cyl(cx, cz, H - 0.3, 5.5, 5.4, 5.0, 18), fid);
    LMK.put(matDarkCharc, cyl(cx, cz, H + 0.6, 2.0, 5.5, 5.5, 18), fid);
    const sBrin = mkOfficialLogoMat(ctx, 'brin', {
      mode: 'fascia', bg: '#f2f3f0', accent: '#c81c24',
      wPx: 1024, hPx: 420, glowCol: 'vec3(1.0, 0.96, 0.96)', nightGain: 1.85,
    });
    const mBE = mountLogoFlushOnRing(ctx, rBrinTop, cx, cz, 1, 0, H - 6.2, 19, 7.2, sBrin, {
      minL: 12, backing: { mat: matBrinWhite, fid }, label: 'BRIN_E',
    });
    const mBN = mountLogoFlushOnRing(ctx, rBrinTop, cx, cz, 0, -1, H - 6.2, 19, 7.2, sBrin, {
      minL: 12, backing: { mat: matBrinWhite, fid }, label: 'BRIN_N',
    });
    if (mBE && mBN && Math.hypot(mBE.edge.mx - mBN.edge.mx, mBE.edge.mz - mBN.edge.mz) < 2) ctx.scene.remove(mBN.mesh);
  });

  /* ============================================================================
     6) MID-THAMRIN CORPORATE & CIVIC ANCHORS (Individual Architecture — Zero Copy-Paste!)
     ============================================================================ */
  /* 6A) Menara Thamrin (w262167416, 91 m — Kajima modernist beige-granite vertical bay tower) */
  addDet('w262167416', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = 91.0;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.006)], 0, 2.5), fid);
    LMK.put(matSariChamp, ext([scaleR(ring, 0.996)], 2.5, H), fid);
    LMK.put(matThamBlueG, ext([scaleR(ring, 0.988)], 12, H - 6), fid);
    for (let y = 12; y < H - 5; y += 3.8) LMK.put(matSariChamp, ext([scaleR(ring, 1.004)], y, y + 1.1), fid);
    for (const e of edges(ring, 12)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      for (let s = 2.4; s < e.l - 1.8; s += 3.4) LMK.put(matSariChamp, box(e.fr, s, -0.32 * outS, 2.5, 0.65, H - 2.5, 0.60), fid);
    }
    LMK.put(matSariChamp, ext([scaleR(ring, 1.015)], H - 5.5, H + 0.6), fid);
    addRimLed(matGoldLed, scaleR(ring, 1.016), H + 0.4, 0.32, fid);
  });

  /* 6B) Wisma Mandiri Thamrin II (w120691393, 77 m) & I (w120691378, 42 m) — warm brutalist brown-grey piers + OFFICIAL BANK MANDIRI LOGO! */
  for (const [id, H, isMain] of [['w120691393', 77, true], ['w120691378', 42, false]]) {
    addDet(id, ({ r, fid, ring, cx, cz, scaleR }) => {
      LMK.put(matAndesite,  ext([scaleR(ring, 1.006)], 0, 2.4), fid);
      LMK.put(matMandBrut,  ext([scaleR(ring, 0.995)], 2.4, H), fid);
      LMK.put(matThamDarkG, ext([scaleR(ring, 0.985)], 6.0, H - 5.0), fid);
      for (let y = 6.0; y < H - 4.0; y += 3.6) LMK.put(matMandBrut, ext([scaleR(ring, 1.003)], y, y + 1.15), fid);
      for (const e of edges(ring, 10)) {
        const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
        const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
        for (let s = 2.4; s < e.l - 1.8; s += 3.8) LMK.put(matMandBrut, box(e.fr, s, -0.36 * outS, 2.4, 0.82, H - 2.4, 0.72), fid);
      }
      LMK.put(matSarPureW, ext([scaleR(ring, 1.012)], H - 5.2, H + 0.4), fid);
      if (isMain) {
        const sMan = mkOfficialLogoMat(ctx, 'mandiri', {
          mode: 'fascia', bg: '#f6f7fa', accent: '#f0b418',
          wPx: 1024, hPx: 300, glowCol: 'vec3(0.95, 0.98, 1.0)', nightGain: 1.95,
        });
        mountLogoFlushOnRing(ctx, scaleR(ring, 1.012), cx, cz, -1, 0, H - 2.4, 19, 4.4, sMan, {
          minL: 12, backing: { mat: matSarPureW, fid }, label: 'Wisma_Mandiri_II',
        });
      }
    });
  }

  /* 6C) Gedung Jaya (w155111929, 46 m), Menara Topas (w120691385, 56 m), Plasa Permata (w120691255, 69 m) */
  addDet('w155111929', ({ r, fid, ring, scaleR }) => {
    const H = 46;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.005)], 0, 2.0), fid);
    LMK.put(matThamBlueG, ext([scaleR(ring, 0.980)], 2.0, H - 2.4), fid);
    for (let y = 2.0; y < H - 2.4; y += 3.5) LMK.put(matSarPureW, ext([scaleR(ring, 1.002)], y, y + 1.75), fid);
    LMK.put(matSarPureW,  ext([scaleR(ring, 1.016)], H - 2.4, H + 0.5), fid);
  });
  addDet('w120691385', ({ r, fid, ring, scaleR }) => {
    const H = 56;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.005)], 0, 2.2), fid);
    LMK.put(matHotelWarmG, ext([scaleR(ring, 0.980)], 2.2, H - 4.0), fid);
    for (let y = 2.2; y < H - 4.0; y += 3.8) LMK.put(matTopasStone, ext([scaleR(ring, 1.002)], y, y + 1.85), fid);
    LMK.put(matTopasStone, ext([scaleR(ring, 0.92)], H - 4.0, H), fid);
    addRimLed(matGoldLed,  scaleR(ring, 0.925), H + 0.02, 0.32, fid);
  });
  addDet('w120691255', ({ r, fid, ring, scaleR }) => {
    const H = 69;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.005)], 0, 2.4), fid);
    LMK.put(matSariChamp, ext([scaleR(ring, 0.996)], 2.4, 14), fid);
    LMK.put(matThamBlueG, ext([scaleR(ring, 0.985)], 14, H - 5), fid);
    for (let y = 16; y < H - 5; y += 3.8) LMK.put(matMarvesAlu, ext([scaleR(ring, 1.002)], y, y + 0.55), fid);
    LMK.put(matSariChamp, ext([scaleR(ring, 0.94)], H - 5, H), fid);
    addRimLed(matGoldLed, scaleR(ring, 0.945), H + 0.02, 0.32, fid);
  });

  /* 6D) Lippo Thamrin (w851599142, 57 m — sleek sky-blue glass boutique tower + silver fin crown + OFFICIAL LIPPO LOGO!) */
  addDet('w851599142', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = 57;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.005)], 0, 2.2), fid);
    LMK.put(matLippoSkyG, ext([scaleR(ring, 0.992)], 2.2, H - 2.0), fid);
    for (const e of edges(ring, 10)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      for (let s = 2.0; s < e.l - 1.5; s += 3.0) LMK.put(matMarvesAlu, box(e.fr, s, -0.25 * outS, 2.2, 0.28, H + 1.2, 0.55), fid);
    }
    LMK.put(matMarvesAlu, ext([scaleR(ring, 1.012)], H - 2.2, H + 0.6), fid);
    addRimLed(matCyanLed, scaleR(ring, 1.014), H + 0.55, 0.34, fid);
    const sLippo = mkOfficialLogoMat(ctx, 'lippo', {
      mode: 'fascia', bg: '#f6f7fa', accent: '#12468a',
      wPx: 1024, hPx: 360, glowCol: 'vec3(0.95, 0.98, 1.0)', nightGain: 1.85,
    });
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.012), cx, cz, 1, 0, H - 3.6, 17, 4.8, sLippo, {
      minL: 12, off: 0.48, backing: { mat: matMarvesAlu, fid }, label: 'Lippo_Thamrin',
    });
  });

  /* 6E) Badan Pengawas Pemilu RI / Bawaslu RI (w120691287, 35 m — directly opposite Sarinah!) */
  addDet('w120691287', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = 35;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.006)], 0, 2.0), fid);
    LMK.put(matThamDarkG, ext([scaleR(ring, 0.980)], 2.0, H - 2.2), fid);
    for (let y = 2.0; y < H - 2.2; y += 3.6) LMK.put(matSarPureW, ext([scaleR(ring, 1.002)], y, y + 1.8), fid);
    LMK.put(matBawasluRed,ext([scaleR(ring, 1.014)], H - 2.2, H + 0.4), fid);
    LMK.put(goldM,        ext([scaleR(ring, 1.018)], H - 2.6, H - 2.2), fid);
    const sBaw = mkOfficialLogoMat(ctx, 'bawaslu', {
      mode: 'badge-text', title: 'BAWASLU RI', sub: 'BADAN PENGAWAS PEMILIHAN UMUM',
      bg: '#f7f6f2', fg: '#1c2026', accent: '#b01e24', badgeFrac: 0.22, wPx: 1024, hPx: 256,
    });
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.002), cx, cz, 1, 0, H - 4.8, 19, 3.8, sBaw, {
      minL: 12, backing: { mat: matBawasluRed, fid }, label: 'Bawaslu_RI',
    });
  });
}
