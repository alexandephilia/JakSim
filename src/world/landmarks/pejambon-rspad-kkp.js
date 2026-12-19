import { poolOrCourts as inBorobudurPoolOrCourt, occupiedParkingBand } from './borobudur-site-plan.js';
import * as THREE from 'three';
import { bantengParcelPlan, emitBantengParcel } from './banteng-perwira-parcels.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mkOfficialLogoMat, mkCutoutWordmarkMat, mountLogoOnFrame } from './official-logos.js';
import { put3DText, put3DTextOnRing, mk3DChannelMat } from './text-3d.js';
import { putKemenagFrontageMonument, putKemenagEndScreen, putKemenagRoofCores, putKemenagEntryPlinth } from './kemenag-banteng.js';
import { PEJAMBON_CULINARY_CURATION, buildPejambonCulinaryBlock } from './pejambon-culinary-block.js';
import {
  IMMANUEL_PERTAMINA_CURATION,
  buildImmanuelPertaminaPrecinct,
  buildPertaminaHorizontal3D,
} from './immanuel-pertamina-precinct.js';

/**
 * Curated real-world architecture metadata for the Eastern Monas / Gambir / Pejambon / Kwini /
 * KKP / Graha Pertamina / Mess Mabesad / Kemenlu RI / RSPAD Gatot Soebroto / STOVIA / Kemenag zone.
 *
 * Every entry sets `own: true` so zero generic procedural OSM blocks survive inside the region.
 * Spread AFTER `MONAS_RING_CURATION` in `osm-buildings.js` so KKP Mina Bahari I's true 7-floor
 * height (30 m) cleanly overrides the legacy 48 m estimate.
 */
export const PEJAMBON_RSPAD_KKP_CURATION = {
  /* ---- GRAHA PERTAMINA (Jl. Medan Merdeka Timur No. 11-13) ---- */
  w633414530: { n: 'Grha Pertamina · Tower Fastron & East Tower', h: 87, st: 3, t: 'office', own: true, note: 'Grha Pertamina (Jl. Medan Merdeka Timur No. 11-13): menara kembar 20-21 lantai ber-mahkota parapet putih dengan logo 3D panah triwarna Pertamina resmi di kedua menara, atap skylight waffle menara timur, podium sirip diagonal & kanopi kipas melengkung, serta Gedung Parkir Grha Pertamina 35 m (Street View Mei 2025 & Satelit 2026).' },

  /* ---- KEMENTERIAN KELAUTAN DAN PERIKANAN (KKP) — GEDUNG MINA BAHARI I–IV ---- */
  w157490761: { n: 'Kementerian Kelautan dan Perikanan · Gedung Mina Bahari I', h: 30, st: 3, t: 'government_office', own: true, note: 'Gedung Mina Bahari I KKP RI (7 lantai, 30 m, Jl. Medan Merdeka Timur No. 16): podium granit, fasad kisi vertikal gading & kaca biru samudra menjorok ke dalam.' },
  w29991024:  { n: 'Kementerian Kelautan dan Perikanan · Gedung Mina Bahari II', h: 62, st: 3, t: 'government_office', own: true, note: 'Gedung Mina Bahari II KKP RI (17 lantai, 62 m): menara kantor modern maritim ber-grid kolom gading, kaca biru reflektif tersembunyi, sun-breaker horizontal, & mahkota parapet berongga.' },
  w122152078: { n: 'Kementerian Kelautan dan Perikanan · Gedung Mina Bahari III', h: 54, st: 3, t: 'government_office', own: true, note: 'Gedung Mina Bahari III KKP RI (15 lantai, 54 m): sayap panjang sisi timur Jl. Batu berfasad kisi beton gading & kaca biru laut.' },
  w490024506: { n: 'Kementerian Kelautan dan Perikanan · Gedung Mina Bahari IV', h: 60, st: 3, t: 'government_office', own: true, note: 'Gedung Mina Bahari IV KKP RI (16 lantai, 60 m, Greenship Gold): ikon arsitektur maritim "Bahtera dengan Layar Terkembang" ber-podium sirip ombak melengkung & badan menara layar menggembung ke atas.' },

  /* ---- MESS MABESAD PEJAMBON (TNI AD — Gedung A, B, C, D, E) ---- */
  w490032594: { n: 'Mess Mabesad Pejambon · Gedung B', h: 28, st: 3, t: 'residential', own: true, note: 'Mess Mabesad TNI AD Pejambon Gedung B (Jl. Pejambon I): hunian dinas bertingkat ber-galeri selasar tersembunyi, kolom piloti, menara tangga hijau-zaitun, & atap limasan genteng terakota.' },
  w492894820: { n: 'Mess Mabesad Pejambon · Gedung C', h: 28, st: 3, t: 'residential', own: true, note: 'Mess Mabesad TNI AD Pejambon Gedung C: blok hunian dinas tropis sejajar Gedung B dengan koridor balkon teduh & atap limasan terakota.' },
  w490032593: { n: 'Mess Mabesad Pejambon · Gedung D', h: 28, st: 3, t: 'residential', own: true, note: 'Mess Mabesad TNI AD Pejambon Gedung D: blok hunian dinas ber-selasar dalam, lisplang pelindung hujan, & atap limasan terakota.' },
  w490035265: { n: 'Mess Mabesad Pejambon · Gedung E', h: 28, st: 3, t: 'residential', own: true, note: 'Mess Mabesad TNI AD Pejambon Gedung E: blok hunian dinas sisi utara Jl. Pejambon dengan taman parkir & atap limasan genteng terakota.' },
  w490032583: { n: 'Mess Mabesad Pejambon · Gedung A', h: 14, st: 3, t: 'residential', own: true, note: 'Mess Mabesad TNI AD Pejambon Gedung A (4 lantai): blok hunian & fasilitas penunjang beratap limasan terakota.' },

  /* ---- KOMPLEKS KEMENTERIAN LUAR NEGERI RI (KEMENLU PEJAMBON) ---- */
  w1201802725: { n: 'Gedung Pancasila · Kementerian Luar Negeri RI (1830)', h: 12.5, st: 3, t: 'government_office', own: true, note: 'Gedung Pancasila (1830, Ir. J. Tromp, Cagar Budaya): istana Neoklasik Indies Empire ber-portiko 8 kolom Ionia, pediment Garuda Pancasila + huruf emas GEDUNG PANCASILA, jendela krepyak kayu jati, & atap limasan genteng kolonial.' },
  w494607321:  { n: 'Kementerian Luar Negeri RI · Gedung Tower Utama (1975)', h: 39.5, st: 3, t: 'government_office', own: true, note: 'Gedung Utama Kementerian Luar Negeri RI (Perentjana Djaja 1975 / Parama Loka 1990, Jl. Taman Pejambon No. 6): menara modernis-internasional 11 lantai serba putih ber-pita jendela horizontal gelap tersembunyi, dinding geser ujung putih masif, atap parapet datar ber-louver sejajar dinding & tiang antena diplomatik.' },
  w122152151:  { n: 'Kementerian Luar Negeri RI · Gedung Roeslan Abdulgani', h: 31.5, st: 3, t: 'government_office', own: true, note: 'Gedung Roeslan Abdulgani Kemenlu RI: menara diplomatik putih 9 lantai selaras Gedung Utama ber-pita kaca horizontal tersembunyi.' },
  w122152068:  { n: 'Kementerian Luar Negeri RI · Gedung Pelayanan Terpadu', h: 13.5, st: 3, t: 'government_office', own: true, note: 'Gedung Pelayanan Terpadu & Konsuler Kemenlu RI: sayap modernis putih ber-pita jendela horizontal & kanopi kedatangan.' },
  r7319360:    { n: 'Kementerian Luar Negeri RI · Gedung Garuda', h: 11, st: 3, t: 'government_office', own: true, note: 'Gedung Garuda Kemenlu RI (eks Raad van Indië / BP7): sayap cagar budaya kolonial-tropis putih beratap limasan genteng terakota.' },
  w1215072311: { n: 'Kantin Diplomasi · Kemenlu RI', h: 8.5, st: 3, t: 'government_office', own: true, note: 'Paviliun Kantin Diplomasi Kemenlu RI tepi Kali Ciliwung Pejambon beratap limasan terakota.' },

  /* ---- HOTEL BOROBUDUR JAKARTA — GARDEN WING APARTMENTS (Jasa Ferrie Partners & Wiratman) ---- */
  w1162337666: { n: 'Hotel Borobudur Jakarta · Garden Wing Apartments I', h: 20.5, st: 3, t: 'apartments', own: true, note: 'Garden Wing Apartments Hotel Borobudur Jakarta (Blok Utara, 6 lantai, Jasa Ferrie Partners): hunian resor bertingkat putih ber-balkon planter kantilever chamfer, kaca perunggu tersembunyi, kanopi atap genteng terakota lantai atas, & taman tropis 23 acre.' },
  w122152271:  { n: 'Hotel Borobudur Jakarta · Garden Wing Apartments II', h: 20.5, st: 3, t: 'apartments', own: true, note: 'Garden Wing Apartments Hotel Borobudur Jakarta (Blok Tengah, 6 lantai): massa gergaji putih ber-balkon kantilever bertanaman tropis & teritis genteng terakota menghadap taman resor.' },
  w122152167:  { n: 'Hotel Borobudur Jakarta · Garden Wing Apartments III', h: 20.5, st: 3, t: 'apartments', own: true, note: 'Garden Wing Apartments Hotel Borobudur Jakarta (Blok Selatan, 6 lantai): apartemen layanan resor putih ber-balkon chamfer menghadap oase hijau & jalur taman.' },

  /* ---- KOMPLEKS RSPAD GATOT SOEBROTO & DITKESAD ---- */
  w490042566:  { n: 'RSPAD Gatot Soebroto · Paviliun Kartika VVIP', h: 28, st: 3, t: 'hospital', own: true, note: 'Paviliun Kartika VVIP RSPAD Gatot Soebroto (Jl. Dr. Abdul Rahman Saleh): gedung perawatan modern 7 lantai ber-sun-breaker aluminium, kanopi ambulans/VVIP, & helipad medis atap.' },
  r15726125:   { n: 'RSPAD Gatot Soebroto · Gedung Perawatan Utama', h: 28, st: 3, t: 'hospital', own: true, note: 'Gedung Perawatan Utama RSPAD Gatot Soebroto: blok rumah sakit rujukan nasional bertingkat dengan fasad kisi medis, taman halaman, & helipad atap.' },
  r19249154:   { n: 'RSPAD Gatot Soebroto · Gedung Diagnostik & Bedah Sentral', h: 21, st: 3, t: 'hospital', own: true, note: 'Gedung Diagnostik & Bedah Sentral RSPAD Gatot Soebroto (6 lantai).' },
  r19249155:   { n: 'RSPAD Gatot Soebroto · Gedung IGD & Poliklinik', h: 13.5, st: 3, t: 'hospital', own: true, note: 'Gedung IGD & Poliklinik RSPAD Gatot Soebroto ber-kanopi ambulans & atap limasan keliling.' },
  w490032576:  { n: 'RSPAD Gatot Soebroto · Paviliun Rawat Inap Barat', h: 11, st: 3, t: 'hospital', own: true, note: 'Sayap Paviliun Rawat Inap Barat RSPAD Gatot Soebroto beratap limasan terakota keliling & selasar teduh.' },
  w490032578:  { n: 'RSPAD Gatot Soebroto · Kompleks Rehabilitasi & Laboratorium', h: 11, st: 3, t: 'hospital', own: true, note: 'Kompleks Rehabilitasi Medik & Laboratorium RSPAD Gatot Soebroto beratap genteng terakota.' },
  w490032577:  { n: 'RSPAD Gatot Soebroto · Pusat Jantung & Medical Check-Up', h: 14, st: 3, t: 'hospital', own: true, note: 'Gedung Pusat Jantung & Medical Check-Up RSPAD Gatot Soebroto ber-recess kaca medis & parapet batu.' },
  w1394939688: { n: 'RSPAD Gatot Soebroto · Sayap Rawat Selatan', h: 17.5, st: 3, t: 'hospital', own: true, note: 'Sayap Rawat Selatan RSPAD Gatot Soebroto (5 lantai).' },
  w1394939689: { n: 'RSPAD Gatot Soebroto · Paviliun Prof. Dr. Satrio', h: 17.5, st: 3, t: 'hospital', own: true, note: 'Paviliun Prof. Dr. Satrio RSPAD Gatot Soebroto (5 lantai).' },
  w1394939690: { n: 'RSPAD Gatot Soebroto · Poliklinik Spesialis', h: 10.5, st: 3, t: 'hospital', own: true, note: 'Paviliun Poliklinik Spesialis RSPAD beratap limasan genteng terakota.' },
  w1394939698: { n: 'RSPAD Gatot Soebroto · Gedung Farmasi & Logistik', h: 14, st: 3, t: 'hospital', own: true, note: 'Gedung Farmasi & Logistik Medik RSPAD Gatot Soebroto (4 lantai).' },
  w1162704308: { n: 'RSPAD Gatot Soebroto · Gedung Perawatan Timur', h: 21, st: 3, t: 'hospital', own: true, note: 'Gedung Perawatan Timur RSPAD Gatot Soebroto (6 lantai).' },
  w122152129:  { n: 'RSPAD Gatot Soebroto · Gedung Diklat & Administrasi', h: 21, st: 3, t: 'hospital', own: true, note: 'Gedung Diklat & Administrasi RSPAD Gatot Soebroto sisi Jl. Dr. Abdul Rahman Saleh.' },
  w491288995:  { n: 'RSPAD Gatot Soebroto · Gedung Perawatan Utara-Timur', h: 21, st: 3, t: 'hospital', own: true, note: 'Gedung Perawatan Utara-Timur RSPAD Gatot Soebroto (6 lantai).' },
  r7319357:    { n: 'Kompleks Perkantoran & Medis Kwini Timur', h: 21, st: 3, t: 'hospital', own: true, note: 'Gedung perkantoran & fasilitas penunjang medis koridor Jl. Dr. Abdul Rahman Saleh (6 lantai).' },
  r7319359:    { n: 'Mess Perwira Denma Mabesad', h: 21, st: 3, t: 'hospital', own: true, note: 'Mess Perwira Denma Mabesad (OSM r7319359 / w490035264, parkir dalam w498981708, gapura & monumen "MES PERWIRA DENMA MABESAD").' },
  w490035260:  { n: 'RSPAD Gatot Soebroto · Sayap Rawat Tengah', h: 14, st: 3, t: 'hospital', own: true, note: 'Sayap perawatan menengah RSPAD Gatot Soebroto (4 lantai).' },
  w490035262:  { n: 'RSPAD Gatot Soebroto · Paviliun Klinik Barat', h: 11, st: 3, t: 'hospital', own: true, note: 'Paviliun klinik barat RSPAD beratap limasan terakota.' },
  w490042570:  { n: 'RSPAD Gatot Soebroto · Paviliun Penunjang Utara', h: 10.5, st: 3, t: 'hospital', own: true, note: 'Paviliun penunjang utara RSPAD beratap limasan terakota.' },
  w490035255:  { n: 'RSPAD Gatot Soebroto · Paviliun Asrama Medik', h: 10.5, st: 3, t: 'hospital', own: true, note: 'Paviliun asrama & penunjang medik RSPAD beratap limasan terakota.' },
  w490035247:  { n: 'Hotel Borobudur · Indoor Tennis Hall & Helipad', h: 11.5, st: 3, t: 'sports_centre', own: true, note: 'Hall 2 lapangan tenis indoor Hotel Borobudur beratap logam cokelat-abu kembar + dek helipad hijau H BOROBUDUR di sayap timur laut (diverifikasi satelit Google Maps).' },
  w490035263:  { n: 'Asrama Putri RSPAD & SMK Farmasi Puskesad', h: 26.8, st: 3, t: 'school', own: true, note: 'Kompleks w490035263 (Jl. Dr. Abdul Rahman Saleh, diverifikasi OSM way/490035263 + satelit & Street View Mei 2025): sayap utara 8 lantai Asrama Putri RSPAD beratap logam gelombang perak + dinding tangga berkisi beton, sayap selatan 3 lantai SMK Farmasi & Akademi Kesehatan Gigi Puskesad beratap datar lisplang gelap, dihubungkan dinding roster putih, kanopi koridor, lapangan basket merah-hijau, & pagar besi hijau.' },
  w157490757:  { n: 'Rumah Duka Sentosa · RSPAD Gatot Soebroto', h: 10.5, st: 3, t: 'hospital', own: true, note: 'Rumah Duka Sentosa RSPAD Gatot Soebroto tepi Jl. Pejambon: gedung kolonial-tropis beratap limasan terakota & serambi teduh.' },
  w490032590:  { n: 'Wisma Bermis · RSPAD Gatot Soebroto', h: 10.5, st: 3, t: 'hospital', own: true, note: 'Wisma Bermis RSPAD Gatot Soebroto beratap limasan genteng terakota.' },
  w485453683:  { n: 'Hotel Borobudur · Gedung Pendukung Helipad', h: 7.5, st: 3, t: 'service', own: true, note: 'Paviliun penunjang teknis antara Indoor Tennis Hall dan Utility Chiller Plant Hotel Borobudur.' },
  w485453684:  { n: 'Hotel Borobudur · Utility & Chiller Plant', h: 9.5, st: 3, t: 'service', own: true, note: 'Gedung utilitas & chiller Hotel Borobudur beratap logam hijau toska gelap dengan deretan menara pendingin di sisi selatan (diverifikasi satelit Google Maps).' },
  w485453688:  { n: 'Masjid At-Thahirah · Hotel Borobudur', h: 10.5, st: 3, t: 'mosque', own: true, note: 'Masjid At-Thahirah di sudut tenggara parkiran Hotel Borobudur / Jl. H. Imam Sapi\'ie: atap limasan joglo bertingkat abu gelap, serambi krem, & halaman wudu.' },
  w485453687:  { n: 'Kompleks Logistik & Asrama RSPAD Utara II', h: 13.5, st: 3, t: 'hospital', own: true, note: 'Gedung asrama & penunjang utara RSPAD Gatot Soebroto beratap limasan terakota.' },
  w485453691:  { n: 'Kompleks Logistik & Asrama RSPAD Timur', h: 10.5, st: 3, t: 'hospital', own: true, note: 'Sayap penunjang timur laut RSPAD Gatot Soebroto beratap limasan terakota.' },
  w490042546:  { n: 'Paviliun Penunjang Medis Timur RSPAD', h: 10.5, st: 3, t: 'hospital', own: true, note: 'Paviliun penunjang medis timur RSPAD Gatot Soebroto beratap limasan terakota.' },
  w490042571:  { n: 'Paviliun Administrasi Utara RSPAD', h: 10.5, st: 3, t: 'hospital', own: true, note: 'Paviliun administrasi utara RSPAD Gatot Soebroto beratap limasan terakota.' },

  /* ---- MUSEUM KEBANGKITAN NASIONAL / EKS-STOVIA (1902) ---- */
  w199034580:  { n: 'Museum Kebangkitan Nasional · Kompleks Eks-STOVIA (1902)', h: 9.5, st: 3, t: 'museum', own: true, note: 'Museum Kebangkitan Nasional (Eks-STOVIA 1902, Jl. Dr. Abdul Rahman Saleh No. 26): kompleks cagar budaya kolonial Belanda putih-bersih ber-selasar kolonade, daun jendela krepyak hijau-jati, & atap limasan genteng terakota.' },
  w199034578:  { n: 'Museum Kebangkitan Nasional · Ruang Budi Oetomo', h: 9.0, st: 3, t: 'museum', own: true, note: 'Ruang Budi Oetomo (tempat lahirnya organisasi Budi Oetomo 20 Mei 1908) di Kompleks Eks-STOVIA.' },
  w491288992:  { n: 'Museum Kebangkitan Nasional · Laboratorium STOVIA', h: 9.0, st: 3, t: 'museum', own: true, note: 'Paviliun Laboratorium Anatomi & Kedokteran Eks-STOVIA (1902) beratap limasan terakota.' },

  /* ---- KEMENTERIAN AGAMA RI & KORIDOR MEDAN MERDEKA TIMUR ---- */
  w28705058:   { n: 'Kementerian Agama Republik Indonesia (Lapangan Banteng Barat, 1985)', h: 28, st: 3, t: 'government_office', own: true, note: 'Kantor Pusat Kementerian Agama RI (1985, Ir. Indrawati Setijoso / Widya Pertiwi Engineering, Jl. Lapangan Banteng Barat No. 3-4): 3 blok modernis-internasional putih-gading 8 lantai ber-pita jendela horizontal gelap, panel ujung dengan ornamen geometris Decenta Bandung, kanopi masuk bertulisan hijau, dan atap datar berparapet.' },
  w122152292:  { n: 'Gedung Sasana Amal Bakti · Kementerian Agama RI', h: 17.5, st: 3, t: 'government_office', own: true, note: 'Auditorium & Gedung Sasana Amal Bakti Kementerian Agama RI (1985): aula terpisah berdenah poligonal, dengan dak datar gelap dan tepian parapet terang.' },
  w659012895:  { n: 'Menara Perkantoran Merdeka Timur', h: 63, st: 3, t: 'office', own: true, note: 'Menara perkantoran koridor Jl. Medan Merdeka Timur (63 m, 17 lantai): fasad kaca biru-perak menjorok, pilaster batu granit, & mahkota louver aluminium.' },
  w157489864:  { n: 'Markas Komando Cadangan Strategis TNI AD (Makostrad)', h: 13.5, st: 3, t: 'government_office', own: true, note: 'Makostrad TNI AD (Jl. Medan Merdeka Timur No. 3): kompleks bersejarah berkolonade putih-krem, portiko resmi, & atap limasan genteng terakota.' },
  w490039533:  { n: 'Baketrans · Kementerian Perhubungan RI', h: 13.0, st: 3, t: 'government_office', own: true, note: 'Badan Kebijakan Transportasi (Baketrans) Kementerian Perhubungan RI (Jl. Medan Merdeka Timur No. 5): bangunan heritage Art Deco / kolonial ber-selasar & atap limasan terakota.' },
  w490039529:  { n: 'Inspektorat Jenderal Kementerian Dalam Negeri RI', h: 28.5, st: 3, t: 'government_office', own: true, note: 'Gedung Inspektorat Jenderal Kemendagri RI (Jl. Medan Merdeka Timur No. 8, Street View Mei 2025): gedung perkantoran negara 8 lantai ber-kisi vertikal abu terang & kaca curtain-wall biru gelap.' },
  ...PEJAMBON_CULINARY_CURATION,
  ...IMMANUEL_PERTAMINA_CURATION,
  w201183526:  { n: 'Galeri Nasional Indonesia · Gedung Pameran Utara', h: 10.2, st: 3, t: 'museum', own: true, note: 'Sayap pameran utara Galeri Nasional Indonesia memanjang timur-barat 2 lantai (10.2 m) berdinding kolonial putih-krem & atap limasan genteng oker-terakota (Satelit 2026 & Street View Mei 2025).' },
  w490032595:  { n: 'SMK Negeri 2 Jakarta (Budi Utomo / Batu)', h: 14, st: 3, t: 'school', own: true, note: 'SMK Negeri 2 Jakarta (Jl. Batu III, Gambir): kompleks sekolah bertingkat mengelilingi lapangan upacara dengan atap limasan genteng terakota.' },
  w490032571:  { n: 'SMA Negeri 4 Jakarta', h: 12, st: 3, t: 'school', own: true, note: 'SMA Negeri 4 Jakarta (Jl. Batu No. 3, Gambir): kompleks pendidikan ber-selasar teduh & atap limasan genteng terakota.' },
  w122152254:  { n: 'Menara Perkantoran Kwitang–Senen Utara', h: 35, st: 3, t: 'office', own: true, note: 'Menara perkantoran 10 lantai koridor selatan Kwini ber-pilaster batu krem & kaca biru.' },
  w122152076:  { n: 'Gedung Perkantoran Merdeka Timur Selatan', h: 35, st: 3, t: 'office', own: true, note: 'Gedung perkantoran 10 lantai koridor selatan KKP Mina Bahari ber-kisi horizontal & mahkota parapet.' },
};

