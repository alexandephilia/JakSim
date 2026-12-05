import * as THREE from 'three';
import { mkOfficialLogoMat, mountLogoFlushOnRing, mountLogoOnFrame } from './official-logos.js';

/**
 * SCBD Comprehensive District Architecture & Environmental Realm Module:
 *  1. ASHTA District 8 Shopping Mall Complex (synthesized continuous multi-level terraced
 *     white-travertine & glass lifestyle mall connecting Prosperity, Infinity, Eternity &
 *     Jl. Senopati + central w498714775 Melting Pot Atrium & Level 8 Rooftop Garden!)
 *  2. Sudirman Frontage & West SCBD: Plaza Asia (pyramidal crown), Menara Sudirman (domed drum),
 *     Sudirman Mansion, Summitmas I, Energy North Tower, GrandLucky Superstore & Parking Plaza,
 *     SCBD Fairgrounds / Zora (Indonesian terracotta Joglo pavilions), Black Owl & Indonesia Eximbank.
 *  3. Habitat Park SCBD (botanical conservatory dome, curved organic pavilions, koi pond, boardwalks)
 *     & SCBD Park Lot 6-8 (13 modern black-steel, glass & teak F&B pavilions, central pedestrian
 *     boulevard, string-light pergolas & gateway totems) + Bengkel Space Lot 8 (steel-blue hall)
 *     & 18 Parc Place SCBD (Towers A-E, Beer Hall, Hyundai Showroom, Motoplex).
 *  4. East SCBD: The Capital Residence (3 Prambanan Tri-Angga tiered-crown towers + resort pool),
 *     Electronic City SCBD (white-blue flagship store + ribbed skylight roof), The H Club SCBD
 *     (sweeping sculptural white wing roof + gold LED ribs), Apartemen Kusuma Candra (3 terracotta
 *     Mediterranean towers + lagoon pool), Élysée SCBD (curved boutique dining + rooftop lounge),
 *     & Masjid Al-Kautsar SCBD.
 *  5. SCBD Public Realm & Complimentary Elements: Grand Roundabout Monument (Bundaran SCBD),
 *     intersection zebra crosswalks, SCBD wayfinding totems, EV charging station hubs (Voltron /
 *     Charge+ / SPKLU), SCBD shuttle shelters, Lot 17 & GrandLucky structured parking plazas,
 *     and collision-free boulevard palms & botanical canopy.
 */

export const SCBD_ENV_CURATION = {
  /* District 8 ASHTA Atrium & Black Owl */
  w498714775:  { n: 'ASHTA District 8 (Melting Pot & Level 8 Garden)', h: 28, st: 2, t: 'mall', own: true, note: 'Mal gaya hidup ikonik ASHTA District 8 (ASRI / Forrec): podium terasering travertine putih & kaca lengkung, atrium Melting Pot, balkon Spac8 & Level 8 Rooftop Garden.' },
  w1560949446: { n: 'Black Owl SCBD & Indonesia Eximbank Annex', h: 18, st: 2, t: 'commercial', own: true, note: 'Paviliun dining & lounge kontemporer Black Owl SCBD berfasad putih-obsidian di sisi timur District 8 & utara Indonesia Eximbank.' },

  /* Sudirman Frontage & West SCBD */
  w119744573:  { n: 'Plaza Asia (ex Plaza ABDA)', h: 100, st: 1, t: 'office', own: true, note: 'Menara perkantoran granit sampanye 27 lantai di Jl. Jend. Sudirman Kav. 59 bermahkota atap piramida kaca-baja ikonik.' },
  w122160070:  { n: 'Plaza Asia Office Park', h: 14, st: 1, t: 'office', own: true, note: 'Podium & sayap perkantoran Plaza Asia menghadap koridor Sudirman.' },
  w122160064:  { n: 'Menara Sudirman', h: 83.2, st: 1, t: 'office', own: true, note: 'Menara perkantoran neoklasik silinder berkubah tembaga-kaca di Jl. Jend. Sudirman Kav. 60.' },
  w122160054:  { n: 'Sudirman Mansion', h: 122.5, st: 2, t: 'apartments', own: true, note: 'Menara hunian mewah 36 lantai berfasad batu sampanye & kaca gelap di jantung koridor Sudirman-SCBD.' },
  w227442903:  { n: 'Summitmas I', h: 79.1, st: 1, t: 'office', own: true, note: 'Menara perkantoran modernis karya Nikken Sekkei (1985) berpanel pracetak putih bersih di Jl. Jend. Sudirman Kav. 61-62.' },
  w656621437:  { n: 'Gedung Dr. KRT Radjiman Wedyodiningrat', h: 80, st: 1, t: 'office', own: true, note: 'Menara perkantoran bersudut lengkung granit krem & kaca biru di sisi Sequis Center Sudirman.' },
  w122159954:  { n: 'GrandLucky Superstore SCBD', h: 11, st: 2, t: 'supermarket', own: true, note: 'Supermarket flagship GrandLucky SCBD Lot 12 berfasad putih-hijau zamrud, atap skylight berusuk & pelataran parkir luas.' },
  w123422055:  { n: 'SCBD Fairgrounds / Zora & Korean Cultural Center', h: 14, st: 1, t: 'commercial', own: true, note: 'Kompleks paviliun budaya & kuliner Lot 14 beratap limasan Joglo genteng terakota ikonik di samping Equity Tower.' },

  /* Habitat Park, SCBD Park (Lot 6-8), Bengkel Space & 18 Parc Place */
  w1244186471: { n: 'Habitat Park SCBD (Paviliun Botani & Kori)', h: 8, st: 2, t: 'commercial', own: true, note: 'Taman botani & oasis urban Habitat Park SCBD Lot 6 lengkap rumah kaca lengkung putih, aviary & kafe tropis.' },
  w228375703:  { n: 'SCBD Park Lot 6 West Pavilions', h: 10, st: 2, t: 'commercial', own: true, note: 'Klaster paviliun kuliner modern rangka baja hitam, kaca penuh & kanopi kayu jati di SCBD Park Lot 6.' },
  w228375704:  { n: 'SCBD Park Lot 7 East Courtyard', h: 11, st: 2, t: 'commercial', own: true, note: 'Klaster dining & lifestyle modern berteras kayu dan atap taman di SCBD Park Lot 7.' },
  w1047093428: { n: 'SCBD Park Central Dining Gallery', h: 9.5, st: 2, t: 'commercial', own: true, note: 'Galeri F&B kaca-baja kontemporer di jantung promenade pejalan kaki SCBD Park.' },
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
  w228375706:  { n: 'Bengkel Space SCBD (Lot 8 Event Hall)', h: 12.5, st: 2, t: 'commercial', own: true, note: 'Gedung konser, pameran & gaya hidup Bengkel Space Lot 8 beratap lengkung spandek biru baja ikonik.' },
  w528667325:  { n: 'Stalk Jakarta & Mr. Park SCBD', h: 8.5, st: 2, t: 'commercial', own: true, note: 'Paviliun dining & lounge modern di tepi selatan Bengkel Space Lot 8.' },
  w528667345:  { n: '18 Parc Place SCBD — Tower A', h: 42, st: 2, t: 'office', own: true, note: 'Menara perkantoran butik & rooftop lounge kompleks 18 Parc Place SCBD.' },
  w528667344:  { n: '18 Parc Place SCBD — Tower B', h: 42, st: 2, t: 'office', own: true, note: 'Menara perkantoran butik Tower B 18 Parc Place SCBD.' },
  w528667343:  { n: '18 Parc Place SCBD — Tower C', h: 42, st: 2, t: 'office', own: true, note: 'Menara perkantoran butik Tower C 18 Parc Place SCBD.' },
  w528667342:  { n: '18 Parc Place SCBD — Tower D', h: 42, st: 2, t: 'office', own: true, note: 'Menara perkantoran butik Tower D 18 Parc Place SCBD.' },
  w528667341:  { n: '18 Parc Place SCBD — Tower E', h: 42, st: 2, t: 'office', own: true, note: 'Menara perkantoran butik Tower E 18 Parc Place SCBD.' },
  w528667349:  { n: 'Beer Hall SCBD (18 Parc Place)', h: 9.5, st: 2, t: 'commercial', own: true, note: 'Venue dining & musik industrial-modern di halaman 18 Parc Place SCBD.' },
  w528667350:  { n: 'Hyundai Motorstudio / Showroom SCBD', h: 11, st: 2, t: 'commercial', own: true, note: 'Showroom kaca modern Hyundai di gerbang 18 Parc Place SCBD.' },
  w528667326:  { n: 'Motoplex SCBD', h: 10, st: 2, t: 'commercial', own: true, note: 'Galeri otomotif kontemporer Motoplex di koridor selatan SCBD Park.' },

  /* East SCBD: Capital Residence, Electronic City, H Club, Kusuma Candra, Élysée, Masjid Al-Kautsar */
  w228320888:  { n: 'The Capital Residence Podium & Resort Deck', h: 20, st: 1, t: 'apartments', own: true, note: 'Podium granit mewah & dek kolam renang tropis The Capital Residence SCBD.' },
  w1244589755: { n: 'The Capital Residence (Towers 1 & 2)', h: 161, st: 2, t: 'apartments', own: true, note: 'Menara residensial mewah 38 lantai terinspirasi Tri Angga Candi Prambanan berkaca gelap & mahkota piramida 3 tingkat bercahaya.' },
  w1244589756: { n: 'The Capital Residence (Tower 3)', h: 148, st: 2, t: 'apartments', own: true, note: 'Menara barat The Capital Residence SCBD bermahkota bertingkat tiga khas Prambanan.' },
  w189016559:  { n: 'SCBD Suites (The Capital Complex)', h: 112, st: 2, t: 'apartments', own: true, note: 'Menara apartemen mewah SCBD Suites berfasad granit hangat & kaca biru-gelap di timur Capital Residence.' },
  w121870254:  { n: 'Electronic City SCBD (Flagship Store)', h: 16, st: 2, t: 'retail', own: true, note: 'Gerai flagship Electronic City SCBD Lot 22 berfasad panel putih bersih, pita biru korporat, atrium kaca sudut & atap metal berusuk.' },
  w492281468:  { n: 'The H Club SCBD (HW Group)', h: 14, st: 2, t: 'commercial', own: true, note: 'Megaclub ikonik terbesar di Asia karya HW Group beratap sayap lengkung putih skulptural, dinding obsidian & rusuk LED emas.' },
  w1244589758: { n: 'Apartemen Kusuma Candra — Tower 3', h: 87.5, st: 1, t: 'apartments', own: true, note: 'Menara tertinggi (23 lantai) Apartemen Kusuma Candra bergaya Mediterania modern beratap limasan terakota.' },
  w1244589757: { n: 'Apartemen Kusuma Candra — Tower 2', h: 66.5, st: 1, t: 'apartments', own: true, note: 'Menara tengah (17 lantai) Apartemen Kusuma Candra beratap genteng terakota menghadap kolam laguna.' },
  w1244589759: { n: 'Apartemen Kusuma Candra — Tower 1', h: 28, st: 1, t: 'apartments', own: true, note: 'Menara rendah (6 lantai) Apartemen Kusuma Candra bergaya resor Mediterania dengan kolam renang laguna.' },
  w498717449:  { n: 'Élysée SCBD', h: 24, st: 2, t: 'commercial', own: true, note: 'Pusat gaya hidup & fine dining melengkung Élysée SCBD Lot 21 berfasad batu kapur, kisi perunggu & rooftop lounge.' },
  w521807766:  { n: 'Masjid Al-Kautsar SCBD', h: 12, st: 1, t: 'mosque', own: true, note: 'Masjid utama kawasan SCBD berkubah oktagonal zamrud-putih & menara ramping di samping Gedung Artha Graha.' },
};

