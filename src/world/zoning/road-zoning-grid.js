/**
 * Road-Intelligence-Aware Zoning Grid Engine (Pure ES Module, Zero Three.js, Deterministic).
 *
 * Replaces ad-hoc low-rise polygon extrusion with a Cities-grade zoning strip system:
 *  - Every eligible ground road & gang generates sidewalk-aligned zoning strips on both flanks.
 *  - Corner-First Layout: road intersections claim 2-facade Corner Lots before straight strips fill.
 *  - 9-Point Exact Clearance: every lot OBB is verified against ALL carriageways, junction aprons,
 *    water, rail, parks, roundabouts, Tier-A landmarks, and a 2D lot occupancy grid (0% road overlap).
 *  - Hybrid Jakarta Evidence Guard: zoned lots only grow inside proven 16 m urban footprint cells
 *    (zero fake cities on Monas, GBK, parks, rivers, or Bundaran HI).
 *  - Every emitted lot maps cleanly to one of the 21 architectural assets in `house-ruko-catalog.js`
 *    and publishes exact front-gate simulation portals (`doorX/Z`, `outX/Z`) flush with the sidewalk.
 */

import { queryRestrictedCompound } from '../arch/zone-policy.js';
import { detectMotorRoundabouts, isInsideRoundabout } from '../buildings/zone-block-fabric.js';
import { SIDEWALK_ROAD_CLASSES } from '../buildings/civic-taxonomy.js';
import { resolveJakartaDistrict } from '../buildings/regional-grammars/jakarta-districts.js';
import { BLOCK_ASSETS, blockLayout, connectBlock, sharedShopWall } from './urban-block.js';
import { SHOP_FORMATS, STRIP_IDS, INFILL, FOOD_IDS, PODIUM_SHOPS } from './retail-grammar.js';
import { forecourt, fuelSites } from './fuel-sites.js';
import {planYard,gardenBorder,gardenLandings} from '../assets/yard-furnishings.js';
import { CIVIC_PUBLIC_SPECS } from '../assets/civic-public-catalog.js';
import { RDTR_CLS, queryRdtrAt } from './rdtr-grid-data.js';

export const ZONING_DEFAULTS = Object.freeze({
  MAX_LOTS: 115000,
  MAX_REAR_BAYS: 2,
  MAX_ROW2_LOTS: 0, // Strictly banned: zero roadless floating interior houses!
  MAX_POCKETS: 1800,
  EVIDENCE_CELL_M: 16,
  MIN_ROAD_CLEAR_LOCAL_M: 0.45,
  MIN_ROAD_CLEAR_GANG_M: 0.28,
  MIN_ROAD_CLEAR_ARTERIAL_M: 0.65,
  MIN_KEPT_BLDG_GAP_M: 0.85,
  MIN_LOT_GAP_M: 0.24,
  MIN_WATER_GAP_M: 5.5,
  MIN_RAIL_GAP_M: 9.0,
});

const SIDEWALK_ROAD_SET = new Set(SIDEWALK_ROAD_CLASSES);

const ROAD_RANK = Object.freeze({
  primary: 1,
  secondary: 2,
  tertiary: 3,
  residential: 4,
  unclassified: 5,
  living_street: 6,
});

// Internal superblock / mega-mall / state-ceremonial / protocol road names that must NEVER spawn roadside houses/rukos
const SUPERBLOCK_ROAD_RE = /\b(podomoro avenue|mediterania garden|taman anggrek|central park|neo soho|hublife|senayan city|plaza senayan|pacific place|scbd|sudirman central business district|epicentrum|grand indonesia|plaza indonesia|kuningan city|kota kasablanka|gandaria city|madison park|medan merdeka|lapangan banteng|jalan perwira|jalan katedral|jalan gerbang pemuda|jalan lapangan tembak senayan|jalan pintu satu senayan|jalan asia afrika|jalan tinju|jalan manila|jalan jakarta|jalan mohammad husni thamrin|jalan jenderal sudirman|jalan jenderal gatot subroto)\b|^jalan veteran(?:\s+(?:i|ii|iii))?$|^jalan pejambon(?:\s+i)?$/i;

// Verified mega-mall / superblock / state-civic / parliament / sports compound envelopes where modular replacement houses/rukos are strictly forbidden
const SUPERBLOCK_NO_ZONING_BOXES = Object.freeze([
  [-4425, -1055, -3910, -490], // Podomoro City: Central Park Mall, Neo Soho, Pullman, APL Tower, Tribeca, Mediterania Garden 1 & 2, Madison Park
  [-4028, -755, -3760, -412],  // Mall Taman Anggrek & 8 Condo Towers (Vanda..Cattleya)
  [-4080, -438, -3922, -342],  // Taman Anggrek Residences & Hublife Mall
  // Gambir / Medan Merdeka / Istana / Banteng / Pejambon Government Precinct
  [-745, -1765, 295, -1330],   // Istana Kepresidenan, Setneg, Mahkamah Agung, Kemendagri, LAN, Mabes AD, Veteran I-III
  [-765, -1385, -480, -295],   // Medan Merdeka Barat: Kemenko PMK, RRI, MK, Kemenko Perekonomian, Museum Nasional, Kemenhan, Sapta Pesona, Indosat
  [-765, -415, 615, -195],     // Medan Merdeka Selatan & Ridwan Rais: Bank Indonesia, BSI, Danareksa, BUMN, Telkom STO, Perpusnas, Balai Kota, Lemhannas, Kedubes AS, Kemendag
  [535, -540, 765, -445],      // Kementerian Kelautan & Perikanan (Mina Bahari 1-4)
  [245, -1355, 615, -360],     // Medan Merdeka Timur: Stasiun Gambir, Kemenhub, KOSTRAD, Pertamina, Itjen Kemendagri, Galeri Nasional, GPIB Immanuel
  [265, -1725, 1165, -1175],   // Masjid Istiqlal, Katedral, Kemenag, Lapangan Banteng, Hotel Borobudur, Kemenkeu (AA Maramis / DJKN)
  [565, -1200, 1030, -865],    // Kemenlu RI, Gedung Pancasila, RSPAD Gatot Soebroto
  // DPR / MPR RI + Manggala Wanabakti (KLHK) + TVRI + Kemenpora + Senayan Park (SPARK)
  [-3435, 2500, -2715, 3420],  // DPR/MPR RI, KLHK Manggala Wanabakti, Lapangan Tembak, Kemenpora, TVRI (clean west of Pejompongan)
  [-2720, 2870, -2430, 3420],  // DPR East, Danau Sentani, The Dome, Senayan Park (SPARK), Lapangan Hoki GBK (clean south of Pejompongan)
  // Senayan / GBK / Malls / Hotels / Golf / Kemendikbud / The Sultan
  [-3395, 3420, -3180, 4160],  // Senayan National Golf Club & Hotel Mulia (clean east of Patal Senayan)
  [-3455, 4150, -2565, 4865],  // Fairmont, Plaza Senayan, Sentral Senayan 1-3, Arcadia, Wisma Serbaguna, ARTOTEL, Kemendikbud A-F, FX Mall, Ratu Plaza, Summitmas
  [-3455, 4750, -2830, 4945],  // Senayan City, SCTV Tower, Panin Tower, STC Senayan, Panin Bank Center, Bundaran Senayan
  [-2365, 3420, -2015, 4240],  // Jakarta Convention Center (JCC), Parkir Timur Senayan, The Sultan Hotel & Residence (clean west of Benhil)
  // SCBD & Semanggi Superblocks
  [-2485, 4330, -1655, 5040],  // SCBD: Pacific Place, Ritz-Carlton, IDX/BEI, Menara Mandiri, Energy, Equity, Artha Graha, Capital, Grand Lucky, SCBD Park, District 8
  [-1525, 3850, -1330, 4175],  // Plaza Semanggi, Universitas Atmajaya, Mangkuluhur City
  // Thamrin / Bundaran HI Mega-Malls
  [-950, 980, -370, 1495],     // Plaza Indonesia, Grand Hyatt, Keraton, Pullman, Hotel Indonesia Kempinski, Grand Indonesia, Menara BCA, Mandarin Oriental
  [-468, 395, -355, 532],      // Sarinah & Parkir Sarinah
  [-1410, 1135, -1060, 1340],  // Thamrin City
]);

const MEGA_SITE_NAME_RE = /\b(mall|mal|plaza|city|park|soho|hublife|anggrek|hotel|tower|apartemen|apartment|residences?|condo|hospital|rumah sakit|rsud|universitas|campus|kampus|stasiun|terminal|stadion|stadium|grand indonesia|senayan|scbd|pacific place|epicentrum|kementerian|kementrian|istana|mahkamah|dpr|mpr|tvri|mabes|pertamina|lemhannas|perpusnas|balai kota|katedral|istiqlal)\b/i;

const NON_RES_EVIDENCE_T_RE = /^(government|government_office|civic|public|embassy|military|police|fire_station|museum|stadium|grandstand|sports_centre|arena|train_station|transportation|hospital|university|college|mall|power_substation|roof|canopy|parking|garage|industrial|warehouse|service)$/i;

const PARK_OR_OPEN_RE = /^(pk|pa|sp|gr|cem|pl|fo|pi|gd|rg|pv|pf|sc|golf|pitch|park|garden|cemetery)$/;

