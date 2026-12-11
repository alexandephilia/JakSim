import * as THREE from 'three';
import { getBuildingSiteContext } from '../arch/site-context.js';
import { put3DText } from './text-3d.js';
import { initJuandaHalte } from './juanda-halte.js';

/**
 * Kawasan Pasar Baru (1820 Heritage Trade Corridor, Jl. Pasar Baru, Jl. Antara, Jl. Pos, Jl. Kesenian, Jl. Dr. Sutomo):
 * Parcel-Aware Semantic Tectonic Architecture + Contextual Environmental Composition.
 *
 * Verified against Google Maps Satellite (Airbus/CNES 2026) & Chrome Street View (Apr–May 2025):
 *   - Corner Heritage Ruko & Alfamart 63 Jl. Antara (w504917322): pale-cream colonial triple-arch upper facade,
 *     pediment gable, brown brick steps, recessed shopfront, & Alfamart red-blue-yellow fascia.
 *   - Jl. Pasar Baru & Jl. Antara / Jl. Pos Utara heritage Betawi-Tionghoa-Dutch shophouses (Dutch stepped/bell gables,
 *     Art Deco stucco ribs, recessed ground kaki-lima arcades, colorful shop awnings, terracotta & zinc roofs).
 *   - Masjid Assyafi'iyah Pasar Baru (w506586885) & Hotel Bunga Bunga (w506586867).
 *   - Kampus SMK Negeri 27 Jakarta Pusat & P2KPTK2 (w155112804, w155112794, w155112789, w121551471):
 *     deep brown-terracotta pitched heritage school wings, cream colonnades, upacara courtyard & blue-white gate.
 *   - Kantor Pusat PT Kimia Farma (w121551457), Prima Graha Persada (w121551481), & Prijadi Praptosuhardjo I (w155112791).
 *   - Dual-bank Kali Ciliwung waterfront promenade (Jl. Pos red-brick sidewalk, black-gold bollards, white scalloped
 *     colonial wall, dark-green canal guardrails, classic street lamps, benches & road/water-safe canopy trees).
 *
 * Strict JakSim contracts: ZERO Math.random(), ZERO literal patch() keys, PLINTH_EMBED_Y = -0.15 m,
 * recessed glazing >= 0.45 m, Stage-1 trees -> ctx.state.EXTRA_TREES.
 */

