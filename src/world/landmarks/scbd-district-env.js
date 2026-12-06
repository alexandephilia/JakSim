import * as THREE from 'three';
import {
  PLINTH_EMBED_Y, createEdgeFrame, safeRoofBox, strutBetween, tubeBetween,
} from '../arch/tectonic-kernel.js';
import { put3DText } from './text-3d.js';
import { mkOfficialLogoMat, mountLogoFlushOnRing, mountLogoOnFrame } from './official-logos.js';

/**
 * SCBD Comprehensive District Architecture & Environmental Realm Module (Tectonic Overhaul):
 *  - Enforces AGENTS.md invariants across every building:
 *      * Zero bounding-box roof overhangs on concave footprints (safeRoofBox margin >= 1.8 m)
 *      * Zero inverted glass recess (all glazing strictly inset >= 0.55 m behind structure)
 *      * Zero primitive Cone/Sphere shortcuts (real architectural frames, ribs, struts, conservatories)
 *      * True 3D extruded beveled channel lettering (put3DText) + verified official brand emblems
 *      * Stage-1 wind-physical trees routed cleanly to ctx.state.EXTRA_TREES (never stale TREEDATA)
 *  1. ASHTA District 8 (textured charcoal-basalt + warm travertine galleries, open Level 8 garden, 3D ASHTA)
 *  2. West SCBD & Sudirman Frontage: GrandLucky Lot 12 (cream stucco + royal-blue fascia + 3D cap emblem),
 *     SCBD Fairgrounds Lot 14 (2-story industrial-tropical dining arcade), Plaza Asia (true hip-strut pyramid),
 *     Menara Sudirman, Sudirman Mansion, Summitmas I, Black Owl SCBD.
 *  3. Habitat Park (ribbed conservatory + 7-bay wave hall + 3D portal), SCBD Park Lot 6-8 (13 mitered
 *     pavilions + iconic curved black-steel leaf-ribbed shade canopies + emerald 3D batik star monument),
 *     Bengkel Space Lot 8 (barrel-vault hangar + oculus gables + 3D signage), 18 Parc Place & Motoplex SCBD.
 *  4. East SCBD: Capital Residence podium & ziggurat towers, Electronic City (royal-blue metal facade +
 *     flat dark roof + official triple-arc & 3D lettering), The H Club (mitered wing eave + 3D gold H CLUB),
 *     Apartemen Kusuma Candra, Elysee SCBD (3D gold), Masjid Al-Kautsar (white multi-dome + twin minarets).
 *  5. Bundaran SCBD Landscaped Reflecting Fountain Monument + EV Hubs + Shuttle Shelters + 11 Curated
 *     Surrounding SCBD Buildings (Lot 12 Annex w493605762, Garage w122159948, Masjids, Halte, MK House, etc.).
 */

export const SCBD_ENV_CURATION = {
  /* District 8 ASHTA Atrium & Black Owl */
  w498714775:  { n: 'ASHTA District 8 (Melting Pot & Level 8 Garden)', h: 28, st: 2, t: 'mall', own: true, note: 'Mal gaya hidup ikonik ASHTA District 8: fasad batu basalt arang bertekstur & travertine sampanye, galeri terbuka bertingkat, courtyard air mancur & Level 8 Rooftop Garden.' },
  w1560949446: { n: 'Black Owl SCBD & Indonesia Eximbank Annex', h: 18, st: 2, t: 'commercial', own: true, note: 'Paviliun dining & lounge kontemporer Black Owl SCBD berfasad obsidian-putih dengan sirip perunggu vertikal & kaca menjorok.' },

  /* Sudirman Frontage & West SCBD */
  w119744573:  { n: 'Plaza Asia (ex Plaza ABDA)', h: 100, st: 1, t: 'office', own: true, note: 'Menara perkantoran granit sampanye 27 lantai di Jl. Jend. Sudirman Kav. 59 bermahkota atap piramida kaca-baja berangka jurai.' },
  w122160070:  { n: 'Plaza Asia Office Park', h: 14, st: 1, t: 'office', own: true, note: 'Podium & sayap perkantoran Plaza Asia menghadap koridor Sudirman.' },
  w122160064:  { n: 'Menara Sudirman', h: 83.2, st: 1, t: 'office', own: true, note: 'Menara perkantoran neoklasik silinder berkolonade & kubah berusuk tembaga-verdigris di Jl. Jend. Sudirman Kav. 60.' },
  w122160054:  { n: 'Sudirman Mansion', h: 122.5, st: 2, t: 'apartments', own: true, note: 'Menara hunian mewah 36 lantai berfasad batu sampanye & kaca gelap di jantung koridor Sudirman-SCBD.' },
  w227442903:  { n: 'Summitmas I', h: 79.1, st: 1, t: 'office', own: true, note: 'Menara perkantoran modernis karya Nikken Sekkei (1985) berpanel pracetak putih bersih di Jl. Jend. Sudirman Kav. 61-62.' },
  w656621437:  { n: 'Gedung Dr. KRT Radjiman Wedyodiningrat', h: 80, st: 1, t: 'office', own: true, note: 'Menara perkantoran bersudut lengkung granit krem & kaca biru di sisi Sequis Center Sudirman.' },
  w122159954:  { n: 'GrandLucky Superstore SCBD', h: 11, st: 2, t: 'supermarket', own: true, note: 'Supermarket flagship GrandLucky SCBD Lot 12 berfasad stucco krem-putih lengkung, fascia biru royal tua, emblem 3D topi visor kuning-merah, kanopi kantilever abu arang & pelataran parkir luas.' },
  w123422055:  { n: 'SCBD Fairgrounds / Lot 14 Dining Arcade', h: 11.5, st: 2, t: 'commercial', own: true, note: 'Kompleks kuliner & gaya hidup industrial-tropis modern 2 lantai Lot 14 berangka baja ekspos gelap, balkon dek kayu & teras halaman terbuka.' },

  /* Habitat Park, SCBD Park (Lot 6-8), Bengkel Space & 18 Parc Place */
  w1244186471: { n: 'Habitat Park SCBD (Paviliun Botani & Kori)', h: 8, st: 2, t: 'commercial', own: true, note: 'Taman botani & oasis urban Habitat Park SCBD Lot 6 lengkap aula gelombang membran putih 7-bay, konservatori kaca berusuk, kolam koi & portal kayu-baja.' },
  w228375703:  { n: 'SCBD Park Lot 6 West Pavilions', h: 10, st: 2, t: 'commercial', own: true, note: 'Klaster paviliun kuliner modern rangka baja hitam, kaca menjorok & dek kayu jati di SCBD Park Lot 6.' },
  w228375704:  { n: 'SCBD Park Lot 7 East Courtyard', h: 11, st: 2, t: 'commercial', own: true, note: 'Klaster dining & lifestyle modern berteras kayu dan atap utilitas terpagari di SCBD Park Lot 7.' },
  w1047093428: { n: 'SCBD Park Central Dining Gallery', h: 9.5, st: 2, t: 'commercial', own: true, note: 'Galeri F&B kaca-baja kontemporer di jantung promenade kanopi daun SCBD Park.' },
  w498977778:  { n: 'SCBD Park Pavilion A', h: 6.5, st: 2, t: 'commercial', own: true, note: 'Paviliun butik F&B modern di koridor SCBD Park.' },
  w498977779:  { n: 'SCBD Park Pavilion B', h: 7.5, st: 2, t: 'commercial', own: true, note: 'Paviliun kafe kontemporer berkanopi kayu di koridor barat SCBD Park.' },
  w498977780:  { n: 'SCBD Park Pavilion C', h: 6.5, st: 2, t: 'commercial', own: true, note: 'Paviliun gaya hidup kaca-baja di SCBD Park.' },
  w528667328:  { n: 'SCBD Park Pavilion D', h: 6.5, st: 2, t: 'commercial', own: true, note: 'Paviliun kuliner & lounge SCBD Park.' },
  w528667329:  { n: 'SCBD Park Pavilion E', h: 6.5, st: 2, t: 'commercial', own: true, note: 'Paviliun kuliner & teras pergola SCBD Park.' },
  w528667395:  { n: 'SCBD Park Concierge & Restroom Pavilion', h: 4.5, st: 2, t: 'commercial', own: true, note: 'Paviliun layanan pengunjung bergaya tropis minimalis di SCBD Park.' },
  w528667396:  { n: 'SCBD Park Pavilion F', h: 6.5, st: 2, t: 'commercial', own: true, note: 'Paviliun dining selatan SCBD Park.' },
  w557560303:  { n: 'SCBD Park Pavilion G', h: 6.5, st: 2, t: 'commercial', own: true, note: 'Paviliun F&B SCBD Park menghadap promenade utama.' },
  w557560305:  { n: 'SCBD Park Pavilion H', h: 7.5, st: 2, t: 'commercial', own: true, note: 'Paviliun kafe dua tingkat berkaca penuh di SCBD Park.' },
  w557560306:  { n: 'SCBD Park Pavilion I', h: 6.5, st: 2, t: 'commercial', own: true, note: 'Paviliun gaya hidup SCBD Park.' },
  w228375706:  { n: 'Bengkel Space SCBD (Lot 8 Event Hall)', h: 12.5, st: 2, t: 'commercial', own: true, note: 'Gedung konser, pameran & gaya hidup Bengkel Space Lot 8 beratap lengkung spandek biru baja dengan jendela oculus & lettering 3D.' },
  w528667325:  { n: 'Stalk Jakarta & Mr. Park SCBD', h: 8.5, st: 2, t: 'commercial', own: true, note: 'Paviliun dining & lounge modern di tepi selatan Bengkel Space Lot 8.' },
  w528667345:  { n: '18 Parc Place SCBD - Tower A', h: 42, st: 2, t: 'office', own: true, note: 'Menara perkantoran butik & rooftop lounge kompleks 18 Parc Place SCBD.' },
  w528667344:  { n: '18 Parc Place SCBD - Tower B', h: 42, st: 2, t: 'office', own: true, note: 'Menara perkantoran butik Tower B 18 Parc Place SCBD.' },
  w528667343:  { n: '18 Parc Place SCBD - Tower C', h: 42, st: 2, t: 'office', own: true, note: 'Menara perkantoran butik Tower C 18 Parc Place SCBD.' },
  w528667342:  { n: '18 Parc Place SCBD - Tower D', h: 42, st: 2, t: 'office', own: true, note: 'Menara perkantoran butik Tower D 18 Parc Place SCBD.' },
  w528667341:  { n: '18 Parc Place SCBD - Tower E', h: 42, st: 2, t: 'office', own: true, note: 'Menara perkantoran butik Tower E 18 Parc Place SCBD.' },
  w528667349:  { n: 'Beer Hall SCBD (18 Parc Place)', h: 9.5, st: 2, t: 'commercial', own: true, note: 'Venue dining & musik industrial-modern di halaman 18 Parc Place SCBD.' },
  w528667350:  { n: 'Hyundai Motorstudio / Showroom SCBD', h: 11, st: 2, t: 'commercial', own: true, note: 'Showroom kaca modern Hyundai di gerbang 18 Parc Place SCBD.' },
  w528667326:  { n: 'Motoplex SCBD (Piaggio / Vespa Gallery)', h: 10, st: 2, t: 'commercial', own: true, note: 'Galeri otomotif kontemporer Motoplex SCBD berfasad arang tajam bersudut miring dengan jendela showroom kaca tinggi & pita brand warna.' },

  /* East SCBD: Capital Residence, Electronic City, H Club, Kusuma Candra, Elysee, Masjid Al-Kautsar */
  w228320888:  { n: 'The Capital Residence Podium & Checkerboard Courtyard', h: 20, st: 1, t: 'apartments', own: true, note: 'Podium granit kolonade The Capital Residence SCBD lengkap pelataran papan catur hitam-putih, clubhouse pergola & dinding penahan palem raja.' },
  w1244589755: { n: 'The Capital Residence (Towers 1 & 2)', h: 161, st: 2, t: 'apartments', own: true, note: 'Menara residensial mewah 38 lantai berkaca gelap-perunggu, pilaster balkon putih & mahkota ziggurat persegi 3 tingkat bercahaya hangat.' },
  w1244589756: { n: 'The Capital Residence (Tower 3)', h: 148, st: 2, t: 'apartments', own: true, note: 'Menara barat The Capital Residence SCBD bermahkota ziggurat persegi 3 tingkat.' },
  w189016559:  { n: 'SCBD Suites (The Capital Complex)', h: 112, st: 2, t: 'apartments', own: true, note: 'Menara apartemen mewah SCBD Suites berfasad granit hangat & mahkota ziggurat persegi di timur Capital Residence.' },
  w121870254:  { n: 'Electronic City SCBD (Flagship Store)', h: 14, st: 2, t: 'retail', own: true, note: 'Gerai flagship Electronic City SCBD Lot 22 berpanel metal biru royal tua, atap datar gelap ber-clerestory mundur, kanopi kisi putih & logo 3-busur.' },
  w492281468:  { n: 'The H Club SCBD (HW Group)', h: 14, st: 2, t: 'commercial', own: true, note: 'Megaclub ikonik karya HW Group beratap sayap putih mitered, dinding obsidian berusuk LED emas & lettering 3D emas H CLUB.' },
  w1244589758: { n: 'Apartemen Kusuma Candra - Tower 3', h: 87.5, st: 1, t: 'apartments', own: true, note: 'Menara tertinggi (23 lantai) Apartemen Kusuma Candra bergaya Mediterania modern beratap limasan terakota.' },
  w1244589757: { n: 'Apartemen Kusuma Candra - Tower 2', h: 66.5, st: 1, t: 'apartments', own: true, note: 'Menara tengah (17 lantai) Apartemen Kusuma Candra beratap genteng terakota menghadap kolam laguna.' },
  w1244589759: { n: 'Apartemen Kusuma Candra - Tower 1', h: 28, st: 1, t: 'apartments', own: true, note: 'Menara rendah (6 lantai) Apartemen Kusuma Candra bergaya resor Mediterania dengan kolam renang laguna.' },
  w498717449:  { n: 'Élysée SCBD', h: 24, st: 2, t: 'commercial', own: true, note: 'Pusat gaya hidup & fine dining melengkung Élysée SCBD Lot 21 berfasad batu kapur, kisi perunggu, kaca menjorok & lettering 3D emas.' },
  w521807766:  { n: 'Masjid Al-Kautsar SCBD', h: 12, st: 1, t: 'mosque', own: true, note: 'Masjid utama kawasan SCBD bergaya klasik putih berkubah jamak perak-putih & dua menara ramping di samping Gedung Artha Graha.' },

  /* Wave P3: Curated Surrounding SCBD Buildings (replaces generic procedural filler blocks!) */
  w493605762:  { n: 'SCBD Lot 12 West Service & Retail Annex', h: 8.2, st: 2, t: 'commercial', own: true, note: 'Bangunan ritel & servis pendukung Lot 12 di sisi barat GrandLucky Superstore berfasad krem-arang kontemporer.' },
  w122159948:  { n: 'SCBD Lot 12 Structured Parking Garage', h: 10.5, st: 1, t: 'parking', own: true, note: 'Gedung parkir bertingkat berkisi beton & baja gelap di tepi barat laut Lot 12 SCBD.' },
  w520234585:  { n: 'East SCBD Corporate Office Tower', h: 56, st: 2, t: 'office', own: true, note: 'Menara perkantoran kaca perak-biru & pracetak modern 14 lantai di tepi timur kawasan SCBD.' },
  w157344788:  { n: 'East SCBD Commercial & Conference Hall', h: 13.5, st: 2, t: 'commercial', own: true, note: 'Gedung komersial batu travertine & tirai kaca menjorok di koridor timur SCBD.' },
  w656621439:  { n: 'West SCBD Commercial Pavilion South', h: 12, st: 2, t: 'commercial', own: true, note: 'Paviliun komersial modern travertine & baja gelap di koridor barat Sequis-Sudirman.' },
  w656621438:  { n: 'West SCBD Commercial Pavilion North', h: 9.5, st: 2, t: 'commercial', own: true, note: 'Paviliun komersial koridor Sudirman-SCBD berkaca menjorok & atap terpagari.' },
  w521807781:  { n: 'Masjid Nurul Islam SCBD', h: 9.0, st: 1, t: 'mosque', own: true, note: 'Masjid lingkungan Masjid Nurul Islam di tepi selatan SCBD berkubah putih-hijau & menara ramping.' },
  w1244589745: { n: 'Masjid An-Nur SCBD', h: 8.5, st: 1, t: 'mosque', own: true, note: 'Paviliun masjid modern Masjid An-Nur SCBD berfasad putih bersih & kubah berusuk.' },
  w528667369:  { n: 'MK House SCBD', h: 10.5, st: 2, t: 'office', own: true, note: 'Gedung kantor butik modern MK House SCBD berfasad batu gelap, kaca tinggi & kisi kayu.' },
  w1214084116: { n: 'Halte TransJakarta Senayan Bank Jakarta', h: 7.5, st: 2, t: 'commercial', own: true, note: 'Halte busway modern TransJakarta Senayan Bank Jakarta beratap kanopi baja perak & dinding kaca.' },
  w881012940:  { n: 'Senopati-SCBD Boutique Office Tower', h: 32, st: 2, t: 'office', own: true, note: 'Menara perkantoran butik 8 lantai berfasad travertine & kaca perunggu di persimpangan barat daya SCBD-Senopati.' },
};

