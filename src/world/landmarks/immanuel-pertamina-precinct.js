import * as THREE from 'three';
import { registerParcelExclusion } from '../arch/parcel-ledger.js';
import { mkOfficialLogoMat, mkCutoutWordmarkMat, mountLogoOnFrame } from './official-logos.js';
import { put3DText } from './text-3d.js';
import { putProfiledHipRoof } from './tectonic-grammar.js';
import pertaminaContours from './perwira-brand-contours.json' with { type: 'json' };

/**
 * Official horizontal 3D Pertamina lockup (tricolor slanted-P arrow emblem on the left,
 * PERTAMINA wordmark vertically aligned with the green arrow on the right, 4.286:1 aspect).
 * Uses the exact retraced contours from `perwira-brand-contours.json` (`public/logos/pertamina.png`).
 */
export function buildPertaminaHorizontal3D(x, z, yBase, nx, nz, totalW, depth = 0.34) {
  const s = totalW / 960;
  const rotY = Math.atan2(nx, nz);
  const out = [];
  for (const part of pertaminaContours) {
    const paths = part.loops.map(loop =>
      loop.map(([u, w]) => new THREE.Vector2((u - 480.5) * s, (224 - w) * s)),
    );
    const sh = new THREE.Shape(paths[0]);
    for (const hole of paths.slice(1)) sh.holes.push(new THREE.Path(hole));
    const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 1 });
    geo.rotateY(rotY).translate(x, yBase, z);
    out.push([part.tone, geo]);
  }
  return out;
}

/**
 * Official stacked 3D Pertamina emblem (tricolor slanted-P arrow above PERTAMINA wordmark),
 * for vertical architectural entrance pylons & monuments.
 */
export function buildPertaminaStacked3D(x, z, yBase, nx, nz, wordW, depth = 0.14) {
  const fullScale = wordW / 613;
  const symScale = (wordW * 0.56) / 294;
  const rotY = Math.atan2(nx, nz);
  const out = [];
  for (const part of pertaminaContours) {
    const ink = part.tone === 'ink';
    const s = ink ? fullScale : symScale;
    const mid = ink ? 653.5 : 147;
    const v = ink ? 0 : 0.38 + 77 * fullScale;
    const paths = part.loops.map(loop =>
      loop.map(([u, w]) => new THREE.Vector2((u - mid) * s, v + ((ink ? 171 : 224) - w) * s)),
    );
    const sh = new THREE.Shape(paths[0]);
    for (const hole of paths.slice(1)) sh.holes.push(new THREE.Path(hole));
    const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 1 });
    geo.rotateY(rotY).translate(x, yBase, z);
    out.push([part.tone, geo]);
  }
  return out;
}

/* ---- Building classification lists (143 canonical footprints -> 0 generic procedural boxes) ---- */
const PERTAMINA_FORECOURT_IDS = ['ov_090061c8e1', 'ov_a81bcc0241', 'ov_5d56f775de'];

const GPIB_COLONIAL_IDS = [
  'w492905603', 'w492905621', 'w492905613', 'w492905622',
  'w492905623', 'w492905625', 'w492905614', 'w492905620',
];

const GPIB_SYNOD_IDS = ['w492905628', 'w492905632', 'w492905627', 'w492905633'];

const WISMA_SARIO_IDS = ['w492905608', 'ov_df525c186a', 'ov_2738e92242'];

const PEJAMBON_INST_IDS = [
  'w492936383', 'w492936391', 'w492936479', 'w492936496',
  'w492936495', 'w492936494', 'w492936452', 'w492936416',
  'w492936421',
];

const GALNAS_SCHOOL_IDS = [
  'w497570508', 'w492905612', 'w499205078', 'w492894821',
  'ov_87b248edbb', 'ov_a75164d131', 'w497570509',
];

const PEJAMBON_KAMPUNG_IDS = [
  'w492936486', 'w492936463', 'w492936490', 'w492936462', 'ov_4b45409b56', 'ov_e9c2066395',
  'w492936434', 'w492936492', 'ov_303fcf0c6f', 'w492936468', 'w492936405', 'w492936417',
  'w492936400', 'ov_e82c670b9d', 'w492936444', 'ov_1d71cd1ea5', 'w492936453', 'w492936386',
  'w492937021', 'w492937025', 'w492936429', 'ov_5920124620', 'w492936445', 'w492936394',
  'w492936456', 'w492936388', 'w492937024', 'w492936427', 'w492936497', 'w492936396',
  'w492936476', 'w492936406', 'w492936419', 'w492936376', 'w492936457', 'ov_d0ec3d5171',
  'w492936488', 'w492936387', 'w492937018', 'w492936464', 'w492937026', 'w492936379',
  'w492937022', 'w492936380', 'w492937027', 'w492937023', 'w492936460', 'w492937019',
  'w492936448', 'w492936415', 'w492936412', 'w492936392', 'w492936382', 'w492937020',
  'w492936410', 'w492936493', 'w492936451', 'w492936473', 'w492936436', 'w492936484',
  'w492936425', 'w492936440', 'w492936404', 'w492936390', 'w492936474', 'w492936399',
  'w492936409', 'w492936426', 'ov_2f592a4219', 'w492936438', 'w492936465', 'w492936455',
  'w492936435', 'w492936469', 'w1513649304', 'w492936442', 'w492936439', 'w492936381',
  'w492936466', 'w492936395', 'w492936483', 'w492936408', 'w492936498', 'w492936378',
  'w492936447', 'w492936443', 'w492936431', 'w492936441', 'w492936407', 'w492936403',
  'w492936384', 'w492936432', 'w492936454', 'w492936385', 'w492936413', 'w492936393',
  'w492936377', 'w492936428', 'w492936433', 'w492936491', 'w492936481', 'w492936389',
  'w492936461', 'w492936450', 'w492936459', 'w492936397', 'w492936398', 'w492936470',
  'w492936458',
];