export const PASAR_BARU_CURATION = {
  /* ---- 1) KORIDOR HERITAGE JL. PASAR BARU · JL. ANTARA · JL. POS UTARA (19 bangunan) ---- */
  w504917322: { n: 'Ruko Kolonial 63 Jl. Antara · Alfamart Pasar Baru', h: 10.5, st: 3, t: 'commercial', own: true, note: 'Ruko cagar budaya sudut Jl. Antara–Pasar Baru (Apr 2025 Street View): 2 lantai krem pucat, 3 jendela lengkung berpedimen segitiga, tangga bata, & gerai Alfamart.' },
  w506586938: { n: 'Ruko Heritage Pasar Baru · Gable Belanda Timur', h: 10.5, st: 3, t: 'commercial', own: true, note: 'Ruko warisan Belanda–Tionghoa ber-gable bergelombang (stepped/bell gable) krem-kuning di mulut Jl. Antara & Jl. Pasar Baru.' },
  w506586932: { n: 'Deret Toko Tekstil & Sepatu Jl. Antara Timur', h: 8.5, st: 2, t: 'commercial', own: true, note: 'Deret ruko tekstil & sepatu 2–3 lantai ber-arkade kaki lima & kanopi kain Jl. Antara.' },
  w506586933: { n: 'Ruko Art Deco Jl. Pos Utara II', h: 9.5, st: 2, t: 'commercial', own: true, note: 'Ruko Art Deco 2–3 lantai ber-pita stuko horizontal & atap genteng terakota Jl. Pos Utara II.' },
  w506586894: { n: 'Graha Aruna · Koridor Jl. Antara', h: 12.5, st: 3, t: 'commercial', own: true, note: 'Gedung komersial 3–4 lantai Graha Aruna menghadap tepi utara Kanal Ciliwung (Jl. Antara) ber-fasad krem-putih & kanopi.' },
  w506586895: { n: 'Ruko Niaga & Optik Jl. Antara Tengah', h: 9.5, st: 2, t: 'commercial', own: true, note: 'Ruko optik & jam tangan heritage 2–3 lantai ber-jendela krepyak & kanopi tepi kanal Jl. Antara.' },
  w506586896: { n: 'Ruko Kolonial & Penjahit Pasar Baru', h: 9.0, st: 2, t: 'commercial', own: true, note: 'Ruko penjahit & kain sari kolonial ber-atap terakota & kisi ventilasi klasik Jl. Antara.' },
  w506586880: { n: 'Ruko Kuliner & Toko Bahan Jl. Antara Barat', h: 9.0, st: 2, t: 'commercial', own: true, note: 'Ruko kuliner & perdagangan 2–3 lantai ber-arkade teduh tepi utara Kanal Ciliwung.' },
  w506586881: { n: 'Ruko Art Deco Jl. Antara Barat B', h: 9.5, st: 2, t: 'commercial', own: true, note: 'Ruko Art Deco 3 lantai ber-lis parapet bertingkat & jendela kaca tersembunyi Jl. Antara.' },
  w506586879: { n: 'Blok Niaga Pasar Baru Barat (Jl. Pos Utara)', h: 12.0, st: 3, t: 'commercial', own: true, note: 'Blok niaga & gudang tekstil 3–4 lantai ber-fasad tropis modern & atap limasan terakota Jl. Pos Utara.' },
  w506586874: { n: 'Ruko Pojok Jl. Pos Utara I · Jl. Antara', h: 11.5, st: 3, t: 'commercial', own: true, note: 'Ruko sudut 3 lantai ber-chamfer Art Deco & teras kaki lima menghadap pertemuan Jl. Pos Utara I dan Jl. Antara.' },
  w506586875: { n: 'Ruko Kopitiam & Bengkel Jl. Antara', h: 7.5, st: 2, t: 'commercial', own: true, note: 'Ruko kolonial rendah 2 lantai ber-atap terakota & kanopi kain Jl. Antara.' },
  w506586864: { n: 'Ruko Kafe & Penginapan Jl. Antara Barat', h: 9.5, st: 2, t: 'commercial', own: true, note: 'Ruko komersial & penginapan 3 lantai koridor Jl. Antara Barat dekat Hotel Bunga Bunga.' },
  w506586867: { n: 'Hotel Bunga Bunga Pasar Baru', h: 11.5, st: 3, t: 'hotel', own: true, note: 'Hotel Bunga Bunga (Jl. Antara / Jl. Pos Utara): bangunan penginapan heritage 3–4 lantai ber-fasad krem-terakota & kanopi masuk.' },
  w506586885: { n: "Masjid Assyafi'iyah Pasar Baru", h: 8.5, st: 2, t: 'mosque', own: true, note: "Masjid Assyafi'iyah kawasan permukiman & niaga Pasar Baru Utara: dinding putih-krem, busur lengkung islami, kubah hijau-perak, & menara ramping." },
  w506586920: { n: 'Ruko Galeri Pos Utara II A', h: 10.5, st: 3, t: 'commercial', own: true, note: 'Ruko komersial 3 lantai koridor dalam Jl. Pos Utara II.' },
  w506586921: { n: 'Ruko Galeri Pos Utara II B', h: 9.0, st: 2, t: 'commercial', own: true, note: 'Ruko niaga 2–3 lantai beratap limasan terakota koridor Jl. Pos Utara II.' },
  w506586922: { n: 'Ruko Galeri Pos Utara II C', h: 9.0, st: 2, t: 'commercial', own: true, note: 'Ruko niaga & tekstil 2–3 lantai koridor Jl. Pos Utara II.' },
  w506586966: { n: 'Blok Ruko Jl. Poseng I Pasar Baru', h: 11.5, st: 3, t: 'commercial', own: true, note: 'Blok ruko perdagangan 3 lantai ber-arkade & atap terakota koridor Jl. Poseng I.' },

  /* ---- 2) KORIDOR JL. POS · JL. KESENIAN · JL. DR. SUTOMO (13 gedung pendidikan, korporat & heritage) ---- */
  w155112804: { n: 'SMK Negeri 27 Jakarta Pusat · Gedung Utama', h: 12.5, st: 3, t: 'school', own: true, note: 'Kompleks SMK Negeri 27 Jakarta Pusat (Jl. Dr. Sutomo No. 1): sayap sekolah kolonial-tropis beratap genteng cokelat-terakota tua, selasar lengkung, & halaman upacara.' },
  w155112794: { n: 'SMK Negeri 27 Jakarta Pusat · Gedung Praktik & Aula', h: 16.5, st: 4, t: 'school', own: true, note: 'Gedung praktik perhotelan/kuliner & aula 4 lantai SMKN 27 Jakarta ber-fasad putih-biru DKI & atap perisai terakota gelap.' },
  w155112789: { n: 'P2KPTK2 Dinas Pendidikan DKI Jakarta', h: 10.5, st: 3, t: 'school', own: true, note: 'Pusat Pengembangan Kompetensi Pendidik, Tenaga Kependidikan & Kejuruan DKI Jakarta (Jl. Dr. Sutomo): gedung dinas pendidikan beratap limasan terakota & kanopi.' },
  w121551471: { n: 'Gedung PKPT Pasar Baru · Kompleks Sutomo', h: 10.5, st: 3, t: 'school', own: true, note: 'Gedung PKPT kompleks pendidikan Jl. Dr. Sutomo beratap genteng cokelat-terakota tua & selasar teduh.' },
  w121551457: { n: 'Kantor Pusat PT Kimia Farma Tbk', h: 15.5, st: 4, t: 'office', own: true, note: 'Kantor Pusat PT Kimia Farma Tbk (Jl. Veteran / Jl. Budi Utomo / Jl. Kesenian): gedung korporasi farmasi modernis putih-biru laut ber-aksen oranye, kanopi porte-cochere, & huruf 3D KIMIA FARMA.' },
  w121551481: { n: 'Gedung Prima Graha Persada', h: 14.5, st: 4, t: 'office', own: true, note: 'Gedung perkantoran 4 lantai Prima Graha Persada koridor Jl. Kesenian–Dr. Sutomo ber-fasad kaca biru gelap & sirip batu terang.' },
  w155112791: { n: 'Gedung Prijadi Praptosuhardjo I', h: 17.5, st: 5, t: 'government_office', own: true, note: 'Gedung Prijadi Praptosuhardjo I (Kompleks Kemenkeu / Lapangan Banteng Utara): gedung kementerian 5 lantai putih-krem ber-pilaster modern & dak MEP rapi.' },
  w504917343: { n: 'Paviliun Heritage Jl. Pos · Samping Pos Bloc', h: 10.5, st: 3, t: 'commercial', own: true, note: 'Bangunan heritage kolonial 2–3 lantai pengapit Pos Bloc Jakarta & Gedung Kesenian Jakarta di koridor Jl. Pos.' },
  w504917342: { n: 'Gedung Galeri Jl. Ktr. Pos Besar Barat', h: 10.5, st: 3, t: 'commercial', own: true, note: 'Gedung komersial kolonial putih beratap terakota antara Pos Bloc Jakarta dan Kantor Pos Besar.' },
  w155242917: { n: 'Gedung Annex Pos & Kesenian', h: 10.5, st: 3, t: 'commercial', own: true, note: 'Bangunan penunjang kolonial putih beratap genteng terakota selatan Gedung Kesenian Jakarta.' },
  w155242919: { n: 'Gedung Layanan Kompleks Pos & Katedral', h: 14.5, st: 4, t: 'office', own: true, note: 'Gedung layanan modernis 4 lantai ber-pita kaca tersembunyi & dak MEP gelap sisi barat daya Kantor Pos Besar.' },
  w504917344: { n: 'Sayap Layanan Barat Kantor Pos Besar A', h: 11.5, st: 3, t: 'office', own: true, note: 'Sayap layanan & logistik 3 lantai kompleks Kantor Pos Besar Jl. Ktr. Pos Besar.' },
  w504917345: { n: 'Sayap Layanan Barat Kantor Pos Besar B', h: 9.5, st: 2, t: 'office', own: true, note: 'Gedung penunjang operasional 2–3 lantai kompleks Kantor Pos Besar Pasar Baru.' },
};

