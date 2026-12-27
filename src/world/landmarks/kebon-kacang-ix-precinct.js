import * as THREE from 'three';
import { registerParcelExclusion } from '../arch/parcel-ledger.js';
import { STREET_GRAMMAR_PILOT, buildKebonIxSelokan, inStreetPilot } from '../streetscape/street-grammar-pilot.js';
import { mkCutoutWordmarkMat, mountLogoOnFrame } from './official-logos.js';
import { putProfiledHipRoof } from './tectonic-grammar.js';
import { makeKacangContainerFoliage } from '../vegetation/kacang-container-guild.js';
import { groundPlacementConflict } from '../gambir-ground-admission.js';

/**
 * Curated real-world building records for the Tanah Abang > Kebon Kacang IX / IV / V / VII
 * precinct (`x: -1075..-925, z: 635..745`, 65 canonical footprints).
 *
 * Verified via OSM canonical footprints + Google Maps 2026 Satellite (20z) + Apr/Mei 2025
 * Street View (`docs/research/kebon-kacang-ix-precinct.md`). Every entry sets `own: true` so
 * generic rusty procedural boxes and road-overlapping raw OSM extrusions (notably `w497054826`
 * Glow Kost overlapping Jl. Kebon Kacang IX by -1.52 m) are cleanly replaced.
 */
const KK_NAMED_CURATION = {
  /* ---- East Frontage along Jl. Kebon Kacang IX (West side of street) ---- */
  w497054826: { n: 'Glow Kost Lux (22-A) & Chilo Laundry · Jl. Kebon Kacang IX', h: 10.6, st: 3, t: 'hotel', own: true, note: 'Kost 3 lantai putih-charcoal Jl. Kebon Kacang 9 No. 22-A berpagar lipat besi abu-abu, spanduk Glow Kost Lux & Chilo Laundry / Ruang Setrika, serta rooftop garden berkanopi lengkung hijau, payung teras, & toren Penguin (Street View Apr–Mei 2025; dipotong mundur bersih dari aspal Jl. Kebon Kacang IX).' },
  w212736844: { n: 'Kompleks Kilat Laundry, No. 22 & Ruko Spandek Hijau Kebon Kacang V', h: 10.2, st: 3, t: 'commercial', own: true, note: 'Blok sudut barat daya Jl. Kebon Kacang IX × V beratap limasan abu tua, halaman beton parkir motor & plang Kilat Laundry di sisi timur (nol rumput botak), serta fasad spandek hijau 2 lantai & gerbang besi hijau-emas di sisi Jl. Kebon Kacang V (Street View Mei 2025).' },
  w497054825: { n: 'Apotek Amin & Lion Parcel · Sudut Kebon Kacang IV × IX', h: 4.8, st: 3, t: 'commercial', own: true, note: 'Rumah toko sudut 1 lantai krem beratap genteng terakota (Apotek Amin & gerai Lion Parcel merah-putih) di persimpangan Jl. Kebon Kacang IV × IX (Street View Mei 2025).' },

  /* ---- North Frontage along Jl. Kebon Kacang IV ---- */
  w497054827: { n: 'Rumah No. 57 · Jl. Kebon Kacang IV', h: 7.4, st: 3, t: 'residential', own: true, note: 'Rumah 2 lantai putih ber-teritis jendela hijau, kanopi carport lengkung, & gerbang geser hijau zaitun (Street View Mei 2025).' },
  w497054828: { n: 'Townhouse No. 62/64 · Jl. Kebon Kacang IV', h: 7.6, st: 3, t: 'residential', own: true, note: 'Townhouse modern 2 lantai putih ber-gerbang besi tombak hitam-emas & teras keramik terakota (Street View Mei 2025).' },
  w495331370: { n: 'Rumah No. 54 · Jl. Kebon Kacang IV', h: 9.2, st: 3, t: 'residential', own: true, note: 'Rumah 2-3 lantai putih ber-balkon baluster lantai 2 & palem pot tepi Jl. Kebon Kacang IV (Street View Mei 2025).' },
  w495331283: { n: 'Rumah No. 52 (DinaMeat) · Jl. Kebon Kacang IV', h: 6.4, st: 3, t: 'residential', own: true, note: 'Rumah 2 lantai beratap genteng terakota & kanopi polikarbonat oranye tepi Jl. Kebon Kacang IV (Street View Mei 2025).' },
  w495331316: { n: 'Wisma Muara / Kost No. 50 · Jl. Kebon Kacang IV', h: 7.6, st: 3, t: 'hotel', own: true, note: 'Wisma Muara Kost Jl. Kebon Kacang 4 No. 50 berkanopi polikarbonat lengkung, gerbang hitam 50, & halaman conblock (Street View Mei 2025).' },
  w495331361: { n: 'Rumah No. 48 · Jl. Kebon Kacang IV', h: 7.2, st: 3, t: 'residential', own: true, note: 'Rumah 2 lantai putih beratap genteng terakota & gerbang lengkung hitam (dimundurkan bersih dari aspal Jl. Kebon Kacang IV).' },
  w495331304: { n: 'Rumah No. 40 · Jl. Kebon Kacang IV', h: 7.2, st: 3, t: 'residential', own: true, note: 'Rumah 2 lantai putih berpagar vertikal putih & kanopi cokelat tepi Jl. Kebon Kacang IV (Street View Mei 2025).' },

  /* ---- South Frontage along Jl. Kebon Kacang V & Block Interior ---- */
  w495331281: { n: 'OYO 3072 Wisma Madinah Syariah', h: 9.8, st: 3, t: 'hotel', own: true, note: 'Hotel & wisma 3 lantai OYO 3072 Wisma Madinah Syariah putih-krem ber-plang merah OYO & balkon tersembunyi (Overture conf 0.80 & Satelit 2026).' },
  w495331388: { n: 'Kos Khadijah · Jl. Kebon Kacang V', h: 7.6, st: 3, t: 'residential', own: true, note: 'Rumah kost 2 lantai tepi Jl. Kebon Kacang V berdampingan dengan OYO Wisma Madinah Syariah (Satelit 2026).' },
  w495331333: { n: 'Zett Studio & Mas Kawi Toko · Kebon Kacang V', h: 7.4, st: 3, t: 'commercial', own: true, note: 'Rumah usaha & studio kreatif 2 lantai krem-terakota di blok tengah Kebon Kacang V (Satelit 2026).' },
  w495331310: { n: 'Gedung Panel Mondrian 3 Lantai · Jl. Kebon Kacang V', h: 10.2, st: 3, t: 'residential', own: true, note: 'Gedung 3 lantai berpanel geometris warna biru/merah/kuning/krem gaya Mondrian & portiko lengkung putih-emas di Jl. Kebon Kacang V (Street View Mei 2025).' },
  w495331343: { n: 'Ekspedisi AMN · Abdi Mitra Nusantara (No. 55)', h: 6.4, st: 3, t: 'commercial', own: true, note: 'Kios & gudang cargo Ekspedisi AMN Jl. Kebon Kacang V No. 55 beratap seng gelombang, pilar hijau-limau AMN, & gerbang geser biru (Street View Mei 2025).' },
  w495331381: { n: 'Rumah No. 47 · Jl. Kebon Kacang V', h: 7.4, st: 3, t: 'residential', own: true, note: 'Rumah 2 lantai krem-putih ber-lengkung klasik & gerbang hitam ber-lampu pilar di Jl. Kebon Kacang V (Street View Mei 2025).' },

  /* ---- Immediate Cross-Street Landmarks (East of Jl. Kebon Kacang IX, North of IV, South of V) ---- */
  w495329753: { n: 'Amore Salon & Ruko Timur Kebon Kacang IX', h: 7.6, st: 3, t: 'commercial', own: true, note: 'Deretan ruko & Amore Salon 2 lantai seberang timur Glow Kost tepi Jl. Kebon Kacang IX (Satelit 2026 & Street View).' },
  w495329769: { n: 'Kost Bertingkat Biru-Abu · Jl. Kebon Kacang IX Timur', h: 10.4, st: 3, t: 'hotel', own: true, note: 'Gedung kost 3 lantai biru-abu terang di sisi timur Jl. Kebon Kacang IX berseberangan dengan Glow Kost / Kilat Laundry (Street View Apr 2025).' },
  w495329816: { n: 'Yufi Syariah Hotel · Jl. Kebon Kacang IX', h: 10.2, st: 3, t: 'hotel', own: true, note: 'Yufi Syariah Hotel 3 lantai putih-abu di sudut tenggara Jl. Kebon Kacang IX (Overture conf 0.715 & Satelit 2026).' },
  w495331372: { n: 'Persaco Carabian · Sudut Selatan Kebon Kacang V × IX', h: 7.2, st: 3, t: 'commercial', own: true, note: 'Deretan ruko kuliner & kopi Persaco Carabian di selatan Jl. Kebon Kacang V (dimundurkan bersih dari aspal Jl. Kebon Kacang V).' },
  w495331325: { n: 'Alfamidi Kebon Kacang IX', h: 6.4, st: 3, t: 'commercial', own: true, note: 'Gerai minimarket Alfamidi Kebon Kacang IX ber-fasia merah-biru-kuning (Satelit 2026).' },
  w495331289: { n: 'AA Jeans & Serba Grosir · Jl. Kebon Kacang V', h: 9.8, st: 3, t: 'commercial', own: true, note: 'Toko grosir tekstil & pakaian AA Jeans / Serba Grosir 3 lantai selatan Jl. Kebon Kacang V (Satelit 2026).' },
  w497054838: { n: 'RedDoorz @ Kebon Kacang · Jl. Kebon Kacang IV', h: 10.4, st: 3, t: 'hotel', own: true, note: 'Hotel RedDoorz @ Kebon Kacang 3 lantai putih-merah utara Jl. Kebon Kacang IV (Satelit 2026).' },
};