const CURATION_BASE = {
  /* ---- Grha Pertamina streetfront portals & forecourt pavilions (replacing raw Overture boxes!) ---- */
  ov_090061c8e1: { n: 'Grha Pertamina · Gerbang Utara & Pos Satpam', h: 5.2, st: 3, t: 'service', own: true, note: 'Portal gerbang masuk utara Grha Pertamina (Perhimpunan Pensiunan Pertamina) & pos satpam kaca putih-abu (Street View Mei 2025).' },
  ov_a81bcc0241: { n: 'Grha Pertamina · Paviliun Keamanan & Teras Lanskap Utara', h: 3.8, st: 3, t: 'service', own: true, note: 'Pos keamanan & teras lanskap halaman utara Grha Pertamina di belakang huruf 3D emas GRHA PERTAMINA (Street View Mei 2025).' },
  ov_5d56f775de: { n: 'Grha Pertamina · Plaza Kedatangan & Paviliun Drop-off', h: 3.6, st: 3, t: 'service', own: true, note: 'Teras plaza granit, taman berjenjang, & selasar kedatangan selatan Grha Pertamina tepi Jl. Medan Merdeka Timur (Satelit 2026 & Street View Mei 2025).' },

  /* ---- GPIB Immanuel Rear Parish, Sekretariat, Yayasan & Majelis Sinode GPIB (Jl. Medan Merdeka Timur No. 10) ---- */
  w492905603: { n: 'Sekretariat GPIB Immanuel · Sayap Barat', h: 6.4, st: 3, t: 'church', own: true, note: 'Sayap kolonial putih 1-2 lantai beratap genteng terakota di timur laut rotunda Gereja Immanuel.' },
  w492905621: { n: 'Sekretariat & Pastori GPIB Immanuel', h: 7.4, st: 3, t: 'church', own: true, note: 'Bangunan kolonial putih 2 lantai beratap limasan terakota & serambi krepyak hijau kompleks GPIB Immanuel.' },
  w492905613: { n: 'Galeri & Selasar Pastori GPIB Immanuel', h: 5.8, st: 3, t: 'church', own: true, note: 'Paviliun penghubung putih beratap genteng terakota kompleks belakang GPIB Immanuel.' },
  w492905622: { n: 'Gedung Serbaguna & Aula GPIB Immanuel', h: 7.6, st: 3, t: 'church', own: true, note: 'Gedung kegiatan jemaat & aula kolonial 2 lantai putih-krem beratap genteng terakota kompleks GPIB Immanuel.' },
  w492905623: { n: 'Yayasan Kesehatan GPIB · Paviliun Barat', h: 6.8, st: 3, t: 'church', own: true, note: 'Paviliun kolonial 2 lantai beratap limasan terakota sisi tenggara rotunda GPIB Immanuel.' },
  w492905625: { n: 'Yayasan Kesehatan & Yapendik GPIB', h: 6.2, st: 3, t: 'church', own: true, note: 'Sayap kantor yayasan GPIB berdinding putih-krem, serambi teduh, & atap limasan genteng terakota.' },
  w492905614: { n: 'Ruang Dewan Pelkat GPIB · Selasar Selatan', h: 5.4, st: 3, t: 'church', own: true, note: 'Paviliun 1 lantai putih beratap genteng terakota menghadap halaman dalam GPIB.' },
  w492905620: { n: 'Paviliun Halaman Majelis Sinode GPIB', h: 5.2, st: 3, t: 'church', own: true, note: 'Paviliun penunjang 1 lantai di halaman tengah kompleks Kantor Majelis Sinode GPIB.' },
  w492905628: { n: 'Kantor Majelis Sinode GPIB (Jl. Medan Merdeka Timur No. 10)', h: 10.6, st: 3, t: 'office', own: true, note: 'Gedung pusat Majelis Sinode GPIB 3 lantai putih-gading ber-serambi kolom, kaca gelap menjorok, & atap limasan terakota (Overture conf 0.986 & Satelit 2026).' },
  w492905632: { n: 'Dana Pensiun & UKP GPIB · Gedung Timur Sinode', h: 9.8, st: 3, t: 'office', own: true, note: 'Sayap besar L-shape 2-3 lantai putih-krem Kantor Sinode, Dana Pensiun & UKP GPIB beratap genteng terakota.' },
  w492905627: { n: 'Kompleks Kantor & Wisma GPIB–Pertamina Utara', h: 10.5, st: 3, t: 'office', own: true, note: 'Gedung 3 lantai perbatasan selatan Majelis Sinode GPIB & utara jalur layanan Grha Pertamina beratap limasan terakota.' },
  w492905633: { n: 'Sayap Penunjang Majelis Sinode GPIB', h: 7.4, st: 3, t: 'office', own: true, note: 'Gedung 2 lantai putih-krem menghadap halaman parkir selatan Majelis Sinode GPIB.' },

  /* ---- Wisma Sario Pertamina & North Service Annexes ---- */
  w492905608:    { n: 'Wisma Sario Pertamina', h: 10.2, st: 3, t: 'office', own: true, note: 'Gedung Wisma Sario Pertamina 3 lantai berdinding putih-abu & atap logam bergelombang abu terang di utara jalur layanan Grha Pertamina (Satelit 2026).' },
  ov_df525c186a: { n: 'Pos Penunjang Utara Grha Pertamina', h: 4.0, st: 3, t: 'service', own: true, note: 'Paviliun penunjang 1 lantai di timur Wisma Sario Pertamina.' },
  ov_2738e92242: { n: 'Pos Keamanan & Utilitas Selatan Immanuel', h: 3.8, st: 3, t: 'service', own: true, note: 'Pos layanan 1 lantai perbatasan halaman selatan GPIB Immanuel & jalur masuk utara Grha Pertamina.' },

  /* ---- Pejambon I-V Named / Institutional / Commercial Landmarks & Masjid Al Huda ---- */
  w492936421: { n: 'Masjid Al Huda Pejambon', h: 7.4, st: 3, t: 'mosque', own: true, note: 'Masjid lingkungan Pejambon II/IV 2 lantai berdinding putih-krem ber-roster hijau & atap dak beton datar berparapet (Satelit 2026; bentuk kubah/fasad bawah UNKNOWN).' },
  w492936383: { n: 'Rumah Kost 10 · Jl. Pejambon I', h: 10.2, st: 3, t: 'residential', own: true, note: 'Gedung Rumah Kost 10 (3 lantai, Satelit 2026) beratap logam abu terang dengan selasar balkon berteduh & halaman parkir Jl. Pejambon I.' },
  w492936391: { n: 'RM Manado Saung Immanuel & Kantin B2 GPIB', h: 6.8, st: 3, t: 'commercial', own: true, note: 'Sentra kuliner 2 lantai RM Manado Saung Immanuel, Resto Bakudapa Paula & Kantin Spesial B2 GPIB tepi Jl. Pejambon I berkanopi seng & atap terakota.' },
  w492936479: { n: 'Deretan Kuliner Jl. Pejambon I · Warung Sate Sri Rejeki & Donat Kentang LEA', h: 7.2, st: 3, t: 'commercial', own: true, note: 'Ruko & warung 2 lantai tepi Jl. Pejambon I dengan pintu lipat biru, teritis seng gelombang, & atap limasan terakota (Street View Mei 2025).' },
  w492936496: { n: 'Kost Hariyanto & Deretan Kios Jl. Pejambon I', h: 7.4, st: 3, t: 'residential', own: true, note: 'Deretan kost & kios panjang 2 lantai tepi Jl. Pejambon I beratap campuran terakota & seng abu.' },
  w492936495: { n: 'No. 10 Homestay & Perkantoran Pejambon II', h: 9.8, st: 3, t: 'residential', own: true, note: 'Gedung hunian & perkantoran 3 lantai Pejambon II ber-balkon kisi beton & atap limasan terakota.' },
  w492936494: { n: 'Kost Mustika & Hunian Terpadu Pejambon II/III', h: 9.8, st: 3, t: 'residential', own: true, note: 'Kompleks rumah kost bertingkat 3 lantai pusat Gang Pejambon II–III ber-selasar dalam & atap campuran terakota-logam.' },
  w492936452: { n: 'Paviliun Kost & Usaha Pejambon II Utara', h: 6.4, st: 3, t: 'residential', own: true, note: 'Blok rumah kost memanjang 2 lantai tepi barat Jl. Pejambon Gang II.' },
  w492936416: { n: 'Wisma Depan St. Gambir · Hotel Pondok Gambir', h: 10.4, st: 3, t: 'hotel', own: true, note: 'Wisma & penginapan 3 lantai sudut selatan Jl. Pejambon Gang II / V ber-balkon teduh & kanopi masuk.' },

  /* ---- Galeri Nasional NW Pavilion, Mushalla Al Mushawwir & SDN Merdeka Timur 01 / SMK Negeri 2 Wings ---- */
  w497570508:    { n: 'Galeri Nasional Indonesia · Paviliun Pameran Barat Laut', h: 9.0, st: 3, t: 'museum', own: true, note: 'Paviliun kolonial putih 2 lantai beratap limasan terakota di barat laut kompleks Galeri Nasional Indonesia.' },
  w492905612:    { n: 'Mushalla Al Mushawwir · SMK Negeri 2 / SDN Merdeka Timur', h: 6.0, st: 3, t: 'mosque', own: true, note: 'Mushalla 1 lantai berdinding putih-krem & atap limasan genteng terakota di tepi barat lapangan sekolah (Satelit 2026).' },
  w499205078:    { n: 'SD Negeri Merdeka Timur 01 Pagi · Sayap Utara', h: 8.8, st: 3, t: 'school', own: true, note: 'Gedung sekolah 2 lantai krem-putih berselasar kolom & atap limasan genteng terakota menghadap lapangan basket merah-hijau.' },
  w492894821:    { n: 'SMK Negeri 2 Jakarta · Sayap Selatan Lapangan', h: 8.8, st: 3, t: 'school', own: true, note: 'Gedung sekolah 2 lantai berselasar teduh & atap limasan genteng terakota di sisi selatan lapangan upacara/basket.' },
  ov_87b248edbb: { n: 'Pos Penunjang Mushalla Al Mushawwir', h: 3.8, st: 3, t: 'service', own: true, note: 'Paviliun wudu & penunjang 1 lantai di selatan Mushalla Al Mushawwir.' },
  ov_a75164d131: { n: 'Kantin & Penunjang SDN Merdeka Timur 01', h: 4.0, st: 3, t: 'school', own: true, note: 'Kantin sekolah 1 lantai tepi timur lapangan SDN Merdeka Timur 01 Pagi.' },
  w497570509:    { n: 'Pos Penjagaan Timur Grha Pertamina / Pejambon V', h: 4.4, st: 3, t: 'service', own: true, note: 'Bangunan penunjang 1 lantai sudut timur laut Gedung Parkir Grha Pertamina & ujung Jl. Pejambon V.' },
};