export function initPejambonRspadKkp(ctx) {
  const { frame, polyLimasan } = ctx.LK;
  const {
    BID, FT, LMK, LMSKIP, OCC, ORN, RAILPL, REC, ROADS, TEC,
    addDet, archGlassPBR, archSolidPBR, areaR, box, centroid, cyl, ext,
    goldM, inRing, lbGlow, matAndesite, matDarkCharc, matLeafD, matLeafL,
    matTerra, matWhiteClean, obbOf, orient, patch, pts2, rep, scene,
    stoneLM, w1PO, woodLM,
  } = ctx;

  /* ---- Architectural PBR Material Palette (100% archSolidPBR / archGlassPBR -> ZERO new shader keys!) ---- */
  const matIvoryStone  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe7e1d4, roughness: 0.50, metalness: 0.05 }), 'pjIvory',  { scale: 0.34, wetK: 0.20 });
  const matWarmSand    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd7d0c1, roughness: 0.62, metalness: 0.04 }), 'pjSand',   { scale: 0.38, wetK: 0.22 });
  const matTravertine  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd4c7b0, roughness: 0.56, metalness: 0.05 }), 'pjTrav',   { scale: 0.36, wetK: 0.22 });
  const matColWhite    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xeeeae0, roughness: 0.52, metalness: 0.03 }), 'pjColW',   { scale: 0.34, wetK: 0.20 });
  const matGranitePl   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x52565c, roughness: 0.64, metalness: 0.12 }), 'pjGranP',  { scale: 0.42, wetK: 0.28 });
  const matGraniteLt   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc2beb4, roughness: 0.68, metalness: 0.06 }), 'pjGranL',  { scale: 0.40, wetK: 0.24 });
  const matAluSilver   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc9d2dc, roughness: 0.28, metalness: 0.62 }), 'pjAluS',   { scale: 0.34, wetK: 0.14 });
  const matAluDark     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2b323b, roughness: 0.40, metalness: 0.52 }), 'pjAluD',   { scale: 0.38, wetK: 0.18 });
  const matRoofDeck    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x484e56, roughness: 0.82, metalness: 0.06 }), 'pjRfDk',   { scale: 0.46, wetK: 0.26 });
  const matRoofLight   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x5c626a, roughness: 0.82, metalness: 0.05 }), 'pjRfLt',   { scale: 0.44, wetK: 0.24 });
  const matCeladon     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd6e6e0, roughness: 0.44, metalness: 0.06 }), 'pjCeld',   { scale: 0.36, wetK: 0.18 });
  const matForestIron  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1d352a, roughness: 0.46, metalness: 0.42 }), 'pjFIrn',   { scale: 0.40, wetK: 0.18 });
  const matBurgundy    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x722b26, roughness: 0.56, metalness: 0.06 }), 'pjBurg',   { scale: 0.38, wetK: 0.20 });
  const matTerraRoof   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xa44b34, roughness: 0.58, metalness: 0.05, side: THREE.DoubleSide }), 'pjTerRf', { scale: 0.34, wetK: 0.22 });
  const matTerraRidge  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x7b3322, roughness: 0.54, metalness: 0.06 }), 'pjTerRg',  { scale: 0.36, wetK: 0.20 });
  const matArmyOlive   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4b5c4e, roughness: 0.62, metalness: 0.08 }), 'pjOlive',  { scale: 0.40, wetK: 0.20 });
  const matKkpNavy     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x13426e, roughness: 0.38, metalness: 0.26 }), 'pjKkpNv',  { scale: 0.36, wetK: 0.18 });
  const matKkpAqua     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1f78a8, roughness: 0.34, metalness: 0.28 }), 'pjKkpAq',  { scale: 0.36, wetK: 0.18 });
  const matMedTeal     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1f6e62, roughness: 0.44, metalness: 0.16 }), 'pjMedTl',  { scale: 0.38, wetK: 0.18 });
  const matAgamaGrn    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1e6b44, roughness: 0.46, metalness: 0.14 }), 'pjAgGrn',  { scale: 0.38, wetK: 0.18 });
  const matPertRed     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc9252d, roughness: 0.36, metalness: 0.16 }), 'pjPrtR',   { scale: 0.36, wetK: 0.16 });
  const matPertBlue    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x0f5ca8, roughness: 0.36, metalness: 0.20 }), 'pjPrtB',   { scale: 0.36, wetK: 0.16 });
  const matPertGreen   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x5ca42b, roughness: 0.38, metalness: 0.14 }), 'pjPrtG',   { scale: 0.36, wetK: 0.16 });
  const matTeakWood    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x6f4b2b, roughness: 0.60, metalness: 0.04 }), 'pjTeak',   { scale: 0.40, wetK: 0.22 });
  const matHeliYellow  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe6b928, roughness: 0.48, metalness: 0.08 }), 'pjHeliY',  { scale: 0.42, wetK: 0.20 });
  const matLawnRich    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x357c3a, roughness: 0.86, metalness: 0.02 }), 'pjLawn',   { scale: 0.52, wetK: 0.18 });
  const matAsphaltLot  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3a3f46, roughness: 0.84, metalness: 0.04 }), 'pjAsph',   { scale: 0.46, wetK: 0.26 });
  const matRiverWall   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x7c7b74, roughness: 0.78, metalness: 0.05 }), 'pjRivW',   { scale: 0.42, wetK: 0.30 });
  const matFlagRed     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc62026, roughness: 0.56, metalness: 0.02 }), 'pjFlgR',   { scale: 0.46, wetK: 0.16 });
  const matPoolAqua    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x268cb8, roughness: 0.14, metalness: 0.18 }), 'pjPool',   { scale: 0.44, wetK: 0.28 });

  /* ---- Architectural Glazing Materials (archGlassPBR -> shared glass shader!) ---- */
  const matPertGlass   = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1d3b4e, roughness: 0.05, metalness: 0.28, ...w1PO }), 'pjPrtGls', { floorH: 4.0, bayW: 2.0, envBoost: 2.15, nightLit: 1.25 });
  const matKkpGlass    = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1b5882, roughness: 0.05, metalness: 0.24, ...w1PO }), 'pjKkpGls', { floorH: 3.7, bayW: 2.0, envBoost: 2.05, nightLit: 1.22 });
  const matDipGlass    = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x2c3438, roughness: 0.06, metalness: 0.22, ...w1PO }), 'pjDipGls', { floorH: 3.7, bayW: 2.0, envBoost: 1.85, nightLit: 1.32, warmTint: true });
  const matMedGlass    = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x2a6678, roughness: 0.06, metalness: 0.20, ...w1PO }), 'pjMedGls', { floorH: 3.6, bayW: 2.1, envBoost: 1.88, nightLit: 1.48, warmTint: true });
  const matResGlass    = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x2a323a, roughness: 0.08, metalness: 0.16, ...w1PO }), 'pjResGls', { floorH: 3.3, bayW: 2.2, envBoost: 1.65, nightLit: 1.60, warmTint: true });

  /* ---- Reuse ALREADY-COMPILED 3D Channel Letter keys ('tc3dWht', 'tc3dGld', 'tc3dBca', 'tc3dRed') -> ZERO new shader keys! ---- */
  const mat3dWht = mk3DChannelMat(patch, rep, 'tc3dWht', 0xf6f7fa, 'vec3(1.22, 1.20, 1.16)', { dayGlow: 0.22, nightGlow: 1.90 });
  const mat3dGld = mk3DChannelMat(patch, rep, 'tc3dGld', 0xe6be54, 'vec3(1.36, 1.06, 0.40)', { dayGlow: 0.24, nightGlow: 1.95, metalness: 0.54 });
  const mat3dBlu = mk3DChannelMat(patch, rep, 'tc3dBca', 0x1668d4, 'vec3(0.45, 0.92, 1.75)', { dayGlow: 0.26, nightGlow: 2.15 });
  const mat3dRed = mk3DChannelMat(patch, rep, 'tc3dRed', 0xd81f24, 'vec3(1.52, 0.22, 0.18)', { dayGlow: 0.26, nightGlow: 2.05 });

  /* ---- Helper: Smart Tectonic Roof (chooses OBB hip_eaves for simple rectangles, courtyard-safe perimeterHipRoof for L/U/H rings!) ---- */
  const smartTerracottaRoof = (ring, yRoof, fid, opts = {}) => {
    const o = obbOf(ring);
    const fillRatio = Math.abs(areaR(ring)) / Math.max(1, o.L * o.W);
    if (ring.length <= 6 && fillRatio >= 0.78) {
      TEC.roofAssembly(ring, yRoof, fid, {
        kind: 'hip_eaves',
        matParapet: opts.matFascia || matColWhite,
        matCoping: opts.matRidge || matTerraRidge,
        matDeck: matRoofDeck,
        matRoofTile: matTerraRoof,
        matWood: matTeakWood,
        eaveOverhang: opts.eaveOut ?? 1.05,
        ridgeRise: opts.rise ?? 3.8,
      });
    } else {
      TEC.perimeterHipRoof(ring, yRoof, fid, {
        matRoofTile: matTerraRoof,
        matFascia: opts.matFascia || matColWhite,
        matDeck: opts.matDeck || matTerraRoof,
        matRidge: opts.matRidge || matTerraRidge,
        eaveOut: opts.eaveOut ?? 0.90,
        ridgeInset: opts.ridgeInset ?? 4.8,
        rise: opts.rise ?? 3.1,
      });
    }
  };

  /* ---- Helper: Flagpole on stepped marble plinth with Merah-Putih banner ---- */
  const putFlagpole = (x, z, h = 11.5, fid = -1, dual = false) => {
    LMK.put(matGraniteLt, cyl(x, z, 0, 0.42, 0.85, 0.72, 10), fid);
    LMK.put(matColWhite,  cyl(x, z, 0.42, 0.40, 0.56, 0.48, 10), fid);
    LMK.put(matAluSilver, cyl(x, z, 0.82, h, 0.085, 0.045, 8), fid);
    LMK.put(goldM,        new THREE.SphereGeometry(0.14, 8, 6).translate(x, 0.82 + h + 0.08, z), fid);
    // Gently billowing Merah-Putih flag attached cleanly to mast
    const fw = 2.1, fh = 1.35, yTop = 0.82 + h - 0.18;
    const fFr = frame(x, z, 0.35);
    LMK.put(matFlagRed,  box(fFr, fw * 0.5 + 0.06, 0, yTop - fh * 0.5, fw, fh * 0.5, 0.05), fid);
    LMK.put(matColWhite, box(fFr, fw * 0.5 + 0.06, 0, yTop - fh,       fw, fh * 0.5, 0.05), fid);
    if (dual) {
      LMK.put(matAluSilver, cyl(x + 2.8, z, 0, h * 0.88, 0.07, 0.04, 8), fid);
      LMK.put(matPertBlue,  box(frame(x + 2.8, z, 0.35), 0.95, 0, h * 0.88 - 1.1, 1.8, 1.0, 0.05), fid);
    }
  };

  /* ============================================================================
     PART A: TECTONIC REGIONAL LANDMARKS & REAL-WORLD SIGNAGE
     ============================================================================ */

  /* 1) GRHA PERTAMINA (`w633414530` + OSM REC.p parts `w872864514` East Tower 87m, `w872864515` Front/Fastron Tower 87m, `w872864513` Gedung Parkir 35m)
        Verified via Mei 2025 Street View & 2026 Satellite: crisp white top parapet bands on BOTH towers carrying
        sculpted 3D official Pertamina tricolor slanted-P arrow + PERTAMINA wordmark, waffle skylight roof on East Tower,
        slanted diagonal white/silver structural podium fins, sweeping curved fan-ribbed arrival porte-cochere, & concrete parking garage! */
  addDet('w633414530', ({ fid, ring, cx, cz }) => {
    const pFastron = REC.p.find(p => p.id === 'w872864515'); // West 87m curved tower (facing Jl. Medan Merdeka Timur)
    const pEast = REC.p.find(p => p.id === 'w872864514');    // East 87m tower with waffle skylight roof
    const pPark = REC.p.find(p => p.id === 'w872864513');    // 35m East multi-story concrete parking garage
    LMSKIP.add('w872864515');
    LMSKIP.add('w872864514');
    LMSKIP.add('w872864513');

    const pertLogoMats = { red: matPertRed, blue: matPertBlue, green: matPertGreen, ink: matAluDark };

    // Grounded Arrival Podium connecting Front Tower, East Tower & East Parking Structure (0 .. 8.8 m)
    const podRing = TEC.chamferRing(ring, 1.4);
    LMK.put(matGranitePl, ext([TEC.offsetRing(podRing, 0.25)], -0.25, 1.2), fid);
    TEC.recessedBayWall(podRing, 1.2, 8.2, fid, {
      matFrame: matAluSilver, matGlass: matPertGlass, matAccent: matAluDark,
      floorH: 3.5, bayW: 4.8, recess: 0.72, spandrelH: 0.82, pierW: 0.46, browD: 0.34, cornerPierW: 1.4,
    });
    TEC.roofAssembly(podRing, 8.2, fid, {
      kind: 'flat_parapet', matParapet: matAluSilver, matCoping: matAluDark, matDeck: matRoofDeck,
      parapetH: 1.05, parapetT: 0.48, withPenthouse: false,
    });
    // Central podium sky-terrace garden deck (SMOKING Garden / landscaped terrace between front & east towers)
    const oPod = obbOf(podRing);
    LMK.put(matLawnRich, box(oPod, 0, 0, 8.15, oPod.L * 0.22, 0.22, oPod.W * 0.44), fid);

    // Streetfront slanted diagonal white/silver structural fins + sweeping curved fan-ribbed arrival porte-cochere!
    const eWest = TEC.pickEdge(podRing, -1, 0.15, 14);
    if (eWest) {
      const nFins = Math.max(4, Math.floor(eWest.l / 4.2));
      for (let i = 1; i < nFins; i++) {
        const u = (i / nFins) * eWest.l;
        const fFin = frame(...eWest.fr.P(u, eWest.outS * 0.45), eWest.fr.a);
        const gFin = new THREE.BoxGeometry(0.32, 7.6, 1.15);
        gFin.rotateZ(0.24); // Slanted diagonal structural fin rhythm (Mei 2025 Street View!)
        gFin.rotateY(-fFin.a);
        gFin.translate(fFin.cx, 4.4, fFin.cz);
        LMK.put(matColWhite, gFin, fid);
      }
      // Sweeping curved fan-ribbed grey/silver canopy roof over front arrival porte-cochere
      const pcW = TEC.groundedPorteCochere(eWest, fid, {
        matDeck: matGraniteLt, matColumn: matAluSilver, matFascia: matAluSilver,
        matSoffit: matColWhite, matGlow: lbGlow, matGlass: matPertGlass,
        width: 24, depth: 7.2, clearH: 5.8, nCols: 4, withTieRods: true, matSteel: matAluSilver,
      });
      if (pcW) {
        const pcFr = frame(pcW.frontX, pcW.frontZ, Math.atan2(-pcW.nx, pcW.nz));
        // Fan-ribbed structural fins radiating across the curved canopy deck
        for (let r = -5; r <= 5; r++) {
          const ang = r * 0.085;
          const rf = frame(...pcFr.P(r * 2.1, -3.4), pcFr.a + ang);
          LMK.put(matAluDark, box(rf, 0, 0, 6.22, 0.16, 0.24, 7.6), fid);
        }
        // Sculpted curved silver fascia eyebrow lip + subtle white backlit PERTAMINA fascia sign
        LMK.put(matAluSilver, box(pcFr, 0, 0.32, 6.08, 24.4, 0.38, 0.65), fid);
        if (typeof document !== 'undefined') {
          const matPertSign = mkOfficialLogoMat(ctx, 'pertamina', {
            mode: 'fascia', bg: '#f4f4f0', border: '#c9cfd6', wPx: 1024, hPx: 256,
            glowCol: 'vec3(1.0, 0.98, 0.94)', nightGain: 1.55,
          });
          mountLogoOnFrame(ctx, pcFr, 0, 0.68, pcW.midY + 0.12, 10.8, 2.2, 0, matPertSign, {
            mat: matAluDark, fid, depth: 0.28, label: 'GrahaPertamina_Canopy',
          });
        }
      }
    }

    // Build BOTH 87 m Green-Building Towers with horizontal white/silver fins, crisp WHITE parapet crowns,
    // real 3D official Pertamina tricolor slanted-P arrow + wordmark on BOTH towers, & waffle skylight roof on East Tower!
    const buildCurvedPertaminaTower = (part, isFastron) => {
      if (!part) return;
      const tRing = orient(part.r.map(pts2))[0];
      // Grounded podium-through structural base core
      LMK.put(matGranitePl, ext([TEC.offsetRing(tRing, 0.16)], 0, 9.0), fid);
      // Lower Shaft (9 .. 44 m) — recessed blue-tinted glazing wrapped in crisp white/silver horizontal sun-shading fins
      TEC.recessedBayWall(tRing, 9.0, 44.0, fid, {
        matFrame: matColWhite, matGlass: matPertGlass, matAccent: matAluSilver,
        floorH: 3.85, bayW: 3.8, recess: 0.56, spandrelH: 0.72, pierW: 0.30, browD: 0.48, cornerPierW: 1.05, minEdgeL: 2.5,
      });
      // Mid-tower recessed mechanical/refuge louver belt (44 .. 48.0 m)
      LMK.put(matAluDark,   ext([TEC.offsetRing(tRing, -0.85)], 44.0, 48.0), fid);
      LMK.put(matColWhite,  ext([TEC.offsetRing(tRing, 0.34)], 43.9, 44.45), fid);
      LMK.put(matColWhite,  ext([TEC.offsetRing(tRing, 0.34)], 47.6, 48.15), fid);
      // Upper Shaft (48.0 .. 81.8 m)
      const upperRing = TEC.offsetRing(tRing, -0.16);
      TEC.recessedBayWall(upperRing, 48.0, 81.8, fid, {
        matFrame: matColWhite, matGlass: matPertGlass, matAccent: matAluSilver,
        floorH: 3.85, bayW: 3.8, recess: 0.54, spandrelH: 0.70, pierW: 0.28, browD: 0.50, cornerPierW: 1.0, minEdgeL: 2.5,
      });
      // Crisp WHITE top parapet crown band (81.8 .. 87.4 m, verified Mei 2025 Street View — NOT charcoal, NO fake yellow helipad!)
      TEC.roofAssembly(upperRing, 81.8, fid, {
        kind: 'flat_parapet', matParapet: matColWhite, matCoping: matAluSilver, matDeck: matRoofDeck,
        matMech: matAluDark, matLouver: matAluSilver,
        parapetH: 5.4, parapetT: 0.64, withPenthouse: isFastron, withHelipad: false,
      });

      if (isFastron) {
        // Front/West Tower: Official 3D sculpted Pertamina tricolor slanted-P arrow + dark PERTAMINA on west/SW white parapet!
        const eW = TEC.pickEdge(upperRing, -0.95, 0.28, 18);
        if (eW) {
          const [lx, lz] = eW.fr.P(eW.l * 0.50, eW.outS * 0.16);
          const logoW = Math.min(20.5, eW.l * 0.66);
          for (const [tone, geo] of buildPertaminaHorizontal3D(lx, lz, 82.35, eW.nx, eW.nz, logoW, 0.38)) {
            LMK.put(pertLogoMats[tone] || matAluDark, geo, fid);
          }
        }
      } else {
        // East Tower: Official 3D sculpted Pertamina tricolor slanted-P arrow + dark PERTAMINA on LEFT side of north white parapet!
        const eN = TEC.pickEdge(upperRing, 0.05, -1.0, 28);
        if (eN) {
          // Left side when viewed from the north (closer to west corner of eN)
          const westCornerIsA = eN.a[0] < eN.b[0];
          const uPos = westCornerIsA ? eN.l * 0.34 : eN.l * 0.66;
          const [lx, lz] = eN.fr.P(uPos, eN.outS * 0.16);
          const logoW = Math.min(22.5, eN.l * 0.44);
          for (const [tone, geo] of buildPertaminaHorizontal3D(lx, lz, 82.15, eN.nx, eN.nz, logoW, 0.40)) {
            LMK.put(pertLogoMats[tone] || matAluDark, geo, fid);
          }
        }
        // Distinctive waffle/grid skylight roof visible on 2026 satellite imagery!
        const oE = obbOf(upperRing);
        const wL = oE.L * 0.68, wW = oE.W * 0.56;
        LMK.put(matPertGlass, box(oE, 0, 0, 82.05, wL, 0.45, wW), fid);
        for (let k = -3; k <= 3; k++) {
          LMK.put(matColWhite, box(oE, (k / 3) * (wL * 0.46), 0, 82.48, 0.42, 0.52, wW + 0.3), fid);
        }
        for (let k = -2; k <= 2; k++) {
          LMK.put(matColWhite, box(oE, 0, (k / 2) * (wW * 0.46), 82.48, wL + 0.3, 0.52, 0.42), fid);
        }
      }
    };
    buildCurvedPertaminaTower(pFastron, true);
    buildCurvedPertaminaTower(pEast, false);

    // 35 m East Multi-Story Concrete Parking Building (`w872864513` — Gedung Parkir Grha Pertamina)
    if (pPark) {
      const aRing = TEC.chamferRing(orient(pPark.r.map(pts2))[0], 0.8);
      TEC.recessedBayWall(aRing, 0, 33.8, fid, {
        matFrame: matGraniteLt, matGlass: matAluDark, matAccent: matAluSilver, matPlinth: matGranitePl,
        plinthH: 3.0, floorH: 3.2, bayW: 5.2, recess: 0.72, spandrelH: 1.25, pierW: 0.58, browD: 0.24, cornerPierW: 1.4,
      });
      TEC.roofAssembly(aRing, 33.8, fid, {
        kind: 'flat_parapet', matParapet: matGraniteLt, matCoping: matAluDark, matDeck: matRoofDeck,
        matMech: matAluDark, matLouver: matAluSilver, parapetH: 1.35, parapetT: 0.52, withPenthouse: false,
      });
      // South-edge rooftop mechanical/chiller units verified in 2026 satellite
      const oPk = obbOf(aRing);
      for (let i = -2; i <= 2; i++) {
        LMK.put(matAluSilver, box(oPk, i * 8.5, oPk.W * 0.26, 33.9, 5.2, 2.2, 3.4), fid);
        LMK.put(matAluDark,   box(oPk, i * 8.5, oPk.W * 0.26, 36.1, 4.4, 0.28, 2.8), fid);
      }
    }
    if (FT[fid]) FT[fid].top = 92;
  });

  /* 2) KEMENTERIAN KELAUTAN DAN PERIKANAN (KKP) — GEDUNG MINA BAHARI IV ("Bahtera dengan Layar Terkembang", 60 m!) */
  addDet('w490024506', ({ fid, ring, cx, cz }) => {
    const o = obbOf(ring);
    const H = 60.0;
    const baseR = TEC.chamferRing(ring, 1.1);
    // Grounded granite ship-keel plinth (0 .. 2.8 m)
    LMK.put(matGranitePl, ext([TEC.offsetRing(baseR, 0.30)], -0.25, 2.8), fid);
    // Podium (2.8 .. 17.5 m): recessed ocean-blue glass wrapped in 5 sculpted undulating oceanic WAVE RIBBONS!
    TEC.recessedBayWall(baseR, 2.8, 17.5, fid, {
      matFrame: matIvoryStone, matGlass: matKkpGlass, matAccent: matKkpAqua,
      floorH: 3.7, bayW: 4.5, recess: 0.78, spandrelH: 0.72, pierW: 0.44, browD: 0.22, cornerPierW: 1.4,
    });
    // 4 sculpted continuous undulating wave ribbons sweeping around podium via custom lofted shell!
    for (let wIdx = 0; wIdx < 4; wIdx++) {
      const yw0 = 4.2 + wIdx * 3.35;
      const gWave = TEC.extrudeLoftedShell(baseR, yw0, yw0 + 0.78, {
        steps: 3,
        offsetFn: (t, nx, nz, i, n, dx, dz) => {
          const uProj = (dx * o.u[0] + dz * o.u[1]) / Math.max(10, o.L * 0.5);
          const wave = 0.45 + 0.52 * Math.sin(uProj * Math.PI * 2.2 + wIdx * 1.15);
          return wave + Math.sin(t * Math.PI) * 0.14;
        },
        capTop: true,
      });
      LMK.put(wIdx % 2 === 0 ? matIvoryStone : matAluSilver, gWave, fid);
    }

    // UPPER SHIP-SAIL TOWER (17.5 .. 57.5 m): Custom lofted convex billowing Phinisi ship-sail shell!
    const sailBaseR = TEC.offsetRing(baseR, -0.55);
    // Inner structural recessed dark-blue glass sail core billowing gracefully outward along broad faces!
    const gSailGlass = TEC.extrudeLoftedShell(sailBaseR, 17.5, 57.5, {
      steps: 12,
      offsetFn: (t, nx, nz) => {
        // Broad faces (aligned with o.v) billow like a wind-filled Phinisi sail (+2.4 m at upper-mid height!)
        const broadAlign = Math.abs(nx * o.v[0] + nz * o.v[1]);
        const sailCurve = Math.sin(Math.pow(t, 0.85) * Math.PI) * 2.35 + t * 0.75;
        return broadAlign * sailCurve - 0.35;
      },
      capTop: false,
    });
    LMK.put(matKkpGlass, gSailGlass, fid);

    // Sculpted structural ivory-white sail ribs & horizontal floor deck bands following the EXACT billowing curve!
    for (let fl = 0; fl <= 10; fl++) {
      const t = fl / 10;
      const yFl = 17.5 + t * 40.0;
      const gBand = TEC.extrudeLoftedShell(sailBaseR, yFl - 0.28, yFl + 0.42, {
        steps: 1,
        offsetFn: (_st, nx, nz) => {
          const broadAlign = Math.abs(nx * o.v[0] + nz * o.v[1]);
          const sailCurve = Math.sin(Math.pow(t, 0.85) * Math.PI) * 2.35 + t * 0.75;
          return broadAlign * sailCurve + 0.16;
        },
        capTop: fl === 10,
      });
      LMK.put(fl === 10 ? matKkpNavy : matIvoryStone, gBand, fid);
    }
    // Deep vertical sail-mast spine piers at prow & stern ends anchoring the sail structurally down to podium!
    for (const sEnd of [-1, 1]) {
      LMK.put(matIvoryStone, box(o, sEnd * (o.L * 0.44), 0, 17.5, 4.4, 42.2, o.W * 0.72), fid);
      LMK.put(matKkpNavy,    box(o, sEnd * (o.L * 0.44), 0, 58.6, 4.8, 1.4,  o.W * 0.76), fid);
    }
    // Sweeping vertical navy aluminum sail-rib mullions following the exact convex Phinisi curvature!
    for (const sSide of [-1, 1]) {
      for (let m = -4; m <= 4; m++) {
        const uPos = m * (o.L * 0.085);
        const ribPts = [];
        for (let k = 0; k <= 10; k++) {
          const t = k / 10;
          const y = 17.5 + t * 40.5;
          const bulge = Math.sin(Math.pow(t, 0.85) * Math.PI) * 2.35 + t * 0.75;
          const [rx, rz] = o.P(uPos, sSide * (o.W * 0.5 - 0.55 + bulge + 0.16));
          ribPts.push(new THREE.Vector3(rx, y, rz));
        }
        LMK.put(matKkpNavy, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribPts), 12, 0.16, 6), fid);
      }
    }
    // Sweeping Ship-Sail Crown Parapet, Screened MEP Penthouse & Mast Finial (57.5 .. 61.5 m)
    const crownR = TEC.offsetRing(sailBaseR, 0.45);
    TEC.roofAssembly(crownR, 57.5, fid, {
      kind: 'flat_parapet', matParapet: matIvoryStone, matCoping: matKkpNavy, matDeck: matRoofDeck,
      matMech: matAluDark, matLouver: matAluSilver, matAccent: matKkpAqua,
      parapetH: 2.2, parapetT: 0.62, withPenthouse: true,
    });

    // Grounded Arrival Porte-Cochère facing west/north courtyard
    const eMain = TEC.pickEdge(baseR, -0.35, -1, 14);
    TEC.groundedPorteCochere(eMain, fid, {
      matDeck: matGraniteLt, matColumn: matIvoryStone, matFascia: matKkpNavy,
      matSoffit: matTeakWood, matGlow: lbGlow, matGlass: matKkpGlass,
      width: 20, depth: 5.8, clearH: 5.4, nCols: 4, withTieRods: true, matSteel: matAluSilver,
    });
    // Authentic 3D Beveled Channel Letters "KKP RI" embedded cleanly on upper sail crown fascia (ZERO flat stickers!)
    put3DTextOnRing(LMK, ctx.edges, mat3dWht, 'KKP RI', crownR, cx, cz, 0, -1, 57.8, 2.35, 0.42, fid, 0.14, 0.35, {
      minL: 16, carrierMat: matKkpNavy,
    });
    if (FT[fid]) FT[fid].top = H + 4.5;
  });

  /* 3) KKP GEDUNG MINA BAHARI I (30m), II (62m), III (54m) — distinct tectonic maritime towers! */
  for (const [id, H, bayW, label, dirX, dirZ] of [
    ['w157490761', 30.0, 4.0, 'MINA BAHARI I',   -1,  0.2],
    ['w29991024',  62.0, 4.2, 'MINA BAHARI II',   0, -1.0],
    ['w122152078', 54.0, 4.6, 'MINA BAHARI III',  0, -1.0],
  ]) {
    addDet(id, ({ fid, ring, cx, cz }) => {
      const rCham = TEC.chamferRing(ring, 0.95);
      TEC.recessedBayWall(rCham, 0, H - 1.6, fid, {
        matFrame: matIvoryStone, matGlass: matKkpGlass, matAccent: matKkpAqua, matPlinth: matGranitePl,
        plinthH: 3.2, floorH: 3.7, bayW, recess: 0.72, spandrelH: 1.02, pierW: 0.56, browD: 0.38, cornerPierW: 1.65,
      });
      TEC.roofAssembly(rCham, H - 1.6, fid, {
        kind: 'flat_parapet', matParapet: matIvoryStone, matCoping: matKkpNavy, matDeck: matRoofDeck,
        matMech: matAluDark, matLouver: matAluSilver, matAccent: matKkpAqua,
        parapetH: 1.6, parapetT: 0.58, withPenthouse: true,
      });
      const eEnt = TEC.pickEdge(rCham, dirX, dirZ, 12);
      const pc = TEC.groundedPorteCochere(eEnt, fid, {
        matDeck: matGraniteLt, matColumn: matIvoryStone, matFascia: matKkpNavy,
        matSoffit: matTeakWood, matGlow: lbGlow, width: 16.5, depth: 5.0, clearH: 5.0, nCols: 4,
      });
      if (pc) {
        const sCut = mkCutoutWordmarkMat(ctx, label, {
          sub: 'KEMENTERIAN KELAUTAN DAN PERIKANAN', color: '#f4f6fa', subColor: '#b8dcf5',
          wPx: 1024, hPx: 256, tracking: 0.09, glowCol: 'vec3(0.92, 0.97, 1.0)', nightGain: 1.45,
        });
        const pcFr = frame(pc.frontX, pc.frontZ, Math.atan2(-pc.nx, pc.nz));
        mountLogoOnFrame(ctx, pcFr, 0, 0.14, pc.midY, 11.5, 1.8, 0, sCut, { label: 'KKP_' + id });
      }
      if (id === 'w157490761' && eEnt) {
        // Grounded KKP Campus Monument Pylon at Jl. Medan Merdeka Timur No. 16!
        const [px, pz] = eEnt.fr.P(eEnt.l * 0.20, eEnt.outS * 7.5);
        const py = TEC.monumentPylon(px, pz, eEnt.nx, eEnt.nz, fid, {
          matBase: matGranitePl, matBody: matKkpNavy, matTrim: matAluSilver, matAccent: matKkpAqua, w: 5.4, h: 3.0, d: 0.70,
        });
        const sPylon = mkCutoutWordmarkMat(ctx, 'KEMENTERIAN KELAUTAN', {
          sub: 'DAN PERIKANAN REPUBLIK INDONESIA', color: '#f6f8fc', subColor: '#9cd6f8', wPx: 1024, hPx: 256,
        });
        mountLogoOnFrame(ctx, py.fr, 0, 0.38, py.midY, 4.8, 1.6, 0, sPylon, { label: 'KKP_MainPylon' });
      }
      if (FT[fid]) FT[fid].top = H + 3.8;
    });
  }

  /* 4) MESS MABESAD PEJAMBON — GEDUNG B, C, D, E (28m) & GEDUNG A (14m)
        Replaces the 4 glaring bright-white plastic blocks in Alex's screenshot with authentic TNI AD
        warm-sandstone tropical gallery blocks, deep recessed loggia corridors, olive stair cores, & terracotta hipped roofs! */
  for (const [id, H, isLow] of [
    ['w490032594', 27.5, false], // Gedung B
    ['w492894820', 27.5, false], // Gedung C
    ['w490032593', 27.5, false], // Gedung D
    ['w490035265', 27.5, false], // Gedung E
    ['w490032583', 13.8, true],  // Gedung A
  ]) {
    addDet(id, ({ fid, ring }) => {
      const o = obbOf(ring);
      const yBodyTop = H - 1.2;
      // Grounded dark stone plinth + recessed colonnaded ground-floor piloti/lobby (0 .. 4.2 m)
      LMK.put(matGranitePl, ext([TEC.offsetRing(ring, 0.24)], -0.25, 1.0), fid);
      LMK.put(matResGlass,  ext([TEC.offsetRing(ring, -1.05)], 1.0, 4.2), fid);
      LMK.put(matWarmSand,  ext([TEC.offsetRing(ring, 0.14)], 3.85, 4.35), fid);
      // Ground-floor tectonic perimeter pilotis supporting the upper residential slab
      for (const e of TEC.polyEdges(ring, 5.0)) {
        const nCol = Math.max(2, Math.round(e.l / 5.4));
        for (let k = 0; k <= nCol; k++) {
          const u = (k / nCol) * e.l;
          LMK.put(matWarmSand, box(e.fr, u, -e.outS * 0.26, 1.0, 0.62, 3.1, 0.62), fid);
        }
      }
      // Upper Residential Floors: warm sandstone frame, 0.85 m DEEP recessed gallery corridors, continuous safety rails & rain-eyebrow ledges!
      TEC.recessedBayWall(ring, 4.2, yBodyTop, fid, {
        matFrame: matWarmSand, matGlass: matResGlass, matAccent: matTravertine, matRail: matAluDark,
        floorH: 3.25, bayW: 4.0, recess: 0.85, spandrelH: 0.96, pierW: 0.48, browD: 0.42, cornerPierW: 1.55,
        galleryRailH: 0.98, minEdgeL: 4.0,
      });
      // Vertical olive-slate institutional stair & service core spines capped cleanly UNDER the roof eave (zero roof poke-through!)
      for (const sU of (isLow ? [0] : [-o.L * 0.28, 0, o.L * 0.28])) {
        LMK.put(matArmyOlive, box(o, sU, 0, 1.0, 4.0, yBodyTop - 1.18, o.W + 0.36), fid);
        LMK.put(matResGlass,  box(o, sU, 0, 4.6, 1.7, yBodyTop - 5.6,  o.W + 0.46), fid);
      }
      // Grounded Entry Canopy on the courtyard side
      const eEnt = TEC.pickEdge(ring, isLow ? -1 : (o.L > o.W ? 0 : 1), isLow ? 0 : 1, 10);
      TEC.groundedPorteCochere(eEnt, fid, {
        matDeck: matGraniteLt, matColumn: matWarmSand, matFascia: matArmyOlive,
        matSoffit: matTeakWood, matGlow: lbGlow, width: 11.5, depth: 3.8, clearH: 3.8, nCols: 2,
      });
      // Authentic overhanging pitched terracotta hipped roof with eaves, fascia, corbels & ridge cap!
      smartTerracottaRoof(ring, yBodyTop, fid, { matFascia: matWarmSand, eaveOut: 1.15, rise: isLow ? 3.2 : 4.2 });
      if (FT[fid]) FT[fid].top = yBodyTop + (isLow ? 3.6 : 4.8);
    });
  }

  /* 5) GEDUNG PANCASILA (1830, J. Tromp — Indies Empire Neoclassical Heritage Palace at Kemenlu RI!) */
  addDet('w1201802725', ({ fid, ring, cx, cz }) => {
    const o = obbOf(ring);
    const podH = 1.45, bodyH = 9.2;
    // Stepped classical limestone podium base
    LMK.put(matGraniteLt, ext([TEC.offsetRing(ring, 0.85)], -0.25, podH * 0.5), fid);
    LMK.put(matColWhite,  ext([TEC.offsetRing(ring, 0.45)], podH * 0.5, podH), fid);
    // Main Indies Empire Neoclassical white-stucco body with deep perimeter recessed galleries
    LMK.put(matColWhite, ext([TEC.offsetRing(ring, -0.35)], podH, podH + bodyH), fid);
    // Continuous upper classical architrave, frieze & protruding dentil cornice
    LMK.put(matColWhite, ext([TEC.offsetRing(ring, 0.32)], podH + bodyH - 0.85, podH + bodyH + 0.15), fid);
    LMK.put(matTravertine, ext([TEC.offsetRing(ring, 0.48)], podH + bodyH + 0.15, podH + bodyH + 0.45), fid);

    // Grand Front Ceremonial Portico facing Jl. Taman Pejambon (West-North-West) with 8 Fluted Ionic Columns & Pediment!
    const eFront = TEC.pickEdge(ring, -1, -0.25, 12);
    if (eFront) {
      const pFr = frame(eFront.mx, eFront.mz, Math.atan2(eFront.nx, eFront.nz)); // +u points OUTWARD!
      const pW = Math.min(20.5, eFront.l * 0.62);
      const pD = 5.4;
      // Extended marble portico platform + 5 ceremonial entry stairs
      LMK.put(matColWhite, box(pFr, pD * 0.5, 0, 0, pD + 0.6, podH, pW + 1.2), fid);
      for (let st = 0; st < 5; st++) {
        LMK.put(matGraniteLt, box(pFr, pD + 0.35 + st * 0.48, 0, 0, 0.52, podH * (1 - st / 5), pW - 2.0 + st * 0.3), fid);
      }
      // 8 Ionic Classical Columns supporting the portico
      for (let k = 0; k < 8; k++) {
        const dv = -pW * 0.46 + (k / 7) * (pW * 0.92);
        const [qx, qz] = pFr.P(pD - 0.55, dv);
        ORN.col(qx, qz, podH, bodyH - 1.1, 0.36, 'ionic', fid, matColWhite, pFr.ry);
      }
      // Full Classical Neoclassical Pediment with Golden Garuda Pancasila relief inside tympanum!
      ORN.pediment(pFr, -0.4, pD, 0, podH + bodyH - 1.1, pW + 0.6, fid, {
        mat: matColWhite, roofMat: matTerraRoof, entH: 1.15, pH: pW * 0.14, garuda: true,
      });
      // Verified golden 3D "GEDUNG PANCASILA" lettering proud on white classical front frieze (kemlu_main.jpg)
      LMK.put(matAluDark, box(pFr, pD + 0.16, 0, podH + bodyH - 0.88, 0.14, 0.94, Math.min(13.2, pW * 0.72)), fid);
      const [gxT, gzT] = pFr.P(pD + 0.30, 0);
      put3DText(LMK, mat3dGld, 'GEDUNG PANCASILA', gxT, podH + bodyH - 0.80, gzT, eFront.nx, eFront.nz, 0.78, 0.16, fid, 0.18, 0.06);
      // Ceremonial Flagpole standing on the front forecourt lawn
      const [fx, fz] = pFr.P(pD + 11.5, 0);
      putFlagpole(fx, fz, 12.5, fid);
    }

    // Perimeter Indies Empire Krepyak Louvered Windows & Classical Balustrades on all facades
    for (const e of TEC.polyEdges(ring, 8.0)) {
      const nWin = Math.max(3, Math.floor((e.l - 4.0) / 4.2));
      for (let k = 0; k < nWin; k++) {
        const u = 2.4 + (k + 0.5) * ((e.l - 4.8) / nWin);
        ORN.krepyakWin(e.fr, u, e.outS * 0.12, podH + 2.4, 1.45, 3.4, fid, matDipGlass, matColWhite);
      }
      ORN.balustrade(e.fr, 1.5, e.l - 1.5, e.outS * 0.25, podH + bodyH + 0.45, 0.95, fid, matColWhite, true);
    }
    // Authentic Dutch Colonial Hipped Terracotta Roof
    smartTerracottaRoof(ring, podH + bodyH + 0.35, fid, { matFascia: matColWhite, eaveOut: 1.25, rise: 4.8 });
    if (FT[fid]) FT[fid].top = podH + bodyH + 5.5;
  });

  /* 6) KOMPLEKS KEMENLU RI — TOWER UTAMA (39.5m, Perentjana Djaja 1975 / Parama Loka 1990),
        ROESLAN ABDULGANI (31.5m), PELAYANAN TERPADU (13.5m), GARUDA (11m), KANTIN (8.5m) */
  addDet('w494607321', ({ fid, ring, r }) => {
    const holes = r.r.length > 1 ? orient(r.r.map(pts2)).slice(1) : null;
    const rCham = TEC.chamferRing(ring, 0.65);
    const yRoof = 38.0;
    // Verified crisp bright-white horizontal precast ribbon bands + deeply recessed continuous dark strip glazing + blank white shear end-walls (kemlu_main.jpg!)
    TEC.ribbonStripWall(rCham, 0, yRoof, fid, {
      matSpandrel: matColWhite,
      matGlass: matDipGlass,
      matMullion: matAluDark,
      matPlinth: matGranitePl,
      matReveal: matIvoryStone,
      floorH: 3.35,
      spandrelH: 1.62,
      recess: 0.78,
      mullionBay: 2.5,
      plinthH: 3.8,
      endWallMaxL: 16.5,
      cornerShearW: 2.1,
    });
    // Clean white parapet + light weathered concrete deck + wall-aligned flush mechanical louver screen + twin diplomatic radio masts (ZERO crooked overhanging box!)
    TEC.roofAssembly(rCham, yRoof, fid, {
      kind: 'flat_parapet',
      matParapet: matColWhite,
      matCoping: matIvoryStone,
      matDeck: matRoofLight,
      matMech: matAluDark,
      matLouver: matAluSilver,
      parapetH: 1.45,
      parapetT: 0.54,
      withPenthouse: true,
      penthouseH: 1.85,
      withAntennas: true,
      holes,
    });
    const eEnt = TEC.pickEdge(rCham, -1, 0.15, 14);
    const pc = TEC.groundedPorteCochere(eEnt, fid, {
      matDeck: matGraniteLt, matColumn: matColWhite, matFascia: matAluDark,
      matSoffit: matTeakWood, matGlow: lbGlow, width: 20, depth: 5.4, clearH: 5.4, nCols: 4,
    });
    if (pc) {
      const sKem = mkOfficialLogoMat(ctx, 'garuda-pancasila', {
        mode: 'badge-text', bg: '#1e242c', fg: '#f6f4ec', accent: '#c9a342',
        title: 'KEMENTERIAN LUAR NEGERI', sub: 'REPUBLIK INDONESIA', wPx: 1024, hPx: 256,
      });
      const pcFr = frame(pc.frontX, pc.frontZ, Math.atan2(-pc.nx, pc.nz));
      mountLogoOnFrame(ctx, pcFr, 0, 0.14, pc.midY, 13.0, 2.15, 0, sKem, { label: 'Kemenlu_Canopy' });
    }
    if (FT[fid]) FT[fid].top = 41.5;
  });

  // Kemenlu RI sibling office & heritage wings (unified crisp white Perentjana Djaja ribbon language + terracotta heritage pavilions!)
  for (const [id, H, isPitch] of [
    ['w122152151', 31.5, false], // Gedung Roeslan Abdulgani
    ['w122152068', 13.5, false], // Gedung Pelayanan Terpadu
    ['r7319360',   10.5, true],  // Gedung Garuda
    ['w1215072311', 8.2, true],  // Kantin Diplomasi
  ]) {
    addDet(id, ({ fid, ring, r }) => {
      const holes = r.r.length > 1 ? orient(r.r.map(pts2)).slice(1) : null;
      const rUse = isPitch ? ring : TEC.chamferRing(ring, 0.65);
      const yTop = isPitch ? H - 2.6 : H - 1.35;
      if (isPitch) {
        TEC.recessedBayWall(rUse, 0, yTop, fid, {
          matFrame: matColWhite, matGlass: matDipGlass, matAccent: matIvoryStone, matPlinth: matGranitePl,
          plinthH: 1.3, floorH: 3.55, bayW: 4.2, recess: 0.66, spandrelH: 0.96, pierW: 0.50, browD: 0.32, cornerPierW: 1.35,
        });
        smartTerracottaRoof(rUse, yTop, fid, { matFascia: matColWhite, eaveOut: 1.05, rise: 3.1 });
      } else {
        TEC.ribbonStripWall(rUse, 0, yTop, fid, {
          matSpandrel: matColWhite, matGlass: matDipGlass, matMullion: matAluDark, matPlinth: matGranitePl, matReveal: matIvoryStone,
          floorH: 3.35, spandrelH: 1.58, recess: 0.72, mullionBay: 2.5, plinthH: 2.8, endWallMaxL: 13.5, cornerShearW: 1.75,
        });
        TEC.roofAssembly(rUse, yTop, fid, {
          kind: 'flat_parapet', matParapet: matColWhite, matCoping: matIvoryStone, matDeck: matRoofLight,
          matMech: matAluDark, matLouver: matAluSilver, parapetH: 1.35, parapetT: 0.50,
          withPenthouse: H >= 24, penthouseH: 1.80, holes,
        });
        const eEnt = TEC.pickEdge(rUse, -1, 0, 10);
        TEC.groundedPorteCochere(eEnt, fid, {
          matDeck: matGraniteLt, matColumn: matColWhite, matFascia: matAluDark,
          matSoffit: matTeakWood, matGlow: lbGlow, width: 13.5, depth: 4.4, clearH: 4.5, nCols: 3,
        });
      }
      if (FT[fid]) FT[fid].top = H + 2.0;
    });
  }

  /* 6B) HOTEL BOROBUDUR JAKARTA — GARDEN WING APARTMENTS (w1162337666, w122152271, w122152167)
         VERIFIED via garden_wing.jpg (1920x1277): 6-story (20.5m) stepped sawtooth crisp-white tropical resort
         apartments with sculptural cantilevered chamfered white planter balconies, lush balcony greenery,
         top-floor terracotta eave canopies, & ZERO oversized dark roof slabs! */
  for (const id of ['w1162337666', 'w122152271', 'w122152167']) {
    addDet(id, ({ fid, ring }) => {
      const yTop = 19.35;
      TEC.steppedBalconyWall(ring, 0, yTop, fid, {
        matWall: matColWhite,
        matGlass: matDipGlass,
        matAccent: matTeakWood,
        matPlinth: matGraniteLt,
        matFoliage: matLawnRich,
        matCanopyTile: matTerraRoof,
        matWood: matTeakWood,
        floorH: 3.15,
        recess: 0.78,
        balcProj: 0.88,
        plinthH: 0.45,
        minBalcEdgeL: 3.8,
      });
      // Light tan/cream flat concrete roof + pitched terracotta corner accents (verified Google Maps satellite!)
      TEC.roofAssembly(ring, yTop, fid, {
        kind: 'flat_parapet',
        matParapet: matColWhite,
        matCoping: matIvoryStone,
        matDeck: matTravertine,
        parapetH: 1.05,
        parapetT: 0.46,
        withPenthouse: false,
      });
      // Narrow raised head over the cream roof. No repeated roof gardens visible on these three blocks.
      const sb=TEC.safeRoofBox(ring,{maxW:14,maxD:5.7,minW:4,minD:3,margin:2.2});
      if(sb){LMK.put(matIvoryStone,box(sb.fr,sb.cu,sb.cv,yTop+.04,sb.pw*.78,1.1,sb.pd*.62),fid);
        LMK.put(matTravertine,box(sb.fr,sb.cu,sb.cv,yTop+1.14,sb.pw*.80,.14,sb.pd*.68),fid);}
      // Resort garden entrance canopy facing Hotel Borobudur's central oasis
      const eEnt = TEC.pickEdge(ring, 0.7, -0.7, 5.5);
      if (eEnt) {
        TEC.groundedPorteCochere(eEnt, fid, {
          matDeck: matGraniteLt, matColumn: matColWhite, matFascia: matTeakWood,
          matSoffit: matTeakWood, matGlow: lbGlow, width: Math.min(8.5, eEnt.l * 0.78), depth: 3.4, clearH: 3.6, nCols: 2,
        });
      }
      if (FT[fid]) FT[fid].top = yTop + 1.8;
    });
  }

  /* 7) KOMPLEKS RSPAD GATOT SOEBROTO — PAVILIUN KARTIKA VVIP (28m), GEDUNG UTAMA (28m) & ALL HOSPITAL WINGS */
  for (const [id, H, isHero, label] of [
    ['w490042566', 28.0, true,  'PAVILIUN KARTIKA'],
    ['r15726125',  28.0, true,  'RSPAD GATOT SOEBROTO'],
    ['r19249154',  21.0, false, null],
    ['w1394939688',17.5, false, null],
    ['w1394939689',17.5, false, null],
    ['w1394939698',14.0, false, null],
    ['w1162704308',21.0, false, null],
    ['w122152129', 21.0, false, null],
    ['w491288995', 21.0, false, null],
    ['r7319357',   21.0, false, null],
    ['r7319359',   21.0, false, null],
    ['w490032577', 14.5, false, null],
    ['w490035260', 14.0, false, null],
  ]) {
    addDet(id, ({ fid, ring, r, cx, cz }) => {
      const holes = r.r.length > 1 ? orient(r.r.map(pts2)).slice(1) : null;
      const rCham = TEC.chamferRing(ring, 0.85);
      const yTop = H - 1.4;
      TEC.recessedBayWall(rCham, 0, yTop, fid, {
        matFrame: isHero ? matIvoryStone : matWarmSand,
        matGlass: matMedGlass,
        matAccent: matAluSilver,
        matPlinth: matGranitePl,
        plinthH: isHero ? 3.2 : 1.8,
        floorH: 3.6, bayW: 4.2, recess: 0.70, spandrelH: 1.0, pierW: 0.50, browD: 0.44, cornerPierW: 1.5,
        holes,
      });
      TEC.roofAssembly(rCham, yTop, fid, {
        kind: 'flat_parapet', matParapet: matIvoryStone, matCoping: matColWhite, matDeck: matRoofLight,
        matMech: matAluDark, matLouver: matAluSilver, matAccent: isHero ? matMedTeal : null,
        parapetH: 1.45, parapetT: 0.54, withPenthouse: H >= 17, penthouseH: 2.0, withHelipad: isHero, matHeli: matHeliYellow, holes,
      });
      if (isHero) {
        const eEnt = TEC.pickEdge(rCham, -0.7, -0.7, 12);
        const pc = TEC.groundedPorteCochere(eEnt, fid, {
          matDeck: matGraniteLt, matColumn: matIvoryStone, matFascia: matMedTeal,
          matSoffit: matColWhite, matGlow: lbGlow, width: 18, depth: 5.4, clearH: 5.0, nCols: 4,
        });
        if (pc && label) {
          const sMed = mkCutoutWordmarkMat(ctx, label, {
            sub: 'RSPAD GATOT SOEBROTO · PUSKESAD',
            color: '#f6faf8', subColor: '#bde8dc', wPx: 1024, hPx: 256,
          });
          const pcFr = frame(pc.frontX, pc.frontZ, Math.atan2(-pc.nx, pc.nz));
          mountLogoOnFrame(ctx, pcFr, 0, 0.14, pc.midY, 12.2, 1.85, 0, sMed, { label: 'RSPAD_' + id });
        }
        if (id === 'w490042566') {
          put3DTextOnRing(LMK, ctx.edges, mat3dWht, 'RSPAD', rCham, cx, cz, -1, 0, yTop + 0.15, 2.2, 0.36, fid, 0.14, 0.32, {
            minL: 16, carrierMat: matMedTeal,
          });
          if (eEnt) {
            const [px, pz] = eEnt.fr.P(eEnt.l * 0.20, eEnt.outS * 7.8);
            const py = TEC.monumentPylon(px, pz, eEnt.nx, eEnt.nz, fid, {
              matBase: matGranitePl, matBody: matMedTeal, matTrim: matAluSilver, matAccent: matHeliYellow, w: 5.2, h: 2.9, d: 0.68,
            });
            const sPy = mkCutoutWordmarkMat(ctx, 'RSPAD GATOT SOEBROTO', {
              sub: 'RUMAH SAKIT KEPRESIDENAN RI', color: '#f6faf8', subColor: '#ffe794', wPx: 1024, hPx: 256,
            });
            mountLogoOnFrame(ctx, py.fr, 0, 0.37, py.midY, 4.7, 1.55, 0, sPy, { label: 'RSPAD_Pylon' });
          }
        }
      }
      if (FT[fid]) FT[fid].top = H + (isHero ? 4.8 : 2.6);
    });
  }

  /* 7B) ASRAMA PUTRI RSPAD GATOT SOEBROTO (8F) + SMK FARMASI & AKADEMI KESEHATAN GIGI PUSKESAD (3F)
         Rebuilt 1:1 from OSM way/490035263 + Google Maps Satellite + May 2025 Street View (final_step_54.png).
         Eliminates the bogus stacked terracotta double-hip pyramid & corner chimney artifact. */
  addDet('w490035263', ({ fid, ring }) => {
    const ux = 864 - 805.5, uz = -973 - (-926);
    const fr = frame(830, -970, Math.atan2(uz, ux)); // +u = NE (Jl. Abdul Rahman Saleh), +v = SE
    const matCreamWall = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe6ddc8, roughness: 0.58, metalness: 0.03 }), 'ditCream', { scale: 0.36, wetK: 0.20 });
    const matMetalRoof = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xbac2c8, roughness: 0.42, metalness: 0.38 }), 'ditMetRf', { scale: 0.38, wetK: 0.18 });
    const matSoffitDk  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x26282a, roughness: 0.72, metalness: 0.14 }), 'ditSoff',  { scale: 0.40, wetK: 0.22 });
    const matCourtRed  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xa33f36, roughness: 0.78, metalness: 0.02 }), 'ditCrtR',  { scale: 0.44, wetK: 0.24 });
    const matCourtGrn  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2f6b47, roughness: 0.80, metalness: 0.02 }), 'ditCrtG',  { scale: 0.44, wetK: 0.24 });
    const matMaroonSg  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x5c1f2c, roughness: 0.48, metalness: 0.12 }), 'ditMrnSg', { scale: 0.38, wetK: 0.18 });
    const matBlueSg    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1d4d88, roughness: 0.44, metalness: 0.16 }), 'ditBluSg', { scale: 0.38, wetK: 0.18 });

    // 1) Grounded base plinth & paved courtyard deck (embedded to -0.15 m, zero terrain Z-fighting)
    LMK.put(matGranitePl, ext([ring], -0.15, 0.36), fid);
    LMK.put(matAsphaltLot, box(fr, -21.2, -6.9, -0.15, 50.8, 0.49, 13.5), -1); // Open SW courtyard
    // Red-and-green painted outdoor basketball court at the open SW courtyard end
    LMK.put(matCourtGrn, box(fr, -28.0, -7.0, 0.33, 24.0, 0.05, 11.4), -1);
    LMK.put(matCourtRed, box(fr, -28.0, -7.0, 0.37, 19.6, 0.04, 8.8), -1);
    for (const [lu, lv, lw, ld] of [
      [-28.0, -11.35, 19.6, 0.12], [-28.0, -2.65, 19.6, 0.12],
      [-37.75, -7.0, 0.12, 8.8], [-18.25, -7.0, 0.12, 8.8], [-28.0, -7.0, 0.12, 8.8],
    ]) LMK.put(matColWhite, box(fr, lu, lv, 0.41, lw, 0.02, ld), -1);
    for (const hx of [-37.5, -18.5]) {
      LMK.put(matAluDark, cyl(...fr.P(hx, -7.0), 0.36, 3.05, 0.07, 0.06, 6), -1);
      LMK.put(matColWhite, box(fr, hx + (hx < -28 ? 0.5 : -0.5), -7.0, 2.85, 0.08, 0.95, 1.45), -1);
    }

    // 2) Wing A: Asrama Putri RSPAD Gatot Soebroto (tall 8F cream concrete slab, NW leg u=-15.7..+27.0, v=-32.9..-14.0)
    const aU = 5.65, aV = -23.45, aL = 42.7, aW = 18.9, aH = 26.8;
    LMK.put(matCreamWall, box(fr, aU, aV, 0.36, aL, aH - 0.36, aW), fid);
    // Horizontal recessed window bands & cream concrete floor ledges (8 floors @ 3.25 m)
    for (let fl = 0; fl < 8; fl++) {
      const yf = 1.0 + fl * 3.20;
      LMK.put(matMedGlass,  box(fr, aU, -32.93, yf, aL - 2.4, 1.55, 0.16), fid);
      LMK.put(matMedGlass,  box(fr, aU, -13.97, yf, aL - 2.4, 1.55, 0.16), fid);
      LMK.put(matIvoryStone, box(fr, aU, aV, yf - 0.22, aL + 0.32, 0.24, aW + 0.32), fid);
      // Street-facing NE stairwell wall (u=+27.0): dark metal grille openings + projecting concrete rain hoods!
      if (fl >= 1 && fl < 8) {
        for (const gv of [-28.5, -23.4, -18.3]) {
          LMK.put(matAluDark,    box(fr, 27.03, gv, yf, 0.12, 1.80, 1.75), fid);
          LMK.put(matIvoryStone, box(fr, 27.32, gv, yf + 1.78, 0.68, 0.20, 2.15), fid);
        }
      }
    }
    // Wing A Roof: light-grey corrugated gabled metal roof on SW/main span + flat concrete deck on NE end
    LMK.put(matRoofLight, box(fr, aU, aV, aH, aL + 0.24, 0.28, aW + 0.24), fid);
    for (const side of [-1, 1]) {
      const [px, pz] = fr.P(-0.2, aV + side * (aW * 0.255));
      LMK.put(matMetalRoof, new THREE.BoxGeometry(30.6, 0.22, aW * 0.54)
        .rotateX(-side * 0.22).rotateY(fr.ry).translate(px, aH + 1.32, pz), fid);
    }
    LMK.put(matAluSilver, box(fr, -0.2, aV, aH + 2.38, 30.8, 0.24, 0.42), fid); // crisp central gable ridge
    // Flat NE concrete roof terrace + 5 oval vents + lightning rods
    for (const [vx, vz] of [[18.5, -27.5], [21.0, -24.0], [23.2, -20.5], [18.8, -19.5], [23.0, -27.0]]) {
      LMK.put(matAluDark, cyl(...fr.P(vx, vz), aH + 0.28, 0.42, 0.62, 0.58, 10), fid);
    }
    for (const lv of [-29.0, -18.0]) LMK.put(matAluSilver, cyl(...fr.P(25.2, lv), aH + 0.28, 2.6, 0.06, 0.02, 6), fid);

    // 3) Wing B: SMK Farmasi & Akademi Kesehatan Gigi Puskesad (3F cream concrete wing, SE leg u=-46.7..+28.4, v=-0.3..+19.0)
    const bU = -9.15, bV = 9.35, bL = 75.1, bW = 19.3, bH = 11.4;
    LMK.put(matCreamWall, box(fr, bU, bV, 0.36, bL, bH - 0.36, bW), fid);
    for (let fl = 0; fl < 3; fl++) {
      const yf = 1.2 + fl * 3.55;
      LMK.put(matMedGlass,   box(fr, bU, 19.03, yf, bL - 3.0, 1.65, 0.16), fid);
      LMK.put(matMedGlass,   box(fr, bU, -0.33, yf, bL - 3.0, 1.65, 0.16), fid);
      LMK.put(matIvoryStone, box(fr, bU, bV, yf - 0.22, bL + 0.30, 0.22, bW + 0.30), fid);
      for (let wu = -42.0; wu <= 24.0; wu += 4.4) {
        LMK.put(matCreamWall, box(fr, wu, 19.12, yf - 0.20, 0.42, 2.15, 0.26), fid);
        LMK.put(matCreamWall, box(fr, wu, -0.42, yf - 0.20, 0.42, 2.15, 0.26), fid);
      }
    }
    // Deep overhanging flat concrete eaves with dark underside + low-pitched light-grey roof + raised 4F stairhead
    LMK.put(matSoffitDk,  box(fr, bU, bV, bH - 0.12, bL + 2.30, 0.22, bW + 2.30), fid);
    LMK.put(matRoofLight, box(fr, bU, bV, bH + 0.10, bL + 2.36, 0.30, bW + 2.36), fid);
    LMK.put(matColWhite,  box(fr, bU, bV, bH + 0.40, bL + 2.40, 0.18, bW + 2.40), fid);
    LMK.put(matCreamWall, box(fr, -4.5, bV, bH + 0.40, 12.6, 2.75, 9.2), fid);
    LMK.put(matRoofLight, box(fr, -4.5, bV, bH + 3.15, 13.4, 0.28, 10.0), fid);
    // Verified NE street-facing signboards (Street View Mei 2025: blue gold SMK FARMASI PUSKESAD + maroon Akademi Kesehatan Gigi!)
    const sFarmasi = mkCutoutWordmarkMat(ctx, 'SMK FARMASI PUSKESAD', {
      color: '#f7d86c', subColor: '#e8eff8', wPx: 1024, hPx: 256,
    });
    const sGigi = mkCutoutWordmarkMat(ctx, 'AKADEMI KESEHATAN GIGI', {
      sub: 'PUSKESAD TNI AD', color: '#f7d86c', subColor: '#f2e4e4', wPx: 1024, hPx: 256,
    });
    mountLogoOnFrame(ctx, fr, 28.50, 4.2, 8.85, 7.6, 1.85, Math.PI * 0.5, sFarmasi, { mat: matBlueSg, depth: 0.18, fid });
    mountLogoOnFrame(ctx, fr, 28.50, 13.2, 8.85, 8.2, 1.85, Math.PI * 0.5, sGigi, { mat: matMaroonSg, depth: 0.18, fid });

    // 4) Low 1F linking wing + white breeze-block (roster) partition wall + corrugated courtyard walkway canopy
    LMK.put(matCreamWall, box(fr, 14.8, -7.15, 0.36, 21.4, 3.85, 13.7), fid);
    LMK.put(matRoofLight, box(fr, 14.8, -7.15, 4.21, 21.8, 0.24, 14.1), fid);
    // White roster wall across NE courtyard face (exact match to final_step_54.png)
    LMK.put(matColWhite,  box(fr, 26.2, -7.15, 0.36, 0.32, 2.35, 13.6), -1);
    for (let rv = -12.8; rv <= -1.4; rv += 1.9) {
      LMK.put(matAluDark, box(fr, 26.38, rv, 0.85, 0.08, 1.45, 1.25), -1);
    }
    // Corrugated metal walkway canopy spanning the gap right in front of Asrama Putri
    LMK.put(matMetalRoof, box(fr, 28.2, -13.2, 3.25, 3.8, 0.14, 12.6), -1);
    for (const cv of [-18.5, -13.2, -7.9]) {
      LMK.put(matAluSilver, cyl(...fr.P(29.8, cv), 0.22, 3.05, 0.07, 0.07, 6), -1);
    }

    // 5) Dark-green iron picket fence, white pillars ("ASRAM 16") & trimmed hedge along NE street frontage
    LMK.put(matColWhite,  box(fr, 29.8, -7.0, 0.0, 0.38, 0.55, 22.0), -1);
    LMK.put(matForestIron, box(fr, 29.8, -7.0, 0.55, 0.10, 1.45, 21.6), -1);
    LMK.put(matLeafD,     box(fr, 30.65, -7.0, 0.12, 0.85, 0.72, 18.0), -1);
    for (const pv of [-18.0, -10.5, -3.5, 4.0]) {
      LMK.put(matColWhite, box(fr, 29.8, pv, 0.0, 0.72, 2.25, 0.72), -1);
    }
    const sAsram = mkCutoutWordmarkMat(ctx, 'ASRAM 16', { color: '#c42428', wPx: 512, hPx: 128 });
    mountLogoOnFrame(ctx, fr, 30.18, -10.5, 1.55, 0.68, 0.42, Math.PI * 0.5, sAsram, { label: 'Asram16_Pillar' });

    if (FT[fid]) FT[fid].top = aH + 2.8;
  });

  /* 8) RSPAD LOW-RISE / HERITAGE COURTYARD PAVILIONS (w490032576, w490032578, r19249155, etc.)
        Replaces giant dull flat grey slabs on the right half of Alex's screenshot with articulated
        cream-stucco colonial-tropical hospital wings & courtyard-safe terracotta hipped roofs! */
  for (const [id, H, wideRoof] of [
    ['r19249155',  12.5, true],
    ['w490032576', 10.2, true],
    ['w490032578', 10.2, true],
    ['w1394939690',10.2, false],
    ['w490035262', 10.2, false],
    ['w490042570', 10.0, false],
    ['w490035255', 10.0, false],
    ['w157490757', 10.5, false], // Rumah Duka Sentosa
    ['w490032590', 10.2, false], // Wisma Bermis RSPAD
    ['w485453687', 13.0, false],
    ['w485453691', 10.5, false],
    ['w490042546', 10.5, false],
    ['w490042571', 10.5, false],
  ]) {
    addDet(id, ({ fid, ring }) => {
      const yEave = H - 2.4;
      TEC.recessedBayWall(ring, 0, yEave, fid, {
        matFrame: matColWhite, matGlass: matMedGlass, matAccent: matMedTeal, matPlinth: matGranitePl,
        plinthH: 1.2, floorH: 3.4, bayW: 4.4, recess: 0.64, spandrelH: 0.92, pierW: 0.48, browD: 0.30, cornerPierW: 1.25,
      });
      smartTerracottaRoof(ring, yEave, fid, {
        matFascia: matColWhite,
        eaveOut: wideRoof ? 1.15 : 0.95,
        ridgeInset: wideRoof ? 7.6 : 3.8,
        rise: wideRoof ? 4.4 : 3.3,
      });
      if (id === 'r19249155' || id === 'w157490757') {
        const eEnt = TEC.pickEdge(ring, -1, 0, 10);
        TEC.groundedPorteCochere(eEnt, fid, {
          matDeck: matGraniteLt, matColumn: matColWhite, matFascia: matMedTeal,
          matSoffit: matTeakWood, matGlow: lbGlow, width: 12.5, depth: 4.6, clearH: 4.2, nCols: 3,
        });
      }
      if (FT[fid]) FT[fid].top = yEave + 3.6;
    });
  }

  /* 8B) HOTEL BOROBUDUR INDOOR TENNIS HALL & HELIPAD (w490035247), UTILITY CHILLER PLANT (w485453684),
          HELIPAD ANNEX (w485453683), & MASJID AT-THAHIRAH (w485453688) — verified 1:1 from final_step_389.png! */
  addDet('w490035247', ({ fid, ring }) => {
    const matDarkBrownRf = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4f433b, roughness: 0.72, metalness: 0.24 }), 'hbInRf', { scale: 0.42, wetK: 0.22 });
    const matHeliGreen   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x26633c, roughness: 0.78, metalness: 0.04 }), 'hbHeliG', { scale: 0.42, wetK: 0.24 });
    LMK.put(matGranitePl, ext([ring], -0.15, 0.9), fid);
    LMK.put(matWarmSand,  ext([ring], 0.9, 8.6), fid);
    LMK.put(matDarkBrownRf, ext([ring], 8.6, 9.2), fid);
    // Twin-ridge dark brown-grey indoor tennis roof (west hall: ~944..983, -1089..-1049)
    const tf = frame(964, -1069, -0.20);
    for (const s of [-1, 1]) {
      const [rx, rz] = tf.P(s * 8.6, 0);
      LMK.put(matDarkBrownRf, new THREE.BoxGeometry(19.5, 0.28, 39.2).rotateZ(-s * 0.22).rotateY(tf.ry).translate(rx, 10.6, rz), fid);
    }
    LMK.put(matAluSilver, box(tf, 0, 0, 12.6, 0.55, 0.30, 39.4), fid);
    // Green rooftop helipad ('H' inside white circle) on NE shoulder [975..1010, -1111..-1080]
    const hf = frame(992, -1096, -0.20);
    LMK.put(matHeliGreen, box(hf, 0, 0, 9.18, 22.0, 0.16, 22.0), fid);
    LMK.put(matColWhite,  new THREE.RingGeometry(8.1, 8.85, 32).rotateX(-Math.PI * 0.5).translate(992, 9.38, -1096), fid);
    LMK.put(matColWhite,  box(hf, -2.5, 0, 9.35, 1.05, 0.05, 8.4), fid);
    LMK.put(matColWhite,  box(hf,  2.5, 0, 9.35, 1.05, 0.05, 8.4), fid);
    LMK.put(matColWhite,  box(hf,  0.0, 0, 9.35, 4.60, 0.05, 1.05), fid);
    if (FT[fid]) FT[fid].top = 13.0;
  });

  addDet('w485453683', ({ fid, ring }) => {
    LMK.put(matGranitePl, ext([ring], -0.15, 0.6), fid);
    LMK.put(matWarmSand,  ext([ring], 0.6, 6.8), fid);
    LMK.put(matRoofDeck,  ext([ring], 6.8, 7.4), fid);
    if (FT[fid]) FT[fid].top = 7.6;
  });

  addDet('w485453684', ({ fid, ring }) => {
    const matTealMetal = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2a5452, roughness: 0.56, metalness: 0.34 }), 'hbChlTl', { scale: 0.40, wetK: 0.22 });
    LMK.put(matGranitePl, ext([ring], -0.15, 0.8), fid);
    LMK.put(matWarmSand,  ext([ring], 0.8, 7.6), fid);
    const cf = frame(1036, -1076, -0.14);
    for (const s of [-1, 1]) {
      const [rx, rz] = cf.P(0, s * 5.6);
      LMK.put(matTealMetal, new THREE.BoxGeometry(47.0, 0.26, 12.6).rotateX(-s * 0.22).rotateY(cf.ry).translate(rx, 9.1, rz), fid);
    }
    LMK.put(matAluSilver, box(cf, 0, 0, 10.45, 47.4, 0.22, 0.45), fid);
    // Row of rooftop cooling towers / chillers along south edge
    for (let u = -18; u <= 18; u += 6) {
      LMK.put(matAluSilver, box(cf, u, 8.2, 7.6, 4.2, 1.5, 3.2), fid);
      LMK.put(matAluDark,   cyl(...cf.P(u, 8.2), 9.1, 0.28, 1.15, 1.15, 12), fid);
    }
    if (FT[fid]) FT[fid].top = 10.8;
  });

  addDet('w485453688', ({ fid, ring, cx, cz }) => {
    const matJogloDk = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b3e42, roughness: 0.72, metalness: 0.16 }), 'hbMsqDk', { scale: 0.42, wetK: 0.24 });
    LMK.put(matGraniteLt, ext([ring], -0.15, 0.52), fid);
    LMK.put(matIvoryStone, ext([ring], 0.52, 5.2), fid);
    // Tiered dark-grey pyramidal joglo roof + golden crescent finial (Masjid At-Thahirah)
    LMK.put(matJogloDk, new THREE.ConeGeometry(13.8, 3.2, 4).rotateY(0.65).translate(cx, 6.8, cz), fid);
    LMK.put(matColWhite, new THREE.BoxGeometry(10.8, 1.1, 10.8).rotateY(0.65).translate(cx, 8.2, cz), fid);
    LMK.put(matJogloDk, new THREE.ConeGeometry(8.6, 3.0, 4).rotateY(0.65).translate(cx, 10.1, cz), fid);
    LMK.put(goldM,      cyl(cx, cz, 11.5, 1.4, 0.14, 0.05, 8), fid);
    if (FT[fid]) FT[fid].top = 12.9;
  });

  /* 9) MUSEUM KEBANGKITAN NASIONAL / EKS-STOVIA (1902 — w199034580, w199034578, w491288992) */
  for (const [id, H, isMain] of [
    ['w199034580', 9.2, true],
    ['w199034578', 8.6, false],
    ['w491288992', 8.6, false],
  ]) {
    addDet(id, ({ fid, ring }) => {
      const yEave = H - 2.6;
      LMK.put(matGranitePl, ext([TEC.offsetRing(ring, 0.32)], -0.25, 0.95), fid);
      TEC.recessedBayWall(ring, 0.95, yEave, fid, {
        matFrame: matColWhite, matGlass: matDipGlass, matAccent: matTeakWood,
        floorH: 4.2, bayW: 3.8, recess: 0.72, spandrelH: 0.86, pierW: 0.46, browD: 0.24, cornerPierW: 1.2,
      });
      for (const e of TEC.polyEdges(ring, 8.0)) {
        const nW = Math.max(2, Math.floor((e.l - 3.0) / 4.4));
        for (let k = 0; k < nW; k++) {
          const u = 1.8 + (k + 0.5) * ((e.l - 3.6) / nW);
          ORN.krepyakWin(e.fr, u, e.outS * 0.10, 2.2, 1.25, 2.6, fid, matDipGlass, matColWhite);
        }
      }
      smartTerracottaRoof(ring, yEave, fid, { matFascia: matColWhite, eaveOut: 1.15, ridgeInset: 3.2, rise: 3.4 });
      if (isMain) {
        const eEnt = TEC.pickEdge(ring, -1, 0, 12);
        const pc = TEC.groundedPorteCochere(eEnt, fid, {
          matDeck: matGraniteLt, matColumn: matColWhite, matFascia: matColWhite,
          matSoffit: matTeakWood, matGlow: lbGlow, width: 12.0, depth: 4.4, clearH: 4.2, nCols: 4,
        });
        if (pc) {
          const sStovia = mkCutoutWordmarkMat(ctx, 'MUSEUM KEBANGKITAN NASIONAL', {
            sub: 'EKS-STOVIA 1902 · CAGAR BUDAYA', color: '#242018', subColor: '#6f4b2b', wPx: 1024, hPx: 256, dayGlow: 0.04, nightGain: 0.7,
          });
          const pcFr = frame(pc.frontX, pc.frontZ, Math.atan2(-pc.nx, pc.nz));
          mountLogoOnFrame(ctx, pcFr, 0, 0.14, pc.midY, 10.5, 1.5, 0, sStovia, { label: 'STOVIA_Sign' });
        }
      }
      if (FT[fid]) FT[fid].top = yEave + 3.8;
    });
  }

  /* 10) KEMENTERIAN AGAMA RI (`w28705058`, 28m, 1985 Ir. Indrawati Setijoso + Decenta Studio Bandung)
         & GEDUNG SASANA AMAL BAKTI (`w122152292`, 14.5m octagonal ceremonial auditorium) */
  addDet('w28705058', ({ fid, ring, r, cx, cz }) => {
    const holes = r.r.length > 1 ? orient(r.r.map(pts2)).slice(1) : null;
    const rCham = TEC.chamferRing(ring, 0.65);
    const yTop = 26.4;
    const eEnt=TEC.pickEdge(rCham,.89,-.45,24);
    // VERIFIED via kemenag_1985.jpg: 8-story crisp off-white International-Style horizontal ribbon facade (NO fake terracotta hipped roof!)
    TEC.ribbonStripWall(rCham, 0, yTop, fid, {
      matSpandrel: matColWhite,
      matGlass: matDipGlass,
      matMullion: matAluDark,
      matPlinth: eEnt?null:matGranitePl,
      matReveal: matIvoryStone,
      floorH: 3.25,
      spandrelH: 1.62,
      recess: 0.74,
      mullionBay: 2.6,
      plinthH: 2.6,
      endWallMaxL: 13.5,
      cornerShearW: 1.85,
    });
    // Public end elevations; avoid repeating monumental decoration down the long
    // east frontage or putting a fabricated illuminated institution sign on the roof.
    for (const [dx,dz] of [[.46,.89],[-.46,-.89]]) {
      const e = TEC.pickEdge(rCham,dx,dz,37);
      if(e) putKemenagEndScreen(ctx,e,fid,{trim:matColWhite,ochre:matHeliYellow,pattern:matTravertine},yTop);
    }
    TEC.roofAssembly(rCham,yTop,fid,{kind:'flat_parapet',matParapet:matColWhite,
      matCoping:matIvoryStone,matDeck:matGraniteLt,parapetH:0.82,parapetT:0.46,withPenthouse:false,holes});
    putKemenagRoofCores(ctx,ring,fid,{wall:matWarmSand,cap:matRoofDeck},yTop+.035);
    if(eEnt) putKemenagEntryPlinth(ctx,rCham,eEnt,fid,{stone:matGranitePl,floor:matGraniteLt,
      soffit:matColWhite,glass:matDipGlass,trim:matAluDark});
    const pc=TEC.groundedPorteCochere(eEnt,fid,{
      matDeck:matGraniteLt,matColumn:matColWhite,matFascia:matColWhite,matSoffit:matIvoryStone,
      width:20,depth:5.8,clearH:4.25,nCols:4,
    });
    // The entrance photograph shows green channel letters on the ivory canopy.
    // The separate granite street monument bears the full institutional name/crest.
    if(pc) put3DText(LMK,matAgamaGrn,'KEMENTERIAN AGAMA',pc.frontX,pc.midY-.285,pc.frontZ,
      pc.nx,pc.nz,.57,.095,fid,.14,.04);
    if (FT[fid]) FT[fid].top = yTop + 2.17;
  });

  // Mapped separate auditorium; the current Esri oblique shows a dark,
  // almost-flat roof with a low pale rim. No tiered lantern or gold finial.
  addDet('w122152292', ({fid,ring})=>{
    const yDeck=16.55;
    TEC.recessedBayWall(ring,0,yDeck,fid,{matFrame:matWarmSand,matGlass:matDipGlass,
      matAccent:matIvoryStone,matPlinth:matGranitePl,plinthH:1.10,floorH:3.55,
      bayW:3.65,recess:.4,spandrelH:1.08,pierW:.47,browD:.17,cornerPierW:.68,minEdgeL:1.8});
    TEC.roofAssembly(ring,yDeck,fid,{kind:'flat_parapet',matParapet:matWarmSand,
      matCoping:matIvoryStone,matDeck:matRoofDeck,parapetH:.65,parapetT:.36,withPenthouse:false});
    if(FT[fid]) FT[fid].top=yDeck+.65+.24;
  });

  /* 11) MEDAN MERDEKA TIMUR CIVIC RIM & SCHOOLS:
         w659012895 (63m), KOSTRAD (w157489864), Baketrans Kemenhub (w490039533), Itjen Kemendagri (w490039529),
         w201183526 (21m), SMKN 2 (w490032595), SMAN 4 (w490032571), w122152254 (35m), w122152076 (35m) */
  addDet('w659012895', ({ fid, ring }) => {
    const rCham = TEC.chamferRing(ring, 1.3);
    TEC.recessedBayWall(rCham, 0, 61.0, fid, {
      matFrame: matTravertine, matGlass: matPertGlass, matAccent: matAluSilver, matPlinth: matGranitePl,
      plinthH: 4.5, floorH: 3.8, bayW: 4.0, recess: 0.68, spandrelH: 0.95, pierW: 0.52, browD: 0.38, cornerPierW: 1.65,
    });
    TEC.roofAssembly(rCham, 61.0, fid, {
      kind: 'flat_parapet', matParapet: matTravertine, matCoping: matAluDark, matDeck: matRoofDeck,
      matMech: matAluDark, matLouver: matAluSilver, parapetH: 2.2, parapetT: 0.60, withPenthouse: true,
    });
    const eEnt = TEC.pickEdge(rCham, -1, 0, 12);
    TEC.groundedPorteCochere(eEnt, fid, {
      matDeck: matGraniteLt, matColumn: matTravertine, matFascia: matAluDark,
      matSoffit: matTeakWood, matGlow: lbGlow, width: 15, depth: 5.0, clearH: 5.2, nCols: 4, withTieRods: true, matSteel: matAluSilver,
    });
    if (FT[fid]) FT[fid].top = 66.5;
  });

  for (const [id, H, isPitch, matWall, accent, label] of [
    ['w157489864', 13.0, true,  matColWhite,   matArmyOlive, 'MAKOSTRAD TNI AD'],
    ['w490039533', 12.6, true,  matColWhite,   matKkpNavy,   'BAKETRANS KEMENHUB'],
    ['w490039529', 28.5, false, matTravertine, matAluDark,   'ITJEN KEMENDAGRI'],
    ['w201183526', 10.2, true,  matColWhite,   matTeakWood,  null],
    ['w490032595', 13.5, true,  matWarmSand,   matTeakWood,  'SMKN 2 JAKARTA'],
    ['w490032571', 11.8, true,  matWarmSand,   matTeakWood,  'SMAN 4 JAKARTA'],
    ['w122152254', 35.0, false, matIvoryStone, matAluDark,   null],
    ['w122152076', 35.0, false, matTravertine, matAluDark,   null],
  ]) {
    addDet(id, ({ fid, ring }) => {
      const rUse = isPitch ? ring : TEC.chamferRing(ring, 0.85);
      const yTop = isPitch ? H - 2.6 : H - 1.4;
      TEC.recessedBayWall(rUse, 0, yTop, fid, {
        matFrame: matWall, matGlass: isPitch ? matDipGlass : matPertGlass, matAccent: accent, matPlinth: matGranitePl,
        plinthH: isPitch ? 1.2 : 2.6, floorH: 3.55, bayW: 4.2, recess: 0.68, spandrelH: 0.96, pierW: 0.50, browD: 0.36, cornerPierW: 1.4,
      });
      if (isPitch) {
        smartTerracottaRoof(rUse, yTop, fid, { matFascia: matWall, eaveOut: 1.05, ridgeInset: 3.2, rise: 3.2 });
      } else {
        TEC.roofAssembly(rUse, yTop, fid, {
          kind: 'flat_parapet', matParapet: matWall, matCoping: accent, matDeck: matRoofDeck,
          matMech: matAluDark, matLouver: matAluSilver, parapetH: 1.45, parapetT: 0.54, withPenthouse: H >= 20,
        });
      }
      if (label) {
        const eEnt = TEC.pickEdge(rUse, -1, 0, 10);
        const pc = TEC.groundedPorteCochere(eEnt, fid, {
          matDeck: matGraniteLt, matColumn: matWall, matFascia: accent,
          matSoffit: matTeakWood, matGlow: lbGlow, width: 14, depth: 4.6, clearH: 4.5, nCols: 4,
        });
        if (pc) {
          const sLbl = mkCutoutWordmarkMat(ctx, label, {
            color: '#f6f7fa', wPx: 1024, hPx: 220, tracking: 0.08,
          });
          const pcFr = frame(pc.frontX, pc.frontZ, Math.atan2(-pc.nx, pc.nz));
          mountLogoOnFrame(ctx, pcFr, 0, 0.14, pc.midY, 10.5, 1.45, 0, sLbl, { label: 'Civ_' + id });
        }
      }
      if (FT[fid]) FT[fid].top = H + 2.8;
    });
  }

  /* ============================================================================
     PART B: GROUND PARCELS, KALI CILIWUNG EMBANKMENTS, STREET CORNERS & PROPS
     ============================================================================ */
  {
    const ZX0 = 330, ZX1 = 1190, ZZ0 = -1340, ZZ1 = -340;
    // Local fast spatial collision guards (ctx.inBld is not yet built in Stage 1!)
    const zoneOcc = OCC.filter(o => o.x1 >= ZX0 && o.x0 <= ZX1 && o.z1 >= ZZ0 && o.z0 <= ZZ1);
    const inZoneBld = (x, z, pad = 1.6) => {
      for (let i = 0; i < zoneOcc.length; i++) {
        const o = zoneOcc[i];
        if (x < o.x0 - pad || x > o.x1 + pad || z < o.z0 - pad || z > o.z1 + pad) continue;
        if (inRing(x, z, o.ring)) return true;
        if (pad > 0.2) {
          const rg = o.ring;
          for (let k = 0; k < rg.length; k++) {
            const a = rg[k], b = rg[(k + 1) % rg.length];
            const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
            const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
            if (Math.hypot(x - (a[0] + t * dx), z - (a[1] + t * dz)) < pad) return true;
          }
        }
      }
      return false;
    };

    const zoneRoads = [];
    for (const rd of ROADS || []) {
      if (rd?.r?.y || rd?.r?.underpass) continue;
      const pts = rd?.pl?.p || rd?.pts || rd?.p;
      if (!pts || pts.length < 2) continue;
      let rx0 = 1e9, rx1 = -1e9, rz0 = 1e9, rz1 = -1e9;
      for (const p of pts) {
        if (p[0] < rx0) rx0 = p[0]; if (p[0] > rx1) rx1 = p[0];
        if (p[1] < rz0) rz0 = p[1]; if (p[1] > rz1) rz1 = p[1];
      }
      if (rx1 >= ZX0 && rx0 <= ZX1 && rz1 >= ZZ0 && rz0 <= ZZ1) {
        zoneRoads.push({ pts, hw: ((rd?.r?.w ?? rd?.w) || 7) * 0.5, rx0, rx1, rz0, rz1 });
      }
    }
    const nearZoneRoad = (x, z, pad = 1.8) => {
      if (ctx.roadIntel && ctx.roadIntel.minGroundEdgeClearance(x, z, { driveOnly: true, maxDist: 25 }) < pad) return true;
      for (let i = 0; i < zoneRoads.length; i++) {
        const r = zoneRoads[i], lim = r.hw + pad;
        if (x < r.rx0 - lim || x > r.rx1 + lim || z < r.rz0 - lim || z > r.rz1 + lim) continue;
        const pts = r.pts;
        for (let k = 0; k < pts.length - 1; k++) {
          const a = pts[k], b = pts[k + 1];
          const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
          const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
          if (Math.hypot(x - (a[0] + t * dx), z - (a[1] + t * dz)) < lim) return true;
        }
      }
      return false;
    };

    const zoneWaters = [];
    const zoneWaterLines = [];
    for (const w of REC.w || []) {
      if (w.r && w.r[0]) {
        const ring = orient(w.r.map(pts2))[0];
        let wx0 = 1e9, wx1 = -1e9, wz0 = 1e9, wz1 = -1e9;
        for (const [x, z] of ring) {
          if (x < wx0) wx0 = x; if (x > wx1) wx1 = x;
          if (z < wz0) wz0 = z; if (z > wz1) wz1 = z;
        }
        if (wx1 >= ZX0 && wx0 <= ZX1 && wz1 >= ZZ0 && wz0 <= ZZ1) {
          zoneWaters.push({ ring, wx0, wx1, wz0, wz1 });
        }
      } else if (w.p) {
        const pts = pts2(w.p);
        if (pts.length < 2) continue;
        let wx0 = 1e9, wx1 = -1e9, wz0 = 1e9, wz1 = -1e9;
        for (const [x, z] of pts) {
          if (x < wx0) wx0 = x; if (x > wx1) wx1 = x;
          if (z < wz0) wz0 = z; if (z > wz1) wz1 = z;
        }
        if (wx1 >= ZX0 && wx0 <= ZX1 && wz1 >= ZZ0 && wz0 <= ZZ1) {
          zoneWaterLines.push({ pts, hw: (w.w || 8) * 0.5, wx0, wx1, wz0, wz1 });
        }
      }
    }
    const inZoneWater = (x, z, pad = 1.2) => {
      for (const w of zoneWaters) {
        if (x < w.wx0 - pad || x > w.wx1 + pad || z < w.wz0 - pad || z > w.wz1 + pad) continue;
        if (inRing(x, z, w.ring)) return true;
        if (pad > 0.2) {
          const rg = w.ring;
          for (let k = 0; k < rg.length; k++) {
            const a = rg[k], b = rg[(k + 1) % rg.length];
            const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
            const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
            if (Math.hypot(x - (a[0] + t * dx), z - (a[1] + t * dz)) < pad) return true;
          }
        }
      }
      for (const wl of zoneWaterLines) {
        const lim = wl.hw + pad;
        if (x < wl.wx0 - lim || x > wl.wx1 + lim || z < wl.wz0 - lim || z > wl.wz1 + lim) continue;
        const pts = wl.pts;
        for (let k = 0; k < pts.length - 1; k++) {
          const a = pts[k], b = pts[k + 1];
          const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
          const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
          if (Math.hypot(x - (a[0] + t * dx), z - (a[1] + t * dz)) < lim) return true;
        }
      }
      return false;
    };

    const nearZoneRail = (x, z, pad = 3.5) => {
      if (x > 425) return false;
      for (const R of RAILPL || []) {
        const pts = R?.pl?.p || R;
        if (!Array.isArray(pts) || pts.length < 2) continue;
        for (let k = 0; k < pts.length - 1; k++) {
          const a = pts[k], b = pts[k + 1];
          const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
          const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
          if (Math.hypot(x - (a[0] + t * dx), z - (a[1] + t * dz)) < pad) return true;
        }
      }
      return false;
    };

    // OSM water pools, sports pitches & formal parking courts inside Pejambon / Lapangan Banteng
    const zoneKeepClearAreas = [];
    for (const a of REC.a || []) {
      if (!a.r || !a.r[0]) continue;
      if (a.t !== 'wa' && a.t !== 'pi' && a.t !== 'pa') continue;
      const ring = orient(a.r.map(pts2))[0];
      let ax0 = 1e9, ax1 = -1e9, az0 = 1e9, az1 = -1e9;
      for (const [x, z] of ring) {
        if (x < ax0) ax0 = x; if (x > ax1) ax1 = x;
        if (z < az0) az0 = z; if (z > az1) az1 = z;
      }
      if (ax1 >= ZX0 && ax0 <= ZX1 && az1 >= ZZ0 && az0 <= ZZ1) {
        zoneKeepClearAreas.push({ ring, ax0, ax1, az0, az1, t: a.t });
      }
    }
    const inKeepClearArea = (x, z, pad = 1.6) => {
      for (let i = 0; i < zoneKeepClearAreas.length; i++) {
        const a = zoneKeepClearAreas[i];
        if (x < a.ax0 - pad || x > a.ax1 + pad || z < a.az0 - pad || z > a.az1 + pad) continue;
        if (inRing(x, z, a.ring)) return true;
      }
      return false;
    };
    // Export global tree exclusion predicate for trees-wind-bakes.js so ZERO OSM/procedural trees spawn in Borobudur's pool, sports courts, parking courts, or footbridges!
    const bantengLawnRaw=REC.a.find(a=>a.id==='w1551879313')?.r?.[0];
    const bantengFrontLawn=bantengLawnRaw?pts2(bantengLawnRaw):null;
    ctx.state.PEJAMBON_NO_TREE_FN = (x, z) => {
      if(x>655&&x<695&&z>-1329&&z< -1276&&bantengFrontLawn&&inRing(x,z,bantengFrontLawn))return true;
      if (x < 590 || x > 1138 || z < -1360 || z > -860) return false;
      if (inBorobudurPoolOrCourt(x, z, 3.2) || occupiedParkingBand(x,z)) return true;
      if (inKeepClearArea(x, z, 1.4)) return true;
      // Yellow pedestrian footbridge over Kali Ciliwung beside DITKESAD / RSPAD
      if (x >= 752 && x <= 816 && z >= -934 && z <= -904) return true;
      // Gedung Pancasila front pediment & Kemenlu black-granite gate wall sightline
      if (x >= 620 && x <= 658 && z >= -1052 && z <= -1010) return true;
      // Blue transit shelter along terracotta corridor east of Kemenlu
      if (x >= 776 && x <= 796 && z >= -1088 && z <= -1064) return true;
      return false;
    };

    const spotClear = (x, z, bPad = 2.0, rPad = 2.0, wPad = 1.6) =>
      x > 350 && x < 1178 && z > -1320 && z < -370 &&
      !inZoneBld(x, z, bPad) && !nearZoneRoad(x, z, rPad) && !inZoneWater(x, z, wPad) && !nearZoneRail(x, z, 3.8) &&
      !inBorobudurPoolOrCourt(x, z, 2.5);

    const treeSpotClear = (x, z, bPad = 2.4, rPad = 2.2, wPad = 1.8) =>
      spotClear(x, z, bPad, rPad, wPad) && !(ctx.state.PEJAMBON_NO_TREE_FN && ctx.state.PEJAMBON_NO_TREE_FN(x, z));

    ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
    if (!window.__EXTRA_SHRUBS) window.__EXTRA_SHRUBS = [];
    const parkCars = []; // [x, z, yaw, colorHex]

    /* B1) KALI CILIWUNG PEJAMBON–KWINI STEPPED EMBANKMENT WALLS, STEEL GUARDRAILS & RIPARIAN GREEN BELT! */
    for (const w of zoneWaters) {
      const rg = w.ring;
      for (let i = 0; i < rg.length; i++) {
        const a = rg[i], b = rg[(i + 1) % rg.length];
        const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5;
        if (mx < 430 || mx > 1176 || mz < -1195 || mz > -410) continue;
        const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
        if (len < 1.8) continue;
        const tx = dx / len, tz = dz / len;
        let nx = tz, nz = -tx;
        if (inRing(mx + nx * 0.4, mz + nz * 0.4, rg)) { nx = -nx; nz = -nz; }
        const eFr = frame(a[0], a[1], Math.atan2(dz, dx));
        const outS = (eFr.v[0] * nx + eFr.v[1] * nz) >= 0 ? 1 : -1;
        // Skip bridge crossings where roads pass directly over the water
        if (nearZoneRoad(mx, mz, 2.2)) continue;
        // Stepped stone retaining wall + beveled concrete embankment coping along water edge
        LMK.put(matRiverWall, box(eFr, len * 0.5, outS * 0.45, -0.35, len + 0.3, 1.02, 0.85), -1);
        LMK.put(matGraniteLt, box(eFr, len * 0.5, outS * 0.45,  0.67, len + 0.36, 0.14, 1.02), -1);
        // Tubular steel riverbank safety guardrail (posts every ~4.5m + top/mid rails)
        const nSeg = Math.max(1, Math.round(len / 4.5));
        for (let s = 0; s <= nSeg; s++) {
          const u = (s / nSeg) * len;
          const [px, pz] = eFr.P(u, outS * 0.62);
          if (nearZoneRoad(px, pz, 1.8)) continue;
          LMK.put(matAluDark, cyl(px, pz, 0.78, 0.96, 0.055, 0.055, 6), -1);
        }
        LMK.put(matAluSilver, box(eFr, len * 0.5, outS * 0.62, 1.66, len, 0.07, 0.07), -1);
        LMK.put(matAluDark,   box(eFr, len * 0.5, outS * 0.62, 1.24, len, 0.05, 0.05), -1);
        // Lush riparian shade trees & shrub hedges along safe bank pockets!
        const nRip = Math.max(1, Math.floor(len / 13.5));
        for (let s = 0; s < nRip; s++) {
          const u = (s + 0.5) * (len / nRip);
          const [txP, tzP] = eFr.P(u, outS * 3.2);
          if (treeSpotClear(txP, tzP, 2.4, 2.2, 1.4)) {
            ctx.state.EXTRA_TREES.push([txP, tzP, ((i + s) % 3 === 0 ? 11 : 3), 0.85 + ((i * 7 + s * 3) % 5) * 0.07, 1.0, 2]);
            window.__EXTRA_SHRUBS.push([txP + nx * 0.8, 0.14, tzP + nz * 0.8, (i + s) * 0.7, 1.15, 0.82, 1.05, 0.18, 0.46, 0.16, 'shrub']);
          }
        }
      }
    }

    /* B2) GROUND PARCEL COURTYARDS, ARRIVAL APRONS, PARKING COURTS, GUARD POSTS & COVERED WALKWAYS! */
    const putGuardGate = (x, z, yaw = 0) => {
      if (!spotClear(x, z, 1.4, 1.4, 1.4)) return;
      const gf = frame(x, z, yaw);
      LMK.put(matGranitePl, box(gf, 0, 0, 0.0, 3.2, 0.22, 2.8), -1);
      LMK.put(matWarmSand,  box(gf, 0, 0, 0.22, 2.6, 2.55, 2.2), -1);
      LMK.put(matDipGlass,  box(gf, 0, 0, 1.15, 2.68, 1.15, 2.28), -1);
      LMK.put(matAluDark,   box(gf, 0, 0, 2.75, 3.3, 0.24, 2.9), -1);
      // Striped entry boom barrier arm
      LMK.put(matFlagRed,   box(gf, 3.2, 0.6, 0.95, 3.6, 0.09, 0.09), -1);
      LMK.put(matColWhite,  box(gf, 1.5, 0.6, 0.0,  0.34, 1.05, 0.34), -1);
    };

    const putParkingCourt = (cx, cz, yaw, cols, rows) => {
      const pf = frame(cx, cz, yaw);
      const pw = cols * 2.85 + 2.4, pd = rows * 5.4 + 2.4;
      if (!spotClear(cx, cz, 1.0, 1.2, 1.4)) return;
      // Grounded asphalt parking apron + raised perimeter granite curb
      LMK.put(matAsphaltLot, box(pf, 0, 0, 0.01, pw, 0.12, pd), -1);
      LMK.put(matGraniteLt,  box(pf, 0, -pd * 0.5, 0.0, pw + 0.3, 0.22, 0.34), -1);
      LMK.put(matGraniteLt,  box(pf, 0,  pd * 0.5, 0.0, pw + 0.3, 0.22, 0.34), -1);
      const carPalette = [0xd8dde4, 0x242a34, 0x7c8692, 0x1c3a5e, 0x9c2828, 0xc9c3b8];
      for (let r = 0; r < rows; r++) {
        const dv = (r - (rows - 1) * 0.5) * 5.2;
        for (let c = 0; c < cols; c++) {
          const du = (c - (cols - 1) * 0.5) * 2.85;
          // Crisp painted white parking bay divider stripe
          LMK.put(matColWhite, box(pf, du - 1.42, dv, 0.12, 0.10, 0.03, 4.4), -1);
          // Populate ~68% of bays with parked cars cleanly checked against buildings/roads
          if (((r * 7 + c * 5) % 10) < 7) {
            const [wx, wz] = pf.P(du, dv);
            if (spotClear(wx, wz, 1.2, 1.2, 1.2)) {
              parkCars.push([wx, wz, yaw + (r % 2 ? Math.PI * 0.5 : -Math.PI * 0.5), carPalette[(r * 3 + c) % carPalette.length]]);
            }
          }
        }
      }
    };

    const putCoveredWalkway = (x0, z0, x1, z1, matRoof = matMedTeal) => {
      const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
      if (len < 3.5) return;
      const wf = frame(x0, z0, Math.atan2(dz, dx));
      LMK.put(matGraniteLt, box(wf, len * 0.5, 0, 0.02, len, 0.14, 2.4), -1);
      LMK.put(matRoof,      box(wf, len * 0.5, 0, 3.05, len + 0.3, 0.18, 2.7), -1);
      const nP = Math.max(2, Math.round(len / 5.0));
      for (let i = 0; i <= nP; i++) {
        const u = (i / nP) * len;
        for (const sv of [-1.05, 1.05]) {
          const [px, pz] = wf.P(u, sv);
          LMK.put(matAluDark, cyl(px, pz, 0.12, 2.95, 0.08, 0.08, 6), -1);
        }
      }
    };

    // 1) Grha Pertamina, GPIB Immanuel, Majelis Sinode GPIB, Pejambon I–V & Galeri Nasional Frontage Precinct
    //    (Replaces legacy loose guardGate/flagpole/parkingCourt with full 6-scale evidence-backed parcel plan!)
    buildImmanuelPertaminaPrecinct(ctx, {
      FT, LMK, TEC, addDet, archSolidPBR, box, cyl, ext, frame, goldM, lbGlow, obbOf,
      smartTerracottaRoof, spotClear, treeSpotClear, nearZoneRoad, inZoneWater,
      parkCars,
      mats: {
        matIvoryStone, matWarmSand, matColWhite, matGranitePl, matGraniteLt,
        matAluSilver, matAluDark, matForestIron, matBurgundy, matTerraRoof,
        matTerraRidge, matKkpNavy, matTeakWood, matHeliYellow, matLawnRich,
        matAsphaltLot, matFlagRed, matDipGlass, matPertGlass,
        matPertRed, matPertBlue, matPertGreen, matAgamaGrn, matRoofDeck,
        mat3dWht, mat3dGld, mat3dRed, mat3dBlu,
      },
    });

    // 2) KKP Mina Bahari Campus courtyard, reflecting feature pool, parking & flagpoles
    if (spotClear(635, -522, 1.5, 1.5, 1.5)) {
      const kf = frame(635, -522, 0.04);
      LMK.put(matGraniteLt, box(kf, 0, 0, 0.02, 24, 0.18, 12), -1);
      LMK.put(matGranitePl, box(kf, 0, 0, 0.18, 13, 0.36, 5.4), -1);
      LMK.put(matPoolAqua,  box(kf, 0, 0, 0.42, 12, 0.12, 4.4), -1);
    }
    putFlagpole(612, -498, 12.5, -1, false);
    putGuardGate(540, -492, 0.02);
    putParkingCourt(686, -536, 0.04, 7, 1);

    // 3) Mess Mabesad Pejambon (Gedung B, C, D, E) — courtyard parking, futsal court, walkways & shade gardens!
    putParkingCourt(731, -760, 0.02, 8, 2);
    putParkingCourt(684, -718, 1.57, 6, 1);
    putCoveredWalkway(729, -694, 734, -694, matArmyOlive);
    putCoveredWalkway(742, -810, 742, -802, matArmyOlive);
    putGuardGate(682, -792, 0.0);
    // Small institutional sports/badminton court between Mess D & E courtyard pocket
    if (spotClear(676, -804, 1.5, 1.5, 1.5)) {
      const sf = frame(676, -804, 0.02);
      LMK.put(matLawnRich,  box(sf, 0, 0, 0.02, 16, 0.12, 10), -1);
      LMK.put(matMedTeal,   box(sf, 0, 0, 0.09, 13.4, 0.08, 6.8), -1);
      LMK.put(matColWhite,  box(sf, 0, 0, 0.17, 13.0, 0.02, 0.10), -1);
    }

    // 4) Kemenlu RI & Gedung Pancasila ceremonial forecourt, wrought-iron Taman Pejambon fence, monument sign & diplomatic campus lawns (VERIFIED in kemlu_main.jpg!)
    // Segment-by-segment dark forest-green wrought-iron fence with gilded gold finials along Jl. Taman Pejambon frontage
    for (let fz = -1066; fz <= -986; fz += 3.6) {
      const fx = 621.5;
      if (inZoneBld(fx, fz, 1.0) || nearZoneRoad(fx, fz, 1.0)) continue;
      const ff = frame(fx, fz, 0.0);
      LMK.put(matGranitePl,  box(ff, 0, 0, 0.0, 0.66, 0.45, 3.65), -1);
      LMK.put(matForestIron, box(ff, 0, 0, 0.45, 0.14, 2.05, 3.55), -1);
      LMK.put(matForestIron, cyl(fx, fz, 0.45, 2.28, 0.11, 0.11, 6), -1);
      LMK.put(goldM, new THREE.SphereGeometry(0.16, 7, 6).translate(fx, 2.80, fz), -1);
    }
    // Monumental polished black-granite entrance plaque ("KEMENTERIAN LUAR NEGERI REPUBLIK INDONESIA") cleanly facing Jl. Taman Pejambon!
    {
      const wx = 624.5, wz = -1042.0;
      const wf = frame(wx, wz, 0.0);
      LMK.put(matGraniteLt, box(wf, 0.4, 0, 0.0, 3.2, 0.16, 11.4), -1);
      LMK.put(matAluDark,   box(wf, 0, 0, 0.14, 0.62, 2.05, 9.6), -1);
      LMK.put(goldM,        box(wf, 0, 0, 2.18, 0.72, 0.10, 9.8), -1);
      const sKemWall = mkCutoutWordmarkMat(ctx, 'KEMENTERIAN LUAR NEGERI', {
        sub: 'REPUBLIK INDONESIA · PEJAMBON', color: '#f2f4f8', subColor: '#e6c86e', wPx: 1024, hPx: 256,
      });
      mountLogoOnFrame(ctx, frame(wx - 0.34, wz, Math.PI * 0.5), 0, 0.04, 1.18, 8.6, 1.56, 0, sKemWall, { label: 'Kemenlu_GateWall' });
    }
    // Diplomatic campus manicured lawns (removed overlapping flat [776,-982] / [770,-948] canal-side pads that Z-fought terrain!)
    const dipLawns = [
      [748, -1060, 0.08, 22, 26], [744, -1094, 0.08, 26, 18], [642, -966, 0.04, 24, 22],
      [632, -1076, 0.06, 22, 20],
    ];
    for (const [lx, lz, lyaw, lw, ld] of dipLawns) {
      if (nearZoneRoad(lx, lz, 1.2) || inZoneWater(lx, lz, 1.2)) continue;
      const lfr = frame(lx, lz, lyaw);
      LMK.put(matGraniteLt, box(lfr, 0, 0, -0.10, lw + 1.2, 0.28, ld + 1.2), -1);
      LMK.put(matLawnRich,  box(lfr, 0, 0, 0.18, lw, 0.08, ld), -1);
      LMK.put(matLeafD,     box(lfr, 0, -ld * 0.42, 0.26, lw * 0.72, 0.65, 0.72), -1);
    }
    // Mess Perwira Denma Mabesad (r7319359) inner parking courtyard (w498981708 — paved grey asphalt + small east garden patch, raised cleanly above terrain!)
    if (!nearZoneRoad(856, -895, 1.0) && !inZoneWater(856, -895, 1.0)) {
      const mfr = frame(856, -895, 0.04);
      LMK.put(matGraniteLt,  box(mfr, 0, 0, -0.12, 25.2, 0.36, 25.2), -1);
      LMK.put(matAsphaltLot, box(mfr, -1.0, 0, 0.24, 21.8, 0.06, 23.6), -1);
      LMK.put(matLawnRich,   box(mfr, 10.6, 0, 0.24, 2.8, 0.08, 18.0), -1);
      for (const pz of [-9, -3, 3, 9]) LMK.put(matColWhite, box(mfr, -7.2, pz, 0.30, 4.6, 0.02, 0.12), -1);
    }
    // Diplomatic flag array along Kemenlu arrival lawn
    if (spotClear(642, -1046, 1.4, 1.4, 1.4)) putFlagpole(642, -1046, 11.8, -1, true);
    putGuardGate(612, -1006, 0.0);
    putParkingCourt(680, -935, 0.02, 6, 1);

    // Borobudur's pool, garden, courts and landscape have one owner in banteng-buildings.
    // A second set of square lawns with asphalt stripes used to be emitted here across the water.
    // 5) RSPAD Gatot Soebroto campus walkways, ambulance staging bays & guard gates (removed overlapping flat [782,-974] slab)
    putGuardGate(992, -885, 0.12);
    putGuardGate(964, -772, 0.05);
    putFlagpole(1012, -860, 12.0, -1, false);
    putParkingCourt(978, -856, 0.10, 6, 2);
    putParkingCourt(1038, -756, 0.05, 6, 1);
    putParkingCourt(1042, -622, 0.05, 6, 1);
    putParkingCourt(1058, -1042, 0.08, 7, 2);
    putParkingCourt(1124, -996, 0.08, 6, 1);
    putCoveredWalkway(1045, -836, 1062, -826, matMedTeal);
    putCoveredWalkway(1078, -776, 1094, -748, matMedTeal);

    // STOVIA remains independent. Kemenag & Pertamina bays and planting derive
    // from the actual parking polygons, water banks and public-facing frontage.
    putFlagpole(1108, -546, 11.5, -1, false);
    const bantengSite = bantengParcelPlan(REC, pts2, OCC);
    emitBantengParcel(ctx, bantengSite, {white:matColWhite, metal:matAluDark, stone:matGraniteLt, lawn:matLawnRich});
    if (bantengSite.sign) putKemenagFrontageMonument(ctx, bantengSite.sign, BID.get('w28705058') ?? -1,
      {stone:matGranitePl, metal:matAluDark, relief:goldM, face:matAgamaGrn, letters:matColWhite});

    // Jl. Pejambon North Culinary Block (Kedai Bang Gading, RM Sago Jaya / Warnas 3 Saudara,
    // twin-gold-dome mosque w490039528, colonial house w490039523, corner stalls, Kali Ciliwung turap, curb shrub strip)
    buildPejambonCulinaryBlock(ctx, {
      FT, LMK, TEC, addDet, archSolidPBR, box, cyl, ext, frame, goldM, lbGlow, obbOf,
      smartTerracottaRoof, spotClear, treeSpotClear, nearZoneRoad, inZoneWater,
      mats: {
        matIvoryStone, matWarmSand, matColWhite, matGranitePl, matGraniteLt,
        matAluSilver, matAluDark, matForestIron, matBurgundy, matTerraRoof,
        matTerraRidge, matKkpNavy, matTeakWood, matHeliYellow, matLawnRich,
        matAsphaltLot, matRiverWall, matFlagRed, matDipGlass,
      },
    });

    /* B3) STREET CORNERS, SIDEWALK ISLANDS, BOLLARDS, BENCHES, SHELTERS, LAMPS & AVENUE CANOPY TREES! */
    const putCornerSet = (x, z, yaw = 0, withShelter = false) => {
      // Validate full 5.4 x 4.2 m granite platform + shelter footprint clear of ALL roads/busways/buildings/water
      if (!spotClear(x, z, 2.8, 3.2, 2.2)) return;
      if (ctx.roadIntel?.findGroundRoadAtFootprint(x, z, Math.cos(yaw), Math.sin(yaw), 2.85, 2.25, 0.75, false)) return;
      const cf = frame(x, z, yaw);
      // Raised granite corner sidewalk apron + 4 protective stainless steel bollards
      LMK.put(matGraniteLt, box(cf, 0, 0, 0.02, 5.4, 0.18, 4.2), -1);
      for (const bu of [-2.2, -0.75, 0.75, 2.2]) {
        const [bx, bz] = cf.P(bu, 1.75);
        LMK.put(matAluSilver, cyl(bx, bz, 0.18, 0.84, 0.075, 0.075, 6), -1);
      }
      // Teak-and-steel public bench + recycling bin
      LMK.put(matTeakWood, box(cf, -1.1, -0.6, 0.56, 1.9, 0.10, 0.55), -1);
      LMK.put(matTeakWood, box(cf, -1.1, -0.84, 0.88, 1.9, 0.36, 0.08), -1);
      LMK.put(matAluDark,  box(cf, -1.85, -0.6, 0.18, 0.12, 0.40, 0.50), -1);
      LMK.put(matAluDark,  box(cf, -0.35, -0.6, 0.18, 0.12, 0.40, 0.50), -1);
      LMK.put(matMedTeal,  cyl(...cf.P(1.5, -0.6), 0.18, 0.82, 0.22, 0.24, 8), -1);
      // Optional modern Jakarta bus stop shelter with glass wind-screen & lit fascia
      if (withShelter) {
        LMK.put(matAluDark,  box(cf, 0, -1.45, 0.18, 4.4, 2.55, 0.12), -1);
        LMK.put(matPertGlass,box(cf, 0, -1.40, 0.48, 4.0, 2.05, 0.06), -1);
        LMK.put(matAluSilver,box(cf, 0, -0.65, 2.75, 4.9, 0.22, 1.95), -1);
        LMK.put(lbGlow,      box(cf, 0, -0.65, 2.68, 4.2, 0.08, 0.55), -1);
      }
      // Double-arm Merdeka/Pejambon streetlamp pole
      const [lx, lz] = cf.P(2.1, -1.2);
      LMK.put(matAluDark, cyl(lx, lz, 0.18, 6.2, 0.11, 0.075, 8), -1);
      LMK.put(matAluDark, box(cf, 2.1, -1.2, 6.1, 1.9, 0.10, 0.12), -1);
      LMK.put(lbGlow,     box(cf, 2.95, -1.2, 5.96, 0.42, 0.12, 0.22), -1);
      LMK.put(lbGlow,     box(cf, 1.25, -1.2, 5.96, 0.42, 0.12, 0.22), -1);
    };

    // Strategic street corners strictly verified clear of carriageways & busways (removed road-colliding [472,-818] etc.)
    const cornerSites = [
      [468, -708, 0.0, false], [476, -918, 0.0, false],
      [505, -530, 0.1, false], [848, -466, 0.0, false],
      [678, -638, 1.5, false], [682, -748, 1.5, true],  [684, -852, 1.5, false],
      [616, -1080, 0.1, false],[776, -1096, 0.4, false],
      [924, -906, 0.1, true],  [976, -720, 0.0, false], [1018, -622, 0.0, true],
      [904, -592, 0.0, false],
    ];
    for (const [cx, cz, yaw, sh] of cornerSites) putCornerSet(cx, cz, yaw, sh);

    /* B4) DENSE RHYTHMIC AVENUE TREES, ROYAL PALMS & SHRUB POCKETS FILLING ALL BARE DIRT CORNERS! */
    // Systematic grid sweep across the entire region placing trees ONLY in genuinely clear green/sidewalk pockets
    for (let x = 445; x <= 1168; x += 18) {
      for (let z = -1305; z <= -405; z += 18) {
        const jx = x + (((x * 13 + z * 7) % 11) - 5) * 0.7;
        const jz = z + (((x * 5 + z * 17) % 11) - 5) * 0.7;
        if (jx>=580 && jx<=728 && jz>=-1363 && jz<=-1138) continue; // surveyed civic courts, native plant clusters above
        if (jx>=450 && jx<=536 && jz>=-884 && jz<=-816) continue;   // surveyed Jl. Pejambon culinary block & mosque parcel above
        if (jx>=438 && jx<=722 && jz>=-825 && jz<=-545) continue;   // surveyed Immanuel, Grha Pertamina, Pejambon II-V & Galnas frontage above
        if (!treeSpotClear(jx, jz, 3.0, 2.6, 2.2)) continue;
        // Royal palms along formal Jl. Medan Merdeka Timur & Gedung Pancasila / Graha Pertamina frontages; rich Angsana/Mahoni elsewhere
        const isFormal = (jx < 525) || (jx > 600 && jx < 710 && jz < -950 && jz > -1080);
        const kind = isFormal ? 3 : (((Math.abs(x + z) / 18) | 0) % 3 === 0 ? 11 : 7);
        const sc = isFormal ? (0.95 + ((x + z) & 3) * 0.06) : (0.88 + ((x * 3 + z) & 3) * 0.08);
        ctx.state.EXTRA_TREES.push([jx, jz, kind, sc, 1.0, 2]);
        if (((x * 7 + z * 3) & 3) === 0) {
          window.__EXTRA_SHRUBS.push([jx + 1.4, 0.14, jz - 1.1, (jx + jz) * 0.31, 1.15, 0.80, 1.08, 0.18, 0.45, 0.16, ((x + z) & 1) ? 'shrub' : 'shrubGrass']);
        }
      }
    }

    /* B5) ROUTE CAMPUS PARKED VEHICLES INTO UNIFIED HIGH-QUALITY VGEO POOL (Zero BoxGeometry!) */
    if (parkCars.length > 0 && ctx.WORLD_ANCHORS) {
      if (!ctx.WORLD_ANCHORS.parkedVehicles) ctx.WORLD_ANCHORS.parkedVehicles = [];
      const pv = ctx.WORLD_ANCHORS.parkedVehicles;
      const col = new THREE.Color();
      for (let i = 0; i < parkCars.length; i++) {
        const [x, z, yaw, hex] = parkCars[i];
        col.setHex(hex);
        pv.push({ x, y: 0.12, z, yaw: yaw + Math.PI * 0.5, kind: (i % 3 === 0 ? 'suv' : 'car'), r: col.r, g: col.g, b: col.b });
      }
    }
  }
}