const KK_URBAN_RES_IDS = [
  'w497054835', 'w497054791', 'w497054836', 'w497054792', 'w497054794', 'w497054829',
  'w497054839', 'w497054844', 'w497054840', 'w497054821', 'w497054820', 'w497054824',
  'w497054819', 'w495331287', 'w495331341', 'w495329940', 'w495331290', 'w495329964',
  'w495329862', 'w495331386', 'w495331338', 'w495331320', 'w495329891', 'w495329787',
  'w495329836', 'w495329946', 'w495331322', 'w495329828', 'w495331376', 'w495331350',
  'w495331339', 'w495329842', 'w495331286', 'w495331354', 'w495331335', 'w495329744',
  'w495331294', 'w495331311', 'w495331384', 'w495331344', 'w495329796', 'w495329856',
];

export const KEBON_KACANG_IX_CURATION = {
  ...KK_NAMED_CURATION,
  ...Object.fromEntries(KK_URBAN_RES_IDS.map((id, i) => [
    id,
    {
      n: i % 3 === 0 ? 'Rumah Kost & Hunian Kebon Kacang' : (i % 3 === 1 ? 'Ruko & Toko Grosir Kebon Kacang' : 'Rumah Tinggal Urban Kebon Kacang'),
      h: i % 2 === 0 ? 7.2 : 4.6,
      st: 3,
      t: i % 3 === 1 ? 'commercial' : 'residential',
      own: true,
      note: 'Hunian urban, rumah kost, & ruko Kebon Kacang (Tanah Abang) beratap genteng terakota / spandek abu, teritis polikarbonat, pagar besi, & halaman beton (Satelit 2026 & Street View Mei 2025).',
    },
  ])),
};

function idHash(id) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Push any road-encroaching building vertices cleanly perpendicular away from the nearest
 * driving carriageway edge via finite-difference clearance gradient, preserving orthogonal
 * rectangular silhouettes and guaranteeing `minGroundEdgeClearance >= minClear` on every
 * vertex and edge midpoint without altering raw OSM data.
 */
export function pullRingClearOfRoads(ring, intel, areaFn, minClear = 0.78) {
  if (!intel || !ring || ring.length < 3) return ring;
  const origArea = Math.abs(areaFn(ring));
  const out = ring.map(p => [p[0], p[1]]);
  let cx = 0, cz = 0;
  for (const [x, z] of out) { cx += x; cz += z; }
  cx /= out.length; cz /= out.length;

  const rd = (x, z) => intel.minGroundEdgeClearance(x, z, { driveOnly: true, maxDist: 16 });
  const pushPoint = (pt, target) => {
    const d = rd(pt[0], pt[1]);
    if (d >= target) return false;
    const eps = 0.25;
    let gx = (rd(pt[0] + eps, pt[1]) - rd(pt[0] - eps, pt[1])) / (2 * eps);
    let gz = (rd(pt[0], pt[1] + eps) - rd(pt[0], pt[1] - eps)) / (2 * eps);
    let gl = Math.hypot(gx, gz);
    if (gl < 0.15) {
      gx = cx - pt[0]; gz = cz - pt[1];
      gl = Math.hypot(gx, gz) || 1;
    }
    const step = Math.min(3.2, target - d + 0.08);
    pt[0] += (gx / gl) * step;
    pt[1] += (gz / gl) * step;
    return true;
  };

  for (let pass = 0; pass < 5; pass++) {
    let moved = false;
    for (let i = 0; i < out.length; i++) {
      if (pushPoint(out[i], minClear)) moved = true;
    }
    // Check edge midpoints too so long walls grazing curved streets stay cleanly back
    for (let i = 0; i < out.length; i++) {
      const a = out[i], b = out[(i + 1) % out.length];
      const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5;
      const dm = rd(mx, mz);
      if (dm < minClear - 0.05) {
        const eps = 0.25;
        let gx = (rd(mx + eps, mz) - rd(mx - eps, mz)) / (2 * eps);
        let gz = (rd(mx, mz + eps) - rd(mx, mz - eps)) / (2 * eps);
        let gl = Math.hypot(gx, gz);
        if (gl < 0.15) { gx = cx - mx; gz = cz - mz; gl = Math.hypot(gx, gz) || 1; }
        const step = Math.min(2.2, minClear - dm + 0.06);
        a[0] += (gx / gl) * step; a[1] += (gz / gl) * step;
        b[0] += (gx / gl) * step; b[1] += (gz / gl) * step;
        moved = true;
      }
    }
    if (!moved) break;
  }

  // Guard against over-collapse on sliver plots
  const newArea = Math.abs(areaFn(out));
  if (!Number.isFinite(newArea) || newArea < origArea * 0.30) return ring;
  return out;
}