export function initScbdDistrictEnv(ctx, H) {
  const { frame, hollowParapet, polyLimasan, edges } = ctx.LK;
  const {
    LMK, REC, ROADS, WORLD_ANCHORS, addDet, addFeat, archGlassPBR, archSolidPBR,
    box, cyl, ext, matAndesite, matCyanGlass, patch, rep, spireM, stoneLM,
    w1Champ, w1PO, w1Pool,
  } = ctx;
  const {
    scaleR, rectFrameOf, insetRing, outsetRing, hollowRim, hollowRimMiter,
    addCleanCrown, addVerticalFins, addEdgeFins, recessedShell,
    putRing3DText, putFrame3DText, putSafeRoofPack, pushWindTree, extShapeOnFrame,
    matScbdSilver, matScbdWhite, matScbdCream, matScbdDark, matRoofMech,
    matTreasGlass, matIceGlass, matPewterGlass, matBronzeGlass, matIdxGlass,
    matGreenTer, matScbdRimWarm, matScbdRimCool,
    mat3DWhite, mat3DGold, mat3DRoyalBlue, mat3DRed, mat3DEmerald,
  } = H;

  if (!window.__EXTRA_SHRUBS) window.__EXTRA_SHRUBS = [];
  const waSeats = WORLD_ANCHORS ? WORLD_ANCHORS.seats : null;

  /* ---------- Specialized Verified SCBD District Materials ---------- */
  const matAshtaTrav   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xebe3d3, roughness: 0.40, metalness: 0.04 }), 'ashTrv', { scale: 0.28, wetK: 0.16, floodK: 0.94 });
  const matAshtaBasalt = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x282c34, roughness: 0.62, metalness: 0.18 }), 'ashBsl', { scale: 0.22, wetK: 0.24 });
  const matAshtaGlass  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x3b687c, roughness: 0.05, metalness: 0.18, ...w1PO }), 'ashGls', { floorH: 4.5, bayW: 2.4, envBoost: 2.15, nightLit: 1.55 });
  const matAshtaBrass  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc9a768, roughness: 0.28, metalness: 0.72 }), 'ashBrs', { scale: 0.34, wetK: 0.14 });
  const matWarmDeck    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8e623d, roughness: 0.62, metalness: 0.04 }), 'scbdDkW', { scale: 0.38, wetK: 0.20 });
  const matGlCream     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xefece2, roughness: 0.46, metalness: 0.04 }), 'glCrm',  { scale: 0.30, wetK: 0.18, floodK: 0.92 });
  const matGlRoyalBlue = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x003b8e, roughness: 0.34, metalness: 0.20 }), 'glBlu',  { scale: 0.32, wetK: 0.16 });
  const matGlCharcoal  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2c313a, roughness: 0.44, metalness: 0.42 }), 'glChr',  { scale: 0.34, wetK: 0.18 });
  const matEcBlue      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x0d3880, roughness: 0.36, metalness: 0.30 }), 'ecBlue', { scale: 0.34, wetK: 0.16 });
  const matBengkelBlu  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3a5c80, roughness: 0.50, metalness: 0.38 }), 'bklBlu', { scale: 0.36, wetK: 0.20 });
  const matBengkelOrg  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd96828, roughness: 0.42, metalness: 0.22 }), 'bklOrg', { scale: 0.36, wetK: 0.16 });
  const matHClubWhite  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.30, metalness: 0.12 }), 'hcWht',  { scale: 0.28, wetK: 0.14, floodK: 0.96 });
  const matHClubObs    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.38, metalness: 0.54 }), 'hcObs',  { scale: 0.36, wetK: 0.18 });
  const matKusumaCream = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe6d6bc, roughness: 0.52, metalness: 0.04 }), 'kusCrm', { scale: 0.34, wetK: 0.20 });
  const matKusumaTile  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb65232, roughness: 0.58, metalness: 0.06 }), 'kusTil', { scale: 0.34, wetK: 0.22 });
  const matMosqueGrn   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1d7a5c, roughness: 0.34, metalness: 0.28 }), 'msqGrn', { scale: 0.32, wetK: 0.16 });
  const matMosqueSlv   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdde1e6, roughness: 0.32, metalness: 0.34 }), 'msqSlv', { scale: 0.30, wetK: 0.14 });
  const matCopperDome  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x427870, roughness: 0.36, metalness: 0.52 }), 'copDom', { scale: 0.34, wetK: 0.16 });
  const matKerbRed     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc42828, roughness: 0.62, metalness: 0.04 }), 'scbdKRd', { scale: 0.40, wetK: 0.20 });
  const matEvGreen     = patch(new THREE.MeshStandardMaterial({ color: 0x22d070, roughness: 0.22, emissive: 0x18c464, emissiveIntensity: 0.12 }), 'evGrn', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.22, 1.35, 0.68) * (0.14 + 1.45 * uNight);');
  });
  const matWarmBulb = patch(new THREE.MeshStandardMaterial({ color: 0xffebb8, roughness: 0.18, emissive: 0xffc668, emissiveIntensity: 0.12 }), 'scbdBlb', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.55, 1.12, 0.56) * (0.08 + 1.65 * uNight);');
  });
  const matSoftEave = patch(new THREE.MeshStandardMaterial({ color: 0xdec48e, roughness: 0.34, emissive: 0xd4a050, emissiveIntensity: 0.04 }), 'scbdEav', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.95, 0.70, 0.35) * (0.02 + 0.28 * uNight);');
  });
  const matCafeGlass = patch(new THREE.MeshStandardMaterial({ color: 0x26323c, roughness: 0.08, metalness: 0.18, emissive: 0xffcf84, emissiveIntensity: 0.10 }), 'scbdCafG', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.28, 0.90, 0.48) * (0.10 + 1.35 * smoothstep(0.05, 0.62, uNight));');
  });
  const matWaterRef = patch(new THREE.MeshStandardMaterial({ color: 0x1c7e98, roughness: 0.06, metalness: 0.20 }), 'scbdWtr', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.08, 0.40, 0.56) * (0.06 + 0.65 * uNight);');
  });
  const matEcGlass     = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x143c78, roughness: 0.05, metalness: 0.24, ...w1PO }), 'ecGls2', { floorH: 4.4, bayW: 2.2, envBoost: 2.15, nightLit: 1.48 });
  const matTensileWht  = patch(new THREE.MeshStandardMaterial({ color: 0xf4f2ea, roughness: 0.44, metalness: 0.04, emissive: 0xffd28c, emissiveIntensity: 0.06 }), 'habTns', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.18, 0.86, 0.44) * (0.04 + 1.15 * smoothstep(0.08, 0.65, uNight));');
  });
  const matFountainJet = patch(new THREE.MeshStandardMaterial({ color: 0x72f0e8, roughness: 0.14, metalness: 0.06, emissive: 0x20d8d0, emissiveIntensity: 0.24 }), 'ashJet', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.24, 1.38, 1.32) * (0.20 + 1.55 * uNight);');
  });
  const matFountainAmb = patch(new THREE.MeshStandardMaterial({ color: 0xffd688, roughness: 0.22, emissive: 0xffa830, emissiveIntensity: 0.22 }), 'ashAmb', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.65, 1.05, 0.32) * (0.14 + 1.65 * uNight);');
  });
  const matCapWarmWash = patch(new THREE.MeshStandardMaterial({ color: 0xf4e8d2, roughness: 0.36, metalness: 0.06, emissive: 0xffd488, emissiveIntensity: 0.08 }), 'capWsh', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.38, 1.12, 0.72) * (0.04 + 1.35 * smoothstep(0.08, 0.68, uNight));');
  });
  const matGateYel     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe6b41c, roughness: 0.38, metalness: 0.14 }), 'ecGtY', { scale: 0.42, wetK: 0.14 });

  /* ---------- Official Logos (all wordmarks upgraded to TRUE 3D extruded channel letters!) ---------- */
  const cutHyundai      = mkOfficialLogoMat(ctx, 'hyundai',         { mode: 'cutout', wPx: 512, hPx: 150, padX: 0.08, padY: 0.14, dayGlow: 0.20, nightGain: 1.55 });
  const cutScbdBadge    = mkOfficialLogoMat(ctx, 'scbd',            { mode: 'cutout', wPx: 256, hPx: 256, padX: 0.08, padY: 0.08, dayGlow: 0.24, nightGain: 1.65 });
  const cutElecOfficial = mkOfficialLogoMat(ctx, 'electronic-city', { mode: 'cutout', forceMonoColor: '#f4f8ff', wPx: 768, hPx: 384, padX: 0.06, padY: 0.08, dayGlow: 0.28, nightGain: 1.90 });

  /* Fast SCBD drive-road proximity check so zero environmental props ever clip onto asphalt! */
  const scbdRoads = (ROADS || []).filter(rd => {
    const p0 = rd.pl?.p?.[0];
    return p0 && p0[0] >= -2720 && p0[0] <= -1480 && p0[1] >= 4300 && p0[1] <= 5260 && !rd.r?.y && !/^(footway|steps|pedestrian|cycleway|path)$/.test(rd.r?.c || '');
  });
  const hitsScbdRoad = (x, z, pad = 1.2) => {
    for (const rd of scbdRoads) {
      const pts = rd.pl.p, hw = (rd.r.w || 6) * 0.5 + pad;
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
  const putBench = (fr, du, dv, y0, len = 2.2, faceDir = 1) => {
    const [bx, bz] = fr.P(du, dv);
    LMK.put(matAndesite, box(fr, du, dv, y0, len, 0.40, 0.52), -1);
    LMK.put(matWarmDeck, box(fr, du, dv, y0 + 0.40, len + 0.08, 0.08, 0.56), -1);
    if (waSeats) waSeats.push({ x: bx, z: bz, dir: fr.a + (faceDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5), y: y0 + 0.46 });
  };

  /* Helper: GrandLucky 3D Sculpted Yellow-and-Red Visor Cap Emblem + 3D "GrandLucky" / "SUPERSTORE" */
  const putGrandLucky3DSign = (ef, uCenter, yBase, scale, fid) => {
    const chMain = 1.45 * scale;
    const chSub  = 0.52 * scale;
    /* Gold "GrandLucky" shifted slightly right so the 3D visor cap sits cleanly on its left! */
    const [tx, tz] = ef.P(uCenter + 1.55 * scale, 0.06);
    const wMain = put3DText(LMK, mat3DGold, 'GrandLucky', tx, yBase + 0.58 * scale, tz, ef.nx, ef.nz, chMain, 0.26 * scale, fid, 0.10, 0.14);
    const [sx, sz] = ef.P(uCenter + 1.55 * scale, 0.06);
    put3DText(LMK, mat3DRed, 'SUPERSTORE', sx, yBase - 0.08 * scale, sz, ef.nx, ef.nz, chSub, 0.22 * scale, fid, 0.22, 0.14);
    /* 3D Sculpted GrandLucky Yellow Dome + Red Curved Visor Cap Emblem on left! */
    const capU = uCenter + 1.55 * scale - wMain * 0.5 - 1.55 * scale;
    const sCrown = new THREE.Shape();
    sCrown.absarc(0, 0, 1.05 * scale, 0, Math.PI, false);
    sCrown.closePath();
    const gCrown = new THREE.ExtrudeGeometry(sCrown, { depth: 0.34 * scale, bevelEnabled: true, bevelThickness: 0.05 * scale, bevelSize: 0.04 * scale, bevelSegments: 1, curveSegments: 14 });
    gCrown.translate(0, 0.25 * scale, -0.10);
    LMK.put(mat3DGold, ef.toWorldGeo(gCrown, capU, yBase - ef.yBase + 0.20 * scale, 0.06), fid);
    const sBrim = new THREE.Shape();
    sBrim.moveTo(-1.15 * scale, 0.10 * scale);
    sBrim.quadraticCurveTo(0.35 * scale, 0.42 * scale, 1.58 * scale, -0.02 * scale);
    sBrim.lineTo(1.38 * scale, -0.32 * scale);
    sBrim.quadraticCurveTo(0.20 * scale, 0.02 * scale, -1.15 * scale, -0.18 * scale);
    sBrim.closePath();
    const gBrim = new THREE.ExtrudeGeometry(sBrim, { depth: 0.42 * scale, bevelEnabled: true, bevelThickness: 0.04 * scale, bevelSize: 0.03 * scale, bevelSegments: 1, curveSegments: 12 });
    gBrim.translate(0, 0.22 * scale, -0.08);
    LMK.put(mat3DRed, ef.toWorldGeo(gBrim, capU, yBase - ef.yBase + 0.20 * scale, 0.08), fid);
  };

  /* Helper: SCBD Park Iconic Sculptural Curved Black-Steel Leaf-Ribbed Shade Canopy (verified step_118_shot_1_scbd_park.png!) */
  const buildScbdLeafCanopy = (cx0, cz0, yaw, scale, fid) => {
    const fL = frame(cx0, cz0, yaw);
    const hStem = 4.35 * scale;
    /* Grounded dark-steel curved cantilevered trunk (3-segment smooth arc via tubeBetween!) */
    const p0 = fL.P3(-2.4 * scale, 0, PLINTH_EMBED_Y);
    const p1 = fL.P3(-2.1 * scale, 0, 1.8 * scale);
    const p2 = fL.P3(-1.2 * scale, 0, 3.4 * scale);
    const p3 = fL.P3(0.0, 0, hStem);
    LMK.put(matScbdDark, tubeBetween(p0, p1, 0.20 * scale, 8), fid);
    LMK.put(matScbdDark, tubeBetween(p1, p2, 0.17 * scale, 8), fid);
    LMK.put(matScbdDark, tubeBetween(p2, p3, 0.14 * scale, 8), fid);
    /* Base collar anchored cleanly to stone promenade */
    LMK.put(matScbdDark, cyl(p0[0], p0[2], 0.02, 0.34, 0.44 * scale, 0.36 * scale, 10), fid);
    /* Pointed elliptical-leaf translucent off-white shade canopy tilted gracefully over promenade */
    const leafL = 4.4 * scale, leafW = 2.6 * scale;
    const sLeaf = new THREE.Shape();
    sLeaf.moveTo(-leafL * 0.45, 0);
    sLeaf.quadraticCurveTo(0, +leafW, +leafL * 0.55, 0);
    sLeaf.quadraticCurveTo(0, -leafW, -leafL * 0.45, 0);
    const gLeaf = new THREE.ExtrudeGeometry(sLeaf, { depth: 0.09, bevelEnabled: false, curveSegments: 16 });
    gLeaf.rotateX(-Math.PI * 0.5);
    gLeaf.rotateZ(-0.10);
    gLeaf.rotateY(fL.ry);
    gLeaf.translate(p3[0], hStem + 0.04, p3[2]);
    LMK.put(matTensileWht, gLeaf.toNonIndexed(), fid);
    /* Central spine & 6 pairs of radial dark-steel leaf-vein ribs (unmistakable silhouette from plan & oblique!) */
    const ptSpine0 = fL.P3(-leafL * 0.45, 0, hStem + 0.24);
    const ptSpine1 = fL.P3(+leafL * 0.55, 0, hStem - 0.18);
    LMK.put(matScbdDark, strutBetween(ptSpine0, ptSpine1, 0.13, 0.16), fid);
    for (let k = -2; k <= 2; k++) {
      const uFrac = k * 0.17 + 0.05;
      const uPos = uFrac * leafL;
      const yBase = hStem + 0.04 - uPos * 0.10;
      const halfSpan = leafW * (1.0 - Math.abs(uFrac) * 1.35) * 0.96;
      if (halfSpan < 0.45) continue;
      for (const sd of [-1, 1]) {
        const aR = fL.P3(uPos, 0, yBase);
        const bR = fL.P3(uPos + 0.45 * scale, sd * halfSpan, yBase - 0.08);
        LMK.put(matScbdDark, strutBetween(aR, bR, 0.09, 0.12), fid);
      }
    }
    /* Subtle warm evening uplight collar under leaf hub */
    LMK.put(matWarmBulb, cyl(p3[0], p3[2], hStem - 0.14, 0.14, 0.26 * scale, 0.20 * scale, 10), fid);
  };

  /* =========================================================================
     1) ASHTA DISTRICT 8 SHOPPING MALL COMPLEX (w498714775 — REBUILT 1:1 to step_118_shot_4_ashta_courtyard.png!)
        - Authentic high-contrast TEXTURED VOLCANIC CHARCOAL-BASALT upper cladding paired with
          WARM CHAMPAGNE TRAVERTINE fluted vertical ribs & deeply recessed >= 0.70 m glazing!
        - Eliminates raw SphereGeometry bubble: replaces with steel-and-glass louvered atrium lantern
          framing open-air Level 8 Rooftop Garden + timber decks + glass balustrades!
        - TRUE 3D glowing white "ASHTA" channel lettering on basalt upper volume, entrance canopy & East rotunda!
     ========================================================================= */
  addDet('w498714775', ({ fid, cx, cz, ring }) => {
    const rf = rectFrameOf(ring);
    const L = rf.L, W = rf.W;

    /* A) Core ASHTA Central Atrium on w498714775 (4 terraced basalt + travertine tiers, strictly recessed glazing!) */
    recessedShell(ring, PLINTH_EMBED_Y, 6.4, matAshtaBasalt, matAshtaGlass, fid, {
      recess: 0.75, baseH: 0.9, topBand: 1.0, spandrels: false, finSpacing: 4.8, finMat: matAshtaBasalt, finThick: 0.52,
    });
    LMK.put(matAshtaTrav, ext([outsetRing(ring, 0.35)], 5.9, 6.9), fid);

    /* Tier 2 (Mezzanine & Spac8 open-air terraced galleries, dark basalt piers + recessed glazing!) */
    const rT2 = insetRing(ring, 1.4);
    recessedShell(rT2, 6.9, 13.0, matAshtaTrav, matAshtaGlass, fid, {
      recess: 0.70, baseH: 0.6, topBand: 0.9, spandrels: false, finSpacing: 4.4, finMat: matAshtaTrav, finThick: 0.42,
    });
    LMK.put(matGreenTer, hollowRimMiter(ring, 12.6, 13.4, 0.15, 1.15), fid);

    /* Tier 3 (Signature dark volcanic charcoal-basalt textured upper volume + champagne travertine flutes!) */
    const rT3 = insetRing(ring, 2.8);
    recessedShell(rT3, 13.0, 19.6, matAshtaBasalt, matAshtaGlass, fid, {
      recess: 0.72, baseH: 0.6, topBand: 1.1, spandrels: false, finSpacing: 4.2, finMat: matAshtaBrass, finThick: 0.28,
    });
    LMK.put(matGreenTer, hollowRimMiter(rT2, 19.2, 19.95, 0.10, 1.10), fid);

    /* Tier 4 (Level 8 Open-Air Rooftop Garden Deck + Architectural Steel-and-Glass Louvered Atrium Lantern — ZERO sphere!) */
    const rT4 = insetRing(ring, 4.2);
    recessedShell(rT4, 19.6, 24.4, matAshtaBasalt, matAshtaGlass, fid, {
      recess: 0.65, baseH: 0.4, topBand: 0.8, spandrels: false, finSpacing: 4.0, finMat: matAshtaBrass, finThick: 0.26,
    });
    LMK.put(matAshtaBasalt, hollowRimMiter(rT4, 24.0, 26.2, 0.25, 1.25), fid);
    LMK.put(matWarmDeck,    ext([insetRing(rT4, 1.1)], 24.0, 24.65), fid);
    LMK.put(matGreenTer,    box(rf, -L * 0.20, 0, 24.65, L * 0.30, 0.50, W * 0.54), fid);
    LMK.put(matGreenTer,    box(rf, +L * 0.22, 0, 24.65, L * 0.24, 0.50, W * 0.48), fid);
    /* Architectural Melting Pot Rectangular Louvered Glass Skylight Lantern (replaces primitive SphereGeometry!) */
    LMK.put(matAshtaBasalt, box(rf, 0, 0, 24.65, 15.0, 0.85, 13.0), fid);
    LMK.put(matCyanGlass,   box(rf, 0, 0, 25.50, 13.4, 2.25, 11.4), fid);
    LMK.put(matAshtaBrass,  box(rf, 0, 0, 27.75, 15.4, 0.36, 13.4), fid);
    for (let u = -6.4; u <= 6.41; u += 1.6) {
      LMK.put(matAshtaBasalt, box(rf, u, 0, 27.95, 0.18, 0.32, 12.6), fid);
    }
    LMK.put(matScbdRimWarm, hollowRimMiter(rT4, 26.05, 26.28, 0.28, 0.32), fid);

    /* B) ASHTA North Wing & Melting Pot Connector Podium (aligned to +0.20 rad District 8 grid) */
    const fNorth = frame(-2282, 4991, 0.20);
    LMK.put(matAshtaBasalt, box(fNorth, 0, 0, PLINTH_EMBED_Y, 58, 1.8, 34), fid);
    LMK.put(matAshtaGlass,  box(fNorth, 0, 0, 1.4, 53.5, 17.5, 29.5), fid);
    for (const ySlab of [6.4, 12.6, 18.8]) {
      LMK.put(ySlab > 12 ? matAshtaBasalt : matAshtaTrav, box(fNorth, 0, 0, ySlab, 58.5 - (ySlab - 6) * 0.35, 1.25, 34.5 - (ySlab - 6) * 0.3), fid);
    }
    /* Fluted champagne travertine vertical ribs framing North Wing recesses */
    for (let du = -24; du <= 24; du += 4.8) {
      for (const sd of [-1, 1]) LMK.put(matAshtaTrav, box(fNorth, du, sd * 16.5, 1.4, 0.56, 17.6, 0.95), fid);
    }
    /* Curved dark-basalt & glass East SCBD Drop-Off Rotunda */
    const [rotX, rotZ] = fNorth.P(29.0, 0);
    LMK.put(matAshtaGlass,  cyl(rotX, rotZ, 0.0, 18.8, 10.6, 10.6, 24), fid);
    LMK.put(matAshtaBasalt, cyl(rotX, rotZ, 13.0, 6.2, 12.6, 12.6, 24), fid);
    LMK.put(matAshtaTrav,   cyl(rotX, rotZ, 6.2, 0.65, 12.8, 12.8, 24), fid);
    LMK.put(matAshtaBrass,  cyl(rotX, rotZ, 12.4, 0.55, 12.7, 12.7, 24), fid);
    LMK.put(matWarmDeck,    box(fNorth, 0, 0, 19.95, 48, 0.35, 26), fid);
    LMK.put(matGreenTer,    box(fNorth, -13, 0, 20.30, 15, 0.48, 19), fid);
    LMK.put(matGreenTer,    box(fNorth, +13, 0, 20.30, 14, 0.48, 18), fid);
    LMK.put(matAshtaGlass,  box(fNorth, 0, 0, 20.30, 12, 4.4, 13), fid);
    LMK.put(matAshtaBasalt, box(fNorth, 0, 0, 24.70, 14, 0.58, 15), fid);

    /* Central Glass Arcade Connector linking fNorth smoothly into w498714775 */
    const fConn = frame(-2292, 5032, 0.20);
    LMK.put(matAshtaGlass,  box(fConn, 0, 0, 0.0, 20.6, 18.4, 38), fid);
    for (const ySlab of [6.4, 12.6, 18.4]) LMK.put(matAshtaTrav, box(fConn, 0, 0, ySlab, 23.6, 1.05, 40), fid);
    LMK.put(matWarmDeck,    box(fConn, 0, 0, 19.45, 20, 0.30, 34), fid);

    /* C) ASHTA South Senopati Grand Entrance & Cascading Basalt-Travertine Fountain Plaza (verified step_118_shot_4_ashta_courtyard.png!) */
    const fSouth = frame(-2302, 5114, 0.20);
    LMK.put(matAshtaTrav,   box(fSouth, -10.5, 0, PLINTH_EMBED_Y, 13.5, 19.2, 24.4), fid); /* Left fluted travertine block */
    LMK.put(matAshtaBasalt, box(fSouth, +5.8, 0, 7.6, 21.0, 11.4, 24.6), fid);             /* Right iconic textured basalt monolith! */
    LMK.put(matAshtaGlass,  box(fSouth, +5.8, +1.0, 0.4, 18.4, 7.4, 20.5), fid);           /* Deeply recessed double-height lobby glass */
    for (let u = -16.5; u <= -4.5; u += 1.6) {
      LMK.put(matAshtaBrass, box(fSouth, u, +12.3, 0.4, 0.22, 18.4, 0.42), fid);
    }
    LMK.put(matAshtaTrav,   box(fSouth, 0, 0.6, 18.6, 36.2, 1.25, 25.4), fid);
    LMK.put(matGreenTer,    box(fSouth, 0, 0, 19.85, 29, 0.48, 17), fid);
    /* Tiered Illuminated Stone Courtyard Fountain Plaza */
    LMK.put(matScbdDark,    box(fSouth, 0, 14.8, 0.04, 34, 0.22, 12.0), fid);
    LMK.put(matScbdDark,    box(fSouth, -5.0, 15.2, 0.26, 9.6, 0.42, 6.2), fid);
    LMK.put(matFountainAmb, box(fSouth, -5.0, 15.2, 0.62, 9.2, 0.14, 5.8), fid);
    LMK.put(matAshtaTrav,   box(fSouth, -5.0, 15.2, 0.72, 7.6, 0.36, 4.4), fid);
    LMK.put(matFountainAmb, box(fSouth, -5.0, 15.2, 1.04, 7.2, 0.12, 4.0), fid);
    LMK.put(matAshtaTrav,   box(fSouth, -5.0, 15.2, 1.14, 5.4, 0.32, 2.8), fid);
    LMK.put(matWaterRef,    box(fSouth, -5.0, 15.2, 1.44, 4.8, 0.10, 2.2), fid);
    for (let j = -1.6; j <= 1.61; j += 0.64) {
      LMK.put(matFountainJet, cyl(fSouth.P(-5.0 + j, 15.2)[0], fSouth.P(-5.0 + j, 15.2)[1], 1.50, 2.2 + (1.6 - Math.abs(j)) * 0.55, 0.11, 0.05, 6), fid);
    }
    /* Sleek cantilevered dark-steel louvered entrance canopy + TRUE 3D glowing white "ASHTA" on BOTH basalt wall & canopy! */
    LMK.put(matAshtaBasalt, box(fSouth, +5.8, 14.0, 5.6, 18.4, 0.48, 7.6), fid);
    for (let du = -2.2; du <= 13.8; du += 1.6) LMK.put(matScbdDark, box(fSouth, du, 14.0, 5.8, 0.14, 0.24, 7.2), fid);
    for (const du of [-1.8, 5.8, 13.4]) LMK.put(matAshtaBasalt, box(fSouth, du, 17.0, PLINTH_EMBED_Y, 0.42, 5.8, 0.42), fid);
    putFrame3DText(fSouth, +5.8, 12.38, 15.2, +1, 'ASHTA', 2.45, 0.36, mat3DWhite, fid, { track: 0.26, carrierMat: matScbdDark });
    putFrame3DText(fSouth, +5.8, 17.86, 6.22, +1, 'ASHTA', 1.45, 0.24, mat3DWhite, fid, { track: 0.24 });
    putFrame3DText(fNorth, 41.65, 0, 15.4, +2, 'ASHTA', 2.35, 0.34, mat3DWhite, fid, { track: 0.26, carrierMat: matScbdDark });

    /* Register synthesized ASHTA North & South wings into REC.p + LMSKIP */
    if (REC.p && ctx.LMSKIP) {
      for (const [aid, pts] of [
        ['syn_ashta_north', [[-2314, 4972], [-2248, 4972], [-2248, 5012], [-2314, 5012]]],
        ['syn_ashta_conn',  [[-2306, 5010], [-2278, 5010], [-2278, 5054], [-2306, 5054]]],
        ['syn_ashta_south', [[-2322, 5098], [-2282, 5098], [-2282, 5130], [-2322, 5130]]],
      ]) {
        ctx.LMSKIP.add(aid);
        const flat = []; for (const [px, pz] of pts) flat.push(Math.round(px * 2), Math.round(pz * 2));
        REC.p.push({ id: aid, h: 24, mh: 0, lm: true, r: [flat] });
      }
    }
    void cx; void cz;
  });

  /* BLACK OWL SCBD & INDONESIA EXIMBANK ANNEX (w1560949446 — FIXED: recessed glazing, ZERO roof overhangs, 3D Gold "BLACK OWL"!) */
  addDet('w1560949446', ({ fid, cx, cz, ring }) => {
    const H = 18.0;
    recessedShell(ring, PLINTH_EMBED_Y, 5.4, matScbdDark, matCafeGlass, fid, {
      recess: 0.65, baseH: 0.9, topBand: 0.9, spandrels: false, finSpacing: 5.0, finMat: matAshtaBrass, finThick: 0.26,
    });
    recessedShell(ring, 5.4, H - 1.2, matScbdWhite, matAshtaGlass, fid, {
      recess: 0.65, baseH: 1.4, topBand: 1.8, floorH: 4.4, spandrelH: 1.15, finSpacing: 4.8, finMat: matScbdDark, finThick: 0.34,
    });
    LMK.put(matScbdWhite,   hollowParapet(ring, H - 1.4, H + 1.2, 0.0, 1.3), fid);
    LMK.put(matScbdSilver,  ext([insetRing(ring, 1.2)], H - 1.0, H + 0.15), fid);
    putSafeRoofPack(ring, H + 0.15, fid, { margin: 2.0, maxW: 20, maxD: 14, screenH: 1.45, screenMat: matScbdWhite });
    LMK.put(matScbdRimWarm, hollowRimMiter(ring, H + 1.05, H + 1.32, 0.04, 0.35), fid);
    putRing3DText(ring, cx, cz, 1, 0, 5.65, 'BLACK OWL', 1.35, 0.24, mat3DGold, fid, { carrierMat: matScbdDark });
  });

  /* =========================================================================
     2) SUDIRMAN FRONTAGE & WEST SCBD:
        PLAZA ASIA (true hip-strut pyramid), MENARA SUDIRMAN, SUDIRMAN MANSION,
        SUMMITMAS I, GRANDLUCKY LOT 12 (REBUILT 1:1!), & FAIRGROUNDS LOT 14 (REBUILT 1:1!)
     ========================================================================= */
  addDet('w119744573', ({ fid, cx, cz, ring }) => {
    /* PLAZA ASIA (100 m): champagne granite shaft + exact 4-corner strutBetween pyramidal glass-steel crown! */
    const rf = rectFrameOf(ring);
    const H = 84.0;
    recessedShell(ring, PLINTH_EMBED_Y, 14.0, matScbdCream, matIdxGlass, fid, {
      recess: 0.65, baseH: 1.8, topBand: 1.8, floorH: 4.8, finSpacing: 5.8, finMat: matScbdCream,
    });
    LMK.put(matIdxGlass, ext([scaleR(ring, 0.93)], 14.0, H), fid);
    addVerticalFins(rf, rf.L * 0.90, rf.W * 0.90, 14.0, H, 6, 6, matScbdCream, fid, 0.95, 0.95);
    for (let y = 20.0; y <= H - 4.0; y += 7.4) LMK.put(matScbdCream, ext([scaleR(ring, 0.945)], y, y + 1.05), fid);
    LMK.put(matScbdCream, hollowRim(ring, H - 1.0, H + 2.4, 0.96, 0.88), fid);
    /* Architectural stepped pyramidal glass & exact point-to-point hip steel rafters (replaces ConeGeometry + manual rotateZ!) */
    const pW = rf.L * 0.88, pD = rf.W * 0.88, pyrH = 16.5;
    const nSteps = 7;
    for (let s = 0; s < nSteps; s++) {
      const t0 = s / nSteps, t1 = (s + 1) / nSteps;
      const sc = 1.0 - t0 * 0.88;
      const y0 = H + 2.0 + t0 * pyrH, y1 = H + 2.0 + t1 * pyrH;
      LMK.put(matIceGlass, box(rf, 0, 0, y0, pW * sc, y1 - y0, pD * sc), fid);
      LMK.put(w1Champ,     box(rf, 0, 0, y0, pW * sc + 0.45, 0.36, pD * sc + 0.45), fid);
    }
    const apex = rf.P3(0, 0, H + 2.0 + pyrH + 0.6);
    for (const [su, sv] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) {
      const basePt = rf.P3(su * pW, sv * pD, H + 2.0);
      LMK.put(w1Champ, strutBetween(basePt, apex, 0.65, 0.65), fid);
    }
    LMK.put(matScbdRimWarm, hollowRim(ring, H + 2.2, H + 2.65, 0.965, 0.93), fid);
    LMK.put(spireM, cyl(cx, cz, H + 18.6, 9.5, 0.22, 0.05, 8), fid);
  });

  addDet('w122160070', ({ fid, ring }) => {
    recessedShell(ring, PLINTH_EMBED_Y, 13.5, matScbdCream, matIdxGlass, fid, {
      recess: 0.58, baseH: 2.0, topBand: 1.8, floorH: 4.6,
    });
    LMK.put(matScbdCream, hollowParapet(ring, 12.8, 14.4, 0.0, 1.2), fid);
    LMK.put(matRoofMech,  ext([insetRing(ring, 1.1)], 12.6, 13.4), fid);
  });

  addDet('w122160064', ({ fid, cx, cz, ring }) => {
    /* MENARA SUDIRMAN (83.2 m): classical colonnaded cylindrical drum + clerestory drum + ribbed verdigris dome! */
    const rf = rectFrameOf(ring);
    const R = Math.min(rf.L, rf.W) * 0.48;
    recessedShell(ring, PLINTH_EMBED_Y, 14.0, matScbdCream, matBronzeGlass, fid, {
      recess: 0.60, baseH: 2.0, topBand: 1.8, floorH: 4.8,
    });
    LMK.put(matBronzeGlass, cyl(cx, cz, 14.0, 56.0, R * 0.92, R * 0.92, 24), fid);
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      LMK.put(matScbdCream, cyl(cx + Math.cos(a) * R * 0.96, cz + Math.sin(a) * R * 0.96, 14.0, 56.5, 0.58, 0.54, 6), fid);
    }
    for (let y = 20.0; y <= 66.0; y += 6.5) LMK.put(matScbdCream, cyl(cx, cz, y, 0.95, R * 0.98, R * 0.98, 24), fid);
    /* Stepped classical entablature + recessed clerestory drum + multi-ribbed dome + lantern */
    LMK.put(matScbdCream,  cyl(cx, cz, 70.0, 1.8, R * 1.04, R * 0.98, 24), fid);
    LMK.put(matBronzeGlass, cyl(cx, cz, 71.8, 3.2, R * 0.88, R * 0.88, 24), fid);
    LMK.put(matScbdCream,  cyl(cx, cz, 74.6, 1.4, R * 0.96, R * 0.92, 24), fid);
    const domeR = R * 0.84;
    LMK.put(matCopperDome, new THREE.SphereGeometry(domeR, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.50).scale(1, 0.76, 1).translate(cx, 75.8, cz), fid);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI;
      const gR = new THREE.TorusGeometry(domeR + 0.14, 0.14, 6, 18, Math.PI).rotateY(a).scale(1, 0.76, 1).translate(cx, 75.8, cz);
      LMK.put(matScbdCream, gR.toNonIndexed(), fid);
    }
    LMK.put(matScbdCream, cyl(cx, cz, 75.8 + domeR * 0.72, 2.2, 1.8, 1.6, 12), fid);
    LMK.put(spireM,       cyl(cx, cz, 78.0 + domeR * 0.72, 6.5, 0.18, 0.05, 8), fid);
  });

  addDet('w122160054', ({ fid, cx, cz, ring }) => {
    /* SUDIRMAN MANSION (122.5 m): warm champagne limestone & pewter glass luxury tower */
    const rf = rectFrameOf(ring), H = 122.5;
    LMK.put(matScbdCream,   ext([scaleR(ring, 0.98)], -0.15, 16.0), fid);
    LMK.put(matPewterGlass, ext([scaleR(ring, 0.91)], 16.0, H - 5.0), fid);
    for (let y = 22.0; y <= H - 8.0; y += 6.2) LMK.put(matScbdCream, ext([scaleR(ring, 0.935)], y, y + 0.95), fid);
    addVerticalFins(rf, rf.L * 0.90, rf.W * 0.90, 16.0, H - 4.0, 5, 5, matScbdCream, fid, 1.0, 0.95);
    addCleanCrown(ring, cx, cz, H - 5.0, matScbdCream, matScbdRimWarm, fid, { crownH: 5.5, oSc: 0.94, iSc: 0.85 });
  });

  addDet('w227442903', ({ fid, cx, cz, ring }) => {
    /* SUMMITMAS I (79.1 m): crisp Japanese Nikken Sekkei white precast horizontal bands */
    const H = 79.1;
    LMK.put(matScbdWhite, ext([scaleR(ring, 0.98)], -0.15, 10.0), fid);
    LMK.put(matIceGlass,  ext([scaleR(ring, 0.94)], 10.0, H - 4.0), fid);
    for (let y = 12.5; y <= H - 4.0; y += 3.85) LMK.put(matScbdWhite, ext([scaleR(ring, 0.965)], y, y + 1.45), fid);
    addCleanCrown(ring, cx, cz, H - 4.0, matScbdWhite, matScbdRimCool, fid, { crownH: 4.2, oSc: 0.965, iSc: 0.88 });
  });

  addDet('w656621437', ({ fid, cx, cz, ring }) => {
    /* GEDUNG DR. KRT RADJIMAN WEDYODININGRAT (80 m): granite & sapphire glass Sudirman office */
    const H = 80.0;
    LMK.put(matScbdCream, ext([scaleR(ring, 0.98)], -0.15, 12.0), fid);
    LMK.put(matTreasGlass, ext([scaleR(ring, 0.93)], 12.0, H - 4.0), fid);
    for (let y = 16.0; y <= H - 6.0; y += 4.6) LMK.put(matScbdCream, ext([scaleR(ring, 0.948)], y, y + 0.85), fid);
    addCleanCrown(ring, cx, cz, H - 4.0, matScbdCream, matScbdRimCool, fid, { crownH: 4.5, oSc: 0.95, iSc: 0.86 });
  });

  addDet('w122159954', ({ fid, cx, cz, ring }) => {
    /* GRANDLUCKY SUPERSTORE SCBD LOT 12 (REBUILT 1:1 TO REAL EXTERIOR PHOTO step_106_shot_6_bing_grandlucky.png!):
       - ZERO overhanging roof beams on the 20-vertex concave polygon (fillRatio = 0.52 -> strictly safeRoofBox!)
       - Authentic WARM CREAM STUCCO walls (#EFECE2) with deeply recessed >= 0.68 m retail glazing & pilasters!
       - Signature DEEP ROYAL-BLUE fascia band (#003B8E) + crisp stepped white cornice moulding + closed hollow parapet!
       - Dark charcoal cantilevered entrance canopy with recessed ceiling downlights & grounded columns facing parking plaza!
       - TRUE 3D sculpted yellow-red baseball-cap emblem + 3D gold "GrandLucky" + 3D red "SUPERSTORE" lettering! */
    const H = 10.6;
    /* 1) Grounded andesite base plinth + warm cream stucco body with strictly recessed glazing (>= 0.68 m!) */
    LMK.put(matAndesite, ext([ring], PLINTH_EMBED_Y, 0.65), fid);
    recessedShell(ring, 0.65, 7.45, matGlCream, matAshtaGlass, fid, {
      recess: 0.68, baseH: 0.55, topBand: 1.55, spandrels: false, finSpacing: 6.0, finMat: matGlCream, finThick: 0.62, finProj: 0.95,
    });
    /* 2) Iconic Deep Royal-Blue upper fascia band + stepped cream cornice moulding + watertight hollow parapet */
    LMK.put(matGlRoyalBlue, ext([outsetRing(ring, 0.16)], 7.35, 9.75), fid);
    LMK.put(matGlCream,     ext([outsetRing(ring, 0.34)], 9.75, 10.18), fid);
    LMK.put(matGlCream,     hollowParapet(ring, 9.95, H + 0.45, 0.12, 1.35), fid);
    LMK.put(matRoofMech,    ext([insetRing(ring, 1.25)], 9.65, 10.12), fid);
    /* 3) Strictly contained rooftop mechanical HVAC yard & skylight monitor (ZERO floating overhangs!) */
    putSafeRoofPack(ring, 10.12, fid, {
      margin: 2.2, maxW: 24.0, maxD: 14.0, screenH: 1.45, screenMat: matGlCream, skylight: true,
    });

    /* 4) Find the verified SW parking-plaza entrance edge (clear of roads by +5.2 m!), SE boulevard edge, & NE Bundaran edge! */
    let bestPark = null, bestParkScore = -1e9;
    let bestBlvd = null, bestBlvdScore = -1e9;
    let bestNorth = null, bestNorthScore = -1e9;
    for (const e of edges(ring, 14.0)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
      const ef = createEdgeFrame(mx, mz, e.t[0], e.t[1], nx, nz, 0, e.l);
      const sPark  = (-nx * 0.82 - nz * 0.57) * Math.min(e.l, 30);
      const sBlvd  = ( nx * 0.80 + nz * 0.60) * Math.min(e.l, 70);
      const sNorth = (-nx * 0.55 - nz * 0.84) * Math.min(e.l, 70);
      if (sPark > bestParkScore && !hitsScbdRoad(mx + nx * 4.5, mz + nz * 4.5, 1.0)) { bestParkScore = sPark; bestPark = ef; }
      if (sBlvd > bestBlvdScore)   { bestBlvdScore = sBlvd;   bestBlvd = ef; }
      if (sNorth > bestNorthScore) { bestNorthScore = sNorth; bestNorth = ef; }
    }
    if (bestPark) {
      /* Wide dark-charcoal cantilevered entrance canopy strictly inside the SW parking forecourt (+5.2 m clear of asphalt!) */
      const cW = Math.min(18.0, bestPark.edgeLen * 0.86);
      const cD = 4.6;
      LMK.put(matGlCharcoal, bestPark.toWorldGeo(new THREE.BoxGeometry(cW, 0.68, cD), 0, 5.20, cD * 0.5 + 0.12), fid);
      LMK.put(matScbdSilver, bestPark.toWorldGeo(new THREE.BoxGeometry(cW + 0.3, 0.14, cD + 0.25), 0, 5.58, cD * 0.5 + 0.12), fid);
      for (const du of [-cW * 0.30, 0, +cW * 0.30]) {
        LMK.put(matWarmBulb, bestPark.toWorldGeo(new THREE.BoxGeometry(cW * 0.22, 0.08, 0.34), du, 4.84, cD * 0.52), fid);
      }
      for (const su of [-cW * 0.42, 0, +cW * 0.42]) {
        const [px, pz] = bestPark.P(su, cD - 0.50);
        LMK.put(matGlCharcoal, cyl(px, pz, PLINTH_EMBED_Y, 5.15, 0.24, 0.22, 8), fid);
      }
      LMK.put(matGlCharcoal, bestPark.toWorldGeo(new THREE.BoxGeometry(cW * 0.72, 4.4, 0.52), 0, 2.2, 0.14), fid);
      LMK.put(matCafeGlass,  bestPark.toWorldGeo(new THREE.BoxGeometry(cW * 0.62, 3.8, 0.30), 0, 2.0, 0.26), fid);
      const efP = createEdgeFrame(bestPark.ox + bestPark.nx * 0.18, bestPark.oz + bestPark.nz * 0.18, bestPark.tx, bestPark.tz, bestPark.nx, bestPark.nz, 0, bestPark.edgeLen);
      putGrandLucky3DSign(efP, 0, 7.65, 0.92, fid);
    }
    /* Flush TRUE 3D sculpted yellow-red cap + "GrandLucky SUPERSTORE" on SE boulevard & NE Bundaran royal-blue fascias (zero road overhang!) */
    if (bestBlvd) {
      const efB = createEdgeFrame(bestBlvd.ox + bestBlvd.nx * 0.18, bestBlvd.oz + bestBlvd.nz * 0.18, bestBlvd.tx, bestBlvd.tz, bestBlvd.nx, bestBlvd.nz, 0, bestBlvd.edgeLen);
      putGrandLucky3DSign(efB, 0, 7.65, 1.06, fid);
    }
    if (bestNorth && bestNorth !== bestPark) {
      const efN = createEdgeFrame(bestNorth.ox + bestNorth.nx * 0.18, bestNorth.oz + bestNorth.nz * 0.18, bestNorth.tx, bestNorth.tz, bestNorth.nx, bestNorth.nz, 0, bestNorth.edgeLen);
      putGrandLucky3DSign(efN, 0, 7.65, 1.02, fid);
    }
    /* Freestanding roadside GrandLucky monument sign at parking plaza entrance forecourt (clear of asphalt!) */
    const lawnX = -2424.0, lawnZ = 4848.0;
    if (!hitsScbdRoad(lawnX, lawnZ, 1.4)) {
      const efLawn = createEdgeFrame(lawnX, lawnZ, 0.89, 0.45, -0.45, 0.89, 0, 10.0);
      LMK.put(matAndesite,    efLawn.toWorldGeo(new THREE.BoxGeometry(9.2, 0.95, 1.15), 0, 0.38, 0), fid);
      LMK.put(matGlRoyalBlue, efLawn.toWorldGeo(new THREE.BoxGeometry(8.6, 2.05, 0.55), 0, 1.85, 0), fid);
      putGrandLucky3DSign(createEdgeFrame(lawnX - 0.28 * 0.45, lawnZ + 0.28 * 0.89, 0.89, 0.45, -0.45, 0.89, 0, 8.4), 0, 1.12, 0.58, fid);
    }
  });

  addDet('w123422055', ({ fid, cx, cz, ring }) => {
    /* SCBD FAIRGROUNDS LOT 14 (REBUILT 1:1 TO REAL EXTERIOR PHOTO step_126_shot_2_fairgrounds_lot14.png!):
       - COMPLETELY REMOVES the inaccurate Javanese terracotta Joglo roof (polyLimasan/hipOBB)!
       - Authentic 2-story modern industrial-tropical open-air dining complex:
         * Exposed dark-charcoal steel structural H-frame + concrete base plinth
         * Deeply recessed >= 0.85 m warm cafe glazing behind cantilevered warm teak 2F balcony decks
         * Flat industrial corrugated dark-steel roof + strictly interior clerestory skylight monitor (safeRoofBox!) */
    const H = 9.2;
    LMK.put(matAndesite,  ext([ring], PLINTH_EMBED_Y, 0.55), fid);
    recessedShell(ring, 0.55, 4.6, matScbdDark, matCafeGlass, fid, {
      recess: 0.85, baseH: 0.35, topBand: 0.45, spandrels: false, finSpacing: 6.2, finMat: matScbdDark, finThick: 0.34, finProj: 0.95,
    });
    /* Cantilevered 2nd-floor warm timber open-air dining terrace deck + slim steel balcony railing */
    LMK.put(matWarmDeck,  ext([outsetRing(ring, 0.55)], 4.45, 4.88), fid);
    LMK.put(matScbdDark,  hollowRimMiter(ring, 4.88, 5.95, 0.52, 0.16), fid);
    LMK.put(matWarmBulb,  hollowRimMiter(ring, 4.32, 4.46, 0.45, 0.22), fid);
    /* Upper 2F industrial dining pavilion + cantilevered flat dark-steel roof & strictly safe interior clerestory! */
    const r2F = insetRing(ring, 0.65);
    recessedShell(r2F, 4.88, H - 0.5, matScbdDark, matCafeGlass, fid, {
      recess: 0.72, baseH: 0.35, topBand: 0.55, spandrels: false, finSpacing: 6.2, finMat: matScbdDark, finThick: 0.32,
    });
    LMK.put(matScbdDark,  ext([outsetRing(ring, 0.75)], H - 0.55, H + 0.18), fid);
    LMK.put(matScbdDark,  hollowParapet(ring, H + 0.15, H + 0.85, 0.50, 1.15), fid);
    LMK.put(matRoofMech,  ext([insetRing(ring, 0.95)], H - 0.20, H + 0.22), fid);
    putSafeRoofPack(ring, H + 0.22, fid, {
      margin: 2.2, maxW: 28.0, maxD: 18.0, screenH: 1.75, screenMat: matScbdDark, skylight: true,
    });
    LMK.put(matWarmBulb,  hollowRimMiter(ring, H - 0.68, H - 0.52, 0.65, 0.24), fid);
    putRing3DText(outsetRing(ring, 0.75), cx, cz, 0, 1, H - 0.55, 'FAIRGROUNDS', 1.15, 0.22, mat3DWhite, fid, { track: 0.16 });
  });

  /* =========================================================================
     3) HABITAT PARK, SCBD PARK (LOT 6-8), BENGKEL SPACE & 18 PARC PLACE SCBD
     ========================================================================= */
  addDet('w1244186471', ({ fid, ring }) => {
    /* HABITAT PARK SCBD (Lot 6 North):
       - Upgraded SW conservatory from raw SphereGeometry to multi-tiered ribbed glass & timber conservatory!
       - Upgraded north timber-steel entrance portal with TRUE 3D white "HABITAT PARK" channel lettering! */
    const rf = rectFrameOf(ring);
    LMK.put(matWarmDeck,  ext([ring], 0.02, 0.34), fid);
    LMK.put(matCafeGlass, ext([insetRing(ring, 0.70)], 0.34, 4.6), fid);
    LMK.put(matWarmDeck,  ext([outsetRing(ring, 0.35)], 4.55, 4.95), fid);
    LMK.put(matScbdDark,  hollowParapet(ring, 4.90, 5.55, 0.0, 0.75), fid);
    LMK.put(matRoofMech,  ext([insetRing(ring, 0.70)], 4.90, 5.28), fid);
    putSafeRoofPack(ring, 5.28, fid, { margin: 1.5, maxW: rf.L * 0.48, maxD: rf.W * 0.42, screenH: 0.65, skylight: true });
    LMK.put(matWarmBulb,  hollowRimMiter(ring, 4.42, 4.54, 0.15, 0.28), fid);

    /* Center-North 7-Bay Ribbed Translucent White Tensile Wave Canopy (-1959, 4690) */
    const fTens = frame(-1959.0, 4690.0, 0.0);
    const tL = 44.0, tW = 16.0, nBays = 7, bayL = tL / nBays;
    LMK.put(stoneLM,      box(fTens, 0, 0, 0.04, tL + 3.0, 0.24, tW + 3.0), fid);
    LMK.put(matWarmDeck,  box(fTens, 0, 0, 0.24, tL + 0.8, 0.14, tW + 0.8), fid);
    LMK.put(matCafeGlass, box(fTens, 0, 0, 0.38, tL - 4.0, 3.85, tW - 3.6), fid);
    for (let k = 0; k < nBays; k++) {
      const u = -tL * 0.5 + (k + 0.5) * bayL;
      const [bx, bz] = fTens.P(u, 0);
      const gWave = new THREE.CylinderGeometry(tW * 0.52, tW * 0.52, bayL * 0.95, 14, 1, false, 0, Math.PI)
        .rotateZ(Math.PI * 0.5).scale(1, 0.38 + (k % 2) * 0.06, 1).translate(bx, 4.25, bz);
      LMK.put(matTensileWht, gWave.toNonIndexed(), fid);
      const gRib = new THREE.TorusGeometry(tW * 0.53, 0.15, 6, 18, Math.PI)
        .rotateY(Math.PI * 0.5).scale(1, 0.40, 1).translate(bx, 4.23, bz);
      LMK.put(matScbdWhite, gRib.toNonIndexed(), fid);
    }
    for (const sd of [-1, 1]) LMK.put(matWarmBulb, box(fTens, 0, sd * (tW * 0.46), 3.92, tL - 1.0, 0.18, 0.26), fid);

    /* East Courtyard Cafe Pavilion (-1906, 4693) */
    const fEast = frame(-1906.0, 4693.0, 0.0);
    LMK.put(matWarmDeck,  box(fEast, 0, 0, 0.04, 15.6, 0.30, 17.6), fid);
    LMK.put(matCafeGlass, box(fEast, 0, 0, 0.34, 12.8, 3.85, 14.4), fid);
    LMK.put(matScbdDark,  box(fEast, 0, 0, 4.20, 15.8, 0.55, 17.8), fid);
    LMK.put(matWarmBulb,  box(fEast, 0, 0, 4.10, 13.6, 0.14, 15.2), fid);

    /* SW Botanical Conservatory Pavilion (-1994, 4722 — architectural ribbed multi-tier pavilion, replaces SphereGeometry!) */
    const swX = -1994.0, swZ = 4722.0;
    LMK.put(matWarmDeck,  cyl(swX, swZ, 0.06, 0.26, 8.6, 8.6, 16), fid);
    LMK.put(matCafeGlass, cyl(swX, swZ, 0.32, 3.15, 6.8, 6.8, 16), fid);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const pBot = new THREE.Vector3(swX + Math.cos(a) * 7.2, 0.30, swZ + Math.sin(a) * 7.2);
      const pEav = new THREE.Vector3(swX + Math.cos(a) * 7.8, 3.55, swZ + Math.sin(a) * 7.8);
      const pTop = new THREE.Vector3(swX + Math.cos(a) * 2.4, 5.45, swZ + Math.sin(a) * 2.4);
      LMK.put(matScbdDark,  strutBetween(pBot, pEav, 0.18, 0.18), fid);
      LMK.put(matScbdWhite, strutBetween(pEav, pTop, 0.16, 0.20), fid);
    }
    LMK.put(matTensileWht, cyl(swX, swZ, 3.45, 1.85, 7.7, 2.5, 16), fid);
    LMK.put(matCyanGlass,  cyl(swX, swZ, 5.25, 0.72, 2.5, 2.2, 12), fid);
    LMK.put(matScbdWhite,  cyl(swX, swZ, 5.95, 0.24, 2.7, 1.8, 12), fid);

    /* SE Curved Timber-and-Membrane Pavilion (-1938, 4724) */
    const fSePav = frame(-1938.0, 4724.0, -0.26);
    LMK.put(matWarmDeck,  box(fSePav, 0, 0, 0.06, 20.5, 0.26, 12.2), fid);
    LMK.put(matCafeGlass, box(fSePav, 0, 0, 0.32, 16.0, 3.2, 8.4), fid);
    const gSeWave = new THREE.CylinderGeometry(6.4, 6.4, 21.0, 16, 1, false, 0, Math.PI)
      .rotateZ(Math.PI * 0.5).rotateY(fSePav.ry).scale(1, 0.44, 1).translate(-1938.0, 3.45, 4724.0);
    LMK.put(matTensileWht, gSeWave.toNonIndexed(), fid);
    LMK.put(matWarmBulb,  box(fSePav, 0, 0, 3.30, 17.5, 0.14, 9.2), fid);

    /* Naturalistic Botanical Koi Pond (-1968, 4722) + Curved Park Pathways */
    LMK.put(matGreenTer, box(frame(-1961.0, 4711.0, 0.0), 0, 0, 0.02, 130.0, 0.08, 66.0), fid);
    LMK.put(stoneLM,     cyl(-1968.0, 4722.0, 0.08, 0.14, 9.4, 9.4, 20), fid);
    LMK.put(matWaterRef, cyl(-1968.0, 4722.0, 0.14, 0.12, 7.6, 7.6, 20), fid);
    LMK.put(matWarmDeck, box(frame(-1968.0, 4722.0, 0.22), 0, 0, 0.28, 17.0, 0.14, 2.2), fid);
    LMK.put(stoneLM, box(frame(-1960.0, 4706.5, 0.0), 0, 0, 0.08, 102.0, 0.10, 3.6), fid);
    LMK.put(stoneLM, box(frame(-1988.0, 4703.0, 0.0), 0, 0, 0.08, 4.2, 0.10, 44.0), fid);
    LMK.put(stoneLM, box(frame(-1932.0, 4706.0, 0.0), 0, 0, 0.08, 3.6, 0.10, 40.0), fid);

    /* Recessed Habitat Park Timber-Steel Entrance Portal + TRUE 3D "HABITAT PARK" lettering */
    const fGateH = frame(-1960.0, 4679.2, 0.0);
    LMK.put(matScbdDark, box(fGateH, -5.8, 0, PLINTH_EMBED_Y, 0.48, 4.55, 0.65), fid);
    LMK.put(matScbdDark, box(fGateH, +5.8, 0, PLINTH_EMBED_Y, 0.48, 4.55, 0.65), fid);
    LMK.put(matWarmDeck, box(fGateH, 0, 0, 4.2, 13.0, 0.55, 1.25), fid);
    LMK.put(matWarmBulb, box(fGateH, 0, 0, 4.08, 11.2, 0.10, 0.24), fid);
    putFrame3DText(fGateH, 0, -0.66, 4.78, -1, 'HABITAT PARK', 0.92, 0.20, mat3DWhite, fid, { track: 0.14 });
    putFrame3DText(fGateH, 0, +0.66, 4.78, +1, 'HABITAT PARK', 0.92, 0.20, mat3DWhite, fid, { track: 0.14 });
  });

  /* SCBD PARK LARGE MODERN LIFESTYLE PAVILIONS (mitered inset/outset + safeRoofBox — ZERO overhangs!) */
  for (const [id, H] of [['w228375703', 9.2], ['w228375704', 10.2], ['w1047093428', 8.2]]) {
    addDet(id, ({ fid, ring }) => {
      LMK.put(matWarmDeck,  ext([outsetRing(ring, 0.55)], 0.02, 0.36), fid);
      recessedShell(ring, 0.36, H - 0.8, matScbdDark, matCafeGlass, fid, {
        recess: 0.72, baseH: 0.35, topBand: 0.45, floorH: 4.5, spandrelH: 0.62, finSpacing: 4.8, finMat: matScbdDark, finThick: 0.32,
      });
      LMK.put(matWarmDeck,  ext([outsetRing(ring, 0.50)], H - 0.95, H - 0.35), fid);
      LMK.put(matScbdDark,  hollowParapet(ring, H - 0.4, H + 0.95, 0.25, 1.15), fid);
      LMK.put(matRoofMech,  ext([insetRing(ring, 1.05)], H - 0.35, H + 0.22), fid);
      LMK.put(matSoftEave,  hollowRimMiter(ring, H - 1.02, H - 0.90, 0.44, 0.22), fid);
      putSafeRoofPack(ring, H + 0.22, fid, { margin: 1.8, maxW: 16.0, maxD: 10.0, screenH: 0.85, skylight: true });
    });
  }

  /* SCBD PARK 10 BOUTIQUE F&B PAVILIONS (mitered insets + safeRoofBox!) */
  for (const id of [
    'w498977778', 'w498977779', 'w498977780', 'w528667328', 'w528667329',
    'w528667395', 'w528667396', 'w557560303', 'w557560305', 'w557560306',
  ]) {
    addDet(id, ({ fid, ring }) => {
      const H = (id === 'w528667395') ? 4.4 : (id === 'w498977779' || id === 'w557560305') ? 7.2 : 5.8;
      const isWarmRoof = (id === 'w498977778' || id === 'w528667328' || id === 'w557560305');
      LMK.put(matWarmDeck,  ext([outsetRing(ring, 0.48)], 0.02, 0.32), fid);
      recessedShell(ring, 0.32, H - 0.65, matScbdDark, matCafeGlass, fid, {
        recess: 0.56, baseH: 0.25, topBand: 0.35, spandrels: false, finSpacing: 4.2, finMat: matScbdDark, finThick: 0.26,
      });
      LMK.put(matWarmDeck,  ext([outsetRing(ring, 0.44)], H - 0.72, H - 0.25), fid);
      LMK.put(matScbdDark,  hollowParapet(ring, H - 0.30, H + 0.55, 0.30, 0.82), fid);
      LMK.put(isWarmRoof ? matAshtaTrav : matRoofMech, ext([insetRing(ring, 0.65)], H - 0.28, H + 0.16), fid);
      putSafeRoofPack(ring, H + 0.16, fid, { margin: 1.4, maxW: 9.0, maxD: 6.0, screenH: 0.48, skylight: true });
      LMK.put(matSoftEave,  hollowRimMiter(ring, H - 0.76, H - 0.66, 0.38, 0.20), fid);
    });
  }

  /* BENGKEL SPACE SCBD LOT 8 (w228375706) & STALK JAKARTA / MR. PARK (w528667325) */
  addDet('w228375706', ({ fid, cx, cz, ring }) => {
    /* Industrial barrel-vaulted hangar with recessed lower arcade, circular oculus rose gable detail & TRUE 3D "BENGKEL SPACE"! */
    const rf = rectFrameOf(ring);
    const H = 9.4;
    const vaultR = rf.W * 0.505;
    const vaultScaleY = Math.min(0.16, 4.2 / Math.max(10, vaultR));
    const vaultPeak = vaultR * vaultScaleY;
    LMK.put(matWarmDeck, ext([outsetRing(ring, 0.65)], 0.02, 0.34), fid);
    recessedShell(ring, PLINTH_EMBED_Y, H, matScbdDark, matCafeGlass, fid, {
      recess: 0.62, baseH: 0.85, topBand: 3.6, spandrels: false, finSpacing: 5.5, finMat: matScbdDark, finThick: 0.42, finProj: 0.72,
    });
    LMK.put(matBengkelOrg, ext([outsetRing(ring, 0.25)], H - 1.0, H + 0.25), fid);
    /* Corrugated slate-blue barrel vault + 10 structural steel portal arch ribs + circular oculus gable rings */
    const gVault = new THREE.CylinderGeometry(vaultR, vaultR, rf.L + 1.2, 24, 1, false, 0, Math.PI)
      .rotateZ(Math.PI * 0.5).rotateY(rf.ry).scale(1, vaultScaleY, 1).translate(cx, H - 0.05, cz);
    LMK.put(matBengkelBlu, gVault.toNonIndexed(), fid);
    for (let u = -rf.L * 0.45; u <= rf.L * 0.45; u += rf.L * 0.10) {
      const [rx, rz] = rf.P(u, 0);
      const gRib = new THREE.TorusGeometry(vaultR + 0.25, 0.26, 6, 20, Math.PI)
        .rotateY(rf.ry + Math.PI * 0.5).scale(1, vaultScaleY, 1).translate(rx, H - 0.02, rz);
      LMK.put(matScbdSilver, gRib.toNonIndexed(), fid);
    }
    /* Circular oculus rose window accents at both industrial gable ends (verified step_118_shot_2_bengkel.png!) */
    for (const sd of [-1, 1]) {
      const [gx, gz] = rf.P(sd * (rf.L * 0.502), 0);
      LMK.put(matScbdSilver, new THREE.TorusGeometry(1.75, 0.18, 8, 18).rotateY(rf.ry + Math.PI * 0.5).translate(gx, H + vaultPeak * 0.46, gz), fid);
      LMK.put(matWarmBulb,   new THREE.CylinderGeometry(1.55, 1.55, 0.22, 16).rotateZ(Math.PI * 0.5).rotateY(rf.ry).translate(gx, H + vaultPeak * 0.46, gz), fid);
    }
    for (const sd of [-1, 1]) {
      LMK.put(matCyanGlass, box(rf, 0, sd * rf.W * 0.22, H + vaultPeak * 0.82, rf.L * 0.82, 0.36, 2.4), fid);
    }
    LMK.put(matScbdDark,  box(rf, 0, 0, H + vaultPeak - 0.15, rf.L * 0.80, 1.45, 7.6), fid);
    LMK.put(matCyanGlass, box(rf, 0, 0, H + vaultPeak + 1.25, rf.L * 0.78, 0.45, 6.6), fid);
    LMK.put(matWarmBulb,  box(rf, 0, 0, H + vaultPeak + 0.55, rf.L * 0.78, 0.24, 7.85), fid);
    /* TRUE 3D extruded white "BENGKEL SPACE" channel lettering on East & South facades */
    for (const [dx, dz] of [[1, 0], [0, 1]]) {
      putRing3DText(ring, cx, cz, dx, dz, 6.35, 'BENGKEL SPACE', 1.65, 0.28, mat3DWhite, fid, { carrierMat: matScbdDark });
    }
  });

  addDet('w528667325', ({ fid, ring }) => {
    const H = 8.4;
    recessedShell(ring, PLINTH_EMBED_Y, H, matScbdDark, matCafeGlass, fid, {
      recess: 0.58, baseH: 0.7, topBand: 1.6, spandrels: false, finSpacing: 4.8, finMat: matScbdDark,
    });
    LMK.put(matWarmDeck, ext([outsetRing(ring, 0.48)], H - 0.8, H + 0.35), fid);
    LMK.put(matWarmBulb, hollowRimMiter(ring, H - 0.85, H - 0.65, 0.42, 0.22), fid);
  });

  /* 18 PARC PLACE SCBD (Towers A-E + Beer Hall + Hyundai Motorstudio + Motoplex SCBD!) */
  for (const id of ['w528667345', 'w528667344', 'w528667343', 'w528667342', 'w528667341']) {
    addDet(id, ({ fid, ring }) => {
      const rf = rectFrameOf(ring), H = 42.0;
      recessedShell(ring, PLINTH_EMBED_Y, 8.0, matScbdDark, matCafeGlass, fid, { recess: 0.55, baseH: 0.8, topBand: 1.0, spandrels: false });
      LMK.put(matPewterGlass, ext([scaleR(ring, 0.93)], 8.0, H - 4.0), fid);
      for (let y = 12.0; y <= H - 6.0; y += 4.2) LMK.put(matScbdCream, ext([scaleR(ring, 0.95)], y, y + 0.58), fid);
      addVerticalFins(rf, rf.L * 0.92, rf.W * 0.92, 8.0, H - 3.0, 5, 4, matScbdDark, fid, 0.36, 0.55);
      LMK.put(matScbdDark, hollowRim(ring, H - 4.2, H + 0.8, 0.95, 0.86), fid);
      LMK.put(matGreenTer, ext([scaleR(ring, 0.86)], H - 3.6, H - 2.9), fid);
      LMK.put(matWarmBulb, hollowRim(ring, H + 0.6, H + 0.9, 0.955, 0.93), fid);
    });
  }
  addDet('w528667349', ({ fid, ring }) => {
    recessedShell(ring, PLINTH_EMBED_Y, 9.2, matScbdDark, matCafeGlass, fid, {
      recess: 0.58, baseH: 0.8, topBand: 1.6, spandrels: false, finSpacing: 4.6, finMat: matScbdDark,
    });
    LMK.put(matWarmDeck, ext([outsetRing(ring, 0.42)], 8.6, 9.6), fid);
  });
  addDet('w528667350', ({ fid, cx, cz, ring }) => {
    recessedShell(ring, PLINTH_EMBED_Y, 11.0, matScbdSilver, matIceGlass, fid, {
      recess: 0.62, baseH: 0.6, topBand: 2.0, spandrels: false, finSpacing: 5.0, finMat: matScbdSilver,
    });
    LMK.put(matScbdWhite, hollowParapet(ring, 9.2, 11.4, 0.0, 1.0), fid);
    LMK.put(matRoofMech,  ext([insetRing(ring, 0.95)], 9.2, 10.2), fid);
    mountLogoFlushOnRing(ctx, outsetRing(ring, 0.08), cx, cz, 1, 0, 10.2, 13.5, 3.0, cutHyundai, {
      off: 0.20, label: 'Hyundai SCBD Cutout',
    });
  });
  addDet('w528667326', ({ fid, cx, cz, ring }) => {
    /* MOTOPLEX SCBD (verified photo #2 in step_118_shot_2_bengkel.png: sharp matte-charcoal angled fascia +
       deeply recessed glass showroom + Piaggio/Vespa/Aprilia/Moto Guzzi/SCBD colorful recessed panels!) */
    const H = 10.2;
    recessedShell(ring, PLINTH_EMBED_Y, H - 1.6, matHClubObs, matAshtaGlass, fid, {
      recess: 0.72, baseH: 0.6, topBand: 0.9, spandrels: false, finSpacing: 5.2, finMat: matHClubObs, finThick: 0.36,
    });
    LMK.put(matHClubObs,  ext([outsetRing(ring, 0.65)], H - 1.8, H + 0.55), fid);
    LMK.put(matScbdSilver, hollowParapet(ring, H + 0.25, H + 0.85, 0.45, 0.95), fid);
    LMK.put(matRoofMech,  ext([insetRing(ring, 0.95)], H - 0.2, H + 0.30), fid);
    const mMot = putRing3DText(outsetRing(ring, 0.66), cx, cz, 0, -1, H - 1.35, 'MOTOPLEX', 1.15, 0.22, mat3DWhite, fid, { track: 0.14 });
    if (mMot) {
      /* Colorful recessed Vespa/Piaggio/Aprilia brand cubes along upper charcoal fascia */
      const fBrand = createEdgeFrame(mMot.ef.ox, mMot.ef.oz, mMot.tx, mMot.tz, mMot.nx, mMot.nz, H - 1.4, mMot.ef.edgeLen);
      const mats = [mat3DRoyalBlue, mat3DEmerald, mat3DRed, mat3DGold, mat3DWhite];
      for (let k = 0; k < 5; k++) {
        LMK.put(mats[k], fBrand.toWorldGeo(new THREE.BoxGeometry(1.45, 1.05, 0.24), (k - 2) * 1.9 + 7.2, 0.55, 0.08), fid);
      }
    }
  });

  /* =========================================================================
     4) EAST SCBD:
        CAPITAL RESIDENCE, ELECTRONIC CITY (REBUILT 1:1!), THE H CLUB,
        APARTEMEN KUSUMA CANDRA, ÉLYSÉE SCBD, & MASJID AL-KAUTSAR (REBUILT 1:1!)
     ========================================================================= */
  addDet('w228320888', ({ fid, cx, cz, ring }) => {
    /* THE CAPITAL RESIDENCE PODIUM (FIXED: recessed >= 0.65 m glazing behind monumental granite colonnade!) */
    const rf = rectFrameOf(ring), H = 16.5;
    recessedShell(ring, PLINTH_EMBED_Y, H, matScbdDark, matPewterGlass, fid, {
      recess: 0.68, baseH: 1.2, topBand: 1.6, floorH: 5.0, finSpacing: 6.2, finMat: matScbdSilver, finThick: 1.25, finProj: 1.25,
    });
    LMK.put(matScbdSilver, hollowParapet(ring, H - 0.8, H + 1.2, 0.0, 1.4), fid);
    LMK.put(matRoofMech,   ext([insetRing(ring, 1.3)], H - 0.5, H + 0.15), fid);
    const fChk = frame(cx - 5.5, cz + 2.5, Math.PI * 0.25);
    const tile = 2.7;
    for (let iu = -2; iu <= 2; iu++) {
      for (let iv = -2; iv <= 2; iv++) {
        LMK.put((iu + iv) & 1 ? matScbdDark : matScbdWhite, box(fChk, iu * tile, iv * tile, H + 0.16, tile - 0.05, 0.14, tile - 0.05), fid);
      }
    }
    LMK.put(w1Pool,         box(rf, +12.0, -14.0, H + 0.18, 22.0, 0.22, 10.5), fid);
    LMK.put(matPewterGlass, box(rf, -14.0, -14.0, H + 0.18, 18.0, 8.5, 14.0), fid);
    LMK.put(matScbdSilver,  box(rf, -14.0, -14.0, H + 8.70, 21.5, 0.45, 16.5), fid);
    for (let u = -23.0; u <= -5.0; u += 2.2) LMK.put(matScbdSilver, box(rf, u, -14.0, H + 8.75, 0.24, 0.55, 16.0), fid);
    const fWalk = frame(-1842.0, 4602.0, 0.02);
    LMK.put(matScbdSilver, box(fWalk, 0, 0, 0.0, 3.8, 0.25, 34.0), fid);
    LMK.put(matCyanGlass,  box(fWalk, 0, 0, 4.2, 4.4, 0.28, 34.0), fid);
    for (let dv = -15; dv <= 15; dv += 5.0) LMK.put(matScbdSilver, box(fWalk, 0, dv, 0.25, 0.22, 4.0, 0.22), fid);
    const fRet = frame(-1798.0, 4645.5, 0.02);
    LMK.put(matAndesite,  box(fRet, 0, 0, 0.0, 96.0, 2.8, 7.5), fid);
    LMK.put(matGreenTer,  box(fRet, 0, 0, 2.8, 94.0, 0.45, 6.2), fid);
  });

  const buildCapitalZigguratCrown = (tx, tz, ang, yBase, wBase, fid) => {
    const tf = frame(tx, tz, ang);
    const tiers = [
      [0.0,  5.6, wBase * 0.92, wBase * 0.80],
      [5.6,  5.2, wBase * 0.72, wBase * 0.60],
      [10.8, 4.4, wBase * 0.52, wBase * 0.40],
    ];
    for (const [dy, th, ow, iw] of tiers) {
      LMK.put(matBronzeGlass, box(tf, 0, 0, yBase + dy, ow - 0.6, th - 0.4, ow - 0.6), fid);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        LMK.put(matCapWarmWash, box(tf, sx * (ow * 0.46), sz * (ow * 0.46), yBase + dy, ow * 0.14, th, ow * 0.14), fid);
      }
      LMK.put(matCapWarmWash, box(tf, 0, 0, yBase + dy + th - 0.85, ow + 0.55, 0.95, ow + 0.55), fid);
      LMK.put(matRoofMech,    box(tf, 0, 0, yBase + dy + th - 0.45, iw, 0.45, iw), fid);
    }
    LMK.put(matCapWarmWash, box(tf, 0, 0, yBase + 15.2, wBase * 0.30, 1.8, wBase * 0.30), fid);
  };

  addDet('w1244589755', ({ fid, ring }) => {
    const rf = rectFrameOf(ring), H = 144.0;
    LMK.put(matBronzeGlass, ext([scaleR(ring, 0.94)], 15.5, H), fid);
    for (let y = 20.0; y <= H - 3.0; y += 5.4) LMK.put(matScbdWhite, ext([scaleR(ring, 0.958)], y, y + 0.62), fid);
    addVerticalFins(rf, rf.L * 0.94, rf.W * 0.94, 15.5, H, 10, 6, matScbdWhite, fid, 0.72, 0.88);
    LMK.put(matScbdWhite, hollowRim(ring, H - 1.0, H + 2.2, 0.97, 0.88), fid);
    for (const sd of [-1, 1]) {
      const [px, pz] = rf.P(sd * (rf.L * 0.25), 0);
      buildCapitalZigguratCrown(px, pz, rf.a, H + 1.8, Math.min(rf.W * 0.96, 25.0), fid);
    }
  });

  for (const [id, H] of [['w1244589756', 132.0], ['w189016559', 98.0]]) {
    addDet(id, ({ fid, cx, cz, ring }) => {
      const rf = rectFrameOf(ring);
      LMK.put(matScbdSilver,  ext([scaleR(ring, 0.98)], -0.15, 14.0), fid);
      LMK.put(matBronzeGlass, ext([scaleR(ring, 0.93)], 14.0, H), fid);
      for (let y = 18.0; y <= H - 3.0; y += 5.4) LMK.put(matScbdWhite, ext([scaleR(ring, 0.952)], y, y + 0.62), fid);
      addVerticalFins(rf, rf.L * 0.92, rf.W * 0.92, 14.0, H, 6, 6, matScbdWhite, fid, 0.72, 0.88);
      LMK.put(matScbdWhite, hollowRim(ring, H - 1.0, H + 2.0, 0.96, 0.86), fid);
      buildCapitalZigguratCrown(cx, cz, rf.a, H + 1.6, Math.min(rf.L, rf.W) * 0.94, fid);
    });
  }

  addDet('w121870254', ({ fid, cx, cz, ring }) => {
    /* ELECTRONIC CITY SCBD LOT 22 (REBUILT 1:1 TO VERIFIED NIGHT PHOTO step_106_shot_1_ec.png!):
       - Deep royal-blue metal-panel upper facade (#0D3880) wrapping the L-shaped perimeter!
       - Properly recessed >= 0.70 m dark ground storefront + recessed high-level clerestory windows!
       - Flat dark charcoal roof (#1F242D) — REMOVES all 6 fictional white roof ribs!
       - Strictly interior stepped mechanical clerestory via safeRoofBox!
       - Official triple-arc Electronic City logo + TRUE 3D white "electronic city" channel letters! */
    const H = 12.8;
    recessedShell(ring, PLINTH_EMBED_Y, 4.6, matScbdDark, matEcGlass, fid, {
      recess: 0.72, baseH: 0.45, topBand: 0.65, spandrels: false, finSpacing: 6.4, finMat: matScbdDark, finThick: 0.36,
    });
    /* Solid deep royal-blue corrugated/panel upper volume with recessed blue-glass clerestory strip */
    LMK.put(matEcBlue,    ext([ring], 4.5, H), fid);
    LMK.put(matEcGlass,   ext([insetRing(ring, 0.55)], 5.6, 8.2), fid);
    addEdgeFins(ring, 4.5, H, 6.6, matEcBlue, fid, 0.46, 0.62);
    LMK.put(matScbdSilver, hollowParapet(ring, H - 0.15, H + 0.55, 0.15, 0.95), fid);
    /* Authentic flat dark charcoal roof membrane + strictly interior rear mechanical clerestory */
    LMK.put(matRoofMech,  ext([insetRing(ring, 0.90)], H - 0.35, H + 0.12), fid);
    putSafeRoofPack(ring, H + 0.12, fid, {
      margin: 2.2, maxW: 32.0, maxD: 12.0, screenH: 2.1, screenMat: matEcBlue, coreMat: matScbdDark,
    });
    /* Sculptural cantilevered bright-white slotted porte-cochere canopy along West arrival */
    const fCan = frame(-1842.0, 4712.0, Math.PI * 0.5);
    LMK.put(matScbdWhite, box(fCan, 0, 0, 5.2, 18.0, 0.85, 6.2), fid);
    for (let du = -6.0; du <= 6.0; du += 3.0) LMK.put(matScbdDark, box(fCan, du, 0.2, 5.15, 1.6, 0.14, 4.4), fid);
    for (const du of [-7.5, +7.5]) {
      const [px, pz] = fCan.P(du, +2.4);
      LMK.put(matScbdWhite, cyl(px, pz, PLINTH_EMBED_Y, 5.35, 0.24, 0.22, 8), fid);
    }
    /* Automated Parking Entry Gatehouse (grounded to PLINTH_EMBED_Y!) */
    const fGate = frame(-1843.5, 4694.0, 0.02);
    LMK.put(matEcBlue,    box(fGate, -3.2, 0, PLINTH_EMBED_Y, 1.4, 3.95, 3.2), fid);
    LMK.put(matEcBlue,    box(fGate, +3.2, 0, PLINTH_EMBED_Y, 1.4, 3.95, 3.2), fid);
    LMK.put(matScbdWhite, box(fGate, 0, 0, 3.65, 8.8, 0.55, 3.8), fid);
    LMK.put(matScbdDark,  box(fGate, -2.1, 0, 0.2, 1.3, 2.4, 1.6), fid);
    LMK.put(matGateYel,   box(fGate, +0.4, 0, 1.05, 4.2, 0.14, 0.12), fid);
    /* Official triple-arc Electronic City mark + TRUE 3D white "electronic city" on North & West royal-blue walls! */
    mountLogoOnFrame(ctx, frame(-1786.0, 4685.2, 0.02), 0, 0, H - 3.4, 18.0, 8.4, Math.PI, cutElecOfficial, { label: 'Electronic City Official North' });
    putRing3DText(ring, cx, cz, -1, 0, H - 4.2, 'electronic city', 1.75, 0.28, mat3DWhite, fid, { carrierMat: matEcBlue });
    void cx; void cz;
  });

  addDet('w492281468', ({ fid, cx, cz, ring }) => {
    /* THE H CLUB SCBD (HW Group — FIXED concave wing overhang via mitered offR + safeRoofBox + TRUE 3D Gold "H CLUB"!) */
    const H = 12.6;
    recessedShell(ring, PLINTH_EMBED_Y, H, matHClubObs, matCafeGlass, fid, {
      recess: 0.65, baseH: 1.2, topBand: 2.2, spandrels: false, finSpacing: 5.8, finMat: matSoftEave, finThick: 0.24, finProj: 0.72,
    });
    LMK.put(matAshtaBrass, ext([outsetRing(ring, 0.18)], 0.85, 1.40), fid);
    LMK.put(matAshtaBrass, ext([outsetRing(ring, 0.18)], H - 1.2, H - 0.5), fid);
    /* Mitered sculptural white wing eave (replaces centroid-distorted scaleR 1.04!) + safeRoofBox HVAC yard! */
    LMK.put(matHClubWhite, ext([outsetRing(ring, 0.95)], H - 0.35, H + 0.85), fid);
    LMK.put(matHClubWhite, hollowParapet(ring, H + 0.70, H + 1.95, 0.85, 2.4), fid);
    LMK.put(matRoofMech,   ext([insetRing(ring, 1.8)], H + 0.65, H + 1.15), fid);
    putSafeRoofPack(ring, H + 1.15, fid, { margin: 2.4, maxW: 16.0, maxD: 10.0, screenH: 1.35, screenMat: matHClubWhite });
    LMK.put(matScbdRimWarm, hollowRimMiter(ring, H + 1.85, H + 2.15, 0.96, 0.30), fid);
    for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0]]) {
      putRing3DText(outsetRing(ring, 0.18), cx, cz, dx, dz, 7.6, 'H CLUB', 2.2, 0.34, mat3DGold, fid, { track: 0.20, carrierMat: matHClubObs });
      putRing3DText(outsetRing(ring, 0.18), cx, cz, dx, dz, 5.4, 'SCBD', 1.15, 0.24, mat3DWhite, fid, { track: 0.26 });
    }
  });

  /* APARTEMEN KUSUMA CANDRA (3 Modern Mediterranean Terracotta-Roof Towers + Courtyard Lagoon Pool!) */
  for (const [id, H, hasPool] of [['w1244589758', 84.0, true], ['w1244589757', 64.0, false], ['w1244589759', 26.0, false]]) {
    addDet(id, ({ fid, ring }) => {
      const rf = rectFrameOf(ring);
      recessedShell(ring, PLINTH_EMBED_Y, 10.0, matKusumaCream, matBronzeGlass, fid, {
        recess: 0.60, baseH: 1.2, topBand: 1.4, floorH: 4.0, finSpacing: 5.2, finMat: matKusumaCream,
      });
      LMK.put(matBronzeGlass, ext([scaleR(ring, 0.935)], 10.0, H), fid);
      for (let y = 10.2; y <= H - 1.5; y += 3.6) LMK.put(matKusumaCream, ext([scaleR(ring, 0.985)], y, y + 1.15), fid);
      addEdgeFins(scaleR(ring, 0.985), 10.0, H, 5.6, matKusumaCream, fid, 0.85, 0.95);
      LMK.put(matKusumaTile, polyLimasan(outsetRing(ring, 0.45), H - 0.1, Math.min(7.5, Math.min(rf.L, rf.W) * 0.26), 0.55, 5.5, 4), fid);
      if (hasPool) {
        const px = -1702, pz = 4826;
        if (!hitsScbdRoad(px, pz, 2.0)) {
          LMK.put(matKusumaCream, cyl(px, pz, 0.06, 0.22, 12.8, 12.8, 22), fid);
          LMK.put(w1Pool,         cyl(px, pz, 0.20, 0.16, 9.6, 9.6, 22), fid);
        }
      }
    });
  }

  /* ÉLYSÉE SCBD (w498717449 — FIXED recessed glazing + curved limestone & bronze vertical louvers + TRUE 3D gold "ELYSEE"!) */
  addDet('w498717449', ({ fid, cx, cz, ring }) => {
    const H = 22.8;
    recessedShell(ring, PLINTH_EMBED_Y, H - 1.4, matAshtaTrav, matAshtaGlass, fid, {
      recess: 0.64, baseH: 1.4, topBand: 1.2, floorH: 4.4, spandrelH: 0.95,
    });
    for (const e of edges(ring, 4.0)) {
      const nF = Math.max(2, Math.floor(e.l / 3.2));
      for (let k = 0; k <= nF; k++) LMK.put(matAshtaBrass, box(e.fr, (k / nF) * e.l, -0.20, 5.0, 0.24, H - 6.5, 0.62), fid);
    }
    LMK.put(matAshtaTrav,   hollowParapet(ring, H - 1.4, H + 1.2, 0.08, 1.3), fid);
    LMK.put(matWarmDeck,    ext([insetRing(ring, 1.2)], H - 1.0, H - 0.15), fid);
    LMK.put(matScbdRimWarm, hollowRimMiter(ring, H + 1.05, H + 1.38, 0.10, 0.28), fid);
    for (const [dx, dz] of [[-1, 0], [1, 0]]) {
      putRing3DText(outsetRing(ring, 0.10), cx, cz, dx, dz, H - 1.15, 'ELYSEE', 1.65, 0.28, mat3DGold, fid, { track: 0.20 });
    }
  });

  /* MASJID AL-KAUTSAR SCBD (w521807766 — REBUILT 1:1 to verified scbd.com aerial step_62_shot_1.png!:
     Crisp white classical mosque with main ribbed white-silver dome + 4 secondary corner domes + twin slender stepped white minarets!) */
  addDet('w521807766', ({ fid, cx, cz, ring }) => {
    const rf = rectFrameOf(ring), H = 9.5;
    recessedShell(ring, PLINTH_EMBED_Y, H, matScbdWhite, matAshtaGlass, fid, {
      recess: 0.60, baseH: 1.4, topBand: 1.6, spandrels: false, finSpacing: 4.4, finMat: matScbdWhite, finThick: 0.56,
    });
    LMK.put(matScbdWhite, hollowParapet(ring, H - 0.8, H + 1.35, 0.0, 1.2), fid);
    LMK.put(matScbdWhite, ext([insetRing(ring, 1.1)], H - 0.6, H + 0.18), fid);
    /* Central octagonal drum + ribbed white-silver classical dome */
    LMK.put(matScbdWhite,  cyl(cx, cz, H + 0.1, 2.8, 9.2, 8.8, 8), fid);
    LMK.put(matMosqueSlv,  new THREE.SphereGeometry(8.4, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.52).scale(1, 0.86, 1).translate(cx, H + 2.8, cz), fid);
    for (let k = 0; k < 8; k++) {
      const gR = new THREE.TorusGeometry(8.52, 0.14, 6, 16, Math.PI).rotateY((k / 8) * Math.PI).scale(1, 0.86, 1).translate(cx, H + 2.8, cz);
      LMK.put(matScbdWhite, gR.toNonIndexed(), fid);
    }
    LMK.put(matAshtaBrass, cyl(cx, cz, H + 10.0, 3.6, 0.20, 0.04, 8), fid);
    /* 4 Secondary Corner Domes matching scbd.com photo */
    for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const [dx, dz] = rf.P(su * rf.hL * 0.58, sv * rf.hW * 0.58);
      LMK.put(matScbdWhite, cyl(dx, dz, H + 0.1, 1.3, 3.2, 3.0, 8), fid);
      LMK.put(matMosqueSlv, new THREE.SphereGeometry(2.9, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.52).scale(1, 0.86, 1).translate(dx, H + 1.35, dz), fid);
      LMK.put(matAshtaBrass, cyl(dx, dz, H + 3.85, 1.4, 0.10, 0.03, 6), fid);
    }
    /* Twin Slender Stepped White Classical Minarets with balconies (verified step_62_shot_1.png!) */
    for (const [su, sv] of [[0.78, -0.78], [-0.78, -0.78]]) {
      const [mx, mz] = rf.P(su * rf.hL, sv * rf.hW);
      LMK.put(matScbdWhite,  cyl(mx, mz, PLINTH_EMBED_Y, 24.5, 1.45, 1.05, 8), fid);
      LMK.put(matScbdWhite,  cyl(mx, mz, 16.0, 0.85, 1.95, 1.85, 8), fid);
      LMK.put(matScbdWhite,  cyl(mx, mz, 22.0, 0.85, 1.75, 1.65, 8), fid);
      LMK.put(matMosqueSlv,  new THREE.SphereGeometry(1.18, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(1, 1.25, 1).translate(mx, 24.3, mz), fid);
      LMK.put(matAshtaBrass, cyl(mx, mz, 25.7, 2.4, 0.10, 0.03, 6), fid);
    }
  });

  /* =========================================================================
     5) WAVE P3: CURATED SURROUNDING SCBD BUILDINGS (eliminates jarring generic filler blocks!)
     ========================================================================= */
  /* Lot 12 West Service & Retail Annex (w493605762 — directly beside GrandLucky Superstore!) */
  addDet('w493605762', ({ fid, ring }) => {
    const H = 8.2;
    LMK.put(matAndesite, ext([ring], PLINTH_EMBED_Y, 0.55), fid);
    recessedShell(ring, 0.55, H - 0.8, matGlCream, matAshtaGlass, fid, {
      recess: 0.60, baseH: 0.45, topBand: 1.2, floorH: 3.8, finSpacing: 5.5, finMat: matGlCharcoal, finThick: 0.34,
    });
    LMK.put(matGlCharcoal, hollowParapet(ring, H - 0.9, H + 0.55, 0.10, 1.10), fid);
    LMK.put(matRoofMech,   ext([insetRing(ring, 1.0)], H - 0.5, H + 0.10), fid);
    putSafeRoofPack(ring, H + 0.10, fid, { margin: 1.8, maxW: 14.0, maxD: 8.0, screenH: 1.1 });
  });

  /* Lot 12 NW Structured Parking Garage (w122159948) */
  addDet('w122159948', ({ fid, ring }) => {
    const H = 10.5;
    LMK.put(matAndesite, ext([ring], PLINTH_EMBED_Y, 1.0), fid);
    recessedShell(ring, 1.0, H - 0.6, matScbdSilver, matScbdDark, fid, {
      recess: 0.65, baseH: 0.6, topBand: 0.9, floorH: 3.1, spandrelH: 1.15, finSpacing: 4.5, finMat: matScbdSilver, finThick: 0.36,
    });
    LMK.put(matScbdSilver, hollowParapet(ring, H - 0.6, H + 0.75, 0.0, 1.1), fid);
    LMK.put(matRoofMech,   ext([insetRing(ring, 1.0)], H - 0.4, H + 0.12), fid);
    putSafeRoofPack(ring, H + 0.12, fid, { margin: 1.8, maxW: 12.0, maxD: 8.0, screenH: 1.2 });
  });

  /* East SCBD Corporate Tower (w520234585, 56 m) & Senopati-SCBD Boutique Office (w881012940, 32 m) */
  for (const [id, H, isDark] of [['w520234585', 56.0, false], ['w881012940', 32.0, true]]) {
    addDet(id, ({ fid, cx, cz, ring }) => {
      recessedShell(ring, PLINTH_EMBED_Y, 8.5, isDark ? matAshtaTrav : matScbdSilver, isDark ? matBronzeGlass : matIceGlass, fid, {
        recess: 0.60, baseH: 1.2, topBand: 1.2, floorH: 4.2, finSpacing: 4.8,
      });
      LMK.put(isDark ? matBronzeGlass : matTreasGlass, ext([insetRing(ring, 0.72)], 8.5, H - 3.6), fid);
      for (let y = 12.2; y <= H - 4.0; y += 3.9) {
        LMK.put(isDark ? matAshtaTrav : matScbdSilver, ext([ring], y, y + 0.65), fid);
      }
      addEdgeFins(ring, 8.5, H - 3.0, 4.6, isDark ? matAshtaTrav : matScbdSilver, fid, 0.34, 0.62);
      addCleanCrown(ring, cx, cz, H - 3.6, isDark ? matAshtaTrav : matScbdSilver, isDark ? matScbdRimWarm : matScbdRimCool, fid, { crownH: 4.0, oSc: 0.98, iSc: 0.88 });
    });
  }

  /* Surrounding Commercial Pavilions & MK House SCBD */
  for (const [id, H, wallMat] of [
    ['w157344788', 13.5, matAshtaTrav],
    ['w656621439', 12.0, matAshtaTrav],
    ['w656621438', 9.5,  matScbdSilver],
    ['w528667369', 10.5, matAshtaBasalt],
  ]) {
    addDet(id, ({ fid, ring }) => {
      recessedShell(ring, PLINTH_EMBED_Y, H - 0.8, wallMat, matAshtaGlass, fid, {
        recess: 0.62, baseH: 0.9, topBand: 1.1, floorH: 4.2, finSpacing: 4.8, finMat: wallMat,
      });
      LMK.put(wallMat,     hollowParapet(ring, H - 0.9, H + 0.75, 0.08, 1.05), fid);
      LMK.put(matRoofMech, ext([insetRing(ring, 1.0)], H - 0.45, H + 0.12), fid);
      putSafeRoofPack(ring, H + 0.12, fid, { margin: 1.8, maxW: 12.0, maxD: 8.0, screenH: 1.1 });
    });
  }

  /* Masjid Nurul Islam (w521807781) & Masjid An-Nur (w1244589745) */
  for (const [id, H, hasMinaret] of [['w521807781', 8.5, true], ['w1244589745', 7.8, false]]) {
    addDet(id, ({ fid, cx, cz, ring }) => {
      const rf = rectFrameOf(ring);
      recessedShell(ring, PLINTH_EMBED_Y, H, matScbdWhite, matAshtaGlass, fid, {
        recess: 0.55, baseH: 1.1, topBand: 1.3, spandrels: false, finSpacing: 4.2, finMat: matScbdWhite,
      });
      LMK.put(matScbdWhite, hollowParapet(ring, H - 0.6, H + 0.95, 0.0, 1.0), fid);
      LMK.put(matScbdWhite, ext([insetRing(ring, 0.9)], H - 0.4, H + 0.15), fid);
      const rD = Math.min(5.6, Math.min(rf.L, rf.W) * 0.24);
      LMK.put(matScbdWhite, cyl(cx, cz, H + 0.12, 1.6, rD * 1.08, rD * 1.02, 8), fid);
      LMK.put(matMosqueGrn, new THREE.SphereGeometry(rD, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52).scale(1, 0.85, 1).translate(cx, H + 1.65, cz), fid);
      LMK.put(matAshtaBrass, cyl(cx, cz, H + 1.65 + rD * 0.84, 2.2, 0.12, 0.03, 6), fid);
      if (hasMinaret) {
        const [mx, mz] = rf.P(rf.hL * 0.72, -rf.hW * 0.72);
        LMK.put(matScbdWhite, cyl(mx, mz, PLINTH_EMBED_Y, 17.5, 1.05, 0.78, 8), fid);
        LMK.put(matMosqueGrn, new THREE.SphereGeometry(0.92, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(1, 1.2, 1).translate(mx, 17.3, mz), fid);
      }
    });
  }

  /* Halte TransJakarta Senayan Bank Jakarta (w1214084116) */
  addDet('w1214084116', ({ fid, ring }) => {
    LMK.put(matAndesite,  ext([ring], PLINTH_EMBED_Y, 0.85), fid);
    recessedShell(ring, 0.85, 5.4, matScbdSilver, matCyanGlass, fid, {
      recess: 0.55, baseH: 0.4, topBand: 0.65, spandrels: false, finSpacing: 4.5, finMat: matScbdSilver,
    });
    LMK.put(matScbdWhite, ext([outsetRing(ring, 0.65)], 5.35, 6.05), fid);
    LMK.put(matGlRoyalBlue, hollowRimMiter(ring, 5.45, 5.95, 0.68, 0.22), fid);
  });

  /* =========================================================================
     6) BUNDARAN SCBD LANDSCAPED FOUNTAIN MONUMENT, SCBD PARK LEAF CANOPIES &
        LANDMARK STAR MONUMENT, SHUTTLE SHELTERS & EV CHARGING HUBS
     ========================================================================= */
  {
    const fidEnv = addFeat('m', { id: 'scbd_district_realm', n: 'Bundaran SCBD, Kanopi Daun SCBD Park & Fasilitas EV Hub', t: 'streetscape', h: 16 }, [-2334.6, 4753.9], 18);

    /* 6A) BUNDARAN SCBD CIRCULAR LANDSCAPED FOUNTAIN & CIVIC MONUMENT (REBUILT — ZERO floating neon toruses!) */
    {
      const rx = -2334.6, rz = 4753.9;
      /* Alternating Red-and-White curved outer kanstin curb segments around roundabout island */
      const nK = 36;
      for (let k = 0; k < nK; k++) {
        const a = (k / nK) * Math.PI * 2;
        const fK = frame(rx + Math.cos(a) * 10.6, rz + Math.sin(a) * 10.6, a + Math.PI * 0.5);
        LMK.put(k % 2 === 0 ? matKerbRed : matScbdWhite, box(fK, 0, 0, PLINTH_EMBED_Y, 1.82, 0.56, 0.46), fidEnv);
      }
      /* Stepped andesite coping terrace + manicured tropical lawn ring + concentric granite reflecting pool */
      LMK.put(matAndesite,  cyl(rx, rz, PLINTH_EMBED_Y, 0.58, 10.4, 10.1, 32), fidEnv);
      LMK.put(matGreenTer,  cyl(rx, rz, 0.42, 0.24, 9.6, 9.2, 32), fidEnv);
      LMK.put(matAshtaTrav, cyl(rx, rz, 0.56, 0.42, 6.9, 6.7, 28), fidEnv);
      LMK.put(matWaterRef,  cyl(rx, rz, 0.74, 0.22, 6.3, 6.3, 28), fidEnv);
      /* Radial fountain water-jet plumes + submerged warm architectural uplights */
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        const jx = rx + Math.cos(a) * 4.5, jz = rz + Math.sin(a) * 4.5;
        LMK.put(matFountainJet, cyl(jx, jz, 0.92, 2.35 + (k % 2) * 0.65, 0.14, 0.05, 6), fidEnv);
        LMK.put(matFountainAmb, cyl(jx, jz, 0.92, 0.16, 0.26, 0.26, 8), fidEnv);
      }
      /* Low architectural dark-granite octagonal SCBD civic pedestal + official SCBD emblem + 3D "SCBD" (ZERO tall neon stick!) */
      LMK.put(matAshtaBasalt, cyl(rx, rz, 0.72, 2.45, 2.65, 2.35, 8), fidEnv);
      LMK.put(matScbdSilver,  cyl(rx, rz, 3.16, 0.28, 2.52, 2.38, 8), fidEnv);
      LMK.put(matFountainJet, cyl(rx, rz, 3.44, 2.65, 0.22, 0.06, 8), fidEnv);
      const fRnd = frame(rx, rz, 0.4);
      mountLogoOnFrame(ctx, fRnd, 0, +2.54, 1.95, 1.85, 1.85, 0, cutScbdBadge, { label: 'SCBD Roundabout Emblem N' });
      mountLogoOnFrame(ctx, fRnd, 0, -2.54, 1.95, 1.85, 1.85, Math.PI, cutScbdBadge, { label: 'SCBD Roundabout Emblem S' });
      putFrame3DText(fRnd, +2.48, 0, 1.65, +2, 'SCBD', 0.85, 0.18, mat3DWhite, fidEnv, { track: 0.16 });
      putFrame3DText(fRnd, -2.48, 0, 1.65, -2, 'SCBD', 0.85, 0.18, mat3DWhite, fidEnv, { track: 0.16 });
      /* 6 Wind-physical Royal Palms routed to Stage-1 EXTRA_TREES + dense layered roundabout shrub ring */
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + 0.25;
        pushWindTree(rx + Math.cos(a) * 8.0, rz + Math.sin(a) * 8.0, 3, 0.88, 0.45);
      }
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        window.__EXTRA_SHRUBS.push([rx + Math.cos(a) * 8.4, 0.64, rz + Math.sin(a) * 8.4, a, 1.30, 0.76, 1.30, 0.20, 0.56, 0.24]);
      }
    }

    /* 6B) SCBD SHUTTLE BUS SHELTERS & EV CHARGING HUBS */
    const busStops = [
      [-1980, 4755, 0.0],  // SCBD Park central shuttle stop
      [-2040, 4748, 1.57], // Equity Tower / SCBD Northway stop
      [-2358, 4796, 0.45], // GrandLucky / Langham stop
    ];
    for (const [bx, bz, bang] of busStops) {
      if (hitsScbdRoad(bx, bz, 0.8)) continue;
      const fB = frame(bx, bz, bang);
      LMK.put(matAndesite,   box(fB, 0, 0, 0.02, 9.2, 0.22, 3.0), fidEnv);
      LMK.put(matAshtaGlass, box(fB, 0, -1.1, 0.24, 8.4, 2.7, 0.14), fidEnv);
      LMK.put(matScbdDark,   box(fB, 0, 0, 2.95, 9.6, 0.28, 3.4), fidEnv);
      LMK.put(matWarmBulb,   box(fB, 0, 0, 2.82, 8.0, 0.12, 0.65), fidEnv);
      for (const du of [-4.0, 0, 4.0]) LMK.put(matScbdDark, box(fB, du, -1.1, 0.24, 0.22, 2.75, 0.22), fidEnv);
      putBench(fB, 0, -0.45, 0.24, 5.2, 1);
    }

    const evHubs = [
      [-2438, 4818, 0.25], // GrandLucky EV Hub
      [-2142, 4760, 1.57], // Equity Tower SPKLU Dayagreen
      [-2286, 4712, 0.30], // The Energy Charge+
      [-1850, 4768, 1.57], // Electronic City Starvo
      [-2042, 4888, 1.57], // PCP / SCBD Park EV Hub
    ];
    for (const [ex, ez, eang] of evHubs) {
      if (hitsScbdRoad(ex, ez, 1.0)) continue;
      const fEv = frame(ex, ez, eang);
      LMK.put(matAndesite, box(fEv, 0, 0, 0.02, 11.5, 0.18, 5.2), fidEnv);
      LMK.put(matScbdDark, box(fEv, 0, 0, 3.25, 11.8, 0.32, 5.4), fidEnv);
      LMK.put(matEvGreen,  box(fEv, 0, 2.68, 3.26, 11.6, 0.24, 0.14), fidEnv);
      LMK.put(matEvGreen,  box(fEv, 0, -2.68, 3.26, 11.6, 0.24, 0.14), fidEnv);
      for (const du of [-4.5, 0, 4.5]) {
        LMK.put(matScbdDark,  box(fEv, du, -2.1, 0.20, 0.26, 3.05, 0.26), fidEnv);
        LMK.put(matScbdWhite, box(fEv, du, -1.6, 0.20, 0.65, 1.65, 0.42), fidEnv);
        LMK.put(matEvGreen,   box(fEv, du, -1.36, 1.35, 0.48, 0.28, 0.08), fidEnv);
        LMK.put(matScbdDark,  box(fEv, du, +0.9, 0.20, 1.75, 0.14, 0.22), fidEnv);
      }
    }

    /* 6C) SCBD PARK CENTRAL PEDESTRIAN BOULEVARD: ICONIC SCULPTURAL LEAF-RIBBED SHADE CANOPIES +
           FREESTANDING 3D EMERALD BATIK STAR & "SCBD PARK" LANDMARK MONUMENT (verified step_118_shot_1_scbd_park.png!) */
    {
      /* Landmark Entrance Monument at North gateway of SCBD Park promenade (-1968.5, 4748.5) */
      const fMon = frame(-1968.5, 4748.5, 0.0);
      LMK.put(matAndesite, box(fMon, 0, 0, PLINTH_EMBED_Y, 11.5, 0.95, 3.4), fidEnv);
      LMK.put(matGreenTer, box(fMon, 0, 0, 0.78, 10.6, 0.34, 2.6), fidEnv);
      /* Decorative green patterned backdrop screen wall on left + glowing white orb lamps */
      LMK.put(matScbdWhite, box(fMon, -3.4, -0.8, 0.92, 4.4, 2.6, 0.36), fidEnv);
      for (let u = -5.2; u <= -1.6; u += 0.9) {
        LMK.put(mat3DEmerald, box(fMon, u, -0.58, 1.2, 0.42, 2.1, 0.14), fidEnv);
      }
      for (const du of [-4.2, -1.8, +4.4]) {
        const [ox, oz] = fMon.P(du, 1.15);
        LMK.put(matWarmBulb, new THREE.SphereGeometry(0.38, 12, 8).translate(ox, 1.32, oz), fidEnv);
      }
      /* Freestanding 3D Sculpted Emerald-Green 8-Point Geometric Batik Star Emblem + 3D "SCBD" / "PARK"! */
      const sStar = new THREE.Shape();
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        const r = (k % 2 === 0) ? 1.48 : 0.88;
        if (k === 0) sStar.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else sStar.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      sStar.closePath();
      const sStarHole = new THREE.Path();
      sStarHole.absarc(0, 0, 0.46, 0, Math.PI * 2, true);
      sStar.holes.push(sStarHole);
      const gStar = new THREE.ExtrudeGeometry(sStar, { depth: 0.36, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 1, curveSegments: 8 });
      const [stX, stZ] = fMon.P(-1.5, 0.10);
      gStar.translate(stX, 2.55, stZ - 0.18);
      LMK.put(mat3DEmerald, gStar.toNonIndexed(), fidEnv);
      putFrame3DText(fMon, +2.4, +0.20, 2.55, +1, 'SCBD', 1.18, 0.28, mat3DEmerald, fidEnv, { track: 0.14 });
      putFrame3DText(fMon, +2.4, +0.20, 1.25, +1, 'PARK', 1.18, 0.28, mat3DEmerald, fidEnv, { track: 0.14 });
      putFrame3DText(fMon, +2.4, -0.20, 2.55, -1, 'SCBD', 1.18, 0.28, mat3DEmerald, fidEnv, { track: 0.14 });
      putFrame3DText(fMon, +2.4, -0.20, 1.25, -1, 'PARK', 1.18, 0.28, mat3DEmerald, fidEnv, { track: 0.14 });

      /* Sculptural Curved Black-Steel Leaf-Ribbed Shade Canopies lining the entire SCBD Park cobblestone promenade! */
      let leafIdx = 0;
      for (let z = 4758; z <= 4894; z += 13.5) {
        const px = -1968.5;
        if (hitsScbdRoad(px, z, 1.2)) continue;
        const fP = frame(px, z, 0);
        LMK.put(stoneLM, box(fP, 0, 0, 0.04, 8.2, 0.12, 13.2), fidEnv);
        const side = (leafIdx % 2 === 0) ? -1 : 1;
        buildScbdLeafCanopy(px + side * 2.4, z, side > 0 ? Math.PI : 0, 1.08 + (leafIdx % 3) * 0.08, fidEnv);
        if (leafIdx % 2 === 0) {
          buildScbdLeafCanopy(px - side * 2.7, z + 5.5, side > 0 ? 0 : Math.PI, 0.92, fidEnv);
          putBench(fP, side * 2.5, 2.8, 0.16, 2.2, -side);
        }
        leafIdx++;
      }
    }
  }
}