export const IMMANUEL_PERTAMINA_CURATION = {
  ...CURATION_BASE,
  ...Object.fromEntries(PEJAMBON_KAMPUNG_IDS.map((id, idx) => [
    id,
    {
      n: idx % 3 === 0 ? 'Rumah Kost & Hunian Kampung Pejambon' : (idx % 3 === 1 ? 'Warung & Rumah Warga Jl. Pejambon II–V' : 'Rumah Tinggal Kampung Pejambon'),
      h: idx % 2 === 0 ? 6.6 : 4.2,
      st: 3,
      t: 'residential',
      own: true,
      note: 'Hunian urban & rumah kost 1-2 lantai kampung Jl. Pejambon II–V beratap genteng terakota / seng bergelombang, kanopi teritis, & halaman beton (Satelit 2026 & Street View Pejambon II).',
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
 * 6-Scale Precinct Builder for:
 * 1) GPIB Gereja Immanuel perimeter white picket fence, curved west gate, south parking strip & rear Synod compound
 * 2) Grha Pertamina dark picket fence, tiered hedges, north inverted-U portal arch, twin pos satpam,
 *    3D metallic gold GRHA PERTAMINA letters, dark charcoal Pertamina+BTN monument totem & granite arrival plaza
 * 3) Pejambon I–V concrete neighborhood paving, Rumah Kost 10, Saung Immanuel, Masjid Al Huda (flat roof),
 *    GAPURA JL. PEJAMBON II, and 109 grounded Jakarta kampung vernacular houses/kosts
 * 4) Galeri Nasional Indonesia frontage wrought-iron fence, white curved steel arch, 3D red letters,
 *    maroon signboard, guardhouse, Mushalla Al Mushawwir & SDN/SMK school wings + red/green basketball court.
 */
export function buildImmanuelPertaminaPrecinct(ctx, deps) {
  const {
    FT, LMK, TEC, addDet, archSolidPBR, box, cyl, ext, frame, goldM, lbGlow, obbOf,
    smartTerracottaRoof, spotClear, treeSpotClear, nearZoneRoad, inZoneWater,
    mats, parkCars,
  } = deps;

  const {
    matIvoryStone, matWarmSand, matColWhite, matGranitePl, matGraniteLt,
    matAluSilver, matAluDark, matForestIron, matBurgundy, matTerraRoof,
    matTerraRidge, matKkpNavy, matTeakWood, matHeliYellow, matLawnRich,
    matAsphaltLot, matFlagRed, matDipGlass, matPertGlass,
    matPertRed, matPertBlue, matPertGreen, matAgamaGrn, matRoofDeck,
    mat3dWht, mat3dGld, mat3dRed, mat3dBlu,
  } = mats;

  // Cohesive vernacular PBR materials via archSolidPBR (ZERO new literal patch() keys!)
  const matZincRoof     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x868e96, roughness: 0.46, metalness: 0.44 }), 'ipZincRf', { scale: 0.34, wetK: 0.20 });
  const matZincDark     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x5d646c, roughness: 0.50, metalness: 0.38 }), 'ipZincDk', { scale: 0.36, wetK: 0.22 });
  const matOchreRoof    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb66c3e, roughness: 0.62, metalness: 0.04, side: THREE.DoubleSide }), 'ipOchreR', { scale: 0.34, wetK: 0.22 });
  const matWeathTile    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8a4835, roughness: 0.66, metalness: 0.04, side: THREE.DoubleSide }), 'ipWTile',  { scale: 0.34, wetK: 0.22 });
  const matSageWall     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc9d3c6, roughness: 0.68, metalness: 0.03 }), 'ipSageW',  { scale: 0.38, wetK: 0.22 });
  const matOchreWall    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdccaa8, roughness: 0.66, metalness: 0.03 }), 'ipOchrW',  { scale: 0.38, wetK: 0.22 });
  const matCoolPlaster  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd8dce0, roughness: 0.64, metalness: 0.04 }), 'ipCPlast', { scale: 0.38, wetK: 0.22 });
  const matShutterGrn   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x224c32, roughness: 0.54, metalness: 0.16 }), 'ipShutG',  { scale: 0.36, wetK: 0.20 });
  const matBronzePlaque = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x423020, roughness: 0.38, metalness: 0.52 }), 'ipBronz',  { scale: 0.34, wetK: 0.16 });
  const matHedgeRed     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x7c2a2c, roughness: 0.78, metalness: 0.02 }), 'ipHdgR',   { scale: 0.44, wetK: 0.18 });
  const matHedgeGrn     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2a6630, roughness: 0.80, metalness: 0.02 }), 'ipHdgG',   { scale: 0.44, wetK: 0.18 });
  const matConblock     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9c9992, roughness: 0.78, metalness: 0.04 }), 'ipConblk', { scale: 0.44, wetK: 0.26 });
  const matCourtGreen   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x276a45, roughness: 0.72, metalness: 0.04 }), 'ipCrtGrn', { scale: 0.42, wetK: 0.22 });
  const matCourtRed     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9e382e, roughness: 0.72, metalness: 0.04 }), 'ipCrtRed', { scale: 0.42, wetK: 0.22 });
  const matTorenOrange  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd46f24, roughness: 0.44, metalness: 0.08 }), 'ipToren',  { scale: 0.34, wetK: 0.16 });
  const matBtnGold      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe6b422, roughness: 0.32, metalness: 0.42 }), 'ipBtnGld', { scale: 0.32, wetK: 0.14 });

  const roads = ctx.roadIntel;
  const roadDist = (x, z, driveOnly = true) => {
    if (roads) return roads.minGroundEdgeClearance(x, z, { driveOnly, maxDist: 22 });
    return nearZoneRoad(x, z, 0.5) ? -0.5 : 10;
  };
  const roadFree = (x, z, pad = 0.65) => roadDist(x, z, true) >= pad && !nearZoneRoad(x, z, Math.max(0.45, pad - 0.15));
  const obbClearOfRoad = (cx, cz, yaw, w, d, pad = 0.45) => {
    const f = frame(cx, cz, yaw);
    for (const [du, dv] of [[0, 0], [-w * 0.48, -d * 0.48], [w * 0.48, -d * 0.48], [-w * 0.48, d * 0.48], [w * 0.48, d * 0.48]]) {
      const [px, pz] = f.P(du, dv);
      if (roadDist(px, pz, true) < pad || inZoneWater(px, pz, 0.6)) return false;
    }
    return true;
  };

  const putSign = (frSign, du, dv, yC, w, h, text, opts, label) => {
    if (typeof document === 'undefined') return;
    const sMat = mkCutoutWordmarkMat(ctx, text, opts);
    mountLogoOnFrame(ctx, frSign, du, dv, yC, w, h, 0, sMat, { label });
  };

  // Register sterile OBB exclusions so street-furniture.js never drops random clutter inside our surveyed parcels
  registerParcelExclusion(ctx, 498, -758, 52, 42, -0.26, 'gpib_immanuel_parcel');
  registerParcelExclusion(ctx, 525, -654, 78, 36, -0.26, 'grha_pertamina_forecourt');
  registerParcelExclusion(ctx, 622, -748, 72, 68, -0.10, 'pejambon_ii_v_precinct');
  registerParcelExclusion(ctx, 490, -586, 26, 24, -0.26, 'galnas_frontage_parcel');

  /* ============================================================================
     1) GPIB GEREJA IMMANUEL PERIMETER WHITE PICKET FENCE, WEST CURVED GATE,
        SOUTH SURFACE PARKING STRIP & PAVED REAR COMPOUND APRONS
     (Strictly clear of immanuel-gambir.js rotunda, w201183581 loop & all public roads!)
     ============================================================================ */
  {
    const fidImm = -1;
    // Emit a fence segment between two points skipping mapped gate gaps and checking road clearance
    const emitWhitePicketRun = (x0, z0, x1, z1, step = 3.2) => {
      const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
      if (len < 1.5) return;
      const nSeg = Math.max(1, Math.round(len / step));
      const segL = len / nSeg;
      const yaw = Math.atan2(dz, dx);
      for (let i = 0; i < nSeg; i++) {
        const t0 = i / nSeg, t1 = (i + 1) / nSeg, tm = (t0 + t1) * 0.5;
        const mx = x0 + dx * tm, mz = z0 + dz * tm;
        const px = x0 + dx * t0, pz = z0 + dz * t0;
        if (!roadFree(mx, mz, 0.95) || !roadFree(px, pz, 0.85)) continue;
        const ff = frame(mx, mz, yaw);
        // Low white plastered plinth wall
        LMK.put(matColWhite, box(ff, 0, 0, -0.15, segL + 0.08, 0.58, 0.28), fidImm);
        // Top & bottom horizontal white rails
        LMK.put(matColWhite, box(ff, 0, 0, 0.55, segL, 0.07, 0.08), fidImm);
        LMK.put(matColWhite, box(ff, 0, 0, 1.88, segL, 0.08, 0.09), fidImm);
        // Evenly spaced square white vertical pickets
        const nP = Math.max(3, Math.round(segL / 0.36));
        for (let k = 1; k < nP; k++) {
          const u = -segL * 0.5 + (k / nP) * segL;
          LMK.put(matColWhite, box(ff, u, 0, 0.42, 0.06, 1.58, 0.06), fidImm);
        }
        // Square white masonry pillar topped with hemispherical dome finial
        LMK.put(matColWhite, box(frame(px, pz, yaw), 0, 0, -0.15, 0.44, 2.25, 0.44), fidImm);
        LMK.put(matIvoryStone, box(frame(px, pz, yaw), 0, 0, 2.08, 0.52, 0.12, 0.52), fidImm);
        LMK.put(matColWhite, new THREE.SphereGeometry(0.18, 8, 6).translate(px, 2.34, pz), fidImm);
      }
      // End pillar
      if (roadFree(x1, z1, 0.85)) {
        LMK.put(matColWhite, box(frame(x1, z1, yaw), 0, 0, -0.15, 0.44, 2.25, 0.44), fidImm);
        LMK.put(matIvoryStone, box(frame(x1, z1, yaw), 0, 0, 2.08, 0.52, 0.12, 0.52), fidImm);
        LMK.put(matColWhite, new THREE.SphereGeometry(0.18, 8, 6).translate(x1, 2.34, z1), fidImm);
      }
    };

    // West Jl. Medan Merdeka Timur frontage (aligned strictly to true outer street curb east of w109069460, with clean gate openings at w201183600 & w692744482!)
    emitWhitePicketRun(432.5, -789.0, 438.5, -764.0, 3.2); // NW corner down to north pillar of west gate
    emitWhitePicketRun(441.5, -751.0, 445.5, -735.5, 3.2); // South pillar of west gate down to SW service drive
    emitWhitePicketRun(449.0, -721.5, 454.5, -701.5, 3.2); // South of SW drive down to Grha Pertamina boundary
    // Smoothly chamfered NW corner & continuous north Jl. Pejambon frontage (strictly south of w756120347 & w458897499)
    emitWhitePicketRun(432.5, -789.0, 440.5, -796.5, 3.0);
    emitWhitePicketRun(440.5, -796.5, 498.0, -805.5, 3.4);
    emitWhitePicketRun(498.0, -805.5, 536.0, -810.0, 3.4);

    // West ceremonial entrance gate pillars (larger white square pillars + hemispherical dome finials + open curved picket leaves + dark bronze plaque!)
    const gNorth = [438.5, -764.0], gSouth = [441.5, -751.0];
    const gateYaw = Math.atan2(gSouth[1] - gNorth[1], gSouth[0] - gNorth[0]);
    for (const [gx, gz, isSouth] of [[gNorth[0], gNorth[1], false], [gSouth[0], gSouth[1], true]]) {
      if (!roadFree(gx, gz, 0.85)) continue;
      const gf = frame(gx, gz, gateYaw);
      LMK.put(matColWhite, box(gf, 0, 0, -0.15, 0.78, 2.85, 0.78), fidImm);
      LMK.put(matIvoryStone, box(gf, 0, 0, 2.66, 0.92, 0.16, 0.92), fidImm);
      LMK.put(matColWhite, new THREE.SphereGeometry(0.32, 10, 8).translate(gx, 3.04, gz), fidImm);
      // Outward-open white picket gate leaf swung cleanly inward (east) into the parcel (never blocking road or driveway!)
      const leafYaw = isSouth ? -0.32 : 0.32;
      const lf = frame(gx, gz, leafYaw);
      LMK.put(matColWhite, box(lf, 1.45, 0, 0.35, 2.6, 0.08, 0.08), fidImm);
      LMK.put(matColWhite, box(lf, 1.45, 0, 1.92, 2.6, 0.09, 0.09), fidImm);
      for (let k = 1; k <= 7; k++) {
        LMK.put(matColWhite, box(lf, 0.2 + k * 0.33, 0, 0.35, 0.06, 1.62, 0.06), fidImm);
      }
      // Mei-2025 Street View verified dark bronze rectangular nameplate plaque on front (west) face of south gate pillar
      if (isSouth) {
        LMK.put(matBronzePlaque, box(gf, 0, 0.42, 1.15, 0.56, 0.82, 0.06), fidImm);
        LMK.put(goldM, box(gf, 0, 0.45, 1.15, 0.58, 0.04, 0.02), fidImm);
        LMK.put(goldM, box(gf, 0, 0.45, 1.94, 0.58, 0.04, 0.02), fidImm);
      }
    }

    // Paved south surface parking strip & rear GPIB parish courtyard (grounded conblock, zero bald grass in built courts!)
    const gpibCourts = [
      // South surface parking strip under trees (~8 perpendicular bays between w201183581 loop & w492905608)
      [501.0, -721.0, -0.10, 32.0, 12.5, matAsphaltLot, true],
      // Rear parish & Majelis Sinode GPIB paved inner courtyard & drives
      [554.5, -756.0, -0.09, 28.0, 42.0, matConblock, false],
      [568.5, -726.0, -0.09, 24.0, 26.0, matConblock, false],
      [548.0, -789.0, -0.09, 34.0, 18.0, matConblock, false],
    ];
    for (const [cx, cz, yaw, w, d, m, isParking] of gpibCourts) {
      if (!obbClearOfRoad(cx, cz, yaw, w, d, 0.35)) continue;
      const cf = frame(cx, cz, yaw);
      LMK.put(m, box(cf, 0, 0, -0.15, w, 0.25, d), fidImm);
      if (isParking) {
        LMK.put(matGraniteLt, box(cf, 0, -d * 0.5, -0.12, w + 0.3, 0.26, 0.28), fidImm);
        LMK.put(matGraniteLt, box(cf, 0,  d * 0.5, -0.12, w + 0.3, 0.26, 0.28), fidImm);
        const carCols = [0xd8dde4, 0x242a34, 0x7c8692, 0x1c3a5e, 0x9c2828, 0x454e58];
        for (let c = 0; c < 8; c++) {
          const du = -11.5 + c * 3.1;
          LMK.put(matColWhite, box(cf, du - 1.55, 1.8, 0.10, 0.10, 0.025, 4.6), fidImm);
          if (c !== 3 && c !== 6) {
            const [wx, wz] = cf.P(du, 1.8);
            if (spotClear(wx, wz, 1.0, 1.0, 1.0) && parkCars) {
              parkCars.push([wx, wz, yaw + Math.PI * 0.5, carCols[c % carCols.length]]);
            }
          }
        }
      }
    }
    // Formal mature shade trees framing Immanuel's perimeter lawn pockets (respecting immanuel-gambir.js 8 core plants & w201183581 loop!)
    const immTrees = [
      [457, -782, 7, 1.12], [462, -770, 11, 1.08], [464, -744, 7, 1.10],
      [476, -792, 11, 1.05], [496, -796, 7, 1.12], [520, -796, 11, 1.06],
      [472, -716, 7, 1.08], [488, -714, 11, 1.04], [522, -716, 7, 1.02],
    ];
    for (const [tx, tz, kind, sc] of immTrees) {
      if (treeSpotClear(tx, tz, 2.8, 2.4, 1.8)) {
        ctx.state.EXTRA_TREES.push([tx, tz, kind, sc, 1.0, 2]);
      }
    }
  }

  /* ============================================================================
     2) GRHA PERTAMINA STREETFRONT FORECOURT, DARK PICKET FENCE, TIERED HEDGES,
        3D GOLD "GRHA PERTAMINA" LETTERS, DARK PERTAMINA+BTN TOTEM, NORTH PORTAL
        ARCH & TWIN POS SATPAM (REPLACING ALL 3 RANDOM OVERTURE BOXES!)
     ============================================================================ */
  {
    const fidPert = -1;
    const pertYaw = -0.285; // Parallel to Jl. Medan Merdeka Timur east frontage (w109069460)

    // Continuous grounded granite arrival promenade & north/west forecourt plaza (eliminates raw bare grass!)
    const pertPads = [
      [464.5, -674.5, pertYaw, 26.0, 24.0, matGraniteLt],
      [470.5, -646.5, pertYaw, 24.0, 32.0, matGraniteLt],
      [499.5, -674.0, -0.08,   31.0, 19.0, matAsphaltLot],
      [530.0, -688.0, -0.06,   46.0, 14.0, matAsphaltLot],
      [604.0, -674.0, -0.06,   48.0, 16.0, matAsphaltLot],
      [656.0, -674.0, -0.06,   36.0, 16.0, matConblock],
    ];
    for (const [cx, cz, yaw, w, d, m] of pertPads) {
      if (!obbClearOfRoad(cx, cz, yaw, w, d, 0.35)) continue;
      LMK.put(m, box(frame(cx, cz, yaw), 0, 0, -0.15, w, 0.25, d), fidPert);
    }

    // Articulated corporate visitor parking court + curbed tropical planter islands & pedestrian promenade north of Tower Fastron!
    if (obbClearOfRoad(499.5, -674.0, -0.08, 31, 18, 0.55)) {
      const pfNw = frame(499.5, -674.0, -0.08);
      // Granite pedestrian spine linking Tower Fastron north wing to Wisma Sario
      LMK.put(matGraniteLt, box(pfNw, 0, 7.4, -0.10, 29.0, 0.28, 3.0), fidPert);
      // Twin curbed landscaped planter islands framing the executive visitor bays
      for (const du of [-9.5, 9.5]) {
        LMK.put(matGranitePl, box(pfNw, du, -6.6, -0.10, 8.2, 0.36, 3.2), fidPert);
        LMK.put(matLawnRich,  box(pfNw, du, -6.6,  0.24, 7.4, 0.08, 2.4), fidPert);
        LMK.put(matHedgeGrn,  box(pfNw, du, -6.6,  0.30, 5.8, 0.52, 1.0), fidPert);
      }
      const carCols = [0x1c222b, 0xd8dde4, 0x7c8692, 0x243a56, 0xb8bec6, 0x3b424c];
      for (let c = 0; c < 8; c++) {
        const du = -10.8 + c * 3.1;
        LMK.put(matColWhite, box(pfNw, du - 1.5, 1.4, 0.105, 0.10, 0.025, 4.8), fidPert);
        if (c !== 2 && c !== 5) {
          const [wx, wz] = pfNw.P(du, 1.4);
          if (spotClear(wx, wz, 1.0, 1.0, 1.0) && parkCars) {
            parkCars.push([wx, wz, -0.08 + Math.PI * 0.5, carCols[c % carCols.length]]);
          }
        }
      }
    }

    // Dedicated roadside surface parking bays in NE Grha Pertamina lot + Sumur Resapan landscape strip
    const pfNe = frame(604.0, -674.0, -0.06);
    if (obbClearOfRoad(604.0, -674.0, -0.06, 36, 12, 0.35)) {
      const carCols = [0x1c222b, 0xd8dde4, 0x7c8692, 0x243a56, 0xb8bec6, 0x8e2424];
      for (let c = 0; c < 10; c++) {
        const du = -14.5 + c * 3.1;
        LMK.put(matColWhite, box(pfNe, du - 1.5, -2.2, 0.105, 0.10, 0.025, 4.8), fidPert);
        if (c % 4 !== 2) {
          const [wx, wz] = pfNe.P(du, -2.2);
          if (spotClear(wx, wz, 1.0, 1.0, 1.0) && parkCars) {
            parkCars.push([wx, wz, -0.06 + Math.PI * 0.5, carCols[c % carCols.length]]);
          }
        }
      }
      // Sumur Resapan & manicured green strip bordering Jl. Pejambon I
      LMK.put(matGranitePl, box(pfNe, 0, -7.2, -0.10, 42.0, 0.34, 2.2), fidPert);
      LMK.put(matLawnRich,  box(pfNe, 0, -7.2,  0.22, 41.2, 0.08, 1.6), fidPert);
    }

    // Dark charcoal vertical metal picket perimeter fence + coiled-wire top rail + multi-tiered red/green ornamental hedges!
    const emitDarkPicketRun = (x0, z0, x1, z1, step = 3.0) => {
      const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
      if (len < 1.2) return;
      const nSeg = Math.max(1, Math.round(len / step));
      const segL = len / nSeg;
      const yaw = Math.atan2(dz, dx);
      for (let i = 0; i < nSeg; i++) {
        const tm = (i + 0.5) / nSeg;
        const mx = x0 + dx * tm, mz = z0 + dz * tm;
        const px = x0 + dx * (i / nSeg), pz = z0 + dz * (i / nSeg);
        if (!roadFree(mx, mz, 0.85)) continue;
        const ff = frame(mx, mz, yaw);
        // Dark granite base curb + black vertical pickets + top security rail
        LMK.put(matGranitePl, box(ff, 0, 0, -0.15, segL + 0.06, 0.52, 0.30), fidPert);
        LMK.put(matAluDark,   box(ff, 0, 0, 0.52, segL, 0.07, 0.07), fidPert);
        LMK.put(matAluDark,   box(ff, 0, 0, 2.18, segL, 0.08, 0.08), fidPert);
        // Silver concertina/razor security rail crowning dark fence
        LMK.put(matAluSilver, box(ff, 0, 0, 2.34, segL, 0.14, 0.16), fidPert);
        const nP = Math.max(3, Math.round(segL / 0.34));
        for (let k = 1; k < nP; k++) {
          const u = -segL * 0.5 + (k / nP) * segL;
          LMK.put(matAluDark, box(ff, u, 0, 0.38, 0.05, 1.88, 0.05), fidPert);
        }
        LMK.put(matAluDark, box(frame(px, pz, yaw), 0, 0, -0.15, 0.24, 2.52, 0.24), fidPert);
        // Multi-tiered trimmed ornamental hedges (outer crimson-red, inner lush green) right along fence!
        LMK.put(matHedgeRed, box(ff, 0, -0.58, 0.04, segL + 0.04, 0.52, 0.58), fidPert);
        LMK.put(matHedgeGrn, box(ff, 0, -1.18, 0.04, segL + 0.04, 0.78, 0.62), fidPert);
      }
    };
    // Central frontage between north gate (w1203872121 @ z=-685) and south driveway (w1219454294 @ z=-611)
    emitDarkPicketRun(444.5, -678.5, 456.2, -637.5, 3.2);
    emitDarkPicketRun(458.5, -629.5, 462.5, -616.5, 3.2);

    // 1) Freestanding giant 3D metallic GOLD letters "GRHA PERTAMINA" in the central landscaped forecourt!
    {
      const sx = 456.0, sz = -658.0;
      const nx = -0.958, nz = 0.287; // Facing Jl. Medan Merdeka Timur!
      const sfr = frame(sx, sz, Math.atan2(-nx, nz));
      if (roadFree(sx, sz, 1.5)) {
        // Landscaped elevated granite & lawn plinth supporting giant gold letters
        LMK.put(matGranitePl, box(sfr, 0, -0.4, -0.15, 16.5, 0.85, 3.2), fidPert);
        LMK.put(matLawnRich,  box(sfr, 0, -1.2,  0.58, 15.8, 0.14, 1.6), fidPert);
        LMK.put(matAluDark,   box(sfr, 0,  0.35, 0.68, 15.2, 0.22, 0.52), fidPert);
        const [tx, tz] = sfr.P(0, 0.42);
        put3DText(LMK, mat3dGld, 'GRHA PERTAMINA', tx, 0.90, tz, nx, nz, 1.28, 0.26, fidPert, 0.14, 0.24);
      }
    }

    // 2) Tall dark charcoal South Entrance Totem Pylon with 3D Pertamina logo on top + Bank BTN badge below!
    {
      const px = 463.8, pz = -623.5;
      const nx = -0.958, nz = 0.287;
      if (roadFree(px, pz, 1.2)) {
        const pf = frame(px, pz, Math.atan2(-nx, nz));
        // Granite step base + tall dark charcoal architectural totem monolith (h = 7.4 m!)
        LMK.put(matGranitePl, box(pf, 0, 0, -0.15, 2.9, 0.52, 1.35), fidPert);
        LMK.put(matAluDark,   box(pf, 0, 0,  0.36, 2.35, 7.1, 0.78), fidPert);
        LMK.put(matAluSilver, box(pf, -1.16, 0, 0.36, 0.08, 7.1, 0.82), fidPert);
        LMK.put(matAluSilver, box(pf,  1.16, 0, 0.36, 0.08, 7.1, 0.82), fidPert);
        LMK.put(matPertRed,   box(pf, 0, 0, 7.46, 2.42, 0.14, 0.82), fidPert);
        // Sculpted 3D Pertamina tricolor stacked emblem + luminous white PERTAMINA on upper totem face!
        const [lx, lz] = pf.P(0, 0.41);
        const toneMats = { red: mat3dRed, blue: mat3dBlu, green: matPertGreen, ink: mat3dWht };
        for (const [tone, geo] of buildPertaminaStacked3D(lx, lz, 4.95, nx, nz, 1.88, 0.10)) {
          LMK.put(toneMats[tone] || mat3dWht, geo, fidPert);
        }
        // Bank BTN accent divider + glowing gold/blue BTN tenant fascia on lower totem face
        LMK.put(matBtnGold, box(pf, 0, 0.40, 3.65, 1.85, 0.08, 0.06), fidPert);
        LMK.put(matKkpNavy, box(pf, 0, 0.40, 2.15, 1.95, 1.25, 0.08), fidPert);
        putSign(pf, 0, 0.46, 2.78, 1.80, 0.96, 'Bank btn', {
          sub: 'KCP GRHA PERTAMINA', color: '#ffffff', subColor: '#f2c94c', wPx: 512, hPx: 256,
        }, 'GrhaPertamina_TotemBTN');
      }
    }

    // 3) Curated replacements for the 3 stray Overture boxes in front of Grha Pertamina!
    // ov_090061c8e1 ([450.8,-690.8]): North Entrance Gate Light-Grey Inverted-U Portal Arch + North Pos Satpam!
    addDet('ov_090061c8e1', ({ fid, ring }) => {
      const o = obbOf(ring);
      // Grounded white/grey glass-walled North Pos Satpam strictly on northern half clear of w1203872121
      const gf = frame(o.cx, o.cz, o.a);
      LMK.put(matGranitePl, box(gf, 0, 0, -0.15, Math.min(o.L, 11.5), 0.36, Math.min(o.W, 4.6)), fid);
      LMK.put(matColWhite,  box(gf, -1.8, 0, 0.20, 5.2, 3.1, 3.4), fid);
      LMK.put(matPertGlass, box(gf, -1.8, 0, 1.15, 5.28, 1.55, 3.48), fid);
      LMK.put(matAluSilver, box(gf, -1.8, 0, 3.30, 6.2, 0.34, 4.2), fid);
      // Light-grey sleek inverted-U portal pier anchored beside north driveway
      LMK.put(matAluSilver, box(gf, 3.2, 0, 0.20, 1.25, 5.4, 1.45), fid);
      LMK.put(matPertRed,   box(gf, 3.2, 0, 4.95, 1.32, 0.26, 1.52), fid);
      putSign(frame(o.cx, o.cz, o.a), -1.8, -1.78, 3.46, 5.4, 0.56, 'GRHA PERTAMINA', {
        color: '#1b2430', wPx: 768, hPx: 140,
      }, 'PertNorthGate');
      if (FT[fid]) FT[fid].top = 5.8;
    });

    // ov_a81bcc0241 ([455,-673.3]): Twin South-side North-Gate Pos Satpam + Landscaped Granite Forecourt Terrace
    addDet('ov_a81bcc0241', ({ fid, ring }) => {
      const o = obbOf(ring);
      const gf = frame(o.cx, o.cz, o.a);
      // Stepped granite landscape court + sleek glass security booth (replaces generic 7m beige house!)
      LMK.put(matGraniteLt, box(gf, 0, 0, -0.15, o.L * 0.92, 0.32, o.W * 0.88), fid);
      LMK.put(matHedgeGrn,  box(gf, 0, o.W * 0.28, 0.16, o.L * 0.76, 0.62, 1.4), fid);
      LMK.put(matColWhite,  box(gf, -o.L * 0.18, -o.W * 0.12, 0.16, 4.6, 2.95, 3.6), fid);
      LMK.put(matPertGlass, box(gf, -o.L * 0.18, -o.W * 0.12, 1.05, 4.68, 1.45, 3.68), fid);
      LMK.put(matAluSilver, box(gf, -o.L * 0.18, -o.W * 0.12, 3.12, 5.6, 0.30, 4.4), fid);
      LMK.put(matAluDark,   box(gf, -o.L * 0.18, -o.W * 0.12, 3.40, 5.66, 0.12, 4.46), fid);
      if (FT[fid]) FT[fid].top = 3.8;
    });

    // ov_5d56f775de ([465.8,-639.8]): Replaces absurd red-roofed village house in front of Tower Fastron lobby!
    // Replaced with sculpted granite arrival terrace, tiered ornamental planter, glass drop-off canopy & flagpoles!
    addDet('ov_5d56f775de', ({ fid, ring }) => {
      const o = obbOf(ring);
      const gf = frame(o.cx, o.cz, o.a);
      LMK.put(matGraniteLt, box(gf, 0, 0, -0.15, o.L * 0.94, 0.32, o.W * 0.90), fid);
      LMK.put(matGranitePl, box(gf, 0, 0,  0.16, o.L * 0.68, 0.36, o.W * 0.52), fid);
      LMK.put(matLawnRich,  box(gf, 0, 0,  0.48, o.L * 0.62, 0.10, o.W * 0.44), fid);
      LMK.put(matHedgeRed,  box(gf, 0, -o.W * 0.16, 0.56, o.L * 0.56, 0.44, 0.68), fid);
      // 3 formal corporate flagpoles (Merah Putih + Pertamina corporate banners)
      for (const du of [-3.6, 0, 3.6]) {
        const [fx, fz] = gf.P(du, 0.6);
        LMK.put(matGranitePl, cyl(fx, fz, 0.16, 0.42, 0.42, 0.34, 8), fid);
        LMK.put(matAluSilver, cyl(fx, fz, 0.58, 10.5, 0.065, 0.038, 8), fid);
        LMK.put(goldM, new THREE.SphereGeometry(0.11, 7, 6).translate(fx, 11.14, fz), fid);
        const fFr = frame(fx, fz, 0.32);
        if (du === 0) {
          LMK.put(matFlagRed,  box(fFr, 0.95, 0, 10.35, 1.85, 0.58, 0.04), fid);
          LMK.put(matColWhite, box(fFr, 0.95, 0,  9.77, 1.85, 0.58, 0.04), fid);
        } else {
          LMK.put(du < 0 ? matPertBlue : matPertRed, box(fFr, 0.85, 0, 9.75, 1.65, 0.96, 0.04), fid);
        }
      }
      if (FT[fid]) FT[fid].top = 11.5;
    });
  }

  /* ============================================================================
     3) REAR GPIB IMMANUEL COLONIAL ANNEXES, KANTOR MAJELIS SINODE GPIB &
        WISMA SARIO PERTAMINA (15 BUILDINGS, ALL own: true!)
     ============================================================================ */
  for (const id of GPIB_COLONIAL_IDS) {
    addDet(id, ({ fid, ring }) => {
      const H = CURATION_BASE[id].h;
      const yEave = Math.max(3.6, H - 2.3);
      TEC.recessedBayWall(ring, 0, yEave, fid, {
        matFrame: matColWhite, matGlass: matDipGlass, matAccent: matShutterGrn, matPlinth: matGranitePl,
        plinthH: 0.65, floorH: yEave > 5.0 ? 3.1 : yEave - 0.65, bayW: 3.1, recess: 0.52,
        spandrelH: 0.78, pierW: 0.46, browD: 0.24, cornerPierW: 0.72, minEdgeL: 2.2,
      });
      smartTerracottaRoof(ring, yEave, fid, { matFascia: matColWhite, matDeck: matTerraRoof, eaveOut: 0.78, ridgeInset: 4.6, rise: 2.55 });
      if (FT[fid]) FT[fid].top = yEave + 2.8;
    });
  }

  for (const id of GPIB_SYNOD_IDS) {
    addDet(id, ({ fid, ring }) => {
      const H = CURATION_BASE[id].h;
      const yEave = H - 2.6;
      TEC.recessedBayWall(ring, 0, yEave, fid, {
        matFrame: matIvoryStone, matGlass: matDipGlass, matAccent: matAluDark, matPlinth: matGranitePl,
        plinthH: 1.1, floorH: 3.2, bayW: 3.6, recess: 0.60, spandrelH: 0.88, pierW: 0.48, browD: 0.30, cornerPierW: 1.0, minEdgeL: 2.4,
      });
      smartTerracottaRoof(ring, yEave, fid, { matFascia: matColWhite, matDeck: matTerraRoof, eaveOut: 0.85, ridgeInset: 5.2, rise: 3.1 });
      if (id === 'w492905628') {
        const eW = TEC.pickEdge(ring, -1, 0, 7);
        const pc = eW && TEC.groundedPorteCochere(eW, fid, {
          matDeck: matGraniteLt, matColumn: matColWhite, matFascia: matIvoryStone,
          matSoffit: matTeakWood, width: 9.0, depth: 3.4, clearH: 3.6, nCols: 4,
        });
        if (pc) {
          const pcFr = frame(pc.frontX, pc.frontZ, Math.atan2(-pc.nx, pc.nz));
          putSign(pcFr, 0, 0.12, pc.midY, 7.6, 1.05, 'MAJELIS SINODE GPIB', {
            sub: 'JL. MEDAN MERDEKA TIMUR NO. 10', color: '#1b2c3e', subColor: '#6a4c28', wPx: 1024, hPx: 220,
          }, 'MajelisSinode_GPIB');
        }
      }
      if (FT[fid]) FT[fid].top = yEave + 3.2;
    });
  }

  for (const id of WISMA_SARIO_IDS) {
    addDet(id, ({ fid, ring }) => {
      const isMain = id === 'w492905608';
      const H = CURATION_BASE[id].h;
      const yTop = isMain ? H - 1.4 : H - 0.6;
      TEC.recessedBayWall(ring, 0, yTop, fid, {
        matFrame: matCoolPlaster, matGlass: matPertGlass, matAccent: matAluDark, matPlinth: matGranitePl,
        plinthH: isMain ? 1.1 : 0.45, floorH: 3.2, bayW: 3.8, recess: 0.54, spandrelH: 0.86, pierW: 0.44, browD: 0.28, cornerPierW: 0.9, minEdgeL: 2.0,
      });
      if (isMain) {
        // Satellite-verified light-grey standing-seam ribbed metal roof on Wisma Sario Pertamina!
        const o = obbOf(ring);
        putProfiledHipRoof(LMK, ctx.LK, { roof: matZincRoof, soffit: matColWhite, ridge: matAluDark }, o, -o.L * 0.5, o.L * 0.5, -o.W * 0.5, o.W * 0.5, yTop, 1.9, fid, { eaveOut: 0.65 });
      } else {
        TEC.roofAssembly(ring, yTop, fid, {
          kind: 'flat_parapet', matParapet: matCoolPlaster, matCoping: matAluDark, matDeck: matRoofDeck,
          parapetH: 0.55, parapetT: 0.30, withPenthouse: false,
        });
      }
      if (FT[fid]) FT[fid].top = H + 0.8;
    });
  }

  /* ============================================================================
     4) PEJAMBON I–V CONTINUOUS CONCRETE NEIGHBORHOOD PAVING, GAPURA,
        LANDMARK KOSTS / WARUNGS, FLAT-ROOF MASJID AL HUDA & 109 KAMPUNG HOUSES
     ============================================================================ */
  {
    const fidPej = -1;
    // Continuous concrete/conblock sub-parcel grid under Pejambon I–V (tested corner-by-corner clear of every mapped alley!)
    const pejYaw = -0.11;
    for (let gx = 582; gx <= 686; gx += 16) {
      for (let gz = -814; gz <= -674; gz += 16) {
        if (!obbClearOfRoad(gx, gz, pejYaw, 15.2, 15.2, 0.25)) {
          // Try 4 smaller 7.6 m sub-quads so paving hugs alley curbs tightly without encroaching asphalt
          for (const [dx, dz] of [[-3.8, -3.8], [3.8, -3.8], [-3.8, 3.8], [3.8, 3.8]]) {
            const sx = gx + dx, sz = gz + dz;
            if (obbClearOfRoad(sx, sz, pejYaw, 7.2, 7.2, 0.22)) {
              LMK.put(matConblock, box(frame(sx, sz, pejYaw), 0, 0, -0.15, 7.4, 0.24, 7.4), fidPej);
            }
          }
        } else {
          LMK.put(matConblock, box(frame(gx, gz, pejYaw), 0, 0, -0.15, 15.6, 0.24, 15.6), fidPej);
        }
      }
    }

    // Authentic Jakarta RT/RW steel arch "GAPURA JL. PEJAMBON II" straddling clear of w1208946275 mouth (~[604,-809])
    {
      const gx = 604.2, gz = -809.2;
      const gYaw = -0.32;
      const gf = frame(gx, gz, gYaw);
      const [lx, lz] = gf.P(-2.45, 0), [rx, rz] = gf.P(2.45, 0);
      if (roadFree(lx, lz, 0.25) && roadFree(rx, rz, 0.25)) {
        LMK.put(matAgamaGrn, box(gf, -2.45, 0, -0.15, 0.42, 4.1, 0.42), fidPej);
        LMK.put(matAgamaGrn, box(gf,  2.45, 0, -0.15, 0.42, 4.1, 0.42), fidPej);
        LMK.put(matColWhite, box(gf,  0,    0,  3.65, 5.4,  0.76, 0.46), fidPej);
        LMK.put(matAgamaGrn, box(gf,  0,    0,  4.40, 5.6,  0.14, 0.54), fidPej);
        putSign(gf, 0, -0.26, 4.03, 4.8, 0.62, 'JL. PEJAMBON II', {
          sub: 'RT 02 / RW 01 · KEL. GAMBIR', color: '#1b5e36', subColor: '#3a4a3f', wPx: 768, hPx: 160,
        }, 'Gapura_PejambonII');
      }
    }
  }

  // Masjid Al Huda (w492936421): Satellite-verified flat grey/white concrete parapet roof (NO cartoon neon-green dome!)
  addDet('w492936421', ({ fid, ring }) => {
    const yTop = 6.8;
    TEC.recessedBayWall(ring, 0, yTop, fid, {
      matFrame: matColWhite, matGlass: matDipGlass, matAccent: matAgamaGrn, matPlinth: matGraniteLt,
      plinthH: 0.72, floorH: 3.05, bayW: 2.8, recess: 0.48, spandrelH: 0.72, pierW: 0.42, browD: 0.22, cornerPierW: 0.65, minEdgeL: 2.0,
    });
    // Flat grey-white concrete roof deck with clean white parapet + green accent trim band
    TEC.roofAssembly(ring, yTop, fid, {
      kind: 'flat_parapet', matParapet: matColWhite, matCoping: matAgamaGrn, matDeck: matGraniteLt,
      parapetH: 0.85, parapetT: 0.36, withPenthouse: false,
    });
    const eFront = TEC.pickEdge(ring, -1, 0, 5);
    if (eFront) {
      const fFr = frame(eFront.mx, eFront.mz, Math.atan2(-eFront.nx, eFront.nz));
      putSign(fFr, 0, 0.22, yTop + 0.44, Math.min(6.4, eFront.l * 0.72), 0.78, 'MASJID AL-HUDA', {
        color: '#1b5e36', wPx: 768, hPx: 160,
      }, 'Masjid_AlHuda');
    }
    if (FT[fid]) FT[fid].top = yTop + 1.1;
  });

  // Pejambon I–V Larger Named Kost, Culinary & Homestay Buildings
  const instSpec = {
    w492936383: { wall: matWarmSand,    roof: 'zinc',  sign: ['RUMAH KOST 10', 'JL. PEJAMBON I · GAMBIR', -0.1, -1] },
    w492936391: { wall: matColWhite,    roof: 'terra', sign: ['SAUNG IMMANUEL', 'RM MANADO & KANTIN B2', -0.1, -1] },
    w492936479: { wall: matOchreWall,   roof: 'terra', sign: ['WARUNG SATE SRI REJEKI', 'DONAT KENTANG LEA · PEJAMBON I', 0, -1] },
    w492936496: { wall: matCoolPlaster, roof: 'zinc',  sign: ['KOST HARIYANTO', 'JL. PEJAMBON I', 0, -1] },
    w492936495: { wall: matIvoryStone,  roof: 'terra', sign: null },
    w492936494: { wall: matWarmSand,    roof: 'terra', sign: ['KOST MUSTIKA', 'PEJAMBON II–III', -1, 0] },
    w492936452: { wall: matSageWall,    roof: 'zinc',  sign: null },
    w492936416: { wall: matIvoryStone,  roof: 'zinc',  sign: ['HOTEL PONDOK GAMBIR', 'WISMA DEPAN ST. GAMBIR', 1, 0] },
  };
  for (const id of PEJAMBON_INST_IDS) {
    if (id === 'w492936421') continue;
    const sp = instSpec[id];
    addDet(id, ({ fid, ring }) => {
      const H = CURATION_BASE[id].h;
      const yTop = sp.roof === 'terra' ? H - 2.0 : H - 1.2;
      TEC.recessedBayWall(ring, 0, yTop, fid, {
        matFrame: sp.wall, matGlass: matDipGlass, matAccent: matAluDark, matPlinth: matGranitePl,
        plinthH: 0.65, floorH: 3.05, bayW: 3.3, recess: 0.50, spandrelH: 0.80, pierW: 0.42, browD: 0.26, cornerPierW: 0.72, minEdgeL: 2.2,
      });
      if (sp.roof === 'terra') {
        smartTerracottaRoof(ring, yTop, fid, { matFascia: matColWhite, matDeck: matTerraRoof, eaveOut: 0.70, ridgeInset: 4.8, rise: 2.55 });
      } else {
        const o = obbOf(ring);
        putProfiledHipRoof(LMK, ctx.LK, { roof: matZincRoof, soffit: matColWhite, ridge: matAluDark }, o, -o.L * 0.5, o.L * 0.5, -o.W * 0.5, o.W * 0.5, yTop, 1.55, fid, { eaveOut: 0.55 });
      }
      if (sp.sign) {
        const [title, sub, dx, dz] = sp.sign;
        const eS = TEC.pickEdge(ring, dx, dz, 6);
        if (eS) {
          const sFr = frame(eS.mx, eS.mz, Math.atan2(-eS.nx, eS.nz));
          // Sloped corrugated zinc shopfront awning + authentic signage board
          LMK.put(matZincRoof, box(sFr, 0, 0.85, 2.92, Math.min(eS.l * 0.78, 12.0), 0.12, 1.65), fid);
          LMK.put(matBurgundy, box(sFr, 0, 0.24, 3.32, Math.min(eS.l * 0.68, 9.2), 0.88, 0.14), fid);
          putSign(sFr, 0, 0.34, 3.34, Math.min(eS.l * 0.64, 8.6), 0.74, title, {
            sub, color: '#fff8ea', subColor: '#f3d27a', wPx: 768, hPx: 180,
          }, 'PejInst_' + id);
        }
      }
      if (FT[fid]) FT[fid].top = H + 0.8;
    });
  }

  // Dense Pejambon II–V Vernacular Kampung & Kost Kit (109 footprints, ~95 tris/building, deterministic zero-Math.random!)
  const kampWalls = [matColWhite, matWarmSand, matOchreWall, matSageWall, matCoolPlaster, matIvoryStone];
  const kampRoofs = [matTerraRoof, matWeathTile, matZincRoof, matZincDark, matOchreRoof];
  for (const id of PEJAMBON_KAMPUNG_IDS) {
    addDet(id, ({ fid, ring }) => {
      const hh = idHash(id);
      const o = obbOf(ring);
      const isTwoStory = (hh % 10) < 6;
      const yEave = isTwoStory ? 5.65 : 3.25;
      const mWall = kampWalls[hh % kampWalls.length];
      const mRoof = kampRoofs[(hh >>> 4) % kampRoofs.length];
      const isZinc = mRoof === matZincRoof || mRoof === matZincDark;

      // Grounded concrete plinth + solid building volume
      LMK.put(matGranitePl, ext([ring], -0.15, 0.28), fid);
      LMK.put(mWall, ext([ring], 0.28, yEave), fid);
      // Recessed upper floor balcony / window band + crisp dark trim on street-facing long edge
      const eF = TEC.pickEdge(ring, (hh & 1) ? -1 : 1, (hh & 2) ? -1 : 1, 2.8) || TEC.pickEdge(ring, 0, -1, 2.0);
      if (eF && eF.l >= 2.6) {
        const ef = frame(eF.mx, eF.mz, Math.atan2(-eF.nx, eF.nz));
        const bw = Math.min(eF.l - 0.6, 8.5);
        // Ground-floor dark shutter / window recess + sloped corrugated zinc carport/warung awning
        LMK.put(matDipGlass, box(ef, 0, 0.04, 1.05, bw * 0.72, 1.35, 0.14), fid);
        LMK.put(matZincRoof, box(ef, 0, 0.58, 2.62, bw * 0.88, 0.10, 1.15), fid);
        if (isTwoStory) {
          // 2nd-floor window strip + Jakarta slotted balcony railing
          LMK.put(matDipGlass, box(ef, 0, 0.04, 3.85, bw * 0.76, 1.18, 0.14), fid);
          LMK.put(matAluDark,  box(ef, 0, 0.22, 3.55, bw * 0.80, 0.56, 0.08), fid);
        }
      }
      // Roof matching 2026 Satellite mix (~60% weathered clay tile hip, ~40% low-slope zinc corrugated roof + orange toren)
      const rise = isZinc ? Math.min(1.15, Math.max(0.55, Math.min(o.L, o.W) * 0.12)) : Math.min(2.1, Math.max(0.95, Math.min(o.L, o.W) * 0.22));
      const fillRatio = Math.abs(ctx.areaR(ring)) / Math.max(1, o.L * o.W);
      if (ring.length <= 6 && fillRatio >= 0.72 && o.L >= 3.2 && o.W >= 2.8) {
        putProfiledHipRoof(LMK, ctx.LK, { roof: mRoof, soffit: matColWhite, ridge: isZinc ? matAluDark : matTerraRidge }, o, -o.L * 0.5, o.L * 0.5, -o.W * 0.5, o.W * 0.5, yEave, rise, fid, { eaveOut: isZinc ? 0.38 : 0.52 });
      } else {
        LMK.put(mRoof, ext([TEC.offsetRing(ring, 0.22)], yEave - 0.08, yEave + 0.32), fid);
        LMK.put(matAluDark, ext([TEC.offsetRing(ring, -0.35)], yEave + 0.30, yEave + 0.55), fid);
      }
      // Authentic Jakarta orange plastic water tank (`toren`) on ~28% of zinc/flat roofs
      if (isZinc && ((hh >>> 8) % 4 === 0) && o.L >= 4.5 && o.W >= 4.0) {
        const [tx, tz] = o.P(o.L * 0.18, -o.W * 0.16);
        LMK.put(matTorenOrange, cyl(tx, tz, yEave + rise * 0.55, 1.05, 0.46, 0.42, 8), fid);
      }
      if (FT[fid]) FT[fid].top = yEave + rise + 0.6;
    });
  }

  /* ============================================================================
     5) GALERI NASIONAL FRONTAGE (WHITE BALL-PILLAR WROUGHT-IRON FENCE, CURVED
        WHITE STEEL ARCH, MAROON SIGNBOARD, 3D RED "GALERI NASIONAL INDONESIA",
        GUARDHOUSE) + SE SCHOOL WINGS, BASKETBALL COURT & MUSHALLA AL MUSHAWWIR
     ============================================================================ */
  {
    const fidGal = -1;
    // Galeri Nasional perimeter fence (white ball-finial square pillars + black wrought-iron spearhead railings)
    const emitGalnasFence = (x0, z0, x1, z1, step = 3.2) => {
      const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
      if (len < 1.2) return;
      const nSeg = Math.max(1, Math.round(len / step));
      const segL = len / nSeg;
      const yaw = Math.atan2(dz, dx);
      for (let i = 0; i < nSeg; i++) {
        const tm = (i + 0.5) / nSeg;
        const mx = x0 + dx * tm, mz = z0 + dz * tm;
        const px = x0 + dx * (i / nSeg), pz = z0 + dz * (i / nSeg);
        if (!roadFree(mx, mz, 0.90)) continue;
        const ff = frame(mx, mz, yaw);
        LMK.put(matColWhite, box(ff, 0, 0, -0.15, segL + 0.06, 0.62, 0.30), fidGal);
        LMK.put(matAluDark,  box(ff, 0, 0, 0.60, segL, 0.06, 0.06), fidGal);
        LMK.put(matAluDark,  box(ff, 0, 0, 1.98, segL, 0.07, 0.07), fidGal);
        const nP = Math.max(3, Math.round(segL / 0.34));
        for (let k = 1; k < nP; k++) {
          const u = -segL * 0.5 + (k / nP) * segL;
          LMK.put(matAluDark, box(ff, u, 0, 0.48, 0.045, 1.62, 0.045), fidGal);
        }
        LMK.put(matColWhite, box(frame(px, pz, yaw), 0, 0, -0.15, 0.44, 2.28, 0.44), fidGal);
        LMK.put(matColWhite, new THREE.SphereGeometry(0.18, 8, 6).translate(px, 2.30, pz), fidGal);
        LMK.put(matHedgeGrn, box(ff, 0, -0.58, 0.02, segL, 0.62, 0.55), fidGal);
      }
    };
    // North of Galnas main vehicle gate (w761526551 @ z=-573) & south of JPO Gambir (w511633302 @ z=-563.5)
    emitGalnasFence(466.5, -605.5, 472.5, -583.0, 3.2);
    emitGalnasFence(480.5, -558.5, 485.0, -542.5, 3.2);

    // Maroon-red curved-top masonry signboard north of Galnas main vehicle gate + red-tiled white guardhouse
    {
      const nx = -0.958, nz = 0.287;
      if (roadFree(472.0, -585.5, 1.2)) {
        const mf = frame(472.0, -585.5, Math.atan2(-nx, nz));
        LMK.put(matColWhite, box(mf, 0, 0, -0.15, 4.4, 0.52, 0.46), fidGal);
        LMK.put(matBurgundy, box(mf, 0, 0,  0.36, 4.1, 1.65, 0.34), fidGal);
        LMK.put(goldM,       box(mf, 0, 0,  2.02, 4.2, 0.10, 0.38), fidGal);
        putSign(mf, 0, 0.22, 1.22, 3.8, 1.12, 'GALERI NASIONAL', {
          sub: 'INDONESIA · MEDAN MERDEKA TIMUR 14', color: '#ffffff', subColor: '#f3d27a', wPx: 768, hPx: 220,
        }, 'Galnas_MaroonSign');
      }
      // Sculptural curved white tubular-steel entrance arch spanning Galeri Nasional gate mouth (high clear span 4.8 m!)
      const ax = 478.0, az = -574.5;
      const af = frame(ax, az, Math.atan2(-nx, nz));
      const [p1x, p1z] = af.P(-4.6, 0), [p2x, p2z] = af.P(4.6, 0);
      if (roadFree(p1x, p1z, 0.45) && roadFree(p2x, p2z, 0.45)) {
        LMK.put(matColWhite, cyl(p1x, p1z, -0.15, 4.9, 0.18, 0.18, 8), fidGal);
        LMK.put(matColWhite, cyl(p2x, p2z, -0.15, 4.9, 0.18, 0.18, 8), fidGal);
        LMK.put(matColWhite, box(af, 0, 0, 4.75, 9.6, 0.36, 0.42), fidGal);
        LMK.put(matColWhite, box(af, 0, 0, 5.22, 7.2, 0.26, 0.32), fidGal);
      }
      // Giant freestanding 3D RED letters "GALERI NASIONAL INDONESIA" inside front fence south of JPO!
      const rx = 483.2, rz = -552.0;
      if (roadFree(rx, rz, 1.4)) {
        const rf = frame(rx, rz, Math.atan2(-nx, nz));
        LMK.put(matGraniteLt, box(rf, 0, -0.2, -0.15, 13.8, 0.62, 1.8), fidGal);
        const [tx, tz] = rf.P(0, 0.22);
        put3DText(LMK, mat3dRed, 'GALERI NASIONAL', tx, 0.50, tz, nx, nz, 1.05, 0.22, fidGal, 0.12, 0.18);
      }
    }

    // Galeri Nasional courtyard continuous paved court linking North Exhibition Wing (w201183526) & Main Gallery
    if (obbClearOfRoad(520.0, -594.0, -0.10, 38.0, 22.0, 0.35)) {
      LMK.put(matConblock, box(frame(520.0, -594.0, -0.10), 0, 0, -0.15, 38.0, 0.24, 22.0), fidGal);
    }

    // Green-and-red painted outdoor school basketball/futsal court (w499821444 @ [700.1,-607.4])
    if (obbClearOfRoad(700.0, -607.5, -0.11, 26.0, 15.0, 0.35)) {
      const bf = frame(700.0, -607.5, -0.11);
      LMK.put(matGraniteLt,  box(bf, 0, 0, -0.15, 28.0, 0.24, 17.0), fidGal);
      LMK.put(matCourtGreen, box(bf, 0, 0,  0.09, 25.0, 0.05, 14.2), fidGal);
      LMK.put(matCourtRed,   box(bf, 0, 0,  0.14, 17.5, 0.025, 9.6), fidGal);
      LMK.put(matColWhite,   box(bf, 0, 0,  0.165, 0.14, 0.02, 13.8), fidGal);
      // Twin basketball hoops at east/west ends
      for (const sgn of [-1, 1]) {
        const [hx, hz] = bf.P(sgn * 11.2, 0);
        LMK.put(matAluDark,  cyl(hx, hz, 0.14, 3.25, 0.07, 0.07, 6), fidGal);
        LMK.put(matColWhite, box(bf, sgn * 10.6, 0, 2.85, 0.08, 0.95, 1.45), fidGal);
      }
    }
  }

  // Galeri Nasional NW colonial pavilion (w497570508), Mushalla Al Mushawwir (w492905612), SDN/SMK wings & annexes
  for (const id of GALNAS_SCHOOL_IDS) {
    addDet(id, ({ fid, ring }) => {
      const H = CURATION_BASE[id].h;
      const isSchool = id === 'w499205078' || id === 'w492894821';
      const isMushalla = id === 'w492905612';
      const isSmall = H <= 4.6;
      const yEave = isSmall ? H - 0.9 : H - 2.4;
      TEC.recessedBayWall(ring, 0, yEave, fid, {
        matFrame: isSchool ? matWarmSand : matColWhite,
        matGlass: matDipGlass,
        matAccent: isMushalla ? matAgamaGrn : (isSchool ? matTeakWood : matShutterGrn),
        matPlinth: matGranitePl,
        plinthH: isSmall ? 0.42 : 0.72,
        floorH: isSchool ? 3.1 : Math.min(3.4, yEave - 0.45),
        bayW: isSchool ? 3.8 : 3.2,
        recess: isSmall ? 0.36 : 0.54,
        spandrelH: 0.76,
        pierW: 0.44,
        browD: 0.24,
        cornerPierW: 0.72,
        minEdgeL: 2.0,
      });
      if (isSmall) {
        const o = obbOf(ring);
        putProfiledHipRoof(LMK, ctx.LK, { roof: matZincRoof, soffit: matColWhite, ridge: matAluDark }, o, -o.L * 0.5, o.L * 0.5, -o.W * 0.5, o.W * 0.5, yEave, 0.95, fid, { eaveOut: 0.45 });
      } else {
        smartTerracottaRoof(ring, yEave, fid, {
          matFascia: matColWhite,
          eaveOut: 0.85,
          ridgeInset: 2.6,
          rise: isMushalla ? 2.4 : 2.65,
        });
      }
      if (FT[fid]) FT[fid].top = H + 0.8;
    });
  }
}