// Asset catalog specs (footprint W x D in meters, height, zone family, corner capability, optional official brand signboard mount)
export const LOT_ASSET_SPECS = Object.freeze({
  ...BLOCK_ASSETS,
  ...SHOP_FORMATS,
  ...PODIUM_SHOPS,
  ...INFILL,
  house_selasar_1lt: {zone:'R-low',w:4.8,d:7,h:4.85,pitched:true,front:2.1},
  house_roster_2lt: {zone:'R-med',w:5,d:7.2,h:7.36,pitched:false,front:2.25},
  warung_kopi_gang: {zone:'C-ruko',w:4.8,d:7,h:4.85,pitched:true,front:2.4,label:'Warung Kopi'},
  warteg_kaca_2lt: {zone:'C-ruko',w:5,d:8,h:7.36,pitched:false,front:2.6,label:'Warteg'},
  ruko_kios_lipit: {zone:'C-ruko',w:5,d:8.5,h:7.95,pitched:true,front:2.7,label:'Toko Kelontong'},
  kost_kisi_3lt: {zone:'R-apt',w:5,d:9,h:10.46,pitched:false,front:3,label:'Kost Kisi'},
  kost_serambi_2lt: {zone:'R-apt',w:6,d:8,h:7.95,pitched:true,front:2.8,label:'Kost Serambi'},
  apt_rusun_galeri_4lt: {zone:'R-apt',w:12,d:11,h:13.56,pitched:false,front:3.5,label:'Rusun Galeri'},
  apt_rusun_kembar_5lt: {zone:'R-apt',w:14,d:12,h:17.25,pitched:true,front:3.8,label:'Rusun Kembar'},
  // Full-environment wide residential estates & wide shallow-depth Jakarta residences (fit real 20m urban blocks cleanly!)
  house_estate_backyard_14x14: { zone: 'R-low', w: 14.0, d: 14.0, h: 9.1,  corner: false, pitched: true },
  house_pavilion_12x13:     { zone: 'R-low',  w: 12.0, d: 13.0, h: 8.5,  corner: false, pitched: true },
  house_tropis_wide_12x9:   { zone: 'R-low',  w: 12.0, d: 9.5,  h: 8.6,  corner: false, pitched: true },
  house_modern_lshape_14x10:{ zone: 'R-med',  w: 14.0, d: 10.0, h: 8.6,  corner: false, pitched: true },
  // 1-storey to 3-storey residential houses (10x11, 8x10, 9x11)
  house_bungalow_1lt:       { zone: 'R-low',  w: 10.0, d: 11.0, h: 5.2,  corner: false, pitched: true },
  house_tropis_mod_a:       { zone: 'R-low',  w: 8.0,  d: 10.0, h: 7.4,  corner: false, pitched: true },
  house_japandi_gable:      { zone: 'R-low',  w: 8.0,  d: 10.0, h: 7.6,  corner: false, pitched: true },
  house_minimalis_balkon:   { zone: 'R-med',  w: 8.0,  d: 10.0, h: 7.2,  corner: false, pitched: false },
  house_betawi_limasan:     { zone: 'R-low',  w: 8.0,  d: 10.0, h: 7.1,  corner: false, pitched: true },
  house_tumbuh_2lt:         { zone: 'R-low',  w: 8.0,  d: 10.0, h: 7.0,  corner: false, pitched: true },
  house_industrial_roster:  { zone: 'R-med',  w: 8.0,  d: 10.0, h: 7.4,  corner: false, pitched: true },
  house_courtyard_L:        { zone: 'R-med',  w: 9.0,  d: 11.0, h: 7.5,  corner: false, pitched: true },
  house_scandi_compact:     { zone: 'R-low',  w: 8.0,  d: 10.0, h: 7.6,  corner: false, pitched: true },
  house_modern_3lt_step:    { zone: 'R-med',  w: 10.0, d: 11.0, h: 10.4, corner: false, pitched: false },
  // Authentic Indonesian Regional Culinary, Neighborhood Service & Civic Buildings
  warteg_bahari_2lt:        { zone: 'C-ruko', w: 10.0, d: 9.5,  h: 8.2,  corner: false, pitched: true,  label: 'Warteg Bahari' },
  rm_padang_2lt:            { zone: 'C-ruko', w: 16.0, d: 14.5, h: 9.6,  corner: false, pitched: true,  brandCat: 'rm_padang', label: 'RM Padang' },
  rumah_warung_2lt:         { zone: 'R-med',  w: 11.0, d: 9.5,  h: 8.1,  corner: false, pitched: true,  label: 'Rumah & Warung' },
  warung_warkop_1lt:        { zone: 'R-low',  w: 9.0,  d: 9.0,  h: 4.9,  corner: false, pitched: true,  label: 'Warung / Warkop' },
  bengkel_motor_1lt:        { zone: 'C-ruko', w: 11.0, d: 9.5,  h: 5.5,  corner: false, pitched: true,  brandCat: 'bengkel', label: 'Bengkel Motor' },
  musholla_kampung:         { zone: 'Civic',  w: 12.0, d: 10.5, h: 8.5,  corner: false, pitched: true,  brandCat: 'musholla', label: 'Musholla Lingkungan' },
  // Multi-unit townhouse clusters, 3lt Kost & 4-6 storey apartments / rusun / executive kost
  townhouse_tropis_pair_2lt:{ zone: 'R-med',  w: 14.0, d: 11.0, h: 8.2,  corner: false, pitched: true },
  townhouse_row3_3lt:       { zone: 'R-med',  w: 16.0, d: 11.0, h: 10.8, corner: false, pitched: true },
  kost_betawi_3lt:          { zone: 'R-apt',  w: 12.0, d: 10.0, h: 11.7, corner: false, pitched: true,  label: 'Rumah Kost 3 Lantai' },
  apt_kost_eksklusif_4lt:   { zone: 'R-apt',  w: 14.0, d: 12.0, h: 13.8, corner: false, pitched: true },
  apt_rusun_courtyard_4lt:  { zone: 'R-apt',  w: 16.0, d: 14.0, h: 14.4, corner: false, pitched: true },
  apt_residence_5lt:        { zone: 'R-apt',  w: 18.0, d: 14.0, h: 18.2, corner: false, pitched: false },
  apt_boutique_stepped_6lt: { zone: 'R-apt',  w: 20.0, d: 15.0, h: 21.0, corner: false, pitched: false },
  // Compact gap-filler townhouses (strictly LAST resort ONLY when 9..16m wide buildings cannot fit!)
  house_petak_tropis_6x8:   { zone: 'R-low',  w: 6.0,  d: 8.0,  h: 7.0,  corner: false, pitched: true },
  house_kost_jakarta_6x8:   { zone: 'R-med',  w: 6.0,  d: 8.0,  h: 7.2,  corner: false, pitched: true },
  house_gang_betawi_5x7:    { zone: 'R-low',  w: 5.2,  d: 7.2,  h: 6.6,  corner: false, pitched: true },
  // Menteng / Kebayoran estate villas (12x12)
  house_villa_menteng:      { zone: 'R-villa', w: 12.0, d: 12.0, h: 8.8, corner: false, pitched: true },
  house_villa_kontemp:      { zone: 'R-villa', w: 12.0, d: 12.0, h: 8.4, corner: false, pitched: false },
  // Corner / Hook residential houses (2 active street facades)
  corner_house_tropis:      { zone: 'R-low',  w: 10.0, d: 10.0, h: 7.6,  corner: true,  pitched: true },
  corner_house_modern:      { zone: 'R-med',  w: 10.0, d: 10.0, h: 7.4,  corner: true,  pitched: false },
  corner_house_compact_7x8: { zone: 'R-low',  w: 7.0,  d: 8.0,  h: 7.1,  corner: true,  pitched: true },
  // Distinct Standalone Official Jakarta Brand Plazas (deep 6m+ multi-car parking plazas, terraces, framed lightboxes & double-sided roadside pylons!)
  minimarket_indomaret:     { zone: 'C-ruko', w: 18.0, d: 15.5, h: 6.0,  corner: false, pitched: false, brandCat: 'minimarket', brandSlots: [{ slot: 1, name: 'Indomaret Point' }] },
  minimarket_indomaret_2lt: { zone: 'C-ruko', w: 15.0, d: 14.5, h: 8.4,  corner: false, pitched: false, brandCat: 'minimarket', brandSlots: [{ slot: 0, name: 'Indomaret' }] },
  minimarket_alfamart:      { zone: 'C-ruko', w: 18.0, d: 15.5, h: 6.6,  corner: false, pitched: true,  brandCat: 'minimarket', brandSlots: [{ slot: 2, name: 'Alfamart' }] },
  minimarket_alfamidi:      { zone: 'C-ruko', w: 20.0, d: 16.0, h: 8.8,  corner: false, pitched: false, brandCat: 'minimarket', brandSlots: [{ slot: 3, name: 'Alfamidi Super' }] },
  minimarket_familymart:    { zone: 'C-ruko', w: 16.0, d: 15.0, h: 7.9,  corner: false, pitched: false, brandCat: 'minimarket', brandSlots: [{ slot: 12, name: 'FamilyMart' }] },
  minimarket_lawson:        { zone: 'C-ruko', w: 15.0, d: 14.5, h: 9.0,  corner: false, pitched: true,  brandCat: 'minimarket', brandSlots: [{ slot: 11, name: 'Lawson Station' }] },
  cafe_kopi_tropis:         { zone: 'C-ruko', w: 17.0, d: 15.5, h: 9.4,  corner: false, pitched: true,  brandCat: 'cafe', brandSlots: [{ slot: 4, name: 'Kopi Kenangan' }, { slot: 10, name: 'Mixue' }] },
  apotek_klinik_2lt:        { zone: 'C-ruko', w: 15.0, d: 14.5, h: 8.2,  corner: false, pitched: false, brandCat: 'pharmacy', brandSlots: [{ slot: 15, name: 'Apotek K-24' }] },
  apotek_kimia_farma:       { zone: 'C-ruko', w: 15, d: 14.5, h: 8.2, corner: false, pitched: false, brandCat: 'pharmacy', brandSlots: [{ slot: 24, name: 'Kimia Farma' }] },
  toko_watsons:             { zone: 'C-ruko', w: 15, d: 14.5, h: 8.2, corner: false, pitched: false, brandCat: 'pharmacy', brandSlots: [{ slot: 123, name: 'Watsons' }] },
  bank_kcp_3lt:             { zone: 'C-mid',  w: 18.0, d: 16.0, h: 11.8, corner: false, pitched: false, brandCat: 'bank', brandSlots: [{ slot: 20, name: 'Bank BCA' }, { slot: 21, name: 'Bank Mandiri' }] },
  // Commercial rukos, heritage shophouses, deep-plaza 2-3 bay strips & 4-5 storey mid-rise offices
  ruko_heritage_2lt:        { zone: 'C-ruko', w: 10.0, d: 10.0, h: 9.6,  corner: false, pitched: true,  label: 'Ruko Heritage' },
  ruko_modern_acp_3lt:      { zone: 'C-ruko', w: 6.0,  d: 12.0, h: 11.2, corner: false, pitched: false },
  ruko_retro_2lt:           { zone: 'C-ruko', w: 6.0,  d: 12.0, h: 8.0,  corner: false, pitched: true },
  ruko_cafe_glass_3lt:      { zone: 'C-ruko', w: 6.0,  d: 12.0, h: 10.8, corner: false, pitched: false },
  ruko_klinik_3lt:          { zone: 'C-ruko', w: 6.0,  d: 12.0, h: 11.0, corner: false, pitched: false },
  ruko_compact_2lt_5x9:     { zone: 'C-ruko', w: 5.0,  d: 9.0,  h: 7.5,  corner: false, pitched: true },
  ruko_minimarket_8x10:     { zone: 'C-ruko', w: 8.0,  d: 10.0, h: 7.8,  corner: false, pitched: false },
  ruko_double_3lt:          { zone: 'C-ruko', w: 12.0, d: 14.5, h: 11.2, corner: false, pitched: false },
  ruko_block3_3lt:          { zone: 'C-ruko', w: 16.0, d: 14.5, h: 11.4, corner: false, pitched: false },
  ruko_midrise_4lt:         { zone: 'C-mid',  w: 12.0, d: 14.5, h: 14.2, corner: false, pitched: false },
  office_midrise_5lt:       { zone: 'C-mid',  w: 18.0, d: 14.0, h: 18.4, corner: false, pitched: false },
  // Corner / Hook rukos (2 active street facades)
  corner_ruko_3lt:          { zone: 'C-ruko', w: 10.0, d: 12.0, h: 11.2, corner: true,  pitched: false },
  corner_ruko_cafe_2lt:     { zone: 'C-ruko', w: 10.0, d: 12.0, h: 8.4,  corner: true,  pitched: true },
  // Micro-green / pocket plaza filler for tight urban corners
  pocket_park_6x6:          { zone: 'Park',   w: 6.0,  d: 6.0,  h: 1.2,  corner: false, pitched: false },
  // Unique Jakarta Civic, Public Facility & Boutique Commercial Assets (RDTR + OSM-tag driven)
  ...CIVIC_PUBLIC_SPECS,
});

const BRAND_MIN_DIST = Object.freeze({
  minimarket: 85,
  cafe: 55,
  pharmacy: 100,
  bank: 110,
  rm_padang: 75,
  bengkel: 95,
  musholla: 145,
  school: 120,
  masjid: 135,
  health: 140,
  government: 135,
  pasar: 165,
  church: 150,
  hotel: 125,
  lapangan: 175,
  parkir_lot: 165,
  rptra: 195,
  proyek: 240,
});

const POOLS = Object.freeze({
  'R-wide': [
    'house_tropis_wide_12x9', 'house_modern_lshape_14x10', 'house_estate_backyard_14x14',
    'house_pavilion_12x13', 'townhouse_tropis_pair_2lt', 'kost_betawi_3lt', 'townhouse_row3_3lt',
  ],
  'R-apt': [
    'kost_betawi_3lt', 'apt_kost_eksklusif_4lt', 'apt_rusun_courtyard_4lt',
    'apt_residence_5lt', 'apt_boutique_stepped_6lt',
  ],
  'R-low': [
    'house_tropis_wide_12x9', 'house_bungalow_1lt', 'house_tropis_mod_a', 'house_japandi_gable',
    'house_betawi_limasan', 'house_tumbuh_2lt', 'house_scandi_compact', 'house_minimalis_balkon',
  ],
  'R-med': [
    'house_modern_lshape_14x10', 'house_tropis_wide_12x9', 'house_modern_3lt_step', 'house_courtyard_L',
    'house_industrial_roster', 'house_japandi_gable', 'house_minimalis_balkon',
  ],
  // Mixed neighborhood Indonesian commercial/culinary/service street life (NOT just houses!)
  'ID-street-mix': [
    'warteg_bahari_2lt', 'rumah_warung_2lt', 'warung_warkop_1lt', 'rm_padang_2lt',
    'ruko_heritage_2lt', 'bengkel_motor_1lt', 'kost_betawi_3lt', 'ruko_retro_2lt', 'ruko_compact_2lt_5x9',
  ],
  'ID-culinary': [
    'rm_padang_2lt', 'warteg_bahari_2lt', 'cafe_kopi_tropis', 'ruko_heritage_2lt',
    'ruko_cafe_glass_3lt', 'warung_warkop_1lt', 'rumah_warung_2lt',
  ],
  'R-compact': ['house_petak_tropis_6x8', 'house_kost_jakarta_6x8'],
  'R-gang': ['house_gang_betawi_5x7','house_roster_2lt','house_selasar_1lt'],
  'small-shops': ['ruko_compact_2lt_5x9','warteg_kaca_2lt','ruko_kios_lipit','warung_kopi_gang'],
  'small-kost': ['kost_kisi_3lt','kost_serambi_2lt'],
  'walk-ups': ['apt_rusun_galeri_4lt','apt_rusun_kembar_5lt','apt_rusun_courtyard_4lt'],
  'R-villa': ['house_villa_menteng', 'house_villa_kontemp', 'house_estate_backyard_14x14', 'house_modern_lshape_14x10', 'house_pavilion_12x13'],
  'R-corner': ['corner_house_tropis', 'corner_house_modern'],
  'R-corner-compact': ['corner_house_compact_7x8'],
  'C-brand-mini': [
    'minimarket_indomaret', 'minimarket_alfamart', 'minimarket_indomaret_2lt',
    'minimarket_familymart', 'minimarket_lawson', 'minimarket_alfamidi',
  ],
  'C-brand-all': [
    'minimarket_indomaret', 'minimarket_alfamart', 'minimarket_indomaret_2lt', 'minimarket_alfamidi',
    'minimarket_familymart', 'minimarket_lawson', 'cafe_kopi_tropis', 'apotek_klinik_2lt',
    'bank_kcp_3lt', 'rm_padang_2lt', 'warteg_bahari_2lt', 'apotek_kimia_farma', 'toko_watsons',
  ],
  'C-ruko-single': [
    'ruko_heritage_2lt', 'warteg_bahari_2lt', 'ruko_modern_acp_3lt', 'ruko_retro_2lt',
    'ruko_cafe_glass_3lt', 'ruko_klinik_3lt', 'ruko_minimarket_8x10', 'bengkel_motor_1lt',
  ],
  'C-ruko-compact': ['ruko_minimarket_8x10', 'ruko_compact_2lt_5x9'],
  'C-ruko-wide': ['ruko_block3_3lt', 'ruko_double_3lt', 'ruko_midrise_4lt', 'office_midrise_5lt', 'apt_residence_5lt', 'apt_boutique_stepped_6lt'],
  'C-corner': ['corner_ruko_3lt', 'corner_ruko_cafe_2lt'],
});