export function initPasarBaruDistrict(ctx) {
  const { frame, hollowParapet, polyLimasan } = ctx.LK;
  const {
    LMK, addDet, archGlassPBR, archSolidPBR, box, centroid, cyl, edges, ext,
    goldM, insetRing, lampLM, lbGlow, matAndesite, monasMarble, monasPlazaMat,
    spireM, stoneLM, w1PO, woodLM,
  } = ctx;

  /* ---- Shared PBR Palette (100% archSolidPBR / archGlassPBR -> ZERO new patch() keys!) ---- */
  const matCream     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe6decb, roughness: 0.56, metalness: 0.03 }), 'pbCrm',   { scale: 0.36, wetK: 0.22 });
  const matPaleYel   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xddd2ae, roughness: 0.60, metalness: 0.03 }), 'pbPYel',  { scale: 0.38, wetK: 0.24 });
  const matWhite     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xeeeae1, roughness: 0.48, metalness: 0.04 }), 'pbWht',   { scale: 0.34, wetK: 0.18 });
  const matSage      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc8d2c6, roughness: 0.58, metalness: 0.03 }), 'pbSage',  { scale: 0.36, wetK: 0.22 });
  const matTerraWall = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc25438, roughness: 0.62, metalness: 0.04 }), 'pbTWal',  { scale: 0.38, wetK: 0.24 });
  const matTerraRf   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9a4630, roughness: 0.78, metalness: 0.04 }), 'pbTRf',   { scale: 0.44, wetK: 0.28 });
  const matBrownRf   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x69372a, roughness: 0.80, metalness: 0.04 }), 'pbBRf',   { scale: 0.44, wetK: 0.28 });
  const matZincRf    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x7b8288, roughness: 0.54, metalness: 0.44 }), 'pbZR',    { scale: 0.40, wetK: 0.22 });
  const matRoofDk    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x333942, roughness: 0.74, metalness: 0.10 }), 'pbRfDk',  { scale: 0.46, wetK: 0.26 });
  const matTeak      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.64, metalness: 0.05 }), 'pbTeak',  { scale: 0.38, wetK: 0.22 });
  const matIron      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1e2428, roughness: 0.46, metalness: 0.54 }), 'pbIrn',   { scale: 0.38, wetK: 0.18 });
  const matCanalGrn  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1f5a38, roughness: 0.52, metalness: 0.32 }), 'pbCGrn',  { scale: 0.36, wetK: 0.20 });
  const matBrickWalk = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xa66b5c, roughness: 0.84, metalness: 0.02 }), 'pbBrkW',  { scale: 0.42, wetK: 0.28 });
  const matNavy      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x163a6e, roughness: 0.38, metalness: 0.22 }), 'pbNav',   { scale: 0.36, wetK: 0.18 });
  const matOrange    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe3621c, roughness: 0.42, metalness: 0.10 }), 'pbOrg',   { scale: 0.36, wetK: 0.18 });
  const matAlfaRed   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc61e28, roughness: 0.38, metalness: 0.08 }), 'pbARed',  { scale: 0.36, wetK: 0.18 });
  const matAlfaYel   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xefc022, roughness: 0.42, metalness: 0.08 }), 'pbAYel',  { scale: 0.36, wetK: 0.18 });
  const matDomeGrn   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x267458, roughness: 0.36, metalness: 0.26 }), 'pbDGrn',  { scale: 0.36, wetK: 0.18 });
  const matGlass     = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1b2e3e, roughness: 0.07, metalness: 0.18, ...w1PO }), 'pbGls',   { floorH: 3.5, bayW: 2.0, envBoost: 1.72, nightLit: 1.38 });
  const matShopGls   = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x2a3d4c, roughness: 0.06, metalness: 0.15, ...w1PO }), 'pbShpG',  { floorH: 3.4, bayW: 1.8, envBoost: 1.85, nightLit: 1.65, warmTint: true });
  const AWNING_MATS  = [matAlfaRed, matCanalGrn, matNavy, matOrange];

  /* Resolve canonical street-facing edge using Parcel-Aware `getBuildingSiteContext` when available,
     with deterministic outward-normal fallback toward the nearest Pasar Baru / Antara / Pos street! */
  const resolveFrontEdge = (id, ring, cx, cz, fallbackDir = [0, 1]) => {
    const sc = getBuildingSiteContext ? getBuildingSiteContext(ctx, id) : null;
    const es = edges(ring, 3.5);
    if (!es.length) return null;
    if (sc && sc.parcel && Number.isFinite(sc.parcel.frontEdge) && sc.parcel.frontEdge < ring.length) {
      const a = ring[sc.parcel.frontEdge], b = ring[(sc.parcel.frontEdge + 1) % ring.length];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l >= 3.5) {
        const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5;
        let nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l;
        if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
        return { a, b, l, mx, mz, ox: nx, oz: nz, fr: frame(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0])) };
      }
    }
    let best = null, bestS = -1e9;
    for (const e of es) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
      const scVal = (nx * fallbackDir[0] + nz * fallbackDir[1]) * 3.0 + Math.min(e.l, 32) * 0.03;
      if (scVal > bestS) { bestS = scVal; best = { ...e, mx, mz, ox: nx, oz: nz }; }
    }
    return best;
  };

  /* ---- 1A) CORNER HERITAGE RUKO & ALFAMART 63 JL. ANTARA (w504917322 — VERIFIED sv_pasar_baru_gate.png & sv_pb_gapura.png Apr 2025!) ---- */
  addDet('w504917322', ({ fid, ring, o, cx, cz, scaleR }) => {
    const H = 9.4;
    const gRing = (insetRing && insetRing(ring, 0.52)) || scaleR(ring, 0.96);
    LMK.put(matBrickWalk, ext([scaleR(ring, 1.02)], -0.15, 0.55), fid); // brown-brick threshold steps
    LMK.put(matShopGls,   ext([gRing], 0.55, 3.85), fid);               // recessed ground shopfront
    LMK.put(matGlass,     ext([gRing], 4.25, H - 0.85), fid);           // recessed upper colonial windows
    LMK.put(matPaleYel,   ext([ring], 3.75, 4.65), fid);                // horizontal belt course
    LMK.put(matPaleYel,   ext([ring], H - 0.95, H), fid);               // upper cornice band
    for (const e of edges(ring, 4)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      for (let s = 1.6; s < e.l - 1.2; s += 3.2) {
        LMK.put(matPaleYel, box(e.fr, s, -0.24 * outS, 0.55, 0.52, H - 0.9, 0.44), fid);
        /* Decorative vertical stucco rib band seen in sv_pasar_baru_gate.png */
        LMK.put(matWhite,   box(e.fr, s + 1.6, -0.14 * outS, 4.15, 2.4, 0.42, 0.18), fid);
      }
    }
    /* Official Alfamart red-blue-yellow signboard & rolled white shutter fascia along street-facing front edge */
    const fe = resolveFrontEdge('w504917322', ring, cx, cz, [0, 1]);
    if (fe) {
      const ff = frame(fe.mx + fe.ox * 0.35, fe.mz + fe.oz * 0.35, Math.atan2(fe.oz, fe.ox));
      const sw = Math.min(fe.l * 0.82, 12.0);
      LMK.put(matAlfaRed, box(ff, 0.18, 0, 3.65, 0.24, 0.72, sw), fid);
      LMK.put(matNavy,    box(ff, 0.22, 0, 3.28, 0.24, 0.22, sw), fid);
      LMK.put(matAlfaYel, box(ff, 0.22, 0, 3.06, 0.24, 0.20, sw), fid);
      /* Colonial triangular front pediment gable above cornice (sv_pb_gapura.png left!) */
      LMK.put(matPaleYel, box(ff, -0.25, 0, H, 0.65, 1.85, sw * 0.72), fid);
      LMK.put(matWhite,   box(ff, -0.25, 0, H + 1.82, 0.82, 0.22, sw * 0.76), fid);
      const [sx, sz] = ff.P(0.38, 0);
      put3DText(LMK, matWhite, 'ALFAMART', sx, 3.82, sz, fe.ox, fe.oz, 0.44, 0.08, fid);
    }
    LMK.put(matTerraRf, polyLimasan(ring, H, 2.9, 0.45, 5.2, 4), fid);
  });

  /* ---- 1B) PARCEL-AWARE PASAR BARU HERITAGE RUKO BUILDER (Dutch Bell Gable / Art Deco / Colonial Arcade) ---- */
  const buildPasarBaruRuko = (id, H, wallMat, roofMat, opts = {}) => {
    addDet(id, ({ fid, ring, o, cx, cz, scaleR }) => {
      const gRing = (insetRing && insetRing(ring, 0.52)) || scaleR(ring, 0.96);
      const flH = 3.35;
      LMK.put(matAndesite, ext([scaleR(ring, 1.006)], -0.15, 0.48), fid);
      LMK.put(matShopGls,  ext([gRing], 0.48, 3.75), fid);
      if (H > 4.8) LMK.put(matGlass, ext([gRing], 3.75, H - 0.75), fid);
      for (let y = 3.65; y < H - 0.8; y += flH) {
        LMK.put(wallMat,  ext([scaleR(ring, 1.004)], y, y + 1.08), fid);
        LMK.put(matWhite, ext([scaleR(ring, 1.014)], y + 1.02, y + 1.18), fid);
      }
      LMK.put(wallMat, ext([scaleR(ring, 1.010)], H - 0.82, H), fid);
      for (const e of edges(ring, 4)) {
        const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
        const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
        for (let s = 1.6; s < e.l - 1.2; s += 3.1) {
          LMK.put(wallMat, box(e.fr, s, -0.24 * outS, 0.48, 0.46, H - 0.9, 0.42), fid);
          if (opts.shutters && H >= 7.2) {
            LMK.put(matTeak, box(e.fr, s + 1.55, -0.10 * outS, 4.95, 1.35, 1.85, 0.14), fid);
          }
        }
      }
      /* Street-facing awning, kaki-lima arcade signage & Dutch stepped/bell gable or Art Deco parapet! */
      const fe = resolveFrontEdge(id, ring, cx, cz, opts.frontDir || [0, 1]);
      if (fe) {
        const ff = frame(fe.mx + fe.ox * 0.30, fe.mz + fe.oz * 0.30, Math.atan2(fe.oz, fe.ox));
        const sw = Math.min(fe.l * 0.84, 18.0);
        const awnMat = AWNING_MATS[(opts.awnIdx || 0) % AWNING_MATS.length];
        LMK.put(awnMat,  box(ff, 0.95, 0, 3.28, 1.85, 0.24, sw), fid);
        LMK.put(matIron, box(ff, 0.95, 0, 3.22, 1.88, 0.06, sw + 0.06), fid);
        if (opts.bellGable) {
          /* Authentic Dutch-Tionghoa curved/stepped bell gable (sv_pb_gapura.png right side!) */
          LMK.put(wallMat,  box(ff, -0.25, 0, H, 0.58, 1.65, sw * 0.64), fid);
          LMK.put(wallMat,  box(ff, -0.25, 0, H + 1.65, 0.56, 1.35, sw * 0.40), fid);
          LMK.put(matWhite, box(ff, -0.25, 0, H + 3.00, 0.66, 0.24, sw * 0.44), fid);
          LMK.put(matTeak,  box(ff,  0.08, 0, H + 1.15, 0.16, 1.05, 1.15), fid);
        } else if (opts.artDeco) {
          LMK.put(wallMat,  box(ff, -0.25, 0, H, 0.58, 1.25, sw * 0.85), fid);
          LMK.put(matWhite, box(ff, -0.25, 0, H + 1.25, 0.68, 0.22, sw * 0.48), fid);
        }
        if (opts.signText) {
          const [sx, sz] = ff.P(0.38, 0);
          put3DText(LMK, opts.signCol || goldM, opts.signText, sx, 3.80, sz, fe.ox, fe.oz, 0.40, 0.07, fid);
        }
      }
      if (opts.flatRoof) {
        LMK.put(matRoofDk, ext([ring], H - 0.42, H + 0.05), fid);
        LMK.put(wallMat,   hollowParapet(ring, H - 0.38, H + 0.95, 0.10, 0.72), fid);
      } else {
        LMK.put(roofMat, polyLimasan(ring, H, Math.min(3.2, Math.max(1.8, (o.W || 10) * 0.16)), 0.38, 4.8, 4), fid);
      }
    });
  };

  buildPasarBaruRuko('w506586938', 10.2, matPaleYel,   matTerraRf, { bellGable: true, shutters: true, awnIdx: 0, signText: 'PASAR BARU TEXTILE', frontDir: [0, 1] });
  buildPasarBaruRuko('w506586932',  8.4, matCream,     matTerraRf, { shutters: true, awnIdx: 1, signText: 'SIN LIE SENG', frontDir: [0, 1] });
  buildPasarBaruRuko('w506586933',  9.2, matWhite,     matZincRf,  { artDeco: true, awnIdx: 2, frontDir: [0, 1] });
  buildPasarBaruRuko('w506586894', 12.2, matWhite,     matRoofDk,  { artDeco: true, flatRoof: true, awnIdx: 2, signText: 'GRAHA ARUNA', frontDir: [0.3, 0.95] });
  buildPasarBaruRuko('w506586895',  9.4, matCream,     matTerraRf, { shutters: true, awnIdx: 3, signText: 'OPTIK PASAR BARU', frontDir: [0.3, 0.95] });
  buildPasarBaruRuko('w506586896',  9.0, matPaleYel,   matTerraRf, { bellGable: true, shutters: true, awnIdx: 0, frontDir: [0.3, 0.95] });
  buildPasarBaruRuko('w506586880',  8.8, matSage,      matTerraRf, { shutters: true, awnIdx: 1, signText: 'BAKMI GANG KELINCI', frontDir: [0.3, 0.95] });
  buildPasarBaruRuko('w506586881',  9.5, matCream,     matZincRf,  { artDeco: true, awnIdx: 0, frontDir: [0.3, 0.95] });
  buildPasarBaruRuko('w506586879', 11.8, matWhite,     matTerraRf, { artDeco: true, awnIdx: 2, frontDir: [0.3, 0.95] });
  buildPasarBaruRuko('w506586874', 11.4, matTerraWall, matTerraRf, { artDeco: true, awnIdx: 3, signCol: matWhite, signText: 'PASAR BARU PLAZA', frontDir: [0.3, 0.95] });
  buildPasarBaruRuko('w506586875',  7.4, matPaleYel,   matTerraRf, { shutters: true, awnIdx: 1, frontDir: [0.3, 0.95] });
  buildPasarBaruRuko('w506586864',  9.4, matCream,     matTerraRf, { shutters: true, awnIdx: 0, frontDir: [0.3, 0.95] });
  buildPasarBaruRuko('w506586867', 11.5, matTerraWall, matBrownRf, { artDeco: true, awnIdx: 0, signCol: matWhite, signText: 'HOTEL BUNGA BUNGA', frontDir: [0.3, 0.95] });
  buildPasarBaruRuko('w506586920', 10.4, matCream,     matTerraRf, { artDeco: true, awnIdx: 2, frontDir: [0, 1] });
  buildPasarBaruRuko('w506586921',  8.8, matSage,      matZincRf,  { shutters: true, awnIdx: 1, frontDir: [0, 1] });
  buildPasarBaruRuko('w506586922',  8.8, matPaleYel,   matTerraRf, { shutters: true, awnIdx: 3, frontDir: [0, 1] });
  buildPasarBaruRuko('w506586966', 11.2, matCream,     matTerraRf, { bellGable: true, awnIdx: 0, frontDir: [0, 1] });

  /* ---- 1C) MASJID ASSYAFI'IYAH PASAR BARU (w506586885) ---- */
  addDet('w506586885', ({ fid, ring, cx, cz, scaleR }) => {
    const H = 6.2;
    const gRing = (insetRing && insetRing(ring, 0.48)) || scaleR(ring, 0.94);
    LMK.put(matAndesite, ext([scaleR(ring, 1.02)], -0.15, 0.72), fid);
    LMK.put(matGlass,    ext([gRing], 0.72, H - 0.65), fid);
    LMK.put(matWhite,    ext([ring], 0.72, 1.75), fid);
    LMK.put(matWhite,    ext([ring], H - 0.85, H), fid);
    LMK.put(matWhite,    hollowParapet(ring, H - 0.25, H + 0.78, 0.08, 0.58), fid);
    LMK.put(matRoofDk,   ext([ring], H - 0.35, H + 0.04), fid);
    /* Kubah hijau-perak + tambur oktagonal + mastaka emas */
    LMK.put(matWhite,   new THREE.CylinderGeometry(3.3, 3.5, 1.4, 8).translate(cx, H + 0.72, cz), fid);
    LMK.put(matDomeGrn, new THREE.SphereGeometry(3.15, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54).translate(cx, H + 1.42, cz), fid);
    LMK.put(goldM,      cyl(cx, cz, H + 4.45, 1.45, 0.06, 0.025, 6), fid);
  });

  /* ---- 2A) KAMPUS SMK NEGERI 27 JAKARTA PUSAT & P2KPTK2 (w155112804, w155112794, w155112789, w121551471 — gmaps_sat_pasar_baru.png & sv_pb_sutomo_gkj.png!) ---- */
  const buildSutomoSchoolWing = (id, H, opts = {}) => {
    addDet(id, ({ fid, ring, o, cx, cz, scaleR }) => {
      const gRing = (insetRing && insetRing(ring, 0.55)) || scaleR(ring, 0.968);
      LMK.put(matAndesite, ext([scaleR(ring, 1.005)], -0.15, 1.05), fid);
      LMK.put(matGlass,    ext([gRing], 1.05, H - 0.95), fid);
      for (let y = 1.05; y < H - 1.0; y += 3.45) {
        LMK.put(matCream, ext([scaleR(ring, 1.004)], y, y + 1.18), fid);
      }
      for (const e of edges(ring, 5)) {
        const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
        const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
        for (let s = 2.0; s < e.l - 1.4; s += 3.6) {
          LMK.put(matWhite, box(e.fr, s, -0.26 * outS, 1.05, 0.54, H - 1.85, 0.46), fid);
        }
      }
      LMK.put(matWhite,   ext([scaleR(ring, 1.015)], H - 0.95, H), fid);
      /* Deep brown-terracotta colonial hipped school roofs (gmaps_sat_pasar_baru.png right side!) */
      LMK.put(matBrownRf, polyLimasan(ring, H, 3.8, 0.55, 6.8, 5), fid);
      if (opts.label) {
        const fe = resolveFrontEdge(id, ring, cx, cz, [-0.5, -0.86]);
        if (fe) {
          const ff = frame(fe.mx + fe.ox * 0.45, fe.mz + fe.oz * 0.45, Math.atan2(fe.oz, fe.ox));
          LMK.put(matNavy, box(ff, 1.8, 0, 3.85, 3.6, 0.36, Math.min(12.0, fe.l * 0.5)), fid);
          const [sx, sz] = ff.P(0.35, 0);
          put3DText(LMK, matWhite, opts.label, sx, H - 0.65, sz, fe.ox, fe.oz, 0.56, 0.09, fid);
        }
      }
    });
  };
  buildSutomoSchoolWing('w155112804', 12.2, { label: 'SMK NEGERI 27 JAKARTA' });
  buildSutomoSchoolWing('w155112794', 15.8);
  buildSutomoSchoolWing('w155112789', 10.2, { label: 'P2KPTK2 DKI JAKARTA' });
  buildSutomoSchoolWing('w121551471', 10.2);

  /* ---- 2B) KANTOR PUSAT PT KIMIA FARMA TBK (w121551457) ---- */
  addDet('w121551457', ({ fid, ring, o, cx, cz, scaleR }) => {
    const H = 15.2;
    const gRing = (insetRing && insetRing(ring, 0.55)) || scaleR(ring, 0.965);
    LMK.put(matAndesite, ext([scaleR(ring, 1.006)], -0.15, 1.45), fid);
    LMK.put(matGlass,    ext([gRing], 1.45, H - 1.05), fid);
    for (let y = 1.45; y < H - 1.2; y += 3.45) {
      LMK.put(matWhite, ext([scaleR(ring, 1.004)], y, y + 1.22), fid);
    }
    for (const e of edges(ring, 5)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      for (let s = 2.0; s < e.l - 1.4; s += 3.6) {
        LMK.put(matWhite, box(e.fr, s, -0.24 * outS, 1.45, 0.56, H - 2.35, 0.46), fid);
      }
    }
    /* Corporate Kimia Farma Navy + Orange roof crown + flat waterproof MEP roof */
    LMK.put(matRoofDk, ext([ring], H - 0.48, H + 0.05), fid);
    LMK.put(matNavy,   hollowParapet(ring, H - 0.45, H + 0.85, 0.10, 0.95), fid);
    LMK.put(matOrange, hollowParapet(ring, H + 0.82, H + 1.15, 0.14, 1.02), fid);
    const fe = resolveFrontEdge('w121551457', ring, cx, cz, [-1, 0]);
    if (fe) {
      const ff = frame(fe.mx + fe.ox * 3.2, fe.mz + fe.oz * 3.2, Math.atan2(fe.oz, fe.ox));
      LMK.put(matNavy,   box(ff, 0, 0, 4.15, 6.2, 0.52, 11.5), fid);
      LMK.put(matOrange, box(ff, 3.05, 0, 4.45, 0.18, 0.24, 11.6), fid);
      for (const dv of [-4.6, 4.6]) {
        const [px, pz] = ff.P(2.4, dv);
        LMK.put(matWhite, cyl(px, pz, -0.12, 4.25, 0.24, 0.22, 8), fid);
      }
      const [sx, sz] = ff.P(3.22, 0);
      put3DText(LMK, matWhite, 'KIMIA FARMA', sx, 4.22, sz, fe.ox, fe.oz, 0.56, 0.09, fid);
    }
  });

  /* ---- 2C) MODERNIST CIVIC / COMMERCIAL BLOCKS AROUND POS BLOC, GKJ & KANTOR POS BESAR ---- */
  const buildPasarBaruCivic = (id, H, wallMat, opts = {}) => {
    addDet(id, ({ fid, ring, o, cx, cz, scaleR }) => {
      const gRing = (insetRing && insetRing(ring, 0.52)) || scaleR(ring, 0.968);
      LMK.put(matAndesite, ext([scaleR(ring, 1.005)], -0.15, 1.25), fid);
      LMK.put(matGlass,    ext([gRing], 1.25, H - 0.95), fid);
      for (let y = 1.25; y < H - 1.1; y += 3.45) {
        LMK.put(wallMat, ext([scaleR(ring, 1.003)], y, y + 1.20), fid);
      }
      for (const e of edges(ring, 5)) {
        const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
        const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
        for (let s = 2.0; s < e.l - 1.4; s += 3.6) {
          LMK.put(wallMat, box(e.fr, s, -0.24 * outS, 1.25, 0.54, H - 2.1, 0.44), fid);
        }
      }
      if (opts.hipRoof) {
        LMK.put(matTerraRf, polyLimasan(ring, H, 3.0, 0.42, 5.2, 4), fid);
      } else {
        LMK.put(matRoofDk, ext([ring], H - 0.45, H + 0.05), fid);
        LMK.put(wallMat,   hollowParapet(ring, H - 0.42, H + 1.02, 0.10, 0.88), fid);
      }
    });
  };
  buildPasarBaruCivic('w121551481', 14.5, matWhite);
  buildPasarBaruCivic('w155112791', 17.2, matCream);
  buildPasarBaruCivic('w504917343', 10.2, matWhite, { hipRoof: true });
  buildPasarBaruCivic('w504917342', 10.2, matCream, { hipRoof: true });
  buildPasarBaruCivic('w155242917', 10.2, matWhite, { hipRoof: true });
  buildPasarBaruCivic('w155242919', 14.2, matWhite);
  buildPasarBaruCivic('w504917344', 11.2, matCream);
  buildPasarBaruCivic('w504917345',  9.4, matCream);

  /* ---- 3) CONTEXTUAL ENVIRONMENTAL COMPOSITION — KALI CILIWUNG WATERFRONT PROMENADE & JL. POS HERITAGE STREETSCAPE (sv_jl_pos_gkj.png!) ---- */
  {
    const putCanalLamp = (x, z, y0 = 0.20) => {
      LMK.put(matCanalGrn, cyl(x, z, y0 - 0.12, 0.65, 0.20, 0.14, 6), -1);
      LMK.put(matCanalGrn, cyl(x, z, y0 + 0.50, 4.10, 0.075, 0.055, 6), -1);
      LMK.put(lampLM,      new THREE.SphereGeometry(0.24, 8, 6).translate(x, y0 + 4.72, z), -1);
      LMK.put(goldM,       new THREE.ConeGeometry(0.28, 0.18, 8).translate(x, y0 + 4.98, z), -1);
    };

    /* Jl. Pos South Sidewalk Heritage Scalloped White Wall + Red-Brick Strip + Black-Gold Bollards (sv_jl_pos_gkj.png right side!)
       Runs strictly along the south sidewalk edge from Pos Bloc / Santa Ursula (618, -1844) -> (724, -1902), 100% clear of Jl. Pos & GKJ turn lanes! */
    const sx0 = 618.0, sz0 = -1844.0, sx1 = 724.0, sz1 = -1902.0;
    const sdx = sx1 - sx0, sdz = sz1 - sz0, sL = Math.hypot(sdx, sdz);
    const sAng = Math.atan2(sdz, sdx);
    const fPosSw = frame((sx0 + sx1) * 0.5, (sz0 + sz1) * 0.5, sAng);
    /* Red-brick patterned pedestrian sidewalk paving strip */
    LMK.put(matBrickWalk, box(fPosSw, 0, 0, -0.14, sL, 0.30, 3.2), -1);
    /* Signature black-and-gold heritage bollards lining the curb edge (sv_jl_pos_gkj.png!) */
    for (let u = -sL * 0.48; u <= sL * 0.48; u += 4.2) {
      const [bx, bz] = fPosSw.P(u, -1.32);
      LMK.put(matIron, cyl(bx, bz, 0.14, 0.88, 0.085, 0.075, 6), -1);
      LMK.put(goldM,   new THREE.SphereGeometry(0.095, 6, 5).translate(bx, 1.06, bz), -1);
    }
    /* Classic white scalloped/arched colonial perimeter wall behind Pos Bloc / Santa Ursula sidewalk */
    for (let u = -sL * 0.46; u <= sL * 0.46; u += 4.6) {
      LMK.put(matWhite, box(fPosSw, u, 1.48, 0.12, 0.46, 2.25, 0.46), -1);
      LMK.put(matWhite, box(fPosSw, u + 2.3, 1.48, 0.12, 4.15, 1.68, 0.24), -1);
    }
    for (let u = -sL * 0.44; u <= sL * 0.44; u += 16.0) {
      const [lx, lz] = fPosSw.P(u, -0.65);
      putCanalLamp(lx, lz, 0.18);
    }

    /* Canal Guardrails & Glodokan Tiang Trees along Kali Ciliwung Jl. Pos & Jl. Antara banks (pushed safely to EXTRA_TREES!) */
    const nBank0 = [545, -1878], nBank1 = [758, -1972];
    const ndx = nBank1[0] - nBank0[0], ndz = nBank1[1] - nBank0[1], nL = Math.hypot(ndx, ndz);
    const fAnt = frame((nBank0[0] + nBank1[0]) * 0.5, (nBank0[1] + nBank1[1]) * 0.5, Math.atan2(ndz, ndx));
    for (let u = -nL * 0.46; u <= nL * 0.46; u += 18.0) {
      const [lx, lz] = fAnt.P(u, 0.5);
      putCanalLamp(lx, lz, 0.20);
    }
    if (ctx.state?.EXTRA_TREES) {
      for (let u = -sL * 0.45; u <= sL * 0.45; u += 14.5) {
        const [tx, tz] = fPosSw.P(u, -8.8); // northern canal verge across Jl. Pos (sv_jl_pos_gkj.png left Glodokan row!)
        ctx.state.EXTRA_TREES.push([tx, tz, 'glodokan', 0.92, 0.22]);
      }
      for (let u = -nL * 0.42; u <= nL * 0.42; u += 19.0) {
        const [tx, tz] = fAnt.P(u, -1.6);
        ctx.state.EXTRA_TREES.push([tx, tz, 'ketapang_tier', 0.86, 0.22]);
      }
      /* SMKN 27 & Kimia Farma compound shade trees */
      ctx.state.EXTRA_TREES.push([958, -1822, 'ketapang_tier', 0.95, 0.22]);
      ctx.state.EXTRA_TREES.push([990, -1845, 'palem', 0.92, 0.22]);
      ctx.state.EXTRA_TREES.push([902, -1795, 'palem', 0.90, 0.22]);
    }

    /* SMKN 27 Upacara Flagpole & Courtyard Plaza (between w155112804 & w155112789) */
    LMK.put(monasPlazaMat, new THREE.BoxGeometry(24.0, 0.28, 18.0).translate(978, 0.04, -1845), -1);
    LMK.put(monasMarble,   cyl(978, -1845, 0.18, 0.65, 0.85, 0.72, 8), -1);
    LMK.put(spireM,        cyl(978, -1845, 0.80, 11.5, 0.075, 0.04, 8), -1);
  }
  /* Halte Juanda rides this task: same central stage, and its skybridge lands on the Pasar Baru side of Jl. Juanda. */
  initJuandaHalte(ctx);
}