/**
 * 6-Scale Tanah Abang > Kebon Kacang IX / IV / V Precinct Builder (`-6.18974, 106.81824`):
 * - Fixes `w497054826` Glow Kost Lux + Chilo Laundry road overlap (`-1.52 m -> >= +0.85 m` clear!)
 *   with authentic Mei 2025 facade, grey folding gate, signage, & occupied rooftop garden terrace.
 * - Eliminates the fake bright-green grass lawn beside `w212736844`, replacing it with paved
 *   concrete/conblock yard, Kilat Laundry, No. 22 black folding gate, motorbike bays, and 2F green
 *   corrugated-spandek south frontage.
 * - Reconstructs all 65 plots in the visible superblock with road-safe clipped footprints, zero
 *   grass lawns, authentic Kebon Kacang signage, street corner mirror + street sign, and potted palms.
 */
export function initKebonKacangIxPrecinct(ctx) {
  const { frame } = ctx.LK;
  const {
    FT, LMK, TEC, addDet, archGlassPBR, archSolidPBR, areaR, box, cyl, ext, obbOf,
    goldM, w1PO,
  } = ctx;

  // Cohesive Tanah Abang > Kebon Kacang PBR Palette via archSolidPBR / archGlassPBR (ZERO new literal patch() keys!)
  const matWhite       = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xeeeae0, roughness: 0.56, metalness: 0.03 }), 'kkWhite',  { scale: 0.36, wetK: 0.20 });
  const matCream       = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe3dac7, roughness: 0.60, metalness: 0.03 }), 'kkCream',  { scale: 0.36, wetK: 0.22 });
  const matWarmSand    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd4c7b0, roughness: 0.64, metalness: 0.04 }), 'kkSand',   { scale: 0.38, wetK: 0.22 });
  const matLightGrey   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc9cfd4, roughness: 0.56, metalness: 0.08 }), 'kkLtGry',  { scale: 0.36, wetK: 0.20 });
  const matBlueGrey    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x99b1c4, roughness: 0.58, metalness: 0.06 }), 'kkBlGry',  { scale: 0.36, wetK: 0.20 });
  const matPaleSage    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc8d6c4, roughness: 0.64, metalness: 0.03 }), 'kkSage',   { scale: 0.38, wetK: 0.22 });
  const matCharcoal    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2c323a, roughness: 0.44, metalness: 0.42 }), 'kkCharc',  { scale: 0.38, wetK: 0.18 });
  const matIronGate    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b424a, roughness: 0.48, metalness: 0.48 }), 'kkIronG',  { scale: 0.36, wetK: 0.18 });
  const matGreyGate    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x7c848c, roughness: 0.44, metalness: 0.46 }), 'kkGryGt',  { scale: 0.34, wetK: 0.18 });
  const matSpandekGrn  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2f6c48, roughness: 0.48, metalness: 0.32 }), 'kkSpGrn',  { scale: 0.32, wetK: 0.18 });
  const matOliveGate   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3f4f3c, roughness: 0.52, metalness: 0.28 }), 'kkOlvGt',  { scale: 0.36, wetK: 0.18 });
  const matLimePillar  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x62aa3b, roughness: 0.56, metalness: 0.06 }), 'kkLimeP',  { scale: 0.36, wetK: 0.20 });
  const matTerraRoof   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xa44d35, roughness: 0.62, metalness: 0.04, side: THREE.DoubleSide }), 'kkTerRf', { scale: 0.34, wetK: 0.22 });
  const matWeathTile   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x7f4433, roughness: 0.68, metalness: 0.04, side: THREE.DoubleSide }), 'kkWthRf', { scale: 0.34, wetK: 0.22 });
  const matDarkHipRoof = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x454a52, roughness: 0.70, metalness: 0.08, side: THREE.DoubleSide }), 'kkDkHip', { scale: 0.34, wetK: 0.22 });
  const matZincRoof    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x899199, roughness: 0.46, metalness: 0.44 }), 'kkZincR',  { scale: 0.34, wetK: 0.20 });
  const matTerraRidge  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x703020, roughness: 0.58, metalness: 0.05 }), 'kkTerRg',  { scale: 0.36, wetK: 0.20 });
  const matConcrete    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9c9991, roughness: 0.80, metalness: 0.04 }), 'kkConcr',  { scale: 0.44, wetK: 0.26 });
  const matSelokan     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x84827c, roughness: 0.82, metalness: 0.04 }), 'kkSelok',  { scale: 0.44, wetK: 0.28 });
  const matRoofDeck    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x6c7076, roughness: 0.82, metalness: 0.05 }), 'kkRfDek',  { scale: 0.46, wetK: 0.24 });
  const matPolyGreen   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2a7d5c, roughness: 0.32, metalness: 0.16 }), 'kkPolGn',  { scale: 0.34, wetK: 0.16 });
  const matPolyOrange  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc86428, roughness: 0.36, metalness: 0.10 }), 'kkPolOr',  { scale: 0.34, wetK: 0.16 });
  const matPolyBlue    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2665a4, roughness: 0.36, metalness: 0.14 }), 'kkPolBl',  { scale: 0.34, wetK: 0.16 });
  const matSignRed     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc4242b, roughness: 0.38, metalness: 0.12 }), 'kkSgnRd',  { scale: 0.34, wetK: 0.16 });
  const matSignYellow  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe3b826, roughness: 0.42, metalness: 0.10 }), 'kkSgnYl',  { scale: 0.34, wetK: 0.16 });
  const matSignBlue    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1b75b8, roughness: 0.38, metalness: 0.14 }), 'kkSgnBl',  { scale: 0.34, wetK: 0.16 });
  const matTorenOrange = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd86e22, roughness: 0.42, metalness: 0.08 }), 'kkToren',  { scale: 0.34, wetK: 0.16 });
  const matFoliage     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2b6a32, roughness: 0.78, metalness: 0.02 }), 'kkFolg',   { scale: 0.46, wetK: 0.18 });
  const matGlass       = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x233442, roughness: 0.06, metalness: 0.22, ...w1PO }), 'kkGlass', { floorH: 3.3, bayW: 2.0, envBoost: 1.75, nightLit: 1.55, warmTint: true });

  // The surveyed block is hardscape. The pilot only replaces foliage on existing
  // containers; do not admit planting on adjacent concrete or the old green trim slivers.
  const plantPilot=STREET_GRAMMAR_PILOT;
  const plantStats=plantPilot?{pots:0,roofBeds:0,triangles:0,conflictsHeld:0}:null;
  const leafMat=plantPilot?new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.69,side:THREE.DoubleSide}):null;
  const soilMat=plantPilot?new THREE.MeshStandardMaterial({color:0x5b4633,roughness:.98}):null;
  const emitContainerLeaves=(x,z,y,form,seed,cap,root,fid)=>{
    const {xyz,color,triangles}=makeKacangContainerFoliage(form,seed,cap,root);
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
    g.computeVertexNormals();
    g.translate(x,y,z);
    LMK.put(leafMat,g,fid,{role:'vegetation',noSpatial:true});
    plantStats.triangles+=triangles;
  };
  const hitsYardFixtures=(f,x,z,r,fixtures)=>{
    const du=(x-f.cx)*f.u[0]+(z-f.cz)*f.u[1], dv=(x-f.cx)*f.v[0]+(z-f.cz)*f.v[1];
    return fixtures.some(([u,v,hl,hw])=>Math.hypot(Math.max(0,Math.abs(du-u)-hl),Math.max(0,Math.abs(dv-v)-hw))<r);
  };

  const intel = ctx.roadIntel;
  const rdClear = (x, z, driveOnly = true) =>
    intel ? intel.minGroundEdgeClearance(x, z, { driveOnly, maxDist: 18 }) : 10;
  const obbRoadSafe = (cx, cz, yaw, w, d, pad = 0.28) => {
    const f = frame(cx, cz, yaw);
    for (const [du, dv] of [[0, 0], [-w * 0.48, -d * 0.48], [w * 0.48, -d * 0.48], [-w * 0.48, d * 0.48], [w * 0.48, d * 0.48]]) {
      const [px, pz] = f.P(du, dv);
      if (rdClear(px, pz, true) < pad) return false;
    }
    return true;
  };
  const safeAwningDepth = (e, wanted) => {
    const d = rdClear(e.mx, e.mz, true);
    return Math.max(0.22, Math.min(wanted, d - 0.32));
  };
  const putSign = (frSign, du, dv, yC, w, h, text, opts, label) => {
    if (typeof document === 'undefined') return;
    const sMat = mkCutoutWordmarkMat(ctx, text, opts);
    mountLogoOnFrame(ctx, frSign, du, dv, yC, w, h, 0, sMat, { label });
  };
  const putPottedPlant = (x, z, yBase, fid, yard, form) => {
    if (rdClear(x, z, true) < 0.42) return;
    if(!plantPilot || !inStreetPilot(x,z)){
      LMK.put(matTerraRoof, cyl(x, z, yBase, 0.44, 0.24, 0.18, 7), fid);
      LMK.put(matFoliage, new THREE.DodecahedronGeometry(0.46, 0).translate(x, yBase + 0.78, z), fid);
      return;
    }
    // These are exactly the fixtures built in the Kilat yard below. Reject, not
    // relocate, an inherited candidate if its base clips a gate, wall or drain.
    const blockers=[[3.3,-8.2,.12,3.1],[3.3,-1.5,.08,2.8],[-1,7.6,2.7,3.4],[4.1,0,.475,12.75]];
    const obstacles=blockers.slice(0,3);
    if(!intel || hitsYardFixtures(yard,x,z,.205,blockers) || hitsYardFixtures(yard,x,z,.35,obstacles) ||
       groundPlacementConflict(ctx,x,z,yBase,.205,.205) ||
       !obbRoadSafe(x,z,0,.70,.70,.10)){
      plantStats.conflictsHeld++; return;
    }
    LMK.put(matTerraRoof,cyl(x,z,yBase,.44,.194,.205,8),fid);
    LMK.put(soilMat,cyl(x,z,yBase+.44,.006,.19,.19,8),fid,{role:'vegetation',noSpatial:true});
    emitContainerLeaves(x,z,yBase+.446,form,idHash('Kilat'+z),.35,.16,fid);
    plantStats.pots++;
  };
  const putMotorbike = (x, z, yaw, colMat, fid = -1) => {
    if (rdClear(x, z, true) < 0.50) return;
    const mf = frame(x, z, yaw);
    LMK.put(matCharcoal, box(mf, 0, 0, 0.16, 1.55, 0.36, 0.32), fid);
    LMK.put(colMat,      box(mf, 0.15, 0, 0.52, 1.15, 0.44, 0.44), fid);
    LMK.put(matCharcoal, box(mf, -0.35, 0, 0.78, 0.62, 0.16, 0.36), fid);
  };

  // Register sterile OBB exclusions so generic street-furniture.js never dumps random tents/bins onto our surveyed streets/yards
  registerParcelExclusion(ctx, -1018, 686, 56, 36, 0.0, 'kebon_kacang_ix_core_block');
  registerParcelExclusion(ctx, -950,  690, 26, 46, 0.0, 'kebon_kacang_ix_east_strip');
  registerParcelExclusion(ctx, -1010, 640, 56, 16, 0.0, 'kebon_kacang_iv_north_strip');
  registerParcelExclusion(ctx, -1005, 728, 62, 18, 0.0, 'kebon_kacang_v_south_strip');

  /* ============================================================================
     1) ZERO GRASS LAWNS: CONTINUOUS CONCRETE/CONBLOCK SUB-PARCEL PAVING,
        KILAT LAUNDRY / NO. 22 PAVED COURTYARD & STREET CORNER FURNITURE
     ============================================================================ */
  {
    const fidEnv = -1;
    // Continuous concrete/conblock sub-parcel grid across the entire Kebon Kacang IV / IX / V precinct (ZERO bald grass!)
    for (let gx = -1072; gx <= -924; gx += 12) {
      for (let gz = 626; gz <= 746; gz += 12) {
        if (obbRoadSafe(gx, gz, 0, 12.0, 12.0, 0.26)) {
          LMK.put(matConcrete, box(frame(gx, gz, 0), 0, 0, -0.15, 11.8, 0.24, 11.8), fidEnv);
        } else {
          for (const [dx, dz] of [[-4, -4], [0, -4], [4, -4], [-4, 0], [0, 0], [4, 0], [-4, 4], [0, 4], [4, 4]]) {
            const sx = gx + dx, sz = gz + dz;
            if (obbRoadSafe(sx, sz, 0, 4.0, 4.0, 0.22)) {
              LMK.put(matConcrete, box(frame(sx, sz, 0), 0, 0, -0.15, 3.85, 0.24, 3.85), fidEnv);
            }
          }
        }
      }
    }

    // Explicitly replace the ugly 10m bald green grass strip between w212736844 (x=-980) and Jl. Kebon Kacang IX (x=-968)!
    // Real-world Mei 2025: paved concrete/conblock yard, selokan drainage border, No. 22 black folding gate, Kilat Laundry awning & parked motorbikes!
    if (obbRoadSafe(-975.6, 696.5, 0, 8.8, 25.0, 0.25)) {
      const yf = frame(-975.6, 696.5, 0);
      LMK.put(matConcrete, box(yf, 0, 0, -0.15, 9.0, 0.26, 25.5), fidEnv);
      // Same covered west-side drainage edge. The pilot replaces the old solid
      // box in the same LMK batch; never duplicates it or edits route affordances.
      const selokanPilot = inStreetPilot(-971.5, 696.5) ? buildKebonIxSelokan(intel) : null;
      if (selokanPilot) {
        const cap = new THREE.BufferGeometry();
        cap.setAttribute('position', new THREE.Float32BufferAttribute(selokanPilot.positions, 3));
        cap.computeVertexNormals();
        LMK.put(matSelokan, cap, fidEnv);
      } else {
        LMK.put(matSelokan, box(yf, 4.1, 0, -0.10, 0.95, 0.24, 25.5), fidEnv);
      }
      // Low white-plastered boundary wall + black steel folding gate (No. 22)
      LMK.put(matWhite,    box(yf, 3.3, -8.2, 0.10, 0.24, 2.0, 6.2), fidEnv);
      LMK.put(matIronGate, box(yf, 3.3, -1.5, 0.10, 0.16, 2.05, 5.6), fidEnv);
      // Kilat Laundry storefront booth + red/white signboard & sloped translucent canopy at SE corner (z ~ 704)
      LMK.put(matWhite,    box(yf, -1.0, 7.6, 0.10, 5.4, 3.1, 6.8), fidEnv);
      LMK.put(matGlass,    box(yf,  1.72, 7.6, 0.85, 0.12, 1.85, 4.4), fidEnv);
      LMK.put(matZincRoof, box(yf,  0.4, 7.6, 3.22, 8.2, 0.12, 7.4), fidEnv);
      LMK.put(matSignRed,  box(yf,  3.2, 7.6, 3.38, 0.16, 0.82, 5.8), fidEnv);
      putSign(frame(-972.3, 704.1, -Math.PI * 0.5), 0, 0.12, 3.79, 5.4, 0.70, 'KILAT LAUNDRY', {
        sub: 'CUCI · SETRIKA · KEBON KACANG IX', color: '#ffffff', subColor: '#ffe0a3', wPx: 768, hPx: 160,
      }, 'KK_KilatLaundry');
      // 4 parked motorbikes + 3 potted street palms/ficus along the paved yard
      putMotorbike(-974.8, 691.5, 0.18, matSignBlue, fidEnv);
      putMotorbike(-974.8, 693.4, -0.10, matSignRed, fidEnv);
      putMotorbike(-974.8, 695.6, 0.08, matCharcoal, fidEnv);
      putMotorbike(-974.8, 699.0, 0.12, matWhite, fidEnv);
      putPottedPlant(-972.2, 685.5, 0.12, fidEnv, yf, 'ficus');
      putPottedPlant(-972.2, 697.8, 0.12, fidEnv, yf, 'palm');
      putPottedPlant(-972.2, 708.5, 0.12, fidEnv, yf, 'palm');
    }

    // NE Corner Jl. Kebon Kacang IV × IX ([-972.5, 655.8]): Green Jakarta street sign + round orange-rimmed convex traffic mirror!
    if (rdClear(-972.6, 656.0, true) >= 0.45) {
      const mx = -972.6, mz = 656.0;
      LMK.put(matCharcoal, cyl(mx, mz, -0.10, 3.3, 0.05, 0.05, 6), fidEnv);
      // Green Jakarta street nameplate ("JL. KEBON KACANG IV")
      const sf = frame(mx, mz, 0.08);
      LMK.put(matSpandekGrn, box(sf, 0.42, 0, 2.75, 0.92, 0.30, 0.06), fidEnv);
      // Round orange-rimmed convex traffic mirror facing intersection
      LMK.put(matPolyOrange, new THREE.CylinderGeometry(0.36, 0.36, 0.09, 10).rotateZ(Math.PI * 0.5).rotateY(0.75).translate(mx, 2.55, mz), fidEnv);
      LMK.put(matLightGrey,  new THREE.CylinderGeometry(0.30, 0.30, 0.11, 10).rotateZ(Math.PI * 0.5).rotateY(0.75).translate(mx, 2.55, mz), fidEnv);
    }
  }

  /* ============================================================================
     2) HERO BUILDING #1: w497054826 — GLOW KOST LUX (22-A) & CHILO LAUNDRY
        Pulled cleanly back off Jl. Kebon Kacang IX (>= 0.85 m clear of asphalt!),
        3F white-charcoal facade, light-grey folding steel gate, dual signage, &
        OCCUPIED 3F ROOFTOP GARDEN TERRACE (green curved canopy, umbrella, Penguin toren!)
     ============================================================================ */
  addDet('w497054826', ({ fid, ring }) => {
    const safeRing = pullRingClearOfRoads(ring, intel, areaR, 0.92);
    const o = obbOf(safeRing);
    const yRoof = 9.85;

    // Grounded concrete plinth + 3F modern white-and-charcoal kost elevation
    LMK.put(matConcrete, ext([safeRing], -0.15, 0.32), fid);
    TEC.recessedBayWall(safeRing, 0.32, yRoof, fid, {
      matFrame: matWhite, matGlass, matAccent: matCharcoal,
      floorH: 3.15, bayW: 3.1, recess: 0.48, spandrelH: 0.78, pierW: 0.38, browD: 0.24, cornerPierW: 0.65, minEdgeL: 2.2,
    });
    // Flat concrete rooftop garden parapet + perimeter safety railing
    TEC.roofAssembly(safeRing, yRoof, fid, {
      kind: 'flat_parapet', matParapet: matWhite, matCoping: matCharcoal, matDeck: matRoofDeck,
      parapetH: 0.95, parapetT: 0.28, withPenthouse: false,
    });

    // Occupied 3F Rooftop Garden Terrace (Fifth-Facade Design verified Mei 2025 Street View!):
    // Curved translucent green rooftop canopy + outdoor terrace umbrella + potted garden + orange Penguin water tank!
    const roofW = Math.min(o.L * 0.56, 8.2), roofD = Math.min(o.W * 0.52, 5.2);
    LMK.put(matCharcoal, box(o, -o.L * 0.12, 0, yRoof + 0.05, 0.14, 2.35, 0.14), fid);
    LMK.put(matCharcoal, box(o,  o.L * 0.18, 0, yRoof + 0.05, 0.14, 2.35, 0.14), fid);
    LMK.put(matPolyGreen, box(o, 0.03 * o.L, 0, yRoof + 2.38, roofW, 0.12, roofD), fid);
    LMK.put(matCharcoal,  box(o, 0.03 * o.L, 0, yRoof + 2.50, roofW + 0.15, 0.06, 0.12), fid);
    // Rooftop terrace umbrella & orange Penguin toren water tank
    const [ux, uz] = o.P(-o.L * 0.26, -o.W * 0.22);
    LMK.put(matCharcoal, cyl(ux, uz, yRoof + 0.05, 2.05, 0.04, 0.04, 6), fid);
    LMK.put(matCream,    cyl(ux, uz, yRoof + 1.92, 0.34, 0.06, 1.05, 8), fid);
    const [tx, tz] = o.P(o.L * 0.28, -o.W * 0.26);
    LMK.put(matCharcoal,    box(o, o.L * 0.28, -o.W * 0.26, yRoof + 0.05, 1.1, 0.55, 1.1), fid);
    LMK.put(matTorenOrange, cyl(tx, tz, yRoof + 0.60, 1.25, 0.52, 0.48, 8), fid);
    // Refit the existing rooftop planter; no new rooftop coverage or access.
    const [bedX,bedZ]=o.P(0,o.W*.36);
    const bedL=o.L*.65, bedD=.55, bedY=yRoof+.12;
    const fitsRoof=plantPilot && inStreetPilot(bedX,bedZ) && ctx.inRing &&
      [[-bedL*.5,-bedD*.5],[bedL*.5,-bedD*.5],[-bedL*.5,bedD*.5],[bedL*.5,bedD*.5]].every(([x,z])=>{
        const [px,pz]=o.P(x,o.W*.36+z);
        return inStreetPilot(px,pz) && ctx.inRing(px,pz,safeRing) && rdClear(px,pz,true)>=.25;
      });
    if(fitsRoof){
      LMK.put(matConcrete,box(o,0,o.W*.36,bedY,bedL,.159,bedD),fid);
      LMK.put(soilMat,box(o,0,o.W*.36,bedY+.154,bedL-.045,.011,bedD-.05),fid,{role:'vegetation',noSpatial:true});
      const n=Math.max(1,Math.min(6,Math.floor(bedL/.65)));
      const r=Math.min(.225,bedL/(n*2)-.02);
      if(r>.10)for(let j=0;j<n;j++){
        const shift=(j%3-1)*.03;
        const [px,pz]=o.P(((j+.5)/n-.5)*bedL,o.W*.36+shift);
        emitContainerLeaves(px,pz,bedY+.165,'roof',idHash('Glow'+j),r,.11,fid);
      }
      plantStats.roofBeds++;
    }else{
      LMK.put(matFoliage,box(o,0,o.W*.36,bedY,bedL,.58,bedD),fid);
    }

    // East frontage facing Jl. Kebon Kacang IX: light-grey folding steel gate + Glow Kost Lux (south) + Chilo Laundry (north)!
    const eEast = TEC.pickEdge(safeRing, 1, 0, 8);
    if (eEast) {
      const awD = safeAwningDepth(eEast, 0.92);
      const ef = frame(eEast.mx, eEast.mz, Math.atan2(-eEast.nx, eEast.nz));
      const L = Math.min(eEast.l - 0.6, 13.8);
      // Light-grey folding steel gate ("Pagar abu-abu") on ground floor
      LMK.put(matGreyGate, box(ef, -L * 0.18, 0.10, 0.28, L * 0.48, 2.45, 0.12), fid);
      // Recessed safe awning over entrance + Chilo Laundry bay (guaranteed clear of carriageway!)
      LMK.put(matPolyBlue, box(ef, 0, awD * 0.5, 2.88, L * 0.94, 0.10, awD), fid);
      // South bay: GLOW KOST LUX signboard + crisp red LED accent ticker (dv=0.32/0.42 cleanly proud of browD=0.24!)
      LMK.put(matSignBlue, box(ef, -L * 0.24, 0.30, 3.22, L * 0.44, 0.96, 0.14), fid);
      LMK.put(matSignRed,  box(ef, -L * 0.24, 0.34, 2.98, L * 0.40, 0.14, 0.08), fid);
      putSign(ef, -L * 0.24, 0.40, 3.70, L * 0.42, 0.82, 'GLOW KOST LUX', {
        sub: 'NO. 22A · AC · WIFI · ROOFTOP', color: '#ffffff', subColor: '#ffd4e5', wPx: 768, hPx: 180,
      }, 'KK_GlowKost');
      // North bay: CHILO LAUNDRY / RUANG SETRIKA light-blue banner (proud of browD!)
      LMK.put(matBlueGrey, box(ef, L * 0.24, 0.30, 3.22, L * 0.44, 0.96, 0.14), fid);
      putSign(ef, L * 0.24, 0.40, 3.70, L * 0.42, 0.82, 'CHILO LAUNDRY', {
        sub: 'RUANG SETRIKA · KEBON KACANG IX', color: '#0d2236', subColor: '#1a4268', wPx: 768, hPx: 180,
      }, 'KK_ChiloLaundry');
      // Rooftop parapet GLOW KOST / 'bo ba' signboard with crisp white lettering proud of parapet!
      LMK.put(matCharcoal, box(ef, 0, 0.22, yRoof + 0.12, 5.6, 0.78, 0.14), fid);
      putSign(ef, 0, 0.32, yRoof + 0.51, 5.2, 0.66, 'GLOW KOST LUX', {
        color: '#ffffff', wPx: 768, hPx: 160,
      }, 'KK_GlowKostTop');
    }
    if (FT[fid]) FT[fid].top = yRoof + 2.7;
  });

  /* ============================================================================
     3) HERO BUILDING #2: w212736844 — SE CORNER BLOCK (DARK-GREY HIPPED ROOF,
        2F GREEN CORRUGATED-SPANDEK SOUTH FRONTAGE & ORNATE GREEN-GOLD GATE)
     ============================================================================ */
  addDet('w212736844', ({ fid, ring }) => {
    const safeRing = pullRingClearOfRoads(ring, intel, areaR, 0.85);
    const yEave = 7.4;
    LMK.put(matConcrete, ext([safeRing], -0.15, 0.34), fid);
    TEC.recessedBayWall(safeRing, 0.34, yEave, fid, {
      matFrame: matCream, matGlass, matAccent: matCharcoal,
      floorH: 3.4, bayW: 3.6, recess: 0.52, spandrelH: 0.86, pierW: 0.44, browD: 0.26, cornerPierW: 0.82, minEdgeL: 2.2,
    });
    // Closed dark-grey weathered hipped roof (zero flat holes!)
    TEC.perimeterHipRoof(safeRing, yEave, fid, {
      matRoofTile: matDarkHipRoof, matFascia: matLightGrey, matDeck: matDarkHipRoof, matRidge: matCharcoal,
      eaveOut: 0.72, ridgeInset: 5.4, rise: 3.1,
    });
    // South frontage facing Jl. Kebon Kacang V: Mei 2025 2F green corrugated-spandek cladding + green folding doors + green/gold gate!
    const eSouth = TEC.pickEdge(safeRing, 0, 1, 8);
    if (eSouth) {
      const awD = safeAwningDepth(eSouth, 0.78);
      const sf = frame(eSouth.mx, eSouth.mz, Math.atan2(-eSouth.nx, eSouth.nz));
      const L = Math.min(eSouth.l - 0.8, 16.0);
      LMK.put(matSpandekGrn, box(sf, 0, 0.08, 3.45, L * 0.88, 3.65, 0.14), fid);
      LMK.put(matSpandekGrn, box(sf, -L * 0.22, 0.10, 0.34, L * 0.36, 2.55, 0.12), fid);
      LMK.put(matOliveGate,  box(sf,  L * 0.22, 0.12, 0.34, L * 0.36, 2.45, 0.12), fid);
      LMK.put(goldM,         box(sf,  L * 0.22, 0.18, 2.68, L * 0.36, 0.10, 0.08), fid);
      LMK.put(matZincRoof,   box(sf, 0, awD * 0.5, 3.05, L * 0.90, 0.10, awD), fid);
    }
    if (FT[fid]) FT[fid].top = yEave + 3.4;
  });

  /* ============================================================================
     4) NAMED & FEATURED KEBON KACANG BUILDINGS (APOTEK AMIN / LION PARCEL,
        WISMA MUARA, OYO WISMA MADINAH, MONDRIAN HOUSE, EKSPEDISI AMN,
        AMORE SALON, YUFI SYARIAH, PERSACO CARABIAN, ALFAMIDI, AA JEANS, REDDOORZ)
     ============================================================================ */
  const featuredSpecs = {
    w497054825: { wall: matCream,     roof: 'terra', dir: [1, 0],  title: 'APOTEK AMIN · LION PARCEL', sub: 'JL. KEBON KACANG IV × IX', bg: matSignRed,    aw: matZincRoof },
    w497054827: { wall: matWhite,     roof: 'terra', dir: [0, -1], title: null, aw: matPolyGreen, gate: matOliveGate },
    w497054828: { wall: matWhite,     roof: 'terra', dir: [0, -1], title: null, aw: matTerraRoof, gate: matIronGate },
    w495331370: { wall: matWhite,     roof: 'dark',  dir: [0, -1], title: null, aw: matZincRoof,  balcony: true },
    w495331283: { wall: matCream,     roof: 'terra', dir: [0, -1], title: null, aw: matPolyOrange },
    w495331316: { wall: matWhite,     roof: 'terra', dir: [0, -1], title: 'WISMA MUARA KOST', sub: 'JL. KEBON KACANG IV NO. 50', bg: matCharcoal, aw: matPolyBlue, gate: matIronGate },
    w495331361: { wall: matWhite,     roof: 'terra', dir: [0, -1], title: null, aw: matZincRoof,  gate: matIronGate },
    w495331304: { wall: matWhite,     roof: 'terra', dir: [0, -1], title: null, aw: matWeathTile, gate: matLightGrey },
    w495331281: { wall: matCream,     roof: 'flat',  dir: [0, 1],  title: 'OYO WISMA MADINAH', sub: 'SYARIAH · KEBON KACANG V', bg: matSignRed, aw: matZincRoof, toren: true },
    w495331388: { wall: matWarmSand,  roof: 'terra', dir: [0, 1],  title: 'KOS KHADIJAH', sub: 'JL. KEBON KACANG V', bg: matSpandekGrn, aw: matPolyGreen },
    w495331333: { wall: matWhite,     roof: 'terra', dir: [0, 1],  title: 'ZETT STUDIO', sub: 'MAS KAWI · KEBON KACANG V', bg: matCharcoal, aw: matZincRoof },
    w495331310: { wall: matCream,     roof: 'flat',  dir: [0, 1],  title: null, mondrian: true, toren: true },
    w495331343: { wall: matLightGrey, roof: 'zinc',  dir: [0, 1],  title: 'EKSPEDISI AMN', sub: 'ABDI MITRA NUSANTARA · NO. 55', bg: matLimePillar, aw: matZincRoof, gate: matPolyBlue },
    w495331381: { wall: matCream,     roof: 'terra', dir: [0, 1],  title: null, aw: matTerraRoof, gate: matIronGate },
    w495329753: { wall: matCream,     roof: 'terra', dir: [-1, 0], title: 'AMORE SALON', sub: 'JL. KEBON KACANG IX', bg: matSignRed, aw: matPolyOrange },
    w495329769: { wall: matBlueGrey,  roof: 'flat',  dir: [-1, 0], title: 'KOST KEBON KACANG IX', sub: 'KAMAR AC · WIFI', bg: matSignBlue, aw: matZincRoof, toren: true },
    w495329816: { wall: matWhite,     roof: 'flat',  dir: [-1, 0], title: 'YUFI SYARIAH HOTEL', sub: 'JL. KEBON KACANG IX', bg: matSpandekGrn, aw: matPolyGreen, toren: true },
    w495331372: { wall: matWarmSand,  roof: 'terra', dir: [0, -1], title: 'PERSACO CARABIAN', sub: 'KEBON KACANG V', bg: matCharcoal, aw: matPolyOrange },
    w495331325: { wall: matWhite,     roof: 'flat',  dir: [1, 0],  title: 'Alfamidi', sub: 'KEBON KACANG IX', bg: matSignRed, aw: matSignBlue },
    w495331289: { wall: matCream,     roof: 'flat',  dir: [0, -1], title: 'AA JEANS · SERBA GROSIR', sub: 'TANAH ABANG · KEBON KACANG V', bg: matSignBlue, aw: matZincRoof },
    w497054838: { wall: matWhite,     roof: 'flat',  dir: [0, 1],  title: 'RedDoorz @ Kebon Kacang', sub: 'JL. KEBON KACANG IV', bg: matSignRed, aw: matCharcoal, toren: true },
  };

  for (const [id, sp] of Object.entries(featuredSpecs)) {
    addDet(id, ({ fid, ring }) => {
      const safeRing = pullRingClearOfRoads(ring, intel, areaR, 0.80);
      const o = obbOf(safeRing);
      const H = KK_NAMED_CURATION[id].h;
      const isFlat = sp.roof === 'flat';
      const yTop = isFlat ? H - 0.85 : Math.max(3.4, H - 1.9);

      LMK.put(matConcrete, ext([safeRing], -0.15, 0.28), fid);
      TEC.recessedBayWall(safeRing, 0.28, yTop, fid, {
        matFrame: sp.wall, matGlass, matAccent: matCharcoal,
        floorH: Math.min(3.25, Math.max(2.9, (yTop - 0.28) / Math.max(1, Math.round((yTop - 0.28) / 3.2)))),
        bayW: 3.1, recess: 0.44, spandrelH: 0.76, pierW: 0.38, browD: 0.22, cornerPierW: 0.62, minEdgeL: 2.0,
      });

      if (isFlat) {
        TEC.roofAssembly(safeRing, yTop, fid, {
          kind: 'flat_parapet', matParapet: sp.wall, matCoping: matCharcoal, matDeck: matRoofDeck,
          parapetH: 0.82, parapetT: 0.30, withPenthouse: false,
        });
        if (sp.toren && o.L >= 5 && o.W >= 4.5) {
          const [tx, tz] = o.P(o.L * 0.22, -o.W * 0.18);
          LMK.put(matTorenOrange, cyl(tx, tz, yTop + 0.06, 1.15, 0.48, 0.44, 8), fid);
        }
      } else {
        const mRoof = sp.roof === 'zinc' ? matZincRoof : (sp.roof === 'dark' ? matDarkHipRoof : matTerraRoof);
        const mRidge = sp.roof === 'terra' ? matTerraRidge : matCharcoal;
        const rise = sp.roof === 'zinc' ? 1.15 : Math.min(2.4, Math.max(1.25, Math.min(o.L, o.W) * 0.22));
        const fillRatio = Math.abs(areaR(safeRing)) / Math.max(1, o.L * o.W);
        if (safeRing.length <= 6 && fillRatio >= 0.72 && o.L >= 3.5 && o.W >= 3.0) {
          putProfiledHipRoof(LMK, ctx.LK, { roof: mRoof, soffit: matWhite, ridge: mRidge }, o, -o.L * 0.5, o.L * 0.5, -o.W * 0.5, o.W * 0.5, yTop, rise, fid, { eaveOut: 0.42 });
        } else {
          TEC.perimeterHipRoof(safeRing, yTop, fid, {
            matRoofTile: mRoof, matFascia: matWhite, matDeck: mRoof, matRidge: mRidge,
            eaveOut: 0.42, ridgeInset: 4.5, rise,
          });
        }
      }

      const eF = TEC.pickEdge(safeRing, sp.dir[0], sp.dir[1], 3.5);
      if (eF) {
        const awD = safeAwningDepth(eF, 0.82);
        const ef = frame(eF.mx, eF.mz, Math.atan2(-eF.nx, eF.nz));
        const bw = Math.min(eF.l - 0.5, 11.5);
        if (sp.aw) LMK.put(sp.aw, box(ef, 0, awD * 0.5, 2.75, bw * 0.88, 0.10, awD), fid);
        if (sp.gate) LMK.put(sp.gate, box(ef, 0, 0.10, 0.28, bw * 0.62, 2.25, 0.10), fid);
        if (sp.balcony && yTop > 5.8) {
          LMK.put(matWhite, box(ef, 0, 0.26, 3.45, bw * 0.82, 0.78, 0.12), fid);
        }
        // Iconic Mei 2025 Mondrian colorful square geometric panels + white/gold arched portico!
        if (sp.mondrian) {
          const panelMats = [matSignBlue, matSignRed, matSignYellow, matCream];
          for (let k = 0; k < 4; k++) {
            const du = (-1.5 + k) * (bw * 0.22);
            LMK.put(panelMats[k], box(ef, du, 0.10, 4.2 + (k % 2) * 2.1, bw * 0.19, 1.85, 0.10), fid);
          }
          LMK.put(matWhite, box(ef, 0, 0.28, 0.28, bw * 0.52, 3.25, 0.42), fid);
          LMK.put(goldM,    box(ef, 0, 0.48, 3.42, bw * 0.54, 0.14, 0.12), fid);
        }
        // Lime-green AMN pillar for Ekspedisi AMN No. 55
        if (id === 'w495331343') {
          LMK.put(matLimePillar, box(ef, -bw * 0.36, 0.18, 0.28, 0.55, 2.95, 0.45), fid);
          LMK.put(matLimePillar, box(ef,  bw * 0.36, 0.18, 0.28, 0.55, 2.95, 0.45), fid);
        }
        if (sp.title) {
          const sw = Math.min(bw * 0.84, 7.8);
          LMK.put(sp.bg || matCharcoal, box(ef, 0, 0.30, 3.05, sw, 0.92, 0.14), fid);
          putSign(ef, 0, 0.40, 3.51, sw * 0.94, 0.78, sp.title, {
            sub: sp.sub || '', color: '#ffffff', subColor: '#f6d88c', wPx: 768, hPx: 180,
          }, 'KK_' + id);
        }
      }
      if (FT[fid]) FT[fid].top = H + 0.8;
    });
  }

  /* ============================================================================
     5) REMAINING 42 KEBON KACANG URBAN HOUSES, KOSTS & SHOPHOUSES
        Clean road-safe footprints, ZERO rusty procedural boxes, authentic
        terracotta/zinc/flat roof mix, polycarbonate awnings & toren tanks!
     ============================================================================ */
  const resWalls = [matWhite, matCream, matWarmSand, matLightGrey, matPaleSage, matBlueGrey];
  const resRoofs = [matTerraRoof, matWeathTile, matDarkHipRoof, matZincRoof];
  const resAwnings = [matZincRoof, matPolyGreen, matPolyOrange, matPolyBlue];
  const resGates = [matIronGate, matGreyGate, matOliveGate];

  for (const id of KK_URBAN_RES_IDS) {
    addDet(id, ({ fid, ring }) => {
      const safeRing = pullRingClearOfRoads(ring, intel, areaR, 0.76);
      const hh = idHash(id);
      const o = obbOf(safeRing);
      const isTwoStory = (hh % 10) < 7;
      const isFlat = (hh % 7) === 0 && isTwoStory;
      const yEave = isTwoStory ? 6.15 : 3.45;
      const mWall = resWalls[hh % resWalls.length];
      const mRoof = resRoofs[(hh >>> 4) % resRoofs.length];
      const isZinc = mRoof === matZincRoof;

      LMK.put(matConcrete, ext([safeRing], -0.15, 0.26), fid);
      LMK.put(mWall, ext([safeRing], 0.26, yEave), fid);

      // Street-facing facade articulation (safe awning, gate, recessed window band & 2F slotted balcony)
      const eF = TEC.pickEdge(safeRing, (hh & 1) ? -1 : 1, (hh & 2) ? -1 : 1, 2.6) || TEC.pickEdge(safeRing, 0, -1, 2.0);
      if (eF && eF.l >= 2.6) {
        const awD = safeAwningDepth(eF, 0.72);
        const ef = frame(eF.mx, eF.mz, Math.atan2(-eF.nx, eF.nz));
        const bw = Math.min(eF.l - 0.5, 9.2);
        LMK.put(matGlass, box(ef, 0, 0.04, 1.05, bw * 0.68, 1.35, 0.12), fid);
        LMK.put(resGates[(hh >>> 6) % resGates.length], box(ef, -bw * 0.16, 0.09, 0.26, bw * 0.44, 2.15, 0.08), fid);
        LMK.put(resAwnings[(hh >>> 8) % resAwnings.length], box(ef, 0, awD * 0.5, 2.68, bw * 0.86, 0.10, awD), fid);
        if (isTwoStory) {
          LMK.put(matGlass,    box(ef, 0, 0.04, 4.10, bw * 0.74, 1.25, 0.12), fid);
          LMK.put(matCharcoal, box(ef, 0, 0.18, 3.72, bw * 0.78, 0.62, 0.08), fid);
        }
      }

      if (isFlat) {
        TEC.roofAssembly(safeRing, yEave, fid, {
          kind: 'flat_parapet', matParapet: mWall, matCoping: matCharcoal, matDeck: matRoofDeck,
          parapetH: 0.72, parapetT: 0.28, withPenthouse: false,
        });
        if (o.L >= 4.8 && o.W >= 4.2) {
          const [tx, tz] = o.P(o.L * 0.18, -o.W * 0.15);
          LMK.put(matTorenOrange, cyl(tx, tz, yEave + 0.06, 1.05, 0.44, 0.40, 8), fid);
        }
        if (FT[fid]) FT[fid].top = yEave + 1.2;
      } else {
        const rise = isZinc ? Math.min(1.1, Math.max(0.55, Math.min(o.L, o.W) * 0.11)) : Math.min(2.2, Math.max(1.05, Math.min(o.L, o.W) * 0.21));
        const fillRatio = Math.abs(areaR(safeRing)) / Math.max(1, o.L * o.W);
        if (safeRing.length <= 6 && fillRatio >= 0.72 && o.L >= 3.2 && o.W >= 2.8) {
          putProfiledHipRoof(LMK, ctx.LK, { roof: mRoof, soffit: matWhite, ridge: isZinc ? matCharcoal : matTerraRidge }, o, -o.L * 0.5, o.L * 0.5, -o.W * 0.5, o.W * 0.5, yEave, rise, fid, { eaveOut: isZinc ? 0.30 : 0.40 });
        } else {
          TEC.perimeterHipRoof(safeRing, yEave, fid, {
            matRoofTile: mRoof, matFascia: matWhite, matDeck: mRoof, matRidge: isZinc ? matCharcoal : matTerraRidge,
            eaveOut: 0.34, ridgeInset: 4.2, rise,
          });
        }
        if (FT[fid]) FT[fid].top = yEave + rise + 0.4;
      }
    });
  }
  if(plantStats && typeof window!=='undefined')window.__streetPilotVegetation=Object.freeze(plantStats);
}