// Subtle architectural wall & roof multiplicative tints (keeps vertex colors rich & calibrated, never neon!)
const WALL_TINTS = Object.freeze([
  0xffffff, 0xf8f3eb, 0xf2ece0, 0xebf0f2, 0xeef2ec, 0xf5eae2, 0xedeae4, 0xe8edf0,
]);
const ROOF_TINTS = Object.freeze([
  0xa75035, 0x863d2d, 0xbd704a, 0x784435, 0x9b5d44, 0x71403a,
  0x594846, 0x575b60, 0x773337, 0x4d6066, 0x95735e, 0x494946,
]);
const METAL_TINTS = [0x757d80,0x51585a,0x615e59,0x8e8b82,0x485962,0x536660,0x6c6b68];

function hash01(a, b, c = 0) {
  const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453123;
  return s - Math.floor(s);
}

function pointInRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1];
    const xj = ring[j][0], zj = ring[j][1];
    if (((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / (zj - zi || 1e-9) + xi)) inside = !inside;
  }
  return inside;
}

function distPtSegSq(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz;
  const t = l2 > 1e-6 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
  const ex = px - (ax + dx * t), ez = pz - (az + dz * t);
  return ex * ex + ez * ez;
}

function flatToRing(flat, Qd) {
  const ring = [];
  for (let i = 0; i + 1 < flat.length; i += 2) ring.push([flat[i] * Qd, flat[i + 1] * Qd]);
  return ring;
}

function ringBBox(ring) {
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i];
    if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0];
    if (p[1] < z0) z0 = p[1]; if (p[1] > z1) z1 = p[1];
  }
  return { x0, z0, x1, z1 };
}

function obbOverlapSAT(a, b, gap) {
  const dx = b.cx - a.cx, dz = b.cz - a.cz;
  const aHw = a.hw + gap * 0.5, aHd = a.hd + gap * 0.5;
  const bHw = b.hw + gap * 0.5, bHd = b.hd + gap * 0.5;
  const axes = [[a.ux, a.uz], [a.vx, a.vz], [b.ux, b.uz], [b.vx, b.vz]];
  for (let i = 0; i < 4; i++) {
    const ax = axes[i][0], az = axes[i][1];
    const dist = Math.abs(dx * ax + dz * az);
    const ra = Math.abs(a.ux * ax + a.uz * az) * aHw + Math.abs(a.vx * ax + a.vz * az) * aHd;
    const rb = Math.abs(b.ux * ax + b.uz * az) * bHw + Math.abs(b.vx * ax + b.vz * az) * bHd;
    if (dist >= ra + rb) return false;
  }
  return true;
}

/**
 * Create an oriented lot box where:
 *  - (ux, uz) is local +X (along street frontage)
 *  - (fx, fz) is local +Z (outward toward street!)
 *  - Right-handed Y-up rotation: yaw = atan2(fx, fz) so Three.js rotateY(yaw) maps (0,0,+1) -> (fx,0,fz)!
 *  - Winding of `ring` is positive XZ area (matches JakSim `OCC` convention).
 */
function samplePolylineAt(pts, cum, s) {
  const n = pts.length;
  if (s <= 0) return [pts[0][0], pts[0][1]];
  const total = cum[n - 1];
  if (s >= total) return [pts[n - 1][0], pts[n - 1][1]];
  let lo = 0, hi = n - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= s) lo = mid;
    else hi = mid;
  }
  const seg = cum[hi] - cum[lo];
  const t = seg > 1e-6 ? (s - cum[lo]) / seg : 0;
  return [
    pts[lo][0] + (pts[hi][0] - pts[lo][0]) * t,
    pts[lo][1] + (pts[hi][1] - pts[lo][1]) * t,
  ];
}

function makeLotObb(cx, cz, ux, uz, fx, fz, hw, hd) {
  // Ensure right-handed basis (local +X x local +Z = -Y in Three.js -> ux*fz - uz*fx = -1 or +1)
  // Three.js rotationY(yaw): local (x, 0, z) -> (x*cos + z*sin, 0, -x*sin + z*cos).
  // Setting (sin, cos) = (fx, fz) gives local +Z = (fx, fz) and local +X = (fz, -fx).
  const rx = fz, rz = -fx;
  const fl = [cx - rx * hw + fx * hd, cz - rz * hw + fz * hd];
  const fr = [cx + rx * hw + fx * hd, cz + rz * hw + fz * hd];
  const br = [cx + rx * hw - fx * hd, cz + rz * hw - fz * hd];
  const bl = [cx - rx * hw - fx * hd, cz - rz * hw - fz * hd];
  const ring = [fl, fr, br, bl];
  let signed = 0;
  for (let i = 0; i < 4; i++) {
    const p = ring[i], q = ring[(i + 1) & 3];
    signed += p[0] * q[1] - q[0] * p[1];
  }
  if (signed < 0) ring.reverse();
  const x0 = Math.min(fl[0], fr[0], br[0], bl[0]);
  const x1 = Math.max(fl[0], fr[0], br[0], bl[0]);
  const z0 = Math.min(fl[1], fr[1], br[1], bl[1]);
  const z1 = Math.max(fl[1], fr[1], br[1], bl[1]);
  return {
    cx, cz, ux: rx, uz: rz, vx: fx, vz: fz, hw, hd,
    yaw: Math.atan2(fx, fz),
    ring, x0, z0, x1, z1,
  };
}

/**
 * Build the citywide Road-Intelligence-Aware Zoning Grid and assign every valid lot
 * to a complete architectural asset in `LOT_ASSET_SPECS`.
 */