export function initScbdDistrictEnv(ctx, H) {
  const { frame, safeInset, hollowParapet, polyLimasan, hipOBB, edges } = ctx.LK;
  const {
    LMK, REC, ROADS, WORLD_ANCHORS, addDet, addFeat, archGlassPBR, archSolidPBR,
    box, cyl, ext, matAndesite, matCyanGlass, matTerra, matWhiteClean,
    patch, rep, spireM, stoneLM, w1Bronze, w1Champ, w1PO, w1Pool, woodLM,
  } = ctx;
  const {
    scaleR, rectFrameOf, hollowRim, addCleanCrown, addVerticalFins, addEdgeFins,
    matScbdSilver, matScbdWhite, matScbdCream, matScbdDark, matRoofMech,
    matTreasGlass, matIceGlass, matPewterGlass, matBronzeGlass, matIdxGlass,
    matSequisGlass, matAlilaGlass, matGreenTer, matScbdRimWarm, matScbdRimCool,
  } = H;

  const TREES = ctx.state && ctx.state.TREEDATA ? ctx.state.TREEDATA : null;
  const pushTree = (x, z, sp) => { if (TREES) TREES.push(Math.round(x * 2), Math.round(z * 2), sp, 0); };
  if (!window.__EXTRA_SHRUBS) window.__EXTRA_SHRUBS = [];
  const waSeats = WORLD_ANCHORS ? WORLD_ANCHORS.seats : null;

  /* ---------- Specialized SCBD District Materials ---------- */
  const matAshtaTrav   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xf0ebe0, roughness: 0.38, metalness: 0.04 }), 'ashTrv', { scale: 0.28, wetK: 0.16, floodK: 0.94 });
  const matAshtaGlass  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x3b687c, roughness: 0.05, metalness: 0.18, ...w1PO }), 'ashGls', { floorH: 4.5, bayW: 2.4, envBoost: 2.15, nightLit: 1.55 });
  const matAshtaBrass  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc9a768, roughness: 0.28, metalness: 0.72 }), 'ashBrs', { scale: 0.34, wetK: 0.14 });
  const matWarmDeck    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8e623d, roughness: 0.62, metalness: 0.04 }), 'scbdDkW', { scale: 0.38, wetK: 0.20 });
  const matEcBlue      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1054a4, roughness: 0.34, metalness: 0.26 }), 'ecBlue', { scale: 0.34, wetK: 0.16 });
  const matBengkelBlu  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3a5c80, roughness: 0.50, metalness: 0.38 }), 'bklBlu', { scale: 0.36, wetK: 0.20 });
  const matBengkelOrg  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd96828, roughness: 0.42, metalness: 0.22 }), 'bklOrg', { scale: 0.36, wetK: 0.16 });
  const matGlGreen     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1b7c42, roughness: 0.42, metalness: 0.14 }), 'glGrn', { scale: 0.36, wetK: 0.16 });
  const matGlYellow    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe6b820, roughness: 0.36, metalness: 0.18 }), 'glYel', { scale: 0.38, wetK: 0.14 });
  const matHClubWhite  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.30, metalness: 0.12 }), 'hcWht', { scale: 0.28, wetK: 0.14, floodK: 0.96 });
  const matHClubObs    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.38, metalness: 0.54 }), 'hcObs', { scale: 0.36, wetK: 0.18 });
  const matKusumaCream = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe6d6bc, roughness: 0.52, metalness: 0.04 }), 'kusCrm', { scale: 0.34, wetK: 0.20 });
  const matKusumaTile  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb65232, roughness: 0.58, metalness: 0.06 }), 'kusTil', { scale: 0.34, wetK: 0.22 });
  const matMosqueGrn   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1d7a5c, roughness: 0.34, metalness: 0.28 }), 'msqGrn', { scale: 0.32, wetK: 0.16 });
  const matCopperDome  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x427870, roughness: 0.36, metalness: 0.52 }), 'copDom', { scale: 0.34, wetK: 0.16 });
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
  const matParkCarA = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdce0e6, roughness: 0.30, metalness: 0.45 }), 'scbdCarA', { scale: 0.40, wetK: 0.14 });
  const matParkCarB = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x222730, roughness: 0.30, metalness: 0.48 }), 'scbdCarB', { scale: 0.40, wetK: 0.14 });
  const matParkCarC = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x7c8692, roughness: 0.32, metalness: 0.42 }), 'scbdCarC', { scale: 0.40, wetK: 0.14 });

  /* ---------- Official Unique Brand Logos (ALL verified in public/logos/) ---------- */
  const dg = 0.28, ng = 1.92;
  const logoAshta       = mkOfficialLogoMat(ctx, 'ashta',             { mode: 'fascia', bg: '#15181e', accent: '#d8b874', wPx: 512, hPx: 148, padX: 0.08, padY: 0.16, dayGlow: dg, nightGain: ng });
  const logoAshtaFull   = mkOfficialLogoMat(ctx, 'ashta-wm',          { mode: 'fascia', bg: '#14171c', accent: '#e0c07c', invertDarkToWhite: true, wPx: 512, hPx: 180, padX: 0.08, padY: 0.12, dayGlow: dg, nightGain: ng });
  const logoBlackOwl    = mkOfficialLogoMat(ctx, 'black-owl',         { mode: 'fascia', bg: '#141418', accent: '#e4b85c', wPx: 512, hPx: 160, padX: 0.06, padY: 0.10, dayGlow: dg, nightGain: ng });
  const logoEximbank    = mkOfficialLogoMat(ctx, 'eximbank',          { mode: 'fascia', bg: '#0c2648', accent: '#f2b830', wPx: 512, hPx: 150, padX: 0.06, padY: 0.12, dayGlow: dg, nightGain: ng });
  const logoPlazaAsia   = mkOfficialLogoMat(ctx, 'plaza-asia',        { mode: 'fascia', bg: '#1a1612', accent: '#e0b660', wPx: 512, hPx: 160, padX: 0.06, padY: 0.10, dayGlow: dg, nightGain: ng });
  const logoMenSudirman = mkOfficialLogoMat(ctx, 'menara-sudirman',   { mode: 'fascia', bg: '#181a20', accent: '#e2c282', wPx: 512, hPx: 150, padX: 0.06, padY: 0.12, dayGlow: dg, nightGain: ng });
  const logoSummitmas   = mkOfficialLogoMat(ctx, 'summitmas',         { mode: 'fascia', bg: '#122030', accent: '#8ac6e8', wPx: 512, hPx: 160, padX: 0.06, padY: 0.10, dayGlow: dg, nightGain: ng });
  const logoGrandLucky  = mkOfficialLogoMat(ctx, 'grandlucky',        { mode: 'fascia', bg: '#104426', accent: '#f6c824', wPx: 512, hPx: 160, padX: 0.06, padY: 0.10, dayGlow: dg, nightGain: ng });
  const logoHabitat     = mkOfficialLogoMat(ctx, 'habitat-park',      { mode: 'fascia', bg: '#173826', accent: '#86dc94', wPx: 512, hPx: 160, padX: 0.08, padY: 0.14, dayGlow: dg, nightGain: ng });
  const logoScbdPark    = mkOfficialLogoMat(ctx, 'scbd-park',         { mode: 'fascia', bg: '#14261c', accent: '#7ed98e', wPx: 512, hPx: 160, padX: 0.06, padY: 0.10, dayGlow: dg, nightGain: ng });
  const logoScbdBadge   = mkOfficialLogoMat(ctx, 'scbd',              { mode: 'fascia', bg: '#141820', accent: '#c92a2a', wPx: 256, hPx: 256, padX: 0.12, padY: 0.12, dayGlow: dg, nightGain: ng });
  const logoBengkel     = mkOfficialLogoMat(ctx, 'bengkel-space',     { mode: 'fascia', bg: '#1a222c', accent: '#f07b32', wPx: 512, hPx: 160, padX: 0.06, padY: 0.10, dayGlow: dg, nightGain: ng });
  const logo18Parc      = mkOfficialLogoMat(ctx, '18-parc-place',     { mode: 'fascia', bg: '#181c24', accent: '#d6b26c', wPx: 512, hPx: 160, padX: 0.06, padY: 0.10, dayGlow: dg, nightGain: ng });
  const logoHyundai     = mkOfficialLogoMat(ctx, 'hyundai',           { mode: 'fascia', bg: '#f4f7fa', accent: '#002c5f', wPx: 512, hPx: 150, padX: 0.08, padY: 0.16, dayGlow: 0.20, nightGain: 1.70 });
  const logoCapitalRes  = mkOfficialLogoMat(ctx, 'capital-residence', { mode: 'fascia', bg: '#161412', accent: '#dfc07a', wPx: 512, hPx: 160, padX: 0.06, padY: 0.10, dayGlow: dg, nightGain: ng });
  const logoElecCity    = mkOfficialLogoMat(ctx, 'electronic-city',   { mode: 'fascia', bg: '#f6f9fd', accent: '#1054a4', wPx: 512, hPx: 168, padX: 0.08, padY: 0.10, dayGlow: 0.24, nightGain: 1.80 });
  const logoHClub       = mkOfficialLogoMat(ctx, 'h-club',            { mode: 'fascia', bg: '#101218', accent: '#f2c660', wPx: 512, hPx: 168, padX: 0.06, padY: 0.10, dayGlow: dg, nightGain: ng });
  const logoElysee      = mkOfficialLogoMat(ctx, 'elysee',            { mode: 'fascia', bg: '#18161a', accent: '#d8b674', wPx: 512, hPx: 170, padX: 0.10, padY: 0.10, dayGlow: dg, nightGain: ng });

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

  /* =========================================================================
     1) ASHTA DISTRICT 8 SHOPPING MALL COMPLEX (w498714775 + Continuous Podium
        Connecting Prosperity, Infinity, Eternity & Jl. Senopati!)
        - Replaces the OSM height anomaly (138 m skinny black tower) with the real
          5-level terraced ASHTA District 8 lifestyle mall & Level 8 Rooftop Park!
        - Extends seamlessly north (Melting Pot Glass Atrium between Prosperity &
          Infinity) & south (Grand Senopati Curved Entrance Plaza facing Jl. Senopati)!
     ========================================================================= */
  addDet('w498714775', ({ fid, cx, cz, ring }) => {
    const rf = rectFrameOf(ring);
    const L = rf.L, W = rf.W;

    /* A) Core ASHTA Central Atrium on w498714775 (4 cascading white-travertine & glass tiers, y=-0.15..25.5 m) */
    LMK.put(matAshtaTrav,  ext([scaleR(ring, 1.02)], -0.15, 6.2), fid);
    LMK.put(matAshtaGlass, ext([scaleR(ring, 1.025)], 1.0, 5.6), fid);
    LMK.put(matAshtaTrav,  ext([scaleR(ring, 1.04)], 5.6, 6.9), fid);
    /* Tier 2 (Mezzanine & Spac8 cascading open-air balconies!) */
    LMK.put(matAshtaGlass, ext([scaleR(ring, 0.96)], 6.8, 12.4), fid);
    LMK.put(matAshtaTrav,  ext([scaleR(ring, 1.00)], 12.1, 13.3), fid);
    LMK.put(matGreenTer,   hollowRim(ring, 12.8, 13.5, 1.01, 0.95), fid);
    /* Tier 3 (Upper Retail & Terraced Dining Balcony) */
    LMK.put(matAshtaGlass, ext([scaleR(ring, 0.90)], 13.2, 18.8), fid);
    LMK.put(matAshtaTrav,  ext([scaleR(ring, 0.94)], 18.5, 19.7), fid);
    LMK.put(matGreenTer,   hollowRim(ring, 19.2, 19.9, 0.95, 0.89), fid);
    /* Tier 4 (Level 8 Rooftop Garden Deck — Urban Oasis with glass skylight, wood lounge deck & pergola!) */
    LMK.put(matAshtaGlass, ext([scaleR(ring, 0.84)], 19.6, 24.4), fid);
    LMK.put(matAshtaTrav,  hollowRim(ring, 24.0, 26.2, 0.88, 0.80), fid);
    LMK.put(matWarmDeck,   ext([scaleR(ring, 0.81)], 24.0, 24.7), fid);
    LMK.put(matGreenTer,   box(rf, -L * 0.22, 0, 24.7, L * 0.34, 0.45, W * 0.62), fid);
    LMK.put(matGreenTer,   box(rf, +L * 0.24, 0, 24.7, L * 0.28, 0.45, W * 0.56), fid);
    /* Melting Pot Central Glass Skylight Dome & Warm-Lit Rooftop Pavilion on Level 8 */
    LMK.put(matAshtaBrass, box(rf, 0, 0, 24.7, 15.5, 0.55, 15.5), fid);
    const gSky = new THREE.SphereGeometry(7.2, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.48)
      .scale(1.15, 0.52, 0.92).rotateY(rf.ry).translate(cx, 25.1, cz);
    LMK.put(matCyanGlass, gSky, fid);
    /* Razor-thin hollow perimeter LED cornice on Level 8 Rooftop (NEVER fills roof interior with blinding white!) */
    LMK.put(matScbdRimWarm, hollowRim(ring, 26.05, 26.28, 0.865, 0.840), fid);
    /* Vertical champagne-brass architectural fins around ASHTA facades */
    addVerticalFins(rf, L * 0.96, W * 0.96, 6.2, 24.8, 7, 7, matAshtaBrass, fid, 0.28, 0.55);

    /* B) ASHTA North Wing & Melting Pot Connector Podium (EXACT collision-free gap aligned to +0.20 rad District 8 grid!
          Clears Prosperity z1=4965 by 8m, Infinity z0=5016.5 by 7.5m, Residence 8 x1=-2318 by 4m!) */
    const fNorth = frame(-2282, 4991, 0.20);
    LMK.put(matAshtaTrav,  box(fNorth, 0, 0, -0.15, 58, 1.6, 34), fid);
    LMK.put(matAshtaGlass, box(fNorth, 0, 0, 1.4, 55, 17.5, 31), fid);
    for (const ySlab of [6.4, 12.6, 18.8]) {
      LMK.put(matAshtaTrav, box(fNorth, 0, 0, ySlab, 59 - (ySlab - 6) * 0.35, 1.15, 35 - (ySlab - 6) * 0.3), fid);
    }
    /* Curved glass rotunda on SCBD Drop-Off Lobby (east side facing Jl. Tulodong Atas, clear of Infinity & Black Owl!) */
    const [rotX, rotZ] = fNorth.P(29.0, 0);
    LMK.put(matAshtaGlass, cyl(rotX, rotZ, 0.0, 18.8, 11.2, 11.2, 22), fid);
    LMK.put(matAshtaTrav,  cyl(rotX, rotZ, 18.6, 1.4, 12.8, 12.8, 22), fid);
    LMK.put(matAshtaBrass, cyl(rotX, rotZ, 6.2, 0.45, 13.0, 13.0, 22), fid);
    LMK.put(matAshtaBrass, cyl(rotX, rotZ, 12.4, 0.45, 12.4, 12.4, 22), fid);
    LMK.put(matScbdRimWarm, new THREE.TorusGeometry(12.7, 0.16, 6, 24).rotateX(Math.PI * 0.5).translate(rotX, 19.95, rotZ), fid);
    /* Lush rooftop garden + glass pergola on ASHTA North Wing */
    LMK.put(matWarmDeck,   box(fNorth, 0, 0, 19.95, 48, 0.35, 26), fid);
    LMK.put(matGreenTer,   box(fNorth, -13, 0, 20.30, 15, 0.45, 19), fid);
    LMK.put(matGreenTer,   box(fNorth, +13, 0, 20.30, 14, 0.45, 18), fid);
    LMK.put(matAshtaGlass, box(fNorth, 0, 0, 20.30, 12, 4.4, 13), fid);
    LMK.put(matAshtaTrav,  box(fNorth, 0, 0, 24.70, 14, 0.55, 15), fid);

    /* Central Glass Arcade Connector linking fNorth (z=5008) smoothly into w498714775 (z=5052) west of Infinity! */
    const fConn = frame(-2292, 5032, 0.20);
    LMK.put(matAshtaGlass, box(fConn, 0, 0, 0.0, 22, 18.4, 38), fid);
    for (const ySlab of [6.4, 12.6, 18.4]) LMK.put(matAshtaTrav, box(fConn, 0, 0, ySlab, 24, 1.05, 40), fid);
    LMK.put(matWarmDeck,   box(fConn, 0, 0, 19.45, 20, 0.30, 34), fid);

    /* C) ASHTA South Senopati Grand Entrance & Cascading Plaza (x=-2320..-2284, z=5100..5128 —
          EXACT +0.20 rad alignment, 3m clear of Office 8 x1=-2323, 3m clear of Eternity x0=-2280, clear of Jl. Senopati!) */
    const fSouth = frame(-2302, 5114, 0.20);
    LMK.put(matAshtaTrav,  box(fSouth, 0, 0, -0.15, 34, 18.4, 24), fid);
    LMK.put(matAshtaGlass, box(fSouth, 0, 2.2, 1.2, 31, 16.0, 21), fid);
    LMK.put(matAshtaTrav,  box(fSouth, 0, 5.4, 12.8, 35, 1.35, 15), fid); /* Iconic cantilevered Senopati drop-off overhang! */
    LMK.put(matAshtaTrav,  box(fSouth, 0, 0.8, 18.2, 36, 1.45, 25), fid);
    LMK.put(matSoftEave,   box(fSouth, 0, 12.2, 12.55, 32, 0.16, 0.24), fid);
    LMK.put(matGreenTer,   box(fSouth, 0, 0, 19.65, 29, 0.45, 17), fid);
    /* Grand Senopati reflection water pool & limestone steps */
    LMK.put(matAndesite,   box(fSouth, 0, 14.2, 0.05, 28, 0.28, 5.2), fid);
    LMK.put(matWaterRef,   box(fSouth, 0, 14.2, 0.24, 22, 0.16, 3.2), fid);

    /* D) Monumental Official ASHTA & ASHTA DISTRICT 8 Signage — 100% centered & ZERO tower clipping! */
    mountLogoOnFrame(ctx, fSouth, 0, 13.5, 15.8, 25, 5.4, 0, logoAshta, { mat: matScbdDark, depth: 0.48, fid, label: 'ASHTA Senopati Main' });
    mountLogoOnFrame(ctx, fNorth, 29.8, 0, 16.0, 22, 5.6, Math.PI * 0.5, logoAshtaFull, { mat: matScbdDark, depth: 0.48, fid, label: 'ASHTA SCBD East' });
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.005), cx, cz, -1, 0, 16.0, 22, 5.4, logoAshtaFull, {
      off: 0.42, backing: { mat: matScbdDark, depth: 0.46, fid }, label: 'ASHTA Atrium West',
    });

    /* Register synthesized ASHTA North & South wings into REC.p + LMSKIP so trees never poke inside! */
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
    /* Rooftop ornamental shrubs & courtyard trees framing ASHTA */
    for (const [tx, tz, sp] of [
      [-2308, 4985, 3], [-2310, 5015, 11], [-2218, 4990, 3], [-2218, 5008, 3],
      [-2305, 5128, 3], [-2262, 5134, 3], [-2242, 5146, 11],
    ]) { if (!hitsScbdRoad(tx, tz, 1.2)) pushTree(tx, tz, sp); }
  });

  /* BLACK OWL SCBD & INDONESIA EXIMBANK ANNEX (w1560949446) */
  addDet('w1560949446', ({ fid, cx, cz, ring }) => {
    const rf = rectFrameOf(ring);
    const H = 18.0;
    /* Contemporary bright white & obsidian pavilion matching Satellite Image 2's bright roof hall */
    LMK.put(matScbdDark,  ext([scaleR(ring, 0.99)], -0.15, 5.2), fid);
    LMK.put(matCafeGlass, ext([scaleR(ring, 0.996)], 1.2, 4.8), fid);
    LMK.put(matScbdWhite, ext([scaleR(ring, 0.98)], 5.2, H - 1.2), fid);
    LMK.put(matScbdDark,  ext([scaleR(ring, 0.985)], 9.0, 13.5), fid);
    LMK.put(matAshtaGlass, ext([scaleR(ring, 0.99)], 9.4, 13.1), fid);
    LMK.put(matScbdWhite, hollowParapet(ring, H - 1.4, H + 1.2, 0.0, 1.3), fid);
    LMK.put(matScbdSilver, ext([safeInset(ring, 1.1)], H - 1.0, H + 0.15), fid);
    /* Ribbed bright roof skylights (visible on Satellite Image 2!) */
    for (let u = -rf.L * 0.36; u <= rf.L * 0.36; u += 8.0) {
      LMK.put(matScbdWhite, box(rf, u, 0, H + 0.15, 2.2, 0.75, rf.W * 0.84), fid);
    }
    LMK.put(matScbdRimWarm, hollowRim(ring, H + 1.0, H + 1.35, 0.99, 0.95), fid);
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.99), cx, cz, 1, 0, 15.2, 22, 5.2, logoBlackOwl, {
      backing: { mat: matScbdDark, depth: 0.42, fid }, label: 'Black Owl SCBD East',
    });
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.99), cx, cz, 0, 1, 15.2, 20, 4.8, logoEximbank, {
      backing: { mat: matScbdDark, depth: 0.42, fid }, label: 'Indonesia Eximbank South',
    });
  });

  /* =========================================================================
     2) SUDIRMAN FRONTAGE & WEST SCBD:
        PLAZA ASIA (100 m pyramid crown), MENARA SUDIRMAN (83.2 m domed drum),
        SUDIRMAN MANSION (122.5 m), SUMMITMAS I (79.1 m), ENERGY NORTH (80 m),
        GRANDLUCKY SUPERSTORE + PARKING PLAZA, & SCBD FAIRGROUNDS / ZORA
     ========================================================================= */
  addDet('w119744573', ({ fid, cx, cz, ring }) => {
    /* PLAZA ASIA (100 m): champagne granite shaft + unmistakable 4-sided glass & steel pyramid crown! */
    const rf = rectFrameOf(ring);
    const H = 84.0;
    LMK.put(matScbdCream, ext([scaleR(ring, 0.99)], -0.15, 14.0), fid);
    LMK.put(matIdxGlass,  ext([scaleR(ring, 0.93)], 14.0, H), fid);
    addVerticalFins(rf, rf.L * 0.90, rf.W * 0.90, 14.0, H, 6, 6, matScbdCream, fid, 0.95, 0.95);
    for (let y = 20.0; y <= H - 4.0; y += 7.4) LMK.put(matScbdCream, ext([scaleR(ring, 0.945)], y, y + 1.05), fid);
    LMK.put(matScbdCream, hollowRim(ring, H - 1.0, H + 2.4, 0.96, 0.88), fid);
    /* Iconic 4-sided pyramidal glass & champagne-rib crown (y=84..101 m, clearly visible on Satellite Image 1!) */
    const rPyr = Math.min(rf.L, rf.W) * 0.60;
    LMK.put(matIceGlass, new THREE.ConeGeometry(rPyr, 16.5, 4).rotateY(Math.PI * 0.25 + rf.ry).translate(cx, H + 10.2, cz), fid);
    for (let k = 0; k < 4; k++) {
      const a = rf.a + Math.PI * 0.25 + k * Math.PI * 0.5;
      const gHip = new THREE.BoxGeometry(0.65, 22.0, 0.65);
      gHip.rotateZ(0.68); gHip.rotateY(-a);
      gHip.translate(cx + Math.cos(a) * rPyr * 0.42, H + 10.0, cz + Math.sin(a) * rPyr * 0.42);
      LMK.put(w1Champ, gHip, fid);
    }
    LMK.put(matScbdRimWarm, hollowRim(ring, H + 2.2, H + 2.65, 0.965, 0.93), fid);
    LMK.put(spireM, cyl(cx, cz, H + 18.2, 9.5, 0.22, 0.05, 8), fid);
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.96), cx, cz, -0.7, -0.7, H + 0.6, 20, 4.6, logoPlazaAsia, {
      backing: { mat: matScbdDark, depth: 0.42, fid }, label: 'Plaza Asia NW',
    });
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.96), cx, cz, 0.7, 0.7, H + 0.6, 20, 4.6, logoPlazaAsia, {
      backing: { mat: matScbdDark, depth: 0.42, fid }, label: 'Plaza Asia SE',
    });
  });

  addDet('w122160070', ({ fid, ring }) => {
    LMK.put(matScbdCream, ext([scaleR(ring, 0.98)], -0.15, 13.5), fid);
    LMK.put(matIdxGlass,  ext([scaleR(ring, 0.988)], 2.4, 11.2), fid);
    LMK.put(matScbdCream, hollowParapet(ring, 12.8, 14.4, 0.0, 1.2), fid);
    LMK.put(matRoofMech,  ext([safeInset(ring, 1.1)], 12.6, 13.4), fid);
  });

  addDet('w122160064', ({ fid, cx, cz, ring }) => {
    /* MENARA SUDIRMAN (83.2 m): iconic cylindrical neoclassical colonnaded drum & ribbed dome (Satellite Image 1!) */
    const rf = rectFrameOf(ring);
    const R = Math.min(rf.L, rf.W) * 0.48;
    LMK.put(matScbdCream, ext([scaleR(ring, 0.98)], -0.15, 14.0), fid);
    LMK.put(matBronzeGlass, cyl(cx, cz, 14.0, 56.0, R * 0.94, R * 0.94, 24), fid);
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      LMK.put(matScbdCream, cyl(cx + Math.cos(a) * R * 0.96, cz + Math.sin(a) * R * 0.96, 14.0, 56.5, 0.58, 0.54, 6), fid);
    }
    for (let y = 20.0; y <= 66.0; y += 6.5) LMK.put(matScbdCream, cyl(cx, cz, y, 0.95, R * 0.98, R * 0.98, 24), fid);
    /* Stepped drum & iconic neoclassical ribbed dome (y=70..84 m) */
    LMK.put(matScbdCream,  cyl(cx, cz, 70.0, 4.5, R * 1.02, R * 0.96, 24), fid);
    LMK.put(matCopperDome, new THREE.SphereGeometry(R * 0.88, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.52).scale(1, 0.78, 1).translate(cx, 74.2, cz), fid);
    LMK.put(matScbdRimWarm, new THREE.TorusGeometry(R * 0.96, 0.24, 6, 28).rotateX(Math.PI * 0.5).translate(cx, 74.6, cz), fid);
    LMK.put(spireM, cyl(cx, cz, 74.2 + R * 0.68, 7.5, 0.20, 0.05, 8), fid);
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.98), cx, cz, -0.7, -0.7, 11.2, 18, 4.0, logoMenSudirman, {
      backing: { mat: matScbdDark, depth: 0.38, fid }, label: 'Menara Sudirman NW',
    });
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
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.965), cx, cz, -0.7, -0.7, H - 1.5, 20, 4.4, logoSummitmas, {
      backing: { mat: matScbdDark, depth: 0.40, fid }, label: 'Summitmas I NW',
    });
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
    /* GRANDLUCKY SUPERSTORE SCBD (Lot 12): bright cream-white flagship store, emerald-green & gold fascia,
       ribbed skylight roof, glazed entry promenade & official GrandLucky logos! */
    const rf = rectFrameOf(ring);
    const H = 10.6;
    LMK.put(matScbdWhite,  ext([scaleR(ring, 0.995)], -0.15, 7.6), fid);
    LMK.put(matAshtaGlass, ext([scaleR(ring, 1.002)], 1.0, 5.8), fid);
    LMK.put(matGlGreen,    ext([scaleR(ring, 1.008)], 7.2, 9.6), fid);
    LMK.put(matGlYellow,   ext([scaleR(ring, 1.012)], 9.6, 10.2), fid);
    LMK.put(matScbdWhite,  hollowParapet(ring, 9.8, H + 0.6, 0.0, 1.4), fid);
    LMK.put(matScbdSilver, ext([safeInset(ring, 1.2)], 9.6, 10.35), fid);
    /* Ribbed bright roof trusses + rooftop HVAC units matching Satellite Image 1! */
    for (let u = -rf.L * 0.40; u <= rf.L * 0.40; u += 10.5) {
      LMK.put(matScbdWhite, box(rf, u, 0, 10.35, 1.4, 0.55, rf.W * 0.82), fid);
    }
    for (const du of [-18, 0, 18]) LMK.put(matRoofMech, box(rf, du, -6, 10.35, 4.8, 1.5, 4.2), fid);
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.008), cx, cz, 0.7, -0.7, 8.5, 24, 5.4, logoGrandLucky, {
      backing: { mat: matGlGreen, depth: 0.42, fid }, label: 'GrandLucky NE',
    });
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.008), cx, cz, 0.7, 0.7, 8.5, 24, 5.4, logoGrandLucky, {
      backing: { mat: matGlGreen, depth: 0.42, fid }, label: 'GrandLucky SE',
    });
  });

  addDet('w123422055', ({ fid, cx, cz, ring }) => {
    /* SCBD FAIRGROUNDS / ZORA / KOREAN CULTURAL CENTER (Lot 14):
       Authentic multi-tiered Indonesian terracotta-red Joglo/Limasan pavilion roofs (Satellite Image 1 & 4!) */
    const rf = rectFrameOf(ring);
    const H = 8.4;
    LMK.put(matAndesite,  ext([scaleR(ring, 0.99)], -0.15, 1.4), fid);
    LMK.put(matScbdCream, ext([scaleR(ring, 0.97)], 1.4, H), fid);
    LMK.put(matCafeGlass, ext([scaleR(ring, 0.978)], 2.0, H - 1.2), fid);
    LMK.put(matWarmDeck,  ext([scaleR(ring, 1.01)], H - 0.6, H + 0.35), fid);
    /* Iconic prominent terracotta-red hipped Joglo roof matching Satellite Image 1 & 4! */
    LMK.put(matKusumaTile, polyLimasan(scaleR(ring, 1.02), H + 0.30, 5.8, 0.50, 9.5, 5), fid);
    LMK.put(matWarmDeck,   box(rf, 0, 0, H + 5.2, rf.L * 0.42, 1.6, rf.W * 0.36), fid);
    LMK.put(matKusumaTile, hipOBB(Object.assign(frame(cx, cz, rf.a), { u0: -rf.L * 0.24, u1: rf.L * 0.24, v0: -rf.W * 0.21, v1: rf.W * 0.21 }), H + 6.75, 3.6, 0.55), fid);
    LMK.put(matWarmBulb,   hollowRim(ring, H - 0.2, H + 0.12, 1.005, 0.985), fid);
  });

  /* =========================================================================
     3) HABITAT PARK, SCBD PARK (LOT 6-8), BENGKEL SPACE & 18 PARC PLACE SCBD
        ZERO red-brick factories, ZERO suburban pitched-roof houses in SCBD Park!
     ========================================================================= */
  addDet('w1244186471', ({ fid, cx, cz, ring }) => {
    /* HABITAT PARK SCBD: Botanical Conservatory Glasshouse, Curved Organic Pavilions, Aviary & Koi Pond! */
    const rf = rectFrameOf(ring);
    LMK.put(matWarmDeck,  ext([scaleR(ring, 1.06)], 0.02, 0.38), fid);
    LMK.put(matScbdWhite, ext([scaleR(ring, 0.96)], 0.35, 4.6), fid);
    LMK.put(matCafeGlass, ext([scaleR(ring, 0.97)], 0.8, 4.2), fid);
    /* Sculptural curved white shell roof over Habitat Park main cafe pavilion */
    const gArch = new THREE.CylinderGeometry(rf.W * 0.58, rf.W * 0.58, rf.L + 2.5, 16, 1, false, 0, Math.PI)
      .rotateZ(Math.PI * 0.5).rotateY(rf.ry).scale(1, 0.38, 1).translate(cx, 4.5, cz);
    LMK.put(matScbdWhite, gArch.toNonIndexed(), fid);
    LMK.put(matWarmBulb,  box(rf, 0, 0, 4.35, rf.L - 2, 0.16, rf.W - 2), fid);

    /* Habitat Park Botanical Landscape across Lot 6 North (x=-2030..-1895, z=4675..4752 — right south of Pacific Place!) */
    /* 1) Iconic curved white botanical aviary dome + koi reflection pond in center of Habitat Park */
    const hx = -1955, hz = 4712;
    LMK.put(stoneLM,     cyl(hx, hz, 0.04, 0.18, 22.0, 22.0, 28), fid);
    LMK.put(matWaterRef, cyl(hx - 14, hz + 8, 0.12, 0.16, 9.5, 9.5, 20), fid);
    LMK.put(matWarmDeck, box(frame(hx - 14, hz + 8, 0.35), 0, 0, 0.34, 21.0, 0.18, 2.8), fid);
    const gBio = new THREE.SphereGeometry(11.5, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.48)
      .scale(1.35, 0.62, 0.95).rotateY(0.28).translate(hx + 12, 0.25, hz - 2);
    LMK.put(matCyanGlass, gBio, fid);
    for (let k = 0; k < 6; k++) {
      const gRib = new THREE.TorusGeometry(11.6, 0.24, 6, 20, Math.PI).rotateY((k / 6) * Math.PI + 0.28).scale(1.35, 0.62, 0.95).translate(hx + 12, 0.25, hz - 2);
      LMK.put(matScbdWhite, gRib.toNonIndexed(), fid);
    }
    /* Curved organic white canopy pavilion on East Habitat Park (matches Satellite Image 4!) */
    const fEastH = frame(-1916, 4718, -0.25);
    LMK.put(matWarmDeck,  box(fEastH, 0, 0, 0.06, 22, 0.30, 14), fid);
    LMK.put(matCafeGlass, box(fEastH, 0, 0, 0.36, 16, 4.0, 9), fid);
    LMK.put(matScbdWhite, box(fEastH, 0, 0, 4.35, 24, 0.48, 15), fid);
    LMK.put(matWarmBulb,  box(fEastH, 0, 0, 4.18, 20, 0.14, 11), fid);
    /* Winding stone promenade pathways connecting Habitat Park to Pacific Place crosswalks */
    LMK.put(stoneLM, box(frame(-1958, 4684, 0), 0, 0, 0.06, 98, 0.12, 4.2), fid);
    LMK.put(stoneLM, box(frame(-1966, 4724, 0), 0, 0, 0.06, 5.2, 0.12, 74), fid);
    /* Grand Habitat Park Entrance Gateway Portal facing Jl. Tulodong Atas 2 (North) with official Habitat logo! */
    const fGateH = frame(-1964, 4675, 0);
    LMK.put(matScbdDark,  box(fGateH, -8.5, 0, -0.10, 1.2, 6.4, 1.4), fid);
    LMK.put(matScbdDark,  box(fGateH, +8.5, 0, -0.10, 1.2, 6.4, 1.4), fid);
    LMK.put(matWarmDeck,  box(fGateH, 0, 0, 5.8, 19.6, 0.75, 2.2), fid);
    LMK.put(matWarmBulb,  box(fGateH, 0, 0, 5.65, 16.2, 0.14, 0.4), fid);
    mountLogoOnFrame(ctx, fGateH, 0, -1.25, 6.2, 13.5, 3.2, Math.PI, logoHabitat, { mat: matScbdDark, depth: 0.38, fid, label: 'Habitat Park North Gate' });
    mountLogoOnFrame(ctx, fGateH, 0, +1.25, 6.2, 13.5, 3.2, 0, logoHabitat, { mat: matScbdDark, depth: 0.38, fid, label: 'Habitat Park South Gate' });
    /* Lush tropical botanical trees & shrubs inside Habitat Park */
    for (const [tx, tz, sp] of [
      [-2022, 4718, 11], [-2012, 4736, 4], [-1992, 4732, 3], [-1984, 4695, 11],
      [-1940, 4690, 3],  [-1926, 4692, 13], [-1902, 4696, 11], [-1900, 4736, 4],
      [-1942, 4742, 11], [-1986, 4744, 3],
    ]) {
      pushTree(tx, tz, sp);
      window.__EXTRA_SHRUBS.push([tx + 1.8, 0.22, tz - 1.5, tx * 0.1, 1.5, 0.95, 1.4, 0.18, 0.56, 0.22]);
    }
  });

  /* SCBD PARK LARGE MODERN LIFESTYLE PAVILIONS (w228375703, w228375704, w1047093428)
     Sleek charcoal-steel standing-seam architectural roofs + glass skylight lanterns + teak eaves! */
  for (const [id, H, hasLogo] of [['w228375703', 9.2, 'west'], ['w228375704', 10.2, 'east'], ['w1047093428', 8.2, 'south']]) {
    addDet(id, ({ fid, cx, cz, ring }) => {
      const rf = rectFrameOf(ring);
      /* Warm timber outdoor terrace skirting */
      LMK.put(matWarmDeck,  ext([scaleR(ring, 1.06)], 0.02, 0.36), fid);
      /* Full-height warm-lit dining glass recessed inside matte-black architectural steel frame */
      LMK.put(matCafeGlass, ext([safeInset(ring, 0.65)], 0.36, H - 0.8), fid);
      LMK.put(matScbdDark,  ext([scaleR(ring, 1.00)], 4.5, 5.15), fid);
      /* Cantilevered teak-wood soffit overhang & realistic slate-grey architectural standing-seam roof! */
      LMK.put(matWarmDeck,  ext([scaleR(ring, 1.045)], H - 1.0, H - 0.35), fid);
      LMK.put(matScbdDark,  hollowParapet(ring, H - 0.4, H + 0.95, 0.25, 1.15), fid);
      LMK.put(matRoofMech,  ext([safeInset(ring, 1.05)], H - 0.35, H + 0.22), fid);
      /* Architectural standing-seam roof ribs + recessed rooftop HVAC/planter details matching Satellite 4! */
      for (let u = -rf.L * 0.40; u <= rf.L * 0.40; u += 6.0) {
        LMK.put(matScbdSilver, box(rf, u, 0, H + 0.22, 0.32, 0.22, rf.W * 0.84), fid);
      }
      /* Perimeter steel columns & delicate warm under-eave cove lighting */
      addVerticalFins(rf, rf.L * 0.98, rf.W * 0.98, 0.35, H - 0.5, 6, 5, matScbdDark, fid, 0.32, 0.48);
      LMK.put(matSoftEave,  hollowRim(ring, H - 1.02, H - 0.90, 1.025, 1.01), fid);
      /* Raised architectural glass skylight lantern + perimeter louver frame */
      LMK.put(matScbdDark,  box(rf, 0, 0, H + 0.22, rf.L * 0.46, 0.45, rf.W * 0.38), fid);
      LMK.put(matCyanGlass, box(rf, 0, 0, H + 0.65, rf.L * 0.42, 0.72, rf.W * 0.34), fid);
      if (hasLogo === 'west') {
        mountLogoFlushOnRing(ctx, scaleR(ring, 1.015), cx, cz, -1, 0, H + 0.35, 19, 4.4, logoScbdPark, {
          off: 0.40, backing: { mat: matScbdDark, depth: 0.42, fid }, label: 'SCBD Park West',
        });
        mountLogoFlushOnRing(ctx, scaleR(ring, 1.015), cx, cz, 0, 1, H + 0.35, 18, 4.2, logoScbdPark, {
          off: 0.40, backing: { mat: matScbdDark, depth: 0.42, fid }, label: 'SCBD Park West S',
        });
      } else if (hasLogo === 'east') {
        mountLogoFlushOnRing(ctx, scaleR(ring, 1.015), cx, cz, 1, 0, H + 0.35, 19, 4.4, logoScbdPark, {
          off: 0.40, backing: { mat: matScbdDark, depth: 0.42, fid }, label: 'SCBD Park East',
        });
        mountLogoFlushOnRing(ctx, scaleR(ring, 1.015), cx, cz, 0, 1, H + 0.35, 18, 4.2, logoScbdPark, {
          off: 0.40, backing: { mat: matScbdDark, depth: 0.42, fid }, label: 'SCBD Park East S',
        });
      } else if (hasLogo === 'south') {
        mountLogoFlushOnRing(ctx, scaleR(ring, 1.015), cx, cz, 0, 1, H + 0.35, 18, 4.2, logoScbdPark, {
          off: 0.40, backing: { mat: matScbdDark, depth: 0.42, fid }, label: 'SCBD Park South',
        });
      }
    });
  }

  /* SCBD PARK 10 BOUTIQUE F&B PAVILIONS (ELIMINATES ALL SUBURBAN PITCHED-ROOF HOUSES INSIDE SCBD PARK!) */
  for (const id of [
    'w498977778', 'w498977779', 'w498977780', 'w528667328', 'w528667329',
    'w528667395', 'w528667396', 'w557560303', 'w557560305', 'w557560306',
  ]) {
    addDet(id, ({ fid, ring }) => {
      const rf = rectFrameOf(ring);
      const H = (id === 'w528667395') ? 4.4 : (id === 'w498977779' || id === 'w557560305') ? 7.2 : 5.8;
      const isWarmRoof = (id === 'w498977778' || id === 'w528667328' || id === 'w557560305');
      LMK.put(matWarmDeck,  ext([scaleR(ring, 1.08)], 0.02, 0.32), fid);
      LMK.put(matCafeGlass, ext([safeInset(ring, 0.45)], 0.32, H - 0.65), fid);
      LMK.put(matWarmDeck,  ext([scaleR(ring, 1.07)], H - 0.72, H - 0.25), fid);
      LMK.put(matScbdDark,  hollowParapet(ring, H - 0.30, H + 0.55, 0.35, 0.85), fid);
      /* Realistic charcoal-slate & warm sand architectural flat roofs (matching Satellite 4!) */
      LMK.put(isWarmRoof ? matAshtaTrav : matRoofMech, ext([safeInset(ring, 0.65)], H - 0.28, H + 0.16), fid);
      LMK.put(matCyanGlass, box(rf, 0, 0, H + 0.16, rf.L * 0.38, 0.32, rf.W * 0.32), fid);
      LMK.put(matSoftEave,  hollowRim(ring, H - 0.76, H - 0.66, 1.032, 1.016), fid);
      for (const su of [-0.46, 0.46]) for (const sv of [-0.46, 0.46]) {
        LMK.put(matScbdDark, box(rf, su * rf.L, sv * rf.W, 0.30, 0.28, H - 0.8, 0.28), fid);
      }
    });
  }

  /* BENGKEL SPACE SCBD LOT 8 (w228375706) & STALK JAKARTA / MR. PARK (w528667325) */
  addDet('w228375706', ({ fid, cx, cz, ring }) => {
    /* Massive weathered industrial steel-blue corrugated arched warehouse matching Satellite Image 2 & 5!
       Fixed vault height so portal ribs & clerestory skylight monitor sit cleanly ON TOP of the vault! */
    const rf = rectFrameOf(ring);
    const H = 9.4;
    const vaultR = rf.W * 0.505;
    const vaultScaleY = Math.min(0.16, 4.2 / Math.max(10, vaultR));
    const vaultPeak = vaultR * vaultScaleY;
    LMK.put(matWarmDeck,   ext([scaleR(ring, 1.045)], 0.02, 0.34), fid);
    LMK.put(matScbdDark,   ext([scaleR(ring, 0.99)], -0.15, H), fid);
    LMK.put(matCafeGlass,  ext([scaleR(ring, 0.996)], 0.8, 5.2), fid);
    addVerticalFins(rf, rf.L * 0.99, rf.W * 0.99, 0.4, H - 0.8, 12, 6, matScbdDark, fid, 0.42, 0.55);
    LMK.put(matBengkelOrg, ext([scaleR(ring, 1.006)], H - 1.0, H + 0.25), fid);
    /* Shallow authentic industrial corrugated slate-blue barrel vault */
    const gVault = new THREE.CylinderGeometry(vaultR, vaultR, rf.L + 1.4, 24, 1, false, 0, Math.PI)
      .rotateZ(Math.PI * 0.5).rotateY(rf.ry).scale(1, vaultScaleY, 1).translate(cx, H - 0.05, cz);
    LMK.put(matBengkelBlu, gVault.toNonIndexed(), fid);
    /* 10 Visible Raised External Structural Steel Portal Arch Ribs riding +0.22m ABOVE the vault! */
    for (let u = -rf.L * 0.45; u <= rf.L * 0.45; u += rf.L * 0.10) {
      const [rx, rz] = rf.P(u, 0);
      const gRib = new THREE.TorusGeometry(vaultR + 0.25, 0.26, 6, 20, Math.PI)
        .rotateY(rf.ry + Math.PI * 0.5).scale(1, vaultScaleY, 1).translate(rx, H - 0.02, rz);
      LMK.put(matScbdSilver, gRib.toNonIndexed(), fid);
    }
    /* Translucent skylight strips along upper shoulders + elevated clerestory ridge monitor ABOVE vaultPeak! */
    for (const sd of [-1, 1]) {
      LMK.put(matCyanGlass, box(rf, 0, sd * rf.W * 0.22, H + vaultPeak * 0.82, rf.L * 0.84, 0.36, 2.4), fid);
    }
    LMK.put(matScbdDark,  box(rf, 0, 0, H + vaultPeak - 0.15, rf.L * 0.82, 1.45, 7.6), fid);
    LMK.put(matCyanGlass, box(rf, 0, 0, H + vaultPeak + 1.25, rf.L * 0.80, 0.45, 6.6), fid);
    LMK.put(matWarmBulb,  box(rf, 0, 0, H + vaultPeak + 0.55, rf.L * 0.80, 0.24, 7.85), fid);
    /* Prominent BENGKEL SPACE industrial signage on ALL 4 sides (East, South, West, North!) */
    for (const [dx, dz, tag] of [[1, 0, 'East'], [0, 1, 'South'], [-1, 0, 'West'], [0, -1, 'North']]) {
      mountLogoFlushOnRing(ctx, scaleR(ring, 1.008), cx, cz, dx, dz, 7.2, 26, 5.8, logoBengkel, {
        off: 0.42, backing: { mat: matScbdDark, depth: 0.46, fid }, label: `Bengkel Space ${tag}`,
      });
    }
  });

  addDet('w528667325', ({ fid, ring }) => {
    const H = 8.4;
    LMK.put(matScbdDark,  ext([scaleR(ring, 0.99)], -0.15, H), fid);
    LMK.put(matCafeGlass, ext([scaleR(ring, 0.996)], 0.8, 6.2), fid);
    LMK.put(matWarmDeck,  ext([scaleR(ring, 1.04)], H - 0.8, H + 0.35), fid);
    LMK.put(matWarmBulb,  hollowRim(ring, H - 0.85, H - 0.65, 1.03, 1.00), fid);
  });

  /* 18 PARC PLACE SCBD (Towers A-E + Beer Hall + Hyundai Motorstudio + Motoplex) */
  for (const [id, isMain] of [
    ['w528667345', true], ['w528667344', false], ['w528667343', false],
    ['w528667342', false], ['w528667341', false],
  ]) {
    addDet(id, ({ fid, cx, cz, ring }) => {
      const rf = rectFrameOf(ring), H = 42.0;
      LMK.put(matScbdDark,    ext([scaleR(ring, 0.98)], -0.15, 8.0), fid);
      LMK.put(matPewterGlass, ext([scaleR(ring, 0.93)], 8.0, H - 4.0), fid);
      for (let y = 12.0; y <= H - 6.0; y += 4.2) LMK.put(matScbdCream, ext([scaleR(ring, 0.95)], y, y + 0.58), fid);
      addVerticalFins(rf, rf.L * 0.92, rf.W * 0.92, 8.0, H - 3.0, 5, 4, matScbdDark, fid, 0.36, 0.55);
      /* Rooftop garden lounge (Lucy in the Sky style!) */
      LMK.put(matScbdDark, hollowRim(ring, H - 4.2, H + 0.8, 0.95, 0.86), fid);
      LMK.put(matGreenTer, ext([scaleR(ring, 0.86)], H - 3.6, H - 2.9), fid);
      LMK.put(matWarmBulb, hollowRim(ring, H + 0.6, H + 0.9, 0.955, 0.93), fid);
      if (isMain) {
        mountLogoFlushOnRing(ctx, scaleR(ring, 0.955), cx, cz, 0, -1, H - 1.5, 18, 4.0, logo18Parc, {
          backing: { mat: matScbdDark, depth: 0.40, fid }, label: '18 Parc Place North',
        });
      }
    });
  }
  addDet('w528667349', ({ fid, ring }) => {
    LMK.put(matScbdDark,  ext([scaleR(ring, 0.99)], -0.15, 9.2), fid);
    LMK.put(matCafeGlass, ext([scaleR(ring, 0.996)], 1.0, 7.0), fid);
    LMK.put(matWarmDeck,  ext([scaleR(ring, 1.03)], 8.6, 9.6), fid);
  });
  addDet('w528667350', ({ fid, cx, cz, ring }) => {
    LMK.put(matScbdSilver, ext([scaleR(ring, 0.99)], -0.15, 11.0), fid);
    LMK.put(matIceGlass,   ext([scaleR(ring, 0.996)], 0.6, 8.8), fid);
    LMK.put(matScbdWhite,  hollowParapet(ring, 9.2, 11.4, 0.0, 1.0), fid);
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.002), cx, cz, 1, 0, 10.2, 16, 3.6, logoHyundai, {
      backing: { mat: matScbdWhite, depth: 0.36, fid }, label: 'Hyundai SCBD',
    });
  });
  addDet('w528667326', ({ fid, ring }) => {
    LMK.put(matScbdDark,   ext([scaleR(ring, 0.99)], -0.15, 10.0), fid);
    LMK.put(matAshtaGlass, ext([scaleR(ring, 0.996)], 0.8, 7.6), fid);
    LMK.put(matScbdSilver, hollowParapet(ring, 8.2, 10.4, 0.0, 1.0), fid);
  });

  /* =========================================================================
     4) EAST SCBD:
        - THE CAPITAL RESIDENCE (w228320888 podium + w1244589755/756/189016559
          Prambanan Tri-Angga 3-tier glowing conical-stepped crowns + resort pool!)
        - ELECTRONIC CITY SCBD (w121870254 — bright white-blue flagship store!)
        - THE H CLUB SCBD (w492281468 — sweeping sculptural white wing roof!)
        - APARTEMEN KUSUMA CANDRA (w1244589757/758/759 — 3 terracotta Mediterranean towers + lagoon pool!)
        - ÉLYSÉE SCBD (w498717449 — curved limestone & bronze boutique dining!)
        - MASJID AL-KAUTSAR SCBD (w521807766)
     ========================================================================= */
  addDet('w228320888', ({ fid, cx, cz, ring }) => {
    const H = 16.5;
    LMK.put(matScbdCream,   ext([scaleR(ring, 0.99)], -0.15, H), fid);
    LMK.put(matBronzeGlass, ext([scaleR(ring, 0.995)], 3.0, 12.5), fid);
    LMK.put(matScbdCream,   hollowParapet(ring, H - 0.8, H + 1.2, 0.0, 1.4), fid);
    LMK.put(matWarmDeck,    ext([safeInset(ring, 1.3)], H - 0.5, H + 0.15), fid);
    /* Resort swimming pool & tropical deck on Capital Residence podium! */
    LMK.put(w1Pool,      box(frame(cx - 8, cz - 14, 0.06), 0, 0, H + 0.16, 24.0, 0.22, 11.5), fid);
    LMK.put(matGreenTer, box(frame(cx + 14, cz - 14, 0.06), 0, 0, H + 0.16, 14.0, 0.35, 12.0), fid);
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.998), cx, cz, -1, 0, 13.5, 20, 4.6, logoCapitalRes, {
      backing: { mat: matScbdDark, depth: 0.42, fid }, label: 'Capital Residence West',
    });
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.998), cx, cz, 0, 1, 13.5, 20, 4.6, logoCapitalRes, {
      backing: { mat: matScbdDark, depth: 0.42, fid }, label: 'Capital Residence South',
    });
  });

  const buildPrambananCrown = (tx, tz, yBase, rad, fid) => {
    /* Signature 3-tiered stepped Prambanan glowing crown of The Capital Residence (verified Satellite Image 3 & 4!) */
    LMK.put(matScbdCream,   cyl(tx, tz, yBase, 5.5, rad * 0.86, rad * 0.78, 8), fid);
    LMK.put(matBronzeGlass, cyl(tx, tz, yBase + 1.0, 3.8, rad * 0.87, rad * 0.81, 8), fid);
    LMK.put(matScbdRimWarm, new THREE.TorusGeometry(rad * 0.84, 0.22, 6, 8).rotateX(Math.PI * 0.5).translate(tx, yBase + 5.5, tz), fid);
    LMK.put(matScbdCream,   cyl(tx, tz, yBase + 5.5, 5.0, rad * 0.64, rad * 0.54, 8), fid);
    LMK.put(matScbdRimWarm, new THREE.TorusGeometry(rad * 0.60, 0.20, 6, 8).rotateX(Math.PI * 0.5).translate(tx, yBase + 10.5, tz), fid);
    LMK.put(w1Champ,        new THREE.ConeGeometry(rad * 0.44, 7.5, 8).translate(tx, yBase + 14.2, tz), fid);
    LMK.put(spireM,         cyl(tx, tz, yBase + 17.8, 8.5, 0.20, 0.05, 8), fid);
  };

  addDet('w1244589755', ({ fid, cx, cz, ring }) => {
    /* Capital Residence Towers 1 & 2 (elongated 27x53 m footprint -> twin paired Prambanan crowns!) */
    const rf = rectFrameOf(ring), H = 144.0;
    LMK.put(matBronzeGlass, ext([scaleR(ring, 0.94)], 15.5, H), fid);
    for (let y = 22.0; y <= H - 4.0; y += 7.2) LMK.put(matScbdCream, ext([scaleR(ring, 0.96)], y, y + 0.95), fid);
    addVerticalFins(rf, rf.L * 0.94, rf.W * 0.94, 15.5, H, 8, 5, matScbdCream, fid, 0.78, 0.90);
    LMK.put(matScbdCream, hollowRim(ring, H - 1.0, H + 2.4, 0.97, 0.88), fid);
    for (const sd of [-1, 1]) {
      const [px, pz] = rf.P(sd * (rf.L * 0.24), 0);
      buildPrambananCrown(px, pz, H + 2.0, Math.min(rf.W * 0.44, 11.5), fid);
    }
  });

  for (const [id, H] of [['w1244589756', 132.0], ['w189016559', 98.0]]) {
    addDet(id, ({ fid, cx, cz, ring }) => {
      const rf = rectFrameOf(ring);
      LMK.put(matScbdCream,   ext([scaleR(ring, 0.98)], -0.15, 14.0), fid);
      LMK.put(matBronzeGlass, ext([scaleR(ring, 0.93)], 14.0, H), fid);
      for (let y = 20.0; y <= H - 4.0; y += 7.2) LMK.put(matScbdCream, ext([scaleR(ring, 0.955)], y, y + 0.92), fid);
      addVerticalFins(rf, rf.L * 0.92, rf.W * 0.92, 14.0, H, 5, 5, matScbdCream, fid, 0.78, 0.90);
      LMK.put(matScbdCream, hollowRim(ring, H - 1.0, H + 2.2, 0.96, 0.86), fid);
      buildPrambananCrown(cx, cz, H + 1.8, Math.min(rf.L, rf.W) * 0.44, fid);
    });
  }

  addDet('w121870254', ({ fid, cx, cz, ring }) => {
    /* ELECTRONIC CITY SCBD (Lot 22): replaces ugly generic L-shaped apartment box!
       Sleek bright-white composite panels, royal-blue corporate fascia band, double-height
       corner glass atrium, silver-white ribbed warehouse roof with skylight monitors & official logos! */
    const rf = rectFrameOf(ring);
    const H = 13.8;
    LMK.put(matScbdWhite,  ext([scaleR(ring, 0.995)], -0.15, H - 2.6), fid);
    LMK.put(matIceGlass,   ext([scaleR(ring, 1.002)], 1.2, 7.6), fid);
    /* Crisp white structural mullions conforming strictly to L-shape edges (ZERO floating poles!) */
    addEdgeFins(scaleR(ring, 1.002), 0.4, H - 2.6, 8.5, matScbdWhite, fid, 0.65, 0.55);
    /* Signature Electronic City royal-blue upper fascia band */
    LMK.put(matEcBlue,     ext([scaleR(ring, 1.008)], H - 2.8, H + 0.5), fid);
    LMK.put(matScbdWhite,  hollowParapet(ring, H + 0.2, H + 1.35, 0.10, 1.5), fid);
    LMK.put(matScbdSilver, ext([safeInset(ring, 1.2)], H - 0.3, H + 0.55), fid);
    /* Authentic ribbed metal retail roof & HVAC units matching Satellite Image 4! */
    for (let u = -rf.L * 0.40; u <= rf.L * 0.40; u += 9.0) {
      LMK.put(matScbdWhite, box(rf, u, 0, H + 0.55, 1.35, 0.45, rf.W * 0.78), fid);
    }
    for (const [du, dv] of [[-14, -12], [10, -12], [-8, 14], [14, 14]]) {
      LMK.put(matRoofMech, box(rf, du, dv, H + 0.55, 5.2, 1.6, 4.4), fid);
    }
    LMK.put(matScbdRimCool, hollowRim(ring, H + 1.15, H + 1.48, 1.01, 0.98), fid);
    /* Bold official electronic city flagship signage strictly OUTSIDE the scaled blue fascia (+1.15m clearance on all 5 walls!) */
    const ecFaces = [
      [-1811.8, 4774.6, 0.03,  0,             24, 5.8, 'Electronic City SW Front'],
      [-1773.3, 4756.5, 0.03,  0,             30, 6.2, 'Electronic City SE Main'],
      [-1840.2, 4720.5, 0.03, -Math.PI * 0.5, 32, 6.4, 'Electronic City West'],
      [-1746.6, 4721.8, 0.03, +Math.PI * 0.5, 32, 6.4, 'Electronic City East'],
      [-1784.5, 4684.4, 0.03,  Math.PI,       34, 6.4, 'Electronic City North'],
    ];
    for (const [ex, ez, ea, rotY, ew, eh, lbl] of ecFaces) {
      mountLogoOnFrame(ctx, frame(ex, ez, ea), 0, 0, H - 1.1, ew, eh, rotY, logoElecCity, {
        mat: matScbdWhite, depth: 0.72, fid, label: lbl,
      });
    }
  });

  addDet('w492281468', ({ fid, cx, cz, ring }) => {
    /* THE H CLUB SCBD (HW Group): sleek curved boomerang obsidian arena + golden vertical LED fins
       + crisp ring-conforming sculptural bright-white cantilevered wing canopy (1:1 match to Satellite 4 & 5!) */
    const rf = rectFrameOf(ring);
    const H = 12.6;
    LMK.put(matHClubObs,   ext([scaleR(ring, 0.99)], -0.15, H), fid);
    LMK.put(matAshtaBrass, ext([scaleR(ring, 0.998)], 0.8, 1.4), fid);
    LMK.put(matAshtaBrass, ext([scaleR(ring, 0.998)], H - 1.2, H - 0.5), fid);
    /* Vertical golden LED ribs conforming strictly to boomerang edges (ZERO floating courtyard poles!) */
    addEdgeFins(scaleR(ring, 0.996), 1.4, H - 1.2, 6.2, matSoftEave, fid, 0.24, 0.42);
    /* Sculpted multi-stepped bright-white cantilevered wing roof conforming cleanly to the boomerang ring! */
    LMK.put(matHClubWhite, ext([scaleR(ring, 1.04)], H - 0.35, H + 0.85), fid);
    LMK.put(matHClubWhite, hollowParapet(ring, H + 0.70, H + 1.95, 0.35, 3.2), fid);
    LMK.put(matScbdSilver, ext([safeInset(ring, 2.8)], H + 0.75, H + 1.25), fid);
    /* Sculptural acoustic rooftop ribs & mechanical lantern adding realistic roof depth */
    for (let u = -rf.L * 0.32; u <= rf.L * 0.32; u += 10.5) {
      LMK.put(matHClubWhite, box(rf, u, 0, H + 1.25, 0.65, 0.48, rf.W * 0.42), fid);
    }
    LMK.put(matRoofMech,   box(rf, 0, 0, H + 1.25, 11.5, 1.35, 7.5), fid);
    LMK.put(matScbdRimWarm, hollowRim(ring, H + 1.85, H + 2.15, 1.042, 1.022), fid);
    /* Iconic H CLUB gold-on-obsidian signage on ALL 4 sides (E, S, N, W!) */
    for (const [dx, dz, tag] of [[1, 0, 'East'], [0, 1, 'South'], [0, -1, 'North'], [-1, 0, 'West']]) {
      mountLogoFlushOnRing(ctx, scaleR(ring, 1.01), cx, cz, dx, dz, 8.4, 24, 5.8, logoHClub, {
        off: 0.42, backing: { mat: matHClubObs, depth: 0.48, fid }, label: `The H Club ${tag}`,
      });
    }
  });

  /* APARTEMEN KUSUMA CANDRA (3 Modern Mediterranean Terracotta-Roof Towers + Courtyard Lagoon Pool!) */
  for (const [id, H, hasPool] of [['w1244589758', 84.0, true], ['w1244589757', 64.0, false], ['w1244589759', 26.0, false]]) {
    addDet(id, ({ fid, ring }) => {
      const rf = rectFrameOf(ring);
      /* Warm cream base podium */
      LMK.put(matKusumaCream, ext([scaleR(ring, 0.99)], -0.15, 10.0), fid);
      /* Unoccluded glossy dark-bronze residential glazing shaft (ZERO solid core hiding the glass!) */
      LMK.put(matBronzeGlass, ext([scaleR(ring, 0.935)], 10.0, H), fid);
      /* Protruding cream Mediterranean horizontal balcony floor slabs & vertical corner pilasters */
      for (let y = 10.2; y <= H - 1.5; y += 3.6) {
        LMK.put(matKusumaCream, ext([scaleR(ring, 0.985)], y, y + 1.15), fid);
      }
      addEdgeFins(scaleR(ring, 0.985), 10.0, H, 5.6, matKusumaCream, fid, 0.85, 0.95);
      /* Unmistakable Mediterranean terracotta clay-tile hipped roof matching Satellite Image 3 & 5! */
      LMK.put(matKusumaTile, polyLimasan(scaleR(ring, 1.02), H - 0.1, Math.min(7.5, Math.min(rf.L, rf.W) * 0.26), 0.55, 5.5, 4), fid);
      if (hasPool) {
        /* Curved turquoise lagoon resort pool strictly inside Kusuma Candra courtyard (-1702, 4826 — clear of w457858649!) */
        const px = -1702, pz = 4826;
        if (!hitsScbdRoad(px, pz, 2.0)) {
          LMK.put(matKusumaCream, cyl(px, pz, 0.06, 0.22, 12.8, 12.8, 22), fid);
          LMK.put(w1Pool,         cyl(px, pz, 0.20, 0.16, 9.6, 9.6, 22), fid);
        }
      }
    });
  }

  /* ÉLYSÉE SCBD (w498717449 — Sculptural Curved Boutique Dining & Rooftop Lounge!) */
  addDet('w498717449', ({ fid, cx, cz, ring }) => {
    const H = 22.8;
    LMK.put(matAshtaTrav,  ext([scaleR(ring, 0.99)], -0.15, 5.0), fid);
    LMK.put(matAshtaGlass, ext([scaleR(ring, 0.996)], 1.2, H - 2.0), fid);
    for (let y = 5.0; y <= H - 2.0; y += 4.4) LMK.put(matAshtaTrav, ext([scaleR(ring, 1.01)], y, y + 0.95), fid);
    /* Bronze architectural vertical louvres along curved facade edges */
    for (const e of edges(ring, 5)) {
      const nF = Math.max(2, Math.floor(e.l / 3.4));
      for (let k = 0; k <= nF; k++) LMK.put(matAshtaBrass, box(e.fr, (k / nF) * e.l, -0.30, 5.0, 0.24, H - 6.5, 0.56), fid);
    }
    LMK.put(matAshtaTrav,  hollowParapet(ring, H - 1.4, H + 1.2, 0.05, 1.3), fid);
    LMK.put(matWarmDeck,   ext([safeInset(ring, 1.2)], H - 1.0, H - 0.15), fid);
    LMK.put(matScbdRimWarm, hollowRim(ring, H + 1.05, H + 1.38, 1.01, 0.98), fid);
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.012), cx, cz, -1, 0, H - 0.2, 20, 4.8, logoElysee, {
      backing: { mat: matScbdDark, depth: 0.42, fid }, label: 'Elysee SCBD West',
    });
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.012), cx, cz, 1, 0, H - 0.2, 20, 4.8, logoElysee, {
      backing: { mat: matScbdDark, depth: 0.42, fid }, label: 'Elysee SCBD East',
    });
  });

  /* MASJID AL-KAUTSAR SCBD (w521807766) */
  addDet('w521807766', ({ fid, cx, cz, ring }) => {
    const H = 9.5;
    LMK.put(matScbdWhite,  ext([scaleR(ring, 0.98)], -0.15, H), fid);
    LMK.put(matAshtaGlass, ext([scaleR(ring, 0.986)], 1.6, 6.8), fid);
    LMK.put(matScbdWhite,  hollowParapet(ring, H - 0.8, H + 1.2, 0.0, 1.2), fid);
    LMK.put(matRoofMech,   ext([safeInset(ring, 1.1)], H - 0.6, H + 0.15), fid);
    /* Octagonal white drum + emerald ribbed mosque dome + slender minaret */
    LMK.put(matScbdWhite,  cyl(cx, cz, H + 0.1, 3.0, 9.8, 9.4, 8), fid);
    LMK.put(matMosqueGrn,  new THREE.SphereGeometry(9.0, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.54).scale(1, 0.86, 1).translate(cx, H + 3.0, cz), fid);
    LMK.put(matAshtaBrass, cyl(cx, cz, H + 10.6, 3.8, 0.22, 0.04, 8), fid);
    LMK.put(matScbdWhite,  cyl(cx + 15, cz - 14, -0.15, 24.0, 1.5, 1.2, 8), fid);
    LMK.put(matMosqueGrn,  new THREE.ConeGeometry(1.7, 3.8, 8).translate(cx + 15, 25.8, cz - 14), fid);
  });

  /* =========================================================================
     5) SCBD PUBLIC REALM, ROADS, GRAND ROUNDABOUT MONUMENT, CROSSWALKS,
        EV CHARGING STATIONS, SHUTTLE SHELTERS, PARKING PLAZAS & BOULEVARD PALMS!
     ========================================================================= */
  {
    const fidEnv = addFeat('m', { id: 'scbd_district_realm', n: 'Kawasan & Lanskap Publik SCBD (Bundaran, Promenade, SPKLU & Parkir)', t: 'streetscape', h: 16 }, [-2120, 4740], 18);

    /* 5A) BUNDARAN SCBD GRAND ROUNDABOUT MONUMENT (a w943460508: (-2334.6, 4753.9), R≈10.5 m)
           Located right at the Energy / GrandLucky / Fairgrounds / District 8 roundabout! */
    {
      const rx = -2334.6, rz = 4753.9;
      LMK.put(matAndesite,   cyl(rx, rz, 0.04, 0.42, 10.6, 10.2, 28), fidEnv);
      LMK.put(matGreenTer,   cyl(rx, rz, 0.42, 0.22, 9.4, 9.0, 28), fidEnv);
      LMK.put(matWaterRef,   cyl(rx, rz, 0.56, 0.24, 6.4, 6.4, 24), fidEnv);
      LMK.put(matScbdDark,   cyl(rx, rz, 0.65, 2.2, 2.8, 2.2, 12), fidEnv);
      /* Sculptural brushed-steel SCBD obelisk spire with 3 glowing champagne rings */
      LMK.put(matScbdSilver, cyl(rx, rz, 2.8, 12.5, 1.15, 0.28, 8), fidEnv);
      for (const [ry, rr] of [[5.2, 2.3], [8.8, 1.8], [12.2, 1.3]]) {
        LMK.put(matWarmBulb, new THREE.TorusGeometry(rr, 0.16, 6, 20).rotateX(Math.PI * 0.5).translate(rx, ry, rz), fidEnv);
      }
      /* Official SCBD batik-diamond emblem mounted on the roundabout plinth! */
      const fRnd = frame(rx, rz, 0.4);
      mountLogoOnFrame(ctx, fRnd, 0, 2.95, 2.0, 2.4, 2.4, 0, logoScbdBadge, { mat: matScbdDark, depth: 0.26, fid: fidEnv, label: 'SCBD Roundabout N' });
      mountLogoOnFrame(ctx, fRnd, 0, -2.95, 2.0, 2.4, 2.4, Math.PI, logoScbdBadge, { mat: matScbdDark, depth: 0.26, fid: fidEnv, label: 'SCBD Roundabout S' });
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        window.__EXTRA_SHRUBS.push([rx + Math.cos(a) * 8.0, 0.64, rz + Math.sin(a) * 8.0, a, 1.25, 0.72, 1.25, 0.20, 0.58, 0.24]);
      }
    }

    /* 5B) SCBD CRISP THERMOPLASTIC ZEBRA CROSSWALKS AT KEY INTERSECTIONS */
    const crosswalks = [
      [-1962, 4658, 0.0,  16.0], // Pacific Place <-> Habitat Park (Jl. Tulodong Atas 2)
      [-2049, 4712, 1.57, 13.5], // Equity Tower <-> Habitat Park (SCBD Northway)
      [-2052, 4802, 1.57, 13.5], // Equity/PCP <-> SCBD Park
      [-2054, 4882, 1.57, 13.5], // Pacific Century Place <-> SCBD Park South
      [-1872, 4718, 1.57, 13.5], // Habitat Park <-> Electronic City
      [-1875, 4848, 1.57, 13.5], // SCBD Park <-> The H Club
      [-2155, 4668, 0.0,  14.0], // Alila / Sequis <-> Fairgrounds
      [-2286, 4796, 0.22, 14.0], // District 8 North <-> Fairgrounds
      [-2315, 5138, 0.30, 14.5], // ASHTA District 8 <-> Jl. Senopati
    ];
    for (const [cxW, czW, angW, spanW] of crosswalks) {
      const fCw = frame(cxW, czW, angW);
      for (let u = -spanW * 0.44; u <= spanW * 0.44; u += 1.45) {
        LMK.put(matWhiteClean, box(fCw, u, 0, 0.165, 0.72, 0.03, 3.8), fidEnv);
      }
    }

    /* 5C) SCBD SIGNATURE WAYFINDING TOTEMS, SHUTTLE SHELTERS & EV CHARGING HUBS (Voltron / SPKLU / Charge+ / Starvo!) */
    const wayfindingTotems = [
      [-2038, 4666, 0.0],  // Habitat Park NW corner
      [-2038, 4806, 0.0],  // SCBD Park main west promenade entry
      [-1884, 4666, 0.0],  // Pacific Place SE / Electronic City corner
      [-2298, 4804, 0.2],  // District 8 / Langham entrance
      [-2178, 4666, 0.0],  // Sequis / Alila promenade corner
    ];
    for (const [tx, tz, tang] of wayfindingTotems) {
      if (hitsScbdRoad(tx, tz, 0.9)) continue;
      const fT = frame(tx, tz, tang);
      LMK.put(matAndesite,   box(fT, 0, 0, 0.0, 1.8, 0.35, 0.95), fidEnv);
      LMK.put(matScbdDark,   box(fT, 0, 0, 0.35, 1.35, 4.4, 0.42), fidEnv);
      LMK.put(matWarmBulb,   box(fT, 0, 0, 4.55, 1.42, 0.18, 0.46), fidEnv);
      mountLogoOnFrame(ctx, fT, 0,  0.26, 3.55, 1.25, 1.25, 0, logoScbdBadge, { mat: matScbdDark, depth: 0.10, fid: fidEnv, label: 'SCBD Totem' });
      mountLogoOnFrame(ctx, fT, 0, -0.26, 3.55, 1.25, 1.25, Math.PI, logoScbdBadge, { mat: matScbdDark, depth: 0.10, fid: fidEnv, label: 'SCBD Totem B' });
    }

    /* SCBD Shuttle Bus Shelters (matching bus icons on Satellite Image 1 & 4!) */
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

    /* EV Charging Hubs (Voltron / SPKLU Dayagreen / Charge+ / Starvo — matching ALL green bolt pins on Satellite Images 1-5!) */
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
        LMK.put(matScbdDark, box(fEv, du, -2.1, 0.20, 0.26, 3.05, 0.26), fidEnv);
        LMK.put(matScbdWhite, box(fEv, du, -1.6, 0.20, 0.65, 1.65, 0.42), fidEnv);
        LMK.put(matEvGreen,   box(fEv, du, -1.36, 1.35, 0.48, 0.28, 0.08), fidEnv);
      }
    }

    /* 5D) STRUCTURED SCBD PARKING PLAZAS: GRANDLUCKY LOT (w457851944) & LOT 17 SOUTH OF PCP (w28191771/w975651132)! */
    const scbdLots = [
      { cx: -2456, cz: 4834, ang: 0.46, rows: 3, cols: 5, spU: 11.5, spV: 14.5 }, // GrandLucky Parking Plaza
      { cx: -2098, cz: 4992, ang: 0.02, rows: 3, cols: 5, spU: 12.0, spV: 15.0 }, // Lot 17 North (south of PCP!)
      { cx: -2102, cz: 5066, ang: 0.02, rows: 3, cols: 7, spU: 13.0, spV: 15.0 }, // Lot 17 South (Satellite Image 2!)
    ];
    for (const lot of scbdLots) {
      const fLot = frame(lot.cx, lot.cz, lot.ang);
      for (let r = 0; r < lot.rows; r++) {
        const dv = (r - (lot.rows - 1) * 0.5) * lot.spV;
        for (let c = 0; c < lot.cols; c++) {
          const du = (c - (lot.cols - 1) * 0.5) * lot.spU;
          const [px, pz] = fLot.P(du, dv);
          if (hitsScbdRoad(px, pz, 1.4)) continue;
          if (c % 2 === 0 && r === 1) {
            LMK.put(matScbdDark, cyl(px, pz, 0.05, 9.2, 0.14, 0.09, 6), fidEnv);
            LMK.put(matWarmBulb, box(frame(px, pz, lot.ang), 0, 0, 9.1, 1.3, 0.22, 0.45), fidEnv);
          }
          for (let k = -1; k <= 1; k++) {
            if ((r * 5 + c * 7 + k) % 4 === 0) continue;
            const [cxP, czP] = fLot.P(du + k * 2.9, dv + 3.4);
            if (hitsScbdRoad(cxP, czP, 1.0)) continue;
            const cm = (r + c + k) % 3 === 0 ? matParkCarA : (r + c + k) % 3 === 1 ? matParkCarB : matParkCarC;
            LMK.put(cm, box(fLot, du + k * 2.9, dv + 3.4, 0.12, 1.85, 1.42, 4.3), fidEnv);
          }
        }
      }
    }

    /* 5E) SCBD PARK CENTRAL PEDESTRIAN BOULEVARD (Pergolas, String Lights, Benches & Royal Palm Avenues!) */
    for (let z = 4755; z <= 4895; z += 18) {
      const px = -1968.5;
      if (hitsScbdRoad(px, z, 1.2)) continue;
      const fP = frame(px, z, 0);
      LMK.put(stoneLM, box(fP, 0, 0, 0.04, 7.6, 0.12, 16.5), fidEnv);
      /* Overhead dark-steel & warm string-light café pergola arch */
      for (const sd of [-3.4, 3.4]) LMK.put(matScbdDark, box(fP, sd, 0, 0.12, 0.22, 3.6, 0.22), fidEnv);
      LMK.put(matScbdDark, box(fP, 0, 0, 3.65, 7.2, 0.18, 0.22), fidEnv);
      LMK.put(matWarmBulb, box(fP, 0, 0, 3.50, 6.6, 0.12, 0.12), fidEnv);
      if (Math.round(z) % 36 === 0) putBench(fP, -2.2, 4.0, 0.16, 2.2, 1);
      pushTree(px - 6.2, z + 6, 3);
      pushTree(px + 6.2, z + 6, 11);
    }

    /* Lush boulevard trees along Jl. Tulodong Atas 2, SCBD Northway/Southway & District 8 perimeter */
    const scbdTrees = [
      /* Jl. Tulodong Atas 2 (Pacific Place <-> Habitat Park / Equity / Energy) */
      [-2025, 4668, 3], [-1995, 4668, 3], [-1945, 4668, 3], [-1912, 4668, 3],
      [-2150, 4684, 11], [-2175, 4684, 3], [-2215, 4688, 11], [-2265, 4694, 3],
      /* SCBD Northway (Equity / PCP <-> Habitat / SCBD Park) */
      [-2038, 4712, 3], [-2038, 4740, 3], [-2038, 4778, 11], [-2038, 4828, 3],
      [-2038, 4862, 3], [-2038, 4902, 11], [-2066, 4755, 3], [-2066, 4812, 3],
      [-2066, 4895, 3], [-2066, 4935, 11],
      /* SCBD Southway (SCBD Park <-> Electronic City / H Club) */
      [-1888, 4695, 3], [-1888, 4735, 11], [-1888, 4778, 3], [-1888, 4822, 3],
      [-1888, 4865, 11], [-1888, 4905, 3], [-1862, 4798, 3], [-1862, 4828, 11],
      /* District 8, GrandLucky & Senopati Boulevard */
      [-2368, 4768, 11], [-2395, 4740, 3], [-2448, 4765, 11], [-2378, 4825, 3],
      [-2305, 4795, 3],  [-2230, 4815, 11], [-2185, 4858, 3], [-2176, 4988, 11],
      [-2142, 4958, 3],  [-2048, 4995, 11], [-2028, 5042, 4], [-2145, 5025, 6],
    ];
    for (const [tx, tz, sp] of scbdTrees) {
      if (hitsScbdRoad(tx, tz, 1.4)) continue;
      pushTree(tx, tz, sp);
      window.__EXTRA_SHRUBS.push([tx + 1.4, 0.20, tz - 1.2, tx * 0.11, 1.35, 0.78, 1.30, 0.18, 0.54, 0.22]);
    }
  }

  /* =========================================================================
     6) SCBD NO-STRAY-TREE EXCLUSION GATE (chain onto SENAYAN_NO_TREE_FN!)
        Prevents stray OSM trees from poking through ASHTA District 8, Pacific
        Place dome, Electronic City, H Club, Bengkel Space, or Bundaran water!
     ========================================================================= */
  const prevNoTree = ctx.state.SENAYAN_NO_TREE_FN;
  ctx.state.SENAYAN_NO_TREE_FN = (x, z) => {
    if (prevNoTree && prevNoTree(x, z)) return true;
    if (x < -2460 || x > -1740 || z < 4420 || z > 5160) return false;
    /* ASHTA District 8 mall complex & Senopati plaza */
    if (x > -2315 && x < -2220 && z > 4964 && z < 5134) return true;
    /* Pacific Place central dome & helipad deck */
    if (x > -2015 && x < -1895 && z > 4475 && z < 4628) return true;
    /* Electronic City, The H Club, Bengkel Space Lot 8 */
    if (x > -1840 && x < -1748 && z > 4684 && z < 4774) return true;
    if (x > -1856 && x < -1784 && z > 4834 && z < 4906) return true;
    if (x > -2022 && x < -1903 && z > 4904 && z < 4974) return true;
    /* Bundaran SCBD water fountain core */
    if (Math.hypot(x + 2334.6, z - 4753.9) < 8.5) return true;
    return false;
  };
}
