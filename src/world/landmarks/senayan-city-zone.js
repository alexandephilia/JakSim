import * as THREE from 'three';
import { PLINTH_EMBED_Y, dominantWallAngle, safeRoofBox, tubeBetween, strutBetween } from '../arch/tectonic-kernel.js';
import { getRoadCorridorIntel } from '../road-corridor-intel.js';
import { createJakartaUrbanProps } from './jakarta-urban-props.js';
import { put3DText } from './text-3d.js';
import {
  THE_SPACE_PLAZA,
  KALI_GROGOL_BRIDGES,
} from './senayan-city-zone-plan.js';

/**
 * SENAYAN CITY SURROUNDING ZONE — COMPLETE ARCHITECTURAL & URBAN ENVIRONMENT PACKAGE
 * ----------------------------------------------------------------------------------
 * Upgrades all 25 previously generic buildings within ~260 m of Senayan City to bespoke
 * full-assembly non-primitive architecture (front/side/rear facades, deeply recessed glazing,
 * closed hip/MEP roofs, canopies, service yards, fences & TRUE 3D channel lettering), PLUS:
 *  - "The Space (Mall Senayan City)" trapezoidal concrete event plaza + twin sculpted
 *    hyperbolic-paraboloid white tensile sail canopies + north sage-green pavilion (`SAT-SC-03`)
 *  - Kali Grogol road bridges (`w498447364`, `w507454268`) & riparian `turap` embankment
 *  - Senayan City West service road, North access road & Jl. Terusan Hang Lekir I south
 *    boulevard sidewalks, black-white kanstin curbs, painted turn arrows, lamps, benches,
 *    bins, guard posts, pastel floral parterres, and clearance-compliant Jakarta foliage!
 *
 * Zero new `patch()` shader keys; 100% deterministic; every `own: true` entry paired 1:1 with `addDet`.
 */
export const SENAYAN_CITY_ZONE_CURATION = {
  /* 1) Senayan City West Security Gatehouse & Entry Canopy (`SAT-SC-07`) */
  w1503119109: { n: 'Pos Keamanan & Utilitas Barat Senayan City', h: 5.5, st: 2, t: 'service', own: true, note: 'Paviliun keamanan, loket pengawas, dan ruang utilitas beratap hijau-abu di koridor servis barat Senayan City.' },
  w761775088:  { n: 'Gerbang & Kanopi Parkir Barat Senayan City', h: 4.5, st: 2, t: 'roof', own: true, note: 'Kanopi gerbang akses parkir & logistik barat Senayan City lengkap bilik RFID dan palang parkir otomatis.' },

  /* 2) South Corridor Mid-Rise Commercial & Tech Campus (Facing Jl. Simprug Golf II / Hang Lekir I) */
  w1047766506: { n: 'Pintar Campus (PT Pintar Pemenang Asia)', h: 30.4, st: 2, t: 'office', own: true, note: 'Menara kantor & kampus teknologi 8 lantai (HS Building, Jl. Hang Lekir I No. 2) berkaca biru-abu reses, sirip ACP perak-putih, kanopi lobi, dak MEP tersaring, & huruf 3D PINTAR.' },
  w493603639:  { n: 'Gedung Komersial & Kantor Hang Lekir Utara', h: 14.0, st: 2, t: 'commercial', own: true, note: 'Gedung komersial 4 lantai modern di belakang SPBU 34.102.06 Hang Lekir berfasad batu terang, kaca perunggu reses 4 sisi, skylight atap & ruang servis.' },

  /* 3) West Simprug Golf I & II Tropical-Modern Villas & Compounds (Framing Senayan City West across Kali Grogol!) */
  w498437817:  { n: 'Villa Tropis Simprug Golf II Utara', h: 8.5, st: 1, t: 'residential', own: true, note: 'Villa tropis modern Simprug Golf II beratap limasan terakota, beranda jati-kaca reses, carport & dinding taman berpagar.' },
  w498437820:  { n: 'Kediaman Simprug Golf II Tengah', h: 8.5, st: 1, t: 'residential', own: true, note: 'Rumah mewah Kebayoran Baru / Simprug beratap limasan sirap gelap, kisi kayu vertikal & taman depan rimbun.' },
  w498437844:  { n: 'Kompleks Villa Simprug Golf I Timur', h: 11.5, st: 1, t: 'residential', own: true, note: 'Villa 3 lantai bergaya resor tropis menghadap lapangan golf Senayan beratap limasan terakota lebar & teras balkon.' },
  w228318277:  { n: 'Kediaman Simprug Golf I Selatan', h: 8.5, st: 1, t: 'residential', own: true, note: 'Kediaman tropis modern Simprug Golf I beratap limasan coklat tua, beranda teduh & pagar batu andesit.' },
  w493603641:  { n: 'Paviliun Komersial Terusan Hang Lekir V Timur', h: 6.5, st: 1, t: 'commercial', own: true, note: 'Bangunan usaha & kafe butik 2 lantai di dekat jembatan Kali Grogol Jl. Terusan Hang Lekir V.' },
  w493603609:  { n: 'Pos Layanan & Kios Simprug Timur', h: 5.0, st: 1, t: 'commercial', own: true, note: 'Paviliun layanan dan kios sudut Jl. Terusan Hang Lekir V beratap limasan terakota rapi.' },
  w493603627:  { n: 'Rumah Butik Simprug Golf II Barat A', h: 6.5, st: 1, t: 'residential', own: true, note: 'Rumah & kantor butik 2 lantai beratap limasan terakota di koridor Jl. Simprug Golf II.' },
  w493603624:  { n: 'Rumah Butik Simprug Golf II Barat B', h: 6.5, st: 1, t: 'residential', own: true, note: 'Hunian tropis Kebayoran Baru beratap limasan gelap & kisi kayu di koridor Jl. Simprug Golf II.' },
  w525752947:  { n: 'Ruko & Studio Jl. Simprug Golf II', h: 6.8, st: 1, t: 'commercial', own: true, note: 'Deretan studio & ruang usaha 2 lantai berkanopi ritel modern di Jl. Simprug Golf II.' },
  w525752948:  { n: 'Kantor Butik Jl. Simprug Permata I', h: 6.8, st: 1, t: 'commercial', own: true, note: 'Kantor butik tropis modern 2 lantai berkaca reses & atap limasan di sudut Jl. Simprug Permata I.' },
  w525752946:  { n: 'Warteg Salma · Kuliner Simprug', h: 6.0, st: 1, t: 'restaurant', own: true, note: 'Rumah makan & kedai kuliner sudut Jl. Simprug Golf II berkanopi depan, jendela kaca hangat & atap limasan terakota.' },
  w493603582:  { n: 'Villa Tropis Terusan Hang Lekir I Barat A', h: 8.5, st: 1, t: 'residential', own: true, note: 'Villa tropis 2 lantai beratap limasan terakota & teras batu di barat Kampus Universitas Moestopo.' },
  w493603618:  { n: 'Kantor & Villa Terusan Hang Lekir I Barat B', h: 8.5, st: 1, t: 'commercial', own: true, note: 'Bangunan kantor & galeri tropis 2 lantai di sisi barat jembatan Kali Grogol Jl. Terusan Hang Lekir I.' },

  /* 4) South Hang Lekir I Boutique Culinary & Office Row (Facing BINUS JWC, SPBU & Moestopo!) */
  w493603596:  { n: 'Paviliun Kuliner Jl. Hang Lekir I A', h: 6.8, st: 1, t: 'commercial', own: true, note: 'Restoran & galeri tropis koridor Jl. Hang Lekir I berkanopi masuk, kaca reses & atap limasan terakota.' },
  w124485208:  { n: 'Kantor Butik Jl. Hang Lekir I No. 12', h: 7.5, st: 1, t: 'office', own: true, note: 'Kantor butik modern 2 lantai berfasad batu krem, kaca gelap reses & teras taman di Jl. Hang Lekir I.' },
  w493603615:  { n: 'Restoran & Kafe Jl. Hang Lekir I B', h: 6.8, st: 1, t: 'commercial', own: true, note: 'Paviliun kuliner & kopi bergaya Kebayoran Baru beratap limasan gelap & kisi kayu di Jl. Hang Lekir I.' },
  w124485202:  { n: 'Galeri & Kantor Jl. Hang Lekir I Timur', h: 7.5, st: 1, t: 'office', own: true, note: 'Gedung kantor butik 2 lantai di seberang SPBU Pertamina Hang Lekir berkanopi depan & atap limasan.' },
  w493603592:  { n: 'Villa Kantor Jl. Hang Lekir I Barat', h: 8.5, st: 1, t: 'office', own: true, note: 'Gedung kantor & klinik estetika modern 2 lantai berkisi kayu & kaca reses di Jl. Hang Lekir I.' },
  w493603585:  { n: 'Rumah Kuliner Jl. Hang Lekir I Tengah', h: 6.8, st: 1, t: 'commercial', own: true, note: 'Paviliun restoran tropis modern berteras teduh & planter bunga di seberang BINUS JWC.' },
  w124485210:  { n: 'Kantor Sudut Hang Lekir · Hang Tuah', h: 7.5, st: 1, t: 'office', own: true, note: 'Gedung perkantoran 2 lantai sudut Jl. Hang Lekir I & Jl. Hang Tuah beratap limasan terakota & kolonade terang.' },
  w124485213:  { n: 'Kediaman & Galeri Jl. Hang Lekir I Selatan', h: 7.5, st: 1, t: 'residential', own: true, note: 'Villa tropis Kebayoran Baru beratap limasan lebar & halaman berpagar di seberang Universitas Moestopo.' },
};

