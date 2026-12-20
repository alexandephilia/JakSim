import * as THREE from 'three';
import { registerParcelExclusion } from '../arch/parcel-ledger.js';
import { mkOfficialLogoMat, mkCutoutWordmarkMat, mountLogoOnFrame } from './official-logos.js';
import { put3DText } from './text-3d.js';
import { putProfiledHipRoof } from './tectonic-grammar.js';
import { halfPlane } from './perwira-canal-bank.js';

/**
 * Curated real-world architecture metadata for Kompleks Kementerian Luar Negeri RI (Kemlu RI)
 * & Gedung Pancasila (Jl. Taman Pejambon No. 6–9, Jakarta Pusat).
 *
 * Verified via OSM canonical footprints, Google Maps Satellite (2026), Street View (May 2025),
 * and compound Photo Spheres (`docs/research/kemenlu-gedung-pancasila.md`).
 * All 11 compound footprints carry `own: true` so ZERO generic procedural boxes survive inside
 * the Kemlu RI perimeter fence.
 */
export const KEMENLU_CURATION = {
  w1201802725: { n: 'Gedung Pancasila · Kementerian Luar Negeri RI (1830)', h: 12.8, st: 3, t: 'government_office', own: true, note: 'Gedung Pancasila (1830, Ir. J. Tromp, Cagar Budaya): istana Neoklasik Indies Empire ber-portiko 6 kolom Doria putih beralur, atap teras datar berparapet persegi dengan Garuda Pancasila & huruf 3D emas GEDUNG PANCASILA, 3 pintu ganda Prancis, 2 meriam antik, & atap limasan genteng terakota ber-2 kupola bubungan (Satelit 2026 & Photo Sphere).' },
  w494607321:  { n: 'Kementerian Luar Negeri RI · Gedung Tower Utama (1975)', h: 38.5, st: 3, t: 'government_office', own: true, note: 'Gedung Utama Kementerian Luar Negeri RI (Perentjana Djaja 1975 / Parama Loka 1990, Jl. Taman Pejambon No. 6): massa bertingkat 4 elevasi (menara utama 11 lantai 38,5 m ber-atap beton krem 5-bentang, sayap barat daya 6 lantai 22,5 m, dek tepi sungai 16,5 m ber-helipad bundar H, sayap utara KSIA Aspasaf 3-4 lantai 14,5 m ber-kanopi marun & deretan HVAC, serta podium porte-cochere kolom baja tahan karat & plafon kisi kayu).' },
  w122152068:  { n: 'Kementerian Luar Negeri RI · Gedung Pelayanan Terpadu', h: 13.5, st: 3, t: 'government_office', own: true, note: 'Gedung Pelayanan Terpadu & Konsuler Kemenlu RI: blok 3-4 lantai putih modernis ber-pita kaca perunggu, fasad dasar menyudut putih & pilar batu hitam, kanopi kantilever berplafon kayu PELAYANAN TERPADU, serta atap datar krem bertulang tengah.' },
  w122152151:  { n: 'Kementerian Luar Negeri RI · Gedung Roeslan Abdulgani (BSKLN)', h: 24.5, st: 3, t: 'government_office', own: true, note: 'Gedung Roeslan Abdulgani / Badan Strategi Kebijakan Luar Negeri Kemenlu RI: gedung 6-7 lantai putih ber-arkade lengkung setengah lingkaran di lantai dasar, kanopi sabuk horizontal, sirip vertikal beton putih menonjol membingkai jendela persegi gelap, & atap krem beralur memanjang.' },
  r7319360:    { n: 'Kementerian Luar Negeri RI · Gedung Garuda', h: 10.2, st: 3, t: 'government_office', own: true, note: 'Gedung Garuda Kemenlu RI: paviliun cagar budaya berdenah halaman dalam terbuka (skylight tengah persegi), atap limasan genteng abu-sabak gelap 4 sisi, dinding putih, teritis lengkung marun, & portiko masuk barat laut.' },
  w1215072311: { n: 'Kantin Diplomasi · Kemenlu RI', h: 11.4, st: 3, t: 'government_office', own: true, note: 'Kantin Diplomasi Kemenlu RI sisi timur laut: paviliun berdinding batu sabak abu & kaca luas, lisplang putih kantilever lebar, atap piramida curam 4 sisi abu-krem terang, & monumen papan nama diagonal marmer-granit.' },
  w504920270:  { n: 'Paviliun Penghubung Selatan Gedung Pancasila · Kemenlu RI', h: 6.2, st: 3, t: 'government_office', own: true, note: 'Paviliun penghubung kolonial 1 lantai berdinding putih-krem & atap limasan genteng terakota di sisi selatan Gedung Pancasila (Satelit 2026).' },
  w504920271:  { n: 'Masjid Nurul Iman & Paviliun Halaman · Kemenlu RI', h: 7.2, st: 3, t: 'mosque', own: true, note: 'Masjid Nurul Iman & paviliun ibadah 2 lantai berdinding putih-krem ber-bukaan lengkung & atap datar krem bertingkat di antara Gedung Pancasila dan Gedung Pelayanan Terpadu (Satelit 2026).' },
  ov_e3f5213e3e: { n: 'Paviliun Tepi Sungai Kemenlu RI (Biro SDM / UKPBJ)', h: 8.2, st: 3, t: 'government_office', own: true, note: 'Paviliun penunjang 2 lantai berdinding putih-krem & atap limasan krem-abu di sisi tenggara Gedung Utama tepi tikungan Kali Ciliwung (Satelit 2026).' },
  ov_b3aaed74cb: { n: 'Paviliun Lapangan Tenis Kemenlu RI', h: 4.8, st: 3, t: 'service', own: true, note: 'Paviliun terbuka 1 lantai berkolom putih & atap limasan genteng terakota di tepi selatan Lapangan Tenis Kemenlu RI (Satelit 2026).' },
  w492893382:  { n: 'Gardu Listrik & Fasilitas Penunjang Kemenlu RI', h: 4.6, st: 3, t: 'service', own: true, note: 'Bangunan gardu listrik & utilitas 1 lantai berdinding krem ber-kisi ventilasi gelap & atap limasan abu gelap di sudut selatan kompleks Kemenlu RI.' },
};

/* ---- Tower Utama exact local orthogonal basis (aligned to OSM w494607321 dominant walls!) ---- */
const _NE_L = Math.hypot(37.5, -58.5);
export const KEMENLU_NE = [37.5 / _NE_L, -58.5 / _NE_L]; // +u = NE parallel to Jl. Taman Pejambon
export const KEMENLU_SE = [-KEMENLU_NE[1], KEMENLU_NE[0]]; // +v = SE toward Kali Ciliwung
export const KEMENLU_ORIGIN = [710.0, -1036.0];
export const KEMENLU_NE_YAW = Math.atan2(KEMENLU_NE[1], KEMENLU_NE[0]);

function clipUV(ring, u0, u1, v0, v1) {
  const [ox, oz] = KEMENLU_ORIGIN;
  const [nx, nz] = KEMENLU_NE;
  const [sx, sz] = KEMENLU_SE;
  const getU = p => (p[0] - ox) * nx + (p[1] - oz) * nz;
  const getV = p => (p[0] - ox) * sx + (p[1] - oz) * sz;
  let r = halfPlane(ring, p => getU(p) - u0);
  if (r.length < 3) return [];
  r = halfPlane(r, p => u1 - getU(p));
  if (r.length < 3) return [];
  r = halfPlane(r, p => getV(p) - v0);
  if (r.length < 3) return [];
  r = halfPlane(r, p => v1 - getV(p));
  if (r.length < 3) return [];
  // Deduplicate closing vertex if within 0.05m
  if (r.length > 2 && Math.hypot(r[0][0] - r[r.length - 1][0], r[0][1] - r[r.length - 1][1]) < 0.05) r.pop();
  return r.length >= 3 ? r : [];
}

/**
 * Partition OSM `w494607321` into its real-world stepped height wings (verified against 2026 Satellite).
 * Lower wings tuck 0.24 m inward from taller neighbor cut lines to eliminate coplanar z-fighting while
 * dark glazed vertical expansion links bridge the crisp shadow reveal cleanly.
 */
export function partitionTowerUtama(ring) {
  return {
    mainCore:  { ring: clipUV(ring,   5.0,  35.0,   3.6,  31.5), h: 38.5 },
    swWing:    { ring: clipUV(ring, -75.0,   4.76,  3.6,  22.6), h: 22.5 },
    seHelipad: { ring: clipUV(ring,  -5.0,  35.0,  31.74, 50.0), h: 16.5 },
    seMidStep: { ring: clipUV(ring,  -5.0,   4.76, 22.84, 31.5), h: 16.5 },
    nwWing:    { ring: clipUV(ring,   5.0,  50.0, -45.0,   3.36), h: 14.5 },
    swPodium:  { ring: clipUV(ring, -50.0,   4.76,-10.0,   3.36), h: 11.5 },
  };
}

/**
 * Emit 6-scale reconstruction of Kompleks Kementerian Luar Negeri RI & Gedung Pancasila:
 *  - All 11 curated buildings (multi-tier stepped Tower Utama, 6-column flat-terrace Gedung Pancasila,
 *    ribbed-roof Pelayanan Terpadu, arched/vertical-fin Roeslan Abdulgani, hollow-courtyard slate-roof
 *    Gedung Garuda, steep grey-beige pyramid Kantin Diplomasi, plus 5 inner pavilions/annexes).
 *  - Road-aligned Jl. Taman Pejambon dark-green/gold-finial perimeter fence, white-pillared North & SW
 *    gates, Pos Satpam, and parallel dark-slate ministry monument wall.
 *  - Continuous North Asphalt Parking Lot, conblock building plazas, black-and-white curbed ceremonial
 *    lawn, white-rimmed twin reflecting pools with fountain jets, brown-tiled central Sang Saka pad,
 *    12 slender white diplomatic flagpoles on square pedestals, skeletal globe sculpture, green/red
 *    Lapangan Tenis, and tree-clearance-verified tropical campus vegetation.
 */