export function buildRoadZoningGrid({
  keptBuildings = [],
  purgedEvidence = [],
  REC = {},
  Qd = 0.5,
  roadNear = null,
  roadIntel = null,
  filletedRoads = null,
  zoneAt = null,
  ctx = null,
  slab = [-4450, -1985, 1185, 7150],
  cfg = {},
  roundabouts = null,
  stationPlans = ctx?.fuelSites ?? fuelSites(ctx),
}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const opts = { ...ZONING_DEFAULTS, ...cfg };
  const groundY = ctx?.terrain?.getGroundY ?? ctx?.getGroundY;
  // The shared slab is fixed at street datum. Reject exposed footings and buried
  // paving at each parcel seam, centre and frontage before committing the row.
  function supportsBlock(obb) {
    if (obb.x0 < minX || obb.x1 > maxX || obb.z0 < minZ || obb.z1 > maxZ) return false;
    if (!groundY) return true;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const y = groundY(obb.cx + i*obb.hw*obb.ux + j*obb.hd*obb.vx,
        obb.cz + i*obb.hw*obb.uz + j*obb.hd*obb.vz);
      if (!Number.isFinite(y) || y < -0.03 || y > 0.10) return false;
    }
    return true;
  }
  const motorRoundabouts = Array.isArray(roundabouts) ? roundabouts : detectMotorRoundabouts(REC, Qd);
  const roundaboutIds = new Set(motorRoundabouts.map(rb => rb.id));
  const CS = 32;
  const ECS = opts.EVIDENCE_CELL_M;
  const ik = (gx, gz) => (gx + 8192) * 16384 + (gz + 8192);

  const inSuperblockCompound = (x, z, pad = 0) => {
    for (let i = 0; i < SUPERBLOCK_NO_ZONING_BOXES.length; i++) {
      const b = SUPERBLOCK_NO_ZONING_BOXES[i];
      if (x + pad >= b[0] && x - pad <= b[2] && z + pad >= b[1] && z - pad <= b[3]) return true;
    }
    return false;
  };

  // 1) 16 m Urban Evidence Grid (from real purged OSM/Overture urban footprints + semantic building tags)
  const useRdtr = opts.useRdtr ?? ((REC.r?.length || 0) >= 50);
  const rdtrLookup = (x, z) => (useRdtr ? queryRdtrAt(x, z) : { cls: 0, kb: 0, buildable: false, blocked: false });
  const evGrid = new Map();
  for (let i = 0; i < purgedEvidence.length; i++) {
    const e = purgedEvidence[i];
    const rawT = String(e.t || '').toLowerCase();
    if (rawT && NON_RES_EVIDENCE_T_RE.test(rawT)) continue;
    if (inSuperblockCompound(e.cx, e.cz, 0) || queryRestrictedCompound(e.cx, e.cz, null, true)) continue;
    const gx = Math.floor(e.cx / ECS), gz = Math.floor(e.cz / ECS);
    const k = ik(gx, gz);
    let cell = evGrid.get(k);
    if (!cell) {
      cell = { gx, gz, count: 0, sumX: 0, sumZ: 0, ruko: 0, elite: 0, med: 0, low: 0, school: 0, mosque: 0, health: 0, gov: 0, church: 0, hotel: 0, market: 0 };
      evGrid.set(k, cell);
    }
    cell.count++;
    cell.sumX += e.cx;
    cell.sumZ += e.cz;
    const t = String(e.t || e.typ || '').toLowerCase();
    const n = String(e.n || '').toLowerCase();
    if (t === 'school' || t === 'kindergarten' || t === 'university' || t === 'college' || /\b(sdn|smpn|sman|smkn|sekolah|kampus)\b/.test(n)) cell.school++;
    else if (t === 'mosque' || /\b(masjid|musholla|musala)\b/.test(n)) cell.mosque++;
    else if (t === 'hospital' || t === 'clinic' || /\b(puskesmas|klinik|rumah sakit|rsud)\b/.test(n)) cell.health++;
    else if (t === 'government_office' || t === 'government' || t === 'police' || t === 'community_group_office' || /\b(kelurahan|kecamatan|kantor dinas|polsek)\b/.test(n)) cell.gov++;
    else if (t === 'church' || /\bgereja\b/.test(n)) cell.church++;
    else if (t === 'hotel' || /\bhotel\b/.test(n)) cell.hotel++;
    else if (t === 'market' || t === 'retail' || /\bpasar\b/.test(n)) cell.market++;
    if (e.typ === 'ruko' || e.zone === 'ruko' || e.zone === 'cbd' || t === 'commercial' || t === 'bank' || t === 'office' || t === 'restaurant') cell.ruko++;
    else if (e.resTier === 'elite_villa' || e.zone === 'villa') cell.elite++;
    else if (e.typ === 'rumah') cell.med++;
    else cell.low++;
  }
  const queryEvidence = (x, z) => {
    const gx = Math.floor(x / ECS), gz = Math.floor(z / ECS);
    let count = 0, ruko = 0, elite = 0, med = 0, low = 0;
    let school = 0, mosque = 0, health = 0, gov = 0, church = 0, hotel = 0, market = 0;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const c = evGrid.get(ik(gx + dx, gz + dz));
        if (!c) continue;
        const mcx = c.sumX / c.count, mcz = c.sumZ / c.count;
        if (Math.hypot(mcx - x, mcz - z) > 18.0) continue;
        count += c.count; ruko += c.ruko; elite += c.elite; med += c.med; low += c.low;
        school += c.school; mosque += c.mosque; health += c.health; gov += c.gov;
        church += c.church; hotel += c.hotel; market += c.market;
      }
    }
    return { count, ruko, elite, med, low, school, mosque, health, gov, church, hotel, market };
  };

  // 2) Spatial obstacle indexes: Kept Real Buildings, Parks, Water, Rail, Bundaran HI, Sterile Rects
  const insertBox = (grid, obj, pad = 0) => {
    const gx0 = Math.floor((obj.x0 - pad) / CS), gx1 = Math.floor((obj.x1 + pad) / CS);
    const gz0 = Math.floor((obj.z0 - pad) / CS), gz1 = Math.floor((obj.z1 + pad) / CS);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const k = ik(gx, gz);
        let arr = grid.get(k);
        if (!arr) { arr = []; grid.set(k, arr); }
        arr.push(obj);
      }
    }
  };

  const keptGrid = new Map();
  let maxSiteGap = opts.MIN_KEPT_BLDG_GAP_M;
  for (let i = 0; i < keptBuildings.length; i++) {
    const b = keptBuildings[i];
    const rg = b._rings?.[0] || (b.r?.[0] ? flatToRing(b.r[0], Qd) : null);
    if (!rg || rg.length < 3) continue;
    const bb = ringBBox(rg);
    let area = b._A || 0;
    if (!area) {
      let a2 = 0;
      for (let k = 0; k < rg.length; k++) {
        const p = rg[k], q = rg[(k + 1) % rg.length];
        a2 += p[0] * q[1] - q[0] * p[1];
      }
      area = Math.abs(a2) * 0.5;
    }
    const bh = Number(b.h) || 0;
    const bName = String(b.n || '');
    const isMega = area >= 1800 || bh >= 36 || MEGA_SITE_NAME_RE.test(bName);
    const isMajor = !isMega && (bh >= 16 || area >= 500 || !!b.own || !!b._bespoke);
    const siteGap = isMega ? 16.0 : (isMajor ? 6.0 : opts.MIN_KEPT_BLDG_GAP_M);
    if (siteGap > maxSiteGap) maxSiteGap = siteGap;
    insertBox(keptGrid, { ...bb, ring: rg, siteGap }, siteGap + 2.0);
  }
  const hitsKeptBuilding = (obb, gap) => {
    const searchPad = Math.max(gap, maxSiteGap);
    const gx0 = Math.floor((obb.x0 - searchPad) / CS), gx1 = Math.floor((obb.x1 + searchPad) / CS);
    const gz0 = Math.floor((obb.z0 - searchPad) / CS), gz1 = Math.floor((obb.z1 + searchPad) / CS);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const arr = keptGrid.get(ik(gx, gz));
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const kb = arr[i];
          const effGap = Math.max(gap, kb.siteGap || 0);
          if (obb.x1 + effGap < kb.x0 || obb.x0 - effGap > kb.x1 || obb.z1 + effGap < kb.z0 || obb.z0 - effGap > kb.z1) continue;
          // A narrow wing can cross between all nine sample points. Test every
          // segment against the padded parcel on both box axes and its normal.
          if (pointInRing(obb.cx, obb.cz, kb.ring)) return true;
          const w = obb.hw + effGap, d = obb.hd + effGap;
          for (let k = 0, j = kb.ring.length - 1; k < kb.ring.length; j = k++) {
            const a = kb.ring[j], b = kb.ring[k];
            const x = a[0] - obb.cx, z = a[1] - obb.cz;
            const u = x * obb.ux + z * obb.uz, v = x * obb.vx + z * obb.vz;
            const dx = b[0] - a[0], dz = b[1] - a[1];
            const du = dx * obb.ux + dz * obb.uz, dv = dx * obb.vx + dz * obb.vz;
            if (Math.abs(2 * u + du) > 2 * w + Math.abs(du) || Math.abs(2 * v + dv) > 2 * d + Math.abs(dv)) continue;
            if (Math.abs(u * dv - v * du) <= w * Math.abs(dv) + d * Math.abs(du)) return true;
          }
        }
      }
    }
    return false;
  };

  const lotGrid = new Map();
  // Reserve the same oriented envelope as the landmark before the first
  // corner, block, infill or rear addition can claim it. Include driveway turns.
  const stationBounds = [];
  for (const [id,plan] of stationPlans) {
    const {cx,cz,yaw} = plan;
    const {apronL,backReach,frontReach} = forecourt(plan);
    const c=Math.cos(yaw), s=Math.sin(yaw);
    const front=frontReach+2.5, back=backReach+1.8, v=(back-front)/2;
    const site=makeLotObb(cx-s*v,cz+c*v,c,s,-s,c,apronL*0.55,(front+back)/2);
    if (!Number.isFinite(site.x0+site.x1+site.z0+site.z1)) throw new Error(`Invalid SPBU site ${id}`);
    site.stationId=id;
    stationBounds.push(site);
    insertBox(lotGrid,site,1);
  }
  const hitsSiblingLot = (obb, gap, owner = null) => {
    const gx0 = Math.floor((obb.x0 - gap) / CS), gx1 = Math.floor((obb.x1 + gap) / CS);
    const gz0 = Math.floor((obb.z0 - gap) / CS), gz1 = Math.floor((obb.z1 + gap) / CS);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const arr = lotGrid.get(ik(gx, gz));
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const sb = arr[i];
          if (owner && (sb.owner === owner || (owner.blockId && sb.owner?.blockId === owner.blockId))) continue;
          if (obb.x1 + gap < sb.x0 || obb.x0 - gap > sb.x1 || obb.z1 + gap < sb.z0 || obb.z0 - gap > sb.z1) continue;
          if (obbOverlapSAT(obb, sb, gap)) return true;
        }
      }
    }
    return false;
  };

  const parkGrid = new Map();
  const waterPolyGrid = new Map();
  for (const a of (REC.a || [])) {
    if (!a?.r?.[0]) continue;
    const rg = flatToRing(a.r[0], Qd);
    if (rg.length < 3) continue;
    const bb = ringBBox(rg);
    if (PARK_OR_OPEN_RE.test(a.t || '')) insertBox(parkGrid, { ...bb, ring: rg }, 2.0);
    else if (a.t === 'w' || a.t === 'wa') insertBox(waterPolyGrid, { ...bb, ring: rg }, 4.0);
  }
  const hiRec = ctx?.state?.HIREC || null;
  const hiRing = hiRec?.r?.[0] ? flatToRing(hiRec.r[0], Qd) : null;
  const hiBox = hiRing ? ringBBox(hiRing) : null;

  const waterSegGrid = new Map();
  for (const w of (REC.w || [])) {
    const pts = w.p;
    if (!pts || pts.length < 4) continue;
    const hw = Math.max(2.5, (w.w || 6) * 0.5);
    for (let i = 0; i + 3 < pts.length; i += 2) {
      const ax = pts[i] * Qd, az = pts[i + 1] * Qd, bx = pts[i + 2] * Qd, bz = pts[i + 3] * Qd;
      insertBox(waterSegGrid, { ax, az, bx, bz, hw, x0: Math.min(ax, bx) - hw, x1: Math.max(ax, bx) + hw, z0: Math.min(az, bz) - hw, z1: Math.max(az, bz) + hw }, 6.0);
    }
  }
  const railGrid = new Map();
  for (const l of (REC.l || [])) {
    const pts = l.p;
    if (!pts || pts.length < 4) continue;
    for (let i = 0; i + 3 < pts.length; i += 2) {
      const ax = pts[i] * Qd, az = pts[i + 1] * Qd, bx = pts[i + 2] * Qd, bz = pts[i + 3] * Qd;
      insertBox(railGrid, { ax, az, bx, bz, x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz) }, 10.0);
    }
  }

  // Elevated flyover / bridge deck exclusion grid: never spawn buildings directly underneath flyover decks!
  const elevatedRoadGrid = new Map();
  for (const rd of (REC.r || [])) {
    if (!rd?.p || rd.p.length < 4) continue;
    const isElev = !!(rd.br || Number(rd.ly || rd.layer || 0) > 0 || (rd.y || 0) > 0.5);
    if (!isElev) continue;
    const hw = Math.max(3.5, (Number(rd.w) > 0 ? Number(rd.w) : 8.0) * 0.5) + 1.5;
    for (let i = 0; i + 3 < rd.p.length; i += 2) {
      const ax = rd.p[i] * Qd, az = rd.p[i + 1] * Qd, bx = rd.p[i + 2] * Qd, bz = rd.p[i + 3] * Qd;
      insertBox(elevatedRoadGrid, { ax, az, bx, bz, hw, x0: Math.min(ax, bx) - hw, x1: Math.max(ax, bx) + hw, z0: Math.min(az, bz) - hw, z1: Math.max(az, bz) + hw }, 2.0);
    }
  }
  const isUnderElevatedDeck = (obb) => {
    if (elevatedRoadGrid.size === 0) return false;
    const r = obb.ring;
    const pts = [[obb.cx, obb.cz], r[0], r[1], r[2], r[3]];
    for (let pi = 0; pi < pts.length; pi++) {
      const px = pts[pi][0], pz = pts[pi][1];
      const arr = elevatedRoadGrid.get(ik(Math.floor(px / CS), Math.floor(pz / CS)));
      if (!arr) continue;
      for (let i = 0; i < arr.length; i++) {
        const s = arr[i];
        if (distPtSegSq(px, pz, s.ax, s.az, s.bx, s.bz) < s.hw * s.hw) return true;
      }
    }
    return false;
  };

  // Fallback raw road grid when roadIntel is absent (e.g., isolated unit tests)
  const rawRoadGrid = new Map();
  if (!roadIntel) {
    for (const rd of (REC.r || [])) {
      if (!rd?.p || rd.p.length < 4 || rd.br || rd.tu || rd.tn || rd.underpass || Math.abs(rd.y || 0) > 0.5) continue;
      const hw = Math.max(1.5, (Number(rd.w) > 0 ? Number(rd.w) : 5.5) * 0.5);
      for (let i = 0; i + 3 < rd.p.length; i += 2) {
        const ax = rd.p[i] * Qd, az = rd.p[i + 1] * Qd, bx = rd.p[i + 2] * Qd, bz = rd.p[i + 3] * Qd;
        insertBox(rawRoadGrid, { ax, az, bx, bz, hw, x0: Math.min(ax, bx) - hw, x1: Math.max(ax, bx) + hw, z0: Math.min(az, bz) - hw, z1: Math.max(az, bz) + hw }, 4.0);
      }
    }
  }

  const inParkOrWater = (x, z, pad) => {
    if (hiBox && x + pad >= hiBox.x0 && x - pad <= hiBox.x1 && z + pad >= hiBox.z0 && z - pad <= hiBox.z1) {
      if (pointInRing(x, z, hiRing)) return true;
      for (let k = 0; k < hiRing.length; k++) {
        const a = hiRing[k], b = hiRing[(k + 1) % hiRing.length];
        if (distPtSegSq(x, z, a[0], a[1], b[0], b[1]) < (pad + 4.5) * (pad + 4.5)) return true;
      }
    }
    const k = ik(Math.floor(x / CS), Math.floor(z / CS));
    const pArr = parkGrid.get(k);
    if (pArr) {
      for (let i = 0; i < pArr.length; i++) {
        const p = pArr[i];
        if (x + pad < p.x0 || x - pad > p.x1 || z + pad < p.z0 || z - pad > p.z1) continue;
        if (pointInRing(x, z, p.ring)) return true;
        for (let j = 0; j < p.ring.length; j++) {
          const a = p.ring[j], b = p.ring[(j + 1) % p.ring.length];
          if (distPtSegSq(x, z, a[0], a[1], b[0], b[1]) < pad * pad) return true;
        }
      }
    }
    const wArr = waterPolyGrid.get(k);
    if (wArr) {
      for (let i = 0; i < wArr.length; i++) {
        const w = wArr[i];
        if (x + pad < w.x0 || x - pad > w.x1 || z + pad < w.z0 || z - pad > w.z1) continue;
        if (pointInRing(x, z, w.ring)) return true;
        for (let j = 0; j < w.ring.length; j++) {
          const a = w.ring[j], b = w.ring[(j + 1) % w.ring.length];
          if (distPtSegSq(x, z, a[0], a[1], b[0], b[1]) < (pad + 2.0) * (pad + 2.0)) return true;
        }
      }
    }
    const wsArr = waterSegGrid.get(k);
    if (wsArr) {
      for (let i = 0; i < wsArr.length; i++) {
        const s = wsArr[i];
        const lim = s.hw + pad;
        if (distPtSegSq(x, z, s.ax, s.az, s.bx, s.bz) < lim * lim) return true;
      }
    }
    return false;
  };

  const isNearRail = (x, z, pad) => {
    const arr = railGrid.get(ik(Math.floor(x / CS), Math.floor(z / CS)));
    if (!arr) return false;
    const p2 = pad * pad;
    for (let i = 0; i < arr.length; i++) {
      const s = arr[i];
      if (distPtSegSq(x, z, s.ax, s.az, s.bx, s.bz) < p2) return true;
    }
    return false;
  };

  const inSterileRect = (x, z, pad) => {
    const rects = ctx?.CUSTOM_STERILE_RECTS;
    if (!Array.isArray(rects) || !rects.length) return false;
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      if (!r) continue;
      if (Array.isArray(r) && r.length >= 4) {
        if (x + pad >= r[0] && x - pad <= r[2] && z + pad >= r[1] && z - pad <= r[3]) return true;
      } else if (Number.isFinite(r.cx)) {
        if (Math.abs(x - r.cx) < (r.hx || 10) + pad && Math.abs(z - r.cz) < (r.hz || 10) + pad) return true;
      }
    }
    return false;
  };

  const isPointRoadClear = (px, pz, pad) => {
    if (roadIntel) {
      if (roadIntel.isOnGroundCarriageway(px, pz, pad)) return false;
      return true;
    }
    if (roadNear && roadNear(px, pz, pad + 2) < pad) return false;
    const arr = rawRoadGrid.get(ik(Math.floor(px / CS), Math.floor(pz / CS)));
    if (arr) {
      for (let i = 0; i < arr.length; i++) {
        const s = arr[i];
        const lim = s.hw + pad;
        if (distPtSegSq(px, pz, s.ax, s.az, s.bx, s.bz) < lim * lim) return false;
      }
    }
    return true;
  };

  // Strict 13-Point Road Clearance Check (4 corners + 4 mid-edges + center + 4 edge quarters -> 0% curved-road overlap!)
  const isObbRoadClear = (obb, pad) => {
    const r = obb.ring;
    const pts = [
      [obb.cx, obb.cz],
      r[0], r[1], r[2], r[3],
      [(r[0][0] + r[1][0]) * 0.5, (r[0][1] + r[1][1]) * 0.5],
      [(r[1][0] + r[2][0]) * 0.5, (r[1][1] + r[2][1]) * 0.5],
      [(r[2][0] + r[3][0]) * 0.5, (r[2][1] + r[3][1]) * 0.5],
      [(r[3][0] + r[0][0]) * 0.5, (r[3][1] + r[0][1]) * 0.5],
      [r[0][0] * 0.75 + r[1][0] * 0.25, r[0][1] * 0.75 + r[1][1] * 0.25],
      [r[0][0] * 0.25 + r[1][0] * 0.75, r[0][1] * 0.25 + r[1][1] * 0.75],
      [r[2][0] * 0.75 + r[3][0] * 0.25, r[2][1] * 0.75 + r[3][1] * 0.25],
      [r[2][0] * 0.25 + r[3][0] * 0.75, r[2][1] * 0.25 + r[3][1] * 0.75],
    ];
    for (let i = 0; i < pts.length; i++) {
      if (!isPointRoadClear(pts[i][0], pts[i][1], pad)) return false;
    }
    return true;
  };

  const hitsRestrictedCompound = (obb, pad = 2.5) => {
    if (queryRestrictedCompound(obb.cx, obb.cz, null, true)) return true;
    const hw = obb.hw + pad, hd = obb.hd + pad;
    const ux = obb.ux * hw, uz = obb.uz * hw;
    const vx = obb.vx * hd, vz = obb.vz * hd;
    if (queryRestrictedCompound(obb.cx + ux + vx, obb.cz + uz + vz, null, true)) return true;
    if (queryRestrictedCompound(obb.cx - ux + vx, obb.cz - uz + vz, null, true)) return true;
    if (queryRestrictedCompound(obb.cx + ux - vx, obb.cz + uz - vz, null, true)) return true;
    if (queryRestrictedCompound(obb.cx - ux - vx, obb.cz - uz - vz, null, true)) return true;
    return false;
  };

  const hasPurgedEvidenceAt = (x, z) => queryEvidence(x, z).count >= 1;
  const minX = slab[0] + 60, minZ = slab[1] + 60, maxX = slab[2] - 60, maxZ = slab[3] - 60;
  const isLotValid = (obb, roadPad, lotGap, owner = null) => {
    if (obb.cx < minX || obb.cx > maxX || obb.cz < minZ || obb.cz > maxZ) return false;
    const rad = Math.max(obb.hw, obb.hd);
    if (inSuperblockCompound(obb.cx, obb.cz, rad + 1.0)) return false;
    if (hitsRestrictedCompound(obb, 2.5)) return false;
    if (purgedEvidence.length > 0 && !hasPurgedEvidenceAt(obb.cx, obb.cz)) return false;
    if (isInsideRoundabout(obb.cx, obb.cz, motorRoundabouts, rad + 1.5)) return false;
    if (inSterileRect(obb.cx, obb.cz, rad + 0.8)) return false;
    if (inParkOrWater(obb.cx, obb.cz, rad + 1.2)) return false;
    if (isNearRail(obb.cx, obb.cz, opts.MIN_RAIL_GAP_M + rad * 0.5)) return false;
    if (isUnderElevatedDeck(obb)) return false;
    if (!isObbRoadClear(obb, roadPad)) return false;
    if (hitsKeptBuilding(obb, opts.MIN_KEPT_BLDG_GAP_M)) return false;
    if (hitsSiblingLot(obb, lotGap, owner)) return false;
    return true;
  };

  // 3) Collect & sort eligible ground roads (using exact filleted polylines when provided!) + detect road intersections
  const filletedById = new Map();
  if (Array.isArray(filletedRoads)) {
    for (let i = 0; i < filletedRoads.length; i++) {
      const fr = filletedRoads[i];
      if (fr?.r?.id && fr?.pl?.p?.length >= 2 && !fr.r.y && !fr.r.underpass) {
        filletedById.set(fr.r.id, fr.pl.p);
      }
    }
  }
  const eligibleRoads = [];
  const nodeArms = new Map();
  const nk = (x, z) => `${Math.round(x * 0.5)},${Math.round(z * 0.5)}`;

  for (const rd of (REC.r || [])) {
    if (!rd || !rd.p || rd.p.length < 4) continue;
    if (rd.br || rd.tu || rd.tn || rd.underpass || rd.psg || Number(rd.ly || rd.layer || 0) !== 0 || Math.abs(rd.y || 0) > 0.5) continue;
    const cls = String(rd.c || '').toLowerCase();
    const rank = ROAD_RANK[cls];
    if (!rank || roundaboutIds.has(rd.id)) continue;
    if (rd.n && SUPERBLOCK_ROAD_RE.test(rd.n)) continue;
    const roadW = Number(rd.w) > 0 ? Number(rd.w) : (cls === 'living_street' ? 2.4 : 5.5);
    const hasSw = SIDEWALK_ROAD_SET.has(cls);
    const isTightGang = (cls === 'living_street' && roadW <= 2.4) || (cls === 'service' && roadW <= 3.6);
    // Give every building asset real Jakarta frontage breathing room behind the 3D sidewalk (2.10 m) or local road shoulder/kerb!
    const swOffset = hasSw ? 2.35 : (isTightGang ? 0.36 : 0.85);
    const hw = isTightGang ? Math.max(0.95, roadW * 0.5) : Math.max(1.45, roadW * 0.5);
    const roadClass = (cls === 'primary' || cls === 'trunk') ? 4 : cls === 'secondary' ? 3 : cls === 'tertiary' ? 2 : 1;
    const fPts = filletedById.get(rd.id) || null;
    let pts;
    if (fPts && fPts.length >= 2) {
      pts = fPts;
    } else {
      pts = [];
      for (let i = 0; i + 1 < rd.p.length; i += 2) pts.push([rd.p[i] * Qd, rd.p[i + 1] * Qd]);
    }
    if (cls === 'service') {
      let sLen = 0;
      for (let i = 1; i < pts.length; i++) sLen += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (sLen < 18.0) continue; // Skip short parking stubs & driveways; keep real komplek/gang/kawasan streets!
    }
    const midPt = pts[pts.length >> 1] || pts[0];
    const centerDist = Math.hypot(midPt[0], midPt[1]);
    const entry = { rd, cls, rank, roadW, hw, swOffset, roadClass, pts, centerDist, isTightGang };
    eligibleRoads.push(entry);

    // Record road arm endpoints into node graph for corner detection
    const nPts = pts.length;
    if (nPts >= 2) {
      const registerEnd = (ix, iy, nx, ny) => {
        const dx = nx - ix, dz = ny - iy, len = Math.hypot(dx, dz);
        if (len < 3.0) return;
        const key = nk(ix, iy);
        let arr = nodeArms.get(key);
        if (!arr) { arr = []; nodeArms.set(key, arr); }
        arr.push({ entry, x: ix, z: iy, tx: dx / len, tz: dz / len, ang: Math.atan2(dz, dx) });
      };
      registerEnd(pts[0][0], pts[0][1], pts[1][0], pts[1][1]);
      registerEnd(pts[nPts - 1][0], pts[nPts - 1][1], pts[nPts - 2][0], pts[nPts - 2][1]);
    }
  }
  // Interleave districts. A hard lot cap used to cut off entire outer rings.
  // Within each 600 m cell the principal streets get first claim on frontage.
  eligibleRoads.sort((a, b) =>
    (a.rank - b.rank)
    || (Math.round(a.centerDist) - Math.round(b.centerDist))
    || (a.rd.id < b.rd.id ? -1 : a.rd.id > b.rd.id ? 1 : 0));
  const cellVisits = new Map();
  for (const road of eligibleRoads) {
    const [x,z] = road.pts[road.pts.length>>1];
    const cell=ik(Math.floor(x/600),Math.floor(z/600));
    road.turn=cellVisits.get(cell) || 0;
    cellVisits.set(cell,road.turn+1);
  }
  eligibleRoads.sort((a,b)=>a.turn-b.turn);

  const lots = [];
  const blocks = { market: 0, mixed: 0, homes: 0, parcels: 0, links: 0 };
  const byZone = { 'C-ruko': 0, 'C-mid': 0, 'R-apt': 0, 'R-villa': 0, 'R-med': 0, 'R-low': 0, 'Civic': 0, 'Park': 0 };
  const byAsset = Object.create(null);
  const byDistrict = Object.create(null);
  let cornerCount = 0, row2Count = 0, pocketCount = 0, compactCount = 0, brandedCount = 0;

  // Spatial spacing grid for official franchise brands (prevents 2 Indomarets/Alfamarts/Banks clumping side-by-side!)
  const BRAND_CS = 64;
  const brandGrid = new Map();
  const canPlaceBrand = (cx, cz, cat) => {
    const minDist = BRAND_MIN_DIST[cat] || 80;
    const minD2 = minDist * minDist;
    const gx = Math.floor(cx / BRAND_CS), gz = Math.floor(cz / BRAND_CS);
    const rCells = Math.ceil(minDist / BRAND_CS);
    for (let dx = -rCells; dx <= rCells; dx++) {
      for (let dz = -rCells; dz <= rCells; dz++) {
        const arr = brandGrid.get(ik(gx + dx, gz + dz));
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const b = arr[i];
          if (b.cat !== cat) continue;
          const ex = b.cx - cx, ez = b.cz - cz;
          if (ex * ex + ez * ez < minD2) return false;
        }
      }
    }
    return true;
  };
  const recordBrand = (cx, cz, cat) => {
    const k = ik(Math.floor(cx / BRAND_CS), Math.floor(cz / BRAND_CS));
    let arr = brandGrid.get(k);
    if (!arr) { arr = []; brandGrid.set(k, arr); }
    arr.push({ cx, cz, cat });
  };

  const commitLot = (obb, assetId, roadId, roadClass, isCorner, roadName = '') => {
    const spec = LOT_ASSET_SPECS[assetId];
    const hW = hash01(obb.cx * 0.17, obb.cz * 0.23, 3);
    const hR = hash01(obb.cx * 0.29, obb.cz * 0.11, 7);
    const hBr = hash01(obb.cx * 0.19, obb.cz * 0.31, 13);
    const doorX = obb.cx + obb.vx * (obb.hd - 0.1);
    const doorZ = obb.cz + obb.vz * (obb.hd - 0.1);
    const outX = obb.cx + obb.vx * (obb.hd + 1.1);
    const outZ = obb.cz + obb.vz * (obb.hd + 1.1);
    let brandSlot = -1;
    let brandName = spec.label || '';
    let brandCat = spec.brandCat || '';
    let sign = null;
    if (Array.isArray(spec.brandSlots) && spec.brandSlots.length > 0) {
      const picked = spec.brandSlots[Math.floor(hBr * spec.brandSlots.length) % spec.brandSlots.length];
      brandSlot = picked.slot;
      brandName = picked.name;
      sign = spec.sign || null;
      brandedCount++;
    }
    // Always record spatial spacing for ANY brandCat (minimarket, cafe, pharmacy, bank, rm_padang, bengkel, musholla)!
    if (brandCat) recordBrand(obb.cx, obb.cz, brandCat);
    const district = resolveJakartaDistrict(obb.cx, obb.cz, 'mixed');
    byDistrict[district] = (byDistrict[district] || 0) + 1;
    const lot = {
      id: `zlot_${lots.length}`,
      assetId,
      zone: spec.zone,
      district,
      isCorner,
      cx: +obb.cx.toFixed(2),
      cz: +obb.cz.toFixed(2),
      yaw: +obb.yaw.toFixed(4),
      lotW: spec.w,
      lotD: spec.d,
      h: spec.h,
      ring: obb.ring,
      _ring: obb.ring,
      _rings: [obb.ring],
      _bb: [obb.x0, obb.z0, obb.x1, obb.z1],
      r: [obb.ring],
      // Keep official brand parcels true-to-palette (pure white multiplicative tint so Indomaret/Alfamart/FamilyMart/Lawson colors stay crisp!)
      wallTint: brandSlot >= 0 ? 0xffffff : WALL_TINTS[Math.floor(hW * WALL_TINTS.length)],
      roofTint: brandSlot >= 0 ? 0xffffff : ROOF_TINTS[Math.floor(hR * ROOF_TINTS.length)],
      metalTint: brandSlot >= 0 ? 0xffffff : METAL_TINTS[Math.floor(hR * METAL_TINTS.length)],
      brandSlot,
      brandName,
      brandCat,
      sign,
      roadId,
      roadClass,
      roadName,
      doorX: +doorX.toFixed(2),
      doorZ: +doorZ.toFixed(2),
      outX: +outX.toFixed(2),
      outZ: +outZ.toFixed(2),
      provenance: 'simulated',
    };
    const frontage=spec.retail??spec.infill;
    if(frontage){
      lot.typology=frontage.profile??frontage.use;
      lot.fixture=frontage.fixture??frontage.use;
      if(frontage.outdoor)lot.outdoor=frontage.outdoor;
      if(frontage.profile==='apartments'){
        lot.residentialFloors=frontage.floors-1;
        lot.outdoor='balcony';
      }
      if(!brandName && frontage.use!=='home')lot.brandName={soto:'Warung Soto',mie:'Bakmi',kopi:'Kedai Kopi',buah:'Toko Buah'}[frontage.use];
    }
    if (spec.front || frontage) {
      lot.thresholdZ=spec.d/2-(frontage?.setback??spec.front);
      const landing=lot.thresholdZ+0.74;
      lot.doorX=lot.cx+Math.sin(lot.yaw)*landing;
      lot.doorZ=lot.cz+Math.cos(lot.yaw)*landing;
    }
    lots.push(lot);
    byZone[spec.zone] = (byZone[spec.zone] || 0) + 1;
    byAsset[assetId] = (byAsset[assetId] || 0) + 1;
    if (isCorner) cornerCount++;
    obb.owner = lot;
    insertBox(lotGrid, obb, 0);
    return lot;
  };

  const row1Cap = opts.MAX_LOTS;

  // 4) PASS 1A — Corner-First Lot Placement at Real Road Intersections (2-Facade Hook Buildings!)
  for (const arms of nodeArms.values()) {
    if (lots.length >= row1Cap) break;
    if (arms.length < 3) continue;
    arms.sort((a, b) => a.ang - b.ang);
    for (let i = 0; i < arms.length && lots.length < row1Cap; i++) {
      const a0 = arms[i], a1 = arms[(i + 1) % arms.length];
      let dAng = a1.ang - a0.ang;
      if (dAng <= 0) dAng += Math.PI * 2;
      // Only crisp urban corners between 55° and 130°
      if (dAng < 0.95 || dAng > 2.28) continue;

      // With arms sorted CCW by ang = atan2(dz, dx), choosing prim = a0 and sec = a1 guarantees
      // side = -1 -> local +Z faces prim street AND local +X faces sec street (0% mirrored corner facades!).
      const prim = a0;
      const sec = a1;
      const primEdge = prim.entry;
      const secEdge = sec.entry;
      const topRoadClass = Math.max(primEdge.roadClass, secEdge.roadClass);

      // Inward normal of prim pointing into the wedge toward sec
      const nx0 = prim.tz, nz0 = -prim.tx;
      const side = (nx0 * sec.tx + nz0 * sec.tz) >= 0 ? 1 : -1;
      const inX = nx0 * side, inZ = nz0 * side; // points from street into corner block
      const fx = -inX, fz = -inZ;               // outward front normal facing prim street!

      // Strict Replacement-Only Guard: ONLY place a corner lot where purged generic OSM buildings actually stood!
      const probeX = prim.x + prim.tx * 12 + inX * 10;
      const probeZ = prim.z + prim.tz * 12 + inZ * 10;
      const rdtrC = rdtrLookup(probeX, probeZ);
      if (rdtrC.blocked) continue;
      const ev = queryEvidence(probeX, probeZ);
      if (ev.count < 2) continue;
      const zLabel = zoneAt ? zoneAt(probeX, probeZ) : 'mixed';
      if (zLabel === 'park') continue;

      const isCommCorner = topRoadClass >= 3 || rdtrC.cls === RDTR_CLS.K_COMM || rdtrC.cls === RDTR_CLS.C_MIXED || (topRoadClass === 2 && (ev.ruko > 0 || zLabel === 'ruko' || zLabel === 'cbd'));
      const pool = isCommCorner ? POOLS['C-corner'] : POOLS['R-corner'];
      const hC = hash01(probeX * 0.13, probeZ * 0.19, i);
      const primaryAsset = pool[Math.floor(hC * pool.length)];
      const cornerCandidates = isCommCorner
        ? [primaryAsset, 'ruko_minimarket_8x10']
        : [primaryAsset, 'corner_house_compact_7x8'];

      const rPad = primEdge.roadClass >= 3 ? opts.MIN_ROAD_CLEAR_ARTERIAL_M : opts.MIN_ROAD_CLEAR_LOCAL_M;
      for (let ci = 0; ci < cornerCandidates.length; ci++) {
        const assetId = cornerCandidates[ci];
        const spec = LOT_ASSET_SPECS[assetId];
        // Position corner lot cleanly behind BOTH intersecting sidewalks with generous frontage space!
        const sAlong = secEdge.hw + secEdge.swOffset + spec.w * 0.5 + (ci === 0 ? 2.1 : 1.4);
        const dIn = primEdge.hw + primEdge.swOffset + spec.d * 0.5 + 0.85;
        const cx = prim.x + prim.tx * sAlong + inX * dIn;
        const cz = prim.z + prim.tz * sAlong + inZ * dIn;
        const obb = makeLotObb(cx, cz, prim.tx, prim.tz, fx, fz, spec.w * 0.5, spec.d * 0.5);
        if (!isLotValid(obb, rPad, opts.MIN_LOT_GAP_M)) continue;
        commitLot(obb, assetId, primEdge.rd.id, primEdge.roadClass, true, primEdge.rd.n || '');
        if (ci > 0) compactCount++;
        break;
      }
    }
  }

  // 5) PASS 1B — Continuous Arc-Length Polyline Street & Gang Zoning Walker (handles multi-vertex curved gangs with 0 skipped micro-segments!)
  const pickDistinct = (pool, h, lastId) => {
    const idx = Math.floor(h * pool.length) % pool.length;
    if (pool.length > 1 && pool[idx] === lastId) return pool[(idx + 1) % pool.length];
    return pool[idx];
  };

  for (let ri = 0; ri < eligibleRoads.length && lots.length < row1Cap; ri++) {
    const { rd, cls, roadW, hw, swOffset, roadClass, pts, isTightGang } = eligibleRoads[ri];
    if (pts.length < 2) continue;
    // Build cumulative arc-length table across ALL polyline vertices so curved gangs walk seamlessly!
    const cum = new Float64Array(pts.length);
    for (let i = 1; i < pts.length; i++) {
      cum[i] = cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    }
    const totalLen = cum[pts.length - 1];
    if (totalLen < 6.0) continue;

    const rPad = roadClass >= 3
      ? opts.MIN_ROAD_CLEAR_ARTERIAL_M
      : (isTightGang ? opts.MIN_ROAD_CLEAR_GANG_M : opts.MIN_ROAD_CLEAR_LOCAL_M);
    const isNarrowGang = cls === 'living_street' || (cls === 'service' && roadW <= 4.0) || roadW <= 3.6;
    const endTrim = isNarrowGang ? 1.8 : 3.0;

    for (const side of [-1, 1]) {
      let s = endTrim;
      let slotIdx = 0;
      let lastAssetId = '';
      let previousWidth = 0;
      let previousBlock = null;
      while (s <= totalLen - endTrim && lots.length < row1Cap) {
        const pt = samplePolylineAt(pts, cum, s);
        const px = pt[0], pz = pt[1];
        if (px < minX || px > maxX || pz < minZ || pz > maxZ) { s += 8.0; continue; }

        // Smooth 5 m chord tangent so multi-vertex curved gangs align cleanly without micro-kink jitter!
        const pPrev = samplePolylineAt(pts, cum, Math.max(0, s - 2.5));
        const pNext = samplePolylineAt(pts, cum, Math.min(totalLen, s + 2.5));
        const tdx = pNext[0] - pPrev[0], tdz = pNext[1] - pPrev[1];
        const tLen = Math.hypot(tdx, tdz);
        if (tLen < 0.25) { s += 3.5; continue; }
        const tx = tdx / tLen, tz = tdz / tLen;
        const inX = tz * side, inZ = -tx * side;
        const fx = -inX, fz = -inZ; // outward front normal toward street

        const probeX = px + inX * (hw + swOffset + 5.0);
        const probeZ = pz + inZ * (hw + swOffset + 5.0);
        const rdtr = rdtrLookup(probeX, probeZ);
        if (rdtr.blocked) { s += 8.0; continue; }
        const ev = queryEvidence(probeX, probeZ);
        if (ev.count < 1) { s += 6.0; continue; }
        const zLabel = zoneAt ? zoneAt(probeX, probeZ) : 'mixed';
        if (zLabel === 'park') { s += 8.5; continue; }

        const hA = hash01(px * 0.13 + slotIdx * 0.71, pz * 0.17 - slotIdx * 0.37, side + 1);
        const hB = hash01(px * 0.23 - slotIdx * 0.43, pz * 0.11 + slotIdx * 0.61, side + 3);
        const hC = hash01(px * 0.31 + slotIdx * 0.29, pz * 0.29 + slotIdx * 0.53, side + 7);
        const hD = hash01(px * 0.07 + slotIdx * 0.19, pz * 0.09 + slotIdx * 0.41, side + 11);
        const segHash = hash01(Math.floor(px / 48) * 1.13, Math.floor(pz / 48) * 1.37, side + 5);
        const remSeg = totalLen - s;

        const district = resolveJakartaDistrict(probeX, probeZ, zLabel);
        const isEliteDist = district === 'menteng_elite' || district === 'kebayoran_elite' || district === 'patra_kuningan';
        const isCulinaryDist = district === 'cikini_sabang' || district === 'kebayoran_senopati' || district === 'benhil_setiabudi';
        const isHeritageDist = district === 'pasar_baru_senen' || district === 'cikini_sabang';
        const isDenseMixedDist = district === 'tanah_abang_kampung' || district === 'pasar_baru_senen' || district === 'tomang_kemanggisan' || district === 'benhil_setiabudi';
        const isCbdDist = district === 'cbd_core';

        const rdtrIsComm = rdtr.cls === RDTR_CLS.K_COMM || rdtr.cls === RDTR_CLS.C_MIXED;
        const rdtrIsHighRes = rdtr.cls === RDTR_CLS.R_HIGH || (rdtr.cls === RDTR_CLS.R_MID && rdtr.kb >= 4);
        const mainStreet=roadClass>=3 || (roadClass===2 && roadW>=6) || (!isNarrowGang && /^jalan raya\b/i.test(rd.n||''));
        const isRuko = mainStreet || (rdtrIsComm && !isNarrowGang) || (isCbdDist && !isNarrowGang) || (roadClass === 2 && (ev.ruko > 0 || zLabel === 'ruko' || zLabel === 'cbd' || segHash < 0.56));
        const isVilla = !isRuko && isEliteDist && !isNarrowGang && !rdtrIsHighRes;
        const isMed = !isRuko && !isVilla && (rdtrIsHighRes || rdtr.cls === RDTR_CLS.R_MID || roadClass === 2 || isCulinaryDist || segHash >= 0.36);

        const compactHouse = pickDistinct(POOLS['R-compact'], hC, lastAssetId);
        const gangHouse = pickDistinct(POOLS['R-gang'],hA,lastAssetId);
        const shop = pickDistinct(POOLS['small-shops'],hB,lastAssetId);
        const kost = pickDistinct(POOLS['small-kost'],hC,lastAssetId);
        const walkUp = pickDistinct(POOLS['walk-ups'],hA,lastAssetId);
        const residentialMix = zLabel!=='cbd' && (ev.med+ev.low>ev.ruko || isDenseMixedDist);
        const food = isCulinaryDist || segHash<0.34;
        const aptPick = pickDistinct(POOLS['R-apt'], hB, lastAssetId);
        const widePickRes = pickDistinct(POOLS['R-wide'], hB, lastAssetId);
        const medPick = pickDistinct(POOLS['R-med'], hA, lastAssetId);
        const lowPick = pickDistinct(POOLS['R-low'], hA, lastAssetId);
        const streetMixPick = pickDistinct(isCulinaryDist ? POOLS['ID-culinary'] : POOLS['ID-street-mix'], hC, lastAssetId);
        const miniPick = pickDistinct(POOLS['C-brand-mini'], hC, lastAssetId);

        let candidates;
        if (isRuko) {
          // Commercial & CBD corridors: standalone Indomaret Point / Alfamart / Alfamidi / FamilyMart / Lawson, Cafe, RM Padang, Warteg, Apotek K-24, Bank KCP, Heritage & Modern Rukos, 4-6lt Offices!
          const brandPick = pickDistinct(POOLS['C-brand-all'], hC, lastAssetId);
          const tryBrand = remSeg >= 10.5 && hD < 0.54;
          const preferWide = remSeg >= 14.5 && ((slotIdx % 2 === 0) || hA < 0.58);
          const widePick = pickDistinct(POOLS['C-ruko-wide'], hB, lastAssetId);
          const singlePick = isHeritageDist && hB < 0.45 ? 'ruko_heritage_2lt' : pickDistinct(POOLS['C-ruko-single'], hB, lastAssetId);
          const compactRuko = hA<0.25 ? 'ruko_minimarket_8x10' : shop;
          const mixed = !mainStreet && residentialMix && hB<0.34;
          const localFood=pickDistinct(POOLS['ID-culinary'],hA,lastAssetId);
          const strip=pickDistinct(STRIP_IDS,hash01(px,pz,147),lastAssetId);
          candidates = [
            ...(mainStreet && (isCbdDist || rdtrIsComm || rdtrIsHighRes || ev.med>0 || zLabel==='cbd') && hD<.23 && remSeg>=13
              ? [{id:hA<.5?'apt_familymart':'apt_indomaret',gap:.36}] : []),
            ...(tryBrand ? [{ id: brandPick, gap: 0.28, compact: false }] : []),
            ...(hD<.72 ? [{id:strip,gap:.22}] : []),
            ...(mainStreet && hB<.46 ? [{id:localFood,gap:.24}] : []),
            ...(mixed ? [{id:hC<0.35 ? walkUp : hC<0.7 ? 'rumah_warung_2lt' : medPick,gap:0.28}] : []),
            ...(food && hB>0.5 ? [{id:streetMixPick,gap:0.24}] : []),
            ...(preferWide ? [{ id: widePick, gap: 0.26, compact: false }] : []),
            ...(hA<0.4 ? [{id:'ruko_double_3lt',gap:0.22}] : []),
            { id: singlePick, gap: 0.18, compact: false },
            ...(mixed ? [{id:kost,gap:0.20,compact:true}] : []),
            { id: compactRuko, gap: 0.16, compact: true },
          ];
        } else if (isVilla) {
          // Menteng / Kebayoran Baru / Patra Kuningan: grand villas, wide L-shape/backyard estates, boutique cafes & heritage rukos (ZERO tiny kampung spam!)
          const tryBoutique = remSeg >= 11.0 && hD < 0.18;
          candidates = [
            ...(tryBoutique ? [{ id: hC < 0.55 ? 'cafe_kopi_tropis' : 'ruko_heritage_2lt', gap: 0.42, compact: false }] : []),
            { id: pickDistinct(POOLS['R-villa'], hB, lastAssetId), gap: 0.65, compact: false },
            { id: widePickRes, gap: 0.42, compact: false },
            { id: medPick, gap: 0.34, compact: false },
            { id: compactHouse, gap: 0.24, compact: true },
          ];
        } else if (isNarrowGang) {
          // Curved urban streets & gangs (Cideng Tarakan, Tanah Abang, Petojo, Slipi, Pasar Baru):
          // Authentic Indonesian mixed-use fabric (~42% Warteg, RM Padang, Rumah+Warung, Warkop, Bengkel, Musholla, Kost 3lt, Ruko + wide shallow 12x9.5/14x10 houses BEFORE compact fallback!)
          const tryMusholla = isDenseMixedDist && hD < 0.06;
          const tryMixedUse = hD < 0.44;
          const tryWideShallow = remSeg >= 11.5 && hA < 0.62;
          candidates = [
            ...(tryMusholla ? [{ id: 'musholla_kampung', gap: 0.30, compact: false }] : []),
            ...(tryMixedUse ? [{ id: streetMixPick, gap: 0.22, compact: false }, { id: 'warteg_bahari_2lt', gap: 0.20, compact: false }, { id: 'rumah_warung_2lt', gap: 0.20, compact: false }] : []),
            ...(tryWideShallow ? [{ id: widePickRes, gap: 0.24, compact: false }] : []),
            { id: hA < 0.50 ? 'house_tropis_wide_12x9' : 'house_modern_lshape_14x10', gap: 0.24, compact: false },
            { id: hA < 0.50 ? lowPick : medPick, gap: 0.22, compact: false },
            { id: tryMixedUse ? shop : hB<0.32 ? kost : compactHouse, gap: 0.18, compact: true },
            { id: compactHouse, gap: 0.18, compact: true },
            { id: gangHouse, gap: 0.16, compact: true },
          ];
        } else if (isMed) {
          // Collector & mixed Jakarta avenues (Cikini/Sabang, Benhil, Slipi, Cideng, Senen):
          // Standalone minimarkets/cafes/apotek (22%), Indonesian street mix: Warteg/RM Padang/Bengkel/Heritage Ruko/Kost 3lt (32%), 4-6lt apartments (20%), wide full-detail houses (26%)!
          const tryMusholla = hD < 0.05;
          const tryBrand = !tryMusholla && remSeg >= 11.5 && hD < 0.24;
          const tryStreetMix = !tryMusholla && !tryBrand && hD < 0.56;
          const useApt = !tryMusholla && !tryBrand && !tryStreetMix && remSeg >= 11.5 && (hA < 0.40 || roadClass === 2);
          const pharmacy = hC < 0.4 ? 'apotek_klinik_2lt' : hC < 0.7 ? 'apotek_kimia_farma' : 'toko_watsons';
          const brandPick = hB < 0.58 ? miniPick : (hB < 0.80 ? 'cafe_kopi_tropis' : (hB < 0.92 ? pharmacy : 'bank_kcp_3lt'));
          candidates = [
            ...(tryMusholla ? [{ id: 'musholla_kampung', gap: 0.34, compact: false }] : []),
            ...(tryBrand ? [{ id: brandPick, gap: 0.28, compact: false }] : []),
            ...(tryStreetMix ? [{ id: streetMixPick, gap: 0.24, compact: false }, { id: 'rm_padang_2lt', gap: 0.24, compact: false }, { id: 'warteg_bahari_2lt', gap: 0.22, compact: false }] : []),
            ...(useApt ? [{ id: aptPick, gap: 0.30, compact: false }, { id: 'kost_betawi_3lt', gap: 0.26, compact: false }] : []),
            { id: widePickRes, gap: 0.26, compact: false },
            { id: medPick, gap: 0.24, compact: false },
            { id: compactHouse, gap: 0.20, compact: true },
          ];
        } else {
          // Standard Jakarta neighborhood streets: mix standalone neighborhood minimarkets (12%), Warteg/Rumah+Warung/Warkop/Bengkel/Musholla/Kost 3lt (36%), wide detailed houses (52%)!
          const tryMusholla = hD < 0.05;
          const tryMini = !tryMusholla && remSeg >= 11.5 && hD < 0.16;
          const tryMixedUse = !tryMusholla && !tryMini && hD < 0.50;
          const useKost = !tryMusholla && !tryMini && !tryMixedUse && remSeg >= 11.5 && hA < 0.28;
          candidates = [
            ...(tryMusholla ? [{ id: 'musholla_kampung', gap: 0.32, compact: false }] : []),
            ...(tryMini ? [{ id: miniPick, gap: 0.28, compact: false }] : []),
            ...(tryMixedUse ? [{ id: streetMixPick, gap: 0.24, compact: false }, { id: 'rumah_warung_2lt', gap: 0.22, compact: false }, { id: 'warung_warkop_1lt', gap: 0.20, compact: false }] : []),
            ...(useKost ? [{ id: hB < 0.55 ? 'kost_betawi_3lt' : 'apt_kost_eksklusif_4lt', gap: 0.28, compact: false }] : []),
            { id: widePickRes, gap: 0.26, compact: false },
            { id: lowPick, gap: 0.24, compact: false },
            { id: medPick, gap: 0.24, compact: false },
            { id: compactHouse, gap: 0.20, compact: true },
          ];
        }

        // Data-driven Civic, Public Facility & Boutique Commercial priority (OSM building tags + official DKI RDTR sub-zones!)
        // Placed at real coordinates using our unique landmark-grade modular kits (ZERO primitive OSM boxes).
        const civicLead = [];
        if (ev.school > 0 || rdtr.cls === RDTR_CLS.S_EDU) civicLead.push({ id: 'sekolah_jakarta_2lt', gap: 0.45, compact: false });
        if (ev.church > 0) {
          civicLead.push({ id: 'gereja_tropis_jakarta', gap: 0.42, compact: false });
        } else if (ev.mosque > 0 || rdtr.cls === RDTR_CLS.S_WORSHIP) {
          if (ev.mosque === 0 && hC < 0.22) civicLead.push({ id: 'gereja_tropis_jakarta', gap: 0.42, compact: false });
          civicLead.push({ id: 'masjid_jami_jakarta', gap: 0.42, compact: false });
          civicLead.push({ id: 'musholla_kampung', gap: 0.30, compact: false });
        }
        if (ev.health > 0 || rdtr.cls === RDTR_CLS.S_HEALTH) {
          civicLead.push({ id: 'klinik_puskesmas_2lt', gap: 0.42, compact: false });
          civicLead.push({ id: 'apotek_klinik_2lt', gap: 0.28, compact: false });
        }
        if (ev.gov > 0 || rdtr.cls === RDTR_CLS.P_GOV) {
          civicLead.push({ id: 'kantor_kelurahan_2lt', gap: 0.42, compact: false });
          if (rdtr.kb >= 5) civicLead.push({ id: 'office_midrise_5lt', gap: 0.35, compact: false });
        }
        if (ev.market > 0 || rdtr.cls === RDTR_CLS.S_PUBLIC) civicLead.push({ id: 'pasar_tradisional_los', gap: 0.36, compact: false });
        if (ev.hotel > 0 || (rdtrIsComm && rdtr.kb >= 6 && hD < 0.14)) civicLead.push({ id: 'hotel_butik_4lt', gap: 0.38, compact: false });
        if (rdtrIsComm && remSeg >= 18.0 && !isNarrowGang) {
          if (hD < 0.08) civicLead.push({ id: 'parkir_terbuka_cbd', gap: 0.36, compact: false });
          else if (rdtr.kb >= 4 && hD < 0.13) civicLead.push({ id: 'proyek_konstruksi_cbd', gap: 0.42, compact: false });
        } else if (!isRuko && !isVilla && !isNarrowGang && remSeg >= 18.0) {
          if (hD < 0.07) civicLead.push({ id: 'lapangan_rw_jakarta', gap: 0.45, compact: false });
          else if (hD < 0.13) civicLead.push({ id: 'rptra_jakarta', gap: 0.45, compact: false });
        }
        if (rdtrIsHighRes && !isRuko) civicLead.push({ id: aptPick, gap: 0.30, compact: false });
        if (civicLead.length > 0) candidates.unshift(...civicLead);

        // Walk-ups need a real street. Small shop and kost formats also fit
        // shallow sites where a full courtyard or parking plaza would not.
        if (!isVilla && !isNarrowGang && !isRuko && residentialMix && hD>0.72) {
          candidates.unshift({id:walkUp,gap:0.32},{id:kost,gap:0.24,compact:true});
        }
        if (!isVilla) {
          const fallback = isRuko ? [shop, !mainStreet && residentialMix ? kost : 'ruko_kios_lipit','warung_kopi_gang']
            : [hD<0.35 ? shop : hD<0.57 ? kost : gangHouse,gangHouse,'house_selasar_1lt'];
          for (const id of fallback) if (!candidates.some(c=>c.id===id))
            candidates.push({id,gap:0.18,compact:true});
        }
        // Try a shallow wide frontage and a deeper bungalow independently before subdividing.
        const compactAt = candidates.findIndex(c => c.compact);
        if (!isRuko && compactAt >= 0) {
          const alternatives = ['house_tropis_wide_12x9', 'house_modern_lshape_14x10', 'house_bungalow_1lt'];
          for (const id of alternatives) {
            if (!candidates.some(c => c.id === id)) candidates.splice(compactAt, 0, { id, gap: 0.24, compact: false });
          }
        }
        // Only flat, at-grade frontages can carry a continuous walking surface.
        // Keep the first choice of named shops and civic sites ahead of infill.
        if (!isNarrowGang && rd.id && Number(rd.y || 0) === 0 && remSeg >= 10 && hD < 0.81) {
          const family = isRuko ? 'market' : !isVilla && isMed && hB < 0.55 ? 'mixed' : 'homes';
          let layout = blockLayout(family, hC, previousBlock);
          if(layout.ids.includes('row_podium') && (roadClass<3 || !(isCbdDist || zLabel==='cbd' || ev.med>0)))
            layout=blockLayout('market',.68);
          const at = candidates.findIndex(c => !LOT_ASSET_SPECS[c.id].brandCat && !LOT_ASSET_SPECS[c.id].label);
          if (at >= 0 && lots.length + layout.ids.length <= row1Cap)
            candidates.splice(at, 0, { id: 'block', family, layout, gap: 0.28 });
        }
        // Fit small occupied frontages before giving up a gap. Keep the same
        // exclusion masks and avoid fabricating any roadless second row.
        if(!isVilla && Number(rd.y||0)===0){
          const kiosk=pickDistinct(FOOD_IDS,hB,lastAssetId);
          const small=isRuko?[kiosk,hA<.5?'kios_buah':'kios_mie']:
            [hD<.23?kiosk:hA<.4?'rumah_dak':hA<.7?'rumah_patio':'rumah_petak',hC<.5?'rumah_petak':kiosk];
          for(const id of new Set(small))candidates.push({id,gap:.18,compact:true});
        }
        let placedSpec = null;
        let placedGap = 0.24;
        const curbInset = isTightGang ? 0.24 : (swOffset >= 2.0 ? 0.90 : 0.55);
        for (let ci = 0; ci < candidates.length; ci++) {
          const cand = candidates[ci];
          if (cand.id === lastAssetId && ci < candidates.length - 1) continue;
          const spec = cand.layout || LOT_ASSET_SPECS[cand.id];
          if(mainStreet && !cand.layout && spec.zone.startsWith('R-') && !rdtrIsHighRes)continue;
          // A centre step of one previous width makes any wider neighbour overlap.
          // Re-anchor on the actual road, retaining the original sample on tight bends.
          const shift = previousWidth ? (spec.w - previousWidth) / 2 : 0;
          const next = shift && remSeg >= shift + endTrim ? samplePolylineAt(pts, cum, s + shift) : pt;
          const aligned = Math.abs((next[0] - px) * inX + (next[1] - pz) * inZ) < 0.08;
          const anchor = aligned ? next : pt;
          if (cand.layout) {
            const station = s + (anchor === pt ? 0 : shift);
            if (station < spec.w/2 + endTrim || station + spec.w/2 > totalLen - endTrim) continue;
            let straight = true;
            for (const t of [-0.5,-0.25,0.25,0.5]) {
              const q = samplePolylineAt(pts, cum, station + t*spec.w);
              if (Math.hypot(q[0]-anchor[0]-tx*t*spec.w, q[1]-anchor[1]-tz*t*spec.w) > 0.18) {
                straight = false;
                break;
              }
            }
            if (!straight) continue;
          }
          const cx = anchor[0] + inX * (hw + swOffset + spec.d * 0.5 + curbInset);
          const cz = anchor[1] + inZ * (hw + swOffset + spec.d * 0.5 + curbInset);
          if (spec.brandCat && !canPlaceBrand(cx, cz, spec.brandCat)) continue;
          const obb = makeLotObb(cx, cz, tx, tz, fx, fz, spec.w * 0.5, spec.d * 0.5);
          if (!isLotValid(obb, rPad, cand.gap)) continue;
          if((spec.retail||spec.infill) && !supportsBlock(obb))continue;
          if (cand.layout) {
            const parts = [];
            let cursor = -obb.hw;
            for (const id of spec.ids) {
              const half = LOT_ASSET_SPECS[id].w / 2;
              const child = makeLotObb(cx + obb.ux*(cursor+half), cz + obb.uz*(cursor+half),
                tx, tz, fx, fz, half, obb.hd);
              if (!isLotValid(child, rPad, cand.gap) || !supportsBlock(child) ||
                  zoneAt?.(child.cx, child.cz) === 'park') break;
              parts.push(child);
              cursor += 2*half;
            }
            if (parts.length !== spec.ids.length) continue;
            const members = parts.map((child,i) => {
              const lot = commitLot(child, spec.ids[i], rd.id, roadClass, false, rd.n || '');
              // Preserve the identical shared edge; centimetre rounding separates neighbours.
              lot.cx = child.cx; lot.cz = child.cz; lot.yaw = child.yaw;
              return lot;
            });
            connectBlock(members, `block:${rd.id}:${side}:${s.toFixed(2)}`);
            previousBlock = spec;
            blocks[cand.family]++;
            blocks.parcels += members.length;
            blocks.links += members.length - 1;
          } else {
            const placed=commitLot(obb, cand.id, rd.id, roadClass, false, rd.n || '');
            placed.alley=isNarrowGang;
          }
          if (cand.compact) compactCount++;
          lastAssetId = cand.layout ? spec.ids[spec.ids.length - 1] : cand.id;
          previousWidth = spec.w;
          placedSpec = spec;
          placedGap = cand.gap;
          if (anchor !== pt) placedGap += shift;
          break;
        }

        if (placedSpec) {
          slotIdx++;
          s += placedSpec.w + placedGap;
        } else {
          // Try fallback compact 6x6 pocket park ONLY on narrow leftover gaps along local/residential streets
          if (pocketCount < opts.MAX_POCKETS && hA < 0.14 && !isRuko) {
            const pSpec = LOT_ASSET_SPECS.pocket_park_6x6;
            const pCx = px + inX * (hw + swOffset + pSpec.d * 0.5 + curbInset + 0.08);
            const pCz = pz + inZ * (hw + swOffset + pSpec.d * 0.5 + curbInset + 0.08);
            const pObb = makeLotObb(pCx, pCz, tx, tz, fx, fz, pSpec.w * 0.5, pSpec.d * 0.5);
            if (isLotValid(pObb, rPad, 0.32)) {
              commitLot(pObb, 'pocket_park_6x6', rd.id, roadClass, false, rd.n || '');
              pocketCount++;
              lastAssetId = 'pocket_park_6x6';
              previousWidth = pSpec.w;
              s += pSpec.w + 0.6;
              continue;
            }
          }
          s += isRuko ? 1.65 : isNarrowGang ? 2.4 : 2.9;
        }
      }
    }
  }

  // Give opposing frontages one structural bay each before either can take a
  // second. Reserve only the new strip; the original street edge never moves.
  const rear = { lots: 0, addedM2: 0, byDepth: {} };
  let candidates = lots.filter(l => !l.isCorner && !l.brandCat &&
    /^(house_|ruko_|row_|townhouse_|warteg_|warung_|rumah_warung)/.test(l.assetId) &&
    !/backyard|pavilion|corner/.test(l.assetId));
  for (let pass = 0; pass < Math.min(2,opts.MAX_REAR_BAYS); pass++) {
    const accepted = [];
    for (const lot of candidates) {
      if(lot.typology==='tower' || (lot.typology==='betawi' && pass>0))continue;
      const c = Math.cos(lot.yaw), s = Math.sin(lot.yaw);
      const offset = lot.lotD/2 + 1.5;
      const strip = makeLotObb(lot.cx-s*offset,lot.cz-c*offset,c,-s,s,c,lot.lotW/2,1.5);
      if (hitsSiblingLot(strip,opts.MIN_LOT_GAP_M,lot) || !supportsBlock(strip) ||
          !queryEvidence(strip.cx,strip.cz).count || zoneAt?.(strip.cx,strip.cz) === 'park' ||
          !isLotValid(strip,1.5,opts.MIN_LOT_GAP_M,lot)) continue;
      strip.owner = lot;
      insertBox(lotGrid,strip,0);
      lot.cx -= s*1.5;
      lot.cz -= c*1.5;
      lot.lotD += 3;
      lot.rearDepth = (pass+1)*3;
      if (lot.blockId) {
        lot.walkBack += 1.5;
        lot.porchZ += 1.5;
      }
      if (lot.thresholdZ != null) lot.thresholdZ += 1.5;
      const shape = makeLotObb(lot.cx,lot.cz,c,-s,s,c,lot.lotW/2,lot.lotD/2);
      lot.ring = lot._ring = shape.ring;
      lot.r = lot._rings = [shape.ring];
      lot._bb = [shape.x0,shape.z0,shape.x1,shape.z1];
      if (!pass) rear.lots++;
      rear.addedM2 += lot.lotW*3;
      accepted.push(lot);
    }
    candidates = accepted;
  }
  rear.addedM2 = Math.round(rear.addedM2);
  blocks.partyWalls=0;
  for(let i=1;i<lots.length;i++){
    const wall=sharedShopWall(lots[i-1],lots[i]);
    if(wall){lots[i-1].partyWall=wall;blocks.partyWalls++;}
  }
  for (const lot of lots) if (lot.rearDepth)
    rear.byDepth[lot.rearDepth] = (rear.byDepth[lot.rearDepth] || 0)+1;

  // Only claim land left over after both opposing frontages have grown.
  const gardens = { count:0, areaM2:0, terrace:0, coop:0, orchard:0, meadow:0, birds:0, kits:{}, paired:0, borders:0 };
  for (const lot of lots) {
    const shop=lot.roadClass>=2 && lot.zone==='C-ruko' && !lot.blockId && lot.assetId.startsWith('ruko_');
    if (lot.isCorner || (!shop && !lot.zone.startsWith('R-'))) continue;
    const rearUse=BLOCK_ASSETS[lot.assetId]?.plan.rearUse;
    if(rearUse==='none' || lot.assetId.includes('backyard'))continue;
    if(shop && hash01(lot.cx,lot.cz,90)>.28)continue;
    const c = Math.cos(lot.yaw), s = Math.sin(lot.yaw);
    const halfWidth = Math.min(7,lot.lotW/2-0.18);
    for (const depth of [19, 13, 8, 5]) {
      if((rearUse==='compact' || lot.alley) && depth>8)continue;
      const offset = lot.lotD/2 + depth/2 + 0.35;
      const bed = makeLotObb(lot.cx-s*offset,lot.cz-c*offset,c,-s,s,c,halfWidth,depth/2);
      if (!isLotValid(bed,2,opts.MIN_LOT_GAP_M) || !supportsBlock(bed) ||
          !queryEvidence(bed.cx,bed.cz).count || zoneAt?.(bed.cx,bed.cz)==='park') continue;
      if(shop && (depth<8||halfWidth<2.4))break;
      insertBox(lotGrid,bed,0);
      const seed=hash01(bed.cx,bed.cz,45);
      const wing=!shop && depth>=13 && halfWidth>=3.6 && (lot.typology==='betawi' || (seed>.44 && seed<.71));
      const kind=shop||wing?'terrace':lot.assetId.startsWith('house_') && lot.roadClass===1 && depth>=8 && halfWidth>=3 && seed<0.035 &&
        gardens.coop<(ctx?.CFG?.mobileLite?70:280) ? 'coop' :
        depth>=8 && halfWidth>=2.4 && (seed<0.29 || (depth>=13 && seed<.44)) ? 'terrace' : 'orchard';
      lot.garden = {id:`${lot.id}:garden`,owner:lot.id,provenance:'simulated',kind,yaw:lot.yaw,
        cx:bed.cx,cz:bed.cz,ring:bed.ring,width:2*halfWidth,depth};
      const choice=hash01(bed.cx,bed.cz,91);
      if(wing)lot.garden.wing=lot.typology==='betawi'||choice<.5?'pendopo':'dapur';
      if(kind==='terrace' && halfWidth>=4.6 && !shop)lot.garden.endSide=choice<.5?-1:1;
      if(kind==='coop' && depth>=13 && halfWidth>=3.4 && choice<.3)lot.garden.flock='angsa';
      if(kind==='terrace')lot.garden.kit=shop?'service':seed>=.29?'kebun':choice<.39?'laundry':choice<.61?'pond':'terrace';
      if(kind==='coop'){
        lot.garden.birds=lot.garden.flock==='angsa'?2:halfWidth>=4 && depth>=13?5:4;
        gardens.birds+=lot.garden.birds;
      }
      {
        const modules=planYard(lot.garden,hash01(bed.cx,bed.cz,109),hash01(bed.cx,bed.cz,61));
        if(modules.length)lot.garden.modules=modules;
        const border=gardenBorder(lot.garden,hash01(bed.cx,bed.cz,117));
        if(border){
          lot.garden.border=border;
          lot.garden.landings=gardenLandings(lot.garden);
          gardens.borders++;
        }
        if(modules.length>1)gardens.paired++;
        for(const m of modules)gardens.kits[m.kind]=(gardens.kits[m.kind]||0)+1;
      }
      gardens[kind]++;
      gardens.count++;
      gardens.areaM2 += 2*halfWidth*depth;
      break;
    }
  }
  gardens.areaM2 = Math.round(gardens.areaM2);
  // Unbuilt pockets inside residential blocks. Do not promote them to parks
  // or generate destinations without an entrance.
  const meadows=[];
  for (const cell of evGrid.values()) {
    if (cell.ruko || !(cell.med+cell.low+cell.elite)) continue;
    const x=(cell.gx+0.5)*ECS,z=(cell.gz+0.5)*ECS;
    const zone=zoneAt?.(x,z);
    if (zone==='cbd'||zone==='park'||zone==='ruko') continue;
    const r=ECS*0.48;
    const patch=makeLotObb(x,z,1,0,0,1,r,r);
    if (!isLotValid(patch,2.8,0.8) || !supportsBlock(patch)) continue;
    const id=`meadow:${cell.gx}:${cell.gz}`;
    meadows.push({id,owner:id,kind:'meadow',provenance:'simulated',cx:x,cz:z,
      yaw:0,ring:patch.ring,width:2*r,depth:2*r});
  }
  gardens.meadow=meadows.length;
  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return {
    lots,
    meadows,
    stats: {
      totalLots: lots.length,
      reservedStations: stationBounds.length,
      gardens,
      blocks,
      rear,
      corners: cornerCount,
      compactLots: compactCount,
      brandedLots: brandedCount,
      row2: row2Count,
      pockets: pocketCount,
      byZone,
      byAsset,
      byDistrict,
      evidenceCells: evGrid.size,
      buildMs: Math.round(t1 - t0),
    },
  };
}
