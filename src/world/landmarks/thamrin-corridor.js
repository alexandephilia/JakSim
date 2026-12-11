import * as THREE from 'three';
import { mkOfficialLogoMat, mountLogoOnEdge, mountLogoOnFrame, mountLogoFlushOnRing, pickEdgeFacing } from './official-logos.js';
import { put3DText } from './text-3d.js';
import { PLINTH_EMBED_Y, tubeBetween } from '../arch/tectonic-kernel.js';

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
  w155111929:  { n: 'Gedung Jaya Thamrin · McDonald\'s Thamrin Jaya (Perempatan Sarinah)', h: 46, st: 3, t: 'office', own: true, note: 'Gedung Jaya (Jl. M.H. Thamrin No. 12) & flagship 2 lantai McDonald\'s Thamrin Jaya di Perempatan Sarinah: fasad menara perunggu vertikal, sudut videotron lengkung L-wrap, Golden Arches 3D, plafon kisi kayu hangat, teras lantai 2, & patio kafe outdoor berlampu gantung.' },
  w851599142:  { n: 'Lippo Thamrin', h: 57, st: 3, t: 'office', own: true, note: 'Lippo Thamrin (Jl. M.H. Thamrin No. 20): menara butik kaca biru kontemporer bersirip atap miring perak & logo resmi Lippo.' },
  w120691385:  { n: 'Menara Topas Thamrin', h: 56, st: 3, t: 'office', own: true, note: 'Menara Topas (Jl. M.H. Thamrin Kav. 9): fasad granit hangat & kaca biru-perunggu dengan mahkota bertingkat.' },
  w120691255:  { n: 'Plasa Permata Thamrin', h: 69, st: 3, t: 'office', own: true, note: 'Plasa Permata (Jl. M.H. Thamrin Kav. 57): perkantoran bertingkat kaca biru-perak & batu krem dekat Bundaran HI.' },
  w120691287:  { n: 'Badan Pengawas Pemilu RI (Bawaslu RI)', h: 35, st: 3, t: 'government_office', own: true, note: 'Gedung Bawaslu RI (Jl. M.H. Thamrin No. 14, seberang Sarinah): gedung kenegaraan putih beraksen merah-emas & logo resmi Bawaslu RI.' },
  /* Halte TransJakarta M.H. Thamrin (w1226072558) dibangun penuh di transjakarta-haltes.js (paviliun 1-lantai + pintu PSD aktif + transfer vestibule JPO + penumpang live!) */
  w380531360:  { n: 'Holiday Inn Express Jakarta Wahid Hasyim', h: 28, st: 3, t: 'hotel', own: true, note: 'Holiday Inn Express Jakarta Wahid Hasyim (Jl. K.H. Wahid Hasyim No. 123, tepat di seberang patio outdoor McDonald\'s Thamrin Jaya).' },
  w122140863:  { n: 'Kedutaan Besar Perancis untuk Indonesia', h: 18, st: 3, t: 'embassy', own: true, note: 'Kedutaan Besar Perancis (Jl. M.H. Thamrin No. 20): arsitektur kontemporer batu kapur-krem berkisi vertikal aluminium & kompleks diplomasi.' },
  w481722154:  { n: 'Institut Français d\'Indonésie (IFI Thamrin)', h: 12, st: 3, t: 'commercial', own: true, note: 'Institut Français d\'Indonésie (IFI) di kompleks Kedubes Perancis Jl. M.H. Thamrin No. 20: galeri budaya, perpustakaan, & auditorium kaca.' },
  w120691326:  { n: 'Kedutaan Besar Jepang untuk Indonesia', h: 28, st: 3, t: 'embassy', own: true, note: 'Kedutaan Besar Jepang (Jl. M.H. Thamrin Kav. 24): paviliun diplomatik modernis putih berkolonade kisi beton dalam & pelataran protokol.' },
  w120691348:  { n: 'Plaza Bank Index Thamrin', h: 49, st: 3, t: 'office', own: true, note: 'Plaza Bank Index (Jl. M.H. Thamrin Kav. 57): menara perkantoran kaca biru-zamrud berdenah-H dengan spandrel perak & mahkota cahaya.' },
  w120691346:  { n: 'Wisma Geha Thamrin', h: 20, st: 3, t: 'office', own: true, note: 'Wisma Geha (Jl. Timor No. 25 / pojok Thamrin): perkantoran modernis klasik putih bersirip peneduh horizontal.' },
  w1514023981: { n: 'Polsubsektor Sarinah · Pos Polisi Thamrin', h: 7.5, st: 3, t: 'government_office', own: true, note: 'Pos Polisi Polsubsektor Sarinah di sisi Jl. Sunda / belakang kompleks Sarinah Thamrin.' },
};

/**
 * Wave 3: Photo-Verified Mid-Thamrin Protocol Corridor.
 * Every building carries its real architectural material language and official Wikimedia logo.
 */