export function initSenayanCityZone(ctx) {
  const { frame, safeInset, hollowParapet, polyLimasan } = ctx.LK;
  const {
    LMK, REC, addDet, addFeat, archGlassPBR, archSolidPBR, box, cyl, edges, ext,
    matAndesite, matCyanGlass, matLeafD, matLeafL, matTerra, matWhiteClean,
    pts2, stoneLM, woodLM,
  } = ctx;

  const roadIdx = getRoadCorridorIntel(ctx);
  const jup = createJakartaUrbanProps(ctx);

  // Register ONLY tight hard-paved plaza & ramp bays in Stage-1 CUSTOM_NO_TREE_RECTS so Stage-0 random scatter stays
  // suppressed via `trees-wind-bakes.js` while ALL curated Stage-1 boulevard & riparian trees render cleanly!
  ctx.CUSTOM_NO_TREE_RECTS = ctx.CUSTOM_NO_TREE_RECTS || [];
  ctx.CUSTOM_STERILE_RECTS = ctx.CUSTOM_STERILE_RECTS || [];
  ctx.CUSTOM_NO_TREE_RECTS.push(
    [-3326, -3263, 4710, 4747], // "The Space" paved event plaza & hypar tensile sail canopies
    [-3438, -3402, 4792, 4862], // Senayan City west elevated parking ramp & concave service bay
  );
  ctx.CUSTOM_STERILE_RECTS.push(
    [-3330, -3254, 4700, 4756], // "The Space" north event plaza & sail canopies
    [-3496, -3434, 4758, 4934], // Senayan City west service lane & gatehouses
    [-3480, -3280, 4932, 4982], // Jl. Simprug Golf II boulevard & wide median
    [-3282, -3210, 4912, 4996], // Jl. Asia Afrika x Simprug/Hang Lekir I corner (suppress rogue auto-videotron!)
  );

  /* Shared PBR Material Palette (ZERO new custom shader patch() keys!) */
  const matCream      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.52, metalness: 0.04 }), 'sczCrm',  { scale: 0.36, wetK: 0.20 });
  const matWhite      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xf1efe9, roughness: 0.44, metalness: 0.05 }), 'sczWht',  { scale: 0.34, wetK: 0.18 });
  const matSilverAcp  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xcbd2da, roughness: 0.34, metalness: 0.44 }), 'sczAcp',  { scale: 0.34, wetK: 0.16 });
  const matDarkCharc  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness: 0.48, metalness: 0.42 }), 'sczChrc', { scale: 0.38, wetK: 0.18 });
  const matGalvSteel  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9aa4ae, roughness: 0.36, metalness: 0.66 }), 'sczGalv', { scale: 0.38, wetK: 0.16 });
  const matConcreteLt = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xbcbab2, roughness: 0.74, metalness: 0.03 }), 'sczCnLt', { scale: 0.44, wetK: 0.24 });
  const matRoofDark   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b3530, roughness: 0.76, metalness: 0.08 }), 'sczRfDk', { scale: 0.44, wetK: 0.24 });
  const matRoofSage   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8ea077, roughness: 0.64, metalness: 0.08 }), 'sczSage', { scale: 0.40, wetK: 0.22 });
  const matRoofBrown  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4d372b, roughness: 0.72, metalness: 0.06 }), 'sczBrwn', { scale: 0.42, wetK: 0.24 });
  const matPintarBlue = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x154d96, roughness: 0.36, metalness: 0.24 }), 'sczPBlu', { scale: 0.36, wetK: 0.16 });
  const matWarmStone  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd4c4ac, roughness: 0.58, metalness: 0.04 }), 'sczWStn', { scale: 0.36, wetK: 0.22 });
  const matTeak       = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x5c3e26, roughness: 0.62, metalness: 0.05 }), 'sczTeak', { scale: 0.40, wetK: 0.22 });
  const matHedge      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x265c29, roughness: 0.84, metalness: 0.01 }), 'sczHdg',  { scale: 0.56, wetK: 0.24 });
  const matDkiGreen   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x186c48, roughness: 0.44, metalness: 0.16 }), 'sczDkiG', { scale: 0.40, wetK: 0.20 });
  const matDkiYellow  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe3b828, roughness: 0.52, metalness: 0.06 }), 'sczDkiY', { scale: 0.42, wetK: 0.18 });
  const matKanstinBlk = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: 0.74, metalness: 0.04 }), 'sczKstB', { scale: 0.42, wetK: 0.22 });
  const matMarkWhite  = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xf4f3ee, roughness: 0.56, metalness: 0.02,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8,
  }), 'sczMrkW', { scale: 0.45, wetK: 0.16 });
  const matOfficeGls  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1c4158, roughness: 0.07, metalness: 0.18 }), 'sczOfGl', { floorH: 3.6, bayW: 2.1, envBoost: 1.82, nightLit: 1.24 });
  const matVillaGls   = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x273640, roughness: 0.09, metalness: 0.14 }), 'sczVlGl', { floorH: 3.3, bayW: 2.0, envBoost: 1.56, nightLit: 1.28, warmTint: true });
  const matWarmCafe   = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xfff1cf, emissive: new THREE.Color(0xffc864), emissiveIntensity: 1.08, roughness: 0.28, metalness: 0.05,
  }), 'sczWmCf', { scale: 0.32, wetK: 0.10 });

  const extraTrees = (ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || []);
  const extraShrubs = (window.__EXTRA_SHRUBS = window.__EXTRA_SHRUBS || []);
  const addSafeTree = (x, z, sp = 11, sc = 0.88) => {
    if (roadIdx && roadIdx.isOnGroundCarriageway(x, z, 0.55)) return;
    extraTrees.push([x, z, sp, sc, 0.45, 2, 0.14]);
  };
  const addSafeShrub = (x, y, z, yaw, sx, sy, sz, r, g, b, kind = 'shrub') => {
    if (roadIdx && roadIdx.isOnGroundCarriageway(x, z, 0.24)) return;
    extraShrubs.push([x, y, z, yaw, sx, sy, sz, r, g, b, kind]);
  };

  /* Helper: Full 4-facade articulated building builder (recessed glazing >= 0.52 m, all 4 walls, canopy + rear service bay) */
  const buildArticulatedBlock = (ring, H, fid, opts = {}) => {
    const {
      wallMat = matCream,
      pilMat = matCream,
      glassMat = matVillaGls,
      roofMode = 'hipTerra', // 'hipTerra' | 'hipBrown' | 'hipSage' | 'flatMep'
      floorH = 3.45,
      spandrelH = 0.84,
      pilSpacing = 4.6,
      withCanopy = true,
      withTeakLouvers = false,
      accentMat = null,
    } = opts;
    let rcx = 0, rcz = 0;
    for (const p of ring) { rcx += p[0]; rcz += p[1]; }
    rcx /= ring.length; rcz /= ring.length;
    const outSign = (e) => {
      const [zx, zz] = e.fr.P(e.l * 0.5, 0);
      const [px, pz] = e.fr.P(e.l * 0.5, 1);
      return ((px - zx) * (zx - rcx) + (pz - zz) * (zz - rcz)) >= 0 ? 1 : -1;
    };
    const inGlass = safeInset(ring, 0.54) || safeInset(ring, 0.38) || ring;
    const outSlab = safeInset(ring, 0.05) || ring;
    LMK.put(matAndesite, ext([ring], PLINTH_EMBED_Y, 0.82), fid);
    LMK.put(glassMat, ext([inGlass], 0.82, H - 0.85), fid);
    for (let y = 0.82 + floorH - spandrelH; y <= H - 1.0; y += floorH) {
      LMK.put(wallMat, ext([outSlab], y, y + spandrelH), fid);
    }
    if (accentMat) LMK.put(accentMat, ext([ring], H - 1.35, H - 0.55), fid);

    const es = edges(ring, 3.6);
    let frontE = null, rearE = null;
    for (const e of es) {
      const os = outSign(e);
      const nP = Math.max(2, Math.floor(e.l / pilSpacing));
      for (let k = 0; k <= nP; k++) {
        const isC = k === 0 || k === nP;
        LMK.put(pilMat, box(e.fr, (k / nP) * e.l, -os * 0.22, 0.82, isC ? 0.56 : 0.36, H - 1.5, 0.64), fid);
      }
      if (withTeakLouvers && e.l >= 6.0 && H >= 6.0) {
        const nL = Math.max(3, Math.floor(e.l / 1.4));
        for (let k = 1; k < nL; k++) {
          LMK.put(matTeak, box(e.fr, (k / nL) * e.l, -os * 0.34, Math.max(3.6, floorH + 0.6), 0.10, H - Math.max(4.4, floorH + 1.2), 0.16), fid);
        }
      }
      if (!frontE || e.l > frontE.l) frontE = e;
    }
    if (frontE) {
      rearE = es.find((e) => e !== frontE && (e.n[0] * frontE.n[0] + e.n[1] * frontE.n[1]) < -0.5) || null;
    }
    if (withCanopy && frontE && frontE.l >= 6.5) {
      const os = outSign(frontE);
      const cw = Math.min(8.5, frontE.l * 0.44);
      const um = frontE.l * 0.5;
      const [cpx, cpz] = frontE.fr.P(um, os * 1.9);
      const roadClear = !roadIdx || roadIdx.minGroundEdgeClearance(cpx, cpz) >= 1.2;
      if (roadClear) {
        LMK.put(stoneLM,      box(frontE.fr, um, os * 1.2, PLINTH_EMBED_Y, cw + 1.4, 0.42, 2.4), fid);
        LMK.put(matDarkCharc, box(frontE.fr, um, os * 1.4, 3.65, cw, 0.32, 2.8), fid);
        LMK.put(matCyanGlass, box(frontE.fr, um, os * 1.4, 3.96, cw - 0.8, 0.10, 2.2), fid);
        for (const sd of [-cw * 0.40, cw * 0.40]) {
          LMK.put(matDarkCharc, cyl(...frontE.fr.P(um + sd, os * 2.4), PLINTH_EMBED_Y, 3.85, 0.11, 0.10, 6), fid);
        }
      }
    }
    if (rearE && rearE.l >= 6.0) {
      const os = outSign(rearE);
      const [rx, rz] = rearE.fr.P(rearE.l * 0.5, os * 0.9);
      if (!roadIdx || roadIdx.minGroundEdgeClearance(rx, rz) >= 1.0) {
        LMK.put(matAndesite,  box(rearE.fr, rearE.l * 0.5, os * 0.8, PLINTH_EMBED_Y, 3.8, 0.30, 1.5), fid);
        LMK.put(matSilverAcp, box(rearE.fr, rearE.l * 0.5, os * 0.55, 0.20, 1.6, 1.25, 0.72), fid);
      }
    }

    if (roofMode === 'flatMep') {
      const roofY = H - 0.45;
      LMK.put(wallMat,      hollowParapet(ring, H - 1.2, H + 1.05, 0.0, 1.15), fid);
      LMK.put(matSilverAcp, hollowParapet(ring, H + 1.00, H + 1.16, -0.04, 1.22), fid);
      const innerDeck = safeInset(ring, 1.02) || safeInset(ring, 0.55) || ring;
      LMK.put(matRoofDark,  ext([innerDeck], H - 1.1, roofY), fid);
      const rb = safeRoofBox(ring, { margin: 1.8, maxW: 16.0, maxD: 10.0 });
      if (rb) {
        jup.putRoofMepYard(rb.cx, rb.cz, rb.ang, roofY + 0.05, rb.pw * 0.90, rb.pd * 0.88, { screenMat: wallMat, screenH: 2.0, fid });
      }
    } else {
      const roofMat = roofMode === 'hipBrown' ? matRoofBrown : roofMode === 'hipSage' ? matRoofSage : matTerra;
      LMK.put(wallMat, ext([ring], H - 0.85, H + 0.10), fid);
      LMK.put(roofMat, polyLimasan(ring, H + 0.05, Math.min(3.8, Math.max(2.0, H * 0.30)), 0.35, 3.2, 4), fid);
    }
  };

  /* =========================================================================
     1) SENAYAN CITY WEST GATEHOUSE & ENTRY CANOPY (`w1503119109`, `w761775088`)
     ========================================================================= */
  addDet('w1503119109', ({ fid, cx, cz, ring }) => {
    buildArticulatedBlock(ring, 5.2, fid, {
      wallMat: matCream, pilMat: matDarkCharc, glassMat: matOfficeGls,
      roofMode: 'hipSage', floorH: 3.8, pilSpacing: 3.8, withCanopy: false,
    });
    // West security booth window overhang, RFID ticketing pedestal & red-white automatic boom barrier (`palang parkir`)
    LMK.put(matDarkCharc, box(frame(cx - 5.2, cz, 0), 0, 0, 3.25, 2.4, 0.24, 7.6), fid);
    LMK.put(matDkiYellow, box(frame(cx - 5.8, cz - 3.6, 0), 0, 0, PLINTH_EMBED_Y, 0.48, 1.25, 0.48), fid);
    LMK.put(matWhite,     box(frame(cx - 7.8, cz - 3.6, 0), 0, 0, 1.05, 3.8, 0.12, 0.10), fid);
    LMK.put(matTerra,     box(frame(cx - 6.8, cz - 3.6, 0), 0, 0, 1.05, 0.65, 0.13, 0.12), fid);
    LMK.put(matTerra,     box(frame(cx - 8.6, cz - 3.6, 0), 0, 0, 1.05, 0.65, 0.13, 0.12), fid);
  });

  addDet('w761775088', ({ fid, cx, cz, ring }) => {
    // Cantilevered steel-and-glass West parking/service entry toll canopy + RFID booths & dual boom barriers
    LMK.put(matAndesite,  ext([ring], PLINTH_EMBED_Y, 0.24), fid);
    LMK.put(matDarkCharc, ext([ring], 4.20, 4.78), fid);
    LMK.put(matCyanGlass, ext([safeInset(ring, 0.55) || ring], 4.78, 4.94), fid);
    LMK.put(matWhite,     box(frame(cx, cz, 0), 0, 0, 4.10, 5.4, 0.10, 9.6), fid);
    for (const dz of [-4.6, 4.6]) {
      LMK.put(matGalvSteel, cyl(cx - 2.2, cz + dz, PLINTH_EMBED_Y, 4.5, 0.20, 0.18, 8), fid);
      LMK.put(matGalvSteel, cyl(cx + 2.2, cz + dz, PLINTH_EMBED_Y, 4.5, 0.20, 0.18, 8), fid);
    }
    // Central security/RFID kiosk booth on concrete island + twin boom barrier gates
    LMK.put(matCream,     box(frame(cx, cz, 0), 0, 0, 0.24, 1.8, 1.15, 3.2), fid);
    LMK.put(matOfficeGls, box(frame(cx, cz, 0), 0, 0, 1.38, 1.65, 1.15, 3.0), fid);
    LMK.put(matDarkCharc, box(frame(cx, cz, 0), 0, 0, 2.52, 2.0, 0.24, 3.4), fid);
    for (const dzB of [-2.4, 2.4]) {
      LMK.put(matDkiYellow, box(frame(cx + 1.4, cz + dzB, 0), 0, 0, 0.22, 0.42, 1.12, 0.42), fid);
      LMK.put(matWhite,     box(frame(cx + 1.4, cz + dzB + (dzB < 0 ? -1.4 : 1.4), 0), 0, 0, 1.02, 0.10, 0.10, 2.6), fid);
      LMK.put(matTerra,     box(frame(cx + 1.4, cz + dzB + (dzB < 0 ? -1.4 : 1.4), 0), 0, 0, 1.02, 0.12, 0.11, 0.72), fid);
    }
  });

  /* =========================================================================
     2) PINTAR CAMPUS (`w1047766506`, 8F, 30.4 m) & HANG LEKIR 4F (`w493603639`)
     ========================================================================= */
  addDet('w1047766506', ({ fid, cx, cz, ring }) => {
    const H = 30.4;
    buildArticulatedBlock(ring, H, fid, {
      wallMat: matWhite, pilMat: matSilverAcp, glassMat: matOfficeGls,
      roofMode: 'flatMep', floorH: 3.65, spandrelH: 0.88, pilSpacing: 3.6,
      withCanopy: true, accentMat: matPintarBlue,
    });
    // TRUE 3D beveled `PINTAR` channel lettering facing North (toward Senayan City / Asia Afrika) & South (Hang Lekir I)!
    LMK.put(matPintarBlue, box(frame(cx, 5011.35, 0), 0, 0, H - 3.6, 10.2, 2.35, 0.45), fid);
    put3DText(LMK, matWhite, 'PINTAR', cx, H - 3.0, 5011.08, 0, -1, 1.12, 0.24, fid, 0.16, 0.20, { carrierMat: matDarkCharc });
    LMK.put(matPintarBlue, box(frame(cx, 5031.65, 0), 0, 0, H - 3.6, 10.2, 2.35, 0.45), fid);
    put3DText(LMK, matWhite, 'PINTAR', cx, H - 3.0, 5031.92, 0,  1, 1.12, 0.24, fid, 0.16, 0.20, { carrierMat: matDarkCharc });
  });

  addDet('w493603639', ({ fid, ring }) => {
    buildArticulatedBlock(ring, 14.0, fid, {
      wallMat: matCream, pilMat: matWarmStone, glassMat: matVillaGls,
      roofMode: 'flatMep', floorH: 3.40, spandrelH: 0.84, pilSpacing: 4.4,
      withCanopy: true, withTeakLouvers: true,
    });
  });

  /* =========================================================================
     3) WEST SIMPRUG GOLF I/II VILLAS & SOUTH HANG LEKIR I BOUTIQUE ROW (21)
     ========================================================================= */
  const villaSpecs = [
    ['w498437817',  8.5, 'hipTerra', matCream,     true],
    ['w498437820',  8.5, 'hipBrown', matWarmStone, true],
    ['w498437844', 11.5, 'hipTerra', matCream,     true],
    ['w228318277',  8.5, 'hipBrown', matCream,     true],
    ['w493603641',  6.5, 'hipTerra', matWhite,     false],
    ['w493603609',  5.0, 'hipTerra', matCream,     false],
    ['w493603627',  6.5, 'hipTerra', matWarmStone, true],
    ['w493603624',  6.5, 'hipBrown', matCream,     true],
    ['w525752947',  6.8, 'flatMep',  matWhite,     false],
    ['w525752948',  6.8, 'hipBrown', matCream,     true],
    ['w525752946',  6.0, 'hipTerra', matWarmStone, false],
    ['w493603582',  8.5, 'hipTerra', matCream,     true],
    ['w493603618',  8.5, 'hipBrown', matWhite,     true],
    ['w493603596',  6.8, 'hipTerra', matWarmStone, true],
    ['w124485208',  7.5, 'flatMep',  matCream,     true],
    ['w493603615',  6.8, 'hipBrown', matCream,     true],
    ['w124485202',  7.5, 'hipTerra', matWhite,     true],
    ['w493603592',  8.5, 'flatMep',  matCream,     true],
    ['w493603585',  6.8, 'hipTerra', matWarmStone, true],
    ['w124485210',  7.5, 'hipTerra', matCream,     true],
    ['w124485213',  7.5, 'hipBrown', matWarmStone, true],
  ];
  for (const [id, H, roofMode, wallMat, withTeak] of villaSpecs) {
    addDet(id, ({ fid, ring }) => {
      buildArticulatedBlock(ring, H, fid, {
        wallMat, pilMat: wallMat, glassMat: matVillaGls,
        roofMode, floorH: H >= 10 ? 3.55 : 3.35, pilSpacing: 4.5,
        withCanopy: H >= 6.4, withTeakLouvers: withTeak,
      });
    });
  }

  /* =========================================================================
     4) "THE SPACE (MALL SENAYAN CITY)" NORTH EVENT PLAZA + CONCAVE WHITE
        HYPERBOLIC-PARABOLOID TENSILE SAIL CANOPIES + SAGE-GREEN PAVILION (`SAT-SC-03`!)
     ========================================================================= */
  const fidSpace = addFeat('m', { id: 'senayan_city_the_space_plaza', n: 'The Space · Plasa Utara Senayan City', t: 'plaza', h: 7 }, [-3294, 4728], 26);
  {
    const poly = THE_SPACE_PLAZA.polygon;
    LMK.put(matConcreteLt, ext([poly], PLINTH_EMBED_Y, 0.24), fidSpace);
    // Crisp white inlaid architectural event border frame + geometric travertine court paving panels (`SAT-SC-03`!)
    const borderIn = [[-3312.0, 4715.0], [-3274.5, 4715.0], [-3274.5, 4741.5], [-3319.0, 4741.5]];
    for (let i = 0; i < borderIn.length; i++) {
      const a = borderIn[i], b = borderIn[(i + 1) % borderIn.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      LMK.put(matWhite, box(frame((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, ang), 0, 0, 0.25, len, 0.03, 0.65), fidSpace);
    }
    // Subtle geometric sandstone court grid inlays + dark-granite center event strip so "The Space" reads as an active luxury plaza
    for (let gx = -3312.0; gx <= -3278.0; gx += 11.2) {
      for (let gz = 4720.0; gz <= 4736.5; gz += 11.0) {
        LMK.put(matWarmStone, box(frame(gx + 4.5, gz + 4.0, 0), 0, 0, 0.23, 9.2, 0.03, 8.8), fidSpace);
      }
    }
    // Perimeter architectural concrete planter boxes with clipped hedges, pastel blooms & steel bollards framing South & West plaza edges
    for (let bx = -3318.0; bx <= -3286.0; bx += 7.8) {
      LMK.put(matAndesite, box(frame(bx, 4745.4, 0), 0, 0, 0.20, 4.4, 0.52, 1.15), fidSpace);
      LMK.put(matHedge,    box(frame(bx, 4745.4, 0), 0, 0, 0.70, 4.0, 0.48, 0.82), fidSpace);
      if (Math.round(bx) % 2 === 0) {
        addSafeShrub(bx, 1.05, 4745.4, 0, 1.15, 0.45, 0.85, 0.90, 0.58, 0.68, 'shrubBloom');
      }
      LMK.put(matDarkCharc, cyl(bx + 3.8, 4745.6, 0.22, 0.88, 0.08, 0.08, 8), fidSpace);
    }
    for (let bz = 4717.0; bz <= 4739.0; bz += 7.2) {
      LMK.put(matAndesite, box(frame(-3316.5, bz, 0), 0, 0, 0.20, 1.2, 0.54, 4.6), fidSpace);
      LMK.put(matHedge,    box(frame(-3316.5, bz, 0), 0, 0, 0.72, 0.86, 0.52, 4.2), fidSpace);
    }
    // Warm teak outdoor cafe/event seating pods & glowing night bistro lamps tucked cleanly beneath the white hypar sails
    for (const scz of [4714.5, 4727.0, 4739.5]) {
      LMK.put(matTeak, box(frame(-3267.5, scz, 0), 0, 0, 0.22, 6.2, 0.14, 6.8), fidSpace);
      for (const dzT of [-1.8, 1.8]) {
        LMK.put(matDarkCharc, cyl(-3267.5, scz + dzT, 0.34, 0.74, 0.08, 0.08, 6), fidSpace);
        LMK.put(matWhite,     cyl(-3267.5, scz + dzT, 1.08, 0.06, 0.78, 0.78, 12), fidSpace);
        LMK.put(matWarmCafe,  cyl(-3267.5, scz + dzT, 1.15, 0.26, 0.11, 0.09, 8), fidSpace); // warm table lantern
        for (const dxC of [-1.15, 1.15]) {
          LMK.put(matTeak, box(frame(-3267.5 + dxC, scz + dzT, 0), 0, 0, 0.36, 0.52, 0.48, 0.52), fidSpace);
        }
      }
      // Warm perimeter cafe string-light poles framing The Space event lawn
      for (const lx of [-3274.2, -3294.0, -3312.0]) {
        LMK.put(matDarkCharc, cyl(lx, scz, PLINTH_EMBED_Y, 4.35, 0.07, 0.05, 6), fidSpace);
        LMK.put(matWarmCafe,  cyl(lx, scz, 4.18, 0.28, 0.20, 0.18, 8), fidSpace);
      }
    }
    // North perimeter granite curb + neat clipped dark-green hedge line separating plaza from north pavilion
    LMK.put(matAndesite, box(frame(-3292.0, 4709.6, 0), 0, 0, PLINTH_EMBED_Y, 56.0, 0.52, 0.85), fidSpace);
    LMK.put(matHedge,    box(frame(-3292.0, 4709.6, 0), 0, 0, 0.36, 54.0, 0.78, 0.72), fidSpace);

    // Sculpted solid watertight concave hyperbolic-paraboloid (`saddle`) white tensile sail canopies (`SAT-SC-03`!)
    const putHyparSail = (cx, cz, size, hLow, hHigh) => {
      const half = size * 0.5;
      const seg = 6;
      const thick = 0.09;
      const hMid = (hLow + hHigh) * 0.5;
      const amp = (hHigh - hLow) * 0.5;
      const stride = seg + 1;
      const nGrid = stride * stride;
      const pos = [];
      // Top surface vertices [0..nGrid-1] & bottom surface vertices [nGrid..2*nGrid-1]
      for (const yOff of [thick * 0.5, -thick * 0.5]) {
        for (let iy = 0; iy <= seg; iy++) {
          const v = (iy / seg) * 2 - 1;
          for (let ix = 0; ix <= seg; ix++) {
            const u = (ix / seg) * 2 - 1;
            const pinchU = 1 - 0.14 * (1 - v * v);
            const pinchV = 1 - 0.14 * (1 - u * u);
            const wx = cx + u * half * pinchU;
            const wz = cz + v * half * pinchV;
            const wy = hMid + amp * (u * v) + yOff;
            pos.push(wx, wy, wz);
          }
        }
      }
      const idx = [];
      // Top skin (CCW looking from +Y -> normal points +Y)
      for (let iy = 0; iy < seg; iy++) {
        for (let ix = 0; ix < seg; ix++) {
          const a = iy * stride + ix, b = a + 1, c = a + stride, d = c + 1;
          idx.push(a, c, b, b, c, d);
        }
      }
      // Bottom skin (CW looking from +Y -> normal points -Y)
      for (let iy = 0; iy < seg; iy++) {
        for (let ix = 0; ix < seg; ix++) {
          const a = nGrid + iy * stride + ix, b = a + 1, c = a + stride, d = c + 1;
          idx.push(a, b, c, b, d, c);
        }
      }
      // Watertight perimeter rim stitching top to bottom on all 4 scalloped edges
      const addRim = (t0, t1) => {
        const b0 = t0 + nGrid, b1 = t1 + nGrid;
        idx.push(t0, t1, b0, t1, b1, b0);
      };
      for (let ix = 0; ix < seg; ix++) {
        addRim(ix, ix + 1); // North edge (-Z)
        addRim(seg * stride + (seg - ix), seg * stride + (seg - ix - 1)); // South edge (+Z)
      }
      for (let iy = 0; iy < seg; iy++) {
        addRim(iy * stride + seg, (iy + 1) * stride + seg); // East edge (+X)
        addRim((seg - iy) * stride, (seg - iy - 1) * stride); // West edge (-X)
      }
      const gSail = new THREE.BufferGeometry();
      gSail.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      gSail.setIndex(idx);
      const gNon = (gSail.index ? gSail.toNonIndexed() : gSail);
      gNon.computeVertexNormals();
      LMK.put(matWhite, gNon, fidSpace);

      // 4 tapered galvanized steel masts grounded to -0.15 m + perimeter tension cables (`tubeBetween`)
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([su, sv]) => ({
        x: cx + su * half,
        z: cz + sv * half,
        y: hMid + amp * (su * sv),
      }));
      for (let k = 0; k < 4; k++) {
        const c0 = corners[k], c1 = corners[(k + 1) % 4];
        LMK.put(matAndesite,  cyl(c0.x, c0.z, PLINTH_EMBED_Y, 0.52, 0.30, 0.24, 8), fidSpace);
        LMK.put(matGalvSteel, cyl(c0.x, c0.z, 0.34, c0.y + 0.32, 0.10, 0.065, 8), fidSpace);
        LMK.put(matGalvSteel, tubeBetween(new THREE.Vector3(c0.x, c0.y, c0.z), new THREE.Vector3(c1.x, c1.y, c1.z), 0.032, 6), fidSpace);
      }
    };
    for (const s of THE_SPACE_PLAZA.sails) {
      putHyparSail(s.cx, s.cz, s.size, s.hLow, s.hHigh);
    }

    // North light sage-green pitched-roof pavilion (`SAT-SC-03` top, x:-3316..-3270, z:4695..4708)
    const np = THE_SPACE_PLAZA.northPavilion;
    const fNp = frame(np.cx, np.cz, 0);
    LMK.put(matAndesite,  box(fNp, 0, 0, PLINTH_EMBED_Y, np.w + 1.2, 0.72, np.d + 1.2), fidSpace);
    LMK.put(matCream,     box(fNp, 0, 0, 0.55, np.w, np.h - 0.55, np.d), fidSpace);
    LMK.put(matVillaGls,  box(fNp, 0, 0, 0.95, np.w - 1.2, np.h - 1.65, np.d + 0.16), fidSpace);
    for (let du = -np.w * 0.46; du <= np.w * 0.47; du += 4.6) {
      LMK.put(matCream, box(fNp, du, np.d * 0.5, 0.55, 0.38, np.h - 0.55, 0.42), fidSpace);
    }
    const npRing = [
      [np.cx - np.w * 0.52, np.cz - np.d * 0.54], [np.cx + np.w * 0.52, np.cz - np.d * 0.54],
      [np.cx + np.w * 0.52, np.cz + np.d * 0.54], [np.cx - np.w * 0.52, np.cz + np.d * 0.54],
    ];
    LMK.put(matRoofSage, polyLimasan(npRing, np.h, 2.35, 0.30, 3.0, 4), fidSpace);
  }

  /* =========================================================================
     5) KALI GROGOL BRIDGES (`w498447364`, `w507454268`) & RIPARIAN EMBANKMENT
     ========================================================================= */
  const fidEnv = addFeat('m', { id: 'senayan_city_zone_streetscape', n: 'Lingkungan Jalan, Jembatan Kali Grogol & Vegetasi Kawasan Senayan City', t: 'streetscape', h: 8 }, [-3415, 4885], 24);
  for (const br of KALI_GROGOL_BRIDGES) {
    const dx = br.bx - br.ax, dz = br.bz - br.az;
    const len = Math.hypot(dx, dz), ang = Math.atan2(dz, dx);
    const fBr = frame((br.ax + br.bx) * 0.5, (br.az + br.bz) * 0.5, ang);
    const hw = br.width * 0.5;
    // Deep riverbed concrete abutments at both canal banks
    for (const sd of [-1, 1]) {
      LMK.put(matAndesite, box(fBr, sd * (len * 0.5 + 0.7), 0, -2.2, 2.2, 2.52, br.width + 1.4), fidEnv);
    }
    // Bridge fascia girders + raised stone pedestrian curbs + DKI green-and-yellow tubular safety guardrails
    for (const sv of [-hw, hw]) {
      LMK.put(matAndesite, box(fBr, 0, sv, -0.35, len + 2.0, 0.85, 0.55), fidEnv);
      LMK.put(matWhite,    box(fBr, 0, sv,  0.48, len + 2.2, 0.16, 0.66), fidEnv);
      LMK.put(matDkiGreen, box(fBr, 0, sv,  1.28, len + 1.8, 0.10, 0.10), fidEnv);
      LMK.put(matDkiYellow,box(fBr, 0, sv,  0.92, len + 1.8, 0.08, 0.08), fidEnv);
      const nPost = Math.max(3, Math.round(len / 2.6));
      for (let i = 0; i <= nPost; i++) {
        const u = -len * 0.5 + (i / nPost) * len;
        LMK.put(matDkiGreen, cyl(...fBr.P(u, sv), 0.55, 0.80, 0.055, 0.055, 6), fidEnv);
      }
    }
    // Bridge-end galvanized streetlamps
    jup.putHeritageLamp(...fBr.P(-len * 0.52, hw + 0.55), 0.20, ang, fidEnv);
    jup.putHeritageLamp(...fBr.P( len * 0.52, -hw - 0.55), 0.20, ang, fidEnv);
  }
  // Kali Grogol concrete turap embankment walls & lush riparian bamboo corridor (`z = 4720..5055`)
  {
    const kgRec = (REC.w || []).find((w) => w.id === 'w28931504');
    const kgPts = kgRec && (kgRec.p || kgRec.r?.[0]) ? pts2(kgRec.p || kgRec.r[0]) : [];
    const segPts = kgPts.filter(([, z]) => z >= 4710 && z <= 5060);
    for (let i = 0; i < segPts.length - 1; i++) {
      const [ax, az] = segPts[i], [bx, bz] = segPts[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 3.0 || len > 140.0) continue;
      const ang = Math.atan2(bz - az, bx - ax);
      const fK = frame((ax + bx) * 0.5, (az + bz) * 0.5, ang);
      for (const bank of [-4.2, 4.2]) {
        LMK.put(matAndesite, box(fK, 0, bank, -1.8, len + 0.8, 2.08, 0.58), fidEnv);
        LMK.put(matConcreteLt, box(fK, 0, bank, 0.26, len + 0.8, 0.14, 0.72), fidEnv);
      }
      // Riparian bamboo & shade tree screening cleanly clear of both Kali Grogol bridges
      const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
      if (Math.abs(mz - 4927) > 12 && Math.abs(mz - 5046) > 12) {
        addSafeTree(mx - 6.8, mz, (i % 2 === 0) ? 12 : 11, 0.92); // bambu & ketapang_tier
        addSafeTree(mx + 6.8, mz, (i % 2 === 0) ? 11 : 12, 0.88);
        addSafeShrub(mx - 5.6, 0.22, mz, ang, 1.8, 1.35, 2.6, 0.17, 0.45, 0.18, 'shrubGrass');
      }
    }
  }

  /* =========================================================================
     6) SENAYAN CITY WEST & NORTH SIDE STREETS + SOUTH HANG LEKIR I BOULEVARD
        (Granite sidewalks, black-white kanstin curbs, painted turn arrows,
         lamps, benches, bins, pastel floral beds, & clearance-verified trees!)
     ========================================================================= */
  // A) North Access Road (`z = 4743..4756`, `x = -3434..-3260`): painted turn arrows (proud at 0.314m above 0.302m service road!), raised granite curbs (0.38m), lush trees & lamps
  for (let x = -3426, k = 0; x <= -3270; x += 14.0, k++) {
    // Painted white straight/turn lane arrows along North road carriageway (`z = 4751.2`)
    if (k % 2 === 0) {
      LMK.put(matMarkWhite, box(frame(x, 4751.2, 0), 0, 0, 0.314, 3.6, 0.018, 0.34), fidEnv);
      LMK.put(matMarkWhite, box(frame(x + 1.9, 4751.2, 0.45), 0, 0, 0.314, 0.95, 0.018, 0.32), fidEnv);
      LMK.put(matMarkWhite, box(frame(x + 1.9, 4751.2, -0.45), 0, 0, 0.314, 0.95, 0.018, 0.32), fidEnv);
    }
    // North sidewalk curb & lush dark-green compact street trees bordering Driving Range & The Space (`z = 4743.5`)
    const isBlk = (k % 2) === 0;
    if (x < -3328) {
      LMK.put(isBlk ? matKanstinBlk : matWhiteClean, box(frame(x, 4745.8, 0), 0, 0, PLINTH_EMBED_Y, 13.8, 0.56, 0.28), fidEnv);
      LMK.put(stoneLM, box(frame(x, 4743.8, 0), 0, 0, PLINTH_EMBED_Y, 13.8, 0.52, 3.4), fidEnv);
      addSafeTree(x, 4742.5, k % 3 === 0 ? 3 : 11, 0.90);
      addSafeShrub(x + 3.2, 0.38, 4742.8, 0, 1.9, 1.05, 1.5, 0.16, 0.46, 0.18, 'shrub');
      if (k % 2 === 0) jup.putHeritageLamp(x + 6.5, 4744.8, 0.38, 0, fidEnv);
    }
  }

  // B) West Curved Service & Access Road (`x = -3482..-3444, z = 4764..4932`, `SAT-SC-02`):
  //    Clean raised granite sidewalk (yTop=0.38m) along West mall edge, black-white kanstin curbs, speed bumps (0.305m), lamps & compact trees!
  const westRoadEdge = [
    [-3441.5, 4774.0], [-3446.0, 4796.0], [-3448.5, 4818.0], [-3456.0, 4842.0],
    [-3466.5, 4862.0], [-3458.5, 4882.0], [-3457.5, 4904.0], [-3454.5, 4924.0],
  ];
  for (let i = 0; i < westRoadEdge.length - 1; i++) {
    const [ax, az] = westRoadEdge[i], [bx, bz] = westRoadEdge[i + 1];
    const len = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bz - az, bx - ax);
    const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
    // West verge outer curb + lush tropical hedge & compact Ketapang Kencana (`sp=11`, zero wide trembesi!)
    const fW = frame(mx - 4.2, mz, ang);
    if (!roadIdx || roadIdx.minGroundEdgeClearance(mx - 4.2, mz) >= 0.75) {
      LMK.put(i % 2 === 0 ? matKanstinBlk : matWhiteClean, box(fW, 0, 0, PLINTH_EMBED_Y, len, 0.56, 0.26), fidEnv);
      LMK.put(stoneLM, box(fW, 0, -1.6, PLINTH_EMBED_Y, len, 0.52, 2.8), fidEnv);
      addSafeTree(mx - 6.4, mz, i % 3 === 0 ? 3 : 11, 0.88);
      addSafeShrub(mx - 5.4, 0.38, mz, ang, 1.8, 1.15, 2.4, 0.16, 0.46, 0.18, 'shrub');
      if (i % 2 === 0) jup.putHeritageLamp(mx - 5.0, mz, 0.38, ang, fidEnv);
    }
    // Yellow-black safety speed bumps cleanly proud on 0.302m service road near West gatehouse & curved ramp exit
    if (i === 3 || i === 6) {
      for (let s = -2; s <= 2; s++) {
        LMK.put(s % 2 === 0 ? matDkiYellow : matKanstinBlk, box(frame(mx, mz, ang + Math.PI * 0.5), s * 0.85, 0, 0.302, 0.82, 0.08, 0.55), fidEnv);
      }
    }
  }
  // West South-Corner Landscaped Triangular Pocket Garden (`-3460, 4928`, between west lane & Simprug Golf II!)
  if (!roadIdx || roadIdx.minGroundEdgeClearance(-3464.0, 4926.0) >= 2.0) {
    jup.putFloralParterreBed(-3465.0, 4926.0, 0.34, 9.5, 4.2, { fid: fidEnv });
    addSafeTree(-3468.5, 4926.5, 11, 0.86);
  }

  // C) South Jl. Simprug Golf II South Verge & Jl. Terusan Hang Lekir I Boulevard Frontage
  //    (Raised continuous granite sidewalk yTop=0.38m, yellow tactile strip 0.39m, kanstin curb 0.42m, benches, bins, lamps, & lush beds!)
  for (let x = -3496, k = 0; x <= -3280; x += 12.0, k++) {
    const zWalk = 4976.5;
    if (roadIdx && roadIdx.minGroundEdgeClearance(x, zWalk) < 0.70) continue;
    const fSw = frame(x, zWalk, 0);
    LMK.put(stoneLM, box(fSw, 0, 0, PLINTH_EMBED_Y, 12.0, 0.53, 4.6), fidEnv);
    LMK.put(k % 2 === 0 ? matKanstinBlk : matWhiteClean, box(fSw, 0, -2.32, PLINTH_EMBED_Y, 12.0, 0.57, 0.28), fidEnv);
    LMK.put(matDkiYellow, box(fSw, 0, -1.65, 0.385, 11.8, 0.025, 0.30), fidEnv);
    // Compact Jakarta boulevard trees (`ketapang_tier` & `palem`), lush low hedges & pastel floral pockets
    if (Math.abs(x + 3347) > 12) { // clear of SPBU 34.102.06 north service driveway
      addSafeTree(x, zWalk + 1.2, k % 3 === 0 ? 3 : 11, 0.90);
      addSafeShrub(x + 3.0, 0.40, zWalk + 1.4, 0, 1.65, 0.82, 1.25, 0.18, 0.48, 0.19, 'shrub');
      if (k % 3 === 1) {
        addSafeShrub(x - 2.6, 0.40, zWalk + 1.4, 0, 1.20, 0.60, 1.05, 0.88, 0.52, 0.62, 'shrubBloom');
      }
    }
    if (k % 2 === 0) jup.putHeritageLamp(x + 4.8, zWalk - 1.4, 0.38, 0, fidEnv);
    if (k % 3 === 0) jup.putBenchAndBins(x - 2.2, zWalk + 0.6, 0, 0.38, fidEnv);
  }
  // Enriched BINUS JWC & Pintar Campus north-facing garden buffer, pedestrian terrace & parked campus cars (`x = -3448..-3362, z = 4981..5004`, `step_71_shot_2`!)
  {
    const matCampCar1 = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x222830, roughness: 0.28, metalness: 0.56 }), 'sczCc1', { scale: 0.32, wetK: 0.12 });
    const matCampCar2 = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd6dbe0, roughness: 0.30, metalness: 0.44 }), 'sczCc2', { scale: 0.32, wetK: 0.12 });
    for (let gx = -3444.0, gi = 0; gx <= -3366.0; gx += 7.8, gi++) {
      if (Math.abs(gx + 3369.0) < 4.5) continue; // clear of w675242237 driveway mouth!
      if (!roadIdx || roadIdx.minGroundEdgeClearance(gx, 4983.5) >= 1.2) {
        LMK.put(matAndesite, box(frame(gx, 4983.5, 0), 0, 0, PLINTH_EMBED_Y, 6.2, 0.62, 2.2), fidEnv);
        LMK.put(matHedge,    box(frame(gx, 4983.5, 0), 0, 0, 0.44, 5.6, 0.22, 1.65), fidEnv);
        addSafeShrub(gx, 0.60, 4983.5, 0, 2.8, 0.96, 1.75, 0.18, 0.50, 0.19, gi % 2 === 0 ? 'shrubPalm' : 'shrub');
        if (gi % 2 === 1) addSafeShrub(gx + 1.2, 0.70, 4983.5, gi, 1.15, 0.60, 1.15, 0.90, 0.48, 0.56, 'shrubBloom');
        if (gi % 2 === 0) addSafeTree(gx, 4986.2, gi % 4 === 0 ? 3 : 11, 0.86);
      }
      // Campus lot parked vehicles cleanly inside BINUS / Pintar apron (`z = 4994..5001`)
      if (gx >= -3414.0 && gx <= -3378.0 && (!roadIdx || roadIdx.minGroundEdgeClearance(gx, 4996.5) >= 1.6)) {
        const fcC = frame(gx, 4996.5, Math.PI * 0.5);
        const cmC = gi % 2 === 0 ? matCampCar1 : matCampCar2;
        LMK.put(matDarkCharc, box(fcC, 0, 0, 0.24, 4.3, 0.40, 1.75), fidEnv);
        LMK.put(cmC,          box(fcC, 0, 0, 0.52, 4.2, 0.52, 1.72), fidEnv);
        LMK.put(cmC,          box(fcC, -0.2, 0, 1.02, 2.2, 0.46, 1.50), fidEnv);
      }
    }
    // Lush tropical corner urban grove east of SPBU / Pintar Campus (`x = -3322..-3284, z = 4984..5016`, verified Satellite `step_49_shot_1`!)
    const spbuGrovePts = [
      [-3318.0, 4986.5, 11], [-3306.0, 4987.5, 3], [-3294.0, 4990.0, 11],
      [-3312.0, 4998.0, 11], [-3298.0, 5000.5, 11], [-3286.5, 5002.0, 3],
      [-3308.0, 5011.0, 3],  [-3292.0, 5012.5, 11],
    ];
    for (let gi = 0; gi < spbuGrovePts.length; gi++) {
      const [txG, tzG, spG] = spbuGrovePts[gi];
      if (roadIdx && roadIdx.minGroundEdgeClearance(txG, tzG) < 1.6) continue;
      addSafeTree(txG, tzG, spG, 0.90);
      addSafeShrub(txG, 0.24, tzG, gi * 0.7, 2.8, 1.05, 2.8, 0.18, 0.50, 0.19, gi % 2 === 0 ? 'shrubPalm' : 'shrub');
      if (gi % 2 === 1) addSafeShrub(txG + 1.4, 0.34, tzG - 0.8, gi, 1.35, 0.65, 1.35, 0.90, 0.46, 0.56, 'shrubBloom');
    }
  }
  // Campus perimeter fence & Pos Satpam along Jl. Terusan Hang Lekir I fronting BINUS JWC & Universitas Moestopo (`z = 5036`)
  jup.putCompoundFenceSegment(-3501.0, 5036.0, -3441.0, 5036.0, {
    pierMat: matCream, railMat: matDarkCharc, pierSpacing: 5.5, fenceH: 1.95, gateGapCenter: -8.0, gateGapW: 8.5, fid: fidEnv,
  });
  jup.putCompoundFenceSegment(-3432.0, 5036.0, -3376.0, 5036.0, {
    pierMat: matSilverAcp, railMat: matPintarBlue, pierSpacing: 5.5, fenceH: 1.95, gateGapCenter: 10.0, gateGapW: 9.0, fid: fidEnv,
  });
  // Guard kiosks (`Pos Satpam`) at Moestopo & BINUS JWC south gates (verified clear of driveways!)
  if (!roadIdx || roadIdx.minGroundEdgeClearance(-3475.5, 5034.5) >= 1.2) {
    jup.putParkirGateAndMotoShelter(-3475.5, 5034.5, 0, { withMotoShelter: false, fid: fidEnv });
  }
  if (!roadIdx || roadIdx.minGroundEdgeClearance(-3402.0, 5034.5) >= 1.2) {
    jup.putParkirGateAndMotoShelter(-3402.0, 5034.5, 0, { withMotoShelter: false, fid: fidEnv });
  }
  // Jl. Terusan Hang Lekir I south sidewalk & pastel floral planters fronting the culinary/office row (`z = 5054.5`)
  for (let x = -3456, k = 0; x <= -3298; x += 14.0, k++) {
    if (roadIdx && roadIdx.minGroundEdgeClearance(x, 5054.5) < 0.70) continue;
    const fHl = frame(x, 5054.5, 0);
    LMK.put(stoneLM, box(fHl, 0, 0, PLINTH_EMBED_Y, 13.8, 0.34, 3.6), fidEnv);
    LMK.put(k % 2 === 0 ? matKanstinBlk : matWhiteClean, box(fHl, 0, -1.82, PLINTH_EMBED_Y, 13.8, 0.38, 0.26), fidEnv);
    addSafeTree(x, 5056.0, k % 2 === 0 ? 11 : 3, 0.86);
    if (k % 2 === 1) jup.putHeritageLamp(x + 4.5, 5053.6, 0.19, 0, fidEnv);
  }
}