export function buildKemenluPrecinct(ctx, deps) {
  const {
    FT, LMK, ORN, REC, TEC, addDet, archSolidPBR, areaR, box, centroid, cyl, ext, frame,
    goldM, inRing, lbGlow, obbOf, orient, pts2, smartTerracottaRoof, spotClear, treeSpotClear,
    nearZoneRoad, inZoneWater, parkCars, mats,
  } = deps;

  const {
    matIvoryStone, matWarmSand, matTravertine, matColWhite, matGranitePl, matGraniteLt,
    matAluSilver, matAluDark, matForestIron, matBurgundy, matTerraRoof, matTerraRidge,
    matKkpNavy, matTeakWood, matHeliYellow, matLawnRich, matAsphaltLot, matFlagRed,
    matPoolAqua, matDipGlass, matPertBlue, matAgamaGrn,
    mat3dGld, mat3dWht,
  } = mats;

  // Precinct-specific PBR materials via archSolidPBR (ZERO new literal patch() keys!)
  const matCreamRoof   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd4cec0, roughness: 0.78, metalness: 0.04 }), 'kmCrmRf',  { scale: 0.42, wetK: 0.24 });
  const matCreamRib    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe2ddd0, roughness: 0.68, metalness: 0.05 }), 'kmCrmRb',  { scale: 0.36, wetK: 0.20 });
  const matHeliDeck    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8d939a, roughness: 0.82, metalness: 0.05 }), 'kmHeliDk', { scale: 0.46, wetK: 0.26 });
  const matSlateRoof   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3e444d, roughness: 0.62, metalness: 0.08, side: THREE.DoubleSide }), 'kmSltRf', { scale: 0.36, wetK: 0.22 });
  const matKantinRoof  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xa2a096, roughness: 0.64, metalness: 0.08, side: THREE.DoubleSide }), 'kmKntRf', { scale: 0.36, wetK: 0.20 });
  const matMarbleWht   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xedeae2, roughness: 0.44, metalness: 0.05 }), 'kmMrblW',  { scale: 0.34, wetK: 0.18 });
  const matBrownTile   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x7c5842, roughness: 0.66, metalness: 0.04 }), 'kmBrnTl',  { scale: 0.40, wetK: 0.24 });
  const matMaroonAwn   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x6d2027, roughness: 0.52, metalness: 0.08 }), 'kmMrnAw',  { scale: 0.36, wetK: 0.18 });
  const matSlateWall   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x323740, roughness: 0.62, metalness: 0.10 }), 'kmSltWl',  { scale: 0.38, wetK: 0.22 });
  const matChromeSteel = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd6dee6, roughness: 0.20, metalness: 0.80 }), 'kmChrm',   { scale: 0.30, wetK: 0.12 });
  const matTennisGreen = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2d6b4a, roughness: 0.78, metalness: 0.02 }), 'kmTnsGr',  { scale: 0.44, wetK: 0.20 });
  const matTennisRed   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9c4632, roughness: 0.76, metalness: 0.02 }), 'kmTnsRd',  { scale: 0.44, wetK: 0.20 });
  const matConblock    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xbab6ae, roughness: 0.78, metalness: 0.04 }), 'kmCnblk',  { scale: 0.42, wetK: 0.24 });
  const matHedgeGrn    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x27582a, roughness: 0.84, metalness: 0.02 }), 'kmHdgGr',  { scale: 0.46, wetK: 0.18 });
  const matWaterPlume  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xcbe8f4, roughness: 0.26, metalness: 0.08 }), 'kmPlume',  { scale: 0.32, wetK: 0.10 });
  const matCreamPavRf  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc2b8a4, roughness: 0.62, metalness: 0.05, side: THREE.DoubleSide }), 'kmPavRf', { scale: 0.36, wetK: 0.22 });

  const roads = ctx.roadIntel;
  const roadFree = (x, z, pad = 0.65) => {
    if (roads && roads.minGroundEdgeClearance(x, z, { driveOnly: true, maxDist: 22 }) < pad) return false;
    return !nearZoneRoad(x, z, pad);
  };
  const obbClearOfRoad = (cx, cz, yaw, w, d, pad = 0.45) => {
    const f = frame(cx, cz, yaw);
    for (const su of [-0.48, 0, 0.48]) {
      for (const sv of [-0.48, 0, 0.48]) {
        const [px, pz] = f.P(su * w, sv * d);
        if (!roadFree(px, pz, pad) || inZoneWater(px, pz, 0.8)) return false;
      }
    }
    return true;
  };
  const putCutoutSign = (frSign, du, dv, yC, w, h, text, opts, label) => {
    if (typeof document === 'undefined') return;
    const sMat = mkCutoutWordmarkMat(ctx, text, opts);
    mountLogoOnFrame(ctx, frSign, du, dv, yC, w, h, 0, sMat, { label });
  };
  const putBadgeSign = (frSign, du, dv, yC, w, h, logoId, opts, label) => {
    if (typeof document === 'undefined') return;
    const sMat = mkOfficialLogoMat(ctx, logoId, opts);
    mountLogoOnFrame(ctx, frSign, du, dv, yC, w, h, 0, sMat, { label });
  };

  // Register sterile parcel exclusion OBBs covering the entire Kemlu RI compound & Jl. Taman Pejambon frontage
  // so generic street-furniture.js never injects stray bins, warungs, or generic signs into our surveyed campus.
  registerParcelExclusion(ctx, 682, -1028, 126, 72, KEMENLU_NE_YAW, 'kemenlu_main_campus');
  registerParcelExclusion(ctx, 646, -942, 66, 48, KEMENLU_NE_YAW, 'kemenlu_south_wing');
  registerParcelExclusion(ctx, 766, -1085, 58, 52, KEMENLU_NE_YAW, 'kemenlu_north_tennis_kantin');

  /* ---- Helper: Structured light-cream longitudinal bay roof (matches 2026 Satellite 1:1!) ---- */
  const emitRibbedCreamRoof = (ring, yRoof, fid, opts = {}) => {
    const {
      parapetH = 1.25,
      parapetT = 0.48,
      nRibs = 5,
      withPenthouse = false,
      penthouseH = 2.0,
      withAntennas = false,
      withHvacRows = false,
      withSpine = false,
      matDeck = matCreamRoof,
    } = opts;

    TEC.roofAssembly(ring, yRoof, fid, {
      kind: 'flat_parapet',
      matParapet: matColWhite,
      matCoping: matIvoryStone,
      matDeck,
      matMech: matAluDark,
      matLouver: matAluSilver,
      parapetH,
      parapetT,
      withPenthouse,
      penthouseH,
      withAntennas,
    });

    // Wall-aligned raised structural bay ribs & clean rooftop equipment (strictly verified inside ring!)
    const [rcx, rcz] = centroid(ring);
    const wAng = TEC.dominantWallAngle(ring);
    const rf = frame(rcx, rcz, wAng);
    const uv = ring.map(([x, z]) => [(x - rcx) * rf.u[0] + (z - rcz) * rf.u[1], (x - rcx) * rf.v[0] + (z - rcz) * rf.v[1]]);
    const u0 = Math.min(...uv.map(p => p[0])), u1 = Math.max(...uv.map(p => p[0]));
    const v0 = Math.min(...uv.map(p => p[1])), v1 = Math.max(...uv.map(p => p[1]));
    const L = u1 - u0, W = v1 - v0;
    const insideAll = (cu, cv, bw, bd) => {
      for (const su of [-0.52, 0.52]) for (const sv of [-0.52, 0.52]) {
        const [px, pz] = rf.P(cu + su * bw, cv + sv * bd);
        if (!inRing(px, pz, ring)) return false;
      }
      return true;
    };

    if (withSpine && L > 12 && W > 8) {
      const spL = L * 0.78, spW = Math.min(3.4, W * 0.26);
      const cu = (u0 + u1) * 0.5, cv = (v0 + v1) * 0.5;
      if (insideAll(cu, cv, spL + 1.2, spW + 1.2)) {
        LMK.put(matCreamRib, box(rf, cu, cv, yRoof + 0.04, spL, 0.85, spW), fid);
        LMK.put(matColWhite, box(rf, cu, cv, yRoof + 0.89, spL + 0.22, 0.14, spW + 0.22), fid);
      }
    } else if (nRibs >= 2 && L > 10 && W > 7) {
      // Longitudinal standing-seam bay ribs across the light-cream concrete roof
      for (let i = 0; i < nRibs; i++) {
        const t = (i + 0.5) / nRibs;
        const cv = v0 + 1.4 + t * Math.max(1, W - 2.8);
        const ribL = Math.max(4, L - 3.6);
        const cu = (u0 + u1) * 0.5;
        // Subdivide long ribs across concave wings so every segment sits 100% inside the ring
        const nSub = Math.max(1, Math.round(ribL / 10));
        const subL = ribL / nSub;
        for (let s = 0; s < nSub; s++) {
          const su = cu - ribL * 0.5 + (s + 0.5) * subL;
          if (insideAll(su, cv, subL, 1.2)) {
            LMK.put(matCreamRib, box(rf, su, cv, yRoof + 0.04, subL - 0.18, 0.22, 0.36), fid);
          }
        }
      }
    }

    if (withHvacRows && L > 14 && W > 10) {
      // Two neat rows of white/silver rooftop chiller/HVAC units (observed on NW KSIA wing in 2026 Satellite)
      for (const rv of [-0.22, 0.22]) {
        const cv = (v0 + v1) * 0.5 + rv * W;
        for (let k = -2; k <= 2; k++) {
          const cu = (u0 + u1) * 0.5 + k * 4.4;
          if (!insideAll(cu, cv, 3.2, 2.6)) continue;
          LMK.put(matGraniteLt, box(rf, cu, cv, yRoof + 0.04, 2.4, 0.22, 1.55), fid);
          LMK.put(matColWhite,  box(rf, cu, cv, yRoof + 0.26, 2.1, 0.92, 1.32), fid);
          LMK.put(matAluDark,   box(rf, cu, cv, yRoof + 1.18, 1.7, 0.08, 0.95), fid);
        }
      }
    }
  };

  /* ---- Helper: Architectural vertical shadow reveals on narrow shear end-walls (kills flat plastic look!) ---- */
  const emitShearEndReveals = (ring, y0, y1, fid, maxL = 16.5) => {
    const bodyH = Math.max(1.0, y1 - y0 - 0.5);
    for (const e of TEC.polyEdges(ring, 5.0)) {
      if (e.l > maxL) continue;
      // Only articulate substantial end-walls (>= 7.5 m)
      if (e.l < 7.5) continue;
      const os = e.outS;
      // Twin projecting precast pilaster framing ribs + dark recessed vertical expansion slots
      const nSlots = e.l >= 12 ? 3 : 2;
      for (let k = 1; k <= nSlots; k++) {
        const u = (k / (nSlots + 1)) * e.l;
        LMK.put(matAluDark,    box(e.fr, u, os * 0.18, y0 + 0.2, 0.22, bodyH, 0.14), fid);
        LMK.put(matIvoryStone, box(e.fr, u - 0.34, os * 0.22, y0 + 0.2, 0.34, bodyH, 0.24), fid);
        LMK.put(matIvoryStone, box(e.fr, u + 0.34, os * 0.22, y0 + 0.2, 0.34, bodyH, 0.24), fid);
      }
      // Subtle horizontal shadow-reveal stringcourses at every 2nd floor
      for (let y = y0 + 3.4; y < y1 - 1.2; y += 6.7) {
        LMK.put(matIvoryStone, box(e.fr, e.l * 0.5, os * 0.21, y, e.l - 0.8, 0.22, 0.18), fid);
      }
    }
  };

  /* ============================================================================
     PART 1: ALL 11 BESPOKE KEMLU RI COMPOUND BUILDINGS (ZERO GENERIC BOXES!)
     ============================================================================ */

  /* 1) w1201802725: GEDUNG PANCASILA (1830, Ir. J. Tromp — Indies Empire Heritage Palace)
        Verified via 2026 Satellite & Mar 2020 / May 2025 Photo Sphere:
        - 6 fluted white Greek Doric columns (wider central bay), NOT 8!
        - FLAT white concrete portico roof terrace with RAISED RECTANGULAR CENTRAL PARAPET
          (NOT a triangular gable!), bearing gold Garuda Pancasila + gold 3D "GEDUNG PANCASILA".
        - 3 white multi-pane French double doors, 3 hanging black wrought-iron chandeliers, 2 black cannons.
        - Warm terracotta hipped roof with 2 small round white/grey ridge cupolas/ventilators. */
  addDet('w1201802725', ({ fid, ring }) => {
    const podH = 1.35, bodyH = 9.05;
    // Stepped classical marble & limestone podium grounded to -0.15 m
    LMK.put(matGraniteLt, ext([TEC.offsetRing(ring, 0.72)], -0.15, podH * 0.48), fid);
    LMK.put(matMarbleWht, ext([TEC.offsetRing(ring, 0.36)], podH * 0.48, podH), fid);
    // Main Indies Empire crisp white stucco palace volume
    LMK.put(matColWhite,  ext([TEC.offsetRing(ring, -0.32)], podH, podH + bodyH), fid);
    // Moulded classical entablature, frieze & projecting dentil cornice
    LMK.put(matColWhite,   ext([TEC.offsetRing(ring, 0.28)], podH + bodyH - 0.85, podH + bodyH + 0.12), fid);
    LMK.put(matTravertine, ext([TEC.offsetRing(ring, 0.44)], podH + bodyH + 0.12, podH + bodyH + 0.42), fid);

    // Grand Front NW Ceremonial Portico facing Jl. Taman Pejambon (e4: (651.5,-1017.5)->(668.5,-1044.5))
    const eFront = TEC.pickEdge(ring, -1, -0.35, 12);
    if (eFront) {
      const pFr = frame(eFront.mx, eFront.mz, Math.atan2(eFront.nx, eFront.nz)); // +u points OUTWARD NW!
      const pW = Math.min(20.0, eFront.l * 0.64);
      const pD = 5.4;
      // Marble portico terrace floor + 4 wide ceremonial front steps + flanking rose planters
      LMK.put(matMarbleWht, box(pFr, pD * 0.5, 0, -0.15, pD + 0.5, podH + 0.15, pW + 1.0), fid);
      for (let st = 0; st < 4; st++) {
        LMK.put(matGraniteLt, box(pFr, pD + 0.28 + st * 0.44, 0, -0.15, 0.48, (podH + 0.15) * (1 - st / 4), pW - 3.6 + st * 0.25), fid);
      }
      for (const sv of [-1, 1]) {
        LMK.put(matMarbleWht, box(pFr, pD + 0.65, sv * (pW * 0.44), -0.15, 1.45, 0.82, 2.6), fid);
        LMK.put(matHedgeGrn,  box(pFr, pD + 0.65, sv * (pW * 0.44),  0.66, 1.15, 0.45, 2.2), fid);
      }

      // 6 Tall White Fluted Greek Doric Columns (authentic wider central ceremonial bay!)
      const colSpan = pW * 0.44;
      const colV = [-colSpan, -colSpan * 0.62, -colSpan * 0.24, colSpan * 0.24, colSpan * 0.62, colSpan];
      for (const dv of colV) {
        const [qx, qz] = pFr.P(pD - 0.55, dv);
        ORN.col(qx, qz, podH, bodyH - 1.15, 0.38, 'doric', fid, matColWhite, pFr.ry);
        // Dark rainwater scupper bracket in frieze aligned above each column
        LMK.put(matAluDark, box(pFr, pD + 0.18, dv, podH + bodyH - 0.62, 0.24, 0.22, 0.18), fid);
      }

      // FLAT White Concrete Portico Roof Terrace + Projecting Cornice + Raised Rectangular Central Parapet (VERIFIED!)
      const yEnt = podH + bodyH - 1.15;
      LMK.put(matColWhite,   box(pFr, pD * 0.48, 0, yEnt,        pD + 0.9, 1.12, pW + 1.1), fid);
      LMK.put(matTravertine, box(pFr, pD * 0.48, 0, yEnt + 1.12, pD + 1.25, 0.30, pW + 1.45), fid);
      LMK.put(matCreamRoof,  box(pFr, pD * 0.46, 0, yEnt + 1.42, pD + 0.45, 0.12, pW + 0.45), fid);
      // Side terrace parapets + iconic RAISED CENTRAL RECTANGULAR PARAPET carrying gold Garuda & GEDUNG PANCASILA!
      LMK.put(matColWhite, box(pFr, pD + 0.08, 0, yEnt + 1.42, 0.42, 0.85, pW + 0.85), fid);
      LMK.put(matColWhite, box(pFr, pD + 0.12, 0, yEnt + 1.42, 0.54, 2.25, 11.4), fid);
      LMK.put(matTravertine, box(pFr, pD + 0.12, 0, yEnt + 3.67, 0.72, 0.22, 11.8), fid);
      // Sculptural Garuda Pancasila emblem centered above crisp 3D gold "GEDUNG PANCASILA"
      const signFr = frame(...pFr.P(pD + 0.42, 0), Math.atan2(-eFront.nx, eFront.nz));
      putBadgeSign(signFr, 0, 0.03, yEnt + 2.86, 1.38, 1.38, 'garuda-pancasila', {
        mode: 'cutout', wPx: 512, hPx: 512,
      }, 'Pancasila_Garuda');
      const [gxT, gzT] = pFr.P(pD + 0.42, 0);
      put3DText(LMK, mat3dGld, 'GEDUNG PANCASILA', gxT, yEnt + 1.66, gzT, eFront.nx, eFront.nz, 0.56, 0.11, fid, 0.16, 0.05);

      // Inside Portico Colonnade: 3 white multi-pane French double doors + 3 hanging black chandeliers + 2 antique cannons
      for (const dv of [-4.6, 0, 4.6]) {
        LMK.put(matColWhite, box(pFr, 0.08, dv, podH,        0.26, 4.35, 2.45), fid);
        LMK.put(matDipGlass, box(pFr, 0.14, dv, podH + 0.15, 0.18, 3.85, 2.05), fid);
        LMK.put(matColWhite, box(pFr, 0.22, dv, podH + 4.35, 0.46, 0.28, 2.75), fid); // cornice lintel
        // Hanging black wrought-iron portico chandelier
        const [chx, chz] = pFr.P(pD * 0.52, dv);
        LMK.put(matAluDark, cyl(chx, chz, yEnt - 1.55, 1.55, 0.03, 0.03, 6), fid);
        LMK.put(lbGlow,     cyl(chx, chz, yEnt - 1.85, 0.34, 0.24, 0.16, 8), fid);
      }
      // 2 Antique black wheeled cannons flanking the center doors
      for (const sv of [-2.4, 2.4]) {
        LMK.put(matAluDark, box(pFr, 1.9, sv, podH + 0.05, 1.55, 0.42, 0.62), fid);
        LMK.put(matAluDark, cyl(...pFr.P(2.25, sv), podH + 0.52, 0.18, 0.14, 0.18, 8), fid);
      }
    }

    // Perimeter Indies Empire Krepyak Louvered Windows & Classical Roof Balustrades
    for (const e of TEC.polyEdges(ring, 8.0)) {
      const nWin = Math.max(3, Math.floor((e.l - 4.0) / 4.2));
      for (let k = 0; k < nWin; k++) {
        const u = 2.4 + (k + 0.5) * ((e.l - 4.8) / nWin);
        ORN.krepyakWin(e.fr, u, e.outS * 0.12, podH + 2.25, 1.45, 3.35, fid, matDipGlass, matColWhite);
      }
      ORN.balustrade(e.fr, 1.5, e.l - 1.5, e.outS * 0.24, podH + bodyH + 0.42, 0.90, fid, matColWhite, true);
    }

    // Authentic Dutch Colonial Hipped Terracotta Roof + 2 White/Grey Ridge Cupolas (VERIFIED in 2026 Satellite!)
    const yRoof = podH + bodyH + 0.38;
    smartTerracottaRoof(ring, yRoof, fid, { matFascia: matColWhite, eaveOut: 1.20, rise: 4.55 });
    const [rcx, rcz] = centroid(ring);
    const rFr = frame(rcx, rcz, TEC.dominantWallAngle(ring));
    for (const du of [-5.2, 5.2]) {
      const [cxC, czC] = rFr.P(du, 0);
      LMK.put(matColWhite,   cyl(cxC, czC, yRoof + 3.65, 1.35, 0.68, 0.72, 10), fid);
      LMK.put(matAluDark,    cyl(cxC, czC, yRoof + 4.05, 0.58, 0.71, 0.71, 10), fid);
      LMK.put(matGraniteLt,  cyl(cxC, czC, yRoof + 4.95, 0.52, 0.10, 0.84, 10), fid);
    }
    if (FT[fid]) FT[fid].top = yRoof + 5.6;
  });

  /* 2) w494607321: GEDUNG TOWER UTAMA KEMENLU RI — 4-TIER STEPPED MODERNIST COMPLEX!
        Replaces the giant uniform 40m flat grey-roofed block with the REAL satellite-verified
        stepped composition: 38.5 m tall core + 22.5 m SW wing + 16.5 m SE helipad terrace +
        14.5 m NW KSIA Aspasaf wing (2 HVAC rows & maroon canopy) + 11.5 m arrival porte-cochere! */
  addDet('w494607321', ({ fid, ring }) => {
    const W = partitionTowerUtama(ring);

    // Tier A: Main High-Rise Tower Core (38.5 m, 11 floors, crisp white ribbons + 5-bay light-cream roof!)
    if (W.mainCore.ring.length >= 3) {
      const rA = TEC.chamferRing(W.mainCore.ring, 0.55);
      const yA = W.mainCore.h - 1.35;
      TEC.ribbonStripWall(rA, 0, yA, fid, {
        matSpandrel: matColWhite, matGlass: matDipGlass, matMullion: matAluDark,
        matPlinth: matSlateWall, matReveal: matIvoryStone,
        floorH: 3.30, spandrelH: 1.54, recess: 0.78, mullionBay: 2.4, plinthH: 3.8,
        endWallMaxL: 11.5, cornerShearW: 1.85,
      });
      emitShearEndReveals(rA, 3.8, yA, fid, 16.0);
      emitRibbedCreamRoof(rA, yA, fid, {
        parapetH: 1.35, parapetT: 0.52, nRibs: 5,
        withPenthouse: true, penthouseH: 2.15, withAntennas: true,
      });
    }

    // Tier B: SW Long Diplomatic Wing (22.5 m, 6 floors directly behind Gedung Pancasila, light-cream ribbed roof!)
    if (W.swWing.ring.length >= 3) {
      const rB = TEC.chamferRing(W.swWing.ring, 0.45);
      const yB = W.swWing.h - 1.25;
      TEC.ribbonStripWall(rB, 0, yB, fid, {
        matSpandrel: matColWhite, matGlass: matDipGlass, matMullion: matAluDark,
        matPlinth: matSlateWall, matReveal: matIvoryStone,
        floorH: 3.30, spandrelH: 1.54, recess: 0.72, mullionBay: 2.5, plinthH: 3.6,
        endWallMaxL: 12.5, cornerShearW: 1.65,
      });
      emitShearEndReveals(rB, 3.6, yB, fid, 19.0);
      emitRibbedCreamRoof(rB, yB, fid, {
        parapetH: 1.20, parapetT: 0.46, nRibs: 4,
        withPenthouse: true, penthouseH: 1.45,
      });
    }

    // Tier C: SE Riverfront Terrace & Circular "H" Helipad Deck (16.5 m, 4-5 floors overlooking Kali Ciliwung!)
    for (const part of [W.seHelipad, W.seMidStep]) {
      if (part.ring.length < 3) continue;
      const rC = part.ring.length <= 6 ? TEC.chamferRing(part.ring, 0.40) : part.ring;
      const yC = part.h - 1.15;
      TEC.ribbonStripWall(rC, 0, yC, fid, {
        matSpandrel: matColWhite, matGlass: matDipGlass, matMullion: matAluDark,
        matPlinth: matSlateWall, matReveal: matIvoryStone,
        floorH: 3.30, spandrelH: 1.50, recess: 0.68, mullionBay: 2.6, plinthH: 3.2,
        endWallMaxL: 10.5, cornerShearW: 1.45,
      });
      TEC.roofAssembly(rC, yC, fid, {
        kind: 'flat_parapet', matParapet: matColWhite, matCoping: matIvoryStone, matDeck: matHeliDeck,
        matMech: matAluDark, matLouver: matAluSilver, parapetH: 1.15, parapetT: 0.46, withPenthouse: false,
      });
    }
    // Paint verified circular "H" helipad cleanly inside the SE riverfront deck (`W.seHelipad`)!
    if (W.seHelipad.ring.length >= 3) {
      const [hcx, hcz] = centroid(W.seHelipad.ring);
      const yHeli = W.seHelipad.h - 1.15 + 0.06;
      const hFr = frame(hcx, hcz, KEMENLU_NE_YAW);
      // Verify 5.2 m radius fits cleanly inside the SE terrace roof
      let fits = true;
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        if (!inRing(hcx + Math.cos(ang) * 5.2, hcz + Math.sin(ang) * 5.2, W.seHelipad.ring)) { fits = false; break; }
      }
      if (fits) {
        LMK.put(matSlateWall,  cyl(hcx, hcz, yHeli,        0.05, 5.1, 5.1, 24), fid);
        LMK.put(matHeliYellow, cyl(hcx, hcz, yHeli + 0.05, 0.03, 4.65, 4.65, 24), fid);
        LMK.put(matSlateWall,  cyl(hcx, hcz, yHeli + 0.08, 0.03, 4.25, 4.25, 24), fid);
        // Bold white "H" inside helipad circle
        LMK.put(matColWhite, box(hFr, -1.35, 0, yHeli + 0.11, 0.62, 0.03, 3.9), fid);
        LMK.put(matColWhite, box(hFr,  1.35, 0, yHeli + 0.11, 0.62, 0.03, 3.9), fid);
        LMK.put(matColWhite, box(hFr,  0,    0, yHeli + 0.11, 2.75, 0.03, 0.62), fid);
      }
    }

    // Tier D: NW Forecourt Wing / Direktorat KSIA Aspasaf (14.5 m, 3-4F, cream ribbed roof + 2 HVAC rows + maroon canopy!)
    if (W.nwWing.ring.length >= 3) {
      const rD = TEC.chamferRing(W.nwWing.ring, 0.45);
      const yD = W.nwWing.h - 1.15;
      TEC.ribbonStripWall(rD, 0, yD, fid, {
        matSpandrel: matColWhite, matGlass: matDipGlass, matMullion: matAluDark,
        matPlinth: matSlateWall, matReveal: matIvoryStone,
        floorH: 3.30, spandrelH: 1.48, recess: 0.68, mullionBay: 2.5, plinthH: 3.2,
        endWallMaxL: 9.5, cornerShearW: 1.40,
      });
      emitRibbedCreamRoof(rD, yD, fid, {
        parapetH: 1.15, parapetT: 0.44, nRibs: 4, withHvacRows: true,
      });
      // Burgundy/maroon curved entrance canopy on NW face overlooking the North Parking Lot (verified Mar 2020 Photo Sphere)
      const eNorth = TEC.pickEdge(rD, -0.84, -0.54, 10) || TEC.pickEdge(rD, -0.5, -0.85, 8);
      if (eNorth) {
        const cf = frame(eNorth.mx, eNorth.mz, Math.atan2(eNorth.nx, eNorth.nz));
        const cw = Math.min(11.0, eNorth.l * 0.65);
        LMK.put(matMaroonAwn, box(cf, 1.5, 0, 3.95, 3.0, 0.56, cw), fid);
        LMK.put(matColWhite,  box(cf, 1.5, 0, 3.84, 3.1, 0.11, cw + 0.2), fid);
        for (const sv of [-cw * 0.40, cw * 0.40]) {
          const [px, pz] = cf.P(2.65, sv);
          if (roadFree(px, pz, 0.20)) LMK.put(matChromeSteel, cyl(px, pz, -0.15, 4.05, 0.16, 0.16, 10), fid);
        }
      }
    }

    // Tier E: SW Arrival Connector Podium (11.5 m, 3F) + Drive-Through Porte-Cochere w/ Stainless Columns, Wood Soffit & Slate Feature Wall!
    if (W.swPodium.ring.length >= 3) {
      const rE = W.swPodium.ring;
      const yE = W.swPodium.h - 1.05;
      // Ground-level lobby & upper 2 white ribbon floors
      TEC.ribbonStripWall(rE, 0, yE, fid, {
        matSpandrel: matColWhite, matGlass: matDipGlass, matMullion: matAluDark,
        matPlinth: matSlateWall, matReveal: matIvoryStone,
        floorH: 3.30, spandrelH: 1.48, recess: 0.66, mullionBay: 2.5, plinthH: 3.9,
        endWallMaxL: 9.0, cornerShearW: 1.25,
      });
      emitRibbedCreamRoof(rE, yE, fid, { parapetH: 1.05, parapetT: 0.42, nRibs: 3 });

      // Iconic Drive-Through Porte-Cochere projecting NW toward Gedung Pancasila arrival loop
      const eLob = TEC.pickEdge(rE, -0.84, -0.54, 14);
      if (eLob) {
        const pf = frame(eLob.mx, eLob.mz, Math.atan2(eLob.nx, eLob.nz)); // +u outward NW
        const pw = Math.min(20.5, eLob.l * 0.72);
        const pd = 5.6;
        // Polished cream marble lobby apron + red drop-off curb + dark staggered slate feature wall + water trough
        LMK.put(matMarbleWht, box(pf, 1.35, 0, -0.15, 2.7, 0.34, pw + 1.2), fid);
        LMK.put(matFlagRed,   box(pf, 2.72, 0,  0.04, 0.22, 0.18, pw + 1.0), fid);
        LMK.put(matSlateWall, box(pf, 0.25, 0,  0.18, 0.38, 3.95, pw * 0.78), fid);
        // Linear multi-jet water trough fountain in front of the dark slate lobby wall
        LMK.put(matGranitePl, box(pf, 0.95, 0,  0.18, 0.85, 0.36, pw * 0.56), fid);
        LMK.put(matPoolAqua,  box(pf, 0.95, 0,  0.46, 0.62, 0.08, pw * 0.52), fid);
        // Cantilevered white concrete porte-cochere fascia + warm brown wood-slat soffit + linear recessed LEDs!
        LMK.put(matColWhite,  box(pf, pd * 0.5, 0, 4.65, pd + 0.6, 0.98, pw + 1.4), fid);
        LMK.put(matTeakWood,  box(pf, pd * 0.5, 0, 4.52, pd + 0.1, 0.14, pw + 0.8), fid);
        LMK.put(lbGlow,       box(pf, pd * 0.35, 0, 4.46, 0.22, 0.06, pw * 0.82), fid);
        LMK.put(lbGlow,       box(pf, pd * 0.72, 0, 4.46, 0.22, 0.06, pw * 0.82), fid);
        // 4 Mirror-polished stainless-steel cylindrical columns (verified clear of driveway lane!)
        for (let k = 0; k < 4; k++) {
          const dv = -pw * 0.44 + (k / 3) * (pw * 0.88);
          const [cxC, czC] = pf.P(pd - 0.55, dv);
          if (roadFree(cxC, czC, 0.25)) {
            LMK.put(matMarbleWht,   cyl(cxC, czC, -0.15, 0.48, 0.34, 0.38, 10), fid);
            LMK.put(matChromeSteel, cyl(cxC, czC,  0.32, 4.35, 0.24, 0.24, 12), fid);
          }
        }
        // Official ministry emblem + "KEMENTERIAN LUAR NEGERI REPUBLIK INDONESIA" fascia sign
        const signFr = frame(...pf.P(pd + 0.36, 0), Math.atan2(-eLob.nx, eLob.nz));
        putBadgeSign(signFr, 0, 0.04, 5.14, 11.4, 1.05, 'kemlu', {
          mode: 'badge-text', bg: '#262c34', fg: '#f6f5ef', accent: '#d6b454',
          title: 'KEMENTERIAN LUAR NEGERI', sub: 'REPUBLIK INDONESIA', wPx: 1024, hPx: 220,
        }, 'Kemenlu_TowerCanopy');
      }
    }

    // Crisp recessed dark-bronze vertical expansion-joint bridges linking Main Core <-> SW Wing & NW Wing
    const bridgeAt = (u0, u1, v0, v1, hTop) => {
      const [ox, oz] = KEMENLU_ORIGIN;
      const [nx, nz] = KEMENLU_NE;
      const [sx, sz] = KEMENLU_SE;
      const uc = (u0 + u1) * 0.5, vc = (v0 + v1) * 0.5;
      const bx = ox + uc * nx + vc * sx, bz = oz + uc * nz + vc * sz;
      const bf = frame(bx, bz, KEMENLU_NE_YAW);
      LMK.put(matAluDark, box(bf, 0, 0, 0.2, Math.abs(u1 - u0), hTop, Math.abs(v1 - v0)), fid);
    };
    bridgeAt(4.65, 5.15, 5.4, 20.8, 21.2);  // Core <-> SW Long Wing
    bridgeAt(7.5, 29.0, 3.25, 3.75, 13.4);  // Core <-> NW KSIA Wing
    bridgeAt(7.5, 29.0, 31.35, 31.85, 15.2); // Core <-> SE Helipad Wing

    if (FT[fid]) FT[fid].top = 41.2;
  });

  /* 3) w122152068: GEDUNG PELAYANAN TERPADU (13.5 m, 3-4F)
        Verified Jan 2021 photo & 2026 Satellite:
        - Smooth white ribbon bands + bronze-framed horizontal strip glazing on floors 2-3.
        - Ground floor: black-stone piers, projecting angular white fascia, cantilevered white-edged
          entrance canopy with warm teak wood-slat soffit reading "PELAYANAN TERPADU".
        - Light-cream stepped flat roof with raised central longitudinal spine! */
  addDet('w122152068', ({ fid, ring }) => {
    const rUse = TEC.chamferRing(ring, 0.45);
    const yTop = 12.25;
    TEC.ribbonStripWall(rUse, 0, yTop, fid, {
      matSpandrel: matColWhite, matGlass: matDipGlass, matMullion: matAluDark,
      matPlinth: matSlateWall, matReveal: matIvoryStone,
      floorH: 3.15, spandrelH: 1.38, recess: 0.66, mullionBay: 2.3, plinthH: 3.6,
      endWallMaxL: 9.0, cornerShearW: 1.35,
    });
    // Projecting angular white concrete ground-floor belt fascia (signature Pelayanan Terpadu detail!)
    LMK.put(matColWhite, ext([TEC.offsetRing(rUse, 0.34)], 3.35, 4.10), fid);
    emitShearEndReveals(rUse, 3.6, yTop, fid, 16.0);
    emitRibbedCreamRoof(rUse, yTop, fid, { parapetH: 1.15, parapetT: 0.46, withSpine: true });

    // Cantilevered rectangular white-edged canopy w/ warm wood-slat soffit facing NW arrival loop
    const eFront = TEC.pickEdge(rUse, -0.6, -0.8, 12);
    if (eFront) {
      const cf = frame(eFront.mx, eFront.mz, Math.atan2(eFront.nx, eFront.nz));
      const cw = Math.min(13.5, eFront.l * 0.34);
      LMK.put(matMarbleWht, box(cf, 1.8, 0, -0.15, 3.6, 0.32, cw + 1.0), fid);
      LMK.put(matColWhite,  box(cf, 2.2, 0, 3.75, 4.4, 0.62, cw), fid);
      LMK.put(matTeakWood,  box(cf, 2.2, 0, 3.64, 4.1, 0.12, cw - 0.3), fid);
      LMK.put(lbGlow,       box(cf, 2.2, 0, 3.59, 0.18, 0.05, cw * 0.78), fid);
      for (const sv of [-cw * 0.42, cw * 0.42]) {
        const [px, pz] = cf.P(3.85, sv);
        if (roadFree(px, pz, 0.35)) LMK.put(matSlateWall, box(frame(px, pz, cf.ry), 0, 0, -0.15, 0.42, 3.9, 0.42), fid);
      }
      const sf = frame(...cf.P(4.46, 0), Math.atan2(-eFront.nx, eFront.nz));
      putCutoutSign(sf, 0, 0.03, 4.06, Math.min(8.8, cw * 0.74), 0.56, 'PELAYANAN TERPADU', {
        sub: 'KEMENTERIAN LUAR NEGERI RI', color: '#242a32', subColor: '#7a5a18', wPx: 1024, hPx: 200,
      }, 'Kemenlu_PelayananTerpadu');
    }
    if (FT[fid]) FT[fid].top = 14.5;
  });

  /* 4) w122152151: GEDUNG ROESLAN ABDULGANI / BSKLN (24.5 m, 6-7F)
        Verified Nov 2022 photo & 2026 Satellite:
        - Ground-floor semi-circular arched gallery piers beneath a continuous projecting horizontal belt canopy.
        - Tall projecting white vertical concrete fins/pilasters framing deeply recessed rectangular dark windows.
        - Recessed top ribbon floor + light-cream longitudinally grooved flat roof! */
  addDet('w122152151', ({ fid, ring }) => {
    const rUse = TEC.chamferRing(ring, 0.40);
    const yBelt = 4.4, yFinTop = 20.6, yTop = 23.4;
    // Recessed ground-floor dark arcade core + recessed main glazing core
    LMK.put(matGranitePl, ext([TEC.offsetRing(rUse, 0.14)], -0.15, 0.45), fid);
    LMK.put(matDipGlass,  ext([TEC.offsetRing(rUse, -0.82)], 0.45, yTop - 0.16), fid);

    // Continuous projecting horizontal belt canopy above ground arcade (y = 4.25 .. 4.78 m)
    LMK.put(matColWhite,   ext([TEC.offsetRing(rUse, 0.62)], yBelt - 0.12, yBelt + 0.44), fid);
    LMK.put(matIvoryStone, ext([TEC.offsetRing(rUse, 0.70)], yBelt + 0.44, yBelt + 0.56), fid);

    // Intermediate floor spandrel slabs recessed slightly behind the projecting vertical fins
    for (let y = yBelt + 0.56; y < yFinTop - 0.5; y += 3.22) {
      LMK.put(matColWhite, ext([TEC.offsetRing(rUse, -0.10)], y, y + 0.92), fid);
    }
    // Crown frieze above top recessed ribbon floor (y = 20.6 .. 23.34 m)
    LMK.put(matColWhite, ext([TEC.offsetRing(rUse, 0.10)], yFinTop, yFinTop + 0.65), fid);
    LMK.put(matColWhite, ext([TEC.offsetRing(rUse, 0.16)], yTop - 0.72, yTop - 0.06), fid);

    // Facade articulation per edge: ground arched piers + tall projecting white vertical concrete fins!
    for (const e of TEC.polyEdges(rUse, 4.0)) {
      const os = e.outS;
      const bay = 3.25;
      const nBays = Math.max(2, Math.round((e.l - 1.4) / bay));
      const step = (e.l - 1.2) / nBays;
      // Corner heavy white structural piers
      for (const uCorner of [0.55, e.l - 0.55]) {
        LMK.put(matColWhite, box(e.fr, uCorner, os * 0.04, 0.45, 0.96, yFinTop - 0.45, 0.96), fid);
      }
      for (let k = 0; k <= nBays; k++) {
        const u = 0.6 + k * step;
        // Ground-floor gallery pier + arched spandrel header framing semi-circular opening
        LMK.put(matColWhite, box(e.fr, u, os * 0.12, 0.45, 0.66, yBelt - 0.52, 0.72), fid);
        if (k < nBays) {
          const uMid = u + step * 0.5;
          // Stepped arch haunches mimicking semi-circular ground arcade openings
          LMK.put(matColWhite, box(e.fr, uMid, os * 0.12, yBelt - 0.68, step - 0.25, 0.62, 0.56), fid);
          LMK.put(matColWhite, box(e.fr, u + 0.48, os * 0.12, yBelt - 1.15, 0.46, 0.55, 0.56), fid);
          LMK.put(matColWhite, box(e.fr, u + step - 0.48, os * 0.12, yBelt - 1.15, 0.46, 0.55, 0.56), fid);
        }
        // Tall projecting white vertical concrete fins (signature BSKLN / Roeslan Abdulgani rhythm!)
        if (k > 0 && k < nBays) {
          LMK.put(matColWhite,   box(e.fr, u, os * 0.22, yBelt + 0.54, 0.34, yFinTop - yBelt - 0.54, 0.92), fid);
          // Fine vertical grey rainwater downspout tucked neatly beside every 2nd fin
          if (k % 2 === 0) {
            const [dxP, dzP] = e.fr.P(u + 0.22, os * 0.34);
            LMK.put(matAluSilver, cyl(dxP, dzP, yBelt + 0.54, yFinTop - yBelt - 0.6, 0.045, 0.045, 6), fid);
          }
        }
      }
    }

    // Light-cream longitudinally grooved flat roof (verified in 2026 Satellite!)
    emitRibbedCreamRoof(rUse, yTop, fid, { parapetH: 1.18, parapetT: 0.46, nRibs: 5, withPenthouse: true, penthouseH: 1.55 });
    if (FT[fid]) FT[fid].top = 26.2;
  });

  /* 5) r7319360: GEDUNG GARUDA KEMLU (10.2 m, Real Hollow Courtyard Multipolygon!)
        Verified 2026 Satellite & Street View:
        - Square heritage building with REAL open central square skylight/courtyard hole (`r.r[1]`)!
        - DARK SLATE-GREY/CHARCOAL 4-sided hipped roof framing the central skylight well (NOT solid orange!).
        - Crisp white masonry walls, maroon curved window awnings, & light-cream NW entrance portico. */
  addDet('r7319360', ({ fid, ring, r }) => {
    const allRings = orient(r.r.map(pts2));
    const outer = allRings[0];
    const hole = allRings.length > 1 ? allRings[1] : null;
    const ringsWithHole = hole ? [outer, [...hole].reverse()] : [outer];
    const yEave = 6.85;

    // Grounded plinth & white heritage courtyard body preserving the real central light-well hole
    LMK.put(matGranitePl, ext(ringsWithHole, -0.15, 0.72), fid);
    LMK.put(matColWhite,  ext(ringsWithHole,  0.72, yEave), fid);
    // Classical projecting cornice & fascia
    LMK.put(matTravertine, ext([TEC.offsetRing(outer, 0.32), ...(hole ? [[...TEC.offsetRing(hole, -0.25)].reverse()] : [])], yEave - 0.36, yEave + 0.10), fid);

    // Exterior recessed colonial windows + signature MAROON curved awnings!
    for (const e of TEC.polyEdges(outer, 6.0)) {
      const os = e.outS;
      const nWin = Math.max(4, Math.floor((e.l - 3.6) / 3.8));
      for (let k = 0; k < nWin; k++) {
        const u = 2.0 + (k + 0.5) * ((e.l - 4.0) / nWin);
        for (const flY of [1.55, 4.25]) {
          LMK.put(matDipGlass,  box(e.fr, u, os * 0.06, flY,        1.55, 1.75, 0.20), fid);
          LMK.put(matColWhite,  box(e.fr, u, os * 0.14, flY - 0.12, 1.75, 0.14, 0.24), fid);
          // Maroon window awning hood on upper & ground windows
          LMK.put(matMaroonAwn, box(e.fr, u, os * 0.42, flY + 1.62, 1.82, 0.32, 0.68), fid);
        }
      }
    }

    // Light-cream NW entrance portico facing Jl. Taman Pejambon / arrival drive
    const eNW = TEC.pickEdge(outer, -0.75, -0.65, 10);
    if (eNW) {
      const pf = frame(eNW.mx, eNW.mz, Math.atan2(eNW.nx, eNW.nz));
      if (roadFree(...pf.P(2.4, 0), 0.5)) {
        LMK.put(matMarbleWht, box(pf, 1.8, 0, -0.15, 3.6, 0.78, 8.8), fid);
        LMK.put(matWarmSand,  box(pf, 1.9, 0, 3.95, 3.9, 0.72, 9.2), fid);
        LMK.put(matSlateRoof, box(pf, 1.9, 0, 4.65, 4.2, 0.22, 9.5), fid);
        for (const dv of [-3.8, -1.4, 1.4, 3.8]) {
          const [cxC, czC] = pf.P(3.35, dv);
          if (roadFree(cxC, czC, 0.35)) LMK.put(matColWhite, cyl(cxC, czC, 0.60, 3.45, 0.20, 0.22, 8), fid);
        }
      }
    }

    // DARK SLATE-GREY 4-sided hollow pitched roof framing the real square central skylight/courtyard well!
    TEC.perimeterHipRoof(outer, yEave, fid, {
      matRoofTile: matSlateRoof,
      matFascia: matColWhite,
      matDeck: matCreamRoof,
      matRidge: matAluDark,
      eaveOut: 0.95,
      ridgeInset: 4.8,
      rise: 3.35,
    });
    // Bright glass-and-aluminum skylight lantern over the inner courtyard hole (`r.r[1]`)
    if (hole && hole.length >= 3) {
      LMK.put(matColWhite,  ext([TEC.offsetRing(hole, 0.35), [...hole].reverse()], yEave, yEave + 1.15), fid);
      LMK.put(matDipGlass,  ext([hole], yEave + 0.92, yEave + 1.08), fid);
      const [hcx, hcz] = centroid(hole);
      const hf = frame(hcx, hcz, TEC.dominantWallAngle(outer));
      for (const du of [-2.0, 0, 2.0]) LMK.put(matAluSilver, box(hf, du, 0, yEave + 1.06, 0.14, 0.12, 6.2), fid);
    }
    if (FT[fid]) FT[fid].top = yEave + 3.8;
  });

  /* 6) w1215072311: KANTIN DIPLOMASI KEMENLU RI (11.4 m, Steep Light Grey-Beige 4-Sided Pyramid Roof!) */
  addDet('w1215072311', ({ fid, ring }) => {
    const yEave = 5.15;
    // Grounded granite dining terrace plinth + dark grey-slate masonry walls + wide glazed dining bays
    LMK.put(matGraniteLt, ext([TEC.offsetRing(ring, 0.65)], -0.15, 0.55), fid);
    TEC.recessedBayWall(ring, 0.55, yEave - 0.35, fid, {
      matFrame: matSlateWall, matGlass: matDipGlass, matAccent: matColWhite, matPlinth: null,
      plinthH: 0, floorH: 4.2, bayW: 4.4, recess: 0.58, spandrelH: 0.72, pierW: 0.56, browD: 0.28, cornerPierW: 1.45,
    });
    // Crisp white cantilevered fascia overhang (1.4 m overhang visible in 2026 Satellite!)
    LMK.put(matColWhite, ext([TEC.offsetRing(ring, 1.35)], yEave - 0.42, yEave + 0.16), fid);

    // Steep 4-sided light grey-beige pyramid roof (distinctive Kemlu NE icon in 2026 Satellite!)
    const o = obbOf(ring);
    putProfiledHipRoof(LMK, ctx.LK, {
      roof: matKantinRoof, soffit: matColWhite, ridge: matAluDark,
    }, o, -o.L * 0.5, o.L * 0.5, -o.W * 0.5, o.W * 0.5, yEave + 0.12, 6.15, fid, { eaveOut: 1.45 });

    // Diagonal split white-marble / black-granite monument sign ("KANTIN DIPLOMASI") on west entry lawn
    const eW = TEC.pickEdge(ring, -0.85, -0.35, 10);
    if (eW) {
      const [sx, sz] = eW.fr.P(eW.l * 0.5, eW.outS * 3.8);
      if (roadFree(sx, sz, 1.0)) {
        const sf = frame(sx, sz, Math.atan2(-eW.nx, eW.nz));
        LMK.put(matMarbleWht, box(sf, -1.0, 0, -0.15, 2.3, 1.75, 0.36), fid);
        LMK.put(matSlateWall, box(sf,  1.0, 0, -0.15, 2.3, 1.75, 0.36), fid);
        putCutoutSign(sf, 0, 0.22, 0.92, 4.1, 0.96, 'KANTIN DIPLOMASI', {
          sub: 'KEMENLU RI', color: '#ffffff', subColor: '#e8c668', wPx: 768, hPx: 200,
        }, 'Kemenlu_KantinSign');
      }
    }
    if (FT[fid]) FT[fid].top = yEave + 6.6;
  });

  /* 7) 5 PREVIOUSLY UNCURATED COMPOUND ANNEXES & PAVILIONS (`own: true` -> ZERO generic boxes!) */
  // 7a) w504920270: Paviliun Penghubung Selatan Gedung Pancasila (1F white colonial wing w/ terracotta hip roof)
  addDet('w504920270', ({ fid, ring }) => {
    const yEave = 3.85;
    LMK.put(matGraniteLt, ext([TEC.offsetRing(ring, 0.25)], -0.15, 0.45), fid);
    TEC.recessedBayWall(ring, 0.45, yEave, fid, {
      matFrame: matColWhite, matGlass: matDipGlass, matAccent: matTravertine, matPlinth: null,
      plinthH: 0, floorH: 3.3, bayW: 3.4, recess: 0.44, spandrelH: 0.62, pierW: 0.42, browD: 0.22, cornerPierW: 0.72, minEdgeL: 2.4,
    });
    smartTerracottaRoof(ring, yEave, fid, { matFascia: matColWhite, eaveOut: 0.85, rise: 2.25 });
    if (FT[fid]) FT[fid].top = 6.4;
  });

  // 7b) w504920271: Masjid Nurul Iman & Paviliun Halaman Kemenlu RI (2F white-cream w/ arched facade & stepped cream roof)
  addDet('w504920271', ({ fid, ring }) => {
    const yTop = 6.45;
    LMK.put(matMarbleWht, ext([TEC.offsetRing(ring, 0.28)], -0.15, 0.55), fid);
    TEC.recessedBayWall(ring, 0.55, yTop, fid, {
      matFrame: matIvoryStone, matGlass: matDipGlass, matAccent: matAgamaGrn, matPlinth: null,
      plinthH: 0, floorH: 2.95, bayW: 3.2, recess: 0.48, spandrelH: 0.72, pierW: 0.44, browD: 0.24, cornerPierW: 0.75, minEdgeL: 2.4,
    });
    emitRibbedCreamRoof(ring, yTop, fid, { parapetH: 0.85, parapetT: 0.36, nRibs: 3 });
    // Subtle central mosque cupola cap on Masjid Nurul Iman roof
    const [mcx, mcz] = centroid(ring);
    LMK.put(matColWhite,  cyl(mcx, mcz, yTop + 0.05, 0.72, 1.55, 1.65, 12), fid);
    LMK.put(matAgamaGrn,  new THREE.SphereGeometry(1.48, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55).translate(mcx, yTop + 0.74, mcz), fid);
    LMK.put(goldM,        cyl(mcx, mcz, yTop + 2.15, 0.65, 0.04, 0.07, 6), fid);
    if (FT[fid]) FT[fid].top = yTop + 2.9;
  });

  // 7c) ov_e3f5213e3e: Paviliun Tepi Sungai Kemenlu RI (Biro SDM / UKPBJ, 2F cream/white w/ warm cream-beige pyramid roof)
  addDet('ov_e3f5213e3e', ({ fid, ring }) => {
    const yEave = 5.65;
    LMK.put(matGranitePl, ext([TEC.offsetRing(ring, 0.22)], -0.15, 0.55), fid);
    TEC.recessedBayWall(ring, 0.55, yEave, fid, {
      matFrame: matWarmSand, matGlass: matDipGlass, matAccent: matColWhite, matPlinth: null,
      plinthH: 0, floorH: 2.55, bayW: 3.6, recess: 0.46, spandrelH: 0.68, pierW: 0.45, browD: 0.22, cornerPierW: 0.78, minEdgeL: 2.4,
    });
    const o = obbOf(ring);
    putProfiledHipRoof(LMK, ctx.LK, {
      roof: matCreamPavRf, soffit: matColWhite, ridge: matTravertine,
    }, o, -o.L * 0.5, o.L * 0.5, -o.W * 0.5, o.W * 0.5, yEave, 2.55, fid, { eaveOut: 0.78 });
    if (FT[fid]) FT[fid].top = yEave + 2.8;
  });

  // 7d) ov_b3aaed74cb: Paviliun Lapangan Tenis Kemenlu RI (1F open white-columned pavilion w/ terracotta hip roof)
  addDet('ov_b3aaed74cb', ({ fid, ring }) => {
    const yEave = 3.15;
    LMK.put(matConblock, ext([TEC.offsetRing(ring, 0.25)], -0.15, 0.36), fid);
    const o = obbOf(ring);
    // Open-air sports rest pavilion columns + shaded rear wall
    for (const su of [-0.44, -0.15, 0.15, 0.44]) {
      for (const sv of [-0.42, 0.42]) {
        const [px, pz] = o.P(su * o.L, sv * o.W);
        LMK.put(matColWhite, cyl(px, pz, 0.34, yEave - 0.34, 0.14, 0.16, 8), fid);
      }
    }
    LMK.put(matIvoryStone, box(o, 0, o.W * 0.32, 0.34, o.L * 0.86, yEave - 0.45, 0.30), fid);
    putProfiledHipRoof(LMK, ctx.LK, {
      roof: matTerraRoof, soffit: matColWhite, ridge: matTerraRidge,
    }, o, -o.L * 0.5, o.L * 0.5, -o.W * 0.5, o.W * 0.5, yEave, 1.75, fid, { eaveOut: 0.72 });
    if (FT[fid]) FT[fid].top = yEave + 2.0;
  });

  // 7e) w492893382: Gardu Listrik & Fasilitas Penunjang Kemenlu RI (1F cream substation w/ dark louvers & dark hip roof)
  addDet('w492893382', ({ fid, ring }) => {
    const yEave = 3.25;
    LMK.put(matGranitePl,  ext([ring], -0.15, 0.38), fid);
    LMK.put(matWarmSand,   ext([ring],  0.38, yEave), fid);
    for (const e of TEC.polyEdges(ring, 4.0)) {
      LMK.put(matAluDark, box(e.fr, e.l * 0.5, e.outS * 0.08, 1.15, Math.min(3.6, e.l * 0.55), 1.45, 0.16), fid);
    }
    const o = obbOf(ring);
    putProfiledHipRoof(LMK, ctx.LK, {
      roof: matSlateRoof, soffit: matColWhite, ridge: matAluDark,
    }, o, -o.L * 0.5, o.L * 0.5, -o.W * 0.5, o.W * 0.5, yEave, 1.45, fid, { eaveOut: 0.55 });
    if (FT[fid]) FT[fid].top = yEave + 1.65;
  });

  /* ============================================================================
     PART 2: SCALES 2–6 — ROAD-ALIGNED FENCE, GATES, MONUMENT WALL, CONTINUOUS
             PAVED COURTS, POOLS, DIPLOMATIC FLAGPOLES, TENNIS COURT & TREES!
     ============================================================================ */
  const fidSite = -1;

  /* 2A) ROAD-ALIGNED JL. TAMAN PEJAMBON PERIMETER FENCE, NORTH MAIN GATE, POS SATPAM,
         SW GATE & PARALLEL DARK-SLATE MINISTRY MONUMENT WALL!
         (Replaces the broken blind N-S `fx = 621.5` fence that cut diagonally across the lawn!) */
  {
    // Helper: emit authentic Kemlu perimeter fence (white masonry plinth + dark-green square posts
    // + dark-green vertical wrought-iron pickets with gold spear tips + external trimmed curb hedge)
    const emitKemluFenceRun = (x0, z0, x1, z1, step = 3.2, isBlackSW = false) => {
      const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
      if (len < 1.5) return;
      const nSeg = Math.max(1, Math.round(len / step));
      const segL = len / nSeg;
      const yaw = Math.atan2(dz, dx);
      // Outward street normal (to NW/W of Kemlu)
      const ux = dx / len, uz = dz / len;
      const matIron = isBlackSW ? matAluDark : matForestIron;
      for (let i = 0; i < nSeg; i++) {
        const tm = (i + 0.5) / nSeg;
        const mx = x0 + dx * tm, mz = z0 + dz * tm;
        const px = x0 + dx * (i / nSeg), pz = z0 + dz * (i / nSeg);
        // Strictly clear of Jl. Taman Pejambon carriageway, Busway Koridor 2, and internal gate driveways!
        if (!roadFree(mx, mz, 1.05) || !roadFree(px, pz, 0.95) || inZoneWater(mx, mz, 1.0)) continue;
        const ff = frame(mx, mz, yaw);
        // Low white concrete plinth wall grounded to -0.15 m
        LMK.put(matColWhite, box(ff, 0, 0, -0.15, segL + 0.05, 0.68, 0.30), fidSite);
        // Bottom & top horizontal wrought-iron rails
        LMK.put(matIron, box(ff, 0, 0, 0.64, segL, 0.06, 0.06), fidSite);
        LMK.put(matIron, box(ff, 0, 0, 2.08, segL, 0.07, 0.07), fidSite);
        // Vertical wrought-iron pickets with gold spear tips
        const nP = Math.max(4, Math.round(segL / 0.34));
        for (let k = 1; k < nP; k++) {
          const u = -segL * 0.5 + (k / nP) * segL;
          LMK.put(matIron, box(ff, u, 0, 0.53, 0.04, 1.66, 0.04), fidSite);
          if (k % 2 === 1) {
            const [tx, tz] = ff.P(u, 0);
            LMK.put(goldM, cyl(tx, tz, 2.18, 0.16, 0.012, 0.042, 5), fidSite);
          }
        }
        // Square dark-green/black structural fence post with gilded finial
        LMK.put(matIron, box(frame(px, pz, yaw), 0, 0, -0.15, 0.24, 2.48, 0.24), fidSite);
        LMK.put(goldM,   new THREE.SphereGeometry(0.11, 7, 5).translate(px, 2.38, pz), fidSite);
        // Trimmed exterior sidewalk hedge on the Jl. Taman Pejambon street side (checked road-free!)
        const [hx, hz] = ff.P(0, -0.56);
        if (roadFree(hx, hz, 0.65)) {
          LMK.put(matHedgeGrn, box(ff, 0, -0.54, -0.05, segL, 0.56, 0.48), fidSite);
        }
      }
      // Terminal post at (x1, z1)
      if (roadFree(x1, z1, 0.95)) {
        LMK.put(matIron, box(frame(x1, z1, yaw), 0, 0, -0.15, 0.24, 2.48, 0.24), fidSite);
        LMK.put(goldM,   new THREE.SphereGeometry(0.11, 7, 5).translate(x1, 2.38, z1), fidSite);
      }
    };

    // Exact frontage runs hugging east setback of Busway Koridor 2 (`w427813408`) & Jl. Taman Pejambon (`w18076571`),
    // leaving clean vehicle gate mouths at North Main Gate (`w1493200620` @ ~(651,-1081)) and SW Gate (`w1493200619` @ ~(588,-996)):
    emitKemluFenceRun(691.0, -1122.0, 661.5, -1085.5, 3.2, false); // North stretch above North Main Gate
    emitKemluFenceRun(650.5, -1072.0, 596.0, -1001.5, 3.2, false); // Grand ceremonial stretch fronting Gedung Pancasila & Twin Pools
    emitKemluFenceRun(588.5,  -989.5, 583.5,  -979.0, 3.0, true);  // South of SW Gate curve
    emitKemluFenceRun(583.5,  -979.0, 581.5,  -968.5, 3.0, true);  // SW curve alongside Gedung Garuda
    emitKemluFenceRun(581.5,  -968.5, 580.5,  -902.0, 3.2, true);  // South straight stretch along Gedung Garuda & Gardu Listrik

    // White Moulded Masonry Gate Pillars & Pos Satpam at North Main Gate (`w1493200620` @ ~(656,-1079))
    const frontYaw = Math.atan2(-1001.5 - (-1072.0), 596.0 - 650.5); // SW along fence
    const putGatePillar = (gx, gz) => {
      if (!roadFree(gx, gz, 0.65)) return;
      const pf = frame(gx, gz, frontYaw);
      LMK.put(matGranitePl, box(pf, 0, 0, -0.15, 1.05, 0.52, 1.05), fidSite);
      LMK.put(matMarbleWht, box(pf, 0, 0,  0.37, 0.88, 2.68, 0.88), fidSite);
      LMK.put(matTravertine, box(pf, 0, 0, 3.05, 1.06, 0.22, 1.06), fidSite);
      LMK.put(goldM, new THREE.SphereGeometry(0.18, 8, 6).translate(gx, 3.40, gz), fidSite);
    };
    putGatePillar(661.2, -1085.2); // North pillar of Main Gate
    putGatePillar(650.8, -1072.3); // South pillar of Main Gate
    putGatePillar(595.8, -1001.2); // North pillar of SW Gate
    putGatePillar(588.6,  -989.8); // South pillar of SW Gate

    // Authentic White Rectangular Flat-Roofed Pos Satpam immediately south-inside of North Main Gate (May 2025 Street View!)
    if (obbClearOfRoad(654.2, -1071.5, KEMENLU_NE_YAW, 4.4, 3.4, 0.55)) {
      const gf = frame(654.2, -1071.5, KEMENLU_NE_YAW);
      LMK.put(matGranitePl, box(gf, 0, 0, -0.15, 4.4, 0.36, 3.4), fidSite);
      LMK.put(matColWhite,  box(gf, 0, 0,  0.21, 3.6, 2.75, 2.6), fidSite);
      LMK.put(matDipGlass,  box(gf, 0, 0,  1.25, 3.72, 1.18, 2.72), fidSite);
      LMK.put(matColWhite,  box(gf, 0, 0,  2.95, 4.6, 0.32, 3.6), fidSite);
      LMK.put(matAluDark,   box(gf, 0, 0,  3.27, 4.7, 0.08, 3.7), fidSite);
    }

    // Monumental Dark Stone/Slate Sign Wall ("KEMENTERIAN LUAR NEGERI / REPUBLIK INDONESIA")
    // Aligned 100% PARALLEL to Jl. Taman Pejambon DEAD CENTER on Gedung Pancasila's grand ceremonial axis!
    {
      const mx = 634.2, mz = -1046.8; // Centered symmetrically between twin pools facing Jl. Taman Pejambon!
      // Frontage outward normal toward Jl. Taman Pejambon (NW): (-0.7903, -0.6128)
      const fnx = -0.7903, fnz = -0.6128;
      if (obbClearOfRoad(mx, mz, Math.atan2(-fnx, fnz), 10.6, 2.2, 0.65)) {
        const wf = frame(mx, mz, Math.atan2(-fnx, fnz));
        // Tiered white marble base plinth + dark slate/andesite wall + gold coping trim
        LMK.put(matMarbleWht, box(wf, 0, 0, -0.15, 10.4, 0.48, 1.65), fidSite);
        LMK.put(matSlateWall, box(wf, 0, 0,  0.33,  9.6, 2.15, 0.66), fidSite);
        LMK.put(goldM,        box(wf, 0, 0,  2.48,  9.8, 0.10, 0.74), fidSite);
        // Official Garuda Pancasila crest + 3D gold lettering facing Jl. Taman Pejambon (+v = (fnx, fnz)!)
        putBadgeSign(wf, -3.55, 0.36, 1.44, 1.05, 1.05, 'garuda-pancasila', {
          mode: 'cutout', wPx: 512, hPx: 512,
        }, 'Kemenlu_WallGaruda');
        const [t1x, t1z] = wf.P(0.65, 0.37);
        put3DText(LMK, mat3dGld, 'KEMENTERIAN LUAR NEGERI', t1x, 1.56, t1z, fnx, fnz, 0.38, 0.07, fidSite, 0.14, 0.03);
        const [t2x, t2z] = wf.P(0.65, 0.37);
        put3DText(LMK, mat3dWht, 'REPUBLIK INDONESIA', t2x, 0.88, t2z, fnx, fnz, 0.32, 0.06, fidSite, 0.14, 0.03);
      }
    }
  }

  /* 2B) CONTINUOUS PAVED CAMPUS SURFACES (NORTH ASPHALT PARKING LOT, CONBLOCK APRONS,
         BLACK-AND-WHITE CURBED CEREMONIAL LAWN, SE PARKING YARD) — ZERO BALD CHAOS!
         Note: all horizontal ground pads stop at y <= 0.16 m (strictly below service road deck y = 0.302 m)
         AND pass `obbClearOfRoad` so ZERO z-fighting and ZERO carriageway collisions! */
  {
    // Helper: emit crisp black-and-white painted Jakarta institutional curb strip (alternating white/dark segments!)
    const emitBWCurb = (x0, z0, x1, z1, segL = 1.6) => {
      const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
      if (len < 1.2) return;
      const n = Math.max(1, Math.round(len / segL));
      const yaw = Math.atan2(dz, dx);
      const sl = len / n;
      for (let i = 0; i < n; i++) {
        const tm = (i + 0.5) / n;
        const cx = x0 + dx * tm, cz = z0 + dz * tm;
        if (!roadFree(cx, cz, 0.45) || inZoneWater(cx, cz, 0.5)) continue;
        LMK.put(i % 2 === 0 ? matColWhite : matSlateWall, box(frame(cx, cz, yaw), 0, 0, -0.05, sl + 0.02, 0.24, 0.24), fidSite);
      }
    };

    // 1) North Main Asphalt Parking Lot (`x=682..736, z=-1122..-1084`) with striped stalls, planter curbs & parked cars!
    //    Strictly positioned in clear bays between OSM driveways w974985615, w557219811, and w674361303.
    const carPalette = [0x1c2026, 0x262c34, 0xd8dde4, 0x7c8692, 0x1a3454, 0xc8c4ba];
    const emitParkingBayRow = (cx, cz, yaw, cols, rows, withAsphalt = true) => {
      const pw = cols * 2.75 + 1.8, pd = rows * 5.2 + 1.4;
      const pf = frame(cx, cz, yaw);
      if (withAsphalt && obbClearOfRoad(cx, cz, yaw, pw, pd, 0.25)) {
        LMK.put(matAsphaltLot, box(pf, 0, 0, -0.15, pw, 0.28, pd), fidSite);
        // Black-and-white painted wheel-stop curb along long edges
        const [a1x, a1z] = pf.P(-pw * 0.48, -pd * 0.5);
        const [a2x, a2z] = pf.P( pw * 0.48, -pd * 0.5);
        emitBWCurb(a1x, a1z, a2x, a2z, 1.5);
      }
      for (let r = 0; r < rows; r++) {
        const dv = (r - (rows - 1) * 0.5) * 5.1;
        for (let c = 0; c < cols; c++) {
          const du = (c - (cols - 1) * 0.5) * 2.75;
          const [wx, wz] = pf.P(du, dv);
          if (!spotClear(wx, wz, 1.35, 1.45, 1.2) || !obbClearOfRoad(wx, wz, yaw, 2.75, 4.5, 0.22)) continue;
          // Crisp painted white parking bay divider stripe (both ends strictly clear of driving lanes!)
          const [s1x, s1z] = pf.P(du - 1.36, dv - 2.15);
          const [s2x, s2z] = pf.P(du - 1.36, dv + 2.15);
          if (roadFree(s1x, s1z, 0.25) && roadFree(s2x, s2z, 0.25)) {
            LMK.put(matColWhite, box(pf, du - 1.36, dv, 0.13, 0.09, 0.025, 4.3), fidSite);
          }
          if (((r * 7 + c * 5) % 10) < 7) {
            parkCars.push([wx, wz, yaw + (r % 2 ? Math.PI * 0.5 : -Math.PI * 0.5), carPalette[(r * 3 + c) % carPalette.length]]);
          }
        }
      }
    };
    // North Parking Lot (diplomatic black/silver official sedans & SUVs in verified road/building-clear pockets!)
    emitParkingBayRow(680.0, -1099.0, -0.88, 9, 1, true);
    emitParkingBayRow(714.0, -1098.0, KEMENLU_NE_YAW + Math.PI * 0.5, 6, 1, true);
    emitParkingBayRow(740.0, -1085.0, KEMENLU_NE_YAW + Math.PI * 0.5, 5, 1, true);
    // South-East Service & Staff Parking Court (between Gedung Pelayanan Terpadu & Roeslan Abdulgani)
    emitParkingBayRow(656.0,  -948.0, KEMENLU_NE_YAW + Math.PI * 0.5, 6, 1, true);

    // 2) Continuous Conblock / Light-Granite Building Plazas & Courtyard Aprons (verified zero road/water overlap!)
    const plazas = [
      [669.5, -1018.5, KEMENLU_NE_YAW, 38.0, 34.0, matConblock],   // Gedung Pancasila perimeter terrace apron
      [666.0,  -988.0, KEMENLU_NE_YAW, 24.0, 20.0, matConblock],   // Courtyard linking Pancasila <-> w504920270/271 <-> Pelayanan Terpadu
      [652.0,  -970.0, KEMENLU_NE_YAW, 30.0, 24.0, matConblock],   // Gedung Pelayanan Terpadu arrival apron
      [614.0,  -934.0, KEMENLU_NE_YAW, 32.0, 32.0, matConblock],   // Gedung Garuda plaza surround
      [634.0,  -920.0, KEMENLU_NE_YAW, 26.0, 20.0, matConblock],   // Gedung Roeslan Abdulgani arrival plaza
      [791.0, -1070.0, KEMENLU_NE_YAW, 34.0, 34.0, matConblock],   // Kantin Diplomasi dining court apron
      [705.0, -1042.0, KEMENLU_NE_YAW, 30.0, 26.0, matConblock],   // Clean warm conblock courtyard between NW wing & Gedung Pancasila
      [708.0, -1104.0, KEMENLU_NE_YAW, 48.0, 34.0, matAsphaltLot], // Fine-tiled North Parking Lot asphalt continuity between internal lanes
    ];
    for (const [px, pz, pyaw, pw, pd, pmat] of plazas) {
      // Tile into clean sub-panels (4.5 m fine grid on North Lot) and emit only tiles strictly clear of carriageways & water!
      const stepG = pmat === matAsphaltLot ? 4.8 : 7.5;
      const nx = Math.max(2, Math.round(pw / stepG));
      const nz = Math.max(2, Math.round(pd / stepG));
      const tw = pw / nx, td = pd / nz;
      const pf = frame(px, pz, pyaw);
      for (let ix = 0; ix < nx; ix++) {
        for (let iz = 0; iz < nz; iz++) {
          const du = -pw * 0.5 + (ix + 0.5) * tw;
          const dv = -pd * 0.5 + (iz + 0.5) * td;
          const [tx, tz] = pf.P(du, dv);
          if (obbClearOfRoad(tx, tz, pyaw, tw, td, 0.35)) {
            LMK.put(pmat, box(frame(tx, tz, pyaw), 0, 0, -0.15, tw + 0.06, 0.28, td + 0.06), fidSite);
          }
        }
      }
    }

    // 3) Manicured Central Ceremonial Forecourt Lawn in front of Gedung Pancasila w/ Black-and-White Curbs!
    //    Spans between Jl. Taman Pejambon fence and Gedung Pancasila's arrival driveway (`w557219809`)
    const lawnTiles = [
      [642.5, -1036.0, KEMENLU_NE_YAW, 36.0, 14.0],
      [633.0, -1010.0, KEMENLU_NE_YAW, 24.0, 12.0],
      [656.0, -1061.0, KEMENLU_NE_YAW, 20.0, 11.0],
    ];
    for (const [lx, lz, lyaw, lw, ld] of lawnTiles) {
      const nx = Math.max(2, Math.round(lw / 6.0)), nz = Math.max(2, Math.round(ld / 6.0));
      const tw = lw / nx, td = ld / nz;
      const lf = frame(lx, lz, lyaw);
      for (let ix = 0; ix < nx; ix++) {
        for (let iz = 0; iz < nz; iz++) {
          const [tx, tz] = lf.P(-lw * 0.5 + (ix + 0.5) * tw, -ld * 0.5 + (iz + 0.5) * td);
          if (obbClearOfRoad(tx, tz, lyaw, tw, td, 0.55)) {
            LMK.put(matLawnRich, box(frame(tx, tz, lyaw), 0, 0, -0.12, tw + 0.04, 0.24, td + 0.04), fidSite);
          }
        }
      }
    }
    // Crisp black-and-white curb framing the ceremonial lawn edge along Gedung Pancasila's front driveway!
    emitBWCurb(632.0, -1006.0, 661.0, -1053.0, 1.5);
    emitBWCurb(610.0, -1014.0, 646.0, -1064.0, 1.5);
  }

  /* 2C) TWIN WHITE-RIMMED ORNAMENTAL REFLECTING POOLS (`w1248239459`, `w1248239460`),
         FOUNTAIN JETS, BROWN-TILED CENTRAL SANG SAKA PAD, 12 SLENDER WHITE DIPLOMATIC
         FLAGPOLES ON SQUARE WHITE PEDESTALS, & SKELETAL METALLIC GLOBE SCULPTURE! */
  {
    const kemluPools = (REC.a || []).filter(a => a.id === 'w1248239459' || a.id === 'w1248239460');
    for (const pool of kemluPools) {
      if (!pool.r?.[0]) continue;
      const rg = orient(pool.r.map(pts2))[0];
      // Continuous crisp white marble coping rim hugging the exact OSM pool perimeter!
      for (let i = 0; i < rg.length; i++) {
        const a = rg[i], b = rg[(i + 1) % rg.length];
        const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
        if (len < 0.4) continue;
        const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5;
        let nx = dz / len, nz = -dx / len;
        if (inRing(mx + nx * 0.35, mz + nz * 0.35, rg)) { nx = -nx; nz = -nz; }
        const ef = frame(a[0], a[1], Math.atan2(dz, dx));
        const os = (ef.v[0] * nx + ef.v[1] * nz) >= 0 ? 1 : -1;
        if (roadFree(mx + nx * 0.25, mz + nz * 0.25, 0.35)) {
          LMK.put(matMarbleWht, box(ef, len * 0.5, os * 0.22, -0.15, len + 0.36, 0.56, 0.46), fidSite);
          LMK.put(matTravertine, box(ef, len * 0.5, os * 0.22, 0.41, len + 0.42, 0.08, 0.54), fidSite);
        }
      }
      // Central linear stainless fountain manifold + 4 vertical aqua-white water jet plumes!
      const [pcx, pcz] = centroid(rg);
      const pf = frame(pcx, pcz, KEMENLU_NE_YAW);
      LMK.put(matChromeSteel, box(pf, 0, 0, 0.02, 5.2, 0.16, 0.24), fidSite);
      for (const du of [-2.1, -0.7, 0.7, 2.1]) {
        const [jx, jz] = pf.P(du, 0);
        if (!inRing(jx, jz, rg)) continue;
        LMK.put(matChromeSteel, cyl(jx, jz, 0.12, 0.32, 0.06, 0.08, 6), fidSite);
        LMK.put(matWaterPlume,  cyl(jx, jz, 0.42, 1.35, 0.16, 0.06, 8), fidSite);
      }
    }

    // Brown-tiled square ceremonial pad & stepped marble pedestal under the dynamic central Sang Saka Merah Putih (646.5, -1042.5)!
    if (obbClearOfRoad(646.5, -1042.5, KEMENLU_NE_YAW, 5.0, 5.0, 0.55)) {
      const ff = frame(646.5, -1042.5, KEMENLU_NE_YAW);
      LMK.put(matMarbleWht, box(ff, 0, 0, -0.12, 5.0, 0.28, 5.0), fidSite);
      LMK.put(matBrownTile, box(ff, 0, 0,  0.16, 4.4, 0.08, 4.4), fidSite);
      LMK.put(matMarbleWht, box(ff, 0, 0,  0.24, 1.65, 0.42, 1.65), fidSite);
      LMK.put(matTravertine, box(ff, 0, 0, 0.66, 1.10, 0.34, 1.10), fidSite);
    }

    // 12 Slender White Diplomatic Flagpoles on Square White Concrete Pedestals (2 symmetrical rows of 6 flanking the pools,
    // cleanly offset 1.8 m OUTSIDE each pool's NW/streetward rim on the manicured green lawn!)
    const dipFlagColors = [matPertBlue, matFlagRed, matAgamaGrn, matHeliYellow, matKkpNavy, matColWhite];
    const flagRows = [
      // SW pool NW streetward lawn margin (strictly outside w1248239459)
      [624.5, -1023.2, 634.5, -1012.2],
      // NE pool NW streetward lawn margin (strictly outside w1248239460)
      [645.2, -1054.8, 656.0, -1063.2],
    ];
    for (let rIdx = 0; rIdx < flagRows.length; rIdx++) {
      const [x0, z0, x1, z1] = flagRows[rIdx];
      const nPoles = 6;
      for (let i = 0; i < nPoles; i++) {
        const t = i / (nPoles - 1);
        const fx = x0 + (x1 - x0) * t;
        const fz = z0 + (z1 - z0) * t;
        if (!roadFree(fx, fz, 0.55) || inZoneWater(fx, fz, 0.25)) continue;
        const pf = frame(fx, fz, KEMENLU_NE_YAW);
        // Crisp square white concrete pedestal + slender tapered white diplomatic mast + gold finial
        LMK.put(matMarbleWht, box(pf, 0, 0, -0.15, 0.72, 0.74, 0.72), fidSite);
        LMK.put(matColWhite,  cyl(fx, fz, 0.58, 8.2, 0.052, 0.082, 8), fidSite);
        LMK.put(goldM,        new THREE.SphereGeometry(0.11, 6, 5).translate(fx, 8.84, fz), fidSite);
        // Refined diplomatic ASEAN/international banner (1.45 m x 0.90 m — legible at 20m ortho without crowding!)
        const fMatTop = dipFlagColors[(rIdx * 3 + i) % dipFlagColors.length];
        const fMatBot = dipFlagColors[(rIdx * 3 + i + 2) % dipFlagColors.length];
        const bFr = frame(fx, fz, 0.42);
        LMK.put(fMatTop, box(bFr, 0.78, 0, 8.24, 1.42, 0.44, 0.04), fidSite);
        LMK.put(fMatBot, box(bFr, 0.78, 0, 7.80, 1.42, 0.44, 0.04), fidSite);
      }
    }

    // Skeletal Metallic Globe Sculpture on White Pedestal at NW corner of flagpole lawn (observed May 2025 / Mar 2020)
    if (roadFree(648.5, -1064.5, 1.0) && !inZoneWater(648.5, -1064.5, 1.0)) {
      const gx = 648.5, gz = -1064.5;
      const gf = frame(gx, gz, KEMENLU_NE_YAW);
      LMK.put(matMarbleWht,  box(gf, 0, 0, -0.15, 1.9, 0.45, 1.9), fidSite);
      LMK.put(matColWhite,   cyl(gx, gz, 0.30, 1.15, 0.48, 0.58, 10), fidSite);
      LMK.put(matChromeSteel, new THREE.TorusGeometry(0.92, 0.055, 6, 18).translate(gx, 2.42, gz), fidSite);
      LMK.put(matChromeSteel, new THREE.TorusGeometry(0.92, 0.055, 6, 18).rotateY(Math.PI * 0.5).translate(gx, 2.42, gz), fidSite);
      LMK.put(matChromeSteel, new THREE.TorusGeometry(0.92, 0.055, 6, 18).rotateX(Math.PI * 0.5).translate(gx, 2.42, gz), fidSite);
    }
  }

  /* 2D) LAPANGAN TENIS KEMENLU RI (`w490035244` @ NE corner: green surround + red-clay playing court + net + posts!) */
  {
    const tcRec = (REC.a || []).find(a => a.id === 'w490035244');
    if (tcRec?.r?.[0]) {
      const rg = orient(tcRec.r.map(pts2))[0];
      const o = obbOf(rg);
      if (obbClearOfRoad(o.cx, o.cz, o.a, o.L * 0.92, o.W * 0.92, 0.35)) {
        const tf = frame(o.cx, o.cz, o.a);
        const cL = Math.min(33.0, o.L - 1.2), cW = Math.min(25.2, o.W - 1.2);
        // Raised granite court surround + crisp green perimeter + red-clay inner playing court (2026 Satellite!)
        LMK.put(matGraniteLt,   box(tf, 0, 0, -0.15, cL + 0.9, 0.28, cW + 0.9), fidSite);
        LMK.put(matTennisGreen, box(tf, 0, 0,  0.13, cL, 0.04, cW), fidSite);
        const playL = Math.min(23.8, cL * 0.72), playW = Math.min(11.0, cW * 0.48);
        LMK.put(matTennisRed,   box(tf, 0, 0,  0.17, playL, 0.03, playW), fidSite);
        // Crisp white court baselines, sidelines & center service line
        for (const s of [-1, 1]) {
          LMK.put(matColWhite, box(tf, s * playL * 0.5, 0, 0.20, 0.10, 0.02, playW), fidSite);
          LMK.put(matColWhite, box(tf, 0, s * playW * 0.5, 0.20, playL, 0.02, 0.10), fidSite);
          LMK.put(matColWhite, box(tf, s * playL * 0.27, 0, 0.20, 0.09, 0.02, playW * 0.75), fidSite);
        }
        LMK.put(matColWhite, box(tf, 0, 0, 0.20, playL * 0.54, 0.02, 0.09), fidSite);
        // Center tennis net & dark steel posts
        for (const sv of [-playW * 0.56, playW * 0.56]) {
          LMK.put(matAluDark, cyl(...tf.P(0, sv), 0.17, 1.15, 0.055, 0.055, 6), fidSite);
        }
        LMK.put(matColWhite, box(tf, 0, 0, 1.16, 0.08, 0.10, playW * 1.12), fidSite);
        LMK.put(matAluDark,  box(tf, 0, 0, 0.35, 0.04, 0.80, playW * 1.10), fidSite);
        // Perimeter court fence posts & corner floodlight poles
        for (const su of [-cL * 0.48, 0, cL * 0.48]) {
          for (const sv of [-cW * 0.48, cW * 0.48]) {
            const [fx, fz] = tf.P(su, sv);
            if (roadFree(fx, fz, 0.45)) {
              const isCorner = su !== 0;
              LMK.put(matForestIron, cyl(fx, fz, 0.14, isCorner ? 6.4 : 3.2, 0.06, 0.07, 6), fidSite);
              if (isCorner) LMK.put(lbGlow, box(tf, su, sv, 6.45, 0.52, 0.24, 0.32), fidSite);
            }
          }
        }
      }
    }
  }

  /* 2E) CURATED TROPICAL CAMPUS TREES, ROYAL PALMS & SHRUB MASSING (VERIFIED AGAINST 2026 SATELLITE!)
         Replaces random B4 scatter over Kemlu with rich, intentional, tree-clearance-verified greenery
         lining Jl. Taman Pejambon, framing the ceremonial lawn, north parking lot, & Kali Ciliwung! */
  {
    const tcRec = (REC.a || []).find(a => a.id === 'w490035244');
    const tcRing = tcRec?.r?.[0] ? orient(tcRec.r.map(pts2))[0] : null;
    const kemluPools = (REC.a || []).filter(a => a.id === 'w1248239459' || a.id === 'w1248239460')
      .map(a => a.r?.[0] ? orient(a.r.map(pts2))[0] : null).filter(Boolean);
    const inKemluKeepClear = (x, z) => {
      if (tcRing && inRing(x, z, tcRing)) return true;
      if (kemluPools.some(rg => inRing(x, z, rg))) return true;
      // Preserve clean central sightline between Gedung Pancasila portico, Sang Saka flagpole & Jl. Taman Pejambon monument
      if (Math.hypot(x - 646.5, z + 1042.5) < 8.5 || Math.hypot(x - 634.2, z + 1046.8) < 6.0) return true;
      return false;
    };
    const kemluTrees = [
      // Lush tropical boulevard canopy & palms framing Jl. Taman Pejambon perimeter (matching 2026 Satellite!)
      [684, -1112, 7, 1.06], [674, -1098, 3, 1.08], [666, -1086, 7, 1.04],
      [646, -1069, 3, 1.04], [619, -1036, 7, 1.08], [610, -1024, 3, 1.06],
      [602, -1011, 7, 1.04], [594,  -994, 7, 1.02], [588,  -976, 11, 1.04],
      [587,  -958, 7, 1.04], [586,  -938, 3, 1.04], [586,  -916, 7, 1.00],
      // Ceremonial front lawn outer corner framing palms & tropical shade trees
      [672, -1068, 3, 1.05], [678, -1056, 3, 1.02], [652, -1072, 7, 0.98],
      [626, -1006, 7, 1.02], [614,  -996, 11, 1.02], [612,  -976, 7, 1.00],
      [636,  -998, 3, 1.02], [648,  -996, 3, 0.96],
      // North Parking Lot & Lapangan Tenis perimeter lush tropical shade canopy
      [732, -1130, 7, 1.08], [718, -1128, 11, 1.06], [704, -1126, 7, 1.04],
      [696, -1114, 3, 1.02], [728, -1108, 3, 1.00], [744, -1090, 7, 1.02],
      [780, -1126, 7, 1.04], [790, -1110, 11, 1.02], [768, -1084, 3, 0.98],
      [744, -1076, 3, 0.98],
      // Kali Ciliwung riverfront & south campus shade belt
      [776, -1024, 7, 1.04], [750,  -984, 11, 1.00], [716,  -960, 7, 1.02],
      [702,  -946, 11, 1.00], [684,  -926, 7, 1.00], [666,  -906, 7, 1.00],
      [646,  -894, 11, 0.98],
    ];
    for (let i = 0; i < kemluTrees.length; i++) {
      const [tx, tz, kind, sc] = kemluTrees[i];
      // Check against real buildings (>=3.1 m), roads (>=2.1 m), water (>=1.9 m), and our explicit keep-clear zones!
      if (!spotClear(tx, tz, 3.1, 2.1, 1.9) || inKemluKeepClear(tx, tz)) continue;
      ctx.state.EXTRA_TREES.push([tx, tz, kind, sc, 1.0, 2]);
      if (i % 2 === 0 && window.__EXTRA_SHRUBS) {
        window.__EXTRA_SHRUBS.push([tx + 1.1, 0.14, tz - 0.9, i * 0.8, 1.15, 0.78, 1.10, 0.16, 0.44, 0.16, 'shrub']);
      }
    }
  }
}