export function initThamrinCorridor(ctx) {
  const { frame } = ctx.LK;
  const {
    FT, LMK, REC, ROADS, ROADCLS,
    addDet, archGlassPBR, archSolidPBR, box, cyl, edges, ext,
    goldM, hoverable, inRing, matAndesite, matDarkCharc, matLeafL, matWhiteClean,
    obbOf, orient, patch, pts2, rep, stoneLM, w1Champ, w1PO, woodLM,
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
  const matJayaBronze = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8e6f5a, roughness: 0.42, metalness: 0.28 }), 'tcJyBrz',  { scale: 0.36, wetK: 0.18 });
  const matMcdWood    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc8954c, roughness: 0.48, metalness: 0.08 }), 'tcMcWd',   { scale: 0.44, wetK: 0.16 });
  const matMcdAlu     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xbac3cd, roughness: 0.30, metalness: 0.50 }), 'tcMcAlu',  { scale: 0.38, wetK: 0.14 });
  const matMcdGold    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xffc72c, roughness: 0.28, metalness: 0.14 }), 'tcMcGld',  { scale: 0.45, wetK: 0.12 });
  const matSbxGreen   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x006241, roughness: 0.38, metalness: 0.10 }), 'tcSbxGn',  { scale: 0.42, wetK: 0.16 });
  const matTjBlue     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x0058c4, roughness: 0.34, metalness: 0.18 }), 'tcTjBlu',  { scale: 0.42, wetK: 0.16 });
  const matPromGran   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd0cdc5, roughness: 0.62, metalness: 0.04 }), 'tcPrmGr',  { scale: 0.28, wetK: 0.24 });
  const matConeOrg    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xee5514, roughness: 0.44, metalness: 0.06 }), 'tcCnOrg',  { scale: 0.50, wetK: 0.16 });
  const matSariRedRf  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb82422, roughness: 0.46, metalness: 0.12 }), 'tcSarRed', { scale: 0.36, wetK: 0.22 });
  const matBsiTeal    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x00a39d, roughness: 0.32, metalness: 0.26 }), 'tcBsiTl',  { scale: 0.38, wetK: 0.14 });
  const matMcdCrim    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.38, metalness: 0.12 }), 'tcMcCrm',  { scale: 0.38, wetK: 0.16 });
  const matRoofDeck   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x484d54, roughness: 0.78, metalness: 0.06 }), 'tcRfDck',  { scale: 0.34, wetK: 0.26 });
  const matHeliYel    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe6b822, roughness: 0.54, metalness: 0.04 }), 'tcHliYl',  { scale: 0.36, wetK: 0.20 });
  const matPoolCyan   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1aa6b7, roughness: 0.14, metalness: 0.18 }), 'tcPlCyn',  { scale: 0.30, wetK: 0.08 });
  const matSolarPv    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x122645, roughness: 0.18, metalness: 0.42 }), 'tcSolPv',  { scale: 0.34, wetK: 0.12 });
  const matOrangeStar = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xf4981c, roughness: 0.32, metalness: 0.18 }), 'tcOrgSt',  { scale: 0.36, wetK: 0.14 });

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

  /* Custom Emerald-Teal Reflective Glass behind White Diamond Diagrid Exoskeleton for Kemenag Thamrin Tower (1:1 May 2025 Street View `step_82_shot_1`!) */
  const matDiagridGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x166e64, roughness: 0.06, metalness: 0.18, ...w1PO }), 'kemenagDiagG', { floorH: 3.6, bayW: 2.0, envBoost: 1.92, nightLit: 1.15 });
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

  /* Context-Aware Architectural Fifth-Facade Roofscape Composer (4 real Jakarta roof archetypes — ZERO generic tiny boxes!):
     - 'helipad_exec': Elevated structural steel helipad platform + safety-net collar + H-ring + 4 corner lights + windsock + opposite-wing screened chiller plant & stair core
     - 'solar_gov':    Recessed dark waterproof deck + slatted louvered HVAC chiller yard (3 cooling drums + headers) + angled photovoltaic solar PV collector banks + telecom mast
     - 'modernist_mep':Two-tier louvered mechanical crown + glass skylight clerestory + 3-drum cooling tower battery + maintenance catwalk + BMU crane rail
     - 'sky_terrace':  Accessible teak rooftop terrace + shade pergola + lush green planter borders + screened BOH chiller enclosure */
  const addTowerRooftopMEP = (ring, cx, cz, H, fid, opts = {}) => {
    /* Align rooftop mechanical penthouse strictly to dominant wall edge angle (ZERO PCA obbOf() 45° diagonal drift!) */
    let bestAng = 0, bestLen = 0;
    for (const e of edges(ring, 4)) {
      if (e.l > bestLen) { bestLen = e.l; bestAng = Math.atan2(e.b[1] - e.a[1], e.b[0] - e.a[0]); }
    }
    const fr = frame(cx, cz, bestAng);
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const pt of ring) {
      const dx = pt[0] - cx, dz = pt[1] - cz;
      const u = dx * fr.u[0] + dz * fr.u[1], v = dx * fr.v[0] + dz * fr.v[1];
      if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v;
    }
    const ob = { a: bestAng, L: u1 - u0, W: v1 - v0 };
    const L = Math.max(12, ob.L), W = Math.max(10, ob.W);
    const minS = Math.min(L, W);
    const arch = opts.archetype || (opts.helipad ? 'helipad_exec' : 'modernist_mep');

    /* 1) Recessed dark-slate waterproof membrane deck + subtle raised maintenance walkways */
    LMK.put(matRoofDeck, ext([scaleR_safe(ring, cx, cz, 0.96)], H - 0.12, H + 0.14), fid);
    LMK.put(matMarvesAlu, box(fr, 0, 0, H + 0.14, L * 0.72, 0.06, 1.4), fid);
    LMK.put(matMarvesAlu, box(fr, 0, 0, H + 0.14, 1.4, 0.06, W * 0.68), fid);

    /* 2) Screened Mechanical Penthouse & Louvered Acoustic Chiller Yard (proportional to real roof area!) */
    const pL = Math.min(L * 0.36, 17.5), pW = Math.min(W * 0.44, 13.5), pH = opts.pentH || 3.6;
    const pu = opts.pu ?? -L * 0.20, pv = opts.pv ?? 0;
    LMK.put(opts.pentMat || matDarkRib, box(fr, pu, pv, H + 0.14, pL, pH, pW), fid);
    LMK.put(matDarkRib,   box(fr, pu, pv, H + 0.14 + pH * 0.48, pL + 0.32, pH * 0.34, pW + 0.32), fid);
    LMK.put(matMarvesAlu, box(fr, pu, pv, H + 0.14 + pH, pL + 0.50, 0.26, pW + 0.50), fid);
    /* Stair/elevator service overrun bulkhead stepped cleanly beside penthouse */
    LMK.put(matSarPureW,  box(fr, pu - pL * 0.28, pv + pW * 0.18, H + 0.14 + pH * 0.85, Math.max(3.2, pL * 0.34), 1.65, Math.max(3.0, pW * 0.36)), fid);

    /* 3) Ordered Cooling-Tower Battery (2–3 drums inside louvered steel screen + silver chilled-water manifold header!) */
    const cu = opts.cu ?? (arch === 'helipad_exec' ? pu : L * 0.18);
    const cv = opts.cv ?? (arch === 'helipad_exec' ? -W * 0.26 : 0);
    const cR = Math.min(2.15, Math.max(1.15, minS * 0.082));
    const nDrums = minS >= 22 ? 3 : 2;
    const cSpan = (nDrums - 1) * cR * 2.35;
    LMK.put(matDarkRib, box(fr, cu, cv, H + 0.14, cR * 2.6, 1.55, cSpan + cR * 2.8), fid);
    for (let di = 0; di < nDrums; di++) {
      const dv = -cSpan * 0.5 + di * cR * 2.35;
      const [cx0, cz0] = fr.P(cu, cv + dv);
      LMK.put(matMarvesAlu, cyl(cx0, cz0, H + 0.16, 2.75, cR, cR * 0.90, 12), fid);
      LMK.put(matDarkRib,   cyl(cx0, cz0, H + 2.88, 0.32, cR * 0.72, cR * 0.72, 12), fid);
    }
    if (Math.hypot(cu - pu, cv - pv) > 3.0) {
      const [pA, pAz] = fr.P(pu, pv);
      const [pB, pBz] = fr.P(cu, cv);
      LMK.put(matMarvesAlu, tubeBetween([pA, H + 1.15, pAz], [pB, H + 1.15, pBz], 0.22, 6), fid);
    }

    /* 4) Archetype-Specific Rooftop Program Zone! */
    if (arch === 'helipad_exec' || opts.helipad) {
      const hR = Math.min(8.4, minS * 0.31);
      const hu = opts.hu ?? L * 0.18, hv = opts.hv ?? 0;
      const [hx, hz] = fr.P(hu, hv);
      const fH = frame(hx, hz, ob.a);
      /* Elevated steel helipad platform (+1.15m on 6 structural piers) + perimeter safety-net collar */
      for (let pi = 0; pi < 6; pi++) {
        const pa = (pi / 6) * Math.PI * 2;
        LMK.put(matDarkRib, cyl(hx + Math.cos(pa) * (hR * 0.68), hz + Math.sin(pa) * (hR * 0.68), H + 0.12, 1.08, 0.28, 0.28, 6), fid);
      }
      LMK.put(matMarvesAlu, cyl(hx, hz, H + 1.05, 0.14, hR + 1.35, hR + 1.35, 24), fid);
      LMK.put(matDarkRib,   cyl(hx, hz, H + 1.18, 0.28, hR + 0.45, hR + 0.45, 24), fid);
      LMK.put(matHeliYel,   new THREE.TorusGeometry(hR * 0.84, 0.28, 6, 28).rotateX(Math.PI * 0.5).translate(hx, H + 1.48, hz), fid);
      LMK.put(matSarPureW,  box(fH, -hR * 0.26, 0, H + 1.48, 0.78, 0.06, hR * 0.78), fid);
      LMK.put(matSarPureW,  box(fH,  hR * 0.26, 0, H + 1.48, 0.78, 0.06, hR * 0.78), fid);
      LMK.put(matSarPureW,  box(fH,  0,         0, H + 1.48, hR * 0.52, 0.06, 0.78), fid);
      /* 4 Corner Helipad Approach Lights + Aviation Windsock Pole */
      for (const [lu, lv] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const [lx, lz] = fH.P(lu * (hR * 0.72), lv * (hR * 0.72));
        LMK.put(matGoldLed, cyl(lx, lz, H + 1.46, 0.24, 0.22, 0.18, 8), fid);
      }
      const [wx, wz] = fH.P(-hR - 1.1, hR * 0.7);
      LMK.put(matMcdAlu,  cyl(wx, wz, H + 0.14, 4.2, 0.08, 0.06, 6), fid);
      LMK.put(matMcdCrim, box(frame(wx + 0.7, wz, 0.2), 0, 0, H + 3.9, 1.35, 0.36, 0.36), fid);
    } else if (arch === 'solar_gov') {
      /* Tilted Photovoltaic Solar PV Collector Banks on silver frames */
      const su = opts.su ?? L * 0.18, sW = Math.min(W * 0.62, 16.0);
      const nBanks = L >= 32 ? 3 : 2;
      for (let bi = 0; bi < nBanks; bi++) {
        const bu = su - (nBanks - 1) * 2.1 + bi * 4.2;
        if (Math.abs(bu - pu) < pL * 0.58) continue;
        LMK.put(matMarvesAlu, box(fr, bu, 0, H + 0.16, 2.2, 0.45, sW), fid);
        const gPv = new THREE.BoxGeometry(2.65, 0.12, sW + 0.2);
        gPv.rotateZ(0.24);
        gPv.rotateY(fr.ry);
        const [px, pz] = fr.P(bu, 0);
        gPv.translate(px, H + 0.76, pz);
        LMK.put(matSolarPv, gPv, fid);
      }
    } else if (arch === 'sky_terrace') {
      /* Accessible Rooftop Teak Lounge Deck, Shade Pergola & Planter Beds */
      const tu = opts.tu ?? L * 0.16, tL = Math.min(L * 0.36, 14.0), tW = Math.min(W * 0.56, 12.0);
      LMK.put(matMcdWood,  box(fr, tu, 0, H + 0.14, tL, 0.18, tW), fid);
      LMK.put(matDarkRib,  box(fr, tu, 0, H + 2.85, tL - 1.2, 0.18, tW - 1.4), fid);
      for (const [lu, lv] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) {
        LMK.put(matDarkRib, cyl(...fr.P(tu + lu * tL, lv * tW), H + 0.30, 2.55, 0.12, 0.10, 6), fid);
      }
      LMK.put(matLeafL, box(fr, tu, -tW * 0.46, H + 0.30, tL * 0.82, 0.65, 1.2), fid);
      LMK.put(matLeafL, box(fr, tu,  tW * 0.46, H + 0.30, tL * 0.82, 0.65, 1.2), fid);
    } else {
      /* 'modernist_mep': Raised Glass Skylight Atrium Monitor + BMU Maintenance Gantry Frame */
      const mu = opts.mu ?? L * 0.18, mL = Math.min(L * 0.32, 12.5), mW = Math.min(W * 0.42, 9.5);
      LMK.put(matSarPureW,  box(fr, mu, 0, H + 0.14, mL, 0.68, mW), fid);
      LMK.put(matThamBlueG, box(fr, mu, 0, H + 0.80, mL - 0.9, 0.34, mW - 0.9), fid);
      LMK.put(matMarvesAlu, box(fr, mu, 0, H + 1.14, mL - 0.6, 0.12, 0.24), fid);
    }

    if (opts.antenna) {
      const [ax, az] = fr.P(pu, pv);
      LMK.put(matMcdAlu, cyl(ax, az, H + pH + 0.35, 9.5, 0.15, 0.04, 6), fid);
      LMK.put(matMcdCrim, new THREE.SphereGeometry(0.24, 6, 6).translate(ax, H + pH + 9.85, az), fid);
    }
  };
  const scaleR_safe = (ring, cx, cz, k) => ring.map(([x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k]);
  const putHollowParapet = (mat, ring, y0, y1, fid, thick = 0.55) => {
    const h = Math.max(0.2, y1 - y0);
    for (const e of edges(ring, 2)) {
      LMK.put(mat, box(e.fr, e.l * 0.5, 0, y0, e.l + thick * 0.5, h, thick), fid);
    }
  };

  /* Smooth sculpted 3D Golden Arches `M` builder (ExtrudeGeometry -> non-indexed, zero blocky glitches!) */
  const buildGoldenArchM = (W, H, D) => {
    const sh = new THREE.Shape();
    const hw = W * 0.5, t = W * 0.145;
    // Outer contour (left foot -> left arch peak -> center saddle -> right arch peak -> right foot)
    sh.moveTo(-hw, 0);
    sh.bezierCurveTo(-hw, H * 0.96, -W * 0.07, H * 1.06, 0, H * 0.36);
    sh.bezierCurveTo( W * 0.07, H * 1.06,  hw, H * 0.96, hw, 0);
    sh.lineTo(hw - t, 0);
    // Inner contour returning right -> center -> left
    sh.bezierCurveTo(hw - t, H * 0.72,  W * 0.08, H * 0.80,  t * 0.42, H * 0.16);
    sh.lineTo(-t * 0.42, H * 0.16);
    sh.bezierCurveTo(-W * 0.08, H * 0.80, -(hw - t), H * 0.72, -(hw - t), 0);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: D, bevelEnabled: false, curveSegments: 14 });
    g.translate(0, 0, -D * 0.5);
    g.deleteAttribute('uv');
    return g.index ? g.toNonIndexed() : g;
  };

  /* Smooth curved quarter-arc corner extrusion (for McD Thamrin Jaya curved videotron corner!) */
  const buildCornerArcWall = (rIn, rOut, h, segs = 12) => {
    const sh = new THREE.Shape();
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 0.5;
      const x = Math.cos(a) * rOut, y = Math.sin(a) * rOut;
      if (i === 0) sh.moveTo(x, y); else sh.lineTo(x, y);
    }
    for (let i = segs; i >= 0; i--) {
      const a = (i / segs) * Math.PI * 0.5;
      sh.lineTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
    }
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(Math.PI * 0.5); // shape XY -> world XZ (x=+du, z=+dv), extruded down -Y then shifted up +h
    g.translate(0, h, 0);
    g.deleteAttribute('uv');
    return g.index ? g.toNonIndexed() : g;
  };

  /* Helper: place an oriented 3D mesh cleanly in a landmark frame f at (du, dv, y) + extra local Y yaw */
  const putMeshInFrame = (mat, geo, f, du, dv, y, extraYaw = 0, fid = -1) => {
    const g = geo.clone();
    if (extraYaw) g.rotateY(extraYaw);
    g.rotateY(f.ry);
    const [wx, wz] = f.P(du, dv);
    g.translate(wx, y, wz);
    LMK.put(mat, g, fid);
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
    /* Rooftop Skydeck terraced green planter rim atop Sarinah podium + outdoor cafe lounge umbrellas & pergolas */
    LMK.put(matSarPureW, ext([scaleR(ring, 1.012)], POD - 0.6, POD + 0.35), fid);
    LMK.put(matLeafL,    ext([scaleR(ring, 0.96)], POD + 0.25, POD + 0.75), fid);
    LMK.put(matPromGran, ext([scaleR(ring, 0.86)], POD + 0.30, POD + 0.78), fid);
    const fSkyDeck = frame(cx - 18.0, cz, 0);
    for (let sz = -22; sz <= 22; sz += 11) {
      LMK.put(matMcdWood,  box(fSkyDeck, 0, sz, POD + 0.78, 5.4, 0.14, 5.4), fid);
      LMK.put(matDarkRib,  cyl(cx - 18.0, cz + sz, POD + 0.88, 2.4, 0.05, 0.05, 6), fid);
      LMK.put(matSarPureW, cyl(cx - 18.0, cz + sz, POD + 3.15, 0.48, 1.85, 0.14, 8), fid);
      LMK.put(matGoldLed,  box(fSkyDeck, 0, sz, POD + 3.05, 0.18, 0.18, 0.18), fid);
    }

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
      /* Restored 1962 Sukarno Stone Relief Plinth inside the open front plaza (3D red SARINAH lettering mounted in thamrin-cfd-showcase.js!) */
      LMK.put(matSariChamp, box(fW, 0, -0.6, 0.0, 14.0, 4.1, 0.85), fid);
      LMK.put(matGoldLed,   box(fW, 0, -0.15, 4.1, 13.4, 0.18, 0.25), fid);
    }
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
    /* Iconic wide flat projecting cantilevered roof cornice overhang + articulated Sarinah 1962 Skydeck & MEP Roof! */
    LMK.put(matSarPureW, ext([scaleR(ring, 1.055)], H - 1.5, H), fid);
    putHollowParapet(matSarPureW, scaleR(ring, 1.050), H, H + 1.05, fid, 0.55);
    addTowerRooftopMEP(ring, cx, cz, H, fid, { archetype: 'sky_terrace', pentH: 3.4, pentMat: matSarCream, antenna: true });
    addRimLed(matGoldLed, scaleR(ring, 1.048), H - 1.75, 0.30, fid);
    if (fid >= 0) Object.assign(FT[fid], { top: H + 4, hTxt: '53 m (14 lantai, Heritage 1962)', hSrc: 'Sarinah Thamrin (Revitalisasi 2022): podium anyaman emas-krem, huruf timbul 3D merah SARINAH, amfiteater plaza, & menara 1962 putih-krem.' });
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
    putHollowParapet(matSarPureW, scaleR(ring, 1.014), POD + 0.2, POD + 1.15, fid, 0.55);
    LMK.put(matRoofDeck,   ext([scaleR(ring, 0.96)], POD + 0.28, POD + 0.44), fid);
    /* Podium Rooftop Resort Swimming Pool + Teak Sun Deck (south wing atop Sari Pacific podium!) */
    const fSpPool = frame(cx + 4.5, cz + 26.0, 0);
    LMK.put(matMcdWood,  box(fSpPool, 0, 0, POD + 0.40, 16.5, 0.22, 24.0), fid);
    LMK.put(matSarPureW, box(fSpPool, 0, 0, POD + 0.60, 10.6, 0.18, 18.4), fid);
    LMK.put(matPoolCyan, box(fSpPool, 0, 0, POD + 0.68,  9.4, 0.14, 17.2), fid);
    for (let pz = -6.5; pz <= 6.5; pz += 3.25) {
      LMK.put(matSarPureW, box(fSpPool, -6.5, pz, POD + 0.62, 1.8, 0.34, 0.85), fid);
      LMK.put(matSarPureW, box(fSpPool,  6.5, pz, POD + 0.62, 1.8, 0.34, 0.85), fid);
    }
    /* East Podium Rooftop Landscaped Garden Deck, Atrium Skylights & Screened HVAC Chiller Plant (no bare white slab!) */
    const fSpEast = frame(cx + 15.0, cz - 8.0, 0);
    LMK.put(matMcdWood,   box(fSpEast,  0.0,  12.0, POD + 0.42, 18.0, 0.18, 22.0), fid);
    LMK.put(matLeafL,     box(fSpEast, -6.2,  12.0, POD + 0.56,  2.6, 0.72, 18.0), fid);
    LMK.put(matLeafL,     box(fSpEast,  6.2,  12.0, POD + 0.56,  2.6, 0.72, 18.0), fid);
    LMK.put(matSarPureW,  box(fSpEast,  0.0,  12.0, POD + 0.58,  7.6, 0.65, 13.5), fid);
    LMK.put(matThamBlueG, box(fSpEast,  0.0,  12.0, POD + 1.18,  6.6, 0.22, 12.4), fid);
    /* North-East Screened HVAC Chiller Enclosure + 3 Cooling Drums */
    LMK.put(matDarkRib,   box(fSpEast,  0.0, -14.0, POD + 0.42, 16.5, 2.85, 13.0), fid);
    LMK.put(matMarvesAlu, box(fSpEast,  0.0, -14.0, POD + 3.25, 16.8, 0.24, 13.3), fid);
    for (const dxC of [-5.2, 0.0, 5.2]) {
      const [cxC, czC] = fSpEast.P(dxC, -25.5);
      LMK.put(matMarvesAlu, cyl(cxC, czC, POD + 0.42, 2.25, 1.65, 1.55, 10), fid);
      LMK.put(matDarkRib,   cyl(cxC, czC, POD + 2.60, 0.22, 1.35, 1.35, 10), fid);
    }
    /* Note: Iconic White Mushroom-Column Porte-Cochère is now built 1:1 on actual OSM canopy footprint `w657131798` in thamrin-precinct-detail.js! */
  });
  addDet('w483591629', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const POD = 14.0, H = 63.0;
    const obS = obbOf(ring);
    LMK.put(matHotelWarmG, ext([scaleR(ring, 0.976)], POD, H - 3.5), fid);
    for (let y = POD; y < H - 2.5; y += 3.1) {
      LMK.put(matSariChamp, ext([scaleR(ring, 1.008)], y, y + 1.15), fid);
    }
    /* Deep waffle-grid precast facade bays (step_103_shot_1!) */
    for (const e of edges(ring, 10)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      for (let s = 2.4; s < e.l - 2.0; s += 3.6) {
        LMK.put(matSariChamp, box(e.fr, s, -0.34 * outS, POD, 0.78, H - POD, 0.68), fid);
      }
    }
    /* 1:1 `step_103_shot_1`: ICONIC BRIGHT CRIMSON-RED SLOPED MANSARD ROOF CROWN + TALL BEIGE REAR ELEVATOR SHAFT + CHILLERS! */
    LMK.put(matSariChamp, ext([scaleR(ring, 1.016)], H - 3.6, H + 0.6), fid);
    putHollowParapet(matSariChamp, scaleR(ring, 1.016), H + 0.2, H + 1.2, fid, 0.65);
    LMK.put(matRoofDeck, ext([scaleR(ring, 0.96)], H - 0.1, H + 0.35), fid);
    /* Stepped crimson-red sloped mansard crown penthouse with crisp standing-seam ribs & central skylight gallery (NOT flat red box!) */
    const fSariRf = frame(cx, cz, obS.a);
    const mL = Math.min(obS.L * 0.72, 58.0), mW = Math.min(obS.W * 0.66, 17.5);
    LMK.put(matSariRedRf, box(fSariRf, 0, 0, H + 0.35, mL, 2.2, mW), fid);
    LMK.put(matSariRedRf, box(fSariRf, 0, 0, H + 2.55, mL - 2.4, 2.0, mW - 2.2), fid);
    LMK.put(matRoofDeck,  box(fSariRf, 0, 0, H + 4.55, mL - 4.8, 0.35, mW - 4.4), fid);
    LMK.put(matSariRedRf, box(fSariRf, 0, -(mW - 4.4) * 0.46, H + 4.55, mL - 4.4, 1.35, 1.1), fid);
    LMK.put(matSariRedRf, box(fSariRf, 0,  (mW - 4.4) * 0.46, H + 4.55, mL - 4.4, 1.35, 1.1), fid);
    for (let du = -mL * 0.42; du <= mL * 0.42; du += 5.5) {
      LMK.put(matSariChamp, box(fSariRf, du, 0, H + 4.88, 0.24, 0.22, mW - 5.2), fid);
    }
    LMK.put(matThamBlueG, box(fSariRf, -6.0, 0, H + 4.92, 14.0, 0.72, 5.6), fid);
    /* Tall beige-cream rear elevator/MEP core tower rising above red mansard (`step_103_shot_1` upper-right!) */
    LMK.put(matSariChamp, box(fSariRf, mL * 0.32, 2.2, H + 0.35, 11.5, 9.8, 9.2), fid);
    LMK.put(matDarkRib,   box(fSariRf, mL * 0.32, 2.2, H + 10.15, 11.9, 0.28, 9.6), fid);
    /* Rooftop cooling drums flanking mansard */
    for (const du of [-mL * 0.42, mL * 0.44]) {
      const [rxC, rzC] = fSariRf.P(du, -2.5);
      LMK.put(matMarvesAlu, cyl(rxC, rzC, H + 0.35, 2.6, 1.85, 1.75, 10), fid);
    }
    addRimLed(matGoldLed, scaleR(ring, 1.018), H + 0.4, 0.32, fid);
    const sSariTop = mkOfficialLogoMat(ctx, 'autograph-collection', {
      mode: 'cutout', forceMonoColor: '#fff4d4',
      wPx: 1024, hPx: 300, glowCol: 'vec3(1.18, 0.98, 0.64)', nightGain: 2.25, dayGlow: 0.12,
    });
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.016), cx, cz, -1, 0, H - 1.9, 22, 5.2, sSariTop, {
      minL: 14, off: 0.22, label: 'Sari_Pacific_Top',
    });
    if (fid >= 0) Object.assign(FT[fid], { top: H + 11, hTxt: '63 m (18 lantai)', hSrc: 'Hotel Sari Pacific Jakarta, Autograph Collection: fasad waffle krem, mahkota atap merah ikonik, kolom payung putih, 3D SARI PACIFIC, & kolam podium.' });
  });

  /* ============================================================================
     3) MENARA CAKRAWALA / SKYLINE BUILDING (w120691313, 63 m) & DJAKARTA THEATER XXI / STARBUCKS SKYLINE (w658653977, 16 m)
        1:1 FOTO Des 2024 bawaslu_cakrawala_1.jpg & Perempatan Sarinah NE Corner:
        - Tower (w120691313): 18 crisp cantilevered horizontal white concrete slabs rising cleanly above podium (ZERO overlap!)
        - Podium (w658653977): SW Perempatan Sarinah corner = Starbucks Skyline Flagship (dark glass + teak wood soffit +
          outdoor emerald patio umbrellas + glowing giant Cakrawala corner LED billboard!), East wing = Djakarta Theater XXI!
     ============================================================================ */
  addDet('w120691313', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const POD = 14.5, H = 63.0;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.004)], 0, 1.2), fid);
    LMK.put(matThamDarkG, ext([scaleR(ring, 0.975)], 1.2, H - 1.5), fid);
    /* 18 iconic projecting horizontal white concrete slabs wrapping Menara Cakrawala (stop strictly at H-1.5 so roof deck is NEVER buried!) */
    for (let y = POD; y <= H - 1.5; y += 3.0) {
      LMK.put(matCakraConc, ext([scaleR(ring, 1.028)], y, y + 1.05), fid);
    }
    LMK.put(matCakraConc, ext([scaleR(ring, 1.026)], H - 1.2, H), fid);
    putHollowParapet(matCakraConc, scaleR(ring, 1.026), H, H + 1.15, fid, 0.58);
    /* Menara Cakrawala / Skyline Building authentic modernist MEP roofscape (`step_94_shot_1`!) */
    addTowerRooftopMEP(ring, cx, cz, H, fid, { archetype: 'modernist_mep', pentH: 4.6, pentMat: matDarkRib, pu: -5.5, cu: 7.5, antenna: true });
    if (fid >= 0) Object.assign(FT[fid], { top: H + 12, hTxt: '63 m (18 lantai, 1974)', hSrc: 'Menara Cakrawala (Skyline Building): 18 sabuk beton horizontal kantilever, penthouse mekanikal atap, Starbucks Skyline, Burger King, Subway, & Djakarta Theater XXI.' });
  });

  /* Skyline Podium + Starbucks Skyline Corner Flagship + Burger King + Subway (w658653977, Perempatan Sarinah NE corner — 1:1 `step_94_shot_1`!) */
  addDet('w658653977', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = 14.2;
    LMK.put(matAndesite, ext([scaleR(ring, 1.004)], 0, 0.6), fid);
    LMK.put(matDarkRib,  ext([scaleR(ring, 0.996)], 0.6, H - 1.4), fid);
    putHollowParapet(matSarPureW, scaleR(ring, 1.008), H - 1.4, H + 0.65, fid, 0.52);
    LMK.put(matRoofDeck, ext([scaleR(ring, 0.96)], H - 0.55, H - 0.08), fid);
    /* Articulated Skyline Podium Roofscape (skylight gallery, planter terrace strip, screened HVAC chillers & cooling drums!) */
    const fPodRf = frame(-438.0, 342.0, 0);
    LMK.put(matSarPureW,  box(fPodRf,  0.0,  0.0, H - 0.06, 16.0, 0.72, 10.5), fid);
    LMK.put(matThamBlueG, box(fPodRf,  0.0,  0.0, H + 0.64, 14.6, 0.22,  9.2), fid);
    LMK.put(matMcdWood,   box(fPodRf,  0.0, -7.8, H - 0.06, 20.0, 0.18,  3.2), fid);
    LMK.put(matLeafL,     box(fPodRf,  0.0, -8.2, H + 0.12, 18.0, 0.65,  1.6), fid);
    LMK.put(matMarvesAlu, box(fPodRf, 16.0, -4.0, H - 0.06, 11.0, 2.25,  8.0), fid);
    LMK.put(matDarkRib,   box(fPodRf, 16.0, -4.0, H + 2.18, 11.3, 0.22,  8.3), fid);
    for (const dxC of [12.5, 17.0, 21.5]) {
      const [cxC, czC] = fPodRf.P(dxC, 6.2);
      LMK.put(matMarvesAlu, cyl(cxC, czC, H - 0.06, 1.95, 1.45, 1.38, 10), fid);
      LMK.put(matDarkRib,   cyl(cxC, czC, H + 1.86, 0.20, 1.20, 1.20, 10), fid);
    }
    for (const e of edges(ring, 10)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      /* Skip vertical fins along South/West branded signage faces (`Djakarta_Theater_XXI`, `Skyline LED`, `Starbucks`) -> ZERO fin-through-logo slicing! */
      const isSouthOrWestSignWall = (mz > cz + 3.0) || (mx < cx - 3.0);
      if (isSouthOrWestSignWall) continue;
      for (let s = 2.0; s < e.l - 1.4; s += 2.0) {
        LMK.put(matDarkCharc, box(e.fr, s, -0.22 * outS, 5.2, 0.34, H - 6.8, 0.46), fid);
      }
    }
    // SW Perempatan Sarinah Corner (-453.0, 355.0): STARBUCKS + BURGER KING + SUBWAY + CURVED SKYLINE LED (`step_94_shot_1`!)
    const fSky = frame(-453.0, 355.0, 0.0);
    // Double-height warm-lit Starbucks / Burger King / Subway glass retail frontage
    LMK.put(matHotelWarmG, box(fSky, 12.0, -0.4, 0.2, 24.5, 5.2, 1.2), fid);
    LMK.put(matHotelWarmG, box(fSky, -0.4, -9.5, 0.2,  1.2, 5.2, 18.5), fid);
    // Crisp WHITE architectural fascia canopy over Starbucks (`step_94_shot_1`: crisp white fascia + warm wood soffit + dark espresso trim!)
    LMK.put(matSarPureW, box(fSky,  5.8,  1.2, 5.45, 13.8, 1.15, 3.3), fid);
    LMK.put(matMcdWood,  box(fSky,  5.8,  1.1, 5.32, 13.0, 0.14, 2.9), fid);
    LMK.put(matSarPureW, box(fSky, -1.2, -9.5, 5.45,  3.3, 1.15, 22.0), fid);
    LMK.put(matMcdWood,  box(fSky, -1.1, -9.5, 5.32,  2.9, 0.14, 21.0), fid);
    // Burger King crimson-and-cream canopy extension east of Starbucks + Subway green-yellow awning (`step_94_shot_1`!)
    LMK.put(matMcdCrim,  box(fSky, 16.5,  1.2, 5.45,  7.6, 1.05, 3.1), fid);
    LMK.put(matSbxGreen, box(fSky, 23.8,  1.2, 5.45,  7.0, 1.05, 3.1), fid);
    LMK.put(matGoldLed,  box(fSky, 11.5,  2.72, 5.42, 26.5, 0.10, 0.12), fid);
    LMK.put(matGoldLed,  box(fSky, -2.72, -9.5, 5.42, 0.12, 0.10, 21.6), fid);
    // Iconic White-Framed Giant Skyline Digital Videotron perched cleanly above Starbucks canopy (`step_94_shot_1`!)
    LMK.put(matSarPureW, box(fSky,  6.5, -0.5, 6.7, 15.2, 7.6, 1.0), fid);
    LMK.put(matDarkRib,  box(fSky,  6.5,  0.02, 7.0, 14.4, 7.0, 0.25), fid);
    LMK.put(matSarPureW, box(fSky, -0.5, -7.5, 6.7,  1.0, 7.6, 15.2), fid);
    LMK.put(matDarkRib,  box(fSky, -1.02, -7.5, 7.0, 0.25, 7.0, 14.4), fid);
    const sSkyLed = mkOfficialLogoMat(ctx, null, {
      mode: 'cutout', wPx: 1024, hPx: 512, glowCol: 'vec3(0.95, 0.96, 1.05)', nightGain: 1.55, dayGlow: 0.42,
      extraDraw: (c, w, h) => {
        const g = c.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#0a1e42'); g.addColorStop(0.55, '#0e4c8a'); g.addColorStop(1, '#00704a');
        c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.fillStyle = 'rgba(255, 199, 44, 0.94)'; c.fillRect(0, h * 0.80, w, h * 0.20);
        c.textAlign = 'left'; c.textBaseline = 'middle';
        c.fillStyle = '#ffffff'; c.font = '900 72px "Helvetica Neue", Arial, sans-serif';
        c.fillText('MENARA CAKRAWALA', 48, h * 0.28);
        c.fillStyle = '#bae6fd'; c.font = '800 42px "Helvetica Neue", Arial, sans-serif';
        c.fillText('STARBUCKS · BURGER KING · SUBWAY · XXI', 48, h * 0.54);
        c.fillStyle = '#0a1e42'; c.font = '900 38px "Helvetica Neue", Arial, sans-serif';
        c.fillText('SKYLINE BUILDING · JL. M.H. THAMRIN NO. 9', 48, h * 0.90);
      },
    });
    mountLogoOnFrame(ctx, fSky,  6.5,  0.18, 10.5, 14.0, 6.6, 0, sSkyLed, { label: 'Skyline_LED_S' });
    mountLogoOnFrame(ctx, fSky, -1.18, -7.5, 10.5, 14.0, 6.6, -Math.PI * 0.5, sSkyLed, { label: 'Skyline_LED_W' });
    // Authentic Official Starbucks Siren + `STARBUCKS` (white fascia), Burger King, & Subway logos (`public/logos/`!)
    const sSbx = mkOfficialLogoMat(ctx, 'starbucks', {
      mode: 'badge-text', title: 'STARBUCKS', bg: '#f6f8f5', fg: '#006241', accent: '#00704a', badgeFrac: 0.26,
      wPx: 1024, hPx: 256, glowCol: 'vec3(0.88, 1.08, 0.94)', nightGain: 2.05, dayGlow: 0.34,
    });
    const sBk = mkOfficialLogoMat(ctx, 'burger-king', {
      mode: 'badge-text', title: 'BURGER KING', bg: '#f9f0e2', fg: '#d62300', accent: '#ff8732', badgeFrac: 0.28,
      wPx: 768, hPx: 240, glowCol: 'vec3(1.15, 0.95, 0.74)', nightGain: 2.05, dayGlow: 0.32,
    });
    const sSub = mkOfficialLogoMat(ctx, 'subway', {
      mode: 'fascia', bg: '#006241', accent: '#ffc72c', wPx: 768, hPx: 220,
      glowCol: 'vec3(1.0, 0.98, 0.78)', nightGain: 2.00, dayGlow: 0.32,
    });
    mountLogoOnFrame(ctx, fSky,  5.6,  2.92, 6.08, 11.4, 1.48, 0, sSbx, { mat: matSarPureW, depth: 0.26, fid, label: 'Starbucks_Skyline_S' });
    mountLogoOnFrame(ctx, fSky, -2.92, -7.2, 6.08, 11.4, 1.48, -Math.PI * 0.5, sSbx, { mat: matSarPureW, depth: 0.26, fid, label: 'Starbucks_Skyline_W' });
    mountLogoOnFrame(ctx, fSky, 16.5,  2.88, 6.04,  7.4, 1.38, 0, sBk,  { mat: matMcdCrim, depth: 0.26, fid, label: 'BurgerKing_Skyline_S' });
    mountLogoOnFrame(ctx, fSky, 23.8,  2.88, 6.04,  6.8, 1.38, 0, sSub, { mat: matSbxGreen, depth: 0.26, fid, label: 'Subway_Skyline_S' });
    // Outdoor Starbucks emerald patio umbrellas, teak tables & red valet bollards on SW forecourt
    for (let ui = 0; ui < 4; ui++) {
      const [ux, uz] = fSky.P(2.5 + ui * 4.6, 4.4);
      LMK.put(matDarkRib,  cyl(ux, uz, 0.0, 2.45, 0.05, 0.06, 6), fid);
      LMK.put(ui < 2 ? matSbxGreen : matMcdCrim, box(fSky, 2.5 + ui * 4.6, 4.4, 2.38, 2.55, 0.14, 2.55), fid);
      LMK.put(matMcdWood,  cyl(ux, uz, 0.0, 0.78, 0.48, 0.48, 8), fid);
    }
    // Djakarta Theater XXI glowing golden marquee linking Skyline Podium to w118394238 Djakarta Theater Hall!
    const sXxi = mkOfficialLogoMat(ctx, 'xxi', {
      mode: 'badge-text', title: 'Djakarta Theater', bg: '#181a1f', fg: '#f4c83c', badgeFrac: 0.26,
      wPx: 1024, hPx: 256, glowCol: 'vec3(1.25, 1.02, 0.36)', nightGain: 2.25,
    });
    mountLogoOnFrame(ctx, fSky, 31.0, 0.65, 9.8, 16.0, 3.6, 0, sXxi, { mat: matDarkRib, depth: 0.55, fid, label: 'Djakarta_Theater_XXI' });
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
        /* Stepped postmodern executive crown (helipad & true 3D SINAR MAS letters mounted in thamrin-cfd-showcase.js!) */
        LMK.put(matSinarGran, ext([scaleR(ring, 0.94)], H - 12, H - 4), fid);
        LMK.put(matThamBlueG, ext([scaleR(ring, 0.88)], H - 4, H), fid);
        addRimLed(matGoldLed, scaleR(ring, 0.945), H - 12.1, 0.38, fid);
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
    LMK.put(matMarvesAlu, ext([scaleR(ring, 1.004)], H - 7.5, H - 0.4), fid);
    /* Deep vertical silver structural fins wrapping ALL 4 facades (`step_82_shot_1` background!) */
    for (const e of edges(ring, 10)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      for (let s = 2.2; s < e.l - 1.6; s += 3.2) {
        LMK.put(matMarvesAlu, box(e.fr, s, -0.28 * outS, 2.4, 0.42, H - 2.6, 0.52), fid);
      }
    }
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
    putHollowParapet(matMarvesAlu, scaleR(ring, 1.006), H - 0.5, H + 1.15, fid, 0.58);
    addTowerRooftopMEP(ring, cx, cz, H - 0.15, fid, { archetype: 'solar_gov', pentH: 3.8, pentMat: matDarkRib, antenna: true });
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
    LMK.put(matSarPureW, ext([scaleR(ring, 1.012)], H - 1.2, H), fid);
    putHollowParapet(matSarPureW, scaleR(ring, 1.012), H, H + 1.25, fid, 0.58);
    addTowerRooftopMEP(ring, cx, cz, H, fid, { archetype: 'solar_gov', pentH: 3.8, pentMat: matDarkRib, pu: -7.0, cu: -7.0, cv: 9.0, su: 8.5, antenna: true });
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
    /* Articulated upper mechanical crown with dark recessed acoustic louvers + white pilasters (ZERO blank white forehead!) */
    LMK.put(matDarkRib,   ext([scaleR(ring, 0.985)], H - 13.5, H - 1.2), fid);
    LMK.put(matBrinWhite, ext([rBrinTop], H - 14.0, H - 11.2), fid);
    LMK.put(matBrinWhite, ext([rBrinTop], H - 2.6, H - 0.2), fid);
    for (const e of edges(ring, 10)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      for (let s = 2.4; s < e.l - 1.8; s += 4.2) {
        LMK.put(matBrinWhite, box(e.fr, s, -0.32 * outS, 2.4, 0.72, H - 2.6, 0.62), fid);
      }
    }
    putHollowParapet(matBrinWhite, scaleR(ring, 1.008), H - 0.2, H + 1.25, fid, 0.62);
    /* Full BRIN Innovation HQ Fifth-Facade Roofscape: dark waterproof deck, iconic cylindrical cooling drum, louvered chiller house, & solar PV arrays! */
    addTowerRooftopMEP(ring, cx, cz, H - 0.1, fid, { archetype: 'solar_gov', pentH: 4.2, pentMat: matDarkRib, pu: -12.0, cu: -12.0, cv: 11.0, su: 12.0, antenna: true });
    LMK.put(matMarvesAlu, cyl(cx, cz, H + 0.05, 5.8, 5.6, 5.2, 20), fid);
    LMK.put(matDarkCharc, cyl(cx, cz, H + 1.0, 2.2, 5.75, 5.75, 20), fid);
    LMK.put(matDarkRib,   cyl(cx, cz, H + 5.75, 0.45, 4.6, 4.4, 20), fid);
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
  /* 6A) Menara Thamrin (w262167416, 91 m — Kajima modernist beige-granite vertical bay tower, FIXED GLASS CORE OUTSIDE-IN!) */
  addDet('w262167416', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = 91.0;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.006)], 0, 2.5), fid);
    /* Continuous recessed blue-silver glazing visible cleanly on ALL 4 FACADES (never swallowed by opaque solid block!) */
    LMK.put(matThamBlueG, ext([scaleR(ring, 0.976)], 2.5, H - 4.5), fid);
    LMK.put(matSariChamp, ext([scaleR(ring, 1.004)], 2.5, 5.2), fid);
    for (let y = 8.4; y < H - 4.2; y += 3.6) LMK.put(matSariChamp, ext([scaleR(ring, 1.004)], y, y + 1.15), fid);
    for (const e of edges(ring, 10)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      /* Bold corner structural piers + crisp vertical Kajima granite mullions on EVERY facade! */
      LMK.put(matSariChamp, box(e.fr, 0.9, -0.36 * outS, 2.5, 1.85, H - 2.5, 0.85), fid);
      LMK.put(matSariChamp, box(e.fr, e.l - 0.9, -0.36 * outS, 2.5, 1.85, H - 2.5, 0.85), fid);
      for (let s = 3.2; s < e.l - 2.4; s += 3.4) LMK.put(matSariChamp, box(e.fr, s, -0.32 * outS, 2.5, 0.65, H - 2.5, 0.64), fid);
    }
    LMK.put(matSariChamp, ext([scaleR(ring, 1.014)], H - 4.5, H), fid);
    putHollowParapet(matSariChamp, scaleR(ring, 1.015), H, H + 1.35, fid, 0.65);
    addTowerRooftopMEP(ring, cx, cz, H, fid, { archetype: 'helipad_exec', pentH: 4.2, pentMat: matDarkRib, helipad: true, hu: 5.5, hv: 0.0, pu: -11.5, cu: -11.5, cv: 9.0, antenna: true });
    const eMT = pickEdgeFacing(edges, scaleR(ring, 1.015), cx, cz, 1, 0, 12);
    if (eMT) put3DText(LMK, goldM, 'MENARA THAMRIN', eMT.mx + eMT.ox * 0.35, H - 2.8, eMT.mz + eMT.oz * 0.35, eMT.ox, eMT.oz, 1.55, 0.24, fid, 0.14, 0.10);
    addRimLed(matGoldLed, scaleR(ring, 1.016), H + 1.28, 0.32, fid);
  });

  /* 6B) Wisma Mandiri II (w120691393, 77m + Helipad!) & Wisma Mandiri I / Gedung BSI Thamrin (w120691378, 42m — 1:1 `step_121_shot_1/2`!) */
  for (const [id, H, isMain] of [['w120691393', 77, true], ['w120691378', 42, false]]) {
    addDet(id, ({ r, fid, ring, cx, cz, scaleR }) => {
      LMK.put(matAndesite,  ext([scaleR(ring, 1.006)], 0, 2.4), fid);
      /* Continuous recessed dark-bronze glazing visible cleanly on ALL 4 FACADES (FIXED: no opaque shell swallowing glass!) */
      LMK.put(matThamDarkG, ext([scaleR(ring, 0.976)], 2.4, H - 4.8), fid);
      LMK.put(matMandBrut,  ext([scaleR(ring, 1.004)], 2.4, 5.0), fid);
      for (let y = 8.0; y < H - 4.4; y += 3.6) LMK.put(matMandBrut, ext([scaleR(ring, 1.004)], y, y + 1.15), fid);
      for (const e of edges(ring, 8)) {
        const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
        const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
        LMK.put(matMandBrut, box(e.fr, 0.95, -0.38 * outS, 2.4, 1.9, H - 2.4, 0.86), fid);
        LMK.put(matMandBrut, box(e.fr, e.l - 0.95, -0.38 * outS, 2.4, 1.9, H - 2.4, 0.86), fid);
        for (let s = 3.2; s < e.l - 2.4; s += 3.6) LMK.put(matMandBrut, box(e.fr, s, -0.36 * outS, 2.4, 0.82, H - 2.4, 0.72), fid);
      }
      LMK.put(isMain ? matSarPureW : matMandBrut, ext([scaleR(ring, 1.012)], H - 4.8, H), fid);
      putHollowParapet(isMain ? matSarPureW : matMandBrut, scaleR(ring, 1.012), H, H + 1.30, fid, 0.62);
      if (isMain) {
        /* Wisma Mandiri II authentic rooftop elevated "H" helipad + screened chiller yard (`step_6.png` satellite!) */
        addTowerRooftopMEP(ring, cx, cz, H, fid, { archetype: 'helipad_exec', pentH: 4.0, pentMat: matDarkRib, helipad: true, hu: 5.5, hv: 0.0, pu: -12.0, cu: -12.0, cv: 9.0, antenna: true });
        const sMan = mkOfficialLogoMat(ctx, 'mandiri', {
          mode: 'fascia', bg: '#f6f7fa', accent: '#f0b418',
          wPx: 1024, hPx: 300, glowCol: 'vec3(0.95, 0.98, 1.0)', nightGain: 1.95,
        });
        mountLogoFlushOnRing(ctx, scaleR(ring, 1.012), cx, cz, -1, 0, H - 2.4, 19, 4.4, sMan, {
          minL: 12, backing: { mat: matSarPureW, fid }, label: 'Wisma_Mandiri_II',
        });
      } else {
        /* Wisma Mandiri I / Gedung BSI Thamrin (`step_121_shot_1/2`!): solar/MEP roof + steel space-frame rooftop truss carrying 3D teal `BSI` + orange star + vertical green LED! */
        addTowerRooftopMEP(ring, cx, cz, H, fid, { archetype: 'solar_gov', pentH: 3.6, pentMat: matDarkRib, pu: -7.0, cu: -7.0, cv: 7.5, su: 7.5, antenna: true });
        const sBsiW = mkOfficialLogoMat(ctx, 'bsi', {
          mode: 'fascia', bg: '#f5f8f7', accent: '#00a39d', border: '#f8ad3c',
          wPx: 1024, hPx: 280, glowCol: 'vec3(0.85, 1.05, 0.98)', nightGain: 2.05,
        });
        mountLogoFlushOnRing(ctx, scaleR(ring, 1.014), cx, cz, -1, 0, H - 2.4, 16.5, 4.0, sBsiW, {
          minL: 10, backing: { mat: matMandBrut, fid }, label: 'Wisma_Mandiri_BSI_W',
        });
        const eW = pickEdgeFacing(edges, scaleR(ring, 1.012), cx, cz, -1, 0, 10);
        if (eW) {
          const fLed = frame(eW.mx + eW.ox * 0.45, eW.mz + eW.oz * 0.45, Math.atan2(-eW.ox, eW.oz));
          LMK.put(matBsiTeal, box(fLed, 0, 0, 12.0, 4.2, 20.0, 0.44), fid);
          /* Photo-verified `step_121_shot_2` steel truss rooftop sign frame carrying bold 3D teal `BSI` + orange star! */
          LMK.put(matDarkRib, box(fLed, 0, -0.35, H + 1.25, 14.5, 0.28, 0.85), fid);
          for (let tu = -6.5; tu <= 6.51; tu += 2.6) {
            LMK.put(matDarkRib, box(fLed, tu, -0.45, H + 1.35, 0.16, 3.4, 0.16), fid);
          }
          put3DText(LMK, matBsiTeal, 'BSI', eW.mx + eW.ox * 0.65, H + 1.55, eW.mz + eW.oz * 0.65, eW.ox, eW.oz, 3.0, 0.48, fid, 0.14, 0.14);
          const [stX, stZ] = fLed.P(4.2, 0.25);
          LMK.put(matOrangeStar, cyl(stX, stZ, H + 4.05, 0.95, 0.62, 0.62, 5), fid);
        }
      }
    });
  }

  /* ============================================================================
     6C) TIER-3 HERO FLAGSHIP: GEDUNG JAYA THAMRIN + MCDONALD'S THAMRIN JAYA (w155111929, 46 m!)
         1:1 Alex Reference Photos #4 & #5 (Perempatan Sarinah NW Corner):
         - Upper office tower (y=11.5..46m): authentic Gedung Jaya warm bronze-brown vertical ribbed piers
           over deep blue-grey vertical ribbon glazing + clean hollow parapet (ZERO Z-fighting!)
         - Ground Floor (y=0..4.8m): dark-framed warm 2800K floor-to-ceiling corner glass hall, glowing
           tall yellow interior `M` portal facing Thamrin, small hanging black `M` blade sign, lush planters
         - Deep cantilevered L-wrap canopy (y=4.6..5.2m) with RIBBED WARM GOLDEN WOOD-SLAT SOFFIT + downlights
         - 2F reflective silver-blue corner glass pavilion + recessed open-air corner dining terrace with
           glass balustrades + GIANT SCULPTED 3D GOLDEN ARCHES `M` cantilevered on BOTH Perempatan Sarinah faces!
         - 3F CURVED-CORNER L-WRAP GLOWING VIDEOTRON BILLBOARD (`y=10.0..15.6m`) with warm LED rim outline!
         - Side Outdoor Café Patio (Wahid Hasyim forecourt): dark square patio umbrellas, wood café tables,
           DRAPED WARM GLOWING FAIRY STRING LIGHTS (`lampu kafe gantung`), orange cones, & blue `R` sign!
     ============================================================================ */
  addDet('w155111929', ({ r, fid, ring, cx, cz, scaleR }) => {
    const H = 46.0;
    // Locate exact SE corner (facing Perempatan Sarinah: max x + z!) dynamically from OSM ring
    let seIdx = 0, bestSE = -1e9;
    for (let i = 0; i < ring.length; i++) {
      const sc = ring[i][0] + ring[i][1];
      if (sc > bestSE) { bestSE = sc; seIdx = i; }
    }
    const se = ring[seIdx];
    const prevPt = ring[(seIdx - 1 + ring.length) % ring.length];
    const nextPt = ring[(seIdx + 1) % ring.length];
    // Pick South-edge vector (West -> East into SE) so +u points East (Thamrin) and +v points South (Wahid Hasyim)!
    const sw = (Math.abs(prevPt[0] - se[0]) > Math.abs(nextPt[0] - se[0])) ? prevPt : nextPt;
    const angSE = Math.atan2(se[1] - sw[1], se[0] - sw[0]);
    const fJ = frame(se[0], se[1], angSE);

    // 1) GEDUNG JAYA UPPER OFFICE TOWER (y = 1.2 / 11.2 .. 46.0 m — warm bronze vertical fins + recessed blue-grey glass!)
    LMK.put(matAndesite,   ext([scaleR(ring, 1.004)], 0, 1.2), fid);
    LMK.put(matThamBlueG,  ext([scaleR(ring, 0.976)], 1.2, H - 1.6), fid);
    for (let y = 4.5; y < H - 1.8; y += 3.45) {
      LMK.put(matJayaBronze, ext([scaleR(ring, 0.996)], y, y + 0.95), fid);
    }
    for (const e of edges(ring, 8)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      // Full-height fins on West & North walls (from y=1.2m), and starting above 2F McD podium (y=10.6m) on East & South walls!
      const isMcdCornerEdge = (mx > cx + 2.0) || (mz > cz + 4.0);
      const yFin0 = isMcdCornerEdge ? 10.6 : 1.2;
      const hFin  = H - 0.8 - yFin0;
      for (let s = 1.1; s < e.l - 0.8; s += 1.65) {
        LMK.put(matJayaBronze, box(e.fr, s, -0.34 * outS, yFin0, 0.34, hFin, 0.68), fid);
      }
      // Corner bronze structural piers
      LMK.put(matJayaBronze, box(e.fr, 0.55, -0.36 * outS, yFin0, 0.92, hFin, 0.78), fid);
      LMK.put(matJayaBronze, box(e.fr, e.l - 0.55, -0.36 * outS, yFin0, 0.92, hFin, 0.78), fid);
    }
    // Hollow rooftop parapet + full Gedung Jaya articulated MEP crown, cooling towers, solar array & TRUE 3D `JAYA` rooftop signs on BOTH East & South crowns with solid bronze backing (never shows backwards from behind!)
    putHollowParapet(matJayaBronze, scaleR(ring, 1.006), H - 1.5, H + 0.85, fid, 0.62);
    addTowerRooftopMEP(ring, cx, cz, H - 0.1, fid, { pentH: 3.8, pentMat: matJayaBronze, antenna: true });
    const [jyEX, jyEZ] = fJ.P(0.28, -16.0);
    LMK.put(matJayaBronze, box(fJ, -0.05, -16.0, H + 0.72, 0.44, 3.0, 11.4), fid);
    put3DText(LMK, matMcdGold, 'JAYA', jyEX, H + 0.98, jyEZ, 1, 0, 2.35, 0.42, fid, 0.16, 0.12);
    const [jySX, jySZ] = fJ.P(-13.5, 0.28);
    LMK.put(matJayaBronze, box(fJ, -13.5, -0.05, H + 0.72, 11.4, 3.0, 0.44), fid);
    put3DText(LMK, matMcdGold, 'JAYA', jySX, H + 0.98, jySZ, 0, 1, 2.35, 0.42, fid, 0.16, 0.12);
    addRimLed(matGoldLed, scaleR(ring, 1.008), H + 0.72, 0.24, fid, 0.22);

    // 2) INTEGRATED 2-STORY MCDONALD'S THAMRIN JAYA CORNER FLAGSHIP (du in [-20..+2.4], dv in [-25..+2.4], y = 0..15.6m!)
    // Ground floor elevated granite/terracotta corner plinth + recessed warm 2800K dining glass hall
    LMK.put(matPromGran,   box(fJ, -9.2, -11.8, 0.0, 21.8, 0.26, 26.8), fid);
    LMK.put(matHotelWarmG, box(fJ, -9.2,  0.15, 0.26, 19.6, 4.45, 0.45), fid); // South Wahid Hasyim warm glass
    LMK.put(matHotelWarmG, box(fJ,  0.15, -11.8, 0.26, 0.45, 4.45, 24.4), fid); // East Thamrin warm glass
    // Crisp dark ground-floor curtain-wall vertical mullions & entrance door frames
    for (let u = -18.6; u <= 0.2; u += 2.35) LMK.put(matDarkRib, box(fJ, u, 0.42, 0.26, 0.14, 4.45, 0.22), fid);
    for (let v = -23.6; v <= 0.2; v += 2.35) LMK.put(matDarkRib, box(fJ, 0.42, v, 0.26, 0.22, 4.45, 0.14), fid);
    // Warm architectural corner stone column inside glass entrance + Official `mcdonalds.png` McCafe fascia plaque (NO stacked double M!)
    LMK.put(matJayaBronze, box(fJ, -0.45, -1.8, 0.26, 0.95, 4.5, 0.95), fid);
    const sMcdOff = mkOfficialLogoMat(ctx, 'mcdonalds', {
      mode: 'badge-text', title: "McDonald's", sub: 'THAMRIN JAYA · McCAFÉ 24H',
      bg: '#1c1816', fg: '#ffc72c', accent: '#c8102e', badgeFrac: 0.24, wPx: 1024, hPx: 240,
      glowCol: 'vec3(1.18, 0.94, 0.36)', nightGain: 2.15,
    });
    mountLogoOnFrame(ctx, fJ,  2.74, -14.8, 5.02, 8.8, 1.12, Math.PI * 0.5, sMcdOff, { mat: matDarkRib, depth: 0.24, fid, label: 'McD_Fascia_E' });
    mountLogoOnFrame(ctx, fJ, -12.6,  2.74, 5.02, 8.8, 1.12, 0, sMcdOff, { mat: matDarkRib, depth: 0.24, fid, label: 'McD_Fascia_S' });
    // Small hanging matte-black glowing `M` blade sign under Thamrin canopy soffit
    LMK.put(matDarkRib, box(fJ, 1.55, -8.8, 3.55, 1.05, 0.92, 0.16), fid);
    const geoMiniM = buildGoldenArchM(0.76, 0.68, 0.22);
    putMeshInFrame(matGoldLed, geoMiniM, fJ, 1.55, -8.8, 3.66, 0, fid);

    // 3) DEEP CANTILEVERED L-WRAP RIBBED WARM WOOD-SLAT CANOPY (`plafon kisi kayu`, y = 4.65..5.26m!)
    // Structural dark fascia frame wrapping South & East sides (+2.45m cantilever!)
    LMK.put(matDarkRib, box(fJ, -8.8,  1.25, 4.82, 22.8, 0.42, 2.85), fid);
    LMK.put(matDarkRib, box(fJ,  1.25, -11.4, 4.82, 2.85, 0.42, 28.0), fid);
    // Warm golden wood-slat soffit ceiling + tactile longitudinal timber ribs + warm downlight glow strips!
    LMK.put(matMcdWood, box(fJ, -8.8,  1.22, 4.70, 22.4, 0.14, 2.65), fid);
    LMK.put(matMcdWood, box(fJ,  1.22, -11.4, 4.70, 2.65, 0.14, 27.6), fid);
    for (let k = 0; k < 5; k++) {
      const off = 0.25 + k * 0.52;
      LMK.put(matJayaBronze, box(fJ, -8.8, off, 4.66, 22.2, 0.05, 0.09), fid);
      LMK.put(matJayaBronze, box(fJ, off, -11.4, 4.66, 0.09, 0.05, 27.4), fid);
    }
    LMK.put(matGoldLed, box(fJ, -8.8, 1.45, 4.64, 21.8, 0.06, 0.26), fid);
    LMK.put(matGoldLed, box(fJ, 1.45, -11.4, 4.64, 0.26, 0.06, 26.8), fid);
    // Crisp brushed silver-aluminum outer canopy rim + warm white night LED line
    LMK.put(matMcdAlu,  box(fJ, -8.8, 2.68, 4.80, 23.0, 0.46, 0.16), fid);
    LMK.put(matMcdAlu,  box(fJ, 2.68, -11.4, 4.80, 0.16, 0.46, 28.2), fid);

    // 4) 2F REFLECTIVE SILVER-BLUE CORNER GLASS PAVILION + OPEN-AIR CORNER DINING TERRACE (y = 5.25..9.80m!)
    // Recessed 2F dining hall body behind glass balcony railing
    LMK.put(matThamBlueG, box(fJ, -9.8,  0.45, 5.26, 19.6, 4.45, 0.85), fid);
    LMK.put(matThamBlueG, box(fJ,  0.45, -12.4, 5.26, 0.85, 4.45, 25.0), fid);
    // Brushed aluminum horizontal 2F spandrel band + upper window framing (photo #4 silver-blue reflection!)
    LMK.put(matMcdAlu, box(fJ, -9.2,  1.25, 5.26, 21.4, 1.15, 0.28), fid);
    LMK.put(matMcdAlu, box(fJ,  1.25, -11.8, 5.26, 0.28, 1.15, 26.6), fid);
    // 2F Open-Air Corner Balcony Glass Balustrade overlooking Perempatan Sarinah!
    LMK.put(matThamBlueG, box(fJ, -5.2,  2.35, 5.30, 15.2, 1.25, 0.12), fid);
    LMK.put(matThamBlueG, box(fJ,  2.35, -6.4, 5.30, 0.12, 1.25, 17.6), fid);
    LMK.put(matMcdAlu,    box(fJ, -5.2,  2.35, 6.56, 15.4, 0.10, 0.16), fid);
    LMK.put(matMcdAlu,    box(fJ,  2.35, -6.4, 6.56, 0.16, 0.10, 17.8), fid);
    // Vertical aluminum mullions on 2F corner reflective glass
    for (let u = -18.5; u <= 2.3; u += 2.6) LMK.put(matDarkRib, box(fJ, u, 1.40, 5.26, 0.14, 4.45, 0.18), fid);
    for (let v = -23.5; v <= 2.3; v += 2.6) LMK.put(matDarkRib, box(fJ, 1.40, v, 5.26, 0.18, 4.45, 0.14), fid);
    // Glowing continuous warm LED architectural podium outline framing the entire 2F silhouette (1:1 photo #5!)
    LMK.put(matGoldLed, box(fJ, -19.8, 1.42, 5.20, 0.18, 5.05, 0.22), fid);
    LMK.put(matGoldLed, box(fJ, -14.8, 1.42, 10.15, 10.2, 0.18, 0.22), fid);
    LMK.put(matGoldLed, box(fJ,  1.42, -18.2, 10.15, 0.22, 0.18, 13.8), fid);
    LMK.put(matGoldLed, box(fJ,  1.42, -24.8, 5.20, 0.22, 5.05, 0.18), fid);

    // 5) GIANT SCULPTED 3D YELLOW GOLDEN ARCHES `M` AT THE 90° CORNER (1:1 photos #4 & #5!)
    const geoHeroM = buildGoldenArchM(4.85, 4.25, 0.56);
    // Primary Hero 3D `M` facing South-East across Perempatan Sarinah (bold golden relief + glowing yellow rim!)
    putMeshInFrame(matMcdGold, geoHeroM, fJ, -2.55, 2.52, 5.38, 0, fid);
    const geoHeroMGlow = buildGoldenArchM(4.65, 4.08, 0.12);
    putMeshInFrame(matGoldLed, geoHeroMGlow, fJ, -2.55, 2.82, 5.46, 0, fid);
    // Matching East Thamrin 3D Golden Arches `M` facing Thamrin traffic!
    const geoEastM = buildGoldenArchM(4.10, 3.65, 0.48);
    putMeshInFrame(matMcdGold, geoEastM, fJ, 2.52, -3.4, 5.55, Math.PI * 0.5, fid);
    const geoEastMGlow = buildGoldenArchM(3.92, 3.50, 0.12);
    putMeshInFrame(matGoldLed, geoEastMGlow, fJ, 2.78, -3.4, 5.62, Math.PI * 0.5, fid);

    // 6) 3F CURVED-CORNER L-WRAP GLOWING VIDEOTRON BILLBOARD (`y = 9.95 .. 15.65 m`, 1:1 photos #4 & #5!)
    // Cantilevered dark soffit overhang above 2F balcony terrace (with recessed warm ceiling strip lights!)
    LMK.put(matDarkRib, box(fJ, -4.6, 0.65, 9.75, 14.2, 0.44, 4.4), fid);
    LMK.put(matDarkRib, box(fJ, 0.65, -5.2, 9.75, 4.4, 0.44, 15.2), fid);
    LMK.put(matGoldLed, box(fJ, -4.6, 1.55, 9.70, 9.6, 0.08, 0.24), fid);
    LMK.put(matGoldLed, box(fJ, 1.55, -5.2, 9.70, 0.24, 0.08, 10.6), fid);
    // Rounded-corner structural housing (`rOut = 2.65`, centered at `(du = 0.0, dv = 0.0)`)
    const geoArcHouse = buildCornerArcWall(1.75, 2.65, 5.45, 14);
    putMeshInFrame(matDarkRib, geoArcHouse, fJ, 0.0, 0.0, 10.15, 0, fid);
    const geoArcRim = buildCornerArcWall(2.58, 2.76, 0.26, 14);
    putMeshInFrame(matGoldLed, geoArcRim, fJ, 0.0, 0.0, 10.15, 0, fid);
    putMeshInFrame(matGoldLed, geoArcRim, fJ, 0.0, 0.0, 15.38, 0, fid);
    // Flat structural backing arms meeting the curved corner seamlessly at du = 0 & dv = 0
    LMK.put(matDarkRib, box(fJ, -5.4, 2.25, 10.15, 10.8, 5.45, 0.85), fid);
    LMK.put(matDarkRib, box(fJ, 2.25, -6.0, 10.15, 0.85, 5.45, 12.0), fid);
    // Curved dark-crimson corner housing seamlessly linking both authentic `mcdonalds.png` L-wrap videotron faces (NO blank white bar!)
    const geoArcScreen = buildCornerArcWall(2.60, 2.72, 4.92, 14);
    putMeshInFrame(matMcdCrim, geoArcScreen, fJ, 0.0, 0.0, 10.42, 0, fid);
    const sMcdVidS = mkOfficialLogoMat(ctx, 'mcdonalds', {
      mode: 'badge-text', title: "McDonald's", sub: 'McCAFÉ · THAMRIN JAYA · 24 JAM',
      bg: '#b50e28', fg: '#ffffff', accent: '#ffc72c', badgeFrac: 0.30,
      wPx: 1024, hPx: 512, glowCol: 'vec3(1.15, 0.94, 0.72)', nightGain: 1.65, dayGlow: 0.38,
    });
    mountLogoOnFrame(ctx, fJ, -5.3, 2.74, 12.88, 10.4, 4.95, 0, sMcdVidS, { label: 'McD_Thamrin_Vid_S' });
    mountLogoOnFrame(ctx, fJ, 2.74, -5.9, 12.88, 11.4, 4.95, Math.PI * 0.5, sMcdVidS, { label: 'McD_Thamrin_Vid_E' });

    // 7) SIDE OUTDOOR CAFÉ PATIO ALONG WAHID HASYIM FORECOURT (1:1 photo #5 bottom-left!)
    // Paved granite patio slab (`du in [-21.5..-2.0], dv in [2.6..13.2]` — 5.1m clear of Wahid Hasyim road!)
    LMK.put(matPromGran, box(fJ, -11.8, 7.9, 0.02, 19.6, 0.14, 10.6), fid);
    // Lush concrete corner planter troughs flanking ground-floor glass & patio perimeter (photo #4!)
    for (const [pu, pv, pw, pd] of [[-5.0, 2.4, 4.2, 1.15], [-14.0, 2.4, 4.6, 1.15], [-19.8, 8.0, 1.2, 7.6]]) {
      LMK.put(matAndesite, box(fJ, pu, pv, 0.14, pw, 0.62, pd), fid);
      LMK.put(matLeafL,    box(fJ, pu, pv, 0.74, pw - 0.24, 0.78, pd - 0.24), fid);
    }
    // 6 dark square patio umbrellas (`2.55 x 2.55m`) + wooden café tables & dark chairs!
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        const uu = -17.4 + col * 4.6, vv = 5.4 + row * 4.6;
        const [ux, uz] = fJ.P(uu, vv);
        LMK.put(matMcdAlu,  cyl(ux, uz, 0.16, 2.42, 0.05, 0.06, 6), fid);
        LMK.put(matDarkRib, box(fJ, uu, vv, 2.48, 2.65, 0.14, 2.65), fid);
        LMK.put(matMcdWood, cyl(ux, uz, 0.16, 0.76, 0.52, 0.52, 8), fid);
        for (const sd of [-0.72, 0.72]) LMK.put(matDarkRib, box(fJ, uu + sd, vv, 0.16, 0.42, 0.48, 0.42), fid);
      }
    }
    // 4 slim matte-black fairy-light poles + DRAPED WARM GLOWING OVERHEAD FAIRY STRING LIGHTS (`lampu kafe gantung`!)
    const fPoles = [[-20.4, 3.6], [-4.2, 3.6], [-20.4, 12.6], [-4.2, 12.6]];
    for (const [pu, pv] of fPoles) {
      const [wx, wz] = fJ.P(pu, pv);
      LMK.put(matDarkRib, cyl(wx, wz, 0.14, 4.15, 0.055, 0.075, 6), fid);
    }
    // 3 parallel draped strings of warm glowing cafe bulbs crisscrossing over the outdoor umbrellas!
    for (const sv of [4.8, 8.1, 11.4]) {
      LMK.put(matDarkRib, box(fJ, -12.3, sv, 3.85, 16.4, 0.03, 0.03), fid);
      for (let bi = 0; bi < 13; bi++) {
        const t = bi / 12;
        const bu = -19.8 + t * 15.0;
        const sag = Math.sin(t * Math.PI) * 0.48;
        LMK.put(matGoldLed, box(fJ, bu, sv, 3.80 - sag, 0.14, 0.16, 0.14), fid);
      }
    }
    // Diagonal cross-draped fairy light string
    for (let bi = 0; bi < 11; bi++) {
      const t = bi / 10;
      const bu = -19.6 + t * 14.6, bv = 4.0 + t * 8.2;
      const sag = Math.sin(t * Math.PI) * 0.55;
      LMK.put(matGoldLed, box(fJ, bu, bv, 3.92 - sag, 0.14, 0.16, 0.14), fid);
    }
    // Street-edge details (1:1 photo #5): orange traffic cones along Thamrin edge + iconic blue `R` no-parking sign!
    for (let ci = 0; ci < 5; ci++) {
      const [cx0, cz0] = fJ.P(3.8, -1.2 - ci * 4.6);
      LMK.put(matConeOrg, cyl(cx0, cz0, 0.14, 0.68, 0.05, 0.18, 6), fid);
    }
    const [rx, rz] = fJ.P(3.6, -5.8);
    LMK.put(matMcdAlu, cyl(rx, rz, 0.14, 2.05, 0.04, 0.045, 6), fid);
    LMK.put(matTjBlue, box(fJ, 3.6, -5.8, 1.85, 0.58, 0.58, 0.07), fid);
    LMK.put(matSarPureW, box(fJ, 3.64, -5.8, 1.94, 0.10, 0.36, 0.09), fid);

    if (fid >= 0) Object.assign(FT[fid], { top: H + 4, hTxt: '46 m (Gedung Jaya + Flagship McDonald\'s Thamrin Jaya)', hSrc: 'Gedung Jaya & McDonald\'s Thamrin Jaya (Perempatan Sarinah): videotron lengkung L-wrap, Golden Arches 3D, plafon kisi kayu, teras 2F, & patio kafe outdoor.' });
  });
  addDet('w120691385', ({ r, fid, ring, cx, cz, scaleR }) => {
    const H = 56;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.005)], 0, 2.2), fid);
    LMK.put(matHotelWarmG, ext([scaleR(ring, 0.980)], 2.2, H - 4.0), fid);
    for (let y = 2.2; y < H - 4.0; y += 3.8) LMK.put(matTopasStone, ext([scaleR(ring, 1.002)], y, y + 1.85), fid);
    LMK.put(matTopasStone, ext([scaleR(ring, 0.92)], H - 4.0, H), fid);
    putHollowParapet(matTopasStone, scaleR(ring, 0.92), H, H + 1.15, fid, 0.55);
    addTowerRooftopMEP(scaleR(ring, 0.92), cx, cz, H, fid, { archetype: 'modernist_mep', pentH: 3.4, pentMat: matDarkRib, antenna: true });
    addRimLed(matGoldLed,  scaleR(ring, 0.925), H + 1.08, 0.32, fid);
  });
  addDet('w120691255', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = 69;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.005)], 0, 2.4), fid);
    LMK.put(matSariChamp, ext([scaleR(ring, 0.996)], 2.4, 14), fid);
    LMK.put(matThamBlueG, ext([scaleR(ring, 0.985)], 14, H - 5), fid);
    for (let y = 16; y < H - 5; y += 3.8) LMK.put(matMarvesAlu, ext([scaleR(ring, 1.002)], y, y + 0.55), fid);
    LMK.put(matSariChamp, ext([scaleR(ring, 0.94)], H - 5, H - 1.2), fid);
    /* VERIFIED 2026 z20 Satellite (step_18_shot_2): recessed slate roof deck + iconic circular rooftop disc + perimeter MEP & parapet */
    LMK.put(matDarkRib,   ext([scaleR(ring, 0.91)], H - 1.25, H - 0.85), fid);
    putHollowParapet(matSariChamp, scaleR(ring, 0.94), H - 1.2, H + 0.65, fid, 0.72);
    const fPP = frame(cx, cz, 0);
    // Circular rooftop architectural disc centered at the roof polygon's true pole of inaccessibility (r = 7.8 m, >= 4.6 m inside parapet!)
    LMK.put(matAndesite,  cyl(cx + 0.5, cz - 5.0, H - 0.85, 1.15, 7.6, 7.8, 24), fid);
    LMK.put(matMarvesAlu, cyl(cx + 0.5, cz - 5.0, H + 0.25, 0.22, 7.8, 7.8, 24), fid);
    LMK.put(matDarkRib,   cyl(cx + 0.5, cz - 5.0, H + 0.44, 0.14, 7.0, 7.0, 24), fid);
    // Axis-aligned MEP housings seated strictly inside the full NW & SE roof wings (>= 2.0 m inside parapet, >= 3.0 m clear of circular disc!)
    for (const [mu, mv, mw, md] of [[-11.5, -12.5, 4.8, 4.2], [15.5, 11.5, 6.0, 4.6]]) {
      LMK.put(matMarvesAlu, box(fPP, mu, mv, H - 0.85, mw, 2.2, md), fid);
      LMK.put(matDarkRib,   box(fPP, mu, mv, H + 1.35, mw - 0.6, 0.18, md - 0.6), fid);
    }
    addRimLed(matGoldLed, scaleR(ring, 0.945), H + 0.58, 0.30, fid);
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
    LMK.put(matMarvesAlu, ext([scaleR(ring, 1.012)], H - 2.2, H), fid);
    putHollowParapet(matMarvesAlu, scaleR(ring, 1.012), H, H + 1.25, fid, 0.55);
    addTowerRooftopMEP(ring, cx, cz, H, fid, { archetype: 'modernist_mep', pentH: 3.6, pentMat: matDarkRib, antenna: true });
    addRimLed(matCyanLed, scaleR(ring, 1.014), H + 1.15, 0.34, fid);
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
    LMK.put(matBawasluRed,ext([scaleR(ring, 1.014)], H - 2.2, H), fid);
    LMK.put(goldM,        ext([scaleR(ring, 1.018)], H - 2.6, H - 2.2), fid);
    putHollowParapet(matBawasluRed, scaleR(ring, 1.014), H, H + 1.15, fid, 0.55);
    addTowerRooftopMEP(ring, cx, cz, H, fid, { archetype: 'solar_gov', pentH: 3.0, pentMat: matSarPureW, antenna: true });
    const sBaw = mkOfficialLogoMat(ctx, 'bawaslu', {
      mode: 'badge-text', title: 'BAWASLU RI', sub: 'BADAN PENGAWAS PEMILIHAN UMUM',
      bg: '#f7f6f2', fg: '#1c2026', accent: '#b01e24', badgeFrac: 0.22, wPx: 1024, hPx: 256,
    });
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.002), cx, cz, 1, 0, H - 4.8, 19, 3.8, sBaw, {
      minL: 12, backing: { mat: matBawasluRed, fid }, label: 'Bawaslu_RI',
    });
  });

  /* ============================================================================
     7) MISSING THAMRIN PROTOCOL LANDMARKS (Holiday Inn Express, French Embassy/IFI,
        Japanese Embassy, Plaza Bank Index, Wisma Geha, Polsubsektor Sarinah)
        (Halte M.H. Thamrin w1226072558 dibangun 100% di transjakarta-haltes.js -> nol duplikasi!)
     ============================================================================ */

  /* 7B) Holiday Inn Express Jakarta Wahid Hasyim (w380531360, 28m — visible straight across McD Thamrin Jaya outdoor patio!) */
  addDet('w380531360', ({ r, fid, ring, cx, cz, scaleR }) => {
    const H = 28.0;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.005)], 0, 1.6), fid);
    LMK.put(matHotelWarmG, ext([scaleR(ring, 0.978)], 1.6, H - 1.6), fid);
    for (let y = 1.6; y < H - 1.6; y += 3.1) {
      LMK.put(matSarPureW, ext([scaleR(ring, 1.002)], y, y + 1.05), fid);
    }
    for (const e of edges(ring, 10)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      for (let s = 2.8; s < e.l - 2.0; s += 4.2) {
        LMK.put(matSarPureW, box(e.fr, s, -0.26 * outS, 1.6, 0.52, H - 3.0, 0.54), fid);
      }
    }
    putHollowParapet(matTjBlue, scaleR(ring, 1.010), H - 1.5, H + 1.05, fid, 0.62);
    /* Holiday Inn Express Context-Aware Hotel Roofscape: dark slate deck + timber lounge pergola + screened chiller core! */
    addTowerRooftopMEP(ring, cx, cz, H, fid, { archetype: 'sky_terrace', pentH: 2.8, pentMat: matDarkRib, pu: -5.5, cu: -5.5, cv: 6.0, tu: 6.5, antenna: false });
    addRimLed(matCyanLed, scaleR(ring, 1.012), H + 0.92, 0.26, fid, 0.26);
    const sHie = mkOfficialLogoMat(ctx, 'holiday-inn-express', {
      mode: 'fascia', bg: '#0c4da2', accent: '#38bdf8', wPx: 1024, hPx: 320,
      glowCol: 'vec3(0.45, 0.85, 1.45)', nightGain: 2.20,
    });
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.010), cx, cz, 1, -1, H - 2.2, 13.5, 4.2, sHie, {
      minL: 10, off: 0.34, backing: { mat: matTjBlue, fid }, label: 'Holiday_Inn_Express_WH',
    });
  });

  /* 7C) Kedutaan Besar Perancis (w122140863, 18m) & Institut Français d'Indonésie / IFI (w481722154, 12m) */
  for (const [id, H] of [['w122140863', 18.0], ['w481722154', 12.0]]) {
    addDet(id, ({ r, fid, ring, cx, cz, scaleR }) => {
      LMK.put(matAndesite,  ext([scaleR(ring, 1.005)], 0, 1.4), fid);
      LMK.put(matThamDarkG, ext([scaleR(ring, 0.976)], 1.4, H - 1.2), fid);
      for (let y = 1.4; y < H - 1.2; y += 3.6) LMK.put(matSarCream, ext([scaleR(ring, 1.002)], y, y + 1.05), fid);
      for (const e of edges(ring, 8)) {
        const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
        const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
        for (let s = 1.6; s < e.l - 1.2; s += 2.2) {
          LMK.put(matMarvesAlu, box(e.fr, s, -0.34 * outS, 1.4, 0.22, H - 2.6, 0.62), fid);
        }
      }
      putHollowParapet(matSarCream, scaleR(ring, 1.008), H - 1.2, H + 0.55, fid, 0.52);
      if (id === 'w122140863') {
        // Subtle French Tricolor diplomatic fascia emblem facing Jl. M.H. Thamrin (-X)
        const eW = pickEdgeFacing(edges, ring, cx, cz, -1, 0, 10);
        if (eW) {
          const fF = frame(eW.mx + eW.ox * 0.55, eW.mz + eW.oz * 0.55, Math.atan2(-eW.ox, eW.oz));
          LMK.put(matTjBlue,     box(fF, -1.6, 0, H - 3.0, 1.5, 2.2, 0.16), fid);
          LMK.put(matSarPureW,   box(fF,  0.0, 0, H - 3.0, 1.5, 2.2, 0.16), fid);
          LMK.put(matBawasluRed, box(fF,  1.6, 0, H - 3.0, 1.5, 2.2, 0.16), fid);
        }
      }
    });
  }

  /* 7D) Kedutaan Besar Jepang (w120691326 — VERIFIED May 2025 Street View 55 Jl. M.H. Thamrin + z20 satellite:
         monumental stepped warm-taupe ashlar granite monolith, deep recessed horizontal loggias, recessed penthouse
         crown with slate roof/skylights, dark-granite Thamrin security gatehouse & manicured boxy hedges!) */
  addDet('w120691326', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = 26.5, HTOP = 31.0;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.008)], -0.15, 2.6), fid);
    LMK.put(matThamDarkG, ext([scaleR(ring, 0.955)], 2.6, H - 1.6), fid);
    // Warm-taupe granite ashlar floor bands + deep recessed central loggia galleries (floors 3-5)
    for (let y = 2.6; y < H - 1.4; y += 3.85) {
      LMK.put(matMandBrut, ext([scaleR(ring, 1.002)], y, y + 1.55), fid);
    }
    for (const e of edges(ring, 10)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      // Monumental solid corner stone pylons framing central horizontal loggia strip
      LMK.put(matMandBrut, box(e.fr, 3.2, -0.32 * outS, 2.6, 6.2, H - 3.6, 0.95), fid);
      LMK.put(matMandBrut, box(e.fr, e.l - 3.2, -0.32 * outS, 2.6, 6.2, H - 3.6, 0.95), fid);
      // Lower security horizontal aluminum louver bands
      for (const ly of [7.2, 10.6]) {
        LMK.put(matMarvesAlu, box(e.fr, e.l * 0.5, -0.28 * outS, ly, Math.max(4, e.l - 13.0), 1.35, 0.36), fid);
      }
      // Deep stone piers dividing upper recessed loggia
      for (let s = 8.5; s < e.l - 8.0; s += 5.2) {
        LMK.put(matMandBrut, box(e.fr, s, -0.45 * outS, 12.2, 0.72, H - 13.8, 1.05), fid);
      }
    }
    // Recessed dark slate roof deck + stepped upper penthouse + screened MEP + twin glass skylight bays (ZERO bare white roof!)
    LMK.put(matDarkRib,  ext([scaleR(ring, 0.96)], H - 1.65, H - 1.25), fid);
    putHollowParapet(matMandBrut, scaleR(ring, 1.008), H - 1.6, H + 0.55, fid, 0.68);
    LMK.put(matMandBrut, ext([scaleR(ring, 0.68)], H - 1.2, HTOP - 0.8), fid);
    LMK.put(matDarkRib,  ext([scaleR(ring, 0.64)], HTOP - 0.85, HTOP - 0.50), fid);
    putHollowParapet(matMandBrut, scaleR(ring, 0.68), HTOP - 0.8, HTOP + 0.45, fid, 0.52);
    const fJpR = frame(cx, cz, o ? o.a : 0);
    for (const du of [-7.5, 7.5]) {
      LMK.put(matMarvesAlu, box(fJpR, du, 0, HTOP - 0.50, 5.8, 1.65, 8.2), fid);
      LMK.put(matThamBlueG, box(fJpR, du, 0, HTOP + 1.15, 5.2, 0.16, 7.4), fid);
    }
    // Dark-granite diplomatic perimeter guardhouse + curved bronze gate canopy + manicured boxy hedges facing Jl. M.H. Thamrin (+X)
    const eE = pickEdgeFacing(edges, ring, cx, cz, 1, 0, 10);
    if (eE) {
      const fGate = frame(eE.mx + eE.ox * 5.8, eE.mz + eE.oz * 5.8, Math.atan2(-eE.ox, eE.oz));
      LMK.put(matAndesite,  box(fGate, -3.6, 0, -0.15, 11.5, 3.6, 3.2), fid);
      LMK.put(matDarkRib,   box(fGate, -3.6, 1.55, 0.4, 5.8, 2.2, 0.25), fid);
      LMK.put(matAndesite,  box(fGate,  7.2, 0, -0.15, 7.8, 3.6, 3.2), fid);
      LMK.put(matJayaBronze,box(fGate,  7.2, 0.2, 3.55, 9.2, 0.55, 4.4), fid);
      LMK.put(matMarvesAlu, box(fGate,  1.8, 0.4, 3.72, 20.5, 0.28, 3.8), fid);
      // Iconic crimson solar diplomatic crest plaque
      LMK.put(matSarPureW,   box(fGate, -3.6, 1.72, 2.2, 2.2, 1.1, 0.14), fid);
      LMK.put(matBawasluRed, cyl(...fGate.P(-3.6, 1.82), 2.55, 0.14, 0.34, 0.34, 12), fid);
    }
  });

  /* 7E) Plaza Bank Index (w120691348, 49m — VERIFIED 2026 z20 satellite: recessed slate roof, twin skylight/MEP strips & parapet),
         Wisma Geha (w120691346, 20m), & Polsubsektor Sarinah (w1514023981, 7.5m) */
  addDet('w120691348', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = 49.0;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.005)], 0, 2.0), fid);
    LMK.put(matLippoSkyG, ext([scaleR(ring, 0.986)], 2.0, H - 2.6), fid);
    for (let y = 5.5; y < H - 2.6; y += 3.6) LMK.put(matMarvesAlu, ext([scaleR(ring, 1.004)], y, y + 0.72), fid);
    LMK.put(matDarkRib,   ext([scaleR(ring, 0.97)], H - 2.6, H - 1.95), fid);
    const fBi = frame(cx, cz, o ? o.a : 0);
    LMK.put(matMarvesAlu, box(fBi, 0, -5.5, H - 1.95, 24.0, 2.8, 8.2), fid);
    LMK.put(matDarkRib,   box(fBi, 0, -5.5, H + 0.85, 22.8, 0.22, 7.2), fid);
    for (const su of [-7.5, 7.5]) {
      LMK.put(matAndesite,  box(fBi, su, 6.2, H - 1.95, 9.5, 1.8, 6.4), fid);
      LMK.put(matMarvesAlu, cyl(...fBi.P(su, 6.2), H - 0.15, 0.75, 1.6, 1.5, 12), fid);
    }
    putHollowParapet(matMarvesAlu, scaleR(ring, 1.010), H - 2.6, H + 0.6, fid, 0.56);
    addRimLed(matCyanLed, scaleR(ring, 1.012), H + 0.45, 0.30, fid, 0.28);
  });
  addDet('w120691346', ({ r, fid, ring, cx, cz, scaleR }) => {
    const H = 20.0;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.005)], 0, 1.2), fid);
    LMK.put(matThamDarkG, ext([scaleR(ring, 0.976)], 1.2, H - 1.2), fid);
    for (let y = 1.2; y < H - 1.0; y += 3.4) LMK.put(matSarPureW, ext([scaleR(ring, 1.012)], y, y + 0.92), fid);
    putHollowParapet(matSarPureW, scaleR(ring, 1.010), H - 1.2, H + 0.5, fid, 0.48);
  });
  addDet('w1514023981', ({ r, fid, ring, cx, cz, scaleR }) => {
    const H = 7.5;
    LMK.put(matSarPureW, ext([scaleR(ring, 0.996)], 0, H - 1.2), fid);
    LMK.put(matTjBlue,   ext([scaleR(ring, 1.012)], H - 1.3, H - 0.5), fid);
    putHollowParapet(matSarPureW, scaleR(ring, 1.018), H - 0.5, H + 0.35, fid, 0.42);
  });

  /* ============================================================================
     8) JL. M.H. THAMRIN BOULEVARD, SARINAH AMPHITHEATER PLAZA & PUBLIC REALM
        Curb-accurate revitalized Jakarta pedestrian promenades along BOTH flanks
        (z = 210..1030: Skyline, Gedung Jaya, Bawaslu, Sarinah, Menara Topas, Jl. Sunda,
        Lippo Thamrin, Sinarmas Plaza BII, Pertamina, Plaza Bank Index, Plaza Indonesia N):
        - Strictly verified clear of ALL Thamrin curbs, service driveways, buildings,
          Halte M.H. Thamrin, JPO Sarinah stairs, & relocated MRT Thamrin canopies!
        - Complimentary detailing: two-tone granite + yellow tactile guiding strips,
          angled Thamrin concrete planters + real wind-swaying shrubs (__EXTRA_SHRUBS),
          teak/steel benches (WORLD_ANCHORS.seats), dual organic/inorganic bins,
          stainless curb bollards, warm glowing pedestrian bollard globes, DKI wayfinding
          totems, bike-share racks, Sarinah amphitheater cafe terrace, & ~100 curated
          diurnal-wind Thamrin boulevard trees (ctx.state.EXTRA_TREES)!
     ============================================================================ */
  {
    /* Fast Thamrin-corridor spatial guards (ground roads/driveways + building footprints) */
    const _tRoadSegs = [];
    for (let i = 0; i < (ROADS?.length || 0); i++) {
      const rd = ROADS[i], r = rd.r;
      if (r.y || r.underpass || (ROADCLS?.[r.c]?.[1] || 0) < 1) continue;
      const p = rd.pl.p, hw = (r.w || 6) * 0.5;
      for (let k = 0; k < p.length - 1; k++) {
        const a = p[k], b = p[k + 1];
        if (Math.max(a[0], b[0]) < -585 || Math.min(a[0], b[0]) > -405 || Math.max(a[1], b[1]) < 150 || Math.min(a[1], b[1]) > 1130) continue;
        _tRoadSegs.push([a[0], a[1], b[0], b[1], hw]);
      }
    }
    const _tBldgs = [];
    for (let i = 0; i < (REC?.b?.length || 0); i++) {
      const b = REC.b[i];
      if (!b.r || !b.r[0]) continue;
      const ring = orient([pts2(b.r[0])])[0];
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (let k = 0; k < ring.length; k++) {
        const x = ring[k][0], z = ring[k][1];
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z;
      }
      if (x1 < -585 || x0 > -405 || z1 < 150 || z0 > 1130) continue;
      _tBldgs.push([x0, z0, x1, z1, ring]);
    }
    const thamHitRoad = (x, z, pad = 1.0) => {
      for (let i = 0; i < _tRoadSegs.length; i++) {
        const s = _tRoadSegs[i];
        const lim = s[4] + pad;
        if (x < Math.min(s[0], s[2]) - lim || x > Math.max(s[0], s[2]) + lim || z < Math.min(s[1], s[3]) - lim || z > Math.max(s[1], s[3]) + lim) continue;
        const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz || 1;
        const u = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / l2));
        if (Math.hypot(s[0] + dx * u - x, s[1] + dz * u - z) < lim) return true;
      }
      return false;
    };
    const thamHitBldg = (x, z, pad = 1.0) => {
      for (let i = 0; i < _tBldgs.length; i++) {
        const b = _tBldgs[i];
        if (x < b[0] - pad || x > b[2] + pad || z < b[1] - pad || z > b[3] + pad) continue;
        if (inRing(x, z, b[4])) return true;
        if (pad > 0.1 && (inRing(x + pad, z, b[4]) || inRing(x - pad, z, b[4]) || inRing(x, z + pad, b[4]) || inRing(x, z - pad, b[4]))) return true;
      }
      return false;
    };
    /* Piecewise-linear true Jl. M.H. Thamrin curb equations (verified against OSM road widths!) */
    const interpTbl = (z, tbl) => {
      if (z <= tbl[0][0]) return tbl[0][1];
      for (let i = 0; i < tbl.length - 1; i++) {
        if (z <= tbl[i + 1][0]) {
          const t = (z - tbl[i][0]) / (tbl[i + 1][0] - tbl[i][0]);
          return tbl[i][1] + (tbl[i + 1][1] - tbl[i][1]) * t;
        }
      }
      return tbl[tbl.length - 1][1];
    };
    const westCurbX = z => interpTbl(z, [[200, -507.7], [300, -509.7], [400, -516.2], [450, -518.3], [500, -520.3], [550, -522.4], [650, -520.9], [750, -518.9], [850, -516.2], [950, -514.2], [1050, -512.9]]);
    const eastCurbX = z => interpTbl(z, [[200, -461.1], [300, -466.5], [400, -469.6], [450, -473.1], [500, -476.9], [550, -479.1], [650, -483.7], [750, -487.1], [850, -485.9], [950, -483.5], [1050, -479.9]]);

    /* MRT Jakarta Subway Entrance Canopies — MRT_Thamrin_Sarinah_E cleanly relocated south to [-462.5, 507.5] (37 m clear of JPO Sarinah stairs!) */
    const mrtPortals = [
      [-462.5, 507.5, 0, 'MRT_Thamrin_Sarinah_E'],
      [-517.8, 255.0, Math.PI, 'MRT_Thamrin_West'],
    ];
    ctx.CUSTOM_NO_STAIR_BOXES ||= [];
    ctx.CUSTOM_NO_TREE_RECTS ||= [];
    const mrtExclBoxes = [];
    const sMrt = mkOfficialLogoMat(ctx, 'mrt-jakarta', {
      mode: 'badge-text', title: 'STASIUN MRT THAMRIN', sub: 'JALUR UTARA – SELATAN',
      bg: '#0b2b59', fg: '#ffffff', accent: '#12a36f', badgeFrac: 0.24, wPx: 1024, hPx: 256,
      glowCol: 'vec3(0.45, 0.88, 1.35)', nightGain: 2.10,
    });
    for (const [mx, mz, yaw, lbl] of mrtPortals) {
      const fM = frame(mx, mz, yaw);
      LMK.put(matAndesite,  box(fM, 0, 0, 0.14, 4.4, 0.32, 11.2), -1);
      LMK.put(matDarkRib,   box(fM, 0, -0.4, 0.18, 3.4, 0.24, 9.6), -1);
      LMK.put(matThamBlueG, box(fM, -2.05, 0, 0.46, 0.14, 1.35, 10.6), -1);
      LMK.put(matThamBlueG, box(fM,  2.05, 0, 0.46, 0.14, 1.35, 10.6), -1);
      for (const sz of [-4.6, 0.0, 4.6]) {
        LMK.put(matMcdAlu, box(fM, -2.0, sz, 0.46, 0.22, 3.35, 0.24), -1);
        LMK.put(matMcdAlu, box(fM,  2.0, sz, 0.46, 0.22, 3.35, 0.24), -1);
      }
      LMK.put(matMcdAlu,    box(fM, 0, 0, 3.82, 4.8, 0.24, 11.6), -1);
      LMK.put(matThamBlueG, box(fM, 0, 0, 4.02, 4.3, 0.12, 10.8), -1);
      LMK.put(matGoldLed,   box(fM, 0, 0, 3.74, 3.8, 0.08, 10.2), -1);
      mountLogoOnFrame(ctx, fM, 0, 5.88, 3.92, 4.6, 1.08, 0, sMrt, { mat: matTjBlue, depth: 0.22, label: lbl });
      const bMrt = [mx - 3.6, mx + 3.6, mz - 7.4, mz + 7.4];
      mrtExclBoxes.push(bMrt);
      ctx.CUSTOM_NO_STAIR_BOXES.push(bMrt);
      ctx.CUSTOM_NO_TREE_RECTS.push([mx - 4.2, mx + 4.2, mz - 8.0, mz + 8.0]);
    }
    const inMrtOrJpoZone = (x, z, pad = 0) => {
      if (z > 456.5 - pad && z < 481.5 + pad && x > -526.5 - pad && x < -463.5 + pad) return true; // JPO Sarinah span + landings
      for (let i = 0; i < mrtExclBoxes.length; i++) {
        const b = mrtExclBoxes[i];
        if (x >= b[0] - pad && x <= b[1] + pad && z >= b[2] - pad && z <= b[3] + pad) return true;
      }
      return false;
    };

    /* Reusable Thamrin Complimentary Streetscape Prop Builders (merged into LMK -> 0 extra draw calls!) */
    window.__EXTRA_SHRUBS ||= [];
    ctx.state.EXTRA_TREES ||= [];
    const addShrubAt = (x, y, z, yaw, sx, sy, sz, col) => window.__EXTRA_SHRUBS.push([x, y, z, yaw, sx, sy, sz, col[0], col[1], col[2]]);
    const addThamPlanter = (x, z, lenZ = 4.6, widX = 1.45, withFlowers = false) => {
      if (thamHitRoad(x, z, 0.75) || thamHitBldg(x, z, 0.65) || inMrtOrJpoZone(x, z, 0.8)) return false;
      const f = frame(x, z, 0);
      /* Angled white/cream Thamrin concrete planter trough + dark andesite base plinth + soil/leaf cushion */
      LMK.put(matAndesite, box(f, 0, 0, 0.16, widX + 0.14, 0.14, lenZ + 0.14), -1);
      LMK.put(matSarCream, box(f, 0, 0, 0.28, widX, 0.44, lenZ), -1);
      LMK.put(matSarPureW, box(f, 0, 0, 0.70, widX + 0.10, 0.08, lenZ + 0.10), -1);
      LMK.put(matLeafL,    box(f, 0, 0, 0.72, widX - 0.26, 0.34, lenZ - 0.26), -1);
      /* Real alpha-tested wind-swaying tropical foliage clumps nested cleanly inside concrete planter! */
      const nClump = Math.max(2, Math.round(lenZ / 1.55));
      for (let k = 0; k < nClump; k++) {
        const dz = -lenZ * 0.34 + (lenZ * 0.68) * (k / Math.max(1, nClump - 1));
        const greenCol = (k & 1) ? [0.22, 0.46, 0.18] : [0.30, 0.54, 0.20];
        addShrubAt(x, 0.82, z + dz, (x * 0.3 + z * 0.7 + k) % 6.28, widX * 0.78, 0.78 + (k % 2) * 0.16, 1.15, greenCol);
      }
      if (withFlowers) {
        LMK.put(matBawasluRed, box(f, 0, -lenZ * 0.22, 1.06, 0.42, 0.24, 0.56), -1);
        LMK.put(matMcdGold,    box(f, 0,  lenZ * 0.22, 1.04, 0.38, 0.22, 0.52), -1);
      }
      return true;
    };
    const addThamBench = (x, z, faceRoadSign) => {
      if (thamHitRoad(x, z, 0.85) || thamHitBldg(x, z, 0.70) || inMrtOrJpoZone(x, z, 0.9)) return;
      const f = frame(x, z, 0);
      LMK.put(matDarkRib, box(f, 0, -0.88, 0.18, 0.58, 0.40, 0.10), -1);
      LMK.put(matDarkRib, box(f, 0,  0.88, 0.18, 0.58, 0.40, 0.10), -1);
      LMK.put(matMcdWood, box(f, 0,  0.00, 0.54, 0.64, 0.08, 2.24), -1);
      LMK.put(matMcdWood, box(f, -faceRoadSign * 0.26, 0.00, 0.84, 0.09, 0.36, 2.20), -1);
      if (ctx.WORLD_ANCHORS?.seats) {
        const sYaw = faceRoadSign > 0 ? 0 : Math.PI;
        for (const dz of [-0.65, 0.65]) ctx.WORLD_ANCHORS.seats.push({ x, y: 0.20, z: z + dz, yaw: sYaw, kind: 'thamrin', occ: -1 });
      }
    };
    const addThamBinPair = (x, z) => {
      if (thamHitRoad(x, z, 0.75) || thamHitBldg(x, z, 0.65) || inMrtOrJpoZone(x, z, 0.8)) return;
      const f = frame(x, z, 0);
      LMK.put(matSbxGreen, box(f, 0, -0.26, 0.18, 0.42, 0.82, 0.42), -1); // Organik
      LMK.put(matMcdGold,  box(f, 0,  0.26, 0.18, 0.42, 0.82, 0.42), -1); // Anorganik
      LMK.put(matDarkRib,  box(f, 0,  0.00, 0.98, 0.46, 0.08, 0.98), -1);
    };
    const addThamPedLamp = (x, z) => {
      if (thamHitRoad(x, z, 0.65) || thamHitBldg(x, z, 0.60) || inMrtOrJpoZone(x, z, 0.7)) return;
      LMK.put(matDarkRib, cyl(x, z, 0.18, 3.15, 0.07, 0.09, 8), -1);
      LMK.put(matGoldLed, cyl(x, z, 3.18, 3.55, 0.16, 0.16, 8), -1);
      LMK.put(matDarkRib, cyl(x, z, 3.55, 3.68, 0.20, 0.12, 8), -1);
    };
    const addThamWayfinder = (x, z) => {
      if (thamHitRoad(x, z, 0.85) || thamHitBldg(x, z, 0.80) || inMrtOrJpoZone(x, z, 1.0)) return;
      const f = frame(x, z, 0);
      LMK.put(matAndesite, box(f, 0, 0, 0.18, 0.48, 0.24, 1.15), -1);
      LMK.put(matDarkRib,  box(f, 0, 0, 0.42, 0.26, 2.48, 0.96), -1);
      LMK.put(matTjBlue,   box(f, 0, 0, 2.38, 0.30, 0.46, 0.98), -1);
      LMK.put(matGoldLed,  box(f, 0, 0, 1.08, 0.30, 1.18, 0.78), -1);
    };
    const addThamBikeRack = (x, z) => {
      if (thamHitRoad(x, z, 0.90) || thamHitBldg(x, z, 0.80) || inMrtOrJpoZone(x, z, 1.0)) return;
      const f = frame(x, z, 0);
      LMK.put(matAndesite, box(f, 0, 0, 0.18, 1.8, 0.08, 4.4), -1);
      const bikeCols = [matTjBlue, matSbxGreen, matConeOrg, matMcdGold];
      for (let i = 0; i < 4; i++) {
        const dz = -1.5 + i * 1.0;
        LMK.put(matMcdAlu, box(f, 0, dz, 0.24, 0.95, 0.68, 0.06), -1);
        /* Compact parked bicycle silhouette */
        LMK.put(matDarkRib, box(f, -0.42, dz + 0.18, 0.26, 0.42, 0.42, 0.08), -1);
        LMK.put(matDarkRib, box(f,  0.42, dz + 0.18, 0.26, 0.42, 0.42, 0.08), -1);
        LMK.put(bikeCols[i], box(f, 0.0,  dz + 0.18, 0.56, 0.78, 0.22, 0.09), -1);
      }
    };
    const addCafeTableParasol = (x, z, colMat) => {
      if (thamHitRoad(x, z, 1.2) || thamHitBldg(x, z, 1.0) || inMrtOrJpoZone(x, z, 1.0)) return;
      LMK.put(matDarkRib,  cyl(x, z, 0.18, 0.92, 0.05, 0.08, 6), -1);
      LMK.put(matMcdWood,  cyl(x, z, 0.90, 0.98, 0.62, 0.62, 10), -1);
      LMK.put(matMcdAlu,   cyl(x, z, 0.96, 2.65, 0.035, 0.035, 6), -1);
      LMK.put(colMat,      cyl(x, z, 2.48, 2.86, 1.55, 0.14, 8), -1);
      for (const [dx, dz] of [[-0.82, 0], [0.82, 0], [0, -0.82], [0, 0.82]]) {
        LMK.put(matDarkRib, cyl(x + dx, z + dz, 0.18, 0.62, 0.22, 0.22, 6), -1);
      }
    };

    /* Continuous Curb-Following Revitalized Promenade & Boulevard Forestry Engine (z = 215..1025) */
    const dressThamrinSide = (side, zStart, zEnd, depth, opts = {}) => {
      const isEast = side === 'east';
      const curbFn = isEast ? eastCurbX : westCurbX;
      const inSign = isEast ? 1 : -1; // +1 moves away from road into east sidewalk; -1 into west sidewalk
      const roadSign = -inSign;       // direction facing Jl. M.H. Thamrin roadway
      const segStep = 8.0;
      for (let z = zStart + segStep * 0.5; z <= zEnd - segStep * 0.4; z += segStep) {
        const cxCurb = curbFn(z);
        const midX = cxCurb + inSign * (depth * 0.5 + 0.35);
        if (thamHitRoad(cxCurb + inSign * 1.4, z, 0.35)) continue;
        /* Granite sidewalk slab + dark andesite curb border + yellow disabled tactile guiding strip! */
        const slabW = Math.min(depth, 7.6);
        const slabX = cxCurb + inSign * (slabW * 0.5 + 0.30);
        if (!thamHitRoad(slabX, z, 0.20) && !thamHitBldg(slabX, z, 0.10)) {
          const fS = frame(slabX, z, 0);
          LMK.put(matPromGran, box(fS, 0, 0, 0.02, slabW, 0.17, segStep + 0.12), -1);
          LMK.put(matAndesite, box(fS, roadSign * (slabW * 0.5 - 0.20), 0, 0.04, 0.42, 0.18, segStep + 0.12), -1);
          LMK.put(matMcdGold,  box(fS, roadSign * (slabW * 0.5 - 1.35), 0, 0.195, 0.34, 0.02, segStep + 0.04), -1); // Ubin pemandu kuning!
        }
        /* Stainless protective curb bollards every 4 m along curb */
        for (const dzB of [-2.0, 2.0]) {
          const bx = cxCurb + inSign * 0.62, bz = z + dzB;
          if (!thamHitRoad(bx, bz, 0.45) && !thamHitBldg(bx, bz, 0.45) && !inMrtOrJpoZone(bx, bz, 0.4)) {
            LMK.put(matMcdAlu,  cyl(bx, bz, 0.18, 0.88, 0.075, 0.08, 6), -1);
            LMK.put(matMcdGold, cyl(bx, bz, 0.72, 0.80, 0.082, 0.082, 6), -1);
          }
        }
      }
      /* Rhythmic Planter Beds, Benches, Trash Bins, Pedestrian Globes, Wayfinding & Curated Wind-Physical Boulevard Trees! */
      const bayStep = opts.bayStep || 15.0;
      let bayIdx = 0;
      for (let z = zStart + 4.5; z <= zEnd - 4.5; z += bayStep, bayIdx++) {
        const cxCurb = curbFn(z);
        const pX = cxCurb + inSign * 1.95;
        const tX = cxCurb + inSign * Math.min(depth - 1.6, opts.treeOff || 2.85);
        addThamPlanter(pX, z, 4.4, 1.38, (bayIdx % 2) === 0);
        if (bayIdx % 2 === 0) addThamBench(cxCurb + inSign * Math.min(depth - 1.4, 3.65), z + 4.6, roadSign);
        else addThamBinPair(cxCurb + inSign * 2.15, z + 4.4);
        if (bayIdx % 2 === 0) addThamPedLamp(cxCurb + inSign * 1.15, z - 3.6);
        if (bayIdx % 4 === 1) addThamWayfinder(cxCurb + inSign * 2.35, z + 5.8);
        if (opts.bikeRack && bayIdx === 1) addThamBikeRack(cxCurb + inSign * Math.min(depth - 1.8, 4.6), z + 2.5);
        /* Curated Diurnal-Wind Boulevard Trees (Ketapang Kencana sp=11, Mahoni sp=7, Royal Palm sp=3, Ketapang sp=8 — 100% lush tropical emerald!) */
        const tz = z + 7.2;
        if (tz <= zEnd - 3.0) {
          const tx = curbFn(tz) + inSign * Math.min(depth - 1.5, opts.treeOff || 2.85);
          const rPadT = opts.narrow ? 0.90 : 1.45;
          const bPadT = opts.narrow ? 1.15 : 1.85;
          if (!thamHitRoad(tx, tz, rPadT) && !thamHitBldg(tx, tz, bPadT) && !inMrtOrJpoZone(tx, tz, 2.4)) {
            const spList = opts.narrow ? [3, 2, 3, 11] : (opts.palms ? [3, 11, 3, 7] : [11, 7, 3, 8]);
            const sp = spList[bayIdx % spList.length];
            const sc = sp === 3 ? 0.90 : sp === 2 ? 0.88 : 0.76 + (bayIdx % 3) * 0.06;
            ctx.state.EXTRA_TREES.push([tx, tz, sp, sc, rPadT, 2]);
          }
        }
      }
    };

    /* === EAST THAMRIN PROMENADES (z = 215..1005) === */
    dressThamrinSide('east', 215, 272, 7.2, { bayStep: 15.0, treeOff: 3.1, palms: true });    // Hotel Sari Pacific front
    dressThamrinSide('east', 294, 358, 7.2, { bayStep: 15.0, treeOff: 3.0 });                  // Menara Cakrawala / Skyline
    dressThamrinSide('east', 400, 456, 7.6, { bayStep: 14.0, treeOff: 2.8, palms: true });     // Sarinah North Front Plaza
    dressThamrinSide('east', 482, 531, 7.6, { bayStep: 14.0, treeOff: 2.9, bikeRack: true });  // Sarinah South & MRT Plaza
    dressThamrinSide('east', 554, 616, 7.6, { bayStep: 15.5, treeOff: 3.2 });                  // French Embassy / IFI
    dressThamrinSide('east', 626, 680, 7.6, { bayStep: 15.0, treeOff: 3.2, palms: true });     // Sinarmas Land / Plaza BII 3
    dressThamrinSide('east', 694, 742, 7.4, { bayStep: 15.0, treeOff: 3.1 });                  // Plaza BII 2
    dressThamrinSide('east', 754, 830, 7.6, { bayStep: 15.5, treeOff: 3.2, palms: true });     // Bank Sinarmas / Wisma Kosgoro
    dressThamrinSide('east', 844, 922, 7.6, { bayStep: 15.5, treeOff: 3.2, bikeRack: true });  // Pertamina Training
    dressThamrinSide('east', 934, 976, 7.4, { bayStep: 15.0, treeOff: 3.1 });                  // Plaza Bank Index

    /* === WEST THAMRIN PROMENADES (z = 200..982) === */
    dressThamrinSide('west', 198, 248, 6.2, { bayStep: 15.0, treeOff: 2.8 });                  // North of Gedung Jaya
    dressThamrinSide('west', 288, 344, 4.4, { bayStep: 14.5, treeOff: 2.2 });                  // Gedung Jaya / McD Thamrin
    dressThamrinSide('west', 398, 456, 4.6, { bayStep: 14.0, treeOff: 2.0, narrow: true });      // Bawaslu RI Front
    dressThamrinSide('west', 480, 560, 4.8, { bayStep: 13.5, treeOff: 1.9, narrow: true });      // Menara Topas Front (slender palms & Glodokan clear of facade!)
    dressThamrinSide('west', 596, 670, 7.6, { bayStep: 15.0, treeOff: 3.2, bikeRack: true });  // Lippo Thamrin Forecourt
    dressThamrinSide('west', 682, 748, 7.6, { bayStep: 15.5, treeOff: 3.2, palms: true });     // Thamrin West Central
    dressThamrinSide('west', 762, 868, 7.6, { bayStep: 15.5, treeOff: 3.2 });                  // Mid-West Setback
    dressThamrinSide('west', 878, 954, 7.6, { bayStep: 15.0, treeOff: 3.2, palms: true });     // Japanese Embassy / Plaza Indonesia N

    /* === SARINAH 2022 FRONT AMPHITHEATER PLAZA & OUTDOOR CAFE TERRACE (x = -466..-453, z = 408..493) === */
    {
      /* Expansive light-granite open plaza deck bridging Sarinah main facade (x=-451.5) to outer curb promenade! */
      for (const [px, pz, wx, lz] of [
        [-459.5, 426.0, 14.5, 40.0], // Sarinah North Amphitheater Lawn/Plaza (z=406..446)
        [-458.5, 480.0, 13.5, 28.0], // Sarinah South Forecourt (z=466..494, cleanly clear of JPO stairs!)
        [-464.5, 512.0, 15.0, 36.0], // Sarinah-Sunda Corner Transit Plaza surrounding MRT_Thamrin_Sarinah_E!
      ]) {
        const fPlz = frame(px, pz, 0);
        LMK.put(matPromGran, box(fPlz, 0, 0, 0.02, wx, 0.16, lz), -1);
      }
      /* Stepped travertine/cream Sarinah Amphitheater seating steps facing Jl. Thamrin (z = 412..442) */
      for (let tier = 0; tier < 3; tier++) {
        const tx = -454.0 - tier * 1.15;
        const fStep = frame(tx, 427.0, 0);
        LMK.put(tier % 2 === 0 ? matSarCream : matSariChamp, box(fStep, 0, 0, 0.18 + tier * 0.36, 1.12, 0.36, 26.0), -1);
        if (tier === 0) LMK.put(matGoldLed, box(fStep, -0.58, 0, 0.50, 0.06, 0.06, 25.4), -1);
      }
      /* Vibrant Sarinah Outdoor Cafe Tables & Cream/Terracotta/Emerald Parasols + Feature Palms! */
      const parasols = [
        [-462.5, 416.0, matSarPureW], [-462.5, 424.5, matConeOrg], [-462.5, 433.0, matSbxGreen], [-462.5, 441.5, matSarPureW],
        [-457.5, 486.0, matConeOrg],  [-457.5, 493.5, matSarPureW],
        [-455.5, 504.0, matSbxGreen], [-455.5, 512.0, matSarPureW], [-455.5, 520.0, matConeOrg],
      ];
      for (const [ux, uz, matP] of parasols) addCafeTableParasol(ux, uz, matP);
      /* Sculptural feature planters + framing Royal Palms & Ketapang Kencana in Sarinah Plaza & South Forecourt */
      for (const [px, pz, sp, sc] of [
        [-466.5, 410.0, 3, 0.94],  [-466.5, 444.0, 3, 0.94],
        [-465.5, 486.5, 11, 0.80], [-456.0, 526.0, 3, 0.92], [-469.5, 526.0, 11, 0.82],
        [-466.0, 560.0, 11, 0.84], [-470.0, 586.0, 3, 0.92],
      ]) {
        if (!thamHitRoad(px, pz, 1.4) && !thamHitBldg(px, pz, 1.6) && !inMrtOrJpoZone(px, pz, 1.8)) {
          addThamPlanter(px, pz, 2.6, 2.2, true);
          ctx.state.EXTRA_TREES.push([px, pz, sp, sc, 1.1, 2]);
        }
      }
    }

    /* === JL. M.H. THAMRIN FULL CENTRAL MEDIAN VEGETATION + NORTH THAMRIN VERGES + JAYA PUB / VOLTRON EV PARKLAND! ===
       Strictly slim-trunk, ZERO-buttress-root compact species (`ketapang_tier`, `tabebuya`, `tabebuya_yel`, `glodokan`, `palem`)
       + multi-tone flowering ornamental shrubs (`__EXTRA_SHRUBS`) filling ALL bare medians & empty lots in Screenshot 2! */
    {
      const pushThamCompact = (tx, tz, sp, sc = 0.90) => {
        if (!ctx.state?.EXTRA_TREES) return;
        if (ctx.roadNear?.(tx, tz, -1, 1.35) || ctx.inBld?.(tx, tz, 1.45) || inMrtOrJpoZone(tx, tz, 1.8)) return;
        ctx.state.EXTRA_TREES.push([tx, tz, sp, sc, 0, 2]);
      };
      const pushThamShrub = (sx, sz, yaw, sxS, syS, szS, r, g, b) => {
        if (ctx.roadNear?.(sx, sz, -1, 0.85) || ctx.inBld?.(sx, sz, 0.95) || inMrtOrJpoZone(sx, sz, 1.4)) return;
        window.__EXTRA_SHRUBS?.push([sx, 0.18, sz, yaw, sxS, syS, szS, r, g, b]);
      };
      const thamCompSp = ['ketapang_tier', 'tabebuya', 'glodokan', 'palem', 'tabebuya_yel', 'ketapang_tier'];
      /* Exact Thamrin centerline x(z) between northbound & southbound carriageways from Patung Kuda (-290) to Plaza BII (680) */
      const xMedTham = z => (z < 0)
        ? (-510.0 + (z + 290.0) * (14.5 / 290.0))
        : (z < 370)
          ? (-495.5 + z * (5.5 / 370.0))
          : (-490.0 - (z - 370.0) * (13.0 / 310.0));

      let tmIdx = 0;
      for (let tz = -285; tz <= 675; tz += 11.0) {
        /* Skip Kebon Sirih junction (-48..8), Wahid Hasyim/Sarinah junction (356..404), Halte M.H. Thamrin (436..540) */
        if ((tz >= -48 && tz <= 8) || (tz >= 356 && tz <= 404) || (tz >= 436 && tz <= 540)) continue;
        const xm = xMedTham(tz);
        /* Slim central median avenue + flowering ornamental shrub beds */
        pushThamCompact(xm, tz, thamCompSp[tmIdx % thamCompSp.length], 0.90);
        pushThamShrub(xm, tz + 3.5, 0.02, 1.6, 0.62, 2.2, (tmIdx % 3 === 0) ? 0.72 : 0.22, (tmIdx % 3 === 0) ? 0.44 : 0.52, (tmIdx % 3 === 0) ? 0.46 : 0.18);
        pushThamShrub(xm, tz - 3.5, 0.02, 1.6, 0.58, 2.0, (tmIdx % 3 === 1) ? 0.78 : 0.24, (tmIdx % 3 === 1) ? 0.66 : 0.50, 0.18);
        /* North Thamrin East & West boulevard verges (z = -285..200, previously unplanted!) */
        if (tz < 200) {
          pushThamCompact(xm - 24.5, tz + 2.0, thamCompSp[(tmIdx + 1) % thamCompSp.length], 0.90);
          pushThamCompact(xm + 24.5, tz + 5.0, thamCompSp[(tmIdx + 3) % thamCompSp.length], 0.90);
          pushThamShrub(xm - 23.0, tz + 6.0, 0.02, 1.45, 0.60, 2.0, 0.24, 0.52, 0.18);
          pushThamShrub(xm + 23.0, tz + 1.0, 0.02, 1.45, 0.60, 2.0, 0.24, 0.52, 0.18);
        }
        tmIdx++;
      }

      /* THE JAYA PUB & VOLTRON EV CHARGING GARDEN LOT behind Gedung Jaya (x = -620..-542, z = 256..366 — 1:1 sat_thamrin_sarinah_core.png!)
         Eliminates bare empty dirt lot on left of Screenshot 2: paved granite parking apron, Voltron EV Charging canopy, parked cars & dense compact tree grove! */
      LMK.put(matPromGran, new THREE.BoxGeometry(36.0, 0.26, 62.0).translate(-564.0, 0.01, 310.0), -1);
      /* Sleek green-and-white Voltron EV Charging Canopy + charger pedestals */
      const fEv = frame(-564.0, 304.0, 0);
      LMK.put(matSarPureW, box(fEv, 0, 0, 3.65, 14.0, 0.36, 5.2), -1);
      LMK.put(matSbxGreen, box(fEv, 0, 0, 3.95, 14.2, 0.18, 5.4), -1);
      for (const du of [-5.5, 0, 5.5]) {
        LMK.put(matMarvesAlu, cyl(-564.0 + du, 304.0, 0.14, 3.55, 0.14, 0.12, 6), -1);
        LMK.put(matSbxGreen,  box(fEv, du, 1.8, 0.14, 0.55, 1.45, 0.42), -1);
      }
      /* Lush compact tropical tree grove around The Jaya Pub & Voltron parking forest (sat_thamrin_sarinah_core.png!) */
      let jIdx = 0;
      for (let jx = -624; jx <= -546; jx += 12.0) {
        for (let jz = 258; jz <= 362; jz += 13.0) {
          if (jx > -576 && jx < -550 && jz > 292 && jz < 318) continue; // keep Voltron EV canopy clear!
          pushThamCompact(jx + ((jIdx * 5) % 4), jz + ((jIdx * 7) % 4), thamCompSp[jIdx % thamCompSp.length], 0.94);
          if (jIdx % 2 === 0) pushThamShrub(jx + 2.8, jz + 2.0, jIdx * 0.4, 1.75, 0.72, 1.55, 0.22, 0.52, 0.18);
          jIdx++;
        }
      }
      /* Terra Charge EV Forecourt & Palm Garden north of Hotel Sari Pacific (x = -456..-420, z = 166..210) */
      for (let tx = -454; tx <= -426; tx += 9.5) {
        pushThamCompact(tx, 174.0, 'palem', 0.94);
        pushThamCompact(tx + 3.5, 198.0, 'ketapang_tier', 0.88);
        pushThamShrub(tx + 1.5, 184.0, 0, 1.55, 0.65, 1.8, 0.24, 0.52, 0.20);
      }
    }
  }
}
