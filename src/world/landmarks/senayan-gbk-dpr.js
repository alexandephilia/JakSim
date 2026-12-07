import * as THREE from 'three';
import { mkOfficialLogoMat, mountLogoFlushOnRing, mountLogoOnFrame } from './official-logos.js';
import {
  mk3DChannelMat,
  put3DText,
  put3DTextOnRing,
  put3DTextOnVerticalArc,
  put3DSogoMark,
  put3DMetroMark,
  put3DSenayanCityMark,
  put3DSctvMark,
  put3DPaninMark,
} from './text-3d.js';
import { tubeBetween, strutBetween } from '../arch/tectonic-kernel.js';
import { initSenayanAsiaAfrikaCorridor } from './senayan-asia-afrika-corridor.js';

/**
 * Jakarta Selatan Landmark Module A (Photo-Verified Architectural Overhaul):
 * - Kompleks Parlemen DPR/MPR/DPD RI: Gedung Nusantara ("Kura-Kura" sage-green split parabolic shells +
 *   central white concrete A-frame arch + cantilevered white podium + axial grand staircase + parterre garden),
 *   Gedung Nusantara I (fixed elevator core axis-swap!), Nusantara II, III, IV, V & Masjid Baiturrahman DPR
 * - Stasiun KRL Palmerah & Menara TVRI (147.5 m)
 * - Gelora Bung Karno (GBK): SUGBK Temu Gelang undulating scalloped ring truss + exterior spiral ramps,
 *   Istora Senayan (23-pleat zigzag folded-plate roof + suppressed overlapping OSM duplicate w1471818359!),
 *   Stadion Akuatik (Andra Matin 5-wave white pleated roof + dark space-frame + tall white external piers),
 *   Indonesia Arena (2F concrete colonnade podium + smooth tiered silver-grey metallic drum & dome),
 *   Stadion Madya (true oval track + curved tensile canopies), Tennis Indoor & Hutan Kota Plataran
 * - Senayan Corridor: SPARK continuous curved Skywalk, Hotel Mulia Senayan curved sailboat-fin crown,
 *   Fairmont Jakarta, Plaza Senayan, Senayan City, fX Sudirman, & Bundaran Senayan (Patung Pemuda).
 */

export const SENAYAN_GBK_DPR_CURATION = {
  w1372619986: { n: 'Gedung Nusantara (DPR/MPR/DPD RI)', h: 36, st: 1, t: 'government', own: true, note: 'Mahakarya Soejoedi Wirjoatmodjo (1965): cangkang sayap ganda parabolik hijau-tembaga, busur beton A-frame putih & tangga upacara.' },
  w367725587:  { n: 'Gedung Nusantara I DPR RI', h: 96, st: 0, t: 'government', own: true, note: 'Menara perkantoran anggota DPR RI 24 lantai berirama sirip peneduh putih horizontal & kaca gelap.' },
  w367725584:  { n: 'Gedung Nusantara III (Pimpinan DPR/MPR/DPD)', h: 35, st: 1, t: 'government', own: true, note: 'Gedung pimpinan parlemen 10 lantai berfasad pita horizontal putih modernis & atrium kaca.' },
  w367725585:  { n: 'Gedung Nusantara II DPR RI', h: 16, st: 1, t: 'government', own: true, note: 'Sayap sidang komisi modernis 4 lantai Kompleks Parlemen Senayan.' },
  w367725586:  { n: 'Gedung Nusantara IV (Pustakaloka · MPR/DPR/DPD RI)', h: 17.5, st: 1, t: 'government', own: true, note: 'Monolit batu travertin kantilever berhuruf timbul MAJELIS PERMUSYAWARATAN RAKYAT · DEWAN PERWAKILAN RAKYAT · DEWAN PERWAKILAN DAERAH menghadap Jl. Gatot Subroto, relief mural merah terakota But Muchtar, & atap pelana lengkung.' },
  w367725595:  { n: 'Pos Pengamanan & Kanopi Cekpoin DPR RI', h: 5.5, st: 1, t: 'roof', own: true, note: 'Kanopi cekpoin keamanan Pamdal DPR RI di sisi timur gerbang utama.' },
  w367725588:  { n: 'Gedung Nusantara V MPR/DPD RI', h: 12, st: 1, t: 'government', own: true, note: 'Gedung rapat paripurna & administrasi MPR/DPD RI.' },
  w367725589:  { n: 'Sekretariat Jenderal DPR RI', h: 16, st: 1, t: 'government', own: true, note: 'Gedung Sekretariat Jenderal Kompleks Parlemen RI dengan brise-soleil putih modernis.' },
  w493555406:  { n: 'Pustakaloka & Badan Keahlian DPR RI', h: 18, st: 1, t: 'government', own: true, note: 'Sayap perpustakaan parlemen & badan keahlian DPR RI.' },
  w493555396:  { n: 'Gedung Administrasi Parlemen', h: 14.5, st: 1, t: 'government', own: true, note: 'Gedung administrasi penunjang kompleks Parlemen Senayan.' },
  w367725598:  { n: 'Gedung Kantin & Fasilitas DPR', h: 12.2, st: 1, t: 'government', own: true, note: 'Gedung kantin & layanan terpadu Parlemen Senayan.' },
  w496025641:  { n: 'Gedung Penunjang Utara DPR RI', h: 10.2, st: 1, t: 'government', own: true, note: 'Sayap operasional utara Kompleks Parlemen Senayan.' },
  w493555408:  { n: 'Gedung Diklat & Arsip DPR RI', h: 11.6, st: 1, t: 'government', own: true, note: 'Gedung arsip & diklat Kompleks Parlemen Senayan.' },
  w367725583:  { n: 'Gedung Mekanik & Utilitas DPR RI', h: 9.2, st: 1, t: 'government', own: true, note: 'Gedung utilitas & pembangkit Kompleks Parlemen RI.' },
  w367718921:  { n: 'Gedung Parkir Bertingkat DPR RI', h: 14.5, st: 1, t: 'parking', own: true, note: 'Struktur parkir bertingkat berkisi beton modernis di sisi barat Kompleks DPR RI.' },
  w496025675:  { n: 'Gedung Kementerian Pemuda dan Olahraga (Kemenpora)', h: 46, st: 1, t: 'government', own: true, note: 'Menara kantor Kemenpora RI di Jl. Gerbang Pemuda berfasad pita beton putih-terakota.' },
  w496025667:  { n: 'Gedung Pusat Operasional TVRI (GPO)', h: 48, st: 2, t: 'office', own: true, note: 'Menara 12 lantai operasional siaran LPP TVRI berdenah oktagonal bertingkat dengan pilaster beton putih, kaca biru-perak & logo resmi TVRI.' },
  w1389275301: { n: 'Podium Annex Timur-Laut GPO TVRI', h: 8.2, st: 1, t: 'office', own: true, note: 'Sayap podium 2 lantai penerima tamu & ruang teknik di sisi timur-laut Gedung Pusat Operasional TVRI.' },
  w228377017:  { n: 'Gedung Pusat Produksi Siaran TVRI (GPPS)', h: 18.5, st: 1, t: 'studio', own: true, note: 'Kompleks studio produksi siaran nasional TVRI (1982) berarsitektur beton modernis bersirip brise-soleil, portiko lobi selatan, monitor atap akustik & antena parabola uplink satelit.' },
  w228377018:  { n: 'Gedung TVRI Jakarta & Newsroom', h: 9.5, st: 1, t: 'government_office', own: true, note: 'Sayap studio redaksi & penyiaran TVRI Stasiun DKI Jakarta yang menghubungkan area Menara, GPPS & GPO.' },
  w1389275300: { n: 'Gedung Auditorium & Penunjang TVRI', h: 10.5, st: 1, t: 'office', own: true, note: 'Gedung auditorium, arsip penyiaran & administrasi penunjang di sisi utara GPO TVRI.' },
  w496025666:  { n: 'Gedung Teknik & Studio Utara TVRI', h: 8.0, st: 1, t: 'studio', own: true, note: 'Fasilitas teknik penyiaran & studio penunjang sisi utara Kompleks TVRI Senayan.' },
  w496025668:  { n: 'Gedung Utilitas Barat TVRI', h: 6.5, st: 1, t: 'office', own: true, note: 'Bangunan operasional & utilitas penunjang sisi barat laut Kompleks TVRI.' },
  w496025669:  { n: 'Gedung Genset & Transmisi TVRI', h: 6.5, st: 1, t: 'office', own: true, note: 'Rumah daya & penunjang transmisi Menara Pemancar TVRI Senayan.' },
  w496025670:  { n: 'Gedung Penunjang Newsroom TVRI', h: 8.5, st: 1, t: 'office', own: true, note: 'Sayap ruang redaksi & produksi berita Kompleks TVRI Senayan.' },
  w1389275312: { n: 'Pos Pengamanan Timur Gerbang Utama TVRI', h: 4.4, st: 1, t: 'office', own: true, note: 'Pos keamanan sisi timur gerbang utama LPP TVRI di Jl. Gerbang Pemuda No. 8.' },
  w1389275313: { n: 'Pos Pengamanan Barat Gerbang Utama TVRI', h: 4.4, st: 1, t: 'office', own: true, note: 'Pos keamanan sisi barat gerbang utama LPP TVRI di Jl. Gerbang Pemuda No. 8.' },
  w1390073982: { n: 'Pos Gerbang Barat TVRI', h: 4.4, st: 1, t: 'office', own: true, note: 'Pos jaga akses barat Kompleks LPP TVRI di Jl. Gerbang Pemuda.' },
  w367730783:  { n: 'Kementerian LHK / Manggala Wanabakti Blok I', h: 58, st: 1, t: 'government', own: true, note: 'Menara utama Blok I Kementerian Lingkungan Hidup & Kehutanan RI bermahkota hijau rimbawan & helipad.' },
  w1378249879: { n: 'Gedung VII Manggala Wanabakti', h: 64, st: 1, t: 'office', own: true, note: 'Menara timur Blok VII Manggala Wanabakti berfasad krem-perunggu modernis bertingkat.' },
  w1378249878: { n: 'Gedung IV Manggala Wanabakti', h: 32, st: 1, t: 'office', own: true, note: 'Sayap Y-wing Blok IV Manggala Wanabakti bersirip brise-soleil horizontal krem & atap mekanikal.' },
  w1378249877: { n: 'Auditorium Dr. Ir. Soedjarwo (Rimbawan)', h: 18.5, st: 1, t: 'public', own: true, note: 'Balai sidang utama & auditorium Manggala Wanabakti beratap rusuk clerestory.' },
  w496025644:  { n: 'Gedung II Manggala Wanabakti', h: 13.5, st: 1, t: 'government', own: true, note: 'Sayap podium & pelataran arboretum kompleks Manggala Wanabakti.' },
  w496025643:  { n: 'Museum Kehutanan Ir. Djamaludin Suryohadikusumo', h: 13, st: 1, t: 'museum', own: true, note: 'Paviliun museum kehutanan berdenah kelopak bunga delapan sisi beratap terakota-kayu & lentera kaca.' },
  w1378249876: { n: 'Gedung V Manggala Wanabakti', h: 9.8, st: 1, t: 'government', own: true, note: 'Sayap penghubung Blok V antara Museum Kehutanan & Gedung II Manggala Wanabakti.' },
  w367730782:  { n: 'Gedung Parkir & Wing Utara KLHK', h: 16.5, st: 1, t: 'parking', own: true, note: 'Gedung parkir bertingkat & utilitas sisi utara Kompleks Manggala Wanabakti.' },
  w367730780:  { n: 'Masjid Al-Ikhlas & Annex Manggala Wanabakti', h: 11, st: 1, t: 'mosque', own: true, note: 'Masjid & paviliun timur beratap limasan terakota di kompleks Manggala Wanabakti.' },
  r18903811:   { n: 'Masjid Baiturrahman DPR RI', h: 20, st: 1, t: 'mosque', own: true, note: 'Masjid Parlemen beratap Tajug hijau-tembaga 3 tingkat & menara azan ramping 34 m.' },
  w605539345:  { n: 'Stasiun KRL Palmerah', h: 14, st: 5, t: 'train_station', own: true, note: 'Stasiun KRL Commuter Line lintas Rangkasbitung dengan jembatan concourse baja putih modern.' },
  w1390073974: { n: 'Menara Pemancar TVRI', h: 147.5, st: 5, t: 'tower', own: true, note: 'Menara siaran ikonik TVRI Senayan setinggi 147,5 m.' },
  r9474954:    { n: 'Stadion Utama Gelora Bung Karno (SUGBK)', h: 34, st: 5, t: 'stadium', own: true, note: 'Stadion nasional ikonik 1962: atap Temu Gelang 96 rusuk kantilever, ramp spiral eksterior & tribun merah-putih.' },
  w403720892:  { n: 'Istora Senayan GBK', h: 22, st: 5, t: 'stadium', own: true, note: 'Istana Olahraga GBK (1962 / 2018): 17 lipatan atap zigzag baja putih (folded-plate) & balok raker beton ekspos.' },
  w1471818359: { n: 'Istora Senayan (Plaza Luar)', h: 1, st: 5, t: 'stadium', own: true, note: 'Suppress poligon OSM duplikat 16 m yang menimbun Istora Senayan.' },
  w29203124:   { n: 'Indonesia Arena GBK', h: 30, st: 2, t: 'stadium', own: true, note: 'Arena indoor 16.500 kursi (2023): podium kolonade beton 2 lantai & drum metalik perak bertingkat.' },
  r7313454:    { n: 'Stadion Akuatik GBK', h: 22, st: 5, t: 'stadium', own: true, note: 'Karya renovasi Andra Matin (2018): 5 ombak atap lipat putih, space-frame baja gelap & pilar eksternal putih.' },
  r10398135:   { n: 'Stadion Madya GBK', h: 17, st: 5, t: 'stadium', own: true, note: 'Stadion atletik terbuka GBK berlintasan lari oval 400 m & kanopi tribun lengkung kembar.' },
  w153303501:  { n: 'Tennis Indoor Stadium GBK', h: 18, st: 5, t: 'stadium', own: true, note: 'Arena tenis & konser indoor beratap kubah rusuk putih di kompleks GBK.' },
  r20307851:   { n: 'Stadion Tenis Outdoor GBK (Center Court)', h: 11, st: 5, t: 'stadium', own: true, note: 'Stadion tenis outdoor terbuka GBK berdenah kotak bertribun beton putih mengelilingi lapangan hard-court biru-hijau.' },
  w679209750:  { n: 'Stadion Baseball GBK (Tribun Utama)', h: 16, st: 5, t: 'stadium', own: true, note: 'Tribun melengkung beratap putih kantilever Stadion Baseball GBK menghadap diamond tanah liat merah.' },
  w754513774:  { n: 'Hutan Kota by Plataran', h: 11, st: 1, t: 'restaurant', own: true, note: 'Paviliun kaca & kayu jati modern di tengah taman botani & amfiteater hijau GBK.' },
  w754516405:  { n: 'Senayan Park (SPARK)', h: 20, st: 2, t: 'mall', own: true, note: 'Pusat gaya hidup tepi Danau Senayan berfasad pita putih lengkung, Skywalk kaca menjorok ke danau & promenad tepi air.' },
  w1396235455: { n: 'The Dome — Senayan Park (Pulau Satu)', h: 13, st: 2, t: 'public', own: true, note: 'Paviliun kubah kaca & rusuk baja putih ikonik di Pulau Satu tengah Danau Senayan Park.' },
  w1500056850: { n: 'Paviliun Kuliner Timur Senayan Park', h: 10, st: 2, t: 'commercial', own: true, note: 'Paviliun kafe & kuliner tepi danau sisi timur Senayan Park.' },
  w1487319441: { n: 'Paviliun Gerbang Selatan SPARK', h: 11, st: 2, t: 'commercial', own: true, note: 'Paviliun ritel modern di seberang Jl. Gerbang Pemuda / Senayan Park.' },
  w119772912:  { n: 'Plaza Senayan', h: 26, st: 1, t: 'mall', own: true, note: 'Mal ikonik Kajima (1996): rotunda kubah baja biru-slate + sayap sabit skylight kembar + atrium tetes air + XXI solar array + Sports Hub ASICS.' },
  w162174047:  { n: 'Gedung Parkir Selatan Plaza Senayan (Solar Deck)', h: 16, st: 1, t: 'parking', own: true, note: 'Gedung parkir bertingkat selatan Plaza Senayan beratap penuh panel surya fotovoltaik.' },
  w119773145:  { n: 'Plaza Senayan Arcadia', h: 18, st: 1, t: 'mall', own: true, note: 'Kompleks kuliner bata terakota & arkade klasik bergaya Eropa di sebelah Plaza Senayan.' },
  w119773146:  { n: 'Apartemen Plaza Senayan Tower A', h: 91.5, st: 1, t: 'apartments', own: true, note: 'Menara hunian Kajima Apartemen Plaza Senayan Tower A berfasad batu travertin & loggia balkon.' },
  w228318462:  { n: 'Apartemen Plaza Senayan Tower B', h: 104, st: 1, t: 'apartments', own: true, note: 'Menara hunian tertinggi Apartemen Plaza Senayan Tower B (104 m) berfasad batu travertin Kajima.' },
  w228318461:  { n: 'Apartemen Plaza Senayan Tower C', h: 92.8, st: 1, t: 'apartments', own: true, note: 'Menara hunian Apartemen Plaza Senayan Tower C berfasad batu travertin & mahkota terakota.' },
  w228318464:  { n: 'Apartemen Plaza Senayan Tower D', h: 70.4, st: 1, t: 'apartments', own: true, note: 'Menara hunian Apartemen Plaza Senayan Tower D di sisi utara taman podium kolam renang.' },
  w1066747086: { n: 'Podium Parkir & Lapangan Tenis Tanah Liat Plaza Senayan', h: 11.5, st: 1, t: 'parking', own: true, note: 'Podium parkir berkisi beton dengan 2 lapangan tenis tanah liat terakota di atapnya sepanjang Jl. Jakarta.' },
  w1066747087: { n: 'Paviliun Klub Apartemen Plaza Senayan', h: 11.5, st: 1, t: 'commercial', own: true, note: 'Paviliun fasilitas penghuni & taman podium Apartemen Plaza Senayan.' },
  w228318463:  { n: 'Gedung Parkir Bertingkat Senayan Square', h: 16, st: 1, t: 'parking', own: true, note: 'Gedung parkir bertingkat berkisi beton modern di koridor Fairmont & Apartemen Plaza Senayan.' },
  w1066747084: { n: 'Gedung Parkir Timur Fairmont Jakarta', h: 16, st: 1, t: 'parking', own: true, note: 'Gedung parkir bertingkat batu terang di sisi timur Hotel Fairmont Jakarta.' },
  w436509168:  { n: 'Gedung Parkir Pintu Satu GBK', h: 11.5, st: 1, t: 'parking', own: true, note: 'Struktur parkir modern sisi Jl. Pintu Satu Senayan.' },
  w119772913:  { n: 'Gedung Perkantoran Jl. Pintu Satu Senayan', h: 42, st: 1, t: 'office', own: true, note: 'Gedung perkantoran modern batu kapur & kaca gelap di koridor Jl. Pintu Satu Senayan.' },
  w228318511:  { n: 'Gedung Perkantoran Pintu Satu Timur', h: 38.5, st: 1, t: 'office', own: true, note: 'Gedung perkantoran modernis di koridor timur PPK GBK / Jl. Pintu Satu.' },
  w162174048:  { n: 'Sentral Senayan 1', h: 79, st: 1, t: 'office', own: true, note: 'Menara perkantoran Kajima 18 lantai berfasad granit krem & kaca biru terintegrasi Plaza Senayan.' },
  w121870613:  { n: 'Sentral Senayan 2', h: 116.5, st: 1, t: 'office', own: true, note: 'Menara perkantoran Kajima 28 lantai terintegrasi sisi utara Plaza Senayan.' },
  w162174050:  { n: 'Sentral Senayan 3', h: 98, st: 1, t: 'office', own: true, note: 'Menara perkantoran 28 lantai berhelipad kuning-limau ikonik di koridor selatan Plaza Senayan.' },
  w48036723:   { n: 'Senayan City', h: 28, st: 2, t: 'mall', own: true, note: 'Mal flagship DP Architects: podium ACP perak bergaris, butik mewah double-height, kubah skylight Crystal Lagoon, kolam atap residensial & kanopi drop-off lengkung.' },
  w1503119106: { n: 'Kanopi Valet Selatan Senayan City', h: 5.5, st: 2, t: 'roof', own: true, note: 'Kanopi kaca-perak drop-off selatan Senayan City.' },
  w1503119108: { n: 'Kanopi Lobi Tenggara Senayan City', h: 5.5, st: 2, t: 'roof', own: true, note: 'Kanopi masuk tenggara Senayan City menghadap air mancur plaza.' },
  w1408408526: { n: 'SCTV Tower (Senayan City)', h: 102, st: 2, t: 'office', own: true, note: 'Menara pusat penyiaran SCTV 22 lantai berfasad kaca toska, pilaster batu krem, mahkota siaran ber-spire kembar & logo resmi bercahaya.' },
  w1408408527: { n: 'Panin Tower (Senayan City)', h: 108, st: 2, t: 'office', own: true, note: 'Menara perkantoran eksekutif Panin 24 lantai berkaca safir-toska, sirip perak, lantai mekanikal tengah & logo Panin Bank menyala.' },
  w1335039740: { n: 'Senayan City Residence', h: 87.5, st: 2, t: 'apartments', own: true, note: 'Menara hunian mewah terintegrasi Senayan City berfasad batu krem-perunggu dengan ritme balkon kaca & penthouse setback.' },
  w119772927:  { n: 'STC Senayan (Senayan Trade Center)', h: 26.6, st: 1, t: 'mall', own: true, note: 'Pusat niaga & hobi STC Senayan di Jl. Asia Afrika berfasad pita kaca horizontal & kanopi drop-off modern.' },
  w119772925:  { n: 'Gedung Panin Bank Senayan', h: 28, st: 2, t: 'office', own: true, note: 'Gedung perkantoran Bank Panin Senayan berfasad kaca biru-perak berbingkai pilaster batu putih.' },
  w228066447:  { n: 'BINUS University International (JWC Campus Senayan)', h: 21.0, st: 2, t: 'university', own: true, note: 'Kampus Joseph Wibowo Center (JWC) BINUS University International di Jl. Hang Lekir I No. 6: fasad grid ACP perak-putih, kaca biru-toska, bilah aksen biru-oranye BINUS & portiko drop-off selatan.' },
  w228066448:  { n: 'Universitas Prof. Dr. Moestopo (Beragama)', h: 18.5, st: 1, t: 'university', own: true, note: 'Gedung utama kampus Universitas Prof. Dr. Moestopo (Beragama) berbentuk U dengan halaman dalam & aksen merah marun akademik di Jl. Hang Lekir I.' },
  w493603621:  { n: 'Paviliun Fakultas Universitas Prof. Dr. Moestopo', h: 9.5, st: 1, t: 'university', own: true, note: 'Paviliun akademik & ruang kemahasiswaan di halaman dalam Kampus Universitas Prof. Dr. Moestopo.' },
  w493602953:  { n: 'Cork&Screw Country Club (The MAJ Senayan)', h: 11.5, st: 1, t: 'restaurant', own: true, note: 'Klub resor & restoran tepi lapangan golf bergaya Bali modern beratap sirap kayu, paviliun jati-kaca & kolam renang infinity.' },
  w228318358:  { n: 'The MAJ Senayan · Golf Clubhouse', h: 16, st: 1, t: 'clubhouse', own: true, note: 'Clubhouse utama Senayan National Golf Club bergaya resor tropis beratap limasan sirap lebar & beranda jati.' },
  w1516167271: { n: 'ACTA Brasserie (Senayan Park / Golf North)', h: 9.5, st: 1, t: 'restaurant', own: true, note: 'Restoran brasserie tropis modern di tepi danau & taman utara Senayan Golf dengan atap limasan lebar, kaca hangat & teras taman parasol.' },
  w496025648:  { n: 'Lapangan Tembak Senayan · PERBAKIN', h: 9.0, st: 1, t: 'sports_centre', own: true, note: 'Paviliun menembak resmi PERBAKIN di Jl. Gelora No. 1 berkanopi baja kantilever, bilik akustik kayu & lapangan tembak 25–50 m.' },
  w163526313:  { n: 'Masjid Al-Muwahhidin Kemenpora', h: 11.0, st: 1, t: 'mosque', own: true, note: 'Masjid Kompleks Kementerian Pemuda dan Olahraga RI berkubah hijau zamrud, beranda lengkung putih & menara azan.' },
  w228377019:  { n: 'Wisma Menpora', h: 12.0, st: 1, t: 'events_venue', own: true, note: 'Wisma & balai pertemuan tamu kedinasan Kemenpora RI beratap limasan terakota Jawa modern & beranda batu krem.' },
  w228377025:  { n: 'PP-ITKON Kemenpora RI', h: 14.5, st: 1, t: 'government_office', own: true, note: 'Pusat Pengembangan Iptek & Kesehatan Olahraga Nasional (Sport Science & Klinik Atlet Kemenpora RI) di Jl. Gelora.' },
  w493620951:  { n: 'Studio Mini & Auditorium Kemenpora', h: 9.0, st: 1, t: 'government_office', own: true, note: 'Gedung studio media & auditorium penunjang Kementerian Pemuda dan Olahraga RI.' },
  w493620949:  { n: 'Gedung Sekretariat Penunjang Kemenpora Utara', h: 11.5, st: 1, t: 'government_office', own: true, note: 'Gedung perkantoran & arsip penunjang Kompleks Kemenpora RI sisi Jl. Gelora.' },
  w493620950:  { n: 'Gedung Operasional & Diklat Kemenpora', h: 11.5, st: 1, t: 'government_office', own: true, note: 'Gedung diklat & layanan keolahragaan Kompleks Kemenpora RI.' },
  w1449319679: { n: 'Gedung Penunjang Gelora / KONI', h: 8.5, st: 1, t: 'government_office', own: true, note: 'Gedung penunjang operasional kawasan Gelora Senayan.' },
  w314220069:  { n: 'Kantor Kelurahan Gelora', h: 10.5, st: 1, t: 'village_office', own: true, note: 'Kantor Kelurahan Gelora (Kec. Tanah Abang, Jakarta Pusat) bergaya Betawi modern beratap limasan terakota & serambi kolom.' },
  w496025679:  { n: 'BRI Unit Gelora Senayan', h: 6.0, st: 1, t: 'bank', own: true, note: 'Kantor layanan Bank BRI Unit Gelora di persimpangan Jl. Gelora.' },
  w487354384:  { n: 'Puskesmas Kelurahan Gelora', h: 8.0, st: 1, t: 'clinic', own: true, note: 'Pusat Kesehatan Masyarakat Kelurahan Gelora di sisi barat Jl. Gelora / Palmerah.' },
  w1379246755: { n: 'Gedung Penunjang Selatan DPR RI', h: 11.5, st: 1, t: 'government_office', own: true, note: 'Gedung penunjang operasional gerbang selatan Kompleks DPR RI.' },
  r14717268:   { n: 'Fairmont Jakarta', h: 128, st: 2, t: 'hotel', own: true, note: 'Hotel bintang 5 (32 lantai): menara ramping batu kapur-kaca di atas podium taman hijau terasering simetris & kolam renang.' },
  r14717269:   { n: 'Fairmont Jakarta Porte-Cochère', h: 6.5, st: 2, t: 'roof', own: true, note: 'Kanopi drop-off batu kapur & kaca mewah serta bundaran lobi Fairmont Jakarta menghadap Jl. Asia Afrika.' },
  w119919347:  { n: 'Hotel Mulia Senayan', h: 152, st: 2, t: 'hotel', own: true, note: 'Menara hotel 40 lantai ikonik Senayan dengan fasad putih-biru lengkung & mahkota sirip layar putih bermonogram M.' },
  w119772918:  { n: 'fX Sudirman', h: 36, st: 2, t: 'mall', own: true, note: 'Pusat gaya hidup vertikal berdrum kaca elips miring bermullion perak di gerbang selatan GBK.' },
  w119772917:  { n: 'Ratu Plaza', h: 24, st: 1, t: 'mall', own: true, note: 'Kompleks mal podium travertin bertingkat & menara perkantoran 30 lantai Ratu Plaza di koridor Bundaran Senayan.' },
  w119772916:  { n: 'Panin Bank Center', h: 48, st: 2, t: 'commercial', own: true, note: 'Kantor pusat Bank Panin (Jl. Jend. Sudirman Kav. 1) berfasad kaca lengkung-V perak, kolonade granit & kanopi masuk menghadap Bundaran Senayan.' },
  w659759472:  { n: 'Kanopi Lobi Timur Panin Bank Center', h: 4.5, st: 2, t: 'roof', own: true, note: 'Kanopi drop-off kaca-perak samping Panin Bank Center.' },
  w659759479:  { n: 'Paviliun Perbankan & Lobi Panin Bank Center', h: 8, st: 2, t: 'commercial', own: true, note: 'Sayap paviliun layanan nasabah & plaza depan Panin Bank Center.' },
  w1299042491: { n: 'Terowongan & Kanopi Transisi MRT Sisingamangaraja', h: 6.4, st: 5, t: 'transportation', own: true, note: 'Portal & kanopi kaca-rusuk baja putih melengkung 326 m transisi jalur bawah tanah ke layang MRT Jakarta di median Jl. Sisingamangaraja.' },
  w227443129:  { n: 'Kementerian ATR/BPN RI (Gedung Utama)', h: 12, st: 1, t: 'government', own: true, note: 'Kantor Pusat Kementerian Agraria dan Tata Ruang / BPN (Jl. Sisingamangaraja No. 2) menghadap Bundaran Senayan berarsitektur klasik-modernis beratap limasan terakota.' },
  w227443126:  { n: 'Kementerian ATR/BPN RI (Sayap Barat)', h: 11.5, st: 1, t: 'government', own: true, note: 'Gedung perkantoran sayap barat Kompleks Kementerian ATR/BPN Senayan.' },
  w227443127:  { n: 'Kementerian ATR/BPN RI (Sayap Selatan A)', h: 11.5, st: 1, t: 'government', own: true, note: 'Gedung operasional & arsip Kompleks Kementerian ATR/BPN Jl. Sisingamangaraja.' },
  w227443128:  { n: 'Kementerian ATR/BPN RI (Sayap Selatan B)', h: 14, st: 1, t: 'government', own: true, note: 'Gedung perkantoran 4 lantai Kompleks Kementerian ATR/BPN Jl. Sisingamangaraja.' },
  w520175318:  { n: 'Paviliun Layanan Kementerian ATR/BPN', h: 8.5, st: 1, t: 'government', own: true, note: 'Paviliun layanan publik & aula Kompleks Kementerian ATR/BPN.' },
  w520175321:  { n: 'Gedung Penunjang Kementerian ATR/BPN', h: 6.5, st: 1, t: 'government', own: true, note: 'Bangunan operasional penunjang Kompleks Kementerian ATR/BPN.' },
  w122159960:  { n: 'KemenPANRB RI (Gedung Utama Senayan)', h: 15, st: 1, t: 'government', own: true, note: 'Kompleks Kementerian Pendayagunaan Aparatur Negara & Reformasi Birokrasi di sudut timur Bundaran Senayan (Jl. Jend. Sudirman Kav. 69).' },
  w228016837:  { n: 'Paviliun Sudut KemenPANRB · Pattimura', h: 9, st: 1, t: 'government', own: true, note: 'Paviliun penerima tamu modernis beratap limasan terakota di sudut Jl. Pattimura & Bundaran Senayan.' },
  w1047766424: { n: 'Gedung Penunjang KemenPANRB Barat', h: 6.5, st: 1, t: 'government', own: true, note: 'Sayap administrasi barat kompleks KemenPANRB.' },
  w1047766425: { n: 'Kanopi & Gerbang KemenPANRB', h: 5.5, st: 1, t: 'government', own: true, note: 'Gerbang masuk & paviliun keamanan kompleks KemenPANRB Jl. Pattimura.' },
  w227442903:  { n: 'Summitmas I', h: 79, st: 1, t: 'office', own: true, note: 'Menara perkantoran klasik Jepang modernis berfasad granit krem & kaca perunggu gelap.' },
  w119744459:  { n: 'Summitmas II', h: 75, st: 1, t: 'office', own: true, note: 'Menara kembar Summitmas berfasad granit krem-perunggu di koridor Jl. Jend. Sudirman.' },
  w122159938:  { n: 'Gedung E Kemendikbudristek', h: 79, st: 1, t: 'public', own: true, note: 'Menara utama Kementerian Pendidikan berfasad kisi peneduh beton krem-putih di Senayan.' },
};

export function initSenayanGbkDpr(ctx) {
  const { frame, hip, safeInset, hollowParapet, hipOBB, polyLimasan, offR } = ctx.LK;
  const {
    LMK, REC, ROADS, SLAB_CLIP, addDet, addFeat, archGlassPBR, archSolidPBR, box, cyl, edges, ext,
    inRing, lbGlow, matAndesite, matCyanGlass, matLeafD, matLeafL, matTerra, matWhiteClean,
    mkArchSign, orient, patch, pts2, putArchSign, rep, scene, spireM, stoneLM, w1Bronze, w1Champ, w1PO, woodLM,
  } = ctx;
  const scaleR = (rg, k) => {
    let sx = 0, sz = 0; for (const p of rg) { sx += p[0]; sz += p[1]; }
    sx /= rg.length; sz /= rg.length;
    return rg.map(p => [sx + (p[0] - sx) * k, sz + (p[1] - sz) * k]);
  };
  /* Guaranteed non-coplanar recessed roof + hollow parapet helper (ZERO buried cap or concave wall poke-through!) */
  const putCleanRoof = (ring, H, matParapet, matRoof, fid, parTop = 1.05, wallT = 1.35, outerOff = 0.0) => {
    const roofY = H - 0.55;
    LMK.put(matParapet, hollowParapet(ring, H - 1.6, H + parTop, outerOff, wallT), fid);
    LMK.put(matRoof,    ext([safeInset(ring, Math.max(0.35, wallT - 0.12 - outerOff))], H - 1.5, roofY), fid);
    return roofY;
  };

  /* ---------- Material PBR khusus DPR / GBK / Senayan ---------- */
  const matDprShell      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x319468, roughness: 0.40, metalness: 0.26, side: THREE.DoubleSide }), 'dprShell2', { scale: 0.26, wetK: 0.20, floodK: 0.92 });
  const matDprN3Copper   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2a7657, roughness: 0.58, metalness: 0.14, side: THREE.DoubleSide }), 'dprN3Cpr', { scale: 0.26, wetK: 0.22, floodK: 0.85 });
  const matDprRib        = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x20684a, roughness: 0.40, metalness: 0.40 }), 'dprRib2', { scale: 0.36, wetK: 0.18 });
  const matDprArchGrey   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x7a8189, roughness: 0.56, metalness: 0.14 }), 'dprArchG', { scale: 0.34, wetK: 0.22 });
  const matDprTravertine = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xded2bc, roughness: 0.56, metalness: 0.05 }), 'dprTrav', { scale: 0.28, wetK: 0.22, floodK: 0.90 });
  const matDprMuralRed   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xa63b26, roughness: 0.54, metalness: 0.08 }), 'dprMurR', { scale: 0.40, wetK: 0.18 });
  const matDprBronzeDark = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x222320, roughness: 0.40, metalness: 0.66 }), 'dprBrzD', { scale: 0.42, wetK: 0.16 });
  const matDprPave       = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2f333a, roughness: 0.84, metalness: 0.04 }), 'dprPave', { scale: 0.45, wetK: 0.26 });
  const matDprGold       = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd4a634, roughness: 0.72, metalness: 0.04 }), 'dprGold', { scale: 0.50, wetK: 0.14 });
  const matDprFlagR      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xcc2222, roughness: 0.62, metalness: 0.02, side: THREE.DoubleSide }), 'dprFlgR', { scale: 0.50, wetK: 0.12 });
  const matDprWhite      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xeeeae0, roughness: 0.46, metalness: 0.05, side: THREE.DoubleSide }), 'dprWht', { scale: 0.30, wetK: 0.22, floodK: 0.85 });
  const matDprSolarPv    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1b2b42, roughness: 0.18, metalness: 0.64, side: THREE.DoubleSide }), 'dprSlrPv', { scale: 0.22, wetK: 0.14 });
  const matDprZincRoof   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9aa4ae, roughness: 0.34, metalness: 0.56, side: THREE.DoubleSide }), 'dprZncR', { scale: 0.26, wetK: 0.16 });
  const matDprZincBlue   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8ea2b8, roughness: 0.36, metalness: 0.48, side: THREE.DoubleSide }), 'dprZncB', { scale: 0.28, wetK: 0.16 });
  const matDprTerraRoof  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8c473b, roughness: 0.44, metalness: 0.30, side: THREE.DoubleSide }), 'dprTerR', { scale: 0.28, wetK: 0.18 });
  const matDprRoofConc   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xbcbab2, roughness: 0.72, metalness: 0.05 }), 'dprRfCn', { scale: 0.32, wetK: 0.22 });
  const matDprBronze     = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x20272a, roughness: 0.08, metalness: 0.18, ...w1PO }), 'dprBrzG', { floorH: 3.6, bayW: 2.0, envBoost: 1.70, nightLit: 1.15 });
  const matHedgeRed      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8f2e2c, roughness: 0.86, metalness: 0.0 }), 'dprHdgR', { scale: 0.55, wetK: 0.14 });
  const matHedgeGrn      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2f7636, roughness: 0.86, metalness: 0.0 }), 'dprHdgG', { scale: 0.55, wetK: 0.14 });
  const matHedgeDark     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1a5428, roughness: 0.88, metalness: 0.0 }), 'dprHdgD', { scale: 0.55, wetK: 0.14 });
  const matGbkRoof = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xf0eee8, roughness: 0.42, metalness: 0.12, side: THREE.DoubleSide }), 'gbkRoof2', { scale: 0.24, wetK: 0.20, floodK: 0.85 });
  const matGbkMetal = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc2c7ce, roughness: 0.34, metalness: 0.58, side: THREE.DoubleSide }), 'gbkMet', { scale: 0.30, wetK: 0.16 });
  const matGbkTruss = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2c323a, roughness: 0.48, metalness: 0.62, side: THREE.DoubleSide }), 'gbkTrs', { scale: 0.38, wetK: 0.18 });
  const matGbkSteel = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x5c636c, roughness: 0.44, metalness: 0.62 }), 'gbkStl2', { scale: 0.40, wetK: 0.18 });
  const matGbkTurf = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2a7d32, roughness: 0.86, metalness: 0.0 }), 'gbkTurf2', { scale: 0.50, wetK: 0.18 });
  const matGbkTrack = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xa63f2e, roughness: 0.78, metalness: 0.02 }), 'gbkTrk2', { scale: 0.48, wetK: 0.22 });
  const matGbkCourt = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x245e8c, roughness: 0.72, metalness: 0.04 }), 'gbkCrt', { scale: 0.48, wetK: 0.20 });
  const matGbkSeatR = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb6322b, roughness: 0.68, metalness: 0.04 }), 'gbkStR2', { scale: 0.55, wetK: 0.20 });
  const matGbkSeatW = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdad5ca, roughness: 0.66, metalness: 0.04 }), 'gbkStW2', { scale: 0.55, wetK: 0.20 });
  const matRoofDark = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x434850, roughness: 0.72, metalness: 0.14 }), 'senRfDk', { scale: 0.40, wetK: 0.22 });
  const matPoolBlu = patch(new THREE.MeshStandardMaterial({ color: 0x157da6, roughness: 0.24, metalness: 0.12 }), 'gbkPool2', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.08, 0.48, 0.72) * (0.04 + uNight * 0.74);');
  });
  const matStadFlood = patch(new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.18, emissive: 0xfff0d4, emissiveIntensity: 0.08 }), 'gbkFld2', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.65, 1.55, 1.32) * (0.04 + 1.65 * uNight);');
  });
  const matWarmAmber = patch(new THREE.MeshStandardMaterial({ color: 0xffd28a, roughness: 0.22, emissive: 0xffb347, emissiveIntensity: 0.08 }), 'jsWrm2', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.45, 0.95, 0.38) * (0.04 + 1.35 * uNight);');
  });
  const matBronzeSculpt = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4e3c28, roughness: 0.34, metalness: 0.76 }), 'pemBrz2', { scale: 0.45, wetK: 0.16, floodK: 1.15 });
  /* Terrazzo kelabu-perunggu autentik Patung Pemuda Membangun (Imam Supardi 1972) + Api Abadi menyala hangat */
  const matPemudaTerrazzo = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x5d574f, roughness: 0.44, metalness: 0.36 }), 'pemTrz', { scale: 0.38, wetK: 0.18, floodK: 1.35 });
  const matFlameCore = patch(new THREE.MeshStandardMaterial({ color: 0xffb84d, roughness: 0.24, metalness: 0.15, emissive: 0xff8c24, emissiveIntensity: 0.35 }), 'pemFlm', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += vec3(1.85, 0.96, 0.24) * (0.22 + 1.85 * smoothstep(0.04, 0.58, uNight)) * (0.88 + 0.12 * sin(uTime * 5.2));`);
  });
  const matMrtBlueFascia = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x0c4a8a, roughness: 0.34, metalness: 0.32 }), 'mrtBluF', { scale: 0.34, wetK: 0.16 });
  const matMrtGreenAcc   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1a9c5a, roughness: 0.38, metalness: 0.22 }), 'mrtGrnF', { scale: 0.34, wetK: 0.16 });
  const matMrtCanopyGl   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x457c94, roughness: 0.14, metalness: 0.42, transparent: true, opacity: 0.72, side: THREE.DoubleSide }), 'mrtCanG', { scale: 0.26, wetK: 0.14 });
  const matFoamWhite     = patch(new THREE.MeshStandardMaterial({ color: 0xeef8fc, roughness: 0.25, metalness: 0.05, transparent: true, opacity: 0.78 }), 'bsFoam', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += vec3(0.45, 0.78, 0.95) * (0.04 + 0.55 * smoothstep(0.06, 0.62, uNight));`);
  });
  const matRedBeacon = patch(new THREE.MeshStandardMaterial({ color: 0xff3028, roughness: 0.24, emissive: 0xff2218, emissiveIntensity: 0.25 }), 'tvriBc2', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(2.2, 0.18, 0.12) * (0.3 + 2.4 * uNight) * (0.5 + 0.5 * sin(uTime * 3.2));');
  });
  const matGbkGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1a4256, roughness: 0.07, metalness: 0.14, ...w1PO }), 'gbkGls2', { floorH: 4.0, bayW: 2.2, envBoost: 1.75, nightLit: 1.30 });
  const matMuliaGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x264b68, roughness: 0.06, metalness: 0.16, ...w1PO }), 'muliaG2', { floorH: 3.7, bayW: 2.0, envBoost: 1.85, nightLit: 1.25 });
  const matFairGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x223642, roughness: 0.07, metalness: 0.18, ...w1PO }), 'fairGls', { floorH: 3.8, bayW: 2.2, envBoost: 1.80, nightLit: 1.25 });
  const matFairStone = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd8cfc0, roughness: 0.48, metalness: 0.08 }), 'fairSt', { scale: 0.30, wetK: 0.20 });
  const matDprIron = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.38, metalness: 0.78 }), 'dprIrn', { scale: 0.42, wetK: 0.14 });
  const matPsCream = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xebe4d6, roughness: 0.46, metalness: 0.05 }), 'psCrm', { scale: 0.28, wetK: 0.20, floodK: 0.90 });
  const matPsSandstone = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc9965c, roughness: 0.56, metalness: 0.04 }), 'psSandS', { scale: 0.30, wetK: 0.20, floodK: 0.92 });
  const matPsTerra = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb66c4c, roughness: 0.56, metalness: 0.05 }), 'psTer', { scale: 0.34, wetK: 0.20 });
  const matPsTeal = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x168d96, roughness: 0.32, metalness: 0.48, side: THREE.DoubleSide }), 'psTel', { scale: 0.30, wetK: 0.16, floodK: 0.95 });
  const matPsCanopyGlass = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x45a0ae, roughness: 0.14, metalness: 0.32, transparent: true, opacity: 0.72, side: THREE.DoubleSide }), 'psCanGl', { scale: 0.24, wetK: 0.14 });
  const matPsDrumGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x8aa8a6, roughness: 0.08, metalness: 0.16, ...w1PO }), 'psDrmG', { floorH: 4.2, bayW: 1.6, envBoost: 1.65, nightLit: 1.55 });
  const matPsSlateBlue = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4b879b, roughness: 0.34, metalness: 0.46, side: THREE.DoubleSide }), 'psSltB', { scale: 0.26, wetK: 0.18, floodK: 0.95 });
  const matGucciGold = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc7a35a, roughness: 0.28, metalness: 0.72 }), 'scGucG', { scale: 0.32, wetK: 0.14 });
  /* Material 3D channel-letter & arsitektur khas Senayan (Plaza Senayan, Senayan City, SCTV, Panin, STC) */
  const mat3dSenSilver  = mk3DChannelMat(patch, rep, 'ch3dSenSlv', 0xf0f4f7, 'vec3(1.18, 1.20, 1.22)', { roughness: 0.18, metalness: 0.56, dayGlow: 0.14, nightGlow: 1.48 });
  const mat3dSenGold    = mk3DChannelMat(patch, rep, 'ch3dSenGld', 0xe2c372, 'vec3(1.32, 1.10, 0.58)', { roughness: 0.22, metalness: 0.62, dayGlow: 0.16, nightGlow: 1.62 });
  const mat3dSenRed     = mk3DChannelMat(patch, rep, 'ch3dSenRed', 0xd6242c, 'vec3(1.55, 0.24, 0.22)', { roughness: 0.24, metalness: 0.22, dayGlow: 0.16, nightGlow: 1.72 });
  const mat3dSenBlue    = mk3DChannelMat(patch, rep, 'ch3dSenBlu', 0x1556a8, 'vec3(0.28, 0.62, 1.48)', { roughness: 0.24, metalness: 0.30, dayGlow: 0.14, nightGlow: 1.55 });
  const mat3dSenOrange  = mk3DChannelMat(patch, rep, 'ch3dSenOrg', 0xf3781e, 'vec3(1.58, 0.78, 0.20)', { roughness: 0.24, metalness: 0.22, dayGlow: 0.16, nightGlow: 1.70 });
  const mat3dScSlate    = mk3DChannelMat(patch, rep, 'ch3dScSlt',  0x34314f, 'vec3(0.58, 0.60, 0.94)', { roughness: 0.20, metalness: 0.58, dayGlow: 0.08, nightGlow: 1.50 });
  const mat3dScLimeGold = mk3DChannelMat(patch, rep, 'ch3dScLim',  0xc8cf58, 'vec3(1.22, 1.28, 0.48)', { roughness: 0.20, metalness: 0.56, dayGlow: 0.18, nightGlow: 1.70 });
  const matPaninGreenG  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x2a7662, roughness: 0.06, metalness: 0.16, ...w1PO }), 'panGrnG', { floorH: 3.8, bayW: 1.8, envBoost: 1.95, nightLit: 1.25 });
  const matSencyCanopyGl = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xbacbd1, roughness: 0.16, metalness: 0.28, transparent: true, opacity: 0.60, side: THREE.DoubleSide }), 'sncCanG', { scale: 0.24, wetK: 0.14 });
  const matSencyDarkGrn = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2f3339, roughness: 0.62, metalness: 0.10 }), 'sncDkGr', { scale: 0.34, wetK: 0.22 });
  const matSencyStairGr = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x90959c, roughness: 0.64, metalness: 0.06 }), 'sncStGr', { scale: 0.32, wetK: 0.22 });
  const matMirrorSilver = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdbe0e6, roughness: 0.14, metalness: 0.86 }), 'sncMirS', { scale: 0.28, wetK: 0.12 });
  const matChartreuseL  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9ec03e, roughness: 0.82, metalness: 0.00 }), 'sncChrt', { scale: 0.55, wetK: 0.14 });
  const matKanstinBlkS  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: 0.74, metalness: 0.04 }), 'sncKstB', { scale: 0.42, wetK: 0.22 });
  const mat3dSenRail    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2c323b, roughness: 0.42, metalness: 0.68 }), 'sen3dRl', { scale: 0.42, wetK: 0.14 });
  const matStcGranite   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x5c372e, roughness: 0.34, metalness: 0.16 }), 'stcGrn',  { scale: 0.32, wetK: 0.18, floodK: 0.88 });
  const matSencyStone   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd6c7b0, roughness: 0.54, metalness: 0.05 }), 'sncStn',  { scale: 0.28, wetK: 0.22, floodK: 0.90 });
  const matSencyArcade  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.38, metalness: 0.58 }), 'sncArc',  { scale: 0.34, wetK: 0.16 });
  const matSencyLedDark = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x141820, roughness: 0.22, metalness: 0.44 }), 'sncLedD', { scale: 0.36, wetK: 0.14 });
  const matPsSlateRim  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x385066, roughness: 0.34, metalness: 0.58, side: THREE.DoubleSide }), 'psSltR', { scale: 0.34, wetK: 0.16 });
  const matPsSolar     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1e2838, roughness: 0.22, metalness: 0.64, side: THREE.DoubleSide }), 'psSlr',  { scale: 0.24, wetK: 0.14 });
  const matPsRoofSand  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd0c4ae, roughness: 0.68, metalness: 0.04 }), 'psRfSd', { scale: 0.32, wetK: 0.22 });
  const matPsRoofMid   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x807a72, roughness: 0.78, metalness: 0.06 }), 'psRfMd', { scale: 0.36, wetK: 0.22 });
  const matPsXxiCream  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xebe4d5, roughness: 0.52, metalness: 0.05 }), 'psXxiC', { scale: 0.28, wetK: 0.20 });
  const matTrackTan    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd7cbb4, roughness: 0.72, metalness: 0.02 }), 'psTrkT', { scale: 0.42, wetK: 0.20 });
  const matHeliLime    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb7cc4c, roughness: 0.62, metalness: 0.06 }), 'ssHeliL', { scale: 0.38, wetK: 0.18 });
  const matCourtGreen  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2e6f56, roughness: 0.74, metalness: 0.02 }), 'gbkTnG', { scale: 0.46, wetK: 0.20 });
  /* Kaca skylight Plaza Senayan: biru-slate teduh siang hari, menyala kuning-marigold hangat interior atrium saat malam! */
  const matPsSkylightGlow = patch(new THREE.MeshStandardMaterial({ color: 0x26485e, roughness: 0.12, metalness: 0.24, emissive: 0xffc66e, emissiveIntensity: 0.06 }), 'psSkyGlw', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += vec3(1.38, 0.94, 0.42) * (0.04 + 1.55 * smoothstep(0.06, 0.62, uNight));`);
  });
  const matHeliMarkLit = patch(new THREE.MeshStandardMaterial({ color: 0xf4f2ea, roughness: 0.35, metalness: 0.05, emissive: 0xfff0c4, emissiveIntensity: 0.05 }), 'ssHeliMk', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += vec3(1.25, 1.18, 0.85) * (0.03 + 1.25 * smoothstep(0.08, 0.62, uNight));`);
  });
  const matHeliBeaconG = patch(new THREE.MeshStandardMaterial({ color: 0x62f588, roughness: 0.20, emissive: 0x42e870, emissiveIntensity: 0.18 }), 'ssHeliGn', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += vec3(0.45, 1.95, 0.72) * (0.12 + 2.10 * smoothstep(0.05, 0.55, uNight));`);
  });
  const matSencyAcp = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd4d7dc, roughness: 0.36, metalness: 0.42 }), 'sncAcp', { scale: 0.32, wetK: 0.16 });
  const matSencyTealG = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x194854, roughness: 0.06, metalness: 0.18, ...w1PO }), 'sncTlG', { floorH: 3.9, bayW: 2.0, envBoost: 1.92, nightLit: 1.32 });
  const matFxAccent = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b4886, roughness: 0.36, metalness: 0.22 }), 'fxAcc', { scale: 0.38, wetK: 0.14 });
  const matKlhkCream = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd9cdb8, roughness: 0.52, metalness: 0.06 }), 'klhkCr', { scale: 0.32, wetK: 0.22 });
  /* Kaca butik mewah berlampu vitrin emas hangat (Senayan City & Plaza Senayan flagship storefronts!) */
  const matLuxShop = patch(new THREE.MeshStandardMaterial({ color: 0x3b342b, roughness: 0.14, metalness: 0.22, emissive: 0xffd28c, emissiveIntensity: 0.12 }), 'luxShopG', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += vec3(1.18, 0.88, 0.50) * (0.14 + 1.25 * smoothstep(0.05, 0.65, uNight));`);
  });
  const matIceCyanRim = patch(new THREE.MeshStandardMaterial({ color: 0xcbeeff, roughness: 0.20, emissive: 0x62c4f5, emissiveIntensity: 0.08 }), 'iceCynR', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += vec3(0.45, 0.88, 1.35) * (0.04 + 1.25 * uNight);`);
  });
  const mkSenSign = (key, title, sub, bg, fg, accent, wPx = 768, hPx = 192) => {
    const m = mkArchSign(wPx, hPx, key, (c, w, h) => {
      c.fillStyle = bg; c.fillRect(0, 0, w, h);
      if (accent) { c.fillStyle = accent; c.fillRect(0, h - 14, w, 14); }
      c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `800 ${sub ? 52 : 70}px "Helvetica Neue", Arial, sans-serif`;
      c.fillText(title, w * 0.5, sub ? h * 0.40 : h * 0.50, w * 0.90);
      if (sub) {
        c.font = '700 26px "Helvetica Neue", Arial, sans-serif';
        c.globalAlpha = 0.88;
        c.fillText(sub, w * 0.5, h * 0.74, w * 0.90);
        c.globalAlpha = 1;
      }
    }, 'vec3(1.0, 0.97, 0.90)', 1.45);
    m.side = THREE.FrontSide;
    return m;
  };

  /* ---------- Official Bundled Logos via official-logos.js (HIGH-CONTRAST LIGHTBOX FASCIA!) ---------- */
  const logoDpr = mkOfficialLogoMat(ctx, 'dpr-ri', { mode: 'badge-text', bg: '#163526', fg: '#f8f3e6', title: 'DPR · MPR RI', sub: 'GEDUNG NUSANTARA', accent: '#d8b24c', badgeFrac: 0.22, wPx: 512, hPx: 140 });
  const logoMpr = mkOfficialLogoMat(ctx, 'mpr-ri', { mode: 'badge-text', bg: '#172c46', fg: '#f8f3e6', title: 'MPR · DPD RI', sub: 'KOMPLEKS PARLEMEN', accent: '#d8b24c', badgeFrac: 0.22, wPx: 512, hPx: 140 });
  const logoKemenpora = mkOfficialLogoMat(ctx, 'kemenpora', { mode: 'badge-text', bg: '#172844', fg: '#ffffff', title: 'KEMENPORA RI', sub: 'KEMENTERIAN PEMUDA & OLAHRAGA', accent: '#d62828', badgeFrac: 0.22, wPx: 512, hPx: 140 });
  const logoGbk = mkOfficialLogoMat(ctx, 'gbk', { mode: 'fascia', bg: '#f6f5f0', accent: '#d62828', wPx: 512, hPx: 180, padX: 0.08, padY: 0.10 });
  const logoIndArena = mkOfficialLogoMat(ctx, 'indonesia-arena', { mode: 'fascia', bg: '#15253d', accent: '#d62828', wPx: 512, hPx: 160, padX: 0.06, padY: 0.08 });
  const logoMulia = mkOfficialLogoMat(ctx, 'mulia', { mode: 'cutout', wPx: 512, hPx: 220, nightGain: 1.50 });
  const logoFairmont = mkOfficialLogoMat(ctx, 'fairmont', {
    mode: 'fascia', bg: '#1b1d22', border: '#c4a46a', forceMonoColor: '#f7ecd4',
    wPx: 640, hPx: 184, padX: 0.06, padY: 0.08, nightGain: 0.96,
    extraDraw: (c, w, h) => {
      c.fillStyle = '#d8bc84';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = '700 22px "Helvetica Neue", Arial, sans-serif';
      c.fillText('J A K A R T A', w * 0.5, h - 22);
    },
  });
  const logoFairmontLight = mkOfficialLogoMat(ctx, 'fairmont', { mode: 'fascia', bg: '#ebe3d4', border: '#b39562', accent: '#3c342b', forceMonoColor: '#221c16', wPx: 640, hPx: 172, padX: 0.07, padY: 0.10, nightGain: 0.58 });
  const logoTvriFascia = mkOfficialLogoMat(ctx, 'tvri', { mode: 'fascia', bg: '#f4f7fc', border: '#b8c8df', accent: '#0d2b5c', wPx: 560, hPx: 224, padX: 0.10, padY: 0.09, nightGain: 0.56 });
  const logoTvriGate = mkOfficialLogoMat(ctx, 'tvri', { mode: 'badge-text', bg: '#f3f6fb', border: '#aebfd8', fg: '#0c2754', title: 'LPP TVRI SENAYAN', sub: 'MEDIA PEMERSATU BANGSA · JL. GERBANG PEMUDA NO. 8', accent: '#0d2b5c', badgeFrac: 0.27, wPx: 768, hPx: 184, padX: 0.05, padY: 0.10, nightGain: 0.56 });
  const logoTvriTower = mkOfficialLogoMat(ctx, 'tvri', { mode: 'fascia', bg: '#f5f8fd', accent: '#123978', wPx: 440, hPx: 220, padX: 0.08, padY: 0.08, nightGain: 0.62 });
  const signTvriGpps = mkSenSign('tvriGppsSign', 'LPP TVRI · PUSAT PRODUKSI SIARAN', 'MEDIA PEMERSATU BANGSA · SENAYAN JAKARTA', '#0d2b5c', '#ffffff', '#38bdf8', 768, 176);
  const logoBinusOfficial = mkOfficialLogoMat(ctx, 'binus', { mode: 'fascia', bg: '#f7fafe', border: '#c4d4e6', accent: '#f39200', wPx: 640, hPx: 232, padX: 0.06, padY: 0.07, nightGain: 0.58 });
  const logoBinusPylon = mkOfficialLogoMat(ctx, 'binus', { mode: 'badge-text', bg: '#f6f9fd', border: '#bfd0e2', fg: '#004b87', title: 'BINUS @SENAYAN', sub: 'JWC CAMPUS · JL. HANG LEKIR I NO. 6', accent: '#f39200', badgeFrac: 0.30, wPx: 768, hPx: 192, padX: 0.05, padY: 0.08, nightGain: 0.58 });
  const signTvriJakarta = mkSenSign('tvriJakartaSign', 'TVRI JAKARTA', 'STASIUN PENYIARAN DKI JAKARTA', '#0d2b5c', '#ffffff', '#2e7bc4', 640, 160);
  const signMoestopo = mkSenSign('moestopoCampusSign', 'UNIVERSITAS PROF. DR. MOESTOPO', 'BERAGAMA · KAMPUS HANG LEKIR SENAYAN', '#7b1c24', '#faf3e6', '#d8a94c', 768, 176);

  /* Material khusus arsitektur TVRI, Fairmont Kajima, BINUS JWC & Universitas Moestopo */
  const matTvriConcrete = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe6e4de, roughness: 0.50, metalness: 0.06 }), 'tvriCon', { scale: 0.30, wetK: 0.22, floodK: 0.90 });
  const matTvriSlate    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3a4d66, roughness: 0.44, metalness: 0.26 }), 'tvriSlt', { scale: 0.34, wetK: 0.18 });
  const matTvriNavy     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x0d2b5c, roughness: 0.36, metalness: 0.28 }), 'tvriNvy', { scale: 0.34, wetK: 0.16 });
  const matTvriBlue     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1d62a8, roughness: 0.34, metalness: 0.24 }), 'tvriBlu', { scale: 0.34, wetK: 0.16 });
  const matTvriMastRed  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc82a24, roughness: 0.42, metalness: 0.32 }), 'tvriMrd', { scale: 0.38, wetK: 0.18 });
  const matTvriGlass    = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1e3c56, roughness: 0.07, metalness: 0.18, ...w1PO }), 'tvriGls', { floorH: 3.4, bayW: 2.0, envBoost: 1.78, nightLit: 1.28 });
  const matFairLimestone = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdbd5ca, roughness: 0.46, metalness: 0.06 }), 'fairLms', { scale: 0.28, wetK: 0.20, floodK: 0.92 });
  const matFairPodium   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc9c1b3, roughness: 0.48, metalness: 0.08 }), 'fairPod', { scale: 0.30, wetK: 0.20 });
  const matFairBronze   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4b4034, roughness: 0.34, metalness: 0.62 }), 'fairBrz', { scale: 0.38, wetK: 0.16 });
  const matBinusAcp     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe3e7ec, roughness: 0.36, metalness: 0.34 }), 'binAcp', { scale: 0.30, wetK: 0.16, floodK: 0.90 });
  const matBinusBlue    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x005596, roughness: 0.34, metalness: 0.24 }), 'binBlu', { scale: 0.34, wetK: 0.16 });
  const matBinusOrange  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xeb8616, roughness: 0.36, metalness: 0.18 }), 'binOrg', { scale: 0.34, wetK: 0.16 });
  const matBinusGlass   = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x17445c, roughness: 0.06, metalness: 0.18, ...w1PO }), 'binGls', { floorH: 3.5, bayW: 2.0, envBoost: 1.88, nightLit: 1.32 });
  const matMoestopoMar  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x7d2128, roughness: 0.50, metalness: 0.08 }), 'moeMar', { scale: 0.34, wetK: 0.20 });
  const matCarLuxDark   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1b2028, roughness: 0.20, metalness: 0.65 }), 'carLuxD', { scale: 0.42, wetK: 0.14 });
  const matCarSilver    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc2c8d0, roughness: 0.22, metalness: 0.62 }), 'carSilv', { scale: 0.42, wetK: 0.14 });
  const matCarTaxiBlu   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1f68b8, roughness: 0.24, metalness: 0.48 }), 'carTxiB', { scale: 0.42, wetK: 0.16 });
  /* Logo resmi non-Senayan-corridor (Panin Bank Center, SPARK, fX, Arcadia, BINUS); Plaza Senayan, Senayan City, SCTV, Panin Tower & STC memakai 3D channel lettermarks & emblem pahatan asli dari text-3d.js! */
  const logoPanin = mkOfficialLogoMat(ctx, 'panin', { mode: 'cutout', invertDarkToWhite: true, invertNavyToWhite: true, wPx: 640, hPx: 164, padX: 0.05, padY: 0.10, nightGain: 1.95, dayGlow: 0.14 });
  const logoSpark = mkOfficialLogoMat(ctx, 'spark', { mode: 'cutout', wPx: 512, hPx: 160, padX: 0.08, padY: 0.10 });
  const logoFx = mkOfficialLogoMat(ctx, 'fx-sudirman', { mode: 'cutout', wPx: 512, hPx: 160, padX: 0.08, padY: 0.10 });
  const signArcadia = mkSenSign('psArcadiaSign', 'ARCADIA', 'PLAZA SENAYAN · DINING COURTYARD', '#6b2f23', '#f8efe2', '#d4a656', 768, 176);
  const signBinus = mkSenSign('binusSenayanSign', 'BINUS INTERNATIONAL', 'SENAYAN · JWC CAMPUS', '#005596', '#ffffff', '#f39200', 768, 176);

  /* Helper: perimeter hollow cornice ring (ZERO solid-neon rooftop slabs!) */
  const hollowRim = (ring, y0, y1, outerSc = 0.96, innerSc = 0.90) => {
    const oR = scaleR(ring, outerSc), iR = scaleR(ring, innerSc);
    return ext([oR, [...iR].reverse()], y0, y1);
  };

  /* Helper: smooth closed elliptical ring mesh with optional scalloped height wave */
  const ellipseRing = (cx, cz, ang, rxO, rzO, rxI, rzI, yBotFn, yTopFn, segs = 64) => {
    const caA = Math.cos(ang), saA = Math.sin(ang);
    const rot = (u, v) => [cx + u * caA - v * saA, cz + u * saA + v * caA];
    const pos = [], idx = [];
    for (let i = 0; i <= segs; i++) {
      const th = (i / segs) * Math.PI * 2, ct = Math.cos(th), st = Math.sin(th);
      const yb = typeof yBotFn === 'function' ? yBotFn(th) : yBotFn;
      const yt = typeof yTopFn === 'function' ? yTopFn(th) : yTopFn;
      const [ox, oz] = rot(ct * rxO, st * rzO);
      const [ix, iz] = rot(ct * rxI, st * rzI);
      pos.push(ox, yt, oz, ix, yt, iz, ox, yb, oz, ix, yb, iz);
    }
    for (let i = 0; i < segs; i++) {
      const a = i * 4, b = (i + 1) * 4;
      idx.push(a, b, b + 1, a, b + 1, a + 1);
      idx.push(a + 2, b + 3, b + 2, a + 2, a + 3, b + 3);
      idx.push(a, a + 2, b + 2, a, b + 2, b);
      idx.push(a + 1, b + 3, a + 3, a + 1, b + 1, b + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g.toNonIndexed();
  };

  /* =========================================================================
     1) KOMPLEKS PARLEMEN DPR / MPR / DPD RI (1:1 SATELLITE & REFERENCE PHOTOS!)
        - TRUE CEREMONIAL AXIS locked to NE (+0.7644, -0.6448): Gedung Nusantara ("Kura-Kura")
          -> Grand Monumental Front Staircase -> Geometric Flower Bed (w367725573)
          -> Long Rectangular Reflecting Pool (w367725578) + Patung Elemen Estetik (But Muchtar 1977)
          -> Front Ceremonial Green Lawn (w367725580) -> Gerbang Utama (8 green-domed stone piers)
          -> Jl. Jenderal Gatot Subroto & Tol Dalam Kota Jakarta!
        - Gedung Nusantara IV / Pustakaloka (w367725586): floating cantilevered travertine monolith
          with official embossed MAJELIS PERMUSYAWARATAN RAKYAT / DEWAN PERWAKILAN RAKYAT /
          DEWAN PERWAKILAN DAERAH lettering facing Tol Dalam Kota + terracotta-red sculpted relief mural!
     ========================================================================= */
  const DPR_CX = -3033.75, DPR_CZ = 2966.75;
  const DPR_ANG = Math.atan2(-254.95, 302.25); // -0.7007 rad: +u = NE (Tol Dalam Kota!), +v = SE, -v = NW!
  const fDpr = frame(DPR_CX, DPR_CZ, DPR_ANG);
  const _dprCa = Math.cos(DPR_ANG), _dprSa = Math.sin(DPR_ANG);
  const toDprW = (u, v, y) => [DPR_CX + u * _dprCa - v * _dprSa, y, DPR_CZ + u * _dprSa + v * _dprCa];

  /* 1A) GEDUNG NUSANTARA ("GEDUNG KURA-KURA" — w1372619986) + FULL NE CEREMONIAL PLAZA AXIS */
  addDet('w1372619986', ({ fid }) => {
    /* 1) Podium modernis lantai dasar kaca gelap bermullion rapat + pelat kantilever putih + teras atap batu gelap */
    LMK.put(matAndesite,  box(fDpr, 0, 0, -0.15, 114, 0.72, 116), fid);
    LMK.put(matDprBronze, box(fDpr, 0, 0,  0.55,  96, 6.75,  98), fid);
    for (let dv = -46; dv <= 46; dv += 5.75) {
      for (const sd of [-1, 1]) LMK.put(matDprWhite, box(fDpr, sd * 48.6, dv, 0.55, 0.75, 6.8, 0.55), fid);
    }
    for (let du = -46; du <= 46; du += 5.75) {
      for (const sd of [-1, 1]) LMK.put(matDprWhite, box(fDpr, du, sd * 49.6, 0.55, 0.55, 6.8, 0.75), fid);
    }
    /* Pelat kantilever putih tebal (y=7.2..9.65 m) + dek atap teras arang gelap + parapet putih tipis keliling */
    LMK.put(matDprWhite, box(fDpr, 0, 0, 7.20, 108, 2.45, 110), fid);
    LMK.put(matRoofDark, box(fDpr, 0, 0, 9.65, 104, 0.18, 106), fid);
    for (const sd of [-1, 1]) {
      LMK.put(matDprWhite, box(fDpr, sd * 53.3, 0, 9.65, 1.3, 0.72, 110), fid);
      LMK.put(matDprWhite, box(fDpr, 0, sd * 54.3, 9.65, 108, 0.72, 1.3), fid);
    }
    /* 4 Taman Atap Sunken Persegi di keempat sudut podium (persis Photo #2 & #3!) */
    if (!window.__EXTRA_SHRUBS) window.__EXTRA_SHRUBS = [];
    for (const su of [-35.5, 35.5]) {
      for (const sv of [-37.5, 37.5]) {
        LMK.put(matDprWhite, box(fDpr, su, sv, 9.75, 19.6, 0.45, 19.6), fid);
        LMK.put(matGbkTurf,  box(fDpr, su, sv, 9.96, 17.8, 0.34, 17.8), fid);
        for (const [ou, ov] of [[-4.5, -4.5], [4.5, -4.5], [-4.5, 4.5], [4.5, 4.5], [0, 0]]) {
          const [gx, gz] = fDpr.P(su + ou, sv + ov);
          window.__EXTRA_SHRUBS.push([gx, 10.30, gz, DPR_ANG + ou, 2.2, 1.85, 2.2, 0.18, 0.52, 0.22]);
        }
      }
    }
    /* Ramp pejalan kaki beton putih kantilever di sisi SE podium (persis Photo #3 kiri!) */
    {
      const gRamp = new THREE.BoxGeometry(58, 0.85, 6.2);
      gRamp.rotateZ(-0.155); gRamp.rotateY(fDpr.ry);
      const [rxR, rzR] = fDpr.P(-10, 57.5);
      gRamp.translate(rxR, 5.1, rzR);
      LMK.put(matDprWhite, gRamp, fid);
      LMK.put(matDprWhite, box(fDpr, -44, 57.5, 0.10, 14, 1.2, 7.2), fid);
    }

    /* 2) TANGGA SEREMONIAL UTAMA (MENGHADAP DEAD NORTHEAST KE JL. GATOT SUBROTO & TOL DALAM KOTA — PHOTO #1, #2, #3!) */
    for (let s = 0; s < 18; s++) {
      const du = 48.0 + s * 1.65;
      const hSt = Math.max(0.45, 9.55 - s * 0.51);
      /* Anak tangga granit abu gelap lebar 24 m + karpet jalur tengah marmer krem-putih lebar 7.2 m! */
      LMK.put(matRoofDark, box(fDpr, du, 0, 0.12, 1.75, hSt, 24.4), fid);
      LMK.put(matDprWhite, box(fDpr, du, 0, hSt + 0.08, 1.72, 0.14, 7.2), fid);
    }
    /* Dinding pipi tangga beton putih miring lebar di kiri-kanan tangga utama (Photo #3!) */
    for (const sd of [-1, 1]) {
      const gCheek = new THREE.BoxGeometry(31.5, 1.95, 1.85);
      gCheek.rotateZ(-0.305); gCheek.rotateY(fDpr.ry);
      const [sx, sz] = fDpr.P(62.2, sd * 13.0);
      gCheek.translate(sx, 5.35, sz);
      LMK.put(matDprWhite, gCheek, fid);
      /* Landing atas lebar + balkon panggung depan di puncak tangga */
      LMK.put(matDprWhite, box(fDpr, 49.5, sd * 13.0, 0.2, 6.5, 9.6, 2.2), fid);
    }
    /* Portal belakang SW menghadap Lapangan Upacara & Taman Triple-X (2 sirip buttress miring abu-abu — Photo #2 bawah!) */
    for (const sd of [-1, 1]) {
      const gButt = new THREE.BoxGeometry(16.0, 8.8, 3.2);
      gButt.rotateZ(0.32); gButt.rotateY(fDpr.ry);
      const [bxB, bzB] = fDpr.P(-54.5, sd * 12.2);
      gButt.translate(bxB, 4.4, bzB);
      LMK.put(matDprArchGrey, gButt, fid);
    }
    LMK.put(matDprWhite, box(fDpr, -55.0, 0, 0.15, 12.0, 4.8, 12.0), fid);

    /* 3) CANGKANG SAYAP GANDA EMERALD-JADE PARABOLIK SOEJOEDI ("GEDUNG KURA-KURA")
          TERBELAH PRESISI SEPANJANG POROS SW <-> NE (v = 0) + 2 BUSUR BETON ABU-ABU MENGHADAP TOL DALAM KOTA! */
    const nu = 30, nv = 24;
    const archVAt = (uN) => 1.35 + Math.pow(Math.abs(uN), 2.1) * 9.4;
    const shellY = (vN, uN) => {
      const arch = 1.0 - uN * uN * 0.64;
      const wing = 1.0 - Math.pow(Math.max(0, (vN - 0.08) / 0.92), 1.50) * 0.64;
      const tipLift = Math.pow(Math.abs(uN), 3.0) * 1.15 * (1.0 - vN * 0.55);
      const lift = 1.0 - Math.exp(-vN * 6.5) * 0.08;
      return 10.6 + 23.4 * arch * wing * lift + tipLift;
    };
    for (const side of [-1, 1]) {
      const pos = [], idx = [];
      for (let i = 0; i <= nv; i++) {
        const vN = i / nv;
        for (let j = 0; j <= nu; j++) {
          const uN = (j / nu) * 2 - 1;
          const vInner = archVAt(uN) + 0.6;
          const vOuter = 48.8 * Math.sqrt(Math.max(0.08, 1.0 - uN * uN * 0.62));
          const v = side * (vInner + vN * Math.max(2.0, vOuter - vInner));
          const u = uN * (45.0 * (1.0 - vN * 0.10));
          const [wx, wy, wz] = toDprW(u, v, shellY(vN, uN));
          pos.push(wx, wy, wz);
        }
      }
      const stride = nu + 1;
      for (let i = 0; i < nv; i++) {
        for (let j = 0; j < nu; j++) {
          const a = i * stride + j, b = (i + 1) * stride + j, c = b + 1, d = a + 1;
          if (side < 0) idx.push(a, b, c, a, c, d);
          else          idx.push(a, c, b, a, d, c);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx); g.computeVertexNormals();
      LMK.put(matDprShell, g.toNonIndexed(), fid);

      /* Rusuk halus melengkung mengikuti kontur sayap tembaga-patina */
      for (let r = 1; r <= 7; r++) {
        const uN = -0.84 + ((r - 1) / 6) * 1.68;
        const pts = [];
        for (let i = 0; i <= 12; i++) {
          const vN = i / 12;
          const vInner = archVAt(uN) + 0.6;
          const vOuter = 48.8 * Math.sqrt(Math.max(0.08, 1.0 - uN * uN * 0.62));
          const v = side * (vInner + vN * Math.max(2.0, vOuter - vInner));
          const u = uN * (45.0 * (1.0 - vN * 0.10));
          pts.push(new THREE.Vector3(...toDprW(u, v, shellY(vN, uN) + 0.18)));
        }
        LMK.put(matDprRib, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.18, 5), fid);
      }
      /* Dinding drum akustik hangat cokelat-kayu & kaca gelap reses di bawah bibir atap kubah (persis Photo #1 & #3!) */
      for (const endSgn of [-1, 1]) {
        const gPts = [], gIdx = [];
        const nG = 14;
        for (let i = 0; i <= nG; i++) {
          const vN = i / nG;
          const uN = endSgn * 0.90;
          const vInner = archVAt(uN) + 0.4;
          const vOuter = 44.5 * Math.sqrt(Math.max(0.12, 1.0 - uN * uN * 0.62));
          const v = side * (vInner + vN * Math.max(2.0, vOuter - vInner));
          const u = uN * (42.5 * (1.0 - vN * 0.10));
          const yT = shellY(vN, uN) - 0.45;
          const [wx, , wz] = toDprW(u, v, 0);
          gPts.push(wx, 9.7, wz, wx, yT, wz);
        }
        for (let i = 0; i < nG; i++) {
          const a = i * 2, b = (i + 1) * 2;
          gIdx.push(a, b, b + 1, a, b + 1, a + 1, a, b + 1, b, a, a + 1, b + 1);
        }
        const gGl = new THREE.BufferGeometry();
        gGl.setAttribute('position', new THREE.Float32BufferAttribute(gPts, 3));
        gGl.setIndex(gIdx); gGl.computeVertexNormals();
        LMK.put(w1Bronze, gGl.toNonIndexed(), fid);
      }
    }

    /* 4) DUA BUSUR BETON ABU-ABU SKULPTURAL (HOURGLASS SPINE ARCHES — PHOTO #1, #2, #3!)
          Menyapu mulus dari kaki belakang SW (u=-48, v=±10.8) -> menyempit rapat di puncak tengah (u=0, v=±1.35, y=34.8)
          -> melebar memeluk puncak Tangga Seremonial NE (u=+48, v=±10.8) menghadap Tol Dalam Kota! */
    for (const sd of [-1, 1]) {
      const archPts = [];
      for (let j = 0; j <= 20; j++) {
        const uN = (j / 20) * 2 - 1;
        const u = uN * 48.5;
        const v = sd * archVAt(uN);
        const y = 9.6 + 25.4 * (1.0 - uN * uN * 0.94);
        archPts.push(new THREE.Vector3(...toDprW(u, v, y)));
      }
      LMK.put(matDprArchGrey, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 24, 1.48, 8), fid);
    }
    /* Skylight punggung kaca di celah sempit antara 2 busur beton utama */
    {
      const skPts = [];
      for (let j = 0; j <= 16; j++) {
        const uN = (j / 16) * 2 - 1;
        skPts.push(new THREE.Vector3(...toDprW(uN * 40.0, 0, 10.6 + 23.8 * (1.0 - uN * uN * 0.85))));
      }
      LMK.put(matCyanGlass, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(skPts), 16, 1.15, 6), fid);
    }

    /* 5) POROS PLAZA SEREMONIAL LENGKAP MENUJU JL. GATOT SUBROTO (u = +78 .. +428 m — PHOTO #1, #2, #4, #5!) */
    /* 5a) Bulevar aspal seremonial kiri-kanan + pelataran depan tangga */
    LMK.put(matDprPave, box(fDpr, 134, 0, 0.04, 118, 0.12, 96), fid);
    for (const sd of [-1, 1]) {
      LMK.put(matDprPave, box(fDpr, 305, sd * 24.5, 0.04, 245, 0.12, 22.0), fid);
    }

    /* 5b) Taman Topiary Geometris Formal Depan Nusantara III (w367725573: u=105..161, v=-13.5..+9.2 — 1:1 Google Earth Image 2!) */
    LMK.put(matDprWhite, box(fDpr, 133.0, -2.2, 0.08, 56.0, 0.30, 22.4), fid);
    LMK.put(matGbkTurf,  box(fDpr, 133.0, -2.2, 0.28, 54.0, 0.24, 20.4), fid);
    /* Bingkai semak topiary hijau gelap keliling + motif belah ketupat & chevron diagonal tajam + roset tengah */
    for (const sd of [-1, 1]) {
      LMK.put(matHedgeDark, box(fDpr, 133.0, -2.2 + sd * 8.8, 0.50, 50.5, 0.55, 1.65), fid);
      LMK.put(matHedgeDark, box(fDpr, 133.0 + sd * 24.4, -2.2, 0.50, 1.65, 0.55, 19.0), fid);
      LMK.put(matHedgeDark, box(fDpr, 133.0 + sd * 14.0, -2.2, 0.50, 1.45, 0.55, 16.0), fid);
      for (const angD of [-0.62, 0.62]) {
        const fDiag = frame(...fDpr.P(133.0 + sd * 12.2, -2.2), DPR_ANG + angD);
        LMK.put(matHedgeDark, box(fDiag, 0, 0, 0.50, 19.2, 0.55, 1.35), fid);
      }
    }
    const [gxC, gzC] = fDpr.P(133.0, -2.2);
    LMK.put(matDprWhite,  cyl(gxC, gzC, 0.40, 0.30, 4.8, 4.8, 16), fid);
    LMK.put(matHedgeDark, cyl(gxC, gzC, 0.56, 0.52, 3.4, 3.1, 16), fid);
    LMK.put(matDprGold,   cyl(gxC, gzC, 0.80, 0.34, 1.5, 1.2, 12), fid);

    /* 5c) KOLAM AIR MANCUR PERSEGI PANJANG ASLI OSM (w367725578, u = +185..+315 m — 130 m x 22 m!) */
    const rPool = (REC?.a || []).find(a => a.id === 'w367725578');
    if (rPool && rPool.r && rPool.r[0]) {
      const poolRing = orient([pts2(rPool.r[0])])[0];
      LMK.put(matDprWhite, hollowParapet(poolRing, 0.0, 0.72, 0.0, 1.45), fid);
      LMK.put(matPoolBlu,  ext([safeInset(poolRing, 1.25)], 0.18, 0.52), fid);
    } else {
      LMK.put(matDprWhite, box(fDpr, 250, 0, 0.06, 130, 0.66, 24.0), fid);
      LMK.put(matPoolBlu,  box(fDpr, 250, 0, 0.26, 127, 0.32, 21.2), fid);
    }
    for (const fu of [222, 244, 266, 288]) {
      const [jfx, jfz] = fDpr.P(fu, 0);
      (ctx.state.JAKSEL_FOUNTAINS ||= []).push([jfx, jfz, 5.4, 220, 0.26]);
    }

    /* 5d) MONUMEN "ELEMEN ESTETIK" (karya But Muchtar, 1977 — 1:1 PHOTO #1, #2, #4, #5!)
           Berdiri gagah DI DALAM ujung barat daya Kolam Air Mancur (u = +194 m, v = 0),
           menghadap DEAD NORTHEAST ke Jl. Gatot Subroto dengan latar Tangga Utama & Kubah Hijau!
           Siluet 3 bingkai perunggu gelap patinasi berlubang saling bertumpuk di atas plinth beton lebar! */
    {
      const [ex, ez] = fDpr.P(194.0, 0);
      const fEl = frame(ex, ez, DPR_ANG);
      /* Plinth beton berundak lebar muncul dari air kolam (lebar melintang v=11.6 m, tebal u=3.4 m, tinggi 2.7 m) */
      LMK.put(matAndesite,  box(fEl, 0, 0, 0.18, 3.8, 0.65, 12.2), fid);
      LMK.put(matDprArchGrey, box(fEl, 0, 0, 0.75, 3.2, 2.05, 11.4), fid);

      const addHollowBronzeFrame = (du, vCtr, yBot, yTop, wV, thick, depth) => {
        const hF = yTop - yBot;
        /* Kaki penyangga tirus dari plinth */
        LMK.put(matDprBronzeDark, box(fEl, du, vCtr, 2.75, depth * 0.9, yBot - 2.65, thick * 1.45), fid);
        /* Batang bawah, atas, kiri (-v), & kanan (+v) membentuk bingkai abstrak organik berongga! */
        LMK.put(matDprBronzeDark, box(fEl, du, vCtr, yBot, depth, thick, wV), fid);
        LMK.put(matDprBronzeDark, box(fEl, du, vCtr, yTop - thick, depth, thick * 1.15, wV + 0.35), fid);
        LMK.put(matDprBronzeDark, box(fEl, du, vCtr - (wV * 0.5 - thick * 0.5), yBot, depth, hF, thick), fid);
        LMK.put(matDprBronzeDark, box(fEl, du, vCtr + (wV * 0.5 - thick * 0.5), yBot, depth, hF, thick), fid);
      };
      /* 1) Bingkai Kiri Tinggi (sisi NW, -v) + 3 sirip tonjolan samping + menara ujung vertikal menjulang y=14.6 m (persis Photo #1 kiri!) */
      addHollowBronzeFrame(-0.55, -3.35, 5.4, 12.2, 4.7, 0.92, 0.95);
      LMK.put(matDprBronzeDark, box(fEl, -0.55, -3.55, 12.1, 0.95, 2.65, 0.95), fid); // puncak menjulang kiri!
      for (const yFin of [7.2, 9.2, 10.9]) {
        LMK.put(matDprBronzeDark, box(fEl, -0.55, -5.95, yFin, 0.85, 0.58, 1.35), fid); // 3 tonjolan horisontal ciri khas kiri Photo #1!
      }
      /* 2) Bingkai Kanan Melengkung (sisi SE, +v, persis Photo #1 kanan!) */
      addHollowBronzeFrame(-0.55, +3.25, 5.3, 11.8, 4.6, 0.90, 0.95);
      LMK.put(matDprBronzeDark, box(fEl, -0.55, +5.45, 9.4, 0.85, 0.58, 1.10), fid);
      /* 3) Bingkai Tengah-Depan Bertumpuk (offset +u = +1.05 m ke arah Tol, kaki tengah tirus — persis Photo #1 tengah!) */
      addHollowBronzeFrame(+1.05, -0.10, 4.7, 10.5, 5.1, 0.92, 0.95);
      LMK.put(matDprBronzeDark, box(fEl, +0.25, -0.10, 7.6, 1.9, 0.72, 4.2), fid); // palang penghubung spasial 3D antar-bingkai!
    }

    /* 5e) Taman Rumput Median Depan antara Kolam Air Mancur & Gerbang Utama (w367725580, u = +322..+422 m — Photo #4!) */
    LMK.put(matDprWhite, box(fDpr, 372, 0, 0.08, 98.0, 0.24, 24.4), fid);
    LMK.put(matGbkTurf,  box(fDpr, 372, 0, 0.20, 96.0, 0.20, 22.4), fid);
    /* Emblem bunga hias merah-emas di tengah rumput depan (persis Photo #4!) */
    LMK.put(matHedgeRed, box(fDpr, 374, 0, 0.36, 26.0, 0.24, 8.5), fid);
    LMK.put(matDprGold,  box(fDpr, 374, 0, 0.44, 18.0, 0.22, 4.2), fid);

    /* 5f) Tiang Bendera Seremonial: 2 Tiang Merah Putih utama di kanan tangga (Photo #1) + 16 tiang bendera berderet di tepi SE bulevar (Photo #4!) */
    for (let k = 0; k < 2; k++) {
      const [fx, fz] = fDpr.P(74.0, 19.5 + k * 4.2);
      LMK.put(matDprWhite, cyl(fx, fz, 0.14, 16.5, 0.12, 0.05, 8), fid);
      /* Bendera Sang Saka Merah Putih (tiang 1) & Bendera Parlemen Putih (tiang 2) — Photo #1! */
      const fFlg = frame(fx, fz, DPR_ANG + 0.55);
      LMK.put(k === 0 ? matDprFlagR : matDprWhite, box(fFlg, 1.65, 0, 14.8, 3.2, 1.05, 0.08), fid);
      LMK.put(matDprWhite, box(fFlg, 1.65, 0, 13.75, 3.2, 1.05, 0.08), fid);
    }
    for (let fu = 152; fu <= 392; fu += 16) {
      const [fx, fz] = fDpr.P(fu, 36.5);
      LMK.put(matDprWhite, cyl(fx, fz, 0.14, 13.5, 0.09, 0.04, 6), fid);
    }
  });

  /* 1B) GEDUNG NUSANTARA IV / GEDUNG PUSTAKALOKA (w367725586 — 1:1 PHOTO #4 & PHOTO #5!)
         Monolit batu travertin krem melayang di atas pilotis gelap + atap pelana melengkung
         + HURUF TIMBUL RAKSASA "MAJELIS PERMUSYAWARATAN RAKYAT · DEWAN PERWAKILAN RAKYAT · DEWAN PERWAKILAN DAERAH"
           menghadap DEAD NORTHEAST ke Jl. Gatot Subroto & Tol Dalam Kota
         + RELIEF MURAL MERAH TERAKOTA di dinding sisi SE menghadap Kolam Air Mancur! */
  addDet('w367725586', ({ fid, ring }) => {
    /* Lantai dasar pilotis reses gelap agar kotak travertin atas tampak melayang (persis Photo #5!) */
    LMK.put(matAndesite,      ext([safeInset(ring, 0.2)], -0.15, 0.45), fid);
    LMK.put(matDprBronze,     ext([safeInset(ring, 3.6)], 0.45, 3.85), fid);
    /* Monolit travertin krem utama y=3.85..13.85 m */
    LMK.put(matDprTravertine, ext([safeInset(ring, 0.12)], 3.85, 13.85), fid);
    LMK.put(matRoofDark,      ext([safeInset(ring, 1.10)], 13.60, 14.05), fid);
    /* Atap pelana lengkung cekung gelap + rangkaian PLTS Atap DPR RI (1:1 Photo #4 & Google Earth top-right!) */
    {
      const fN4 = frame(-2909.3, 2784.3, DPR_ANG);
      const nSeg = 14;
      for (let i = 0; i < nSeg; i++) {
        const uA = -1 + (2 * i) / nSeg, uB = -1 + (2 * (i + 1)) / nSeg, uM = (uA + uB) * 0.5;
        const ySaddle = 14.35 + 2.85 * (uM * uM);
        LMK.put(matRoofDark, box(fN4, uM * 30.5, 0, ySaddle, 5.2, 0.48, 44.0), fid);
        if (i >= 1 && i <= nSeg - 2) {
          for (const vBank of [-11.0, +11.0]) {
            LMK.put(matDprSolarPv, box(fN4, uM * 30.5, vBank, ySaddle + 0.52, 3.6, 0.10, 17.5), fid);
            LMK.put(matGbkMetal,   box(fN4, uM * 30.5, vBank, ySaddle + 0.44, 3.8, 0.08, 17.8), fid);
          }
        }
      }
      LMK.put(matDprShell, hollowParapet(ring, 13.7, 14.45, 0.0, 2.2), fid);
    }
    /* PAPAN HURUF TIMBUL RESMI DI FASAD NORTHEAST ([-2893.5,2736] -> [-2859,2777.5], menghadap DEAD NORTHEAST ke Tol Dalam Kota!) */
    {
      const pNW = [-2893.5, 2736.0], pSE = [-2859.0, 2777.5];
      const mx = (pNW[0] + pSE[0]) * 0.5, mz = (pNW[1] + pSE[1]) * 0.5;
      const wWall = Math.hypot(pSE[0] - pNW[0], pSE[1] - pNW[1]);
      const aWall = Math.atan2(pSE[1] - pNW[1], pSE[0] - pNW[0]);
      const fNE = frame(mx, mz, aWall);
      const matMprDprLetters = mkArchSign(1536, 384, 'dprArchSign_shared', (c, w, h) => {
        /* Tekstur batu travertin hangat + sambungan blok batu halus */
        c.fillStyle = '#ddd0b8'; c.fillRect(0, 0, w, h);
        c.strokeStyle = 'rgba(130,115,92,0.22)'; c.lineWidth = 2;
        for (let y = 48; y < h; y += 48) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
        for (let x = 96; x < w; x += 96) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
        /* Huruf timbul arsitektural gelap dengan bayangan kedalaman 3D (persis Photo #4 & #5!) */
        c.textAlign = 'center'; c.textBaseline = 'middle';
        const lines = [
          { txt: 'MAJELIS PERMUSYAWARATAN RAKYAT', y: h * 0.25, sz: 62 },
          { txt: 'DEWAN PERWAKILAN RAKYAT',        y: h * 0.53, sz: 62 },
          { txt: 'DEWAN PERWAKILAN DAERAH',        y: h * 0.80, sz: 58 },
        ];
        for (const ln of lines) {
          c.font = `900 ${ln.sz}px "Helvetica Neue", Arial, sans-serif`;
          c.fillStyle = 'rgba(30,26,22,0.52)';
          c.fillText(ln.txt, w * 0.5 + 5, ln.y + 6, w * 0.92);
          c.fillStyle = '#4e483f';
          c.fillText(ln.txt, w * 0.5, ln.y, w * 0.92);
        }
      }, 'vec3(1.0, 0.95, 0.84)', 1.25);
      matMprDprLetters.side = THREE.FrontSide;
      putArchSign(matMprDprLetters, wWall - 2.6, 8.8, fNE, 0, -0.26, 8.95, Math.PI);
    }
    /* RELIEF MURAL MERAH TERAKOTA IKONIK DI DINDING SISI SE (menghadap Kolam Air Mancur — Photo #4 & #5 kiri!) */
    {
      const pNE = [-2859.0, 2777.5], pSW = [-2920.0, 2828.0];
      const mx = (pNE[0] + pSW[0]) * 0.5, mz = (pNE[1] + pSW[1]) * 0.5;
      const aSE = Math.atan2(pSW[1] - pNE[1], pSW[0] - pNE[0]);
      const fSE = frame(mx, mz, aSE);
      /* Komposisi relief 3D terakota-merah menonjol 0.45 m di ujung NE dinding SE (du = -32..-10 m) */
      LMK.put(matDprMuralRed, box(fSE, -21.5, -0.35, 5.2, 20.5, 6.8, 0.55), fid);
      for (let m = 0; m < 8; m++) {
        const duM = -30.0 + m * 2.4;
        const hM = 4.2 + ((m * 3) % 4) * 0.85;
        LMK.put(matDprMuralRed, box(fSE, duM, -0.62, 5.0 + (m % 2) * 0.6, 1.35, hM, 0.48), fid);
      }
      LMK.put(matDprTravertine, box(fSE, -21.5, -0.45, 7.6, 16.5, 1.1, 0.32), fid);
    }
  });

  /* 1C) GEDUNG NUSANTARA I (w367725587 — 98 m, 23F iconic white-banded tower + vertical travertine core slabs + helipad + skybridge!) */
  addDet('w367725587', ({ fid, ring, f, o }) => {
    const uM = (o.u0 + o.u1) * 0.5, vM = (o.v0 + o.v1) * 0.5;
    LMK.put(matDprWhite,  ext([safeInset(ring, 0.2)], -0.15, 2.4), fid);
    LMK.put(matDprBronze, ext([safeInset(ring, 0.9)], 2.4, 8.2), fid);
    LMK.put(matDprWhite,  ext([safeInset(ring, 0.35)], 5.2, 5.95), fid);
    putCleanRoof(ring, 9.8, matDprWhite, matRoofDark, fid, 0.95, 1.25, 0.0);
    const L = Math.min(76, Math.max(58, o.L * 0.62)), W = Math.min(26, Math.max(20, o.W * 0.25));
    const tU = uM + 8.0, tV = vM;
    LMK.put(matMuliaGlass, box(f, tU, tV, 9.5, L, 84.0, W), fid);
    for (let y = 13.0; y <= 91.5; y += 3.55) {
      LMK.put(matDprWhite, box(f, tU, tV, y, L + 1.6, 0.82, W + 1.6), fid);
    }
    for (const sd of [-1, 1]) {
      LMK.put(matDprTravertine, box(f, tU + sd * (L * 0.5 - 3.8), tV, 9.5, 9.6, 87.2, W * 0.64), fid);
      for (const uFrac of [-0.26, -0.09, 0.09, 0.26]) {
        LMK.put(matDprWhite, box(f, tU + uFrac * L, tV + sd * (W * 0.5 + 0.35), 9.5, 0.90, 84.5, 0.72), fid);
      }
    }
    LMK.put(matDprWhite,  box(f, tU, tV, 93.5, L + 2.6, 3.2, W + 2.6), fid);
    LMK.put(matRoofDark,  box(f, tU, tV, 96.68, L - 1.5, 0.42, W - 1.5), fid);
    LMK.put(matDprWhite,  box(f, tU, tV, 97.0, L * 0.54, 3.6, W * 0.58), fid);
    const [txC, tzC] = f.P(tU, tV);
    LMK.put(matRoofDark,  cyl(txC, tzC, 100.58, 0.24, 7.6, 7.6, 20), fid);
    LMK.put(w1Champ,      new THREE.TorusGeometry(5.6, 0.22, 6, 20).rotateX(Math.PI * 0.5).translate(txC, 100.88, tzC), fid);
    LMK.put(spireM,       cyl(...f.P(tU - L * 0.22, tV), 100.5, 16.5, 0.22, 0.06, 8), fid);
    LMK.put(matRedBeacon, new THREE.SphereGeometry(0.42, 8, 6).translate(...(() => { const p = f.P(tU - L * 0.22, tV); return [p[0], 117.2, p[1]]; })()), fid);
    const sbFr = frame(-3160, 2932, Math.atan2(2906 - 2957, -3135 - (-3184)));
    LMK.put(matDprWhite,  box(sbFr, 0, 0, 10.8, 38, 0.65, 6.2), fid);
    LMK.put(matCyanGlass, box(sbFr, 0, 0, 11.45, 36, 3.2, 5.4), fid);
    LMK.put(matDprWhite,  box(sbFr, 0, 0, 14.65, 38, 0.60, 6.4), fid);
  });

  /* =========================================================================
     DPR/MPR/DPD ARCHITECTURAL HELPERS (100% LOCKED TO SOEJOEDI MASTERPLAN AXIS `fDpr`!)
     Eliminates EVERY generic box penthouse, crooked OBB angle, and flat green slab!
     ========================================================================= */
  const mkDprMesh = (verts) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.computeVertexNormals();
    return g;
  };
  const pushTriW = (arr, a, b, c) => { arr.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); };
  /* Invariant upward-facing roof triangle: guarantees normal.y > 0 so sunlight ALWAYS illuminates roof slopes correctly! */
  const pushRoofTriW = (arr, a, b, c) => {
    const e1x = b[0] - a[0], e1z = b[2] - a[2], e2x = c[0] - a[0], e2z = c[2] - a[2];
    if (e1z * e2x - e1x * e2z < 0) arr.push(a[0], a[1], a[2], c[0], c[1], c[2], b[0], b[1], b[2]);
    else                           arr.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };
  const pushRoofQuadW = (arr, a, b, c, d) => { pushRoofTriW(arr, a, b, c); pushRoofTriW(arr, a, c, d); };

  const addDprFacadeFins = (ring, y0, y1, fid, step = 4.6) => {
    for (const e of edges(ring, 8.0)) {
      const nF = Math.max(2, Math.floor(e.l / step));
      for (let k = 1; k < nF; k++) {
        LMK.put(matDprWhite, box(e.fr, (k / nF) * e.l, -0.45, y0, 0.36, y1 - y0, 0.85), fid);
      }
    }
  };

  /* Real PLTS Atap DPR RI Rooftop Solar PV Panel Arrays (1:1 Google Earth, polygon-clipped when ring supplied!) */
  const addDprSolarGrid = (u0, u1, v0, v1, y0, fid, { alongU = true, pitch = 3.1, panelW = 2.05, aisle = 2.4, ring = null } = {}) => {
    const uM = (u0 + u1) * 0.5, vM = (v0 + v1) * 0.5, L = u1 - u0, W = v1 - v0;
    if (L < 5 || W < 5) return;
    const inner = ring ? safeInset(ring, 1.1) : null;
    const okStrip = (uc, vc, du, dv) => {
      if (!inner) return true;
      for (const [su, sv] of [[uc, vc], [uc - du, vc - dv], [uc + du, vc + dv]]) {
        const [wx, wz] = fDpr.P(su, sv);
        if (!inRing(wx, wz, inner)) return false;
      }
      return true;
    };
    if (!inner) LMK.put(matDprRoofConc, box(fDpr, uM, vM, y0, L, 0.14, W), fid);
    if (alongU) {
      const hasAisle = L > 34;
      const segs = hasAisle ? [[u0 + 1.2, uM - aisle * 0.5], [uM + aisle * 0.5, u1 - 1.2]] : [[u0 + 1.2, u1 - 1.2]];
      for (const [su0, su1] of segs) {
        const sL = su1 - su0, sM = (su0 + su1) * 0.5;
        for (let v = v0 + 1.8; v <= v1 - 1.8; v += pitch) {
          if (!okStrip(sM, v, sL * 0.48, 0)) continue;
          LMK.put(matGbkMetal,   box(fDpr, sM, v, y0 + 0.16, sL, 0.10, panelW + 0.16), fid);
          LMK.put(matDprSolarPv, box(fDpr, sM, v, y0 + 0.26, sL - 0.18, 0.08, panelW), fid);
        }
      }
    } else {
      const hasAisle = W > 34;
      const segs = hasAisle ? [[v0 + 1.2, vM - aisle * 0.5], [vM + aisle * 0.5, v1 - 1.2]] : [[v0 + 1.2, v1 - 1.2]];
      for (const [sv0, sv1] of segs) {
        const sW = sv1 - sv0, sM = (sv0 + sv1) * 0.5;
        for (let u = u0 + 1.8; u <= u1 - 1.8; u += pitch) {
          if (!okStrip(u, sM, 0, sW * 0.48)) continue;
          LMK.put(matGbkMetal,   box(fDpr, u, sM, y0 + 0.16, panelW + 0.16, 0.10, sW), fid);
          LMK.put(matDprSolarPv, box(fDpr, u, sM, y0 + 0.26, panelW, 0.08, sW - 0.18), fid);
        }
      }
    }
  };

  /* True Dual-Slope Standing-Seam Pitched Gable Roof in fDpr Coordinates (outward normals mathematically guaranteed!) */
  const addDprGableRoof = (u0, u1, v0, v1, yEave, ridgeH, ridgeAlongU, roofMat, ribMat, fid, { ribStep = 4.6 } = {}) => {
    const uM = (u0 + u1) * 0.5, vM = (v0 + v1) * 0.5, yTop = yEave + ridgeH;
    const roofV = [], endV = [];
    if (ridgeAlongU) {
      const a0 = toDprW(u0, v0, yEave), a1 = toDprW(u1, v0, yEave);
      const b0 = toDprW(u0, v1, yEave), b1 = toDprW(u1, v1, yEave);
      const r0 = toDprW(u0, vM, yTop),  r1 = toDprW(u1, vM, yTop);
      pushRoofQuadW(roofV, a0, a1, r1, r0);
      pushRoofQuadW(roofV, r0, r1, b1, b0);
      pushTriW(endV, a0, b0, r0); // -u outward
      pushTriW(endV, a1, r1, b1); // +u outward
      LMK.put(roofMat, mkDprMesh(roofV), fid);
      LMK.put(matDprWhite, mkDprMesh(endV), fid);
      LMK.put(ribMat, box(fDpr, uM, vM, yTop - 0.08, u1 - u0 + 0.4, 0.26, 0.55), fid);
      for (let u = u0 + 1.5; u <= u1 - 1.5; u += ribStep) {
        const pL = new THREE.Vector3(...toDprW(u, v0, yEave + 0.10));
        const pM = new THREE.Vector3(...toDprW(u, vM, yTop + 0.12));
        const pR = new THREE.Vector3(...toDprW(u, v1, yEave + 0.10));
        LMK.put(ribMat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pL, pM, pR]), 4, 0.11, 4), fid);
      }
    } else {
      const a0 = toDprW(u0, v0, yEave), a1 = toDprW(u0, v1, yEave);
      const b0 = toDprW(u1, v0, yEave), b1 = toDprW(u1, v1, yEave);
      const r0 = toDprW(uM, v0, yTop),  r1 = toDprW(uM, v1, yTop);
      pushRoofQuadW(roofV, a0, r0, r1, a1);
      pushRoofQuadW(roofV, r0, b0, b1, r1);
      pushTriW(endV, a0, r0, b0); // -v outward
      pushTriW(endV, a1, b1, r1); // +v outward
      LMK.put(roofMat, mkDprMesh(roofV), fid);
      LMK.put(matDprWhite, mkDprMesh(endV), fid);
      LMK.put(ribMat, box(fDpr, uM, vM, yTop - 0.08, 0.55, 0.26, v1 - v0 + 0.4), fid);
      for (let v = v0 + 1.5; v <= v1 - 1.5; v += ribStep) {
        const pL = new THREE.Vector3(...toDprW(u0, v, yEave + 0.10));
        const pM = new THREE.Vector3(...toDprW(uM, v, yTop + 0.12));
        const pR = new THREE.Vector3(...toDprW(u1, v, yEave + 0.10));
        LMK.put(ribMat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pL, pM, pR]), 4, 0.11, 4), fid);
      }
    }
  };

  /* True Sloped Single-Pitch Standing-Seam Roof with sealed vertical gable ends + back fascia (Gedung Nusantara III!) */
  const addDprSlopeShed = (u0, u1, v0, v1, yV0, yV1, roofMat, ribMat, fid, { ribStep = 4.5, yBase = Math.min(yV0, yV1) - 0.35 } = {}) => {
    const a0 = toDprW(u0, v0, yV0), a1 = toDprW(u1, v0, yV0);
    const b0 = toDprW(u0, v1, yV1), b1 = toDprW(u1, v1, yV1);
    const k0 = toDprW(u0, v0, yBase), k1 = toDprW(u1, v0, yBase);
    const l0 = toDprW(u0, v1, yBase), l1 = toDprW(u1, v1, yBase);
    const rv = [], ev = [];
    pushRoofQuadW(rv, a0, a1, b1, b0);
    /* Sealed side cheek walls (-u and +u) + sealed high-side back wall (-v) */
    pushTriW(ev, k0, l0, b0); pushTriW(ev, k0, b0, a0); // -u outward
    pushTriW(ev, k1, a1, b1); pushTriW(ev, k1, b1, l1); // +u outward
    pushTriW(ev, k0, a0, a1); pushTriW(ev, k0, a1, k1); // -v outward
    LMK.put(roofMat, mkDprMesh(rv), fid);
    LMK.put(matDprWhite, mkDprMesh(ev), fid);
    for (let u = u0 + 1.8; u <= u1 - 1.8; u += ribStep) {
      const p0 = new THREE.Vector3(...toDprW(u, v0, yV0 + 0.18));
      const p1 = new THREE.Vector3(...toDprW(u, v1, yV1 + 0.18));
      LMK.put(ribMat, new THREE.TubeGeometry(new THREE.LineCurve3(p0, p1), 2, 0.14, 4), fid);
    }
  };

  /* GEDUNG DPD RI Iconic Elongated Faceted Octagonal Silver-Zinc Dome Roof + Matching 8-Sided Clerestory Drum! */
  const addDpdOctagonalDome = (u0, u1, v0, v1, yBase, drumH, domeH, fid) => {
    const uM = (u0 + u1) * 0.5, vM = (v0 + v1) * 0.5;
    const hU = (u1 - u0) * 0.5, hV = (v1 - v0) * 0.5;
    const chU = hU * 0.34, chV = hV * 0.28;
    const yEave = yBase + drumH, yPeak = yEave + domeH;
    const rV = hV * 0.42; // elongated central ridge spine along v!
    const mkOctRing = (ins = 0) => {
      const iu = hU - ins, iv = hV - ins;
      const icu = chU * (iu / hU), icv = chV * (iv / hV);
      return [
        fDpr.P(uM - iu + icu, vM - iv),
        fDpr.P(uM + iu - icu, vM - iv),
        fDpr.P(uM + iu,       vM - iv + icv),
        fDpr.P(uM + iu,       vM + iv - icv),
        fDpr.P(uM + iu - icu, vM + iv),
        fDpr.P(uM - iu + icu, vM + iv),
        fDpr.P(uM - iu,       vM + iv - icv),
        fDpr.P(uM - iu,       vM - iv + icv),
      ];
    };
    /* Matching 8-sided chamfered octagonal clerestory drum & crisp white eave ring (ZERO square corners poking out!) */
    const octDrum = orient([mkOctRing(1.6)])[0];
    const octCorn = orient([mkOctRing(0.15)])[0];
    LMK.put(matDprBronze, ext([octDrum], yBase, yEave - 0.35), fid);
    LMK.put(matDprWhite,  ext([octCorn], yEave - 0.65, yEave + 0.08), fid);

    const eave2d = mkOctRing(0.0);
    const eave = eave2d.map(([wx, wz]) => [wx, yEave + 0.06, wz]);
    const pN = toDprW(uM, vM - rV, yPeak);
    const pS = toDprW(uM, vM + rV, yPeak);
    const domeV = [];
    pushRoofTriW(domeV, eave[0], eave[1], pN);
    pushRoofTriW(domeV, eave[1], eave[2], pN);
    pushRoofTriW(domeV, eave[7], eave[0], pN);
    pushRoofQuadW(domeV, eave[2], eave[3], pS, pN);
    pushRoofQuadW(domeV, eave[6], eave[7], pN, pS);
    pushRoofTriW(domeV, eave[3], eave[4], pS);
    pushRoofTriW(domeV, eave[4], eave[5], pS);
    pushRoofTriW(domeV, eave[5], eave[6], pS);
    LMK.put(matDprZincRoof, mkDprMesh(domeV), fid);

    /* Crisp raised silver-steel standing-seam hip fold ribs + intermediate longitudinal ribs & central crest spine */
    const ribPairs = [
      [eave[0], pN], [eave[1], pN], [eave[2], pN], [eave[7], pN],
      [eave[3], pS], [eave[4], pS], [eave[5], pS], [eave[6], pS],
      [pN, pS],
    ];
    for (const [pa, pb] of ribPairs) {
      LMK.put(matSencyAcp, new THREE.TubeGeometry(new THREE.LineCurve3(
        new THREE.Vector3(pa[0], pa[1] + 0.16, pa[2]),
        new THREE.Vector3(pb[0], pb[1] + 0.16, pb[2])
      ), 3, 0.24, 5), fid);
    }
    /* Perimeter dark eaves gutter collar */
    for (let i = 0; i < 8; i++) {
      const pa = eave[i], pb = eave[(i + 1) % 8];
      LMK.put(matRoofDark, new THREE.TubeGeometry(new THREE.LineCurve3(
        new THREE.Vector3(pa[0], pa[1], pa[2]),
        new THREE.Vector3(pb[0], pb[1], pb[2])
      ), 2, 0.28, 4), fid);
    }
  };

  /* 1D) GEDUNG NUSANTARA III (w367725584 — REBUILT 1:1 TO PHOTO 03_dpr_complex & GOOGLE EARTH IMAGE 2!)
         Exact OSM UV flush fit: front steps at v=-53.1 (u=21..52) and v=-47.0 (u=52..176)! */
  addDet('w367725584', ({ fid, ring }) => {
    const Hpod = 11.2, Htow = 34.8;
    LMK.put(matAndesite,  ext([safeInset(ring, 0.08)], -0.15, 0.65), fid);
    LMK.put(matDprBronze, ext([safeInset(ring, 1.85)], 0.65, Hpod - 0.8), fid);
    LMK.put(matDprWhite,  ext([safeInset(ring, 0.12)], 4.6, 5.75), fid);
    LMK.put(matDprWhite,  ext([safeInset(ring, 0.12)], Hpod - 1.1, Hpod + 0.35), fid);
    for (let u = 56; u <= 172; u += 8.0) {
      LMK.put(matDprWhite, box(fDpr, u, -47.6, 0.55, 0.72, Hpod - 0.6, 0.85), fid);
    }

    /* B) SE Front Sloped Emerald-Patina Pitched Podium Roof (2 flush OSM segments, rich weathered copper + crisp standing seams!) */
    addDprSlopeShed(21.6, 52.2, -74.0, -53.3, 16.4, 12.2, matDprN3Copper, matDprRib, fid, { ribStep: 5.2, yBase: Hpod });
    addDprSlopeShed(52.0, 175.6, -74.0, -47.2, 16.4, 11.5, matDprN3Copper, matDprRib, fid, { ribStep: 5.2, yBase: Hpod });
    for (let u = 62; u <= 160; u += 18.0) {
      LMK.put(matDprArchGrey, box(fDpr, u, -49.5, 11.75, 3.6, 0.72, 2.0), fid);
      LMK.put(matRoofDark,    box(fDpr, u, -49.5, 12.45, 3.0, 0.18, 1.5), fid);
    }

    /* C) NW Rear 8-Story Soejoedi White Executive Slab Tower (u: 32..154, v: -94.6..-74.2, y: 11.2..34.8 m!) */
    LMK.put(matDprBronze, box(fDpr, 93.0, -84.4, Hpod, 119.5, Htow - Hpod - 0.8, 19.0), fid);
    for (let y = 14.2; y <= Htow - 1.4; y += 3.25) {
      LMK.put(matDprWhite, box(fDpr, 93.0, -84.4, y, 122.0, 0.82, 20.6), fid);
    }
    for (let u = 33.5; u <= 152.5; u += 7.0) {
      for (const vF of [-94.6, -74.2]) {
        LMK.put(matDprWhite, box(fDpr, u, vF, Hpod, 0.65, Htow - Hpod, 0.72), fid);
      }
    }
    for (const sd of [-1, 1]) {
      LMK.put(matDprWhite, box(fDpr, 93.0, -84.4 + sd * 9.95, Htow - 0.6, 122.0, 1.55, 0.85), fid);
      LMK.put(matDprWhite, box(fDpr, 93.0 + sd * 60.6, -84.4, Htow - 0.6, 0.85, 1.55, 20.6), fid);
    }
    addDprSolarGrid(34.0, 152.0, -93.2, -75.6, Htow - 0.35, fid, { alongU: true, pitch: 2.9, panelW: 1.95, aisle: 4.2 });
    LMK.put(matDprWhite, box(fDpr, 93.0, -84.4, Htow - 0.2, 16.0, 2.8, 8.0), fid);
    LMK.put(matRoofDark, box(fDpr, 93.0, -84.4, Htow + 2.6, 14.5, 0.22, 6.6), fid);

    /* D) NE Silver-Blue Connector Wing (LPSE / Nusantara IV link, u: 154..185.8, v: -103.8..-87.2) */
    addDprGableRoof(154.0, 185.8, -103.8, -87.2, Hpod + 0.2, 2.6, true, matDprZincBlue, matSencyAcp, fid, { ribStep: 4.5 });

    /* E) Front MPR/DPR Ceremonial Parking Apron Cars (u: 132..212, v: -34.5 & -26.0 — 1:1 Google Earth Image 2!) */
    const carPal = [matDprWhite, matRoofDark, matSencyAcp, matDprArchGrey, matDprBronzeDark];
    let cIdx = 0;
    for (let u = 132; u <= 212; u += 4.2) {
      if ((Math.round(u) % 5) === 0) continue;
      for (const vRow of [-34.5, -26.0]) {
        const cm = carPal[(cIdx++) % carPal.length];
        LMK.put(cm,          box(fDpr, u, vRow, 0.22, 1.85, 0.88, 4.35), fid);
        LMK.put(matRoofDark, box(fDpr, u, vRow, 1.08, 1.55, 0.56, 2.25), fid);
      }
    }
  });

  /* 1E) GEDUNG NUSANTARA II (w367725585 — REBUILT 1:1 TO GOOGLE EARTH IMAGE 2 BOTTOM-LEFT!) */
  addDet('w367725585', ({ fid, ring }) => {
    const H = 18.2;
    LMK.put(matDprWhite,  ext([safeInset(ring, 0.12)], -0.15, 2.6), fid);
    LMK.put(matDprBronze, ext([safeInset(ring, 1.25)], 2.6, H - 1.2), fid);
    for (let y = 5.4; y <= H - 1.6; y += 3.3) {
      LMK.put(matDprWhite, ext([safeInset(ring, 0.32)], y, y + 0.82), fid);
    }
    addDprFacadeFins(ring, 2.6, H - 0.8, fid, 4.8);
    const ry = putCleanRoof(ring, H, matDprWhite, matDprRoofConc, fid, 1.15, 1.35, 0.0);
    /* Wing A (SE Bank Mandiri wing: u -77..+20, v -95.2..-67.5), Wing B (Center: u -53.5..+15.4, v -154..-105.5), Wing C (NW Library: u -82.8..-8.2, v -173.5..-151) */
    addDprSolarGrid(-77.0, 20.0, -95.2, -67.5, ry + 0.04, fid, { alongU: true, pitch: 3.1, panelW: 2.1, aisle: 3.2, ring });
    addDprSolarGrid(-53.5, 15.4, -154.0, -105.5, ry + 0.04, fid, { alongU: true, pitch: 3.2, panelW: 2.15, aisle: 3.2, ring });
    addDprSolarGrid(-82.8, -8.2, -173.5, -151.0, ry + 0.04, fid, { alongU: true, pitch: 3.1, panelW: 2.05, aisle: 2.8, ring });
    LMK.put(matDprWhite, box(fDpr, -44.0, -129.0, ry, 10.5, 2.4, 8.0), fid);
    LMK.put(matRoofDark, box(fDpr, -44.0, -129.0, ry + 2.4, 9.2, 0.22, 6.8), fid);
  });

  /* 1F) GEDUNG SEKRETARIAT JENDERAL DPR RI (w367725589 — REBUILT 1:1 TO GOOGLE EARTH IMAGE 2 CENTER!)
         Exact OSM offset wings: SE half u=60.5..81.0 v=-146.5..-113.7 (solar), NW half u=67.0..88.5 v=-175.0..-142.0 (3 circular cooling towers)! */
  addDet('w367725589', ({ fid, ring }) => {
    const H = 22.8;
    LMK.put(matDprWhite,  ext([safeInset(ring, 0.12)], -0.15, 3.0), fid);
    LMK.put(matDprBronze, ext([safeInset(ring, 1.15)], 3.0, H - 1.2), fid);
    for (let y = 6.0; y <= H - 1.6; y += 3.35) {
      LMK.put(matDprWhite, ext([safeInset(ring, 0.30)], y, y + 0.78), fid);
    }
    addDprFacadeFins(ring, 3.0, H - 0.8, fid, 4.4);
    const ry = putCleanRoof(ring, H, matDprWhite, matDprRoofConc, fid, 1.15, 1.35, 0.0);
    /* SE Roof Half: neat PLTS Solar PV panel strings strictly inside u=61.8..79.8, v=-144.5..-114.5 */
    addDprSolarGrid(61.8, 79.8, -144.5, -114.5, ry + 0.04, fid, { alongU: false, pitch: 2.9, panelW: 1.95, aisle: 2.2, ring });
    /* NW Roof Half: recessed walled HVAC yard + 3 iconic circular white/sage cooling towers dead-center at u=77.8! */
    LMK.put(matDprWhite, box(fDpr, 77.8, -159.0, ry, 17.5, 2.2, 26.0), fid);
    LMK.put(matRoofDark, box(fDpr, 77.8, -159.0, ry + 0.18, 15.5, 2.08, 24.0), fid);
    for (const vCt of [-167.2, -159.0, -150.8]) {
      const [cxCt, czCt] = fDpr.P(77.8, vCt);
      LMK.put(matDprWhite, cyl(cxCt, czCt, ry + 0.25, 2.95, 3.15, 2.95, 16), fid);
      LMK.put(matDprShell, cyl(cxCt, czCt, ry + 2.95, 0.45, 2.75, 2.55, 16), fid);
      LMK.put(matRoofDark, cyl(cxCt, czCt, ry + 3.28, 0.20, 2.05, 2.05, 14), fid);
    }
  });

  /* 1G) GEDUNG NUSANTARA V & GEDUNG DPD RI (w367725588 — REBUILT 1:1 TO GOOGLE EARTH IMAGE 2 TOP-CENTER!)
         Exact OSM wings respecting BOTH 4.5 m interior courtyard slots (u=119.3..123.8 and u=186.5..192.0)! */
  addDet('w367725588', ({ fid, ring }) => {
    const Hbase = 13.8;
    LMK.put(matDprWhite,  ext([safeInset(ring, 0.12)], -0.15, 2.6), fid);
    LMK.put(matDprBronze, ext([safeInset(ring, 1.15)], 2.6, Hbase - 1.0), fid);
    for (let y = 5.6; y <= Hbase - 1.4; y += 3.25) {
      LMK.put(matDprWhite, ext([safeInset(ring, 0.30)], y, y + 0.78), fid);
    }
    addDprFacadeFins(ring, 2.6, Hbase - 0.8, fid, 4.8);
    const ry = putCleanRoof(ring, Hbase, matDprWhite, matDprRoofConc, fid, 0.95, 1.25, 0.0);

    /* A) SW Long Burgundy-Terracotta Standing-Seam Gable Hall Wing (u: 98.0..119.2, v: -188.5..-95.5) */
    addDprGableRoof(98.0, 119.2, -188.5, -95.5, ry + 0.45, 4.2, false, matDprTerraRoof, matDprMuralRed, fid, { ribStep: 4.8 });
    LMK.put(matSencyAcp, box(fDpr, 108.6, -142.0, ry + 4.65, 1.45, 0.32, 84.0), fid);

    /* B) CENTER-NORTH HERO: GEDUNG DPD RI FACETED ELONGATED OCTAGONAL SILVER-ZINC DOME (u: 125.5..185.5, v: -193.5..-115.0!) */
    addDpdOctagonalDome(125.5, 185.5, -193.5, -115.0, ry, 3.0, 12.6, fid);
    /* 4 Recessed Dark Industrial Chiller Units lined cleanly on the SE skirt directly below the DPD dome (v = -108.2!) */
    for (let k = 0; k < 4; k++) {
      const uc = 142.5 + k * 10.8;
      LMK.put(matDprWhite, box(fDpr, uc, -108.2, ry, 7.8, 2.2, 7.2), fid);
      LMK.put(matRoofDark, box(fDpr, uc, -108.2, ry + 2.15, 6.6, 0.32, 6.0), fid);
      LMK.put(matGbkMetal, cyl(...fDpr.P(uc - 1.7, -108.2), ry + 2.35, 0.35, 1.35, 1.20, 10), fid);
      LMK.put(matGbkMetal, cyl(...fDpr.P(uc + 1.7, -108.2), ry + 2.35, 0.35, 1.35, 1.20, 10), fid);
    }

    /* C) NE Pale Silver-Blue Standing-Seam Corrugated Annex Hall (u: 192.2..210.2, v: -187.5..-95.5) */
    addDprGableRoof(192.2, 210.2, -187.5, -95.5, ry + 0.45, 3.2, false, matDprZincBlue, matSencyAcp, fid, { ribStep: 4.5 });
  });

  /* 1H) PUSTAKALOKA / KOMISI VI NORTH HALL (w493555406 — 103m x 32m, TOP-LEFT OF GOOGLE EARTH IMAGE 2!)
         Long ribbed silver-zinc corrugated pitched metal roof with skylights + solar array (ZERO flat green box!) */
  addDet('w493555406', ({ fid, ring }) => {
    const H = 16.5;
    LMK.put(matDprWhite,  ext([safeInset(ring, 0.12)], -0.15, 2.6), fid);
    LMK.put(matDprBronze, ext([safeInset(ring, 1.15)], 2.6, H - 1.2), fid);
    for (let y = 5.6; y <= H - 1.6; y += 3.3) {
      LMK.put(matDprWhite, ext([safeInset(ring, 0.30)], y, y + 0.78), fid);
    }
    addDprFacadeFins(ring, 2.6, H - 0.8, fid, 5.2);
    const ry = putCleanRoof(ring, H, matDprWhite, matDprRoofConc, fid, 0.95, 1.25, 0.0);
    addDprGableRoof(-45.5, 55.0, -273.0, -243.5, ry + 0.35, 4.4, true, matDprZincRoof, matGbkSteel, fid, { ribStep: 4.2 });
    LMK.put(matCyanGlass, box(fDpr, 4.5, -258.2, ry + 4.72, 86.0, 0.34, 2.2), fid);
    /* Rear Jl. DPR & MPR parking apron cars (visible right between Nusantara II & Commission VI in Google Earth Image 2!) */
    const carPal = [matDprWhite, matRoofDark, matSencyAcp, matDprArchGrey];
    let cIdx = 0;
    for (let u = -34; u <= 42; u += 4.4) {
      if ((Math.round(u) % 4) === 0) continue;
      for (const vRow of [-204.0, -193.0]) {
        const cm = carPal[(cIdx++) % carPal.length];
        LMK.put(cm,          box(fDpr, u, vRow, 0.22, 1.85, 0.88, 4.35), fid);
        LMK.put(matRoofDark, box(fDpr, u, vRow, 1.08, 1.55, 0.56, 2.25), fid);
      }
    }
  });

  /* 1I) REMAINING DPR CAMPUS ANNEXES (w493555396, w367725598, w496025641, w493555408, w367725583)
         100% aligned to Soejoedi `fDpr` axis — real solar arrays & louvered chiller courts (ZERO crooked generic boxes!) */
  for (const [id, H, bounds] of [
    ['w493555396', 14.5, [15.5, 74.5, -335.0, -316.0, true]],  // Administrasi NW (solar array!)
    ['w367725598', 12.2, [-246.0, -226.5, -139.5, -103.5, true]], // Kantin DPR (solar array!)
    ['w496025641', 10.2, null],
    ['w493555408', 11.6, [-41.5, -26.5, -317.5, -282.0, false]], // Diklat & Arsip (pitched zinc roof!)
    ['w367725583', 9.2,  [-237.0, -223.5, -96.0, -75.0, false]], // Gedung Mekanik (cooling towers!)
  ]) {
    addDet(id, ({ fid, ring }) => {
      LMK.put(matDprWhite,  ext([safeInset(ring, 0.14)], -0.15, 2.4), fid);
      LMK.put(matDprBronze, ext([safeInset(ring, 1.10)], 2.4, H - 1.2), fid);
      for (let y = 4.6; y <= H - 1.6; y += 3.3) {
        LMK.put(matDprWhite, ext([safeInset(ring, 0.34)], y, y + 0.76), fid);
      }
      addDprFacadeFins(ring, 2.4, H - 0.8, fid, 5.4);
      const ry = putCleanRoof(ring, H, matDprWhite, matDprRoofConc, fid, 0.95, 1.35, 0.0);
      if (bounds) {
        const [u0, u1, v0, v1, isSolar] = bounds;
        if (isSolar) {
          addDprSolarGrid(u0, u1, v0, v1, ry + 0.04, fid, { alongU: (u1 - u0) > (v1 - v0), pitch: 3.1, panelW: 2.0, aisle: 2.4 });
        } else if (id === 'w367725583') {
          for (const vC of [-90.5, -81.0]) {
            const [cxC, czC] = fDpr.P(-230.2, vC);
            LMK.put(matGbkMetal, cyl(cxC, czC, ry + 0.05, 2.6, 2.8, 2.6, 14), fid);
            LMK.put(matRoofDark, cyl(cxC, czC, ry + 2.60, 0.25, 2.1, 2.1, 12), fid);
          }
        } else {
          addDprGableRoof(u0, u1, v0, v1, ry + 0.3, 2.8, false, matDprZincRoof, matGbkSteel, fid, { ribStep: 4.6 });
        }
      }
    });
  }

  /* Pos Cekpoin Pamdal Sisi SE (w367725595 — persis kanopi putih Photo #4 kiri!) */
  addDet('w367725595', ({ fid, ring }) => {
    LMK.put(matDprBronze, ext([safeInset(ring, 2.2)], 0.0, 3.2), fid);
    LMK.put(matDprWhite,  ext([ring], 3.2, 4.15), fid);
  });

  /* GEDUNG PARKIR BERTINGKAT DPR (w367718921 — open louvered concrete decks + roof parapet) */
  addDet('w367718921', ({ fid, ring }) => {
    const H = 14.5;
    LMK.put(matRoofDark, ext([safeInset(ring, 1.1)], -0.15, H - 0.8), fid);
    for (let y = 0.0; y <= H - 1.2; y += 3.1) LMK.put(matDprWhite, ext([safeInset(ring, 0.15)], y, y + 1.05), fid);
    putCleanRoof(ring, H, matDprWhite, matRoofDark, fid, 0.95, 1.15, 0.0);
  });

  /* GEDUNG KEMENPORA RI (w496025675 — 46 m white & terracotta banded ministry tower right south of DPR!) */
  addDet('w496025675', ({ fid, cx, cz, ring }) => {
    const H = 46;
    LMK.put(matDprWhite,  ext([safeInset(ring, 0.15)], -0.15, 7.5), fid);
    LMK.put(matDprBronze, ext([safeInset(ring, 1.35)], 7.5, H - 2.0), fid);
    for (let y = 10.5; y <= H - 2.5; y += 3.6) {
      LMK.put(y % 7.2 < 3.6 ? matDprWhite : matPsTerra, ext([safeInset(ring, 0.45)], y, y + 0.90), fid);
    }
    putCleanRoof(ring, H, matDprWhite, matRoofDark, fid, 1.4, 1.55, 0.0);
    mountLogoFlushOnRing(ctx, safeInset(ring, 0.15), cx, cz, 0, 1, H - 1.4, 18, 4.4, logoKemenpora, {
      backing: { mat: matDprWhite, depth: 0.42, fid }, label: 'Kemenpora RI',
    });
  });

  /* =========================================================================
     KOMPLEKS PUSAT SIARAN LPP TVRI SENAYAN (Jl. Gerbang Pemuda No. 8):
     - w496025667 : Gedung Pusat Operasional TVRI (GPO 12 lantai, 48 m oktagonal + logo resmi TVRI + kanopi lobi selatan)
     - w1389275301: Podium Annex Timur-Laut GPO TVRI (2 lantai, 8.2 m, bebas overlap dari menara GPO!)
     - w228377017 : Gedung Pusat Produksi Siaran TVRI (GPPS, 132x114 m concave-safe studio modernis 1982 +
                    portiko lobi selatan tepat di ceruk OSM w1389275322 + 6 antena parabola satelit + logo resmi TVRI!)
     - w228377018 : Gedung TVRI Jakarta & Newsroom (16x77 m)
     - w1389275300 & w496025666/668/669/670 : Sayap Auditorium, Studio & Utilitas TVRI
     - w1389275312 / w1389275313 / w1390073982 : Pos Keamanan & Gerbang Utama LPP TVRI di Jl. Gerbang Pemuda!
     ========================================================================= */
  addDet('w1389275301', ({ fid, ring }) => {
    const H = 8.2;
    LMK.put(matAndesite,     ext([safeInset(ring, 0.10)], -0.15, 0.95), fid);
    LMK.put(matTvriGlass,    ext([safeInset(ring, 0.52)], 0.95, H - 0.65), fid);
    for (const yS of [0.95, 4.10, 7.15]) LMK.put(matTvriConcrete, ext([safeInset(ring, 0.12)], yS, yS + 0.72), fid);
    LMK.put(matTvriNavy,     hollowParapet(ring, H - 0.95, H - 0.15, 0.04, 0.75), fid);
    putCleanRoof(ring, H, matTvriConcrete, matRoofDark, fid, 0.75, 1.05, 0.0);
  });

  addDet('w496025667', ({ fid, cx, cz, ring }) => {
    const H = 48.0, podH = 8.4;
    /* Podium 2 lantai beton putih + lobi kaca reses & kanopi drop-off selatan menghadap Jl. Gerbang Pemuda */
    LMK.put(matAndesite,     ext([safeInset(ring, 0.05)], -0.15, 0.95), fid);
    LMK.put(matTvriConcrete, ext([safeInset(ring, 0.15)], 0.95, podH), fid);
    LMK.put(matTvriGlass,    ext([safeInset(ring, 0.60)], 1.2, podH - 0.9), fid);
    LMK.put(matTvriNavy,     ext([safeInset(ring, 0.08)], podH - 0.75, podH + 0.15), fid);
    /* Kanopi drop-off lobi selatan GPO tepat di celah trotoar w1389275289 (z = 3271..3274.2) */
    const fGpoEnt = frame(-2906.0, 3272.6, 0);
    LMK.put(matTvriConcrete, box(fGpoEnt, 0, 0, 4.45, 13.5, 0.55, 3.8), fid);
    LMK.put(matTvriNavy,     box(fGpoEnt, 0, 1.85, 4.40, 13.7, 0.62, 0.24), fid);
    LMK.put(matWarmAmber,    box(fGpoEnt, 0, 0, 4.32, 11.4, 0.14, 2.6), fid);
    for (const du of [-5.8, 5.8]) LMK.put(matSencyAcp, cyl(-2906.0 + du, 3274.0, 0.1, 4.4, 0.22, 0.20, 8), fid);

    /* Badan Menara 12 Lantai Oktagonal GPO TVRI: kaca biru-perak + sabuk lantai perak + pilaster struktural sudut */
    LMK.put(matTvriGlass,    ext([safeInset(ring, 0.95)], podH, H - 2.6), fid);
    for (let y = podH + 2.8; y <= H - 3.0; y += 3.35) {
      LMK.put(matTvriConcrete, ext([safeInset(ring, 0.42)], y, y + 0.68), fid);
    }
    /* Pilaster vertikal oktagonal tiap sisi luar ring agar fasad GPO berdimensi 3D nyata */
    for (const e of edges(ring, 5.5)) {
      for (const t of [0.10, 0.50, 0.90]) {
        LMK.put(matTvriConcrete, box(e.fr, t * e.l, -0.42, podH, 0.78, H - podH - 1.6, 0.95), fid);
      }
    }
    /* Mahkota biru tua TVRI + atap gelap reses + penthouse mekanikal + 2 parabola relay + menara UHF 14 m */
    LMK.put(matTvriNavy,     hollowParapet(ring, H - 2.6, H + 0.6, 0.0, 1.35), fid);
    const ry = putCleanRoof(ring, H, matTvriConcrete, matRoofDark, fid, 1.85, 1.45, 0.0);
    LMK.put(matTvriConcrete, box(frame(cx, cz, 0), 0, 0, ry, 14.5, 3.2, 14.5), fid);
    LMK.put(matRoofDark,     box(frame(cx, cz, 0), 0, 0, ry + 3.15, 13.0, 0.25, 13.0), fid);
    for (const [dx, dz] of [[-5.0, 3.2], [5.0, -3.2]]) {
      LMK.put(matGbkSteel, cyl(cx + dx, cz + dz, ry + 3.2, 1.8, 0.24, 0.18, 6), fid);
      const gD = new THREE.SphereGeometry(1.65, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.36);
      gD.rotateX(0.75); gD.translate(cx + dx, ry + 5.2, cz + dz);
      LMK.put(matWhiteClean, gD, fid);
    }
    /* Menara antena relay merah-putih atap GPO + lampu suar aviasi */
    LMK.put(matTvriMastRed, cyl(cx, cz, ry + 3.2, 7.2, 0.42, 0.26, 8), fid);
    LMK.put(matWhiteClean,  cyl(cx, cz, ry + 10.4, 7.0, 0.26, 0.10, 8), fid);
    LMK.put(matRedBeacon,   new THREE.SphereGeometry(0.42, 8, 6).translate(cx, ry + 17.6, cz), fid);

    /* Logo resmi TVRI 2019 bercahaya di mahkota Selatan (menghadap Jl. Gerbang Pemuda & SPARK) & Barat (menghadap Menara TVRI) */
    mountLogoOnFrame(ctx, frame(cx, cz, 0), 0, 16.55, H - 0.2, 11.4, 4.4, 0, logoTvriFascia, {
      mat: matTvriNavy, depth: 0.42, fid, label: 'GPO TVRI South Crown',
    });
    mountLogoOnFrame(ctx, frame(cx, cz, 0), -16.55, 0, H - 0.2, 11.4, 4.4, -Math.PI * 0.5, logoTvriFascia, {
      mat: matTvriNavy, depth: 0.42, fid, label: 'GPO TVRI West Crown',
    });
  });

  /* GEDUNG PUSAT PRODUKSI SIARAN TVRI — GPPS (w228377017, 132x113.5 m, own:true — ZERO overlap OSM!) */
  addDet('w228377017', ({ fid, ring }) => {
    const H = 18.5;
    const southAng = Math.atan2(-22.5, 89.5); // tepat sejajar fasad selatan GPPS menghadap Jl. Gerbang Pemuda (-0.246 rad)
    /* Inti kaca reses nyata (0.58 m di belakang spandrel!) + sabuk lantai beton modernis 1982 + sirip brise-soleil 3D! */
    LMK.put(matAndesite,     ext([safeInset(ring, 0.08)], -0.15, 1.35), fid);
    LMK.put(matTvriGlass,    ext([safeInset(ring, 0.58)], 1.35, H - 1.5), fid);
    for (const [y0, y1] of [[1.35, 2.35], [5.45, 6.85], [9.85, 11.25], [14.25, 16.45]]) {
      LMK.put(matTvriConcrete, ext([safeInset(ring, 0.10)], y0, y1), fid);
    }
    LMK.put(matTvriNavy,     hollowParapet(ring, H - 2.05, H - 0.45, 0.04, 0.95), fid);
    /* Sirip brise-soleil beton vertikal modernis di tepi panjang dinding eksterior GPPS */
    for (const e of edges(ring, 14)) {
      const nFin = Math.max(5, Math.floor(e.l / 4.2));
      for (let k = 1; k < nFin; k++) {
        LMK.put(matTvriConcrete, box(e.fr, (k / nFin) * e.l, -0.32, 1.35, 0.42, H - 2.4, 0.72), fid);
      }
    }
    const ry = putCleanRoof(ring, H, matTvriConcrete, matRoofDark, fid, 1.30, 1.55, 0.0);

    /* Monitor atap akustik Studio 5/8 & ruang newsroom + 6 Antena Parabola Uplink Satelit (100% diuji inRing!) */
    const safeRoof = safeInset(ring, 4.5);
    const roofMonitors = [
      [-3062.0, 3236.0, 28.0, 14.0, 3.2],
      [-3054.0, 3272.0, 32.0, 16.0, 3.4],
      [-3004.0, 3260.0, 34.0, 16.0, 3.2],
      [-3032.0, 3246.0, 22.0, 11.0, 2.4],
    ];
    for (const [mx, mz, mL, mW, mH] of roofMonitors) {
      if (!inRing(mx, mz, safeRoof)) continue;
      const fM = frame(mx, mz, southAng);
      LMK.put(matTvriSlate,    box(fM, 0, 0, ry, mL, mH, mW), fid);
      LMK.put(matTvriConcrete, box(fM, 0, 0, ry + mH, mL + 0.8, 0.45, mW + 0.8), fid);
      LMK.put(matCyanGlass,    box(fM, 0, 0, ry + mH * 0.42, mL + 0.25, mH * 0.36, mW * 0.78), fid);
    }
    /* 6 Antena Parabola C-Band / Ku-Band Uplink Satelit TVRI putih bersih + pedestal & feedhorn */
    const dishSpots = [
      [-2984.0, 3242.0, 2.9], [-2994.0, 3240.0, 2.5], [-2982.0, 3255.0, 3.1],
      [-2992.0, 3278.0, 2.7], [-2980.0, 3275.0, 2.4], [-3024.0, 3280.0, 2.6],
    ];
    for (const [dx, dz, dr] of dishSpots) {
      if (!inRing(dx, dz, safeRoof)) continue;
      LMK.put(matTvriSlate,  cyl(dx, dz, ry, 2.35, 0.56, 0.40, 8), fid);
      const gDish = new THREE.SphereGeometry(dr, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.38);
      gDish.rotateX(0.68); gDish.rotateY(0.45);
      gDish.translate(dx, ry + 2.35 + dr * 0.62, dz);
      LMK.put(matWhiteClean, gDish, fid);
      LMK.put(matGbkSteel,   cyl(dx + 0.4, dz + 0.6, ry + 2.5, dr * 0.85, 0.08, 0.06, 6), fid);
    }

    /* PORTIKO LOBI UTAMA SELATAN GPPS TVRI tepat di ceruk OSM (-3018.2, 3297.8) menghadap bundaran drop-off w1389275322! */
    const fLob = frame(-3018.0, 3299.6, southAng);
    LMK.put(matAndesite,     box(fLob, 0, 1.8, 0.04, 24.0, 0.42, 6.2), fid);
    LMK.put(matTvriGlass,    box(fLob, 0, -0.5, 0.45, 20.5, 7.6, 2.4), fid);
    LMK.put(matTvriConcrete, box(fLob, 0, 2.5, 5.35, 22.8, 0.72, 6.4), fid);
    LMK.put(matTvriNavy,     box(fLob, 0, 5.65, 5.28, 23.0, 0.85, 0.30), fid);
    LMK.put(matWarmAmber,    box(fLob, 0, 2.4, 5.18, 19.6, 0.16, 4.4), fid);
    for (const du of [-9.6, -3.4, 3.4, 9.6]) {
      const [px, pz] = fLob.P(du, 4.9);
      LMK.put(matTvriConcrete, cyl(px, pz, 0.40, 5.0, 0.34, 0.30, 10), fid);
    }
    /* Logo Resmi TVRI 2019 terpasang bersih DI DEPAN sirip brise-soleil pada Kanopi Lobi & 2 Sayap Selatan GPPS! */
    mountLogoOnFrame(ctx, fLob, 0, 5.95, 6.45, 10.8, 4.1, 0, logoTvriFascia, {
      mat: matTvriNavy, depth: 0.34, fid, label: 'GPPS TVRI Lobby Canopy',
    });
    const fWingE = frame(-2989.0, 3294.0, southAng);
    mountLogoOnFrame(ctx, fWingE, 0, 0.82, 16.4, 14.0, 5.3, 0, logoTvriFascia, {
      mat: matTvriNavy, depth: 0.45, fid, label: 'GPPS TVRI East South Wing',
    });
    const fWingW = frame(-3046.0, 3308.6, southAng);
    mountLogoOnFrame(ctx, fWingW, 0, 0.82, 16.4, 19.5, 4.3, 0, signTvriGpps, {
      mat: matTvriNavy, depth: 0.45, fid, label: 'GPPS TVRI West South Wing',
    });
  });

  /* GEDUNG TVRI JAKARTA & NEWSROOM (w228377018, 16x77 m, h=9.5 m) — sayap penghubung antara Menara TVRI, GPPS & GPO */
  addDet('w228377018', ({ fid, cx, cz, ring }) => {
    const H = 9.5;
    LMK.put(matAndesite,     ext([safeInset(ring, 0.08)], -0.15, 0.95), fid);
    LMK.put(matTvriGlass,    ext([safeInset(ring, 0.50)], 0.95, H - 0.85), fid);
    for (const [y0, y1] of [[0.95, 1.75], [4.55, 5.45], [8.10, 8.85]]) {
      LMK.put(matTvriConcrete, ext([safeInset(ring, 0.10)], y0, y1), fid);
    }
    for (const e of edges(ring, 20)) {
      const nM = Math.max(6, Math.floor(e.l / 5.5));
      for (let k = 1; k < nM; k++) LMK.put(matTvriConcrete, box(e.fr, (k / nM) * e.l, -0.26, 0.95, 0.36, H - 1.5, 0.56), fid);
    }
    LMK.put(matTvriNavy,     hollowParapet(ring, H - 1.05, H - 0.15, 0.04, 0.85), fid);
    const ry = putCleanRoof(ring, H, matTvriConcrete, matRoofDark, fid, 0.85, 1.15, 0.0);
    for (const dz of [-20, 0, 20]) LMK.put(matTvriSlate, box(frame(cx, cz + dz, 0), 0, 0, ry, 7.2, 1.4, 5.4), fid);
    mountLogoFlushOnRing(ctx, safeInset(ring, 0.08), cx, cz, 0, 1, 7.6, 12.6, 2.9, signTvriJakarta, {
      off: 0.45, backing: { mat: matTvriNavy, depth: 0.42, fid }, label: 'TVRI Jakarta South',
    });
  });

  /* GEDUNG AUDITORIUM & PENUNJANG UTARA TVRI (w1389275300, w496025666, w496025668, w496025669, w496025670) */
  for (const [tid, tH, hasMonitor] of [
    ['w1389275300', 10.5, true],
    ['w496025666',  8.0,  false],
    ['w496025668',  6.5,  false],
    ['w496025669',  6.5,  false],
    ['w496025670',  8.5,  false],
  ]) {
    addDet(tid, ({ fid, cx, cz, ring }) => {
      LMK.put(matAndesite,     ext([safeInset(ring, 0.08)], -0.15, 0.90), fid);
      LMK.put(matTvriGlass,    ext([safeInset(ring, 0.48)], 0.90, tH - 0.85), fid);
      LMK.put(matTvriConcrete, ext([safeInset(ring, 0.10)], 0.90, 1.70), fid);
      for (let y = 4.4; y < tH - 1.2; y += 3.35) LMK.put(matTvriConcrete, ext([safeInset(ring, 0.10)], y, y + 0.72), fid);
      LMK.put(matTvriSlate,    hollowParapet(ring, tH - 1.0, tH - 0.18, 0.04, 0.80), fid);
      const ry = putCleanRoof(ring, tH, matTvriConcrete, matRoofDark, fid, 0.75, 1.10, 0.0);
      if (hasMonitor) {
        LMK.put(matTvriSlate, box(frame(cx, cz, 0), 0, 0, ry, 24.0, 2.2, 14.0), fid);
        LMK.put(matCyanGlass, box(frame(cx, cz, 0), 0, 0, ry + 0.8, 24.4, 0.9, 12.0), fid);
      }
    });
  }

  /* POS PENGAMANAN & GERBANG UTAMA LPP TVRI (w1389275312, w1389275313, w1390073982) di tepi Jl. Gerbang Pemuda */
  for (const gid of ['w1389275312', 'w1389275313', 'w1390073982']) {
    addDet(gid, ({ fid, ring }) => {
      const H = 4.4;
      LMK.put(matAndesite,     ext([safeInset(ring, 0.08)], -0.10, 0.80), fid);
      LMK.put(matTvriConcrete, ext([safeInset(ring, 0.14)], 0.80, H - 0.4), fid);
      LMK.put(matTvriGlass,    ext([safeInset(ring, 0.10)], 1.15, 3.0), fid);
      LMK.put(matTvriNavy,     ext([scaleR(ring, 1.12)], H - 0.55, H + 0.10), fid);
      LMK.put(matTvriConcrete, ext([scaleR(ring, 1.16)], H + 0.05, H + 0.35), fid);
    });
  }

  /* KOMPLEKS KEMENTERIAN LHK / MANGGALA WANABAKTI (ALL 9 BUILDINGS — ZERO Z-FIGHTING, CONCAVE-SAFE!)
     - Strict height staggering across all touching/overlapping OSM polygons:
       Blok VII (64m), Blok I KLHK (58m), Blok IV Y-Wing (32m), Auditorium Soedjarwo (18.5m),
       Parkir Utara (16.5m), Blok II Podium (13.5m), Museum Kehutanan (13.0m), Annex Timur (11.0m), Blok V (9.8m)! */
  for (const [id, H, isKlhkMain, isTower, podH] of [
    ['w367730783', 58.0, true,  true,  8.2], // KLHK Blok I Main Tower (helipad + forestry green crown!)
    ['w1378249879', 64.0, false, true,  6.8], // Gedung VII Tower (staggered podium & crown!)
    ['w1378249878', 32.0, false, false, 7.4], // Gedung IV Y-shaped Wing
    ['w1378249877', 18.5, false, false, 5.4], // Auditorium Dr. Ir. Soedjarwo (5m above Gedung II!)
    ['w496025644',  13.5, false, false, 4.0], // Gedung II Courtyard Podium
    ['w1378249876', 9.8,  false, false, 2.8], // Gedung V Connector Wing (strictly below Gedung II & Museum!)
  ]) {
    addDet(id, ({ fid, cx, cz, ring, f, o }) => {
      LMK.put(matKlhkCream, ext([safeInset(ring, 0.15)], -0.15, podH), fid);
      LMK.put(matDprBronze, ext([safeInset(ring, 1.35)], podH, H - 1.5), fid);
      for (let y = podH + 2.6; y <= H - 2.0; y += 3.6) {
        LMK.put(matKlhkCream, ext([safeInset(ring, 0.45)], y, y + 0.85), fid);
      }
      /* Parapet berongga concave-safe + atap gelap reses 0.55 m di bawah H (ZERO coplanar Z-fighting!) */
      const ry = putCleanRoof(ring, H, isTower ? matDprShell : matKlhkCream, matRoofDark, fid, isTower ? 2.2 : 1.15, 1.65, 0.0);
      if (isKlhkMain) {
        LMK.put(matKlhkCream, hollowParapet(ring, H - 1.8, H + 0.55, 0.0, 1.2), fid);
        LMK.put(matRoofDark,  cyl(cx, cz, ry, 0.25, 8.2, 8.2, 20), fid);
        LMK.put(w1Champ,      new THREE.TorusGeometry(6.2, 0.22, 6, 20).rotateX(Math.PI * 0.5).translate(cx, ry + 0.30, cz), fid);
      } else if (id === 'w1378249877') {
        /* Auditorium Soedjarwo ribbed clerestory skylight monitor */
        const uM = (o.u0 + o.u1) * 0.5, vM = (o.v0 + o.v1) * 0.5;
        LMK.put(matKlhkCream, box(f, uM, vM, ry, Math.min(36, o.L * 0.38), 2.8, Math.min(20, o.W * 0.32)), fid);
        LMK.put(matCyanGlass, box(f, uM, vM, ry + 0.6, Math.min(37, o.L * 0.39), 1.4, Math.min(20.6, o.W * 0.33)), fid);
        LMK.put(matDprShell,  box(f, uM, vM, ry + 2.8, Math.min(38, o.L * 0.40), 0.55, Math.min(22, o.W * 0.35)), fid);
      } else if (isTower || id === 'w1378249878') {
        const uM = (o.u0 + o.u1) * 0.5, vM = (o.v0 + o.v1) * 0.5;
        const pH = isTower ? 3.4 : 2.6;
        LMK.put(matKlhkCream, box(f, uM, vM, ry, Math.min(20, o.L * 0.28), pH, Math.min(12, o.W * 0.22)), fid);
        LMK.put(matRoofDark,  box(f, uM, vM, ry + pH - 0.02, Math.min(18, o.L * 0.25), 0.26, Math.min(10, o.W * 0.19)), fid);
      }
    });
  }
  /* MUSEUM KEHUTANAN IR. DJAMALUDIN SURYOHADIKUSUMO (w496025643 — sculpted 8-petal floral pavilion + teak-terracotta polyLimasan roof + glowing skylight lantern!) */
  addDet('w496025643', ({ fid, cx, cz, ring }) => {
    const H = 9.2;
    LMK.put(matKlhkCream, ext([safeInset(ring, 0.15)], -0.15, 2.2), fid);
    LMK.put(matDprBronze, ext([safeInset(ring, 0.85)], 2.2, H - 0.8), fid);
    LMK.put(matKlhkCream, ext([safeInset(ring, 0.10)], H - 1.1, H + 0.35), fid);
    LMK.put(matPsTerra,   polyLimasan(ring, H + 0.30, 3.8, 0.65, 7.5, 4), fid);
    LMK.put(matCyanGlass, cyl(cx, cz, H + 3.6, 2.1, 6.2, 5.4, 16), fid);
    LMK.put(matDprShell,  cyl(cx, cz, H + 5.7, 1.35, 6.6, 1.2, 16), fid);
  });
  /* GEDUNG PARKIR & WING UTARA KLHK (w367730782 — louvered concrete deck + solar roof pods) */
  addDet('w367730782', ({ fid, ring, f, o }) => {
    const H = 16.5;
    LMK.put(matRoofDark, ext([safeInset(ring, 1.2)], -0.15, H - 0.8), fid);
    for (let y = 0.0; y <= H - 1.4; y += 3.3) LMK.put(matKlhkCream, ext([safeInset(ring, 0.15)], y, y + 1.05), fid);
    const ry = putCleanRoof(ring, H, matKlhkCream, matRoofDark, fid, 1.0, 1.35, 0.0);
    const uM = (o.u0 + o.u1) * 0.5, vM = (o.v0 + o.v1) * 0.5;
    LMK.put(matKlhkCream, box(f, uM, vM, ry, Math.min(28, o.L * 0.36), 2.2, Math.min(14, o.W * 0.28)), fid);
  });
  /* MASJID AL-IKHLAS & ANNEX TIMUR MANGGALA WANABAKTI (w367730780 — staggered 11 m Limasan pavilion!) */
  addDet('w367730780', ({ fid, ring }) => {
    const H = 7.8;
    LMK.put(matKlhkCream, ext([safeInset(ring, 0.15)], -0.15, H), fid);
    LMK.put(matDprBronze, ext([safeInset(ring, 0.75)], 2.0, H - 1.2), fid);
    LMK.put(matPsTerra,   polyLimasan(ring, H - 0.05, 3.2, 0.50, 5.2, 4), fid);
  });

  /* =========================================================================
     1B) GERBANG UTAMA IKONIK (8 PILAR TRAVERTIN BERKUBAH HIJAU — PHOTO #4!),
         PAGAR KELILING ZERO-OVERLAP, TAMAN BUNDAR, PARKIRAN VIP BERATAP,
         & PENGHIJAUAN 220+ POHON FISIK KOMPLEKS PARLEMEN DPR/MPR/DPD RI!
     ========================================================================= */
  {
    const gateMain = fDpr.P(434.0, 0); // [-2702.0, 2686.9] — DEAD ON CEREMONIAL AXIS, 20 m SW of Jl. Gatot Subroto centerline!
    const gateBack = [-3391, 2955];
    const gateSide = [-2965, 3142];
    const fidF = addFeat('m', { id: 'dpr_perimeter_fence_gate', n: 'Gerbang Utama & Pagar Kompleks DPR/MPR RI', t: 'government', h: 6.2 }, gateMain, 18);

    /* Hanya cek jalan protokol EKSTERNAL + gedung agar driveway internal DPR tidak melubangi pagar keliling! */
    const extRoads = (ROADS || []).filter(rd => {
      const p0 = rd.pl?.p?.[0];
      if (!p0 || p0[0] < -3550 || p0[0] > -2400 || p0[1] < 2450 || p0[1] > 3420) return false;
      if (rd.r?.y || rd.r?.c === 'footway' || rd.r?.c === 'path') return false;
      return /Gatot Subroto|Tol Dalam Kota|Tentara Pelajar|Lapangan Tembak|Gerbang Pemuda/i.test(rd.r?.n || '') ||
        rd.r?.c === 'motorway' || rd.r?.c === 'trunk' || rd.r?.c === 'primary' || rd.r?.c === 'secondary';
    });
    const dprBldgs = (REC?.b || []).filter(b => b._bb && b._bb[2] > -3460 && b._bb[0] < -2550 && b._bb[3] > 2500 && b._bb[1] < 3220);
    const hitsExtRoadOrBld = (x, z, pad = 2.4) => {
      for (const rd of extRoads) {
        const pts = rd.pl.p, hw = (rd.r.w || 6) * 0.5 + pad;
        for (let i = 0; i < pts.length - 1; i++) {
          const ax = pts[i][0], az = pts[i][1], bx = pts[i + 1][0], bz = pts[i + 1][1];
          const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
          const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
          const ex = ax + dx * u - x, ez = az + dz * u - z;
          if (ex * ex + ez * ez < hw * hw) return true;
        }
      }
      for (const b of dprBldgs) {
        const bb = b._bb;
        if (x >= bb[0] - 2.0 && x <= bb[2] + 2.0 && z >= bb[1] - 2.0 && z <= bb[3] + 2.0 && b._ring && inRing(x, z, b._ring)) return true;
      }
      return false;
    };

    const buildFenceRun = (pts, gateSpans = []) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
        const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
        if (L < 3) continue;
        const ux = dx / L, uz = dz / L, ang = Math.atan2(dz, dx);
        const bayStep = 10.0, nBay = Math.max(1, Math.round(L / bayStep)), step = L / nBay;
        for (let b = 0; b < nBay; b++) {
          const s0 = b * step, s1 = (b + 1) * step, sMid = (s0 + s1) * 0.5;
          const mx = ax + ux * sMid, mz = az + uz * sMid;
          const sx0 = ax + ux * s0, sz0 = az + uz * s0;
          const sx1 = ax + ux * s1, sz1 = az + uz * s1;
          if (gateSpans.some(([gx, gz, gr]) => Math.hypot(mx - gx, mz - gz) < gr)) continue;
          if (hitsExtRoadOrBld(mx, mz, 2.4) || hitsExtRoadOrBld(sx0, sz0, 2.0) || hitsExtRoadOrBld(sx1, sz1, 2.0)) continue;
          const frB = frame(mx, mz, ang);
          LMK.put(matAndesite,      box(frB, 0, 0, -0.15, step + 0.14, 1.05, 0.58), fidF);
          LMK.put(matDprTravertine, box(frB, 0, 0,  0.90, step + 0.22, 0.16, 0.68), fidF);
          for (const yR of [1.28, 2.58, 3.88]) {
            LMK.put(matDprIron, box(frB, 0, 0, yR, step, 0.11, 0.12), fidF);
          }
          for (let du = -step * 0.45; du <= step * 0.45 + 0.01; du += 0.52) {
            LMK.put(matDprIron, box(frB, du, 0, 1.02, 0.085, 3.16, 0.085), fidF);
          }
          const px = ax + ux * s0, pz = az + uz * s0;
          if (!hitsExtRoadOrBld(px, pz, 1.0)) {
            const frP = frame(px, pz, ang);
            LMK.put(matDprTravertine, box(frP, 0, 0, -0.15, 0.92, 4.35, 0.92), fidF);
            LMK.put(matDprShell, new THREE.SphereGeometry(0.46, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55).translate(px, 4.18, pz), fidF);
          }
        }
      }
    };

    /* Jalur pagar keliling terverifikasi 100% bebas jalan raya:
       - NE (Jl. Gatot Subroto): sejajar tepat 20 m SW dari as jalan w28799352!
       - SE (tepi Danau Sentani / SPARK)
       - SW (batas TVRI & Kemenpora)
       - West (15 m timur Jl. Lapangan Tembak & Tentara Pelajar)
       - NW (batas KLHK Manggala Wanabakti) */
    const dprLoop = [
      [-2832, 2536], [-2768, 2610], [gateMain[0], gateMain[1]], [-2636, 2764], [-2576, 2834],
      [-2688, 2948], [-2752, 3042], [-2816, 3118],
      [-2965, 3142], [-3120, 3138], [-3260, 3120], [-3352, 3092],
      [-3388, 3005], [-3396, 2910], [-3378, 2835], [-3332, 2748],
      [-3235, 2722], [-3115, 2690], [-2975, 2618], [-2832, 2536],
    ];
    buildFenceRun(dprLoop, [[gateMain[0], gateMain[1], 39.5], [gateBack[0], gateBack[1], 9.0], [gateSide[0], gateSide[1], 8.5]]);

    /* GERBANG UTAMA DPR/MPR RI (1:1 PHOTO #4 — SEJAJAR JL. GATOT SUBROTO & TOL DALAM KOTA!)
       8 Pilar Batu Travertin berkubah kecil hijau + Pagar Besi Hitam Tinggi Tertutup Rapi + Pos Pamdal + LED Videotron! */
    {
      const gAng = Math.atan2(2833.0 - 2519.5, -2549.0 - (-2815.0)); // persis sudut Jl. Gatot Subroto w28799352!
      const frG = frame(gateMain[0], gateMain[1], gAng); // +u = SE, -u = NW, -v = NE (ke Tol!), +v = SW (ke dalam DPR!)
      /* Apron granit bulevar demonstrasi & jalur masuk kembar (bebas aspal Jl. Gatot Subroto!) */
      LMK.put(matDprPave, box(frG, 0, -4.2, 0.04, 78.0, 0.14, 15.0), fidF);
      LMK.put(matDprWhite, box(frG, -10.5, -5.8, 0.14, 0.65, 0.72, 11.5), fidF);
      LMK.put(matDprWhite, box(frG,  10.5, -5.8, 0.14, 0.65, 0.72, 11.5), fidF);

      /* 8 PILAR BATU TRAVERTIN MONUMENTAL BERKUBAH HIJAU KECIL (du = -36, -24, -14, -9.8, +9.8, +14, +24, +36 — Photo #4!) */
      const PIER_DUS = [-36.0, -24.5, -14.2, -9.8, 9.8, 14.2, 24.5, 36.0];
      for (const pDu of PIER_DUS) {
        const [px, pz] = frG.P(pDu, 0);
        LMK.put(matAndesite,      box(frG, pDu, 0, -0.15, 2.55, 0.95, 2.55), fidF);
        LMK.put(matDprTravertine, box(frG, pDu, 0,  0.80, 2.25, 4.15, 2.25), fidF);
        LMK.put(matDprWhite,      box(frG, pDu, 0,  4.95, 2.48, 0.24, 2.48), fidF);
        /* Kubah hijau kecil ikonik di puncak setiap pilar Gerbang Utama DPR/MPR RI (persis Photo #4!) */
        LMK.put(matDprShell, new THREE.SphereGeometry(1.12, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56).translate(px, 5.15, pz), fidF);
        LMK.put(w1Champ, cyl(px, pz, 6.20, 0.55, 0.10, 0.03, 6), fidF);
      }
      /* Pagar & Pintu Gerbang Besi Hitam Tinggi (3.95 m) menutup penuh kiri, tengah & kanan -> NOL mobil umum masuk! */
      const GATE_SPANS = [[-36.0, -24.5], [-24.5, -14.2], [-9.8, 9.8], [14.2, 24.5], [24.5, 36.0]];
      for (const [u0, u1] of GATE_SPANS) {
        const uMid = (u0 + u1) * 0.5, spL = (u1 - u0) - 2.2;
        if (spL < 1.5) continue;
        LMK.put(matDprIron, box(frG, uMid, 0, 0.25, spL, 0.22, 0.22), fidF);
        LMK.put(matDprIron, box(frG, uMid, 0, 2.10, spL, 0.18, 0.20), fidF);
        LMK.put(matDprIron, box(frG, uMid, 0, 3.85, spL, 0.24, 0.22), fidF);
        for (let du = u0 + 1.4; du <= u1 - 1.3; du += 0.52) {
          LMK.put(matDprIron, box(frG, du, 0, 0.20, 0.09, 3.85, 0.09), fidF);
        }
      }
      /* Pos Jaga Pamdal Putih modernis di dalam gerbang SE (persis Photo #4 kiri!) */
      LMK.put(matDprWhite,  box(frG, 20.5, 6.8, -0.10, 6.2, 0.48, 4.4), fidF);
      LMK.put(matDprBronze, box(frG, 20.5, 6.8,  0.38, 5.4, 2.75, 3.6), fidF);
      LMK.put(matDprWhite,  box(frG, 20.5, 6.8,  3.12, 7.0, 0.45, 5.2), fidF);
      /* LED Videotron & Papan Informasi Putih di sisi kanan/NW depan Gedung Pustakaloka (persis Photo #4 kanan!) */
      const [vx, vz] = frG.P(-29.5, 19.5);
      LMK.put(matDprIron, cyl(vx, vz, 0.0, 5.2, 0.42, 0.36, 8), fidF);
      LMK.put(matDprIron, box(frG, -29.5, 19.5, 5.2, 9.2, 5.2, 0.65), fidF);
      const mVid = mkArchSign(512, 288, 'dprArchSign_shared', (c, w, h) => {
        const gr = c.createLinearGradient(0, 0, w, h);
        gr.addColorStop(0, '#9b1c1c'); gr.addColorStop(1, '#1a2c54');
        c.fillStyle = gr; c.fillRect(0, 0, w, h);
        c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '900 44px "Helvetica Neue", Arial, sans-serif';
        c.fillText('DPR · MPR · DPD RI', w * 0.5, h * 0.40);
        c.fillStyle = '#f2c94c'; c.font = '700 26px "Helvetica Neue", Arial, sans-serif';
        c.fillText('RUMAH RAKYAT · SENAYAN JAKARTA', w * 0.5, h * 0.72);
      }, 'vec3(1.0, 0.96, 0.90)', 1.75);
      mVid.side = THREE.FrontSide;
      putArchSign(mVid, 8.6, 4.6, frG, -29.5, 19.1, 7.8, Math.PI);
      /* Monumen papan putih kembar di samping videotron (Photo #4 kanan!) */
      LMK.put(matDprWhite, box(frG, -41.5, 19.5, 0.0, 1.8, 4.8, 1.2), fidF);
      LMK.put(matDprWhite, box(frG, -41.5, 19.5, 4.8, 8.2, 4.8, 0.85), fidF);
      LMK.put(matRoofDark, box(frG, -41.5, 19.0, 5.2, 7.2, 3.8, 0.16), fidF);
    }

    /* Gerbang Pancasila Belakang (Jl. Lapangan Tembak) & Gerbang Selatan (TVRI / Kemenpora) */
    for (const [gx, gz, gA] of [[gateBack[0], gateBack[1], Math.PI * 0.5], [gateSide[0], gateSide[1], 0.12]]) {
      const frS = frame(gx, gz, gA);
      for (const sd of [-1, 1]) {
        const [px, pz] = frS.P(sd * 7.2, 0);
        LMK.put(matDprTravertine, box(frS, sd * 7.2, 0, -0.15, 2.2, 4.7, 1.6), fidF);
        LMK.put(matDprShell, new THREE.SphereGeometry(0.95, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56).translate(px, 4.55, pz), fidF);
      }
      LMK.put(matDprIron, box(frS, 0, 0, 0.20, 12.6, 3.65, 0.18), fidF);
    }

    /* 1F) TAMAN BUNDAR / AMPHITHEATER RTH UTARA (w121243536, -2802, 2670 — Satellite Photo #6 kanan atas!) */
    {
      const axC = -2802.0, azC = 2670.0;
      LMK.put(matGbkTurf,  cyl(axC, azC, 0.05, 0.18, 42.0, 42.0, 32), fidF);
      LMK.put(matDprWhite, cyl(axC, azC, 0.16, 0.55, 28.0, 29.0, 28), fidF);
      LMK.put(matGbkTurf,  cyl(axC, azC, 0.24, 0.56, 25.0, 25.0, 28), fidF);
      LMK.put(matDprWhite, cyl(axC, azC, 0.30, 0.42, 19.5, 20.5, 24), fidF);
      LMK.put(matGbkTurf,  cyl(axC, azC, 0.34, 0.44, 16.5, 16.5, 24), fidF);
    }

    /* 1G) DERETAN KANOPI PARKIRAN VIP & STAF SISI SE (w367725581 — Satellite Photo #6!) + 86 MOBIL DINAS TERPARKIR RAPI! */
    {
      const VIP_CARS = [];
      let _sD = 941827;
      const rndD = () => { _sD = (_sD * 1664525 + 1013904223) >>> 0; return _sD / 4294967296; };
      const VIP_COLS = [0x15181e, 0x1c2028, 0x222730, 0xdedfe2, 0x8b929c, 0x1e2b42, 0x2c3038];
      /* 5 baris kanopi parkir gelap paralel di sisi tenggara plaza (u = +100..+195, v = +80..+160!) */
      for (let row = 0; row < 5; row++) {
        const rU = 95 + row * 24.5;
        const rV = 112.0;
        const fRow = frame(...fDpr.P(rU, rV), DPR_ANG + Math.PI * 0.5);
        LMK.put(matDprPave, box(fRow, 0, 0, 0.04, 62.0, 0.10, 12.5), fidF);
        LMK.put(matRoofDark, box(fRow, 0, 0, 2.95, 58.0, 0.18, 6.2), fidF);
        for (let du = -26; du <= 26; du += 8.6) {
          const [cxP, czP] = fRow.P(du, 0);
          LMK.put(matDprIron, cyl(cxP, czP, 0.12, 2.85, 0.09, 0.10, 6), fidF);
        }
        for (let slot = 0; slot < 16; slot++) {
          if (rndD() < 0.22) continue;
          const [vx, vz] = fRow.P(-26.5 + slot * 3.55, (slot % 2 === 0 ? -1.4 : 1.4));
          VIP_CARS.push({ x: vx, z: vz, yaw: DPR_ANG + (slot % 2 === 0 ? 0 : Math.PI), col: VIP_COLS[(rndD() * VIP_COLS.length) | 0] });
        }
      }
      /* 18 Mobil Dinas Hitam VIP terparkir rapi di kantong parkir sisi depan Gedung Kura-Kura (persis Photo #1 & #2!) */
      for (let k = 0; k < 18; k++) {
        const side = k < 9 ? -1 : 1;
        const idx = k % 9;
        const [vx, vz] = fDpr.P(82.0 + idx * 4.2, side * 38.5);
        VIP_CARS.push({ x: vx, z: vz, yaw: DPR_ANG + Math.PI * 0.5 * side, col: k % 3 === 0 ? 0x161920 : 0x20252e });
      }
      if (VIP_CARS.length && scene) {
        const nV = VIP_CARS.length;
        const clipOpt = SLAB_CLIP ? { clippingPlanes: SLAB_CLIP } : {};
        const mB = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28, metalness: 0.45, ...clipOpt }), 'taFlatPbr');
        const mG = patch(new THREE.MeshStandardMaterial({ color: 0x141b24, roughness: 0.10, metalness: 0.30, ...clipOpt }), 'taFlatPbr');
        const imB = new THREE.InstancedMesh(new THREE.BoxGeometry(1.82, 0.72, 4.35), mB, nV);
        const imC = new THREE.InstancedMesh(new THREE.BoxGeometry(1.56, 0.54, 2.32), mG, nV);
        const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _Y = new THREE.Vector3(0, 1, 0), _c = new THREE.Color();
        for (let i = 0; i < nV; i++) {
          const c = VIP_CARS[i];
          _q.setFromAxisAngle(_Y, -c.yaw + Math.PI * 0.5);
          imB.setMatrixAt(i, _m.compose(_p.set(c.x, 0.56, c.z), _q, _s));
          imC.setMatrixAt(i, _m.compose(_p.set(c.x, 1.08, c.z), _q, _s));
          imB.setColorAt(i, _c.setHex(c.col));
        }
        for (const im of [imB, imC]) {
          im.instanceMatrix.needsUpdate = true;
          if (im.instanceColor) im.instanceColor.needsUpdate = true;
          im.castShadow = true; im.receiveShadow = true;
          scene.add(im);
        }
      }
    }

    /* 1H) PENGHIJAUAN 220+ POHON FISIK MULTI-SPESIES (TREEDATA) + 170+ SEMAK DI KOMPLEKS PARLEMEN DPR/MPR RI!
           Palem Raja megah di kanan-kiri Tangga Utama & Gedung Pustakaloka (Photo #1-#5!),
           hutan kota Trembesi/Angsana/Ketapang/Tabebuya di tepi Jl. Gatot Subroto, SE lawn, Taman Bundar & batas SPARK! */
    {
      const TREES = ctx.state && Array.isArray(ctx.state.TREEDATA) ? ctx.state.TREEDATA : null;
      if (!window.__EXTRA_SHRUBS) window.__EXTRA_SHRUBS = [];
      ctx.CUSTOM_STERILE_RECTS = (ctx.CUSTOM_STERILE_RECTS || []).concat([
        [-3380, -2610, 2555, 3125], // Seluruh dalam pagar Kompleks DPR/MPR bebas PKL & properti jalan liar!
      ]);
      const pushDprTree = (x, z, sp) => {
        if (!TREES) return;
        if (hitsExtRoadOrBld(x, z, 2.0)) return;
        TREES.push(Math.round(x * 2), Math.round(z * 2), sp, 0);
      };
      const pushDprShrub = (x, z, sc = 1.45) => {
        if (hitsExtRoadOrBld(x, z, 1.4)) return;
        window.__EXTRA_SHRUBS.push([x, 0.18, z, (x + z) * 0.1, sc, sc * 0.68, sc * 0.94, 0.19, 0.54, 0.21]);
      };
      const SP_CANOPY = [1, 0, 11, 6, 13, 3, 4, 1, 11, 7];
      let ti = 0;
      /* 1) Deretan Palem Raja (sp=3) ikonik di kanan-kiri halaman depan Kura-Kura, Gedung Pustakaloka & Gerbang Utama (Photo #1, #2, #4, #5!) */
      for (const [pu, pv] of [
        [68, 28], [76, 32], [84, 34], [68, -28], [76, -32], [84, -34],
        [155, -36], [175, -36], [265, -38], [285, -38], [305, -38], [325, -38],
        [355, -38], [385, -38], [408, -36], [355, 38], [385, 38], [408, 36],
        [118, 48], [136, 48], [154, 48], [172, 48], [190, 48], [208, 48],
      ]) {
        const [tx, tz] = fDpr.P(pu, pv);
        pushDprTree(tx, tz, 3);
        pushDprShrub(tx + 1.8, tz - 1.5, 1.35);
      }
      /* 2) Sabuk rimbun sepanjang Jl. Gatot Subroto (sisi dalam pagar NW & SE dari Gerbang Utama — Photo #4 & #6!) */
      for (let dv = -175; dv <= 175; dv += 14) {
        if (Math.abs(dv) < 42) continue;
        for (const uOff of [422, 404, 382]) {
          const [tx, tz] = fDpr.P(uOff, dv);
          pushDprTree(tx, tz, SP_CANOPY[ti++ % SP_CANOPY.length]);
          if (ti % 2 === 0) pushDprShrub(tx + 2.2, tz + 1.8, 1.55);
        }
      }
      /* 3) Hutan taman & perimeter SE (antara lapangan hijau SE, parkiran beratap & Danau Sentani/SPARK — Photo #2 kanan & #6!) */
      for (let pu = 40; pu <= 340; pu += 22) {
        for (const pv of [58, 72, 165, 185, 205]) {
          if (pu > 85 && pu < 210 && pv > 75 && pv < 155) continue; // hindari kanopi parkir SE
          const [tx, tz] = fDpr.P(pu, pv);
          pushDprTree(tx, tz, SP_CANOPY[ti++ % SP_CANOPY.length]);
          if (ti % 2 === 0) pushDprShrub(tx - 1.6, tz + 2.0, 1.50);
        }
      }
      /* 4) Lingkar hijau Taman Bundar Utara (-2802, 2670) & sabuk barat sekitar Masjid Baiturrahman (-3300, 2824) */
      for (let k = 0; k < 20; k++) {
        const a = (k / 20) * Math.PI * 2;
        pushDprTree(-2802 + Math.cos(a) * 36.5, 2670 + Math.sin(a) * 36.5, SP_CANOPY[ti++ % SP_CANOPY.length]);
        pushDprShrub(-2802 + Math.cos(a) * 31.0, 2670 + Math.sin(a) * 31.0, 1.45);
      }
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2;
        const rM = 34 + (k % 3) * 8;
        pushDprTree(-3300.8 + Math.cos(a) * rM, 2824.5 + Math.sin(a) * rM, k % 3 === 0 ? 3 : SP_CANOPY[ti++ % SP_CANOPY.length]);
      }
      /* 5) Pohon peneduh sepanjang tepi Lapangan Upacara SW & batas TVRI/Kemenpora */
      for (let pu = -225; pu <= -65; pu += 20) {
        for (const pv of [-62, 62, 82]) {
          const [tx, tz] = fDpr.P(pu, pv);
          pushDprTree(tx, tz, SP_CANOPY[ti++ % SP_CANOPY.length]);
          pushDprShrub(tx + 1.5, tz - 1.5, 1.45);
        }
      }
      /* 6) Sabuk hijau rindang Jl. DPR & MPR (antara Nusantara II, Setjen & Komisi VI — 1:1 Google Earth Image 2!) */
      for (let pu = -72; pu <= 76; pu += 13.5) {
        for (const pv of [-235.5, -182.0]) {
          const [tx, tz] = fDpr.P(pu, pv);
          pushDprTree(tx, tz, SP_CANOPY[ti++ % SP_CANOPY.length]);
          pushDprShrub(tx + 1.6, tz + 1.4, 1.40);
        }
      }
      for (let pv = -172; pv <= -102; pv += 14.0) {
        for (const pu of [34.0, 48.0]) {
          const [tx, tz] = fDpr.P(pu, pv);
          pushDprTree(tx, tz, SP_CANOPY[ti++ % SP_CANOPY.length]);
          pushDprShrub(tx - 1.4, tz + 1.5, 1.35);
        }
      }
    }
  }

  /* MASJID BAITURRAHMAN DPR RI (r18903811 — 3-tier Javanese emerald-copper Tajug roof via hipOBB + colonnade + 34 m minaret!) */
  addDet('r18903811', ({ fid, cx, cz, ring, f, o }) => {
    const uM = (o.u0 + o.u1) * 0.5, vM = (o.v0 + o.v1) * 0.5;
    const L = Math.min(48, Math.max(36, o.L * 0.84)), W = Math.min(40, Math.max(30, o.W * 0.84));
    LMK.put(matAndesite,  box(f, uM, vM, -0.15, L + 6, 0.95, W + 6), fid);
    LMK.put(matDprWhite,  box(f, uM, vM, 0.80,  L, 7.6, W), fid);
    LMK.put(matDprBronze, box(f, uM, vM, 1.80,  L + 0.35, 4.8, W * 0.68), fid);
    LMK.put(matDprBronze, box(f, uM, vM, 1.80,  L * 0.68, 4.8, W + 0.35), fid);
    /* Kolonade serambi keliling */
    for (let du = -L * 0.44; du <= L * 0.44; du += 6.0) {
      for (const sd of [-1, 1]) LMK.put(matDprWhite, box(f, uM + du, vM + sd * (W * 0.5 + 1.2), 0.8, 0.65, 7.6, 0.65), fid);
    }
    LMK.put(matDprWhite, box(f, uM, vM, 8.4, L + 3.4, 0.85, W + 3.4), fid);
    /* 3-Tier Javanese Tajug hipped emerald roof (true aspect-matched hipOBB — ZERO square pyramid overhang!) */
    const mkTier = (scl, y0, hP) => hipOBB({ ...o, u0: uM - L * 0.5 * scl, u1: uM + L * 0.5 * scl, v0: vM - W * 0.5 * scl, v1: vM + W * 0.5 * scl }, y0, hP, 0.0);
    LMK.put(matDprShell, mkTier(1.06, 9.20, 4.4), fid);
    LMK.put(matDprWhite, box(f, uM, vM, 12.6, L * 0.54, 1.35, W * 0.54), fid);
    LMK.put(matDprShell, mkTier(0.62, 13.9, 3.8), fid);
    LMK.put(matDprWhite, box(f, uM, vM, 16.9, L * 0.24, 1.05, W * 0.24), fid);
    LMK.put(matDprShell, mkTier(0.30, 17.9, 2.8), fid);
    const [tcx, tcz] = f.P(uM, vM);
    LMK.put(w1Champ, cyl(tcx, tcz, 20.6, 2.8, 0.22, 0.05, 8), fid);
    /* Menara azan putih ramping 34 m berkubah hijau di sudut timur laut Masjid Baiturrahman */
    const [mx, mz] = f.P(uM + L * 0.5 + 4.8, vM - W * 0.42);
    LMK.put(matDprWhite,  cyl(mx, mz, -0.15, 29.5, 2.1, 1.45, 12), fid);
    LMK.put(matDprWhite,  cyl(mx, mz, 24.0,  1.2,  2.4, 2.2,  12), fid);
    LMK.put(matDprBronze, cyl(mx, mz, 25.2,  3.8,  1.6, 1.5,  12), fid);
    LMK.put(matDprShell,  new THREE.SphereGeometry(1.85, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52).translate(mx, 29.4, mz), fid);
    LMK.put(w1Champ,      cyl(mx, mz, 31.2,  3.2,  0.14, 0.04, 6), fid);
  });

  /* =========================================================================
     2) STASIUN KRL PALMERAH (w605539345) & MENARA TVRI (w1390073974)
     ========================================================================= */
  addDet('w605539345', ({ fid, f, o }) => {
    const L = Math.max(85, Math.min(130, o.u1 - o.u0));
    const W = Math.max(24, Math.min(46, o.v1 - o.v0));
    for (const sd of [-1, 1]) {
      LMK.put(matDprWhite, box(f, 0, sd * 6.8, 0, L, 1.05, 4.2), fid);
      LMK.put(matGbkRoof,  box(f, 0, sd * 6.8, 5.4, L * 0.94, 0.35, 4.8), fid);
      for (let u = -L * 0.42; u <= L * 0.42; u += 12) LMK.put(matGbkSteel, box(f, u, sd * 6.8, 1.05, 0.35, 4.4, 0.35), fid);
    }
    LMK.put(matGbkGlass,   box(f, 0, 0, 6.2, 26, 5.4, W * 0.88), fid);
    LMK.put(matGbkRoof,    box(f, 0, 0, 11.6, 28, 1.1, W * 0.92), fid);
    for (let k = -2; k <= 2; k++) LMK.put(matWhiteClean, box(f, k * 5.8, 0, 12.6, 0.65, 1.8, W * 0.96), fid);
    LMK.put(matWarmAmber,  box(f, 0, 0, 11.3, 27.6, 0.22, W * 0.93), fid);
  });

  addDet('w1390073974', ({ fid, cx, cz }) => {
    /* MENARA PEMANCAR TVRI SENAYAN (147.5 m, Wiratman-Waskita-Kajima 1977):
       Plinth granit + paviliun pangkal berusuk beton + batang beton slipform meruncing 8 rusuk struktural +
       dek observasi kaca panorama 76 m + cincin logo resmi TVRI + 3 dek relay gelombang mikro +
       menara antena baja merah-putih ber-suar aviasi! */
    LMK.put(matAndesite,     cyl(cx, cz, -0.15, 1.35, 8.8, 8.4, 24), fid);
    LMK.put(matTvriConcrete, cyl(cx, cz, 1.20, 13.8, 6.6, 4.7, 16), fid);
    LMK.put(matTvriGlass,    cyl(cx, cz, 2.20, 4.6, 6.35, 5.75, 16), fid);
    LMK.put(matTvriConcrete, cyl(cx, cz, 14.4, 1.2, 5.6, 5.1, 16), fid);
    /* 12 Rusuk beton vertikal pangkal */
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const frR = frame(cx + Math.cos(a) * 5.6, cz + Math.sin(a) * 5.6, a);
      LMK.put(matTvriConcrete, box(frR, 0, 0, 1.2, 1.15, 13.5, 0.48), fid);
    }
    /* Batang menara beton slipform meruncing (15..109 m) + 8 rusuk pengaku vertikal menerus */
    LMK.put(matTvriConcrete, cyl(cx, cz, 15.0, 94.0, 4.55, 2.15, 16), fid);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      for (let seg = 0; seg < 6; seg++) {
        const y0 = 15.0 + seg * 15.5, tM = (seg + 0.5) / 6;
        const rM = 4.45 * (1 - tM) + 2.20 * tM;
        const frS = frame(cx + Math.cos(a) * rM, cz + Math.sin(a) * rM, a);
        LMK.put(matTvriConcrete, box(frS, 0, 0, y0, 0.72, 15.8, 0.42), fid);
      }
    }
    /* Dek Observasi & Penyiaran Utama (72..81 m): kerucut kantilever + galeri kaca panorama + cincin logo TVRI! */
    LMK.put(matTvriConcrete, cyl(cx, cz, 71.5, 4.0, 3.4, 8.3, 24), fid);
    LMK.put(matTvriGlass,    cyl(cx, cz, 75.5, 3.8, 8.15, 8.15, 24), fid);
    LMK.put(matWarmAmber,    cyl(cx, cz, 75.6, 0.24, 8.45, 8.45, 24), fid);
    LMK.put(matTvriNavy,     cyl(cx, cz, 79.3, 1.7, 8.50, 8.35, 24), fid);
    LMK.put(matTvriConcrete, cyl(cx, cz, 81.0, 0.85, 8.45, 7.6, 24), fid);
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      LMK.put(matTvriConcrete, box(frame(cx + Math.cos(a) * 8.2, cz + Math.sin(a) * 8.2, a), 0, 0, 75.4, 0.30, 4.0, 0.22), fid);
    }
    /* 4 Logo Resmi TVRI bercahaya pada 4 sisi Dek Observasi Menara TVRI (Selatan, Barat, Timur, Utara) */
    const fMT = frame(cx, cz, 0);
    mountLogoOnFrame(ctx, fMT,  0,    8.65, 80.2, 6.2, 3.0, 0,              logoTvriTower, { mat: matTvriNavy, depth: 0.30, fid, label: 'Menara TVRI South Logo' });
    mountLogoOnFrame(ctx, fMT, -8.65, 0,    80.2, 6.2, 3.0, -Math.PI * 0.5, logoTvriTower, { mat: matTvriNavy, depth: 0.30, fid, label: 'Menara TVRI West Logo' });
    mountLogoOnFrame(ctx, fMT,  8.65, 0,    80.2, 6.2, 3.0,  Math.PI * 0.5, logoTvriTower, { mat: matTvriNavy, depth: 0.30, fid, label: 'Menara TVRI East Logo' });
    mountLogoOnFrame(ctx, fMT,  0,   -8.65, 80.2, 6.2, 3.0,  Math.PI,       logoTvriTower, { mat: matTvriNavy, depth: 0.30, fid, label: 'Menara TVRI North Logo' });

    /* 3 Dek Antena Gelombang Mikro Kantilever (86.5 m, 95.5 m, 105.5 m) + 16 drum microwave putih keliling */
    for (const [yD, rD, nDrum] of [[86.5, 6.8, 6], [95.5, 5.7, 6], [105.5, 4.6, 4]]) {
      LMK.put(matTvriConcrete, cyl(cx, cz, yD - 1.6, 1.6, rD * 0.55, rD, 20), fid);
      LMK.put(matTvriConcrete, cyl(cx, cz, yD, 0.85, rD, rD * 0.96, 20), fid);
      LMK.put(matGbkSteel,     new THREE.TorusGeometry(rD - 0.18, 0.10, 6, 20).rotateX(Math.PI * 0.5).translate(cx, yD + 1.65, cz), fid);
      for (let k = 0; k < nDrum; k++) {
        const a = (k / nDrum) * Math.PI * 2 + yD * 0.1;
        const dx = cx + Math.cos(a) * (rD - 0.45), dz = cz + Math.sin(a) * (rD - 0.45);
        const gDrum = new THREE.CylinderGeometry(0.92, 0.72, 0.65, 12).rotateZ(Math.PI * 0.5).rotateY(-a).translate(dx, yD + 1.95, dz);
        LMK.put(matWhiteClean, gDrum, fid);
      }
    }
    /* Tiang Antena Pemancar Baja Merah-Putih Aviasi (109..147.5 m) + panel dipol UHF + 4 lampu suar merah */
    const mastSegs = [
      [109.0, 6.5, 1.55, 1.32, matTvriMastRed],
      [115.5, 6.5, 1.32, 1.10, matWhiteClean],
      [122.0, 6.5, 1.10, 0.88, matTvriMastRed],
      [128.5, 6.5, 0.88, 0.66, matWhiteClean],
      [135.0, 6.5, 0.66, 0.42, matTvriMastRed],
      [141.5, 6.0, 0.42, 0.16, matWhiteClean],
    ];
    for (const [y0, segH, r0, r1, mS] of mastSegs) {
      LMK.put(mS, cyl(cx, cz, y0, segH, r0, r1, 8), fid);
    }
    /* Panel dipol pemancar digital DVB-T2 di batang atas + suar aviasi tengah & puncak */
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI * 0.5;
      LMK.put(matGbkMetal, box(frame(cx + Math.cos(a) * 1.15, cz + Math.sin(a) * 1.15, a), 0, 0, 114.0, 0.25, 18.0, 0.45), fid);
    }
    for (const yB of [87.6, 106.8, 128.5]) {
      for (const a of [0, Math.PI]) LMK.put(matRedBeacon, new THREE.SphereGeometry(0.32, 6, 5).translate(cx + Math.cos(a) * 2.2, yB, cz + Math.sin(a) * 2.2), fid);
    }
    LMK.put(matRedBeacon, new THREE.SphereGeometry(0.68, 8, 6).translate(cx, 148.1, cz), fid);
  });

  /* =========================================================================
     3) STADION UTAMA GELORA BUNG KARNO — SUGBK (r9474954)
        Undulating Temu Gelang elliptical ring roof + 96 cantilevered rafters +
        exterior spiral ramps + 1962 vertical colonnade + subtle inner LED halo + official GBK portal!
     ========================================================================= */
  addDet('r9474954', ({ fid, cx, cz, f, o }) => {
    const ang = o.a;
    const rxO = 158, rzO = 132, rxM = 128, rzM = 104, rxI = 88, rzI = 64;
    /* Plaza Ring Road keliling + fondasi berundak */
    LMK.put(stoneLM, ellipseRing(cx, cz, ang, rxO + 10, rzO + 10, rxI - 8, rzI - 8, 0.0, 0.55, 64), fid);
    /* Lapangan sepak bola FIFA + lintasan atletik 8 lajur merah bata */
    LMK.put(matGbkTrack, new THREE.CylinderGeometry(1, 1, 0.25, 48).scale(rxI - 2, 1, rzI - 2).rotateY(-ang).translate(cx, 0.55, cz), fid);
    LMK.put(matGbkTurf,  box(f, 0, 0, 0.60, 112, 0.24, 74), fid);
    /* Garis putih lapangan FIFA */
    LMK.put(matWhiteClean, box(f, 0, 0, 0.85, 105, 0.05, 0.45), fid);
    LMK.put(matWhiteClean, box(f, 0, 0, 0.85, 0.45, 0.05, 68), fid);
    LMK.put(matWhiteClean, new THREE.TorusGeometry(9.2, 0.24, 6, 28).rotateX(Math.PI * 0.5).translate(cx, 0.88, cz), fid);
    /* 3 Tier Tribun Merah-Putih bertingkat */
    LMK.put(matGbkSeatR, ellipseRing(cx, cz, ang, rxI + 18, rzI + 15, rxI + 2, rzI + 2, 1.2, 7.6, 56), fid);
    LMK.put(matGbkSeatW, ellipseRing(cx, cz, ang, rxI + 34, rzI + 29, rxI + 17, rzI + 14, 7.6, 15.8, 56), fid);
    LMK.put(matGbkSeatR, ellipseRing(cx, cz, ang, rxM + 10, rzM + 9, rxI + 33, rzI + 28, 15.8, 24.4, 56), fid);
    /* Dinding fasad 1962 berkolom vertikal & 96 pasang kolom beton eksterior + ramp akses melingkar */
    LMK.put(matDprWhite, ellipseRing(cx, cz, ang, rxO - 1.5, rzO - 1.5, rxO - 5.2, rzO - 5.2, 0.5, 25.0, 64), fid);
    LMK.put(matGbkGlass, ellipseRing(cx, cz, ang, rxO - 0.8, rzO - 0.8, rxO - 1.6, rzO - 1.6, 2.5, 10.5, 64), fid);
    for (let k = 0; k < 48; k++) {
      const th = (k / 48) * Math.PI * 2;
      const du = Math.cos(th) * (rxO + 0.8), dv = Math.sin(th) * (rzO + 0.8);
      const frC = frame(...f.P(du, dv), ang + th);
      LMK.put(matDprWhite, box(frC, 0, 0, 0.5, 1.8, 27.6, 1.15), fid);
      /* 48 rusuk baja kantilever Temu Gelang menyangga cincin atap */
      const uMid = Math.cos(th) * ((rxO + rxI + 12) * 0.5), vMid = Math.sin(th) * ((rzO + rzI + 10) * 0.5);
      const frR = frame(...f.P(uMid, vMid), ang + th);
      const wave = 3.2 * Math.sin(th) * Math.sin(th);
      LMK.put(matGbkTruss, box(frR, 0, 0, 27.4 + wave * 0.7, 56, 1.1, 0.65), fid);
    }
    /* 4 Ramp akses pedestrian spiral eksterior khas SUGBK (4 sudut diagonal!) */
    for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const [rx, rz] = f.P(su * 116, sv * 96);
      LMK.put(matDprWhite, cyl(rx, rz, 0.5, 16.5, 8.2, 7.6, 16), fid);
      LMK.put(matGbkSteel, cyl(rx, rz, 0.5, 17.0, 3.2, 3.0, 12), fid);
    }
    /* ATAP TEMU GELANG BERGELOMBANG PARAMETRIK (lebih tinggi 3.8 m di tribun utama Barat-Timur!) */
    const yRoofBot = th => 28.0 + 3.4 * Math.sin(th) * Math.sin(th);
    const yRoofTop = th => 30.8 + 3.8 * Math.sin(th) * Math.sin(th);
    LMK.put(matGbkRoof,  ellipseRing(cx, cz, ang, rxO + 3.8, rzO + 3.8, rxI + 6, rzI + 5, yRoofBot, yRoofTop, 72), fid);
    /* Pita lampu sorot halus di bibir dalam oculus Temu Gelang */
    LMK.put(matStadFlood, ellipseRing(cx, cz, ang, rxI + 9.5, rzI + 8.0, rxI + 6.5, rzI + 5.2, th => yRoofBot(th) - 0.5, th => yRoofBot(th) + 0.25, 64), fid);
    /* Logo resmi GBK menempel rapat di portal gerbang Selatan & Utara stadion */
    const [gxS, gzS] = f.P(0, rzO + 1.4);
    mountLogoOnFrame(ctx, frame(gxS, gzS, ang), 0, 0, 15.5, 22, 7.8, 0, logoGbk, { mat: matDprWhite, depth: 1.6, fid, label: 'SUGBK Portal South' });
    const [gxN, gzN] = f.P(0, -(rzO + 1.4));
    mountLogoOnFrame(ctx, frame(gxN, gzN, ang), 0, 0, 15.5, 22, 7.8, Math.PI, logoGbk, { mat: matDprWhite, depth: 1.6, fid, label: 'SUGBK Portal North' });
  });

  /* =========================================================================
     4) ISTORA SENAYAN GBK (w403720892) — 23-Pleat Zigzag Folded-Plate Roof!
        + Suppress duplicate overlapping OSM polygon w1471818359!
     ========================================================================= */
  addDet('w1471818359', () => { /* intentionally suppressed duplicate polygon overlapping Istora */ });

  addDet('w403720892', ({ fid, f, o }) => {
    const L = Math.min(112, Math.max(88, o.L * 0.94));
    const W = Math.min(82, Math.max(66, o.W * 0.92));
    /* Plasa & podium beton putih + tribun terbuka & galeri keliling (persis foto istora_wiki.jpg!) */
    LMK.put(stoneLM,     box(f, 0, 0, 0, L + 10, 0.85, W + 10), fid);
    LMK.put(matDprWhite, box(f, 0, 0, 0.85, L - 4, 3.2, W - 4), fid);
    LMK.put(matGbkGlass, box(f, 0, 0, 4.05, L - 8, 9.8, W - 8), fid);
    /* Balkon keliling beton putih (concourse elevated deck) & balok raker beton miring */
    LMK.put(matDprWhite, box(f, 0, 0, 11.2, L + 2.4, 0.95, W + 2.4), fid);
    for (let u = -L * 0.46; u <= L * 0.46; u += 6.2) {
      for (const sd of [-1, 1]) {
        LMK.put(matDprWhite, box(f, u, sd * (W * 0.5 + 0.5), 0.85, 0.58, 14.5, 0.58), fid);
        /* Balok raker diagonal beton ekspos penyangga balkon */
        const gRak = new THREE.BoxGeometry(0.45, 7.2, 0.55);
        gRak.rotateX(sd * 0.42); gRak.rotateY(f.ry);
        const [rx, rz] = f.P(u, sd * (W * 0.46));
        gRak.translate(rx, 8.2, rz);
        LMK.put(matDprWhite, gRak, fid);
      }
    }
    /* 17 LIPATAN ATAP ZIGZAG BAJA PUTIH TEBAL (SOLID FOLDED-PLATE PRISMS — persis foto asli istora_wiki.jpg!)
       Dibangun sebagai prisma padat miring berketebalan 0.45 m agar bebas self-shadow acne & berkilau putih tajam! */
    const nPleats = 17, pStep = (L + 6) / nPleats, yVal = 15.6, yPeak = 18.2, hW = W * 0.5 + 4.2;
    const slopeRun = pStep * 0.5, slopeRise = yPeak - yVal;
    const slopeLen = Math.hypot(slopeRun, slopeRise) + 0.12;
    const slopeAng = Math.atan2(slopeRise, slopeRun);
    for (let i = 0; i < nPleats; i++) {
      const u0 = -(L + 6) * 0.5 + i * pStep;
      for (const sd of [-1, 1]) {
        const uMid = u0 + pStep * (sd < 0 ? 0.25 : 0.75);
        const [px, pz] = f.P(uMid, 0);
        const gPl = new THREE.BoxGeometry(slopeLen, 0.42, hW * 2);
        gPl.rotateZ(sd < 0 ? slopeAng : -slopeAng);
        gPl.rotateY(f.ry);
        gPl.translate(px, (yVal + yPeak) * 0.5, pz);
        LMK.put(matDprWhite, gPl, fid);
      }
      /* Balok punggung puncak & ujung segitiga fascia putih */
      const uPeak = u0 + pStep * 0.5;
      LMK.put(matDprWhite, box(f, uPeak, 0, yPeak - 0.16, 0.42, 0.34, hW * 2), fid);
    }
    /* Pita merah-putih halus di bibir balkon Istora */
    LMK.put(matGbkSeatR, box(f, 0, 0, 12.15, L + 2.6, 0.35, W + 2.6), fid);
  });

  /* =========================================================================
     5) STADION AKUATIK GBK (r7313454 — Andra Matin 2018)
        Persis foto akuatik_gbk.jpg: pilar beton putih eksternal raksasa di luar bangunan,
        atap 5 ombak lipat putih + space-frame baja gelap di bawah + tanggul rumput hijau miring!
     ========================================================================= */
  addDet('r7313454', ({ fid, f, o }) => {
    const L = Math.min(186, Math.max(146, o.L * 0.90));
    const W = Math.min(96,  Math.max(76,  o.W * 0.88));
    /* Tanggul rumput hijau miring + undakan beton putih (persis dasar foto akuatik_gbk.jpg!) */
    LMK.put(matHedgeGrn, box(f, 0, 0, 0.0, L + 12, 1.4, W + 12), fid);
    LMK.put(stoneLM,     box(f, 0, 0, 0.4, L + 2, 1.2, W + 2), fid);
    /* Kolam renang Olimpiade 50 m + kolam loncat indah biru jernih & tribun putih bertingkat di dalam */
    LMK.put(matPoolBlu,  box(f, -22, 0, 1.65, 56, 0.25, 28), fid);
    LMK.put(matPoolBlu,  box(f,  34, 0, 1.65, 28, 0.25, 24), fid);
    LMK.put(matDprWhite, box(f,  52, 0, 1.65, 4.2, 10.5, 4.2), fid);
    LMK.put(matDprWhite, box(f, 0, -W * 0.34, 1.6, L * 0.78, 8.8, 16), fid);
    LMK.put(matDprWhite, box(f, 0, +W * 0.34, 1.6, L * 0.78, 6.2, 12), fid);
    /* Pilar beton putih eksternal monumental berjajar di luar badan bangunan (persis akuatik_gbk.jpg!) */
    const nPier = 10;
    for (let i = 0; i <= nPier; i++) {
      const t = i / nPier, u = (t - 0.5) * L;
      const waveH = 17.5 + 4.4 * Math.sin(t * Math.PI * 5.0 * 0.95);
      for (const sd of [-1, 1]) {
        const hP = sd < 0 ? waveH : 15.4;
        LMK.put(matDprWhite, box(f, u, sd * (W * 0.5 + 1.8), 0.4, 2.2, hP, 3.6), fid);
      }
    }
    /* ATAP PARAMETRIK 5 OMBAK ANDRA MATIN: sisi barat berombak 5 puncak -> melandai datar tenang ke sisi timur! */
    const nu = 50, nv = 12;
    const yWave = (tu, tv) => {
      const w5 = Math.sin(tu * Math.PI * 5.0) * 3.8 + Math.sin(tu * Math.PI) * 2.2;
      /* 5 ombak dramatis di tv = 0 (-W/2) mereda mulus menjadi datar tenang di tv = 1 (+W/2)! */
      return 16.5 + w5 * (1.0 - tv * 0.85) + (1.0 - tv) * 2.4;
    };
    const topP = [], botP = [], idx = [];
    for (let i = 0; i <= nu; i++) {
      const tu = i / nu, u = (tu - 0.5) * (L + 8);
      for (let j = 0; j <= nv; j++) {
        const tv = j / nv, v = (tv - 0.5) * (W + 12);
        const yT = yWave(tu, tv);
        const [wx, wz] = f.P(u, v);
        topP.push(wx, yT, wz);
        botP.push(wx, yT - 1.25, wz);
      }
    }
    const stride = nv + 1;
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const a = i * stride + j, b = (i + 1) * stride + j, c = b + 1, d = a + 1;
        idx.push(a, b, c, a, c, d);
      }
    }
    const gTop = new THREE.BufferGeometry();
    gTop.setAttribute('position', new THREE.Float32BufferAttribute(topP, 3));
    gTop.setIndex(idx); gTop.computeVertexNormals();
    LMK.put(matGbkRoof, gTop.toNonIndexed(), fid);
    /* Space-frame baja hitam pekat di bawah kulit atap putih */
    const gBot = new THREE.BufferGeometry();
    gBot.setAttribute('position', new THREE.Float32BufferAttribute(botP, 3));
    gBot.setIndex(idx); gBot.computeVertexNormals();
    LMK.put(matGbkTruss, gBot.toNonIndexed(), fid);
  });

  /* =========================================================================
     6) INDONESIA ARENA GBK (w29203124 — FIBA 2023)
        Persis foto indonesia_arena.jpg: podium kolonade beton 2 lantai berjajar kolom ramping
        + overhang tritisan putih + drum metalik perak elips mulus bertingkat + kubah atap datar melengkung!
     ========================================================================= */
  addDet('w29203124', ({ fid, cx, cz, f, o }) => {
    const ang = o.a;
    const L = Math.min(138, Math.max(108, o.L * 0.90)), W = Math.min(108, Math.max(86, o.W * 0.88));
    /* Podium 2 lantai bergaya GBK: kaca gelap + kolonade kolom beton putih rapat keliling + overhang tritisan */
    LMK.put(stoneLM,     box(f, 0, 0, 0, L + 6, 0.9, W + 6), fid);
    LMK.put(matGbkGlass, box(f, 0, 0, 0.9, L - 4, 10.2, W - 4), fid);
    LMK.put(matDprWhite, box(f, 0, 0, 5.8, L + 1.2, 0.65, W + 1.2), fid);
    LMK.put(matDprWhite, box(f, 0, 0, 11.1, L + 3.2, 1.35, W + 3.2), fid);
    for (let u = -L * 0.48; u <= L * 0.48; u += 6.0) {
      for (const sd of [-1, 1]) LMK.put(matDprWhite, box(f, u, sd * (W * 0.5 + 0.4), 0.9, 0.65, 10.4, 0.65), fid);
    }
    for (let v = -W * 0.46; v <= W * 0.46; v += 6.0) {
      for (const sd of [-1, 1]) LMK.put(matDprWhite, box(f, sd * (L * 0.5 + 0.4), v, 0.9, 0.65, 10.4, 0.65), fid);
    }
    /* Drum metalik perak elips bertingkat (persis foto indonesia_arena.jpg — ZERO floating planks!) */
    const rxD = L * 0.43, rzD = W * 0.43;
    LMK.put(matGbkMetal, new THREE.CylinderGeometry(1, 1, 8.5, 48).scale(rxD, 1, rzD).rotateY(-ang).translate(cx, 16.5, cz), fid);
    LMK.put(matGbkTruss, new THREE.CylinderGeometry(1, 1, 2.2, 48).scale(rxD * 0.96, 1, rzD * 0.96).rotateY(-ang).translate(cx, 21.6, cz), fid);
    /* Sabuk cladding metalik miring bertingkat + kubah lengkung mulus lebar */
    LMK.put(matGbkMetal, new THREE.CylinderGeometry(0.95, 1.03, 5.4, 48).scale(rxD * 1.03, 1, rzD * 1.03).rotateY(-ang).translate(cx, 25.0, cz), fid);
    LMK.put(matGbkRoof,  new THREE.SphereGeometry(1, 36, 14, 0, Math.PI * 2, 0, Math.PI * 0.34).scale(rxD * 0.98, 9.5, rzD * 0.98).rotateY(-ang).translate(cx, 22.8, cz), fid);
    /* Papan resmi INDONESIA ARENA menempel rapat di podium menghadap selatan/jalan utama */
    mountLogoOnFrame(ctx, f, -L * 0.24, +(W * 0.5 + 1.72), 14.2, 24, 6.2, 0, logoIndArena, { mat: matGbkTruss, depth: 0.65, fid, label: 'Indonesia Arena Facade' });
  });

  /* =========================================================================
     7) STADION MADYA (r10398135), TENNIS INDOOR (w153303501) & HUTAN KOTA PLATARAN (w754513774)
     ========================================================================= */
  addDet('r10398135', ({ fid, cx, cz, f, o }) => {
    /* STADION MADYA: Lintasan atletik oval 400 m + rumput hijau oval + kanopi membran lengkung kembar! */
    const ang = o.a;
    LMK.put(stoneLM,     new THREE.CylinderGeometry(1, 1, 0.35, 48).scale(92, 1, 64).rotateY(-ang).translate(cx, 0.18, cz), fid);
    LMK.put(matGbkTrack, new THREE.CylinderGeometry(1, 1, 0.28, 48).scale(78, 1, 48).rotateY(-ang).translate(cx, 0.42, cz), fid);
    LMK.put(matGbkTurf,  new THREE.CylinderGeometry(1, 1, 0.28, 40).scale(58, 1, 32).rotateY(-ang).translate(cx, 0.56, cz), fid);
    /* Tribun & kanopi lengkung kembar di kedua sisi panjang */
    for (const sd of [-1, 1]) {
      LMK.put(matDprWhite, box(f, 0, sd * 56, 0.4, 128, 10.5, 18), fid);
      LMK.put(matGbkSeatR, box(f, 0, sd * 50, 2.2, 122, 6.8, 10), fid);
      const gCan = new THREE.BoxGeometry(132, 0.65, 24);
      gCan.rotateX(sd * -0.16); gCan.rotateY(f.ry);
      const [cxC, czC] = f.P(0, sd * 54);
      gCan.translate(cxC, 15.6, czC);
      LMK.put(matGbkRoof, gCan, fid);
      for (let u = -58; u <= 58; u += 14.5) LMK.put(matGbkSteel, box(f, u, sd * 63, 0.4, 0.7, 15.8, 0.7), fid);
    }
  });

  addDet('w153303501', ({ fid, cx, cz, f, o }) => {
    /* TENNIS INDOOR STADIUM GBK: aula kubah berusuk putih bersih (lapangan outdoor dipindah akurat ke r20307851!) */
    const L = Math.min(68, Math.max(54, o.L * 0.90)), W = Math.min(62, Math.max(48, o.W * 0.88));
    LMK.put(matDprWhite, box(f, 0, 0, 0, L, 10.5, W), fid);
    LMK.put(matGbkGlass, box(f, 0, 0, 1.8, L + 0.4, 6.2, W * 0.65), fid);
    LMK.put(matGbkRoof,  new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.42).scale(L * 0.52, 9.5, W * 0.52).rotateY(f.ry).translate(cx, 10.0, cz), fid);
  });

  /* STADION TENIS OUTDOOR GBK (r20307851 — Center Court x:-3132..-3063, z:3909.5..3979.5, persis top-right Image #2!) */
  addDet('r20307851', ({ fid, cx, cz }) => {
    const fC = frame(-3097.5, 3944.6, 0);
    const W = 68.5, D = 69.5, stT = 13.5, H = 10.8;
    /* Lapangan luar hijau-toska + 2 lapangan hard-court biru-hijau kejuaraan (w403720857 & w403720853) terbuka ke langit! */
    LMK.put(matCourtGreen, box(fC, 0, 0, 0.08, W - 2.0, 0.16, D - 2.0), fid);
    for (const dx of [-8.0, 11.0]) {
      LMK.put(matGbkCourt,   box(fC, dx, 0, 0.24, 11.5, 0.08, 24.0), fid);
      /* Garis lapangan tenis putih + net tengah */
      LMK.put(matWhiteClean, box(fC, dx, -11.8, 0.33, 11.2, 0.03, 0.18), fid);
      LMK.put(matWhiteClean, box(fC, dx,  11.8, 0.33, 11.2, 0.03, 0.18), fid);
      LMK.put(matWhiteClean, box(fC, dx - 5.5, 0, 0.33, 0.18, 0.03, 23.8), fid);
      LMK.put(matWhiteClean, box(fC, dx + 5.5, 0, 0.33, 0.18, 0.03, 23.8), fid);
      LMK.put(matWhiteClean, box(fC, dx, 0, 0.34, 12.2, 0.92, 0.12), fid);
    }
    /* 4 Sisi Tribun Beton Bertingkat Putih Mengelilingi Lapangan (Hollow Open-Air Bowl — ZERO solid box!) */
    for (const [du, dv, bw, bd, isEW] of [
      [-W * 0.5 + stT * 0.5, 0, stT, D, true],
      [ W * 0.5 - stT * 0.5, 0, stT, D, true],
      [0, -D * 0.5 + stT * 0.5, W - stT * 2, stT, false],
      [0,  D * 0.5 - stT * 0.5, W - stT * 2, stT, false],
    ]) {
      LMK.put(matDprWhite, box(fC, du, dv, 0.0, bw, H, bd), fid);
      /* 4 anak tangga tribun bertingkat menghadap ke lapangan tengah */
      for (let t = 0; t < 4; t++) {
        const inset = (3 - t) * 2.2;
        const stepH = 1.8 + t * 2.0;
        const sMat = t % 2 === 0 ? matGbkSeatW : matPsSlateBlue;
        if (isEW) {
          const sx = du > 0 ? du - stT * 0.5 + inset * 0.5 : du + stT * 0.5 - inset * 0.5;
          LMK.put(sMat, box(fC, sx, dv, 0.3, 2.4, stepH, bd - stT * 1.4), fid);
        } else {
          const sz = dv > 0 ? dv - stT * 0.5 + inset * 0.5 : dv + stT * 0.5 - inset * 0.5;
          LMK.put(sMat, box(fC, du, sz, 0.3, bw, stepH, 2.4), fid);
        }
      }
      /* Lis atap putih tipis di tepi luar tribun */
      LMK.put(matGbkRoof, box(fC, du, dv, H, bw + 1.2, 0.72, bd + 1.2), fid);
    }
    /* 4 Menara lampu sorot sudut Stadion Tenis Outdoor GBK */
    for (const sx of [-W * 0.48, W * 0.48]) {
      for (const sz of [-D * 0.48, D * 0.48]) {
        const [lx, lz] = fC.P(sx, sz);
        LMK.put(matGbkSteel,  cyl(lx, lz, H, 13.5, 0.36, 0.22, 8), fid);
        LMK.put(matStadFlood, box(frame(lx, lz, Math.atan2(-sz, -sx)), 0, 0, H + 12.6, 3.8, 1.5, 0.45), fid);
      }
    }
    void cx; void cz;
  });

  /* STADION BASEBALL GBK — TRIBUN UTAMA MELENGKUNG PUTIH (w679209750 — 9-vertex chevron grandstand hugging w679209748!) */
  addDet('w679209750', ({ fid, ring }) => {
    /* Persis citra satelit Image #2: tribun beratap putih kantilever melengkung mengikuti tapak chevron 9 titik w679209750,
       terbuka 100% ke timur laut (Lapangan Baseball w679209748), ZERO kotak abu-abu polos menutupi lapangan! */
    const H = 13.8;
    LMK.put(matDprWhite,  ext([safeInset(ring, 0.25)], -0.15, 4.2), fid);
    LMK.put(matGbkGlass,  ext([safeInset(ring, 1.15)], 4.2, 10.6), fid);
    LMK.put(matDprWhite,  ext([safeInset(ring, 0.30)], 10.6, 12.2), fid);
    /* Barisan pilar eksterior putih di sekeliling punggung tribun */
    for (const e of edges(ring, 14)) {
      const nP = Math.max(2, Math.floor(e.l / 9.5));
      for (let k = 1; k < nP; k++) {
        LMK.put(matDprWhite, box(e.fr, (k / nP) * e.l, -0.35, 0.0, 0.95, 12.6, 1.15), fid);
      }
    }
    /* Atap membran/baja putih lebar kantilever di atas tribun chevron + rusuk baja gelap + kotak pers di belakang home plate */
    LMK.put(matGbkTruss,  ext([safeInset(ring, 0.65)], 12.2, 13.3), fid);
    LMK.put(matGbkRoof,   ext([ring], 13.3, H + 0.95), fid);
    LMK.put(matGbkRoof,   ext([safeInset(ring, 3.2)], H + 0.90, H + 1.85), fid);
    /* Press box kaca & VIP lounge menghadap home plate (-3092, 4096) */
    const fPress = frame(-3104.5, 4100.5, -0.40);
    LMK.put(matDprWhite, box(fPress, 0, 0, H + 1.5, 22.0, 3.4, 8.5), fid);
    LMK.put(matGbkGlass, box(fPress, 0, 4.2, H + 2.0, 19.5, 2.1, 0.55), fid);
    LMK.put(matGbkRoof,  box(fPress, 0, 0.5, H + 4.9, 24.0, 0.45, 10.2), fid);
    /* 3 Menara lampu sorot tinggi di belakang atap tribun Baseball */
    for (const [lx, lz] of [[-3094, 4034], [-3126, 4112], [-3042, 4148]]) {
      LMK.put(matGbkSteel,  cyl(lx, lz, H + 0.5, 16.0, 0.42, 0.24, 8), fid);
      LMK.put(matStadFlood, box(frame(lx, lz, 0.65), 0, 0, H + 15.6, 4.6, 1.8, 0.55), fid);
    }
  });

  addDet('w754513774', ({ fid, cx, cz, f, o }) => {
    /* HUTAN KOTA BY PLATARAN: paviliun kaca-jati tropis beratap hipped Limasan proporsional + kolam teratai! */
    LMK.put(matHedgeGrn, cyl(cx, cz, 0.04, 0.16, 44, 44, 32), fid);
    LMK.put(woodLM,      box(f, 0, 0, 0.20, 46, 0.55, 38), fid);
    LMK.put(matGbkGlass, box(f, 0, 0, 0.75, 36, 6.6, 28), fid);
    LMK.put(woodLM,      box(f, 0, 0, 7.35, 42, 0.95, 34), fid);
    LMK.put(matTerra,    hipOBB({ ...o, u0: -22, u1: 22, v0: -18, v1: 18 }, 8.30, 3.8, 0.0), fid);
    LMK.put(matPoolBlu,  cyl(...f.P(0, 26), 0.14, 0.22, 9.5, 9.5, 24), fid);
  });

  /* =========================================================================
     8) SENAYAN PARK (SPARK — FULL LAKESIDE ARCHITECTURAL REWORK!), THE DOME (PULAU SATU),
        HOTEL MULIA, FAIRMONT, PLAZA SENAYAN, SENAYAN CITY, FX SUDIRMAN, SUMMITMAS & KEMENDIKBUD
     ========================================================================= */
  addDet('w754516405', ({ fid, cx, cz, ring, f, o }) => {
    /* SENAYAN PARK (SPARK):
       - Concave-safe `safeInset` organic white horizontal ribbon facade + shimmering cyan-glass curtain wall!
       - Hollow white rooftop parapet + recessed dark-slate architectural roof (ZERO coplanar cap / ZERO peanut-butter blob!)
       - Clean glass skylights + sculpted rooftop timber sky-gardens aligned inside the roof!
       - ICONIC CURVED CANTILEVERED SKYWALK ON THE TRUE LAKESIDE (-v -> OVER DANAU SENAYAN OPEN WATER!!),
         complete with V-columns anchored into the lake, cyan translucent glass floor, steel outer arch & warm night LED!
       - Teak waterfront boardwalk & stone amphitheater steps hugging the -v shoreline + shimmering lake fountains! */
    const H = 19.2;
    LMK.put(matDprWhite,  ext([safeInset(ring, 0.12)], -0.15, 3.8), fid);
    LMK.put(matGbkGlass,  ext([safeInset(ring, 1.35)], 3.8, H - 1.5), fid);
    for (let y = 6.8; y <= H - 2.2; y += 3.15) {
      LMK.put(matDprWhite, ext([safeInset(ring, 0.22)], y, y + 0.68), fid);
    }
    const ry = putCleanRoof(ring, H, matDprWhite, matRoofDark, fid, 1.15, 1.55, 0.0);
    /* Skylight atrium kaca & dek rooftop kayu bersih 100% di dalam tapak melengkung SPARK (ZERO overflow ke danau!) */
    const uM = (o.u0 + o.u1) * 0.5, vM = (o.v0 + o.v1) * 0.5;
    for (const [du, dv, dL, dW] of [[-78, 3.0, 34, 14], [-22, 0.0, 36, 15], [22, 6.0, 26, 11]]) {
      LMK.put(woodLM,       box(f, uM + du, vM + dv, ry, dL, 0.36, dW), fid);
      LMK.put(matCyanGlass, box(f, uM + du, vM + dv, ry + 0.36, dL * 0.62, 1.85, dW * 0.58), fid);
      LMK.put(matDprWhite,  box(f, uM + du, vM + dv, ry + 2.20, dL * 0.65, 0.38, dW * 0.62), fid);
    }
    /* PROMENADE KAYU JATI & AMFITEATER BATU DI TEPI DANAU SENAYAN (-v = UTARA MENGHADAP DANAU & PULAU SATU!) */
    LMK.put(woodLM,      box(f, uM - 34, vM - 34, 0.08, 128, 0.52, 10.5), fid);
    LMK.put(stoneLM,     box(f, uM - 34, vM - 28.2, 0.14, 118, 0.95, 3.6), fid);
    LMK.put(matDprWhite, box(f, uM - 34, vM - 26.8, 0.90, 110, 0.72, 2.4), fid);
    /* Deretan payung kafe & lampu bollard hangat sepanjang tepi Danau Senayan */
    for (let du = -86; du <= 18; du += 13) {
      const [px, pz] = f.P(uM + du, vM - 35.5);
      LMK.put(matGbkSteel,   cyl(px, pz, 0.55, 2.7, 0.09, 0.07, 6), fid);
      LMK.put(matWhiteClean, cyl(px, pz, 3.10, 0.55, 2.1, 0.22, 8), fid);
      LMK.put(matWarmAmber,  new THREE.SphereGeometry(0.24, 6, 5).translate(...(() => { const p = f.P(uM + du + 6.5, vM - 38.6); return [p[0], 1.35, p[1]]; })()), fid);
    }
    /* SKYWALK KACA MELENGKUNG IKONIK SPARK MENJOROK KE ATAS AIR DANAU SENAYAN (-v, teluk barat Pulau Satu!) */
    const swU0 = uM - 52, swV0 = vM - 22, swR = 26, segs = 32;
    const posDeck = [], posGlass = [], idx = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      /* Lengkung penuh menjorok ke -v (atas permukaan Danau Senayan!) dengan sudut -0.10*PI .. -0.90*PI */
      const a = Math.PI + (-0.06 + t * 1.12) * Math.PI;
      const ca = Math.cos(a), sa = Math.sin(a); // sa <= 0 => menjorok ke -v (danau!)
      const [ox, oz] = f.P(swU0 + ca * (swR + 2.5), swV0 + sa * (swR + 2.5));
      const [ix, iz] = f.P(swU0 + ca * (swR - 2.5), swV0 + sa * (swR - 2.5));
      posDeck.push(ox, 19.65, oz, ix, 19.65, iz, ox, 18.85, oz, ix, 18.85, iz);
      posGlass.push(ox, 20.95, oz, ix, 20.95, iz, ox, 19.68, oz, ix, 19.68, iz);
      /* 4 Pilar V-strut ramping menancap bersih ke dasar Danau Senayan + pita lampu LED bawah dek! */
      if (i === 7 || i === 14 || i === 20 || i === 26) {
        const mx = (ox + ix) * 0.5, mz = (oz + iz) * 0.5;
        LMK.put(matWhiteClean, cyl(mx, mz, -0.35, 19.3, 0.72, 0.50, 10), fid);
        LMK.put(matGbkSteel,   cyl(mx, mz, -0.35, 2.2,  1.45, 1.10, 12), fid);
      }
      if (i % 4 === 2) {
        LMK.put(matWarmAmber, new THREE.SphereGeometry(0.28, 6, 5).translate((ox + ix) * 0.5, 18.68, (oz + iz) * 0.5), fid);
      }
    }
    for (let i = 0; i < segs; i++) {
      const a = i * 4, b = (i + 1) * 4;
      idx.push(a, b, b + 1, a, b + 1, a + 1);
      idx.push(a + 2, b + 3, b + 2, a + 2, a + 3, b + 3);
      idx.push(a, a + 2, b + 2, a, b + 2, b);
      idx.push(a + 1, b + 3, a + 3, a + 1, b + 1, b + 3);
    }
    const gSw = new THREE.BufferGeometry();
    gSw.setAttribute('position', new THREE.Float32BufferAttribute(posDeck, 3));
    gSw.setIndex(idx); gSw.computeVertexNormals();
    LMK.put(matWhiteClean, gSw.toNonIndexed(), fid);
    const gSwGl = new THREE.BufferGeometry();
    gSwGl.setAttribute('position', new THREE.Float32BufferAttribute(posGlass, 3));
    gSwGl.setIndex(idx); gSwGl.computeVertexNormals();
    LMK.put(matCyanGlass, gSwGl.toNonIndexed(), fid);
    /* Air mancur menari terapung di teluk Danau Senayan tepat di depan Skywalk SPARK (nozzle baja gelap rapi, ZERO piringan biru!) */
    const [lfx, lfz] = f.P(swU0, swV0 - swR - 22);
    LMK.put(matGbkSteel, new THREE.TorusGeometry(2.6, 0.24, 6, 20).rotateX(Math.PI * 0.5).translate(lfx, 0.14, lfz), fid);
    (ctx.state.JAKSEL_FOUNTAINS ||= []).push([lfx, lfz, 11.0, 420, 0.44]);
    /* Logo resmi SPARK menempel rapat di fasad jalan selatan (+v -> Jl. Gerbang Pemuda!) */
    mountLogoFlushOnRing(ctx, safeInset(ring, 0.12), cx, cz, 0, 1, 15.6, 20, 5.2, logoSpark, {
      backing: { mat: matRoofDark, depth: 0.45, fid }, label: 'Senayan Park SPARK',
    });
  });

  /* THE DOME — SENAYAN PARK PULAU SATU (w1396235455 — 29 m iconic white-ribbed circular geodesic lakeside pavilion!) */
  addDet('w1396235455', ({ fid, cx, cz }) => {
    const R = 14.5;
    LMK.put(woodLM,        cyl(cx, cz, 0.04, 0.42, R + 3.8, R + 3.4, 32), fid);
    LMK.put(matDprWhite,   cyl(cx, cz, 0.46, 0.65, R + 0.6, R + 0.4, 32), fid);
    LMK.put(matCyanGlass,  cyl(cx, cz, 1.10, 5.20, R - 0.4, R - 0.4, 32), fid);
    LMK.put(matWhiteClean, cyl(cx, cz, 6.20, 0.85, R + 1.2, R + 1.0, 32), fid);
    /* Kubah geodesic putih mulus + 16 rusuk baja meridian + lentera puncak bercahaya malam */
    const gD = new THREE.SphereGeometry(R * 0.98, 32, 14, 0, Math.PI * 2, 0, Math.PI * 0.45);
    gD.scale(1, 0.48, 1); gD.translate(cx, 6.8, cz);
    LMK.put(matGbkRoof, gD, fid);
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const pts = [];
      for (let j = 0; j <= 8; j++) {
        const th = (j / 8) * Math.PI * 0.44;
        pts.push(new THREE.Vector3(cx + Math.cos(a) * Math.cos(th) * (R * 0.99), 6.8 + Math.sin(th) * R * 0.48 + 0.14, cz + Math.sin(a) * Math.cos(th) * (R * 0.99)));
      }
      LMK.put(matWhiteClean, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.16, 5), fid);
    }
    LMK.put(matWarmAmber, cyl(cx, cz, 13.1, 0.75, 2.8, 2.4, 16), fid);
    LMK.put(matWhiteClean, cyl(cx, cz, 13.8, 0.42, 3.0, 1.2, 16), fid);
  });

  /* Paviliun Kuliner Timur SPARK (w1500056850) & Paviliun Gerbang Selatan (w1487319441) */
  for (const [id, H] of [['w1500056850', 9.5], ['w1487319441', 11.2]]) {
    addDet(id, ({ fid, ring }) => {
      LMK.put(matDprWhite, ext([safeInset(ring, 0.15)], -0.15, 2.2), fid);
      LMK.put(matGbkGlass, ext([safeInset(ring, 0.85)], 2.2, H - 1.5), fid);
      LMK.put(woodLM,      ext([safeInset(ring, 0.35)], H - 2.1, H - 1.35), fid);
      putCleanRoof(ring, H, matDprWhite, matRoofDark, fid, 0.85, 1.15, 0.0);
    });
  }

  /* HOTEL MULIA SENAYAN (w119919347 — 152 m, iconic white sailboat-fin crown from dpr_wiki.jpg & indonesia_arena.jpg!) */
  addDet('w119919347', ({ fid, cx, cz, ring, f, o }) => {
    const H = 152;
    const podR = scaleR(ring, 0.98), twR = scaleR(ring, 0.88);
    LMK.put(matDprWhite,   ext([podR], 0, 16.0), fid);
    LMK.put(matMuliaGlass, ext([twR], 16.0, H - 6.0), fid);
    /* Pita spandrel putih horizontal berirama khas Hotel Mulia */
    for (let y = 20.0; y <= H - 8.0; y += 7.5) {
      LMK.put(matDprWhite, ext([scaleR(ring, 0.90)], y, y + 1.0), fid);
    }
    LMK.put(matDprWhite, ext([scaleR(ring, 0.91)], H - 6.0, H), fid);
    LMK.put(matRoofDark, ext([scaleR(ring, 0.80)], H, H + 1.6), fid);
    /* MAHKOTA SIRIP LAYAR PUTIH LENGKUNG IKONIK HOTEL MULIA (bukan atap neon datar!) */
    const finL = Math.min(62, Math.max(38, o.L * 0.42)), finW = Math.min(24, Math.max(16, o.W * 0.34));
    const finSeg = 14, fPos = [], fIdx = [];
    for (let i = 0; i <= finSeg; i++) {
      const t = i / finSeg;
      const u = (t - 0.5) * finL;
      const yT = H + 2.0 + Math.pow(t, 0.65) * 19.5 * (1.0 - Math.max(0, t - 0.85) * 1.4);
      const [ax, az] = f.P(u, -finW * 0.5), [bx, bz] = f.P(u, +finW * 0.5);
      fPos.push(ax, yT, az, bx, yT, bz, ax, H, az, bx, H, bz);
    }
    for (let i = 0; i < finSeg; i++) {
      const a = i * 4, b = (i + 1) * 4;
      fIdx.push(a, b, b + 1, a, b + 1, a + 1);
      fIdx.push(a, a + 2, b + 2, a, b + 2, b);
      fIdx.push(a + 1, b + 3, a + 3, a + 1, b + 1, b + 3);
    }
    const gFin = new THREE.BufferGeometry();
    gFin.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
    gFin.setIndex(fIdx); gFin.computeVertexNormals();
    LMK.put(matDprWhite, gFin.toNonIndexed(), fid);
    /* Logo resmi Mulia menempel rapat di mahkota & podium */
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.91), cx, cz, 1, 0, H - 3.0, 22, 9.2, logoMulia, {
      backing: { mat: matDprWhite, depth: 0.45, fid }, label: 'Hotel Mulia Crown',
    });
  });

  /* =========================================================================
     FAIRMONT JAKARTA (r14717268 & r14717269 — Kajima Design & Anggara Architeam, 32 lantai, 128 m):
     - FIX KRITIS GEOMETRI: Pisahkan podium 4 lantai (14 m) ke tapak inti `podRing` (x:-3200.5..-3120, z:4195.5..4311)
       sehingga ke-3 porte-cochère (Barat r14717269 + Ballroom Utara + Ballroom Selatan) tampil sebagai
       kanopi kolom terbuka 6.8 m yang elegan — BUKAN tertelan dinding pejal 14 m!
     - Menara 32 lantai berfasad GRID BETON PRACETAK KAJIMA minimalis (pilaster vertikal rapat + balok lantai
       setiap 3.5 m + kaca perunggu reses + mahkota kisi K22 Sky Bar + logo skrip resmi `Fairmont`!)
     - Taman Podium Lantai 4 + kolam renang resor 25 m + kolam anak + cabana kayu jati + pepohonan organik!
     ========================================================================= */
  addDet('r14717268', ({ fid }) => {
    const H = 128.0, podH = 14.0;
    /* 1) PODIUM INTI 4 LANTAI (100% akurat sesuai sudut chamfer OSM r14717268, bebas menelan porte-cochère!) */
    const podRing = orient([[
      [-3200.5, 4205.5], [-3197.0, 4205.5], [-3197.0, 4200.0], [-3192.0, 4200.0], [-3192.0, 4195.5],
      [-3123.5, 4195.5], [-3123.5, 4200.0], [-3120.0, 4200.5], [-3120.0, 4301.0], [-3123.0, 4306.5],
      [-3123.0, 4311.0], [-3191.5, 4311.0], [-3191.5, 4307.5], [-3197.0, 4307.5], [-3197.0, 4301.5],
      [-3200.5, 4301.5],
    ]])[0];
    LMK.put(matAndesite,      ext([safeInset(podRing, 0.05)], -0.15, 1.05), fid);
    /* Kaca arsitektur perunggu gelap reses nyata (NOL pita kuning flat siang hari!) + balok batu kapur & pilaster travertin */
    LMK.put(matFairGlass,     ext([safeInset(podRing, 0.56)], 1.05, podH - 0.85), fid);
    LMK.put(matFairPodium,    ext([safeInset(podRing, 0.12)], 1.05, 1.75), fid);
    LMK.put(matFairLimestone, ext([safeInset(podRing, 0.10)], 6.85, 7.95), fid);
    LMK.put(matFairBronze,    ext([safeInset(podRing, 0.06)], 7.95, 8.35), fid);
    LMK.put(matFairLimestone, ext([safeInset(podRing, 0.10)], 12.45, podH - 0.45), fid);
    /* Pilaster batu granit vertikal keliling podium 4 lantai */
    for (const e of edges(podRing, 14)) {
      const nP = Math.max(4, Math.floor(e.l / 5.8));
      for (let k = 1; k < nP; k++) {
        LMK.put(matFairLimestone, box(e.fr, (k / nP) * e.l, -0.26, 1.0, 0.68, podH - 1.4, 0.72), fid);
      }
    }
    const ryPod = putCleanRoof(podRing, podH, matFairLimestone, matPsRoofSand, fid, 1.05, 1.35, 0.0);

    /* 1B) KANOPI BALLROOM UTARA (z:4180.5..4195.5) & BALLROOM/SKY SUITES SELATAN (z:4311..4327) — 6.8 m TERBUKA! */
    for (const [czB, signZ] of [[4188.0, -1], [4319.0, 1]]) {
      const fBal = frame(-3157.5, czB, 0);
      LMK.put(stoneLM,          box(fBal, 0, 0, 0.06, 26.2, 0.14, 15.8), fid);
      /* Foyer kaca ballroom reses gelap mewah di dinding podium */
      LMK.put(matFairGlass,     box(fBal, 0, -signZ * 6.4, 0.20, 17.5, 6.2, 2.2), fid);
      /* Pelat kanopi batu kapur + lis perunggu + plafon kayu bercahaya hangat + skylight kaca */
      LMK.put(matFairLimestone, box(fBal, 0, 0, 6.25, 25.6, 1.05, 14.8), fid);
      LMK.put(matFairBronze,    box(fBal, 0, 0, 6.18, 25.9, 0.24, 15.1), fid);
      LMK.put(matWarmAmber,     box(fBal, 0, 0, 6.08, 21.0, 0.14, 11.4), fid);
      LMK.put(matCyanGlass,     box(fBal, 0, 0, 7.30, 16.5, 0.36, 9.2), fid);
      for (const dx of [-10.8, -3.8, 3.8, 10.8]) {
        LMK.put(matFairLimestone, box(fBal, dx, signZ * 5.8, 0.18, 0.92, 6.1, 0.92), fid);
        LMK.put(matFairBronze,    box(fBal, dx, signZ * 5.8, 0.18, 1.04, 0.65, 1.04), fid);
      }
    }

    /* 2) TAMAN PODIUM LANTAI 4 & KOLAM RENANG RESOR FAIRMONT JAKARTA (100% bersih di dalam podRing!) */
    const fPod = frame(-3159.5, 4253.5, 0);
    LMK.put(matGbkTurf,   ext([safeInset(podRing, 2.2)], ryPod - 0.02, ryPod + 0.16), fid);
    /* Jalur batu travertin simetris & pagar boxwood teratur */
    LMK.put(matPsRoofSand, box(fPod, 0, -40.5, ryPod + 0.16, 66.0, 0.10, 3.6), fid);
    LMK.put(matPsRoofSand, box(fPod, 0,  40.5, ryPod + 0.16, 66.0, 0.10, 3.6), fid);
    LMK.put(matPsRoofSand, box(fPod, -29.5, 0, ryPod + 0.16, 3.4, 0.10, 94.0), fid);
    LMK.put(matPsRoofSand, box(fPod,  29.5, 0, ryPod + 0.16, 3.4, 0.10, 94.0), fid);
    for (const dz of [-48.2, -32.8, 32.8, 48.2]) {
      LMK.put(matHedgeGrn, box(fPod, 0, dz, ryPod + 0.18, 64.0, 0.88, 1.5), fid);
    }
    for (const dx of [-33.5, 33.5]) {
      LMK.put(matHedgeGrn, box(fPod, dx, 0, ryPod + 0.18, 1.5, 0.88, 94.0), fid);
    }
    /* Pohon kamboja / taman podium berbatang & bertajuk berlapis (bukan bola polos melayang!) */
    const putPodTree = (dx, dz, scl = 1.0) => {
      const [tx, tz] = fPod.P(dx, dz);
      LMK.put(woodLM,   cyl(tx, tz, ryPod + 0.16, 2.3 * scl, 0.24 * scl, 0.16 * scl, 6), fid);
      LMK.put(matLeafD, new THREE.DodecahedronGeometry(1.95 * scl, 1).scale(1.18, 0.56, 1.12).translate(tx, ryPod + 2.55 * scl, tz), fid);
      LMK.put(matLeafL, new THREE.DodecahedronGeometry(1.35 * scl, 1).scale(1.15, 0.52, 1.05).translate(tx + 0.65 * scl, ryPod + 3.05 * scl, tz - 0.45 * scl), fid);
    };
    for (let dz = -44; dz <= 44; dz += 14.5) {
      putPodTree(-31.2, dz, 0.95);
      if (dz < 10) putPodTree(31.2, dz, 0.95);
    }
    for (let dx = -20; dx <= 20; dx += 13.5) {
      putPodTree(dx, -44.8, 0.92);
      if (dx < 2) putPodTree(dx, 44.8, 0.92);
    }
    /* Kolam Renang Resor 25 m + Kolam Anak + Dek Kayu Jati + 2 Cabana + Payung di Sayap SE Podium */
    LMK.put(woodLM,        box(fPod, 16.5, 38.0, ryPod + 0.18, 28.0, 0.24, 22.0), fid);
    LMK.put(matFairPodium, box(fPod, 16.5, 38.0, ryPod + 0.36, 24.4, 0.16, 10.6), fid);
    LMK.put(matPoolBlu,    box(fPod, 16.5, 38.0, ryPod + 0.44, 22.8, 0.14, 8.8), fid);
    /* Kolam anak bundar + 2 cabana kayu tepi kolam + 5 payung resor putih */
    LMK.put(matFairPodium, cyl(-3159.5 + 24.5, 4253.5 + 29.8, ryPod + 0.36, 0.16, 3.6, 3.6, 18), fid);
    LMK.put(matPoolBlu,    cyl(-3159.5 + 24.5, 4253.5 + 29.8, ryPod + 0.44, 0.14, 3.0, 3.0, 18), fid);
    for (const du of [7.5, 16.5]) {
      LMK.put(woodLM,      box(fPod, du, 45.8, ryPod + 0.42, 4.6, 0.18, 3.2), fid);
      LMK.put(matDprWhite, box(fPod, du, 45.8, ryPod + 3.05, 4.8, 0.22, 3.4), fid);
      for (const cu of [-2.1, 2.1]) for (const cv of [-1.4, 1.4]) LMK.put(woodLM, box(fPod, du + cu, 45.8 + cv, ryPod + 0.55, 0.16, 2.5, 0.16), fid);
    }
    for (const du of [6.8, 11.4, 16.0, 20.6, 25.2]) {
      const [ux, uz] = fPod.P(du, 31.2);
      LMK.put(matFairBronze, cyl(ux, uz, ryPod + 0.42, 2.25, 0.06, 0.06, 6), fid);
      LMK.put(matDprWhite,   new THREE.ConeGeometry(1.55, 0.48, 8).translate(ux, ryPod + 2.75, uz), fid);
    }
    /* Kolam refleksi simetris tenang di sisi taman utara podium */
    LMK.put(matFairPodium, box(fPod, 0, -40.5, ryPod + 0.22, 24.0, 0.24, 6.2), fid);
    LMK.put(matPoolBlu,    box(fPod, 0, -40.5, ryPod + 0.38, 22.4, 0.14, 4.8), fid);

    /* 3) MENARA 32 LANTAI FAIRMONT JAKARTA — GRID BETON PRACETAK KAJIMA MINIMALIS (40.5 x 54.0 m, h = 128 m) */
    const tCx = -3159.5, tCz = 4253.5, tW = 40.5, tD = 54.0;
    const fTw = frame(tCx, tCz, 0);
    const tRing = orient([[
      [tCx - tW * 0.5, tCz - tD * 0.5], [tCx + tW * 0.5, tCz - tD * 0.5],
      [tCx + tW * 0.5, tCz + tD * 0.5], [tCx - tW * 0.5, tCz + tD * 0.5],
    ]])[0];
    /* Base transisi Peacock Lounge / Spectrum (14..22.5 m) */
    LMK.put(matFairLimestone, box(fTw, 0, 0, podH, tW + 3.2, 8.5, tD + 3.2), fid);
    LMK.put(matFairGlass,     box(fTw, 0, 0, podH + 1.2, tW + 3.6, 5.8, tD - 4.4), fid);
    LMK.put(matFairGlass,     box(fTw, 0, 0, podH + 1.2, tW - 4.4, 5.8, tD + 3.6), fid);
    LMK.put(matFairBronze,    box(fTw, 0, 0, 22.1, tW + 3.5, 0.45, tD + 3.5), fid);

    /* Inti Kaca Perunggu-Abu Menara Utama (22.5..118.5 m) */
    LMK.put(matFairGlass, box(fTw, 0, 0, 22.5, tW - 0.6, 96.0, tD - 0.6), fid);
    /* GRID ORTOGONAL BETON PRACETAK KAJIMA: balok spandrel lantai tiap 3.55 m (irama asli 32 lantai!) */
    for (let y = 25.5; y <= 117.5; y += 3.55) {
      const isMech = Math.abs(y - 68.1) < 1.8;
      LMK.put(isMech ? matFairBronze : matFairLimestone, box(fTw, 0, 0, y, tW + 0.72, isMech ? 1.45 : 0.72, tD + 0.72), fid);
    }
    /* Pilaster vertikal rapat khas Fairmont (7 bay sepanjang W/E 54 m, 5 bay sepanjang N/S 40.5 m + sudut kokoh!) */
    const xBays = [-tW * 0.5, -tW * 0.30, -tW * 0.10, tW * 0.10, tW * 0.30, tW * 0.5];
    const zBays = [-tD * 0.5, -tD * 0.34, -tD * 0.17, 0, tD * 0.17, tD * 0.34, tD * 0.5];
    for (const sx of xBays) {
      const isCorner = Math.abs(Math.abs(sx) - tW * 0.5) < 0.2;
      for (const sz of [-tD * 0.5, tD * 0.5]) {
        LMK.put(matFairLimestone, box(fTw, sx, sz, 22.5, isCorner ? 2.4 : 0.92, 96.5, isCorner ? 1.8 : 1.05), fid);
      }
    }
    for (const sz of zBays) {
      const isCorner = Math.abs(Math.abs(sz) - tD * 0.5) < 0.2;
      for (const sx of [-tW * 0.5, tW * 0.5]) {
        LMK.put(matFairLimestone, box(fTw, sx, sz, 22.5, isCorner ? 1.8 : 1.05, 96.5, isCorner ? 2.4 : 0.92), fid);
      }
    }
    /* Mahkota Penthouse & K22 Sky Bar (118.5..128.5 m): kisi vertikal elegan + bingkai perunggu halus (NOL pita neon norak!) */
    LMK.put(matFairLimestone, box(fTw, 0, 0, 118.5, tW + 0.5, 2.2, tD + 0.5), fid);
    LMK.put(matFairGlass,     box(fTw, 0, 0, 120.7, tW - 2.0, 5.8, tD - 2.0), fid);
    LMK.put(matFairLimestone, hollowRim(tRing, 125.6, H + 1.8, 1.01, 0.91), fid);
    LMK.put(matFairBronze,    hollowRim(tRing, 127.6, H + 2.35, 1.015, 0.945), fid);
    LMK.put(matRoofDark,      box(fTw, 0, 0, H - 0.6, tW - 4.4, 1.4, tD - 4.4), fid);
    /* Unit mekanikal & chiller rapi tersembunyi di dalam parapet atap */
    LMK.put(matFairPodium,    box(fTw, 0, -6.0, H + 0.6, 16.0, 2.4, 12.0), fid);
    LMK.put(matFairBronze,    box(fTw, 0,  9.0, H + 0.6, 12.0, 1.8, 8.0), fid);
    /* Logo Skrip Resmi `Fairmont JAKARTA` menonjol bersih DI LUAR pilaster sudut pada 3 sisi mahkota utama! */
    mountLogoOnFrame(ctx, fTw, -tW * 0.5 - 1.15, 0, H - 1.2, 24.5, 6.4, -Math.PI * 0.5, logoFairmont, {
      mat: matFairBronze, depth: 0.48, fid, label: 'Fairmont Jakarta West Crown',
    });
    mountLogoOnFrame(ctx, fTw, 0, -tD * 0.5 - 1.15, H - 1.2, 22.0, 5.8, Math.PI, logoFairmont, {
      mat: matFairBronze, depth: 0.48, fid, label: 'Fairmont Jakarta North Crown',
    });
    mountLogoOnFrame(ctx, fTw, 0,  tD * 0.5 + 1.15, H - 1.2, 22.0, 5.8, 0, logoFairmont, {
      mat: matFairBronze, depth: 0.48, fid, label: 'Fairmont Jakarta South Crown',
    });
  });

  /* FAIRMONT JAKARTA WEST LOBBY PORTE-COCHÈRE (r14717269 — x:-3222..-3200.5, z:4241..4266)
     + MEDIAN ARRIVAL ISLAND (x:-3228.0 — 100% BEBAS Jl. Asia Afrika x=-3235 & Driveway w167044074 x=-3219.5!) */
  addDet('r14717269', ({ fid }) => {
    const fPc = frame(-3211.2, 4253.5, 0);
    /* Apron batu granit drop-off + lobi kaca double-height mewah di dinding timur x = -3200.5 */
    LMK.put(stoneLM,          box(fPc, 0, 0, 0.06, 22.8, 0.14, 30.0), fid);
    LMK.put(matFairGlass,     box(fPc, 10.2, 0, 0.20, 1.8, 6.4, 17.5), fid);
    /* Kanopi Porte-Cochère terbuka 7.0 m + plafon kayu coffered bercahaya hangat + skylight kaca + fasia perunggu penuh! */
    LMK.put(matFairLimestone, box(fPc, 0, 0, 6.45, 21.2, 1.45, 24.8), fid);
    LMK.put(matFairBronze,    box(fPc, -10.75, 0, 6.42, 0.45, 1.52, 25.0), fid);
    LMK.put(matFairBronze,    box(fPc, 0, 0, 6.36, 21.6, 0.22, 25.2), fid);
    LMK.put(woodLM,           box(fPc, 0, 0, 6.30, 19.4, 0.16, 22.4), fid);
    LMK.put(matWarmAmber,     box(fPc, 0, 0, 6.20, 16.5, 0.12, 18.8), fid);
    LMK.put(matCyanGlass,     box(fPc, 0, 0, 7.90, 14.5, 0.42, 16.5), fid);
    /* 6 Kolom persegi berlapis batu granit & lis perunggu (menjaga lebar jalur driveway w167044074 di x = -3219.5!) */
    for (const dx of [-9.4, 0.8, 9.4]) {
      for (const dz of [-10.8, 10.8]) {
        LMK.put(matFairLimestone, box(fPc, dx, dz, 0.18, 1.05, 6.3, 1.05), fid);
        LMK.put(matFairBronze,    box(fPc, dx, dz, 0.18, 1.18, 0.72, 1.18), fid);
      }
    }
    /* Logo Skrip Resmi `Fairmont JAKARTA` menonjol tegas di fasia perunggu barat Porte-Cochère! */
    mountLogoOnFrame(ctx, fPc, -11.30, 0, 7.35, 13.8, 3.10, -Math.PI * 0.5, logoFairmont, {
      mat: matFairBronze, depth: 0.34, fid, label: 'Fairmont Porte-Cochere West',
    });
    /* Booth Valet & Bell Desk rapi di sudut tenggara kanopi + 3 sedan mewah hitam/perak antre drop-off */
    LMK.put(matFairBronze,    box(fPc, 7.2, 9.2, 0.20, 2.2, 2.4, 1.6), fid);
    LMK.put(matWarmAmber,     box(fPc, 7.2, 9.2, 2.55, 2.3, 0.14, 1.7), fid);
    for (const [vz, cm] of [[-4.8, matCarLuxDark], [1.4, matCarSilver], [7.6, matCarLuxDark]]) {
      const fCar = frame(-3215.2, 4253.5 + vz, Math.PI * 0.5);
      LMK.put(cm,           box(fCar, 0, 0, 0.30, 4.65, 0.82, 1.88), fid);
      LMK.put(matFairGlass, box(fCar, -0.25, 0, 1.05, 2.55, 0.62, 1.64), fid);
      LMK.put(matWarmAmber, box(fCar, 2.30, 0, 0.62, 0.08, 0.18, 1.48), fid);
    }
    /* PULAU ARRIVAL MEDIAN DI ANTARA JL. ASIA AFRIKA (x=-3235) & DRIVEWAY FAIRMONT (x=-3219.5):
       Terkunci presisi di x = -3228.0 (lebar 3.2 m -> x=-3229.6..-3226.4 -> ZERO tabrak jalan!) */
    const fIsl = frame(-3228.0, 4253.5, 0);
    LMK.put(matFairPodium, box(fIsl, 0, 0, 0.08, 3.4, 0.42, 72.0), fid);
    LMK.put(matHedgeGrn,   box(fIsl, 0, -21.0, 0.46, 2.2, 0.62, 24.0), fid);
    LMK.put(matHedgeGrn,   box(fIsl, 0,  21.0, 0.46, 2.2, 0.62, 24.0), fid);
    /* Kolam air mancur refleksi ramping + 3 tiang bendera seremonial (Merah Putih + Fairmont + ASEAN) di depan lobi! */
    LMK.put(matFairLimestone, box(fIsl, 0, 0, 0.44, 2.8, 0.36, 13.5), fid);
    LMK.put(matPoolBlu,       box(fIsl, 0, 0, 0.68, 2.1, 0.16, 11.8), fid);
    for (const [fz, fc1, fc2] of [[-4.2, matGbkSeatR, matWhiteClean], [0.0, matFairBronze, matFairLimestone], [4.2, matTvriNavy, matWarmAmber]]) {
      LMK.put(spireM, cyl(-3228.0, 4253.5 + fz, 0.72, 11.5, 0.09, 0.04, 6), fid);
      LMK.put(fc1,    box(frame(-3227.1, 4253.5 + fz, 0.25), 0, 0, 11.0, 1.85, 0.55, 0.06), fid);
      LMK.put(fc2,    box(frame(-3227.1, 4253.5 + fz, 0.25), 0, 0, 10.45, 1.85, 0.55, 0.06), fid);
    }
    /* Monumen Batu `FAIRMONT JAKARTA` bercahaya di pintu masuk utara Jl. Asia Afrika (-3228.0, 4216.0) */
    const fMon = frame(-3228.0, 4216.0, 0);
    LMK.put(matAndesite,      box(fMon, 0, 0, 0.08, 1.6, 0.45, 7.6), fid);
    LMK.put(matFairLimestone, box(fMon, 0, 0, 0.52, 0.95, 2.65, 6.8), fid);
    LMK.put(matFairBronze,    box(fMon, 0, 0, 3.16, 1.05, 0.16, 7.0), fid);
    mountLogoOnFrame(ctx, fMon, -0.54, 0, 1.95, 6.2, 1.72, -Math.PI * 0.5, logoFairmontLight, {
      mat: matFairBronze, depth: 0.14, fid, label: 'Fairmont Asia Afrika Monolith',
    });
  });

  /* =========================================================================
     SHARED NON-PRIMITIVE SENAYAN ARCHITECTURAL GEOMETRY BUILDERS
     - Swept continuous curved promenade canopy (`CatmullRomCurve3` ribbon)
     - True carved circular-oculus valet canopy (`THREE.Shape` + hole)
     - Smooth curved quarter-arc sail parapet crown (`quadraticCurveTo` extrude)
     - Sculpted `LatheGeometry` parabolic satellite dish + tripod feed horn
     ========================================================================= */
  const putSweptCanopyStrip = (ctrlPts, width, yBase, thick, matSoffit, matGlass, matGlow, fid) => {
    const curve = new THREE.CatmullRomCurve3(ctrlPts.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const segs = 28;
    const pts = curve.getPoints(segs);
    const norms = [];
    for (let i = 0; i <= segs; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[Math.min(segs, i + 1)];
      const dx = p1.x - p0.x, dz = p1.z - p0.z;
      const L = Math.hypot(dx, dz) || 1;
      // Outward East normal (+X) for curve running North->South (+Z)
      norms.push([dz / L, -dx / L]);
    }
    const buildRibbon = (w0, w1, y0, y1, mat) => {
      const pos = [], idx = [];
      for (let i = 0; i <= segs; i++) {
        const px = pts[i].x, pz = pts[i].z;
        const [nx, nz] = norms[i];
        const ix = px + nx * w0, iz = pz + nz * w0;
        const ox = px + nx * w1, oz = pz + nz * w1;
        pos.push(ix, y1, iz, ox, y1, oz, ix, y0, iz, ox, y0, oz);
      }
      for (let i = 0; i < segs; i++) {
        const a = i * 4, b = (i + 1) * 4;
        // Top, bottom, outer lip, inner edge
        idx.push(a, b, b + 1, a, b + 1, a + 1);
        idx.push(a + 2, b + 3, b + 2, a + 2, a + 3, b + 3);
        idx.push(a + 1, b + 1, b + 3, a + 1, b + 3, a + 3);
        idx.push(a, a + 2, b + 2, a, b + 2, b);
      }
      // Cap both ends cleanly
      const e0 = 0, e1 = segs * 4;
      idx.push(e0, e0 + 1, e0 + 3, e0, e0 + 3, e0 + 2);
      idx.push(e1, e1 + 3, e1 + 1, e1, e1 + 2, e1 + 3);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      LMK.put(mat, g.toNonIndexed(), fid);
    };
    buildRibbon(-0.35, width, yBase, yBase + thick, matSoffit);
    buildRibbon(0.25, width - 0.35, yBase + thick, yBase + thick + 0.14, matGlass);
    buildRibbon(0.95, width - 1.35, yBase - 0.10, yBase + 0.02, matGlow);
    return { pts, norms };
  };

  const putOculusCanopy = (ring, ySlab, slabThick, oCx, oCz, oR, matWhite, matGlass, matGlow, matCol, fid) => {
    const pts2d = ring.map(([x, z]) => new THREE.Vector2(x, -z));
    if (THREE.ShapeUtils.isClockWise(pts2d)) pts2d.reverse();
    const sh = new THREE.Shape(pts2d);
    const hole = new THREE.Path();
    hole.absarc(oCx, -oCz, oR, 0, Math.PI * 2, true);
    sh.holes.push(hole);
    const gSlab = new THREE.ExtrudeGeometry(sh, { depth: slabThick, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 1, curveSegments: 18 });
    gSlab.rotateX(-Math.PI * 0.5);
    gSlab.translate(0, ySlab, 0);
    gSlab.computeVertexNormals();
    LMK.put(matWhite, gSlab, fid);

    // Sculpted circular oculus collar + recessed skylight glass dome + radial glazing ribs + warm cove light!
    LMK.put(matWhite, new THREE.TorusGeometry(oR + 0.16, 0.24, 8, 28).rotateX(Math.PI * 0.5).translate(oCx, ySlab + slabThick * 0.65, oCz), fid);
    LMK.put(matGlow,  new THREE.TorusGeometry(oR + 0.04, 0.11, 6, 24).rotateX(Math.PI * 0.5).translate(oCx, ySlab + 0.04, oCz), fid);
    const gDome = new THREE.SphereGeometry(oR - 0.08, 22, 8, 0, Math.PI * 2, 0, Math.PI * 0.42);
    gDome.scale(1, 0.32, 1);
    gDome.translate(oCx, ySlab + slabThick * 0.45, oCz);
    LMK.put(matGlass, gDome.toNonIndexed(), fid);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      LMK.put(matCol, strutBetween(
        new THREE.Vector3(oCx + Math.cos(a) * (oR - 0.12), ySlab + slabThick * 0.60, oCz + Math.sin(a) * (oR - 0.12)),
        new THREE.Vector3(oCx, ySlab + slabThick * 0.45 + (oR - 0.08) * 0.31, oCz),
        0.09, 0.09
      ), fid);
    }
  };

  const putQuarterArcSailCrown = (ring, H, sailH, matWall, matGlass, matGlow, fid, overrideBnd = null, openWestFrac = 0) => {
    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    if (overrideBnd) {
      ({ minX, maxX, minZ, maxZ } = overrideBnd);
    } else {
      for (const [x, z] of ring) {
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      }
    }
    const lenX = Math.max(12, maxX - minX - 1.2);
    const widZ = Math.max(10, maxZ - minZ - 1.2);
    const x0 = minX + 0.6, x1 = maxX - 0.6;
    const zMid = (minZ + maxZ) * 0.5;
    // Smooth curved quarter-arc sail silhouette (ZERO stepped staircase boxes!)
    const mkSail = (thickZ, yBot, topH, insetW = 0, insetE = 0) => {
      const L = Math.max(6, lenX - insetW - insetE);
      const s = new THREE.Shape();
      s.moveTo(0, 0);
      s.lineTo(L, 0);
      s.lineTo(L, topH);
      s.quadraticCurveTo(L * 0.42, topH * 0.96, 0, topH * 0.14);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: thickZ, bevelEnabled: false, curveSegments: 16 });
      g.translate(x0 + insetW, yBot, -thickZ * 0.5);
      g.computeVertexNormals();
      return g;
    };
    // North & South sculpted curved sail parapet walls flush with tower footprint
    for (const sz of [minZ + 1.05, maxZ - 1.05]) {
      const gW = mkSail(1.15, H - 1.2, sailH + 1.2, 0.15, 0.15);
      gW.translate(0, 0, sz);
      LMK.put(matWall, gW, fid);
    }
    // Recessed glazed mechanical crown penthouse: when openWestFrac > 0 (SCTV broadcast deck!),
    // confine penthouse to the East crown prow so West roof terrace stays open-air for parabolic satellite dishes!
    const glInsetW = openWestFrac > 0 ? lenX * openWestFrac : 1.4;
    const gGl = mkSail(Math.max(4, widZ - 2.6), H - 1.2, sailH * 0.86 + 1.2, glInsetW, 1.4);
    gGl.translate(0, 0, zMid);
    LMK.put(matGlass, gGl, fid);
    // Tall East prow vertical spine & thin night rim accent
    LMK.put(matWall, box(frame(x1 - 0.55, zMid, 0), 0, 0, H - 1.0, 1.15, sailH + 1.1, widZ), fid);
    LMK.put(matGlow, box(frame(x1 - 0.25, zMid, 0), 0, 0, H + sailH - 0.35, 0.48, 0.34, widZ + 0.15), fid);
    return { minX, maxX, minZ, maxZ, zMid };
  };

  const putParabolicDish = (dx, dy, dz, radius, yaw, pitch, matDish, matDark, fid) => {
    // Grounded mounting pedestal
    LMK.put(matDark, cyl(dx, dz, dy, radius * 0.72, 0.22, 0.28, 8), fid);
    const pivotY = dy + radius * 0.76;
    // True concave parabolic profile via LatheGeometry
    const prof = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const r = 0.06 + t * radius;
      const y = 0.26 * radius * t * t;
      prof.push(new THREE.Vector2(r, y));
    }
    const gDish = new THREE.LatheGeometry(prof, 14);
    gDish.rotateX(pitch);
    gDish.rotateY(yaw);
    gDish.translate(dx, pivotY, dz);
    LMK.put(matDish, gDish.toNonIndexed(), fid);
    // Focal point + 3 tripod feed-horn struts (`tubeBetween`)
    const focusLocal = new THREE.Vector3(0, radius * 0.68, 0)
      .applyAxisAngle(new THREE.Vector3(1, 0, 0), pitch)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw)
      .add(new THREE.Vector3(dx, pivotY, dz));
    LMK.put(matDark, new THREE.SphereGeometry(radius * 0.09, 6, 5).translate(focusLocal.x, focusLocal.y, focusLocal.z), fid);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      const rimLocal = new THREE.Vector3(Math.cos(a) * radius * 0.88, 0.21 * radius, Math.sin(a) * radius * 0.88)
        .applyAxisAngle(new THREE.Vector3(1, 0, 0), pitch)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw)
        .add(new THREE.Vector3(dx, pivotY, dz));
      LMK.put(matDark, tubeBetween(rimLocal, focusLocal, Math.max(0.035, radius * 0.022), 5), fid);
    }
  };

  /* =========================================================================
     PLAZA SENAYAN (w119772912 — VERIFIED SAT-01 + MAY 2025 SV-02/03/09!)
     - Cylindrical Rotunda Glass Drum with TRUE CURVED 3D CHANNEL LETTERS
       "PLAZA SENAYAN" embedded directly onto the middle turquoise ring (`put3DTextOnVerticalArc`),
       strutBetween conical dome ribs + cupola lantern + twin flanking pyramid turrets!
     - SW Cylindrical Teal Glass Stairwell Tower (`SV-03`), NW SOGO Elevated Attic
       with sculpted 3D `SOGO` Emblem & Wordmark (`put3DSogoMark`) + curved corner LED screen (`SV-09`),
       South METRO sculpted 3D `M METRO` (`put3DMetroMark`) + white drop-off canopy (`SV-03`)!
     - 170 m Cable-Stayed Teal Glass Canopy with exact `tubeBetween` V-stays + Grand
       Porte-Cochere with 3D `PLAZA SENAYAN` + collision-free arrival planter!
     - Satellite-accurate roof (`SAT-01`): 6 flush recessed crescent skylight wells,
       sloped pitched glass teardrop skylight, linear east-parapet HVAC chiller spine (ZERO random boxes!),
       Sports Hub running track, XXI solar deck, and real `EXTRA_TREES` in NW courtyard (ZERO lollipop spheres!).
     ========================================================================= */
  addDet('w119772912', ({ fid, cx, cz, ring }) => {
    const H = 24.2;
    /* 1) Badan utama Plaza Senayan: batu pasir emas-ochre Kajima + upper ivory cream + vitrin butik dalam */
    LMK.put(matPsCream,     ext([safeInset(ring, 0.12)], -0.15, H - 1.2), fid);
    LMK.put(matPsSandstone, ext([ring], -0.05, 10.6), fid);
    LMK.put(matLuxShop,     ext([safeInset(ring, 0.48)], 1.4, 8.6), fid);
    LMK.put(matPsSandstone, ext([ring], 8.7, 10.2), fid);
    LMK.put(matGbkGlass,    ext([safeInset(ring, 0.48)], 10.2, 16.4), fid);
    LMK.put(matPsTeal,      ext([ring], 16.4, 17.3), fid);
    for (const e of edges(ring, 18)) {
      const nPil = Math.max(2, Math.floor(e.l / 11.5));
      for (let k = 1; k < nPil; k++) {
        LMK.put(matPsCream,     box(e.fr, (k / nPil) * e.l, -0.28, 10.2, 1.15, H - 11.4, 0.76), fid);
        LMK.put(matPsSandstone, box(e.fr, (k / nPil) * e.l, -0.32, 0.2,  1.35, 10.0, 0.88), fid);
      }
    }
    /* Fasad depan tengah batu pasir emas-ochre + jendela 9-kotak berjamb & kusen dalam (`SV-02` & `SV-03`) */
    for (const [fz, fd] of [[4596.0, 38.0], [4680.0, 38.0]]) {
      const fSw = frame(-3183.8, fz, 0);
      LMK.put(matPsSandstone, box(fSw, 0, 0, -0.15, 5.2, 15.8, fd), fid);
      for (let dz = -fd * 0.40; dz <= fd * 0.40 + 0.1; dz += 7.4) {
        // Recessed deep teal reveal frame + 3x3 cream mullion grid
        LMK.put(matPsTeal,  box(fSw, -2.52, dz, 3.2, 0.55, 5.2, 5.4), fid);
        LMK.put(matLuxShop, box(fSw, -2.62, dz, 3.5, 0.22, 4.6, 4.8), fid);
        for (const sub of [-1.45, 1.45]) {
          LMK.put(matPsCream, box(fSw, -2.76, dz + sub, 3.5, 0.18, 4.6, 0.18), fid);
          LMK.put(matPsCream, box(fSw, -2.76, dz, 5.8 + sub * 0.9, 0.18, 0.18, 4.8), fid);
        }
        LMK.put(matPsTeal,      box(fSw, -2.52, dz, 10.4, 0.55, 4.2, 5.4), fid);
        LMK.put(matPsDrumGlass, box(fSw, -2.62, dz, 10.7, 0.22, 3.6, 4.8), fid);
        LMK.put(matPsCream,     box(fSw, -2.76, dz, 10.7, 0.18, 3.6, 0.18), fid);
      }
    }
    const ryPs = putCleanRoof(ring, H, matPsCream, matPsRoofMid, fid, 1.05, 1.65, 0.08);

    const putSolarBank = (cxB, czB, yB, lenX, widZ, rows = 4) => {
      const fS = frame(cxB, czB, 0);
      const stepZ = widZ / rows;
      for (let r = 0; r < rows; r++) {
        const dz = -widZ * 0.5 + (r + 0.5) * stepZ;
        const gP = new THREE.BoxGeometry(lenX, 0.20, stepZ * 0.78);
        gP.rotateX(0.14);
        gP.translate(cxB, yB + 1.15, czB + dz);
        LMK.put(matPsSolar, gP, fid);
        LMK.put(matSencyAcp, box(fS, 0, dz - stepZ * 0.38, yB + 1.05, lenX, 0.16, 0.24), fid);
        for (let dx = -lenX * 0.44; dx <= lenX * 0.44 + 0.1; dx += Math.max(10, lenX / 5)) {
          LMK.put(matGbkSteel, cyl(cxB + dx, czB + dz, yB, 1.05, 0.16, 0.16, 6), fid);
        }
      }
    };

    /* 2) SAYAP BARAT-UTARA (SOGO) & BARAT-SELATAN (METRO) — ATAP BERSIH SAT-01 + LINEAR EAST-PARAPET CHILLER SPINE! */
    for (const [ax, az, aw, ad, isMetro] of [[-3154.0, 4541.0, 56.5, 64.0, false], [-3154.5, 4734.0, 56.5, 65.0, true]]) {
      const fA = frame(ax, az, 0);
      LMK.put(matPsCream,    box(fA, 0, 0, ryPs, aw + 1.6, 1.35, ad + 1.6), fid);
      LMK.put(matPsRoofSand, box(fA, 0, 0, ryPs + 1.10, aw - 1.8, 0.45, ad - 1.8), fid);
      if (isMetro) {
        // Single recessed central stair/mechanical core on METRO roof (`SAT-01`)
        LMK.put(matPsCream,   box(fA, -2.0, 3.0, ryPs + 1.5, 11.5, 2.2, 10.5), fid);
        LMK.put(matPsRoofMid, box(fA, -2.0, 3.0, ryPs + 3.65, 9.2, 0.25, 8.2), fid);
      } else {
        // Clean linear east-parapet HVAC chiller yard spine along x = -3130 (`SAT-01`, ZERO random boxes!)
        LMK.put(matPsCream,  box(fA, 23.0, 0, ryPs + 1.50, 6.2, 1.85, 44.0), fid);
        LMK.put(matRoofDark, box(fA, 23.0, 0, ryPs + 3.32, 5.2, 0.16, 42.5), fid);
        for (let hz = -18; hz <= 18; hz += 6.0) {
          LMK.put(matSencyAcp, cyl(ax + 23.0, az + hz, ryPs + 3.40, 0.55, 1.85, 1.85, 10), fid);
        }
      }
    }
    /* NW SOGO Elevated Parapet Attic + Curved Corner LED Screen + Sculpted 3D `SOGO` Emblem & Wordmark (`SV-09`!) */
    {
      LMK.put(matPsCream,   box(frame(-3173.2, 4525.5, 0), 0, 0, H - 1.0, 22.8, 4.4, 36.2), fid);
      LMK.put(matPsRoofSand, box(frame(-3173.2, 4525.5, 0), 0, 0, H + 3.2, 20.6, 0.28, 34.0), fid);
      // Curved dark architectural corner LED screen wrapping NW corner (`SV-09` step_49.png!)
      const gLedNw = new THREE.CylinderGeometry(4.1, 4.1, 7.6, 16, 1, true, Math.PI * 0.95, Math.PI * 0.58);
      gLedNw.translate(-3180.6, 14.4, 4511.4);
      LMK.put(matSencyLedDark, gLedNw.toNonIndexed(), fid);
      LMK.put(matPsTeal, new THREE.TorusGeometry(4.18, 0.16, 6, 16, Math.PI * 0.60).rotateX(Math.PI * 0.5).rotateY(-Math.PI * 0.45).translate(-3180.6, 18.25, 4511.4), fid);
      // TRUE 3D SOGO Ring+Hourglass Emblem + Channel Letters on West & North elevated attic!
      put3DSogoMark(LMK, mat3dSenRed, mat3dSenRail, -3184.62, 23.85, 4526.0, -1, 0, 2.35, 0.34, fid);
      put3DSogoMark(LMK, mat3dSenRed, mat3dSenRail, -3172.0,  23.85, 4507.42, 0, -1, 2.15, 0.32, fid);
      // SOGO side entrance teal-glass canopy (`z = 4549`)
      LMK.put(matPsTeal,        box(frame(-3191.5, 4549.0, 0), 0, 0, 6.8, 13.5, 0.55, 11.5), fid);
      LMK.put(matPsCanopyGlass, box(frame(-3191.5, 4549.0, 0), 0, 0, 7.35, 12.6, 0.18, 10.6), fid);
    }
    /* SW METRO Wing: Cylindrical Teal Glass Stairwell Tower + Sculpted 3D `M METRO` + White Porte-Cochere (`SV-03`!) */
    {
      // SW Cylindrical Teal-Glass Stairwell Tower (`-3184.6, 4764.8`, verified `SV-03` step_20.png!)
      const [sxS, szS] = [-3184.6, 4764.8];
      LMK.put(matPsSandstone, cyl(sxS, szS, -0.15, 4.2, 4.75, 4.75, 20), fid);
      LMK.put(matPsDrumGlass, cyl(sxS, szS, 4.05, 18.8, 4.45, 4.45, 20), fid);
      for (const yBand of [4.0, 9.2, 14.4, 19.6, 22.8]) {
        LMK.put(matPsTeal, cyl(sxS, szS, yBand, 0.65, 4.82, 4.82, 20), fid);
      }
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        LMK.put(matPsCream, cyl(sxS + Math.cos(a) * 4.55, szS + Math.sin(a) * 4.55, 4.0, 19.0, 0.11, 0.11, 6), fid);
      }
      LMK.put(matPsTeal, cyl(sxS, szS, 23.4, 2.2, 4.85, 0.65, 20), fid);
      // TRUE 3D `M METRO` Mark on upper South-West cream facade + White METRO Drop-Off Canopy with 3D `METRO`!
      put3DMetroMark(LMK, mat3dSenRed, mat3dSenRail, -3185.56, 19.6, 4732.0, -1, 0, 2.15, 0.32, fid);
      const fMetC = frame(-3192.0, 4724.0, 0);
      LMK.put(matPsCream,       box(fMetC, 0, 0, 6.25, 13.2, 1.05, 14.5), fid);
      LMK.put(matPsCanopyGlass, box(fMetC, 0, 0, 7.30, 12.2, 0.16, 13.4), fid);
      LMK.put(matWarmAmber,     box(fMetC, 0, 0, 6.12, 11.4, 0.14, 12.4), fid);
      for (const dz of [-5.8, 5.8]) LMK.put(matPsCream, cyl(-3197.8, 4724.0 + dz, -0.15, 6.45, 0.36, 0.34, 10), fid);
      put3DText(LMK, mat3dSenRed, 'METRO', -3198.62, 6.42, 4724.0, -1, 0, 0.86, 0.18, fid, 0.15, 0.18);
    }

    /* 3) SAYAP PARKIR SURYA UTARA — TERRA CHARGE (x:-3103..-3029, z:4508..4553) */
    {
      const nx = -3066.0, nz = 4530.5;
      LMK.put(matPsRoofMid,  box(frame(nx, nz, 0), 0, 0, ryPs, 72.0, 0.35, 42.5), fid);
      LMK.put(matPsRoofSand, box(frame(nx, nz, 0), 0, 0, ryPs + 0.36, 66.0, 0.08, 7.6), fid);
      putSolarBank(nx, nz - 11.8, ryPs + 0.35, 68.0, 14.2, 3);
      putSolarBank(nx, nz + 11.8, ryPs + 0.35, 68.0, 14.2, 3);
    }

    /* 4) IKON ROTUNDA KUBAH TOSKA PLAZA SENAYAN + CURVED 3D `PLAZA SENAYAN` CHANNEL LETTERS + MENARA PIRAMIDA KEMBAR */
    const rxC = -3170.5, rzC = 4638.0;
    LMK.put(matLuxShop,     cyl(rxC, rzC, -0.15, 8.95, 15.8, 15.8, 32), fid);
    LMK.put(matPsTeal,      cyl(rxC, rzC, 8.8,  1.6, 16.9, 16.9, 32), fid);
    LMK.put(matPsDrumGlass, cyl(rxC, rzC, 10.4, 5.0, 16.4, 16.4, 32), fid);
    LMK.put(matPsTeal,      cyl(rxC, rzC, 15.4, 2.8, 17.0, 17.0, 32), fid);
    LMK.put(matPsDrumGlass, cyl(rxC, rzC, 18.2, 5.4, 16.4, 16.4, 32), fid);
    LMK.put(matPsTeal,      cyl(rxC, rzC, 23.6, 1.8, 17.1, 17.1, 32), fid);
    for (let k = 0; k < 28; k++) {
      const a = (k / 28) * Math.PI * 2;
      const mx = rxC + Math.cos(a) * 16.58, mz = rzC + Math.sin(a) * 16.58;
      LMK.put(matPsCream, cyl(mx, mz, 10.3, 13.4, 0.18, 0.18, 6), fid);
      if (k % 4 === 0) LMK.put(matPsCream, cyl(rxC + Math.cos(a) * 16.1, rzC + Math.sin(a) * 16.1, -0.15, 8.95, 0.42, 0.38, 8), fid);
    }
    /* TRUE 3D CURVED EXTRUDED `PLAZA SENAYAN` CHANNEL LETTERS EMBEDDED ON TURQUOISE ROTUNDA RING (ZERO FLAT DECAL!) */
    put3DTextOnVerticalArc(LMK, mat3dSenSilver, 'PLAZA SENAYAN', rxC, 15.92, rzC, 17.02, Math.PI, 1.62, 0.24, fid, { track: 0.16, embed: 0.26 });

    /* Kubah Kerucut Toska Berrusuk 20 (`strutBetween` titik-ke-titik) + Kupola Lentera + Finial */
    LMK.put(matPsTeal,     cyl(rxC, rzC, 25.4, 5.2, 17.1, 6.8, 32), fid);
    LMK.put(matPsSlateRim, new THREE.TorusGeometry(17.0, 0.32, 6, 32).rotateX(Math.PI * 0.5).translate(rxC, 25.5, rzC), fid);
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * Math.PI * 2;
      LMK.put(matPsSlateRim, strutBetween(
        new THREE.Vector3(rxC + Math.cos(a) * 16.85, 25.45, rzC + Math.sin(a) * 16.85),
        new THREE.Vector3(rxC + Math.cos(a) * 6.85,  30.62, rzC + Math.sin(a) * 6.85),
        0.26, 0.24
      ), fid);
    }
    LMK.put(matPsSkylightGlow, cyl(rxC, rzC, 30.6, 2.4, 5.8, 5.4, 24), fid);
    LMK.put(matPsCream,        new THREE.TorusGeometry(5.9, 0.36, 6, 24).rotateX(Math.PI * 0.5).translate(rxC, 30.8, rzC), fid);
    LMK.put(matPsTeal,         cyl(rxC, rzC, 33.0, 2.2, 5.8, 1.0, 24), fid);
    LMK.put(matPsCream,        cyl(rxC, rzC, 35.2, 2.4, 0.38, 0.08, 10), fid);
    LMK.put(matWarmAmber,      new THREE.TorusGeometry(16.95, 0.18, 6, 32).rotateX(Math.PI * 0.5).translate(rxC, 23.65, rzC), fid);

    /* A2) TWIN FLANKING SQUARE TURQUOISE PYRAMID-ROOF CORNER TURRETS */
    for (const tz of [4614.0, 4662.0]) {
      const txT = -3180.0;
      const fT = frame(txT, tz, 0);
      LMK.put(matPsSandstone, box(fT, 0, 0, -0.15, 13.0, 14.95, 13.0), fid);
      LMK.put(matPsTeal,      box(fT, 0, 0, 14.8, 13.4, 1.1, 13.4), fid);
      LMK.put(matPsDrumGlass, box(fT, 0, 0, 15.9, 12.2, 5.8, 12.2), fid);
      for (let d = -4.5; d <= 4.5; d += 3.0) {
        LMK.put(matPsCream, box(fT, -6.22, d, 15.9, 0.24, 5.8, 0.26), fid);
      }
      LMK.put(matPsTeal, box(fT, 0, 0, 21.7, 13.6, 1.3, 13.6), fid);
      const gPyr = new THREE.ConeGeometry(9.6, 4.2, 4);
      gPyr.rotateY(Math.PI * 0.25);
      gPyr.translate(txT, 25.1, tz);
      LMK.put(matPsTeal, gPyr.toNonIndexed(), fid);
    }

    /* B) TWIN SWEEPING CURVED CRESCENT WINGS WITH 6 FLUSH RECESSED SKYLIGHT WELLS (`SAT-01`) */
    const buildCrescentWing = (dirZ) => {
      const arcCx = -3056.0, arcCz = rzC, arcR = 112.0;
      const a0 = Math.PI - dirZ * 0.145;
      const a1 = Math.PI - dirZ * 0.595;
      const segs = 18, halfW = 7.4;
      const pos = [], idx = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const a = a0 + (a1 - a0) * t;
        const ca = Math.cos(a), sa = Math.sin(a);
        const w = halfW * (1.0 - t * 0.16);
        const ox = arcCx + ca * (arcR + w), oz = arcCz + sa * (arcR + w);
        const mx = arcCx + ca * arcR,       mz = arcCz + sa * arcR;
        const ix = arcCx + ca * (arcR - w), iz = arcCz + sa * (arcR - w);
        const yBase = ryPs + 0.9, yRidge = ryPs + 3.95 - t * 0.30;
        pos.push(ox, yBase, oz, mx, yRidge, mz, ix, yBase, iz);
        // 6 flush recessed skylight glazing strips cleanly following the crescent pitch
        if (i >= 2 && i <= segs - 2 && i % 3 === 0) {
          const frBay = frame(mx, mz, a + Math.PI * 0.5);
          LMK.put(matPsSkylightGlow, box(frBay, 0, 0, yRidge - 0.14, 2.8, 0.24, w * 0.86), fid);
          LMK.put(matPsSlateRim,     box(frBay, -1.5, 0, yRidge - 0.10, 0.26, 0.30, w * 0.92), fid);
          LMK.put(matPsSlateRim,     box(frBay,  1.5, 0, yRidge - 0.10, 0.26, 0.30, w * 0.92), fid);
        }
      }
      for (let i = 0; i < segs; i++) {
        const p = i * 3, q = (i + 1) * 3;
        idx.push(p, p + 1, q + 1, p, q + 1, q);
        idx.push(p + 1, p + 2, q + 2, p + 1, q + 2, q + 1);
      }
      const gW = new THREE.BufferGeometry();
      gW.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      gW.setIndex(idx); gW.computeVertexNormals();
      LMK.put(matPsSlateBlue, gW.toNonIndexed(), fid);
      for (let i = 1; i < segs; i += 2) {
        const t = i / segs, a = a0 + (a1 - a0) * t;
        const mx = arcCx + Math.cos(a) * arcR, mz = arcCz + Math.sin(a) * arcR;
        LMK.put(matPsCream, box(frame(mx, mz, a + Math.PI * 0.5), 0, 0, ryPs, 7.2, 1.15, halfW * 1.75), fid);
      }
    };
    buildCrescentWing(-1);
    buildCrescentWing(1);

    /* C) SCULPTED SLOPED PITCHED-GLASS TEARDROP CENTRAL ATRIUM SKYLIGHT (`SAT-01`) */
    {
      const tPts = [
        [-3146.0, 4632.0], [-3104.0, 4626.0], [-3089.0, 4633.0],
        [-3089.0, 4643.0], [-3104.0, 4650.0], [-3146.0, 4644.0],
      ];
      LMK.put(matPsCream,     ext([tPts], ryPs, ryPs + 1.1), fid);
      LMK.put(matPsSlateBlue, ext([tPts], ryPs + 1.1, ryPs + 2.4), fid);
      // True pitched hipped glass skylight roof converging along spine y = ryPs + 4.95!
      const posT = [], idxT = [];
      const yEave = ryPs + 2.4, yPeak = ryPs + 5.05;
      const spineW = [-3138.0, rzC], spineE = [-3096.0, rzC];
      // Vertices 0..5 = outer eave ring, 6 = west ridge apex, 7 = east ridge apex
      for (const [tx, tz] of tPts) posT.push(tx, yEave, tz);
      posT.push(spineW[0], yPeak, spineW[1], spineE[0], yPeak, spineE[1]);
      idxT.push(
        0, 1, 7, 0, 7, 6, // North slope
        1, 2, 7, 2, 3, 7, // East prow hip
        3, 4, 7, 4, 6, 7, 4, 5, 6, // South slope
        5, 0, 6 // West tail hip
      );
      const gTear = new THREE.BufferGeometry();
      gTear.setAttribute('position', new THREE.Float32BufferAttribute(posT, 3));
      gTear.setIndex(idxT); gTear.computeVertexNormals();
      LMK.put(matPsSkylightGlow, gTear.toNonIndexed(), fid);
      // Crisp slate structural ribs along pitched glass roof
      LMK.put(matPsSlateRim, strutBetween(new THREE.Vector3(spineW[0], yPeak + 0.06, rzC), new THREE.Vector3(spineE[0], yPeak + 0.06, rzC), 0.30, 0.24), fid);
      for (let gx = -3136; gx <= -3098; gx += 4.8) {
        const halfZ = 5.4 + ((gx + 3140) / 42) * 3.8;
        LMK.put(matPsSlateRim, strutBetween(new THREE.Vector3(gx, yPeak + 0.04, rzC), new THREE.Vector3(gx, yEave + 0.06, rzC - halfZ), 0.18, 0.18), fid);
        LMK.put(matPsSlateRim, strutBetween(new THREE.Vector3(gx, yPeak + 0.04, rzC), new THREE.Vector3(gx, yEave + 0.06, rzC + halfZ), 0.18, 0.18), fid);
      }
    }

    /* D) 3 SKYLIGHT KOTAK BIRU-SLATE SELATAN + 1 UTARA + KONEKTOR TIMUR */
    const sqSkylights = [
      [-3100.0, 4672.0, 12.2, 12.2, 2.8],
      [-3100.0, 4689.0, 12.2, 12.2, 2.8],
      [-3100.0, 4706.0, 12.2, 12.2, 2.8],
      [-3100.0, 4610.0, 11.4, 11.4, 2.5],
      [-3081.0, 4638.0, 10.6, 12.8, 2.6],
    ];
    for (const [qx, qz, qw, qd, qh] of sqSkylights) {
      const fQ = frame(qx, qz, 0);
      LMK.put(matPsCream,        box(fQ, 0, 0, ryPs, qw, 1.0, qd), fid);
      LMK.put(matPsSlateBlue,    box(fQ, 0, 0, ryPs + 1.0, qw - 0.6, qh * 0.55, qd - 0.6), fid);
      LMK.put(matPsSkylightGlow, box(fQ, 0, 0, ryPs + 1.0 + qh * 0.55, qw * 0.60, qh * 0.52, qd * 0.60), fid);
      LMK.put(matPsSlateRim,     box(fQ, 0, 0, ryPs + 1.0 + qh + 0.06, qw * 0.66, 0.24, qd * 0.66), fid);
    }

    /* 5) SAYAP TIMUR: PLAZA SENAYAN SPORTS HUB (ASICS) + XXI SOLAR DECK + AUDITORIUM BIOSKOP (`SAT-01`) */
    {
      const sxH = -3038.0, szH = 4581.0;
      const fSp = frame(sxH, szH, 0);
      LMK.put(matRoofDark,  box(fSp, 0, 0, ryPs, 72.0, 0.95, 42.0), fid);
      LMK.put(matTrackTan,  box(fSp, 0, -15.2, ryPs + 0.96, 62.0, 0.16, 6.0), fid);
      LMK.put(matTrackTan,  box(fSp, 0,  15.2, ryPs + 0.96, 62.0, 0.16, 6.0), fid);
      LMK.put(matTrackTan,  box(fSp, -28.0, 0, ryPs + 0.96, 6.0, 0.16, 36.4), fid);
      LMK.put(matTrackTan,  box(fSp,  28.0, 0, ryPs + 0.96, 6.0, 0.16, 36.4), fid);
      for (const dy of [-16.6, -13.8, 13.8, 16.6]) LMK.put(matWhiteClean, box(fSp, 0, dy, ryPs + 1.13, 58.0, 0.04, 0.22), fid);
      for (const dx of [-29.4, -26.6, 26.6, 29.4]) LMK.put(matWhiteClean, box(fSp, dx, 0, ryPs + 1.13, 0.22, 0.04, 33.2), fid);
      putSolarBank(sxH, szH, ryPs + 0.96, 46.0, 21.0, 4);
    }
    {
      LMK.put(matPsXxiCream, box(frame(-3038.5, 4626.5, 0), 0, 0, ryPs, 72.0, 1.35, 40.0), fid);
      putSolarBank(-3038.5, 4626.5, ryPs + 1.35, 66.0, 34.0, 6);
    }
    {
      LMK.put(matPsCream,    box(frame(-3038.5, 4668.0, 0), 0, 0, ryPs, 71.0, 3.6, 32.0), fid);
      LMK.put(matPsXxiCream, box(frame(-3038.5, 4668.0, 0), 0, 0, ryPs + 3.4, 67.5, 0.55, 28.8), fid);
      LMK.put(matPsCream,    box(frame(-3032.0, 4704.0, 0), 0, 0, ryPs, 58.0, 4.6, 34.0), fid);
      LMK.put(matPsXxiCream, box(frame(-3032.0, 4704.0, 0), 0, 0, ryPs + 4.4, 54.5, 0.55, 30.8), fid);
    }

    /* 6) KANOPI KACA TOSKA CABLE-STAYED 170 m (`tubeBetween` V-STAYS!) + PORTE-COCHERE 3D SIGN + COLLISION-FREE PLANTER */
    LMK.put(stoneLM, box(frame(-3197.0, 4638.0, 0), 0, 0, -0.05, 22.0, 0.22, 256.0), fid);
    for (const [z0C, z1C] of [[4544.0, 4628.5], [4647.5, 4732.0]]) {
      const zMid = (z0C + z1C) * 0.5, zLen = z1C - z0C;
      const gGlass = new THREE.BoxGeometry(10.0, 0.16, zLen);
      gGlass.rotateZ(0.11);
      gGlass.translate(-3191.2, 6.05, zMid);
      LMK.put(matPsCanopyGlass, gGlass.toNonIndexed(), fid);
      LMK.put(matPsTeal,    box(frame(-3196.0, zMid, 0), 0, 0, 5.38, 0.42, 0.48, zLen), fid);
      LMK.put(matPsTeal,    box(frame(-3186.4, zMid, 0), 0, 0, 6.45, 0.42, 0.42, zLen), fid);
      LMK.put(matWarmAmber, box(frame(-3191.2, zMid, 0), 0, 0, 5.75, 0.35, 0.12, zLen - 2.0), fid);
      for (let zR = z0C + 3.0; zR <= z1C - 2.5; zR += 5.2) {
        const gPur = new THREE.BoxGeometry(10.2, 0.18, 0.18);
        gPur.rotateZ(0.11); gPur.translate(-3191.2, 5.95, zR);
        LMK.put(matPsTeal, gPur.toNonIndexed(), fid);
      }
      // Exact point-to-point `tubeBetween` V-stay & back-stay tension rods anchored cleanly to mast & wall!
      for (let zM = z0C + 8.0; zM <= z1C - 6.0; zM += 17.5) {
        LMK.put(matPsTeal, cyl(-3196.0, zM, -0.15, 11.75, 0.24, 0.18, 8), fid);
        const mastTop = new THREE.Vector3(-3196.0, 11.35, zM);
        for (const dzStay of [-5.2, 5.2]) {
          LMK.put(matPsTeal, tubeBetween(mastTop, new THREE.Vector3(-3196.0, 5.75, zM + dzStay), 0.055, 6), fid);
        }
        LMK.put(matPsTeal, tubeBetween(mastTop, new THREE.Vector3(-3184.6, 10.65, zM), 0.06, 6), fid);
      }
    }
    /* Grand Pyramid-Skylight Porte-Cochere + TRUE 3D `PLAZA SENAYAN` + Collision-Free Arrival Planter */
    {
      const pxP = -3197.0, pzP = 4638.0;
      const fPort = frame(pxP, pzP, 0);
      for (const dx of [-7.6, 7.6]) for (const dz of [-8.0, 8.0]) {
        LMK.put(matPsSandstone, box(fPort, dx, dz, -0.15, 1.35, 1.75, 1.35), fid);
        LMK.put(matPsTeal,      cyl(pxP + dx, pzP + dz, 1.6, 5.4, 0.40, 0.36, 10), fid);
      }
      LMK.put(matPsTeal,    box(fPort, 0, 0, 6.6, 16.8, 1.35, 17.6), fid);
      LMK.put(matWarmAmber, box(fPort, 0, 0, 6.45, 14.5, 0.16, 15.0), fid);
      const gPortRoof = new THREE.ConeGeometry(12.2, 2.75, 4);
      gPortRoof.rotateY(Math.PI * 0.25); gPortRoof.translate(pxP, 9.3, pzP);
      LMK.put(matPsTeal, gPortRoof.toNonIndexed(), fid);
      const gPortSky = new THREE.ConeGeometry(5.6, 1.85, 4);
      gPortSky.rotateY(Math.PI * 0.25); gPortSky.translate(pxP, 11.1, pzP);
      LMK.put(matPsCanopyGlass, gPortSky.toNonIndexed(), fid);
      // TRUE 3D `PLAZA SENAYAN` channel letters bolted flush into West turquoise fascia!
      put3DText(LMK, mat3dSenSilver, 'PLAZA SENAYAN', pxP - 8.42, 6.76, pzP, -1, 0, 1.02, 0.22, fid, 0.15, 0.24);
      // Twin road-clear sculpted sandstone arrival planters flanking driveway crossover z=4640 (`clearance = 3.9 m`!)
      for (const [ix, iz] of [[-3209.5, 4630.0], [-3209.0, 4650.0]]) {
        LMK.put(matPsSandstone, cyl(ix, iz, -0.15, 0.72, 2.35, 2.15, 20), fid);
        LMK.put(matPsCream,     cyl(ix, iz, 0.56, 1.15, 1.35, 0.85, 16), fid);
        LMK.put(matWarmAmber,   cyl(ix, iz, 1.70, 0.55, 0.68, 0.25, 12), fid);
      }
    }
    /* Travertine Arrival Monolith with TRUE 3D `PLAZA SENAYAN` lettering (ZERO flat decal!) */
    {
      const fMonP = frame(-3211.6, 4602.0, 0);
      LMK.put(matPsCream, box(fMonP, 0, 0, -0.15, 1.4, 5.75, 5.6), fid);
      LMK.put(matPsTeal,  box(fMonP, 0, 0, 5.60, 1.6, 0.42, 5.9), fid);
      put3DText(LMK, matPsTeal, 'PLAZA',   -3212.32, 3.65, 4602.0, -1, 0, 0.74, 0.14, fid, 0.14, 0.16);
      put3DText(LMK, matPsTeal, 'SENAYAN', -3212.32, 2.55, 4602.0, -1, 0, 0.66, 0.14, fid, 0.12, 0.16);
    }

    /* TAMAN COURTYARD SILANG-X FORMAL & AIR MANCUR TERAKOTA BARAT LAUT — ZERO LOLLIPOP SPHERE TREES! */
    {
      const fPlz = frame(-3152.0, 4484.0, 0);
      LMK.put(stoneLM,     box(fPlz, 0, 0, -0.05, 48.0, 0.22, 36.0), fid);
      LMK.put(matGbkTurf,  box(fPlz, 0, 0, 0.18, 22.0, 0.12, 22.0), fid);
      for (const tilt of [0.785, -0.785]) {
        const gX = new THREE.BoxGeometry(29.0, 0.10, 2.8);
        gX.rotateY(tilt); gX.translate(-3152.0, 0.28, 4484.0);
        LMK.put(matPsRoofSand, gX, fid);
      }
      // Route real Stage-1 tropical Ficus/Ketapang trees instead of primitive green spheres!
      (ctx.state.EXTRA_TREES ||= []).push(
        [-3166.5, 4494.5, 6, 1.05, 0.45, 2, 0.14],
        [-3140.5, 4470.5, 6, 1.00, 0.45, 2, 0.14]
      );
      LMK.put(matPsCream,   cyl(-3175.0, 4478.0, -0.15, 0.78, 7.6, 7.2, 24), fid);
      LMK.put(matPsTerra,   cyl(-3175.0, 4478.0, 0.62, 0.48, 5.8, 5.4, 24), fid);
      LMK.put(matPoolBlu,   cyl(-3175.0, 4478.0, 0.96, 0.18, 4.9, 4.9, 24), fid);
      LMK.put(matPsTerra,   cyl(-3175.0, 4478.0, 1.10, 1.85, 1.4, 0.65, 14), fid);
      LMK.put(matWarmAmber, new THREE.TorusGeometry(4.2, 0.16, 6, 20).rotateX(Math.PI * 0.5).translate(-3175.0, 1.14, 4478.0), fid);
      (ctx.state.JAKSEL_FOUNTAINS ||= []).push([-3175.0, 4478.0, 4.2, 180, 0.30]);
    }
    void cx; void cz;
  });

  /* GEDUNG PARKIR SELATAN PLAZA SENAYAN — SOLAR CANOPY DECK (w162174047) */
  addDet('w162174047', ({ fid, ring }) => {
    const H = 16.0;
    LMK.put(matRoofDark, ext([safeInset(ring, 0.35)], -0.15, H - 0.5), fid);
    for (let y = 0.0; y <= H - 2.0; y += 3.6) {
      LMK.put(matPsCream, ext([ring], y, y + 1.35), fid);
    }
    const ryPk = putCleanRoof(ring, H, matPsCream, matPsRoofMid, fid, 0.95, 1.25, 0.0);
    const cxP = -3069.25, czP = 4756.5;
    LMK.put(matPsRoofSand, box(frame(cxP, czP, 0), 0, 0, ryPk + 0.08, 66.0, 0.08, 7.2), fid);
    for (const sideZ of [-10.6, 10.6]) {
      for (let r = 0; r < 3; r++) {
        const dz = sideZ - 4.4 + r * 4.4;
        const gSol = new THREE.BoxGeometry(66.0, 0.18, 3.5);
        gSol.rotateX(0.14);
        gSol.translate(cxP, ryPk + 1.25, czP + dz);
        LMK.put(matPsSolar, gSol, fid);
        LMK.put(matSencyAcp, box(frame(cxP, czP + dz - 1.65, 0), 0, 0, ryPk + 1.12, 66.0, 0.14, 0.22), fid);
      }
      for (let dx = -28; dx <= 28; dx += 14) {
        LMK.put(matGbkSteel, cyl(cxP + dx, czP + sideZ, ryPk, 1.15, 0.18, 0.16, 6), fid);
      }
    }
  });

  /* PLAZA SENAYAN ARCADIA (w119773145) */
  addDet('w119773145', ({ fid, cx, cz, ring }) => {
    const H = 18.0;
    LMK.put(matPsTerra,  ext([scaleR(ring, 0.99)], -0.15, H - 2.0), fid);
    LMK.put(matLuxShop,  ext([scaleR(ring, 0.996)], 1.2, 6.2), fid);
    LMK.put(matPsCream,  ext([scaleR(ring, 1.003)], 6.3, 7.6), fid);
    LMK.put(matGbkGlass, ext([scaleR(ring, 0.995)], 8.4, 13.8), fid);
    LMK.put(matPsCream,  ext([safeInset(ring, 0.1)], H - 2.2, H + 0.3), fid);
    LMK.put(matTerra,    polyLimasan(ring, H + 0.25, 3.2, 0.35, 4.5, 4), fid);
    for (const e of edges(ring, 14)) {
      const nCol = Math.max(3, Math.floor(e.l / 7.5));
      for (let k = 0; k <= nCol; k++) {
        LMK.put(matPsCream, box(e.fr, (k / nCol) * e.l, -0.35, -0.15, 0.85, 6.75, 0.85), fid);
      }
    }
    const fTer = frame(-2947.5, 4547.0, 0);
    LMK.put(woodLM, box(fTer, 0, 0, 0.14, 11.5, 0.26, 60.0), fid);
    for (let dz = -24; dz <= 24; dz += 9.6) {
      LMK.put(w1Bronze,      cyl(-2947.5, 4547.0 + dz, 0.38, 2.55, 0.06, 0.05, 6), fid);
      LMK.put(matDprWhite,   cyl(-2947.5, 4547.0 + dz, 2.75, 0.58, 2.25, 0.22, 10), fid);
      LMK.put(matWarmAmber,  new THREE.SphereGeometry(0.18, 6, 6).translate(-2947.5, 2.65, 4547.0 + dz), fid);
    }
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.005), cx, cz, -1, 0, 14.5, 16.0, 3.8, signArcadia, {
      backing: { mat: matPsCream, depth: 0.42, fid }, label: 'Plaza Senayan Arcadia West',
    });
  });

  /* SENTRAL SENAYAN 1, 2 & 3 — VERIFIED SAT-03: BOTH II & III HAVE LIME-YELLOW H HELIPADS + TRUE 3D CHANNEL SIGNAGE! */
  for (const [id, H, heliSpec, titleTxt] of [
    ['w162174048', 79,    null,                                     'SENTRAL SENAYAN I'],
    ['w121870613', 116.5, { hx: -3157.2, hz: 4420.8, pw: 20, pd: 18 }, 'SENTRAL SENAYAN II'],
    ['w162174050', 98,    { hx: -3156.0, hz: 4800.5, pw: 22, pd: 20 }, 'SENTRAL SENAYAN III'],
  ]) {
    addDet(id, ({ fid, cx, cz, ring, f, o }) => {
      const podH = 14.0, midY = Math.round(H * 0.56);
      LMK.put(matPsCream,   ext([scaleR(ring, 0.99)], -0.15, podH), fid);
      LMK.put(matLuxShop,   ext([scaleR(ring, 0.996)], 1.0, 7.2), fid);
      LMK.put(matPsCream,   ext([scaleR(ring, 1.038)], 6.6, 7.5), fid);
      LMK.put(matWarmAmber, ext([scaleR(ring, 1.040)], 6.42, 6.62), fid);
      LMK.put(matFairGlass, ext([scaleR(ring, 0.92)], podH, midY - 1.6), fid);
      LMK.put(matRoofDark,  ext([scaleR(ring, 0.89)], midY - 1.6, midY + 2.2), fid);
      LMK.put(matFairGlass, ext([scaleR(ring, 0.92)], midY + 2.2, H - 7.0), fid);
      for (let y = 18.0; y <= H - 8.0; y += 7.2) {
        if (Math.abs(y - midY) < 2.5) continue;
        LMK.put(matPsCream, ext([scaleR(ring, 0.945)], y, y + 1.08), fid);
      }
      const shR = scaleR(ring, 0.948);
      for (const e of edges(shR, 14)) {
        for (const t of [0.06, 0.34, 0.66, 0.94]) {
          LMK.put(matPsCream, box(e.fr, t * e.l, -0.18, podH, 1.45, H - podH - 5.0, 0.92), fid);
        }
      }
      LMK.put(matPsCream,   ext([scaleR(ring, 0.955)], H - 7.0, H), fid);
      LMK.put(matRoofDark,  ext([scaleR(ring, 0.86)], H - 1.0, H + 2.2), fid);
      LMK.put(matPsCream,   hollowRim(ring, H - 0.4, H + 4.2, 0.95, 0.87), fid);
      LMK.put(matWarmAmber, hollowRim(ring, H + 3.85, H + 4.25, 0.952, 0.932), fid);
      if (heliSpec) {
        const { hx, hz, pw, pd } = heliSpec;
        const fH = frame(hx, hz, 0);
        LMK.put(matHeliLime,    box(fH, 0, 0, H + 2.18, pw, 0.36, pd), fid);
        LMK.put(matHeliMarkLit, new THREE.TorusGeometry(Math.min(pw, pd) * 0.36, 0.36, 6, 24).rotateX(Math.PI * 0.5).translate(hx, H + 2.60, hz), fid);
        LMK.put(matHeliMarkLit, box(fH, -2.3, 0, H + 2.56, 0.82, 0.16, 6.2), fid);
        LMK.put(matHeliMarkLit, box(fH,  2.3, 0, H + 2.56, 0.82, 0.16, 6.2), fid);
        LMK.put(matHeliMarkLit, box(fH,  0.0, 0, H + 2.56, 4.8,  0.16, 0.82), fid);
        for (const sx of [-pw * 0.46, 0, pw * 0.46]) {
          for (const sz of [-pd * 0.46, pd * 0.46]) {
            LMK.put(matHeliBeaconG, new THREE.SphereGeometry(0.40, 8, 6).translate(hx + sx, H + 2.74, hz + sz), fid);
          }
        }
      }
      // TRUE 3D gold channel letters embedded on west parapet frieze (ZERO flat mkSenSign box!)
      put3DTextOnRing(LMK, edges, mat3dSenGold, titleTxt, scaleR(ring, 0.955), cx, cz, -1, 0, H - 3.8, 1.55, 0.28, fid, { maxFrac: 0.78, embed: 0.26 });
      void f; void o;
    });
  }

  /* =========================================================================
     SENAYAN CITY MALL (w48036723 — VERIFIED SAT-02/05 + MAY 2025 SV-04/05/10!)
     - Continuous swept curved glass/soffit east promenade canopy (`putSweptCanopyStrip`)
       + `tubeBetween` diagonal tension rods + rhythmic 3D white chevron upper frieze!
     - Sculpted 3D `SENAYAN CITY` shield emblem + `|` + brushed-gold channel letters
       (`put3DSenayanCityMark`) on East, South & North facades + 3D gold `GUCCI`!
     - Horizontally grooved warm-beige curved SE stone wing + folded-plate dark steel
       SE arcade portal (`SV-05`, ZERO fake rainbow prism fin, ZERO fake blue billboard!).
     - Sunken underground parking ramp median island (`SAT-05`, ZERO fake forecourt pavilion!).
     - REAL SATELLITE ROOFTOP (`SAT-02`): Cream elliptical oval tensile atrium dome
       + 16 radial tension ribs, East & West Cinema XXI cream halls, North blue-teal
       multi-sport court (`w1408408525`), West resort pool garden, & 30-fan SE chiller yard!
     ========================================================================= */
  addDet('w48036723', ({ fid, cx, cz, ring }) => {
    const H = 28.0;
    const inCore = safeInset(ring, 0.48) || ring;
    /* 1) Podium utama ACP perak-putih + kaca curtain-wall reses nyata 0.48 m + mullion kaca ramping pada fasad timur (1:1 Photos 2 & 3!) */
    LMK.put(matSencyAcp,   ext([ring], -0.15, 1.4), fid);
    LMK.put(matLuxShop,    ext([inCore], 1.4, 9.6), fid);
    LMK.put(matSencyTealG, ext([inCore], 9.6, H - 1.4), fid);
    const inBand = safeInset(ring, 0.26) || ring;
    for (const yB of [9.6, 13.8, 18.0, 22.2, 26.2]) {
      LMK.put(matSencyAcp, ext([inBand], yB, yB + 0.26), fid);
    }
    for (const e of edges(ring, 10)) {
      // Skip interior party-wall edges shared with SCTV, Panin & Residence cutouts so 0 mullions poke into tower shafts!
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const onSctvParty = mx >= -3385.0 && mx <= -3332.0 && mz >= 4879.0 && mz <= 4906.0;
      const onPaninParty = mx >= -3326.0 && mx <= -3283.0 && mz >= 4760.0 && mz <= 4781.5;
      const onResParty = mx >= -3434.0 && mx <= -3387.0 && mz >= 4768.0 && mz <= 4791.5;
      if (onSctvParty || onPaninParty || onResParty) continue;
      // Sleek flush spider-glazing mullions on the East Asia Afrika glass wall (Photos 2 & 3) vs deeper ACP fins on side/rear wings!
      const isEastGlass = mx > -3302.0 && mz >= 4780.0 && mz <= 4888.0;
      const nFin = Math.max(3, Math.floor(e.l / (isEastGlass ? 3.2 : 4.2)));
      for (let k = 1; k < nFin; k++) {
        const u = (k / nFin) * e.l;
        LMK.put(w1Bronze,    box(e.fr, u, -0.26, 1.4, isEastGlass ? 0.16 : 0.28, 8.2, isEastGlass ? 0.24 : 0.48), fid);
        LMK.put(matSencyAcp, box(e.fr, u, isEastGlass ? -0.34 : -0.24, 9.6, isEastGlass ? 0.14 : 0.26, H - 10.6, isEastGlass ? 0.20 : 0.56), fid);
      }
    }
    const rySc = putCleanRoof(ring, H, matSencyAcp, matPsRoofSand, fid, 1.15, 1.75, 0.0);

    /* 2) CONTINUOUS SWEPT CURVED EAST PROMENADE CANOPY + TENSION RODS + TOP-FLOOR LANCET FRIEZE (1:1 Photos 1 & 2!) */
    LMK.put(stoneLM, box(frame(-3276.0, 4844.0, 0), 0, 0, -0.05, 34.0, 0.22, 118.0), fid);
    const eastCurvePts = [
      [-3283.6, 4778.0], [-3284.4, 4793.0], [-3285.0, 4804.5], [-3287.2, 4816.0],
      [-3290.2, 4827.5], [-3294.2, 4838.5], [-3298.0, 4848.5], [-3295.0, 4860.0],
      [-3292.0, 4872.5], [-3290.2, 4885.5],
    ];
    const swept = putSweptCanopyStrip(eastCurvePts, 7.6, 7.65, 0.44, matDprWhite, matSencyCanopyGl, matWarmAmber, fid);
    // Evenly spaced tall cream cylindrical promenade columns inset 4.6 m behind leading canopy edge (100% driveway-clear!)
    // + slim white diagonal tension tie-rods anchoring leading canopy lip back to upper glass facade (Photos 1 & 2!)
    for (let i = 2; i <= swept.pts.length - 2; i += 3) {
      const p = swept.pts[i], [nx, nz] = swept.norms[i];
      const colX = p.x + nx * 4.55, colZ = p.z + nz * 4.55;
      const colY0 = p.z <= 4803.0 ? 1.40 : -0.15;
      LMK.put(matPsCream, cyl(colX, colZ, colY0, 7.72 - colY0, 0.42, 0.39, 12), fid);
      LMK.put(matDprWhite, tubeBetween(
        new THREE.Vector3(p.x + nx * 0.20, 12.15, p.z + nz * 0.20),
        new THREE.Vector3(p.x + nx * 6.95, 8.02,  p.z + nz * 6.95),
        0.048, 6
      ), fid);
    }
    // Rhythmic 3D extruded white pointed lancet-arch gallery screen STRICTLY left (South) of APL | SENAYAN CITY (`z = 4806..4846`, Photo 2!)
    for (let i = 1; i <= swept.pts.length - 2; i += 1) {
      const p = swept.pts[i], [nx, nz] = swept.norms[i];
      if (p.z < 4806.0 || p.z > 4846.5) continue;
      const ang = Math.atan2(nx, nz);
      const lancet = new THREE.Shape();
      lancet.moveTo(-1.15, 0.0); lancet.lineTo(1.15, 0.0); lancet.lineTo(1.15, 3.15); lancet.lineTo(-1.15, 3.15); lancet.closePath();
      const archH = new THREE.Path();
      archH.moveTo(-0.76, 0.05); archH.lineTo(-0.76, 1.85); archH.quadraticCurveTo(-0.76, 2.55, 0.0, 2.90);
      archH.quadraticCurveTo(0.76, 2.55, 0.76, 1.85); archH.lineTo(0.76, 0.05); archH.closePath();
      lancet.holes.push(archH);
      const gLa = new THREE.ExtrudeGeometry(lancet, { depth: 0.32, bevelEnabled: false, curveSegments: 6 });
      gLa.rotateY(ang);
      gLa.translate(p.x - nx * 0.35, 22.85, p.z - nz * 0.35);
      LMK.put(matDprWhite, gLa, fid);
    }

    /* Flagship GUCCI pale-cream vertically fluted limestone bay + dark bronze 3D `GUCCI` + twin conical cypress topiaries (1:1 Photo 2!) */
    {
      // Mounted flush on OSM edge [13]: [-3294,4838] -> [-3298.5,4848.5], midpoint (-3296.25, 4843.25), outward normal (+0.919, +0.394)!
      const fGuc = frame(-3296.25, 4843.25, Math.atan2(10.5, -4.5));
      LMK.put(matPsCream, box(fGuc, 0, -0.60, -0.15, 12.0, 7.65, 1.38), fid);
      // Vertical pale limestone fluting ribs across the full Gucci bay
      for (let du = -5.7; du <= 5.7; du += 0.60) {
        LMK.put(matSencyStone, box(fGuc, du, -1.28, 0.0, 0.16, 7.45, 0.16), fid);
      }
      // Deep recessed dark-glazed luxury display vitrines + dark bronze frames
      for (const duV of [-3.35, 3.35]) {
        LMK.put(w1Bronze,   box(fGuc, duV, -1.30, 0.15, 3.65, 4.15, 0.24), fid);
        LMK.put(matLuxShop, box(fGuc, duV, -1.22, 0.28, 3.30, 3.85, 0.26), fid);
      }
      // Central entrance portal
      LMK.put(w1Bronze,   box(fGuc, 0.0, -1.30, 0.0, 2.45, 4.35, 0.24), fid);
      LMK.put(matLuxShop, box(fGuc, 0.0, -1.20, 0.0, 2.10, 4.10, 0.26), fid);
      // Dark bronze 3D `GUCCI` channel letters mounted proud on upper pale fluted limestone band (Photo 2!)
      const [gx, gz] = fGuc.P(0, -1.36);
      put3DText(LMK, w1Bronze, 'GUCCI', gx, 5.40, gz, 0.919, 0.394, 0.94, 0.20, fid, 0.36, 0.20);
      // Twin conical trimmed dark-green cypress topiaries flanking the GUCCI boutique on the promenade (Photo 2!)
      for (const duC of [-5.55, 5.55]) {
        const [cxT, czT] = fGuc.P(duC, -2.35);
        LMK.put(matSencyDarkGrn, box(frame(cxT, czT, 0), 0, 0, -0.05, 1.05, 0.72, 1.05), fid);
        LMK.put(matHedgeDark,    cyl(cxT, czT, 0.65, 3.65, 0.80, 0.12, 12), fid);
      }
    }

    /* 3) REAL DOUBLE-HEIGHT SQUARE GLAZED `MONSIEUR SPOON` CORNER CAFE PAVILION UNDER PANIN TOWER (1:1 Photo 1 — ZERO fake cylinder!) */
    {
      // Raised light-grey granite terrace deck serving Monsieur Spoon & Panin corner (`x = -3284.5..-3269.5, z = 4774..4803.5, y = 1.45 m`)
      LMK.put(matSencyStairGr, box(frame(-3277.0, 4788.8, 0), 0, 0, -0.15, 15.2, 1.60, 29.8), fid);
      LMK.put(matSencyDarkGrn, box(frame(-3269.3, 4788.8, 0), 0, 0, -0.15, 0.42, 1.66, 30.0), fid);

      // Double-height square glazed corner pavilion (`x = -3283.8..-3276.6, z = 4781.2..4796.2, y = 1.45..7.55 m`, Photo 1!)
      const fMs = frame(-3280.2, 4788.7, 0);
      LMK.put(matLuxShop,     box(fMs, -0.25, 0, 1.45, 6.6, 6.05, 14.2), fid);
      LMK.put(matPaninGreenG, box(fMs,  0.00, 0, 1.45, 7.1, 6.10, 14.8), fid);
      LMK.put(matWarmAmber,   box(fMs,  0.00, 0, 7.18, 6.2, 0.22, 13.4), fid);
      // Slim dark-bronze double-height vertical mullions & horizontal transom bars on East & North pavilion glass walls
      for (let dz = -7.2; dz <= 7.25; dz += 2.4) {
        LMK.put(w1Bronze, box(fMs, 3.56, dz, 1.45, 0.14, 6.10, 0.14), fid);
      }
      for (const yTr of [4.25, 6.15, 7.45]) {
        LMK.put(w1Bronze, box(fMs, 3.56, 0, yTr, 0.16, 0.14, 14.9), fid);
        LMK.put(w1Bronze, box(fMs, 0, -7.42, yTr, 7.2, 0.14, 0.16), fid);
      }
      // Subtle low cantilevered glass cafe awning over Monsieur Spoon outdoor patio (`y = 4.25 m`, Photo 1!)
      LMK.put(matPsCream,       box(fMs, 4.95, 0, 4.25, 2.75, 0.22, 13.8), fid);
      LMK.put(matSencyCanopyGl, box(fMs, 4.95, 0, 4.46, 2.55, 0.08, 13.4), fid);
      for (const dzP of [-6.4, -2.1, 2.1, 6.4]) {
        LMK.put(w1Bronze, cyl(-3274.2, 4788.7 + dzP, 1.42, 2.86, 0.08, 0.08, 8), fid);
      }
      // Subtle brushed-gold 3D `MONSIEUR SPOON` letters on glass transom (Photo 1!)
      put3DText(LMK, mat3dSenGold, 'MONSIEUR SPOON', -3276.55, 5.25, 4788.7, 1, 0, 0.34, 0.07, fid, 0.14, 0.10);

      // REAL EAST FORECOURT ENVIRONMENTAL CONTEXT (1:1 PHOTOS 1 & 2 — ALL ANCHORS VERIFIED ROAD-CLEAR >= +1.66..+15.7 m!)
      // A) Grand 7-step grey granite pedestrian staircase ascending West from sidewalk to terrace (`x = -3269.5..-3261.2, z = 4782.0..4794.0`)
      const nSteps = 7;
      for (let s = 0; s < nSteps; s++) {
        const sx = -3261.6 - s * 1.15;
        const sh = 0.24 + s * 0.195;
        LMK.put(matSencyStairGr, box(frame(sx, 4788.0, 0), 0, 0, -0.15, 1.24, sh + 0.15, 12.0), fid);
        LMK.put(matSencyDarkGrn, box(frame(sx + 0.60, 4788.0, 0), 0, 0, sh - 0.05, 0.06, 0.05, 12.0), fid);
      }
      // Lower granite sidewalk apron landing meeting Jl. Asia Afrika smoothly
      LMK.put(matSencyStairGr, box(frame(-3260.4, 4788.0, 0), 0, 0, -0.15, 2.2, 0.32, 13.0), fid);
      // 3 brushed-stainless-steel tubular double handrails (north, center, south) + vertical stanchions (Photo 1!)
      for (const hz of [4782.35, 4788.0, 4793.65]) {
        LMK.put(matMirrorSilver, tubeBetween(new THREE.Vector3(-3261.1, 1.18, hz), new THREE.Vector3(-3269.3, 2.48, hz), 0.042, 8), fid);
        LMK.put(matMirrorSilver, tubeBetween(new THREE.Vector3(-3261.1, 0.88, hz), new THREE.Vector3(-3269.3, 2.18, hz), 0.028, 6), fid);
        for (const [px, py] of [[-3261.2, 0.24], [-3265.2, 0.88], [-3269.2, 1.45]]) {
          LMK.put(matMirrorSilver, cyl(px, hz, py - 0.05, 1.04, 0.036, 0.036, 8), fid);
        }
      }

      // B) 2-Tiered Dark-Grey Granite Retaining Planter Terraces flanking staircase (North z=4768..4781.6 & South z=4794.4..4803.2, Photo 1!)
      // Sculpted 3D tropical broad-leaf Heliconia foliage clump (6 radiating arched leaf blades, zero lollipop spheres, real shadows!)
      const putHeliconiaClump = (hx, hy, hz, seed, sc = 1.0) => {
        for (let b = 0; b < 6; b++) {
          const ang = (b / 6) * Math.PI * 2 + (seed % 7) * 0.41;
          const len = (0.85 + ((b * 3 + seed) % 4) * 0.14) * sc;
          const pitch = 0.52 + ((b + seed) % 3) * 0.16;
          const gLeaf = new THREE.BoxGeometry(0.24 * sc, 0.045, len);
          gLeaf.translate(0, 0, len * 0.5);
          gLeaf.rotateX(-pitch);
          gLeaf.rotateY(ang);
          gLeaf.translate(hx, hy, hz);
          LMK.put((b + seed) % 2 === 0 ? matLeafL : matLeafD, gLeaf.toNonIndexed(), fid);
        }
      };
      for (const [z0, z1] of [[4768.2, 4781.6], [4794.4, 4803.2]]) {
        const zMid = (z0 + z1) * 0.5, zLen = z1 - z0;
        // Lower dark-granite planter wall (`x = -3267.5..-3262.0, y = 0.82 m`) + bright chartreuse border + sculpted Heliconia leaves (Photo 1!)
        LMK.put(matSencyDarkGrn, box(frame(-3264.8, zMid, 0), 0, 0, -0.15, 5.4, 0.98, zLen), fid);
        LMK.put(matSencyStairGr, box(frame(-3262.1, zMid, 0), 0, 0, 0.80, 0.26, 0.08, zLen + 0.1), fid);
        LMK.put(matChartreuseL,  box(frame(-3262.5, zMid, 0), 0, 0, 0.84, 0.72, 0.20, zLen - 0.3), fid);
        // Upper dark-granite planter tier (`x = -3274.2..-3268.2, y = 1.48 m`) + crisp geometric clipped boxwood hedge blocks (Photo 1!)
        LMK.put(matSencyDarkGrn, box(frame(-3271.2, zMid, 0), 0, 0, 0.45, 5.8, 1.06, zLen), fid);
        LMK.put(matHedgeGrn,     box(frame(-3269.6, zMid, 0), 0, 0, 1.50, 1.35, 0.78, zLen - 0.8), fid);
        LMK.put(matHedgeDark,    box(frame(-3272.4, zMid, 0), 0, 0, 1.50, 1.55, 1.22, zLen - 1.2), fid);
        let hIdx = 0;
        for (let zs = z0 + 0.9; zs <= z1 - 0.8; zs += 1.45) {
          // Skip right behind Panin pylon footprints so leaves frame cleanly around them!
          if (Math.abs(zs - 4774.5) > 1.35 && Math.abs(zs - 4798.5) > 1.35) {
            putHeliconiaClump(-3263.8, 0.86, zs, hIdx++, 1.08);
          }
          putHeliconiaClump(-3266.2, 0.88, zs + 0.4, hIdx++, 1.18);
        }
      }

      // C) Pedestrian Pelican Traffic Signal Gantry + Circular Red/White `No Stopping` Sign (`-3259.4, 4782.5`, roadClr = +2.65 m, Photo 1 right!)
      {
        const [gx, gz] = [-3259.4, 4782.5];
        LMK.put(matSencyDarkGrn, cyl(gx, gz, -0.15, 0.45, 0.24, 0.20, 8), fid);
        LMK.put(matGbkMetal,     cyl(gx, gz,  0.28, 6.25, 0.12, 0.09, 8), fid);
        // Cantilevered traffic mast arm extending East over Jl. Asia Afrika crossing + upper diagonal stay cable
        LMK.put(matGbkMetal, tubeBetween(new THREE.Vector3(gx, 5.25, gz), new THREE.Vector3(gx + 3.85, 6.05, gz), 0.068, 8), fid);
        LMK.put(matGbkMetal, tubeBetween(new THREE.Vector3(gx, 6.45, gz), new THREE.Vector3(gx + 3.65, 6.02, gz), 0.022, 6), fid);
        // Overhead horizontal 3-aspect vehicle signal housing + glowing green lens (`Photo 1`!)
        LMK.put(matRoofDark,    box(frame(gx + 2.45, gz, 0), 0, 0, 5.55, 1.35, 0.42, 0.36), fid);
        LMK.put(matHeliBeaconG, new THREE.SphereGeometry(0.14, 8, 6).translate(gx + 2.15, 5.76, gz - 0.18), fid);
        // Pole-mounted pedestrian walk signal cluster (`y = 2.65 m`, Photo 1!)
        LMK.put(matRoofDark,    box(frame(gx, gz, 0), 0, 0, 2.55, 0.56, 0.92, 0.36), fid);
        LMK.put(matHeliBeaconG, new THREE.SphereGeometry(0.12, 8, 6).translate(gx - 0.14, 2.75, gz + 0.20), fid);
        // Circular red/white `No Stopping (S)` traffic sign just North of staircase (`-3259.2, 4777.8`, Photo 1 far right!)
        LMK.put(matGbkMetal,   cyl(-3259.2, 4777.8, -0.15, 2.85, 0.045, 0.045, 6), fid);
        LMK.put(mat3dSenRed,   new THREE.CylinderGeometry(0.38, 0.38, 0.06, 16).rotateX(Math.PI * 0.5).translate(-3259.2, 2.72, 4777.8), fid);
        LMK.put(matWhiteClean, new THREE.CylinderGeometry(0.28, 0.28, 0.075, 16).rotateX(Math.PI * 0.5).translate(-3259.2, 2.72, 4777.8), fid);
      }

      // D) Twin Tall Royal-Blue `PANIN BANK` Pylons with Signature Orange Swoosh Wave (Photo 2 right, roadClr = +6.75 m & +4.91 m!)
      for (const [px, pz] of [[-3263.5, 4774.5], [-3263.5, 4798.5]]) {
        const fPanP = frame(px, pz, 0);
        LMK.put(matSencyDarkGrn, box(fPanP, 0, 0, -0.15, 0.85, 1.35, 2.25), fid);
        LMK.put(mat3dSenBlue,    box(fPanP, 0, 0,  1.20, 0.54, 7.60, 2.02), fid);
        LMK.put(matMirrorSilver, box(fPanP, 0, -1.04, 1.15, 0.60, 7.70, 0.12), fid);
        LMK.put(matMirrorSilver, box(fPanP, 0,  1.04, 1.15, 0.60, 7.70, 0.12), fid);
        LMK.put(matMirrorSilver, box(fPanP, 0,  0.00, 8.80, 0.62, 0.16, 2.20), fid);
        // Sculpted orange swoosh wave accent across upper third of Panin pylon (Photo 2!)
        LMK.put(mat3dSenOrange,  box(fPanP, 0.29, -0.25, 6.25, 0.08, 0.52, 1.45), fid);
        LMK.put(mat3dSenOrange,  box(fPanP, -0.29, -0.25, 6.25, 0.08, 0.52, 1.45), fid);
      }

      // E) 3 Tall Sculpted Mirror-Silver & Champagne-Gold-Band Architectural Display Pylons (`STAR DRIVE` style, Photos 1 & 2!)
      for (const [mx, mz, yaw] of [[-3261.2, 4778.0, 0.12], [-3260.5, 4834.0, 0.18], [-3260.5, 4856.0, 0.08]]) {
        const fMir = frame(mx, mz, yaw);
        LMK.put(matSencyDarkGrn, box(fMir, 0, 0, -0.15, 0.86, 1.45, 2.05), fid);
        LMK.put(matMirrorSilver, box(fMir, 0, 0,  1.30, 0.56, 7.25, 1.88), fid);
        LMK.put(matSencyLedDark, box(fMir, 0.26, 0, 2.15, 0.10, 5.55, 1.42), fid);
        LMK.put(matSencyLedDark, box(fMir, -0.26, 0, 2.15, 0.10, 5.55, 1.42), fid);
        // Signature vertical champagne-gold architectural accent spine slicing through the mirror frame (Photos 1 & 2!)
        LMK.put(mat3dSenGold,    box(fMir, 0.0, 0.0, 1.25, 0.64, 7.38, 0.26), fid);
      }

      // F) Sloped White-Steel & Tempered-Glass Escalator/Ramp Canopy (`-3276.0, 4808.0`, roadClr = +7.46 m, Photo 2 right of lobby!)
      {
        const ex = -3276.0;
        for (const ez of [4805.0, 4807.5, 4810.0, 4812.5]) {
          const t = (ez - 4805.0) / 7.5;
          const yTop = 3.55 - t * 1.45;
          LMK.put(matDprWhite, strutBetween(new THREE.Vector3(ex - 1.55, -0.15, ez), new THREE.Vector3(ex - 1.55, yTop, ez), 0.12, 0.12), fid);
          LMK.put(matDprWhite, strutBetween(new THREE.Vector3(ex + 1.55, -0.15, ez), new THREE.Vector3(ex + 1.55, yTop, ez), 0.12, 0.12), fid);
          LMK.put(matDprWhite, strutBetween(new THREE.Vector3(ex - 1.65, yTop, ez), new THREE.Vector3(ex + 1.65, yTop, ez), 0.12, 0.14), fid);
        }
        LMK.put(matDprWhite, strutBetween(new THREE.Vector3(ex - 1.65, 3.58, 4804.6), new THREE.Vector3(ex - 1.65, 2.02, 4812.9), 0.12, 0.14), fid);
        LMK.put(matDprWhite, strutBetween(new THREE.Vector3(ex + 1.65, 3.58, 4804.6), new THREE.Vector3(ex + 1.65, 2.02, 4812.9), 0.12, 0.14), fid);
        const gEsc = new THREE.BoxGeometry(3.35, 0.08, 8.6);
        gEsc.rotateX(0.19);
        gEsc.translate(ex, 2.86, 4808.75);
        LMK.put(matSencyCanopyGl, gEsc.toNonIndexed(), fid);
      }

      // G) Curved Dark-Charcoal & Brushed-Silver `SENAYAN CITY` Main-Lobby Entry Totem + Continuous Lush Curved Forecourt Islands (1:1 Photo 2!)
      {
        const fLob = frame(-3276.5, 4836.0, 0.14);
        LMK.put(matSencyDarkGrn, box(fLob, 0, 0, -0.15, 0.92, 0.65, 2.35), fid);
        LMK.put(matSencyArcade,  box(fLob, -0.05, 0, 0.45, 0.62, 6.85, 1.98), fid);
        // Sculpted curved brushed-silver metallic front & rear shields wrapping up to y = 5.3 m (Photo 2!)
        LMK.put(matMirrorSilver, box(fLob,  0.26, 0, 0.45, 0.16, 4.85, 1.86), fid);
        LMK.put(matMirrorSilver, box(fLob, -0.34, 0, 0.45, 0.16, 4.85, 1.86), fid);
        LMK.put(mat3dSenGold,    box(fLob,  0.00, 0, 5.28, 0.72, 0.10, 2.02), fid);
        LMK.put(mat3dSenSilver,  box(fLob,  0.28, 0, 6.05, 0.08, 0.62, 1.15), fid);

        // Continuous curved lush Heliconia + clipped boxwood forecourt island (`x = -3275.5, z = 4832..4862`, roadClr = +2.61..+7.18 m!)
        const fIslPts = [];
        for (let i = 0; i <= 12; i++) {
          const t = i / 12;
          const iz = 4832.5 + t * 29.5;
          const ix = -3276.0 + Math.sin(t * Math.PI) * 1.15;
          fIslPts.push([ix, iz]);
        }
        const mkStripRing = (pts, halfW) => {
          const L = [], R = [];
          for (let i = 0; i < pts.length; i++) {
            const p = pts[i], p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(pts.length - 1, i + 1)];
            const dx = p1[0] - p0[0], dz = p1[1] - p0[1], len = Math.hypot(dx, dz) || 1;
            const nx = dz / len, nz = -dx / len;
            L.push([p[0] - nx * halfW, p[1] - nz * halfW]);
            R.push([p[0] + nx * halfW, p[1] + nz * halfW]);
          }
          const ring = [...L, ...R.reverse()];
          let area2 = 0;
          for (let i = 0; i < ring.length; i++) {
            const a = ring[i], b = ring[(i + 1) % ring.length];
            area2 += a[0] * (-b[1]) - b[0] * (-a[1]);
          }
          return area2 < 0 ? ring.reverse() : ring;
        };
        LMK.put(matSencyDarkGrn, ext([mkStripRing(fIslPts, 1.85)], -0.15, 0.28), fid);
        LMK.put(matChartreuseL,  ext([mkStripRing(fIslPts, 1.55)],  0.26, 0.44), fid);
        LMK.put(matHedgeGrn,     ext([mkStripRing(fIslPts, 1.15)],  0.42, 1.05), fid);
        LMK.put(matHedgeDark,    ext([mkStripRing(fIslPts, 0.62)],  0.98, 1.48), fid);
        for (let i = 0; i < fIslPts.length - 1; i++) {
          const [ax, az] = fIslPts[i], [bx, bz] = fIslPts[i + 1];
          const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
          const ang = Math.atan2(bz - az, bx - ax), segL = Math.hypot(bx - ax, bz - az);
          const fSeg = frame(mx, mz, ang);
          const isBlk = (i % 2) === 0;
          LMK.put(isBlk ? matKanstinBlkS : matWhiteClean, box(fSeg, 0, -1.92, -0.15, segL + 0.05, 0.36, 0.22), fid);
          LMK.put(isBlk ? matKanstinBlkS : matWhiteClean, box(fSeg, 0,  1.92, -0.15, segL + 0.05, 0.36, 0.22), fid);
          if (i >= 2) {
            putHeliconiaClump(mx + 0.55, 0.44, mz, i * 3 + 1, 1.05);
            putHeliconiaClump(mx - 0.50, 0.48, mz, i * 3 + 2, 0.96);
          }
        }
        // Continuous outer sidewalk lush Heliconia & boxwood planter island (`x = -3261.2, z = 4829..4846`, roadClr = +5.02..+5.85 m, Photo 2 left-front!)
        const outPts = [];
        for (let i = 0; i <= 6; i++) outPts.push([-3261.2, 4829.2 + i * 2.75]);
        LMK.put(matSencyDarkGrn, ext([mkStripRing(outPts, 1.55)], -0.15, 0.28), fid);
        LMK.put(matChartreuseL,  ext([mkStripRing(outPts, 1.30)],  0.26, 0.44), fid);
        LMK.put(matHedgeGrn,     ext([mkStripRing(outPts, 0.92)],  0.42, 1.02), fid);
        for (let i = 0; i < outPts.length - 1; i++) {
          const iz = (outPts[i][1] + outPts[i + 1][1]) * 0.5;
          const isBlk = (i % 2) === 0;
          LMK.put(isBlk ? matKanstinBlkS : matWhiteClean, box(frame(-3262.8, iz, 0), 0, 0, -0.15, 0.22, 0.36, 2.76), fid);
          LMK.put(isBlk ? matKanstinBlkS : matWhiteClean, box(frame(-3259.6, iz, 0), 0, 0, -0.15, 0.22, 0.36, 2.76), fid);
          if (Math.abs(iz - 4834.0) > 1.4) putHeliconiaClump(-3261.1, 0.48, iz, i * 5 + 3, 1.12);
        }
      }
    }

    /* 4) SE CURVED HORIZONTALLY GROOVED STONE WING + FOLDED-PLATE SE ARCADE PORTAL + SUNKEN PARKING RAMP (`SV-05` & `SAT-05`!) */
    {
      // Curved beige grooved stone SE wing (`-3291.5, 4888..4903`) with narrow vertical slot windows (ZERO fake rainbow LED or billboard!)
      const fSe = frame(-3291.8, 4894.5, 0.22);
      LMK.put(matSencyStone, box(fSe, 0, 0, -0.15, 4.4, 28.4, 18.5), fid);
      for (let yG = 2.0; yG <= 27.0; yG += 1.65) {
        LMK.put(matAndesite, box(fSe, 2.22, 0, yG, 0.14, 0.10, 18.4), fid);
      }
      for (let dz = -6.2; dz <= 6.2; dz += 3.1) {
        LMK.put(matSencyTealG, box(fSe, 2.18, dz, 10.2, 0.24, 13.6, 0.95), fid);
      }
      // Sculpted folded-plate dark-steel & glass SE arcade entrance portal (`-3288.2, 4896.5`, grounded columns road-clear `+1.59..3.28 m`!)
      const fArc = frame(-3288.2, 4896.5, 0.22);
      LMK.put(matSencyArcade,   box(fArc, 0.6, 0, 7.2, 8.6, 0.58, 11.4), fid);
      LMK.put(matPsCanopyGlass, box(fArc, 0.6, 0, 7.78, 7.6, 0.14, 10.4), fid);
      LMK.put(matWarmAmber,     box(fArc, 0.6, 0, 7.05, 7.2, 0.12, 9.8), fid);
      for (const czCol of [4892.0, 4901.0]) {
        LMK.put(matSencyArcade, strutBetween(
          new THREE.Vector3(-3289.5, -0.15, czCol),
          new THREE.Vector3(-3289.5, 7.45, czCol),
          0.42, 0.36
        ), fid);
      }
      // Sunken underground parking ramp median island centered DEAD-ON at x=-3270.0 (`roadClr >= +0.55 m` both walls!)
      const fRamp = frame(-3270.0, 4884.0, 0);
      LMK.put(matAndesite,    box(fRamp, -2.2, 0, -0.15, 0.48, 1.35, 32.0), fid);
      LMK.put(matAndesite,    box(fRamp,  2.2, 0, -0.15, 0.48, 1.35, 32.0), fid);
      LMK.put(matRoofDark,    box(fRamp,  0.0, 0, -0.18, 4.1,  0.18, 31.2), fid);
      LMK.put(matSencyArcade, box(fRamp,  0.0, -15.5, 0.10, 5.0, 3.6, 1.1), fid); // basement ramp portal lintel
    }

    /* 5) REAL SATELLITE-VERIFIED ROOFTOP (`SAT-02` & `SAT-05` — ZERO FAKE 64m CYAN CYLINDER, ZERO FAKE WOOD POOL!) */
    {
      // A) Elliptical Cream Tensile Atrium Dome (`-3360.0, 4838.0`, rx=19m, rz=12.2m) + 16 radial tension ribs!
      const [dCx, dCz] = [-3360.0, 4838.0];
      LMK.put(matPsXxiCream, box(frame(dCx, dCz, 0), 0, 0, rySc, 48.0, 0.95, 34.0), fid);
      const gOval = new THREE.SphereGeometry(1.0, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.48);
      gOval.scale(19.0, 5.8, 12.4);
      gOval.translate(dCx, rySc + 0.95, dCz);
      LMK.put(matDprWhite, gOval.toNonIndexed(), fid);
      // Central translucent oval skylight oculus ring atop tensile dome
      const gCap = new THREE.CylinderGeometry(5.6, 6.4, 0.72, 24);
      gCap.scale(1.35, 1.0, 0.88);
      gCap.translate(dCx, rySc + 6.65, dCz);
      LMK.put(matPsSkylightGlow, gCap.toNonIndexed(), fid);
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        LMK.put(matSencyArcade, strutBetween(
          new THREE.Vector3(dCx + Math.cos(a) * 19.1, rySc + 1.10, dCz + Math.sin(a) * 12.5),
          new THREE.Vector3(dCx + Math.cos(a) * 7.2,  rySc + 6.55, dCz + Math.sin(a) * 4.8),
          0.20, 0.24
        ), fid);
      }

      // B) East Flat Cream Atrium Hall & West Cinema XXI Elevated Cream Roof Hall (`SAT-02`)
      LMK.put(matPsXxiCream, box(frame(-3324.0, 4836.0, 0), 0, 0, rySc, 28.0, 1.85, 34.0), fid);
      LMK.put(matPsXxiCream, box(frame(-3412.0, 4875.0, 0), 0, 0, rySc, 42.0, 3.85, 34.0), fid);
      LMK.put(matPsRoofSand, box(frame(-3412.0, 4875.0, 0), 0, 0, rySc + 3.85, 39.2, 0.28, 31.2), fid);

      // C) North Blue-Teal Multi-Sport Tennis/Basketball Court (`w1408408525`, exact OSM [-3362..-3326.5, 4791..4807]!)
      const [ctX, ctZ] = [-3344.25, 4799.0];
      const fCt = frame(ctX, ctZ, 0);
      LMK.put(matPsRoofSand, box(fCt, 0, 0, rySc, 36.2, 0.28, 16.8), fid);
      LMK.put(matGbkCourt,   box(fCt, 0, 0, rySc + 0.28, 33.4, 0.08, 14.4), fid);
      // White court perimeter lines, service boxes, center net & dark chainlink posts
      LMK.put(matWhiteClean, box(fCt, 0, -6.4, rySc + 0.37, 29.0, 0.03, 0.16), fid);
      LMK.put(matWhiteClean, box(fCt, 0,  6.4, rySc + 0.37, 29.0, 0.03, 0.16), fid);
      LMK.put(matWhiteClean, box(fCt, -14.5, 0, rySc + 0.37, 0.16, 0.03, 12.8), fid);
      LMK.put(matWhiteClean, box(fCt,  14.5, 0, rySc + 0.37, 0.16, 0.03, 12.8), fid);
      LMK.put(matWhiteClean, box(fCt, 0, 0, rySc + 0.37, 0.14, 1.05, 13.6), fid); // net
      for (const sz of [-7.6, 7.6]) {
        for (let dx = -16.8; dx <= 16.9; dx += 5.6) {
          LMK.put(matDprIron, cyl(ctX + dx, ctZ + sz, rySc + 0.25, 3.2, 0.07, 0.07, 6), fid);
        }
        LMK.put(matDprIron, box(fCt, 0, sz, rySc + 3.40, 34.0, 0.08, 0.08), fid);
      }

      // D) Residence Resort Pool Terrace (`-3384.5, 4802.5`, 30.0 x 15.0 m -> >= +5.0 m strictly inside w48036723 podium on ALL 4 sides, +8.5 m clear of Residence Tower, +7.15 m clear of tennis court; ZERO overhanging slab, ZERO primitive green Lego blocks!)
      {
        const [pCx, pCz] = [-3384.5, 4802.5];
        const fResP = frame(pCx, pCz, 0);
        // 1) Grounded dark-andesite terrace plinth + warm teak-sandstone resort timber deck
        LMK.put(matAndesite,    box(fResP, 0, 0, rySc - 0.05, 30.0, 0.34, 15.0), fid);
        LMK.put(matPsSandstone, box(fResP, 0, 0, rySc + 0.27, 29.0, 0.12, 14.0), fid);
        for (let du = -13.0; du <= 13.0; du += 2.6) {
          LMK.put(matAndesite, box(fResP, du, 0, rySc + 0.385, 0.06, 0.02, 13.8), fid);
        }
        // 2) Recessed lap pool (`18.4 x 6.8 m`, water recessed 16 cm below travertine coping + submerged west entry sun-shelf)
        const [lapX, lapZ] = [pCx - 2.4, pCz + 0.8];
        const fLap = frame(lapX, lapZ, 0);
        LMK.put(matAndesite, box(fLap, 0, 0, rySc + 0.34, 18.6, 0.10, 7.0), fid);
        LMK.put(matPoolBlu,  box(fLap, 0, 0, rySc + 0.42, 18.0, 0.10, 6.4), fid);
        LMK.put(matPsCream,  box(fLap, -7.6, 0, rySc + 0.39, 2.6, 0.10, 6.0), fid); // shallow submerged sun-shelf step
        LMK.put(matPsCream,  hollowRim([
          [lapX - 9.6, lapZ - 3.8], [lapX + 9.6, lapZ - 3.8],
          [lapX + 9.6, lapZ + 3.8], [lapX - 9.6, lapZ + 3.8],
        ], rySc + 0.34, rySc + 0.66, 1.0, 0.92), fid);
        // 3) Circular kids splash pool on east deck (`pCx + 10.6, pCz + 0.8`, R = 2.4 m) with stone coping torus
        const [kidX, kidZ] = [pCx + 10.6, pCz + 0.8];
        LMK.put(matAndesite, cyl(kidX, kidZ, rySc + 0.34, 0.14, 2.55, 2.65, 20), fid);
        LMK.put(matPoolBlu,  cyl(kidX, kidZ, rySc + 0.42, 0.10, 2.20, 2.20, 20), fid);
        LMK.put(matPsCream,  new THREE.TorusGeometry(2.38, 0.24, 8, 24).rotateX(Math.PI * 0.5).translate(kidX, rySc + 0.54, kidZ), fid);
        // 4) North sun-lounger deck (5 timber-and-white resort loungers) + slatted steel-and-timber poolside cabana pergola
        for (let li = 0; li < 5; li++) {
          const lu = -10.0 + li * 3.1;
          LMK.put(matPsTerra,  box(fResP, lu, -4.75, rySc + 0.39, 0.86, 0.24, 2.15), fid);
          LMK.put(matDprWhite, box(fResP, lu, -4.65, rySc + 0.63, 0.78, 0.12, 1.92), fid);
          LMK.put(matDprWhite, box(fResP, lu, -5.32, rySc + 0.75, 0.78, 0.28, 0.55), fid);
        }
        // Poolside slatted pergola cabana on NE corner (`u = +9.4, v = -4.6`)
        {
          const fCab = frame(pCx + 9.4, pCz - 4.6, 0);
          for (const su of [-2.8, 2.8]) for (const sv of [-1.4, 1.4]) {
            LMK.put(matSencyArcade, cyl(pCx + 9.4 + su, pCz - 4.6 + sv, rySc + 0.38, 2.85, 0.09, 0.09, 8), fid);
          }
          LMK.put(matSencyArcade, box(fCab, 0, 0, rySc + 3.18, 6.2, 0.18, 3.4), fid);
          for (let lu = -2.6; lu <= 2.6; lu += 0.52) {
            LMK.put(matPsSandstone, box(fCab, lu, 0, rySc + 3.12, 0.14, 0.14, 3.05), fid);
          }
          LMK.put(matWarmAmber, box(fCab, 0, 0, rySc + 3.06, 4.4, 0.07, 0.24), fid);
          LMK.put(matDprWhite,  box(fCab, 0, -0.5, rySc + 0.42, 4.2, 0.44, 1.25), fid);
        }
        // 5) Corner architectural planter boxes with REAL 3D rooftop palms & flowering shrubs (zero green boxes!)
        const resTrees = (ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || []);
        const resShrubs = (window.__EXTRA_SHRUBS = window.__EXTRA_SHRUBS || []);
        const planterSpecs = [
          [-13.0, -5.0, 2.6, 2.6, 'shrubBloom'],
          [-13.0,  5.2, 2.6, 2.6, 'shrubPucuk'],
          [ 13.0,  5.2, 2.6, 2.6, 'shrubBloom'],
          [  4.8,  5.6, 4.6, 1.8, 'shrubGrass'],
          [ -5.5,  5.6, 5.2, 1.8, 'shrubPalm'],
        ];
        for (let pi = 0; pi < planterSpecs.length; pi++) {
          const [pu, pv, pw, pd, sKind] = planterSpecs[pi];
          const [wx, wz] = fResP.P(pu, pv);
          LMK.put(matAndesite, box(fResP, pu, pv, rySc + 0.36, pw, 0.54, pd), fid);
          LMK.put(matPsCream,  box(fResP, pu, pv, rySc + 0.86, pw + 0.14, 0.08, pd + 0.14), fid);
          const sCol = sKind === 'shrubBloom' ? [0.84, 0.28, 0.48] : sKind === 'shrubPucuk' ? [0.54, 0.22, 0.18] : [0.20, 0.52, 0.18];
          resShrubs.push([wx, rySc + 0.88, wz, pi * 1.1, 1.12, 0.78, 1.05, sCol[0], sCol[1], sCol[2], sKind]);
          if (pi < 3) {
            resTrees.push([wx, wz, 3, 0.42, 0, 3, rySc + 0.88]);
          } else {
            resShrubs.push([wx - 1.3, rySc + 0.88, wz, pi * 1.7 + 0.5, 0.96, 0.70, 0.94, 0.88, 0.64, 0.18, 'shrubBloom']);
            resShrubs.push([wx + 1.3, rySc + 0.88, wz, pi * 2.1 + 1.0, 0.96, 0.72, 0.94, 0.20, 0.50, 0.18, 'shrubPucuk']);
          }
        }
        // 6) Frameless glass safety balustrade + subtle steel stanchions along west & south terrace edges
        LMK.put(matSencyCanopyGl, box(fResP, -14.7, 0, rySc + 0.38, 0.08, 1.15, 14.4), fid);
        LMK.put(matSencyCanopyGl, box(fResP, 0, 7.2, rySc + 0.38, 29.4, 1.15, 0.08), fid);
        LMK.put(matSencyArcade,   box(fResP, -14.7, 0, rySc + 1.52, 0.12, 0.06, 14.5), fid);
        LMK.put(matSencyArcade,   box(fResP, 0, 7.2, rySc + 1.52, 29.5, 0.06, 0.12), fid);
      }

      // E) SE 30-Fan Chiller & Cooling-Tower Yard (`-3318, 4868`, verified `SAT-02`!)
      const fChl = frame(-3318.0, 4868.0, 0);
      LMK.put(matRoofDark, box(fChl, 0, 0, rySc, 32.0, 1.65, 19.0), fid);
      LMK.put(matSencyAcp, hollowRim([[-3334.5, 4858.0], [-3301.5, 4858.0], [-3301.5, 4878.0], [-3334.5, 4878.0]], rySc, rySc + 2.45, 1.0, 0.94), fid);
      for (let ix = 0; ix < 6; ix++) {
        for (let iz = 0; iz < 5; iz++) {
          const fx = -3331.0 + ix * 5.2, fz = 4860.8 + iz * 3.6;
          LMK.put(matSencyAcp, cyl(fx, fz, rySc + 1.62, 0.58, 1.25, 1.35, 10), fid);
          LMK.put(matRoofDark, cyl(fx, fz, rySc + 2.18, 0.12, 0.98, 0.98, 10), fid);
        }
      }
    }

    /* 6) 1:1 REAL 3D `APL | S E N A Y A N ∞ C I T Y` CLASSICAL SERIF MARK + LIME-GOLD INFINITY RIBBON + TWIN SILVER RAILS (Photos 2 & 3!) */
    {
      // East upper glass wall right next to Panin Tower (`[-3284,4781] -> [-3285,4804.5]`, proudly mounted in front of flush glass mullions!)
      put3DSenayanCityMark(
        LMK, mat3dScSlate, mat3dSenBlue, mat3dSenSilver, mat3dSenSilver,
        -3283.55, 22.65, 4793.5, 0.999, 0.043, 1.92, 0.40, fid, { embed: 0.72, ribbonMat: mat3dScLimeGold }
      );
      // South & North upper walls anchored strictly to verified OSM edges 37-39 (z=4904.5) & edge 5 (z=4760.2)!
      put3DSenayanCityMark(
        LMK, mat3dScSlate, mat3dSenBlue, mat3dSenSilver, mat3dSenSilver,
        -3402.0, 21.4, 4904.55, 0, 1, 1.92, 0.36, fid, { embed: 0.44, ribbonMat: mat3dScLimeGold }
      );
      put3DSenayanCityMark(
        LMK, mat3dScSlate, mat3dSenBlue, mat3dSenSilver, mat3dSenSilver,
        -3346.5, 21.4, 4760.20, 0, -1, 1.92, 0.36, fid, { embed: 0.44, ribbonMat: mat3dScLimeGold }
      );
    }

    /* Circular Illuminated SE Plaza Fountain (`w606530134` at `-3273.8, 4917.8`) */
    LMK.put(stoneLM,      cyl(-3273.8, 4917.8, -0.15, 0.60, 7.6, 7.4, 24), fid);
    LMK.put(matAndesite,  cyl(-3273.8, 4917.8, 0.44, 0.42, 6.0, 5.8, 24), fid);
    LMK.put(matPoolBlu,   cyl(-3273.8, 4917.8, 0.68, 0.20, 5.2, 5.2, 24), fid);
    LMK.put(matWarmAmber, new THREE.TorusGeometry(4.4, 0.16, 6, 20).rotateX(Math.PI * 0.5).translate(-3273.8, 0.88, 4917.8), fid);
    (ctx.state.JAKSEL_FOUNTAINS ||= []).push([-3273.8, 4917.8, 5.6, 260, 0.36]);
    void cx; void cz;
  });

  /* KANOPI VALET OCULUS SELATAN & TENGGARA SENAYAN CITY (`w1503119106` & `w1503119108`, VERIFIED `SV-10` step_51.png!) */
  addDet('w1503119106', ({ fid, ring }) => {
    // True white extruded circular-oculus porte-cochere (`-3397.7, 4915.3`, R = 4.6 m) on road-clear splayed V-columns (`roadClr >= +1.75 m`!)
    putOculusCanopy(ring, 5.35, 0.72, -3397.8, 4914.5, 4.6, matDprWhite, matPsCanopyGlass, matWarmAmber, matDprWhite, fid);
    for (const [bx, bz, dx] of [[-3414.5, 4917.8, -1.3], [-3380.5, 4917.8, 1.3], [-3406.0, 4919.0, -0.9], [-3389.5, 4919.0, 0.9]]) {
      LMK.put(matDprWhite, strutBetween(new THREE.Vector3(bx, -0.15, bz), new THREE.Vector3(bx + dx, 5.45, bz - 0.85), 0.28, 0.28), fid);
      LMK.put(matDprWhite, strutBetween(new THREE.Vector3(bx, -0.15, bz), new THREE.Vector3(bx - dx * 0.6, 5.45, bz - 0.85), 0.28, 0.28), fid);
      LMK.put(matAndesite, cyl(bx, bz, -0.15, 0.45, 0.52, 0.45, 10), fid);
    }
  });
  addDet('w1503119108', ({ fid, ring }) => {
    putOculusCanopy(ring, 5.15, 0.65, -3340.9, 4912.2, 3.2, matDprWhite, matPsCanopyGlass, matWarmAmber, matDprWhite, fid);
    for (const bx of [-3347.8, -3334.0]) {
      LMK.put(matDprWhite, strutBetween(new THREE.Vector3(bx, -0.15, 4917.5), new THREE.Vector3(bx, 5.25, 4916.2), 0.26, 0.26), fid);
      LMK.put(matAndesite, cyl(bx, 4917.5, -0.15, 0.42, 0.46, 0.40, 10), fid);
    }
  });

  /* SCTV TOWER (`w1408408526` — 102 m, VERIFIED `SAT-02` & `SV-10`!):
     - Smooth curved quarter-arc sail crown (ZERO staircase boxes!)
     - 10 Sculpted `LatheGeometry` Parabolic Satellite Uplink Broadcast Dishes in 2 neat rows!
     - TRUE 3D `SCTV` Orbital Emblem + Channel Letters (`put3DSctvMark`) on South, North & East! */
  addDet('w1408408526', ({ fid, cx, cz, ring }) => {
    const H = 102;
    const inCore = safeInset(ring, 0.55) || ring;
    LMK.put(matSencyTealG, ext([inCore], -0.15, H - 1.2), fid);
    for (let y = 30.0; y <= H - 3.0; y += 3.8) {
      LMK.put(matSencyAcp, ext([ring], y, y + 0.34), fid);
    }
    // Crisp white edge piers strictly flush inside OSM tower footprint (ZERO overlap with Senayan City!)
    for (const e of edges(ring, 12)) {
      for (const t of [0.04, 0.96]) {
        LMK.put(matDprWhite, box(e.fr, t * e.l, 0.42, 26.5, 1.35, H - 25.5, 0.92), fid);
      }
    }
    // Smooth curved quarter-arc sail parapet crown (`+11.5 m`) with OPEN-AIR West 64% broadcast terrace!
    const bnd = putQuarterArcSailCrown(ring, H, 11.5, matDprWhite, matSencyTealG, matWarmAmber, fid, {
      minX: -3384.0, maxX: -3332.8, minZ: 4880.2, maxZ: 4905.0,
    }, 0.64);
    LMK.put(matRoofDark, ext([safeInset(ring, 1.35) || inCore], H - 1.5, H + 0.25), fid);

    // 10 Sculpted Parabolic Satellite Uplink Broadcast Dishes (`SAT-02`, 100% open & sunlit on West 64% terrace!)
    for (let row = 0; row < 2; row++) {
      const dz = bnd.minZ + 6.6 + row * 11.2;
      for (let col = 0; col < 5; col++) {
        const dx = bnd.minX + 4.8 + col * 6.2;
        putParabolicDish(dx, H + 0.26, dz, 1.95 + (col % 2) * 0.26, 0.42, 0.56, matDprWhite, matDprIron, fid);
      }
    }
    // Cantilevered white glass base canopy facing South valet (`SV-10`)
    LMK.put(matDprWhite,      box(frame(-3358.0, 4907.2, 0), 0, 0, 5.4, 24.0, 0.48, 4.6), fid);
    LMK.put(matPsCanopyGlass, box(frame(-3358.0, 4907.2, 0), 0, 0, 5.88, 22.8, 0.12, 4.0), fid);

    // TRUE 3D `SCTV` Mark mounted flush on South West-bay (x=-3370.5, 100% clear of central z=4909 bump!), North & East!
    put3DSctvMark(LMK, mat3dSenSilver, mat3dSenBlue, mat3dSenOrange, mat3dSenRail, -3370.5, H - 5.2, 4905.22,  0,  1, 3.25, 0.50, fid, { embed: 0.48 });
    put3DSctvMark(LMK, mat3dSenSilver, mat3dSenBlue, mat3dSenOrange, mat3dSenRail, -3358.0, H - 5.2, 4880.02,  0, -1, 3.85, 0.52, fid, { embed: 0.48 });
    put3DSctvMark(LMK, mat3dSenSilver, mat3dSenBlue, mat3dSenOrange, mat3dSenRail, -3332.68, H - 5.2, 4891.5,  1,  0, 3.05, 0.46, fid, { embed: 0.48 });
    void cx; void cz;
  });

  /* PANIN TOWER SENAYAN CITY (`w1408408527` — 108 m, VERIFIED `SAT-02` + PHOTOS 1, 2, 3!):
     - Distinctive luminous emerald-jade reflective green glass (`matPaninGreenG`) with broad uninterrupted curtain wall
     - Thick crisp off-white precast structural piers ONLY at outer corner edges (Photos 1 & 2!) + slim dark mullions
     - Matching curved quarter-arc sail parapet crown (`+9.5 m`) + TRUE 3D `PANIN` Peak Emblem & Channel Letters! */
  addDet('w1408408527', ({ fid, cx, cz, ring }) => {
    const H = 108;
    const inCore = safeInset(ring, 0.46) || ring;
    LMK.put(matPaninGreenG, ext([inCore], -0.15, H - 1.4), fid);
    for (let y = 12.0; y <= H - 3.0; y += 3.8) {
      LMK.put(matSencyArcade, ext([ring], y, y + 0.18), fid);
    }
    // Thick crisp off-white precast structural outer corner piers ONLY + slim dark mullions across broad green glass face (1:1 Photos 1 & 2!)
    for (const e of edges(ring, 12)) {
      for (const u of [0.95, e.l - 0.95]) {
        LMK.put(matDprWhite, box(e.fr, u, 0.38, 7.6, 1.85, H - 6.2, 1.05), fid);
      }
      const nMul = Math.max(4, Math.floor((e.l - 4.0) / 2.6));
      for (let k = 1; k < nMul; k++) {
        const u = 2.0 + (k / nMul) * (e.l - 4.0);
        LMK.put(matSencyArcade, box(e.fr, u, 0.32, 7.6, 0.12, H - 9.0, 0.24), fid);
      }
    }
    const bnd = putQuarterArcSailCrown(ring, H, 9.5, matDprWhite, matPaninGreenG, matWarmAmber, fid);
    LMK.put(matRoofDark, ext([safeInset(ring, 1.25) || inCore], H - 1.4, H + 0.4), fid);
    // TRUE 3D `PANIN` Peak Shield + Channel Letters on North, South & East upper facades!
    put3DPaninMark(LMK, mat3dSenSilver, mat3dSenBlue, mat3dSenRail, -3304.4, H - 5.2, bnd.minZ - 0.08,  0, -1, 3.55, 0.48, fid, { embed: 0.46 });
    put3DPaninMark(LMK, mat3dSenSilver, mat3dSenBlue, mat3dSenRail, -3304.4, H - 5.2, bnd.maxZ + 0.08,  0,  1, 3.55, 0.48, fid, { embed: 0.46 });
    put3DPaninMark(LMK, mat3dSenSilver, mat3dSenBlue, mat3dSenRail, bnd.maxX + 0.08, H - 5.2, bnd.zMid,  1,  0, 2.65, 0.42, fid, { embed: 0.44 });
    void cx; void cz;
  });

  /* SENAYAN CITY RESIDENCE (`w1335039740` — 87.5 m): Warm travertine balconies + matching curved quarter-arc sail crown! */
  addDet('w1335039740', ({ fid, ring }) => {
    const H = 87.5, penY = 77.5;
    LMK.put(matFairGlass, ext([safeInset(ring, 0.55) || ring], -0.15, penY), fid);
    for (let y = 28.0; y <= penY - 1.5; y += 3.45) {
      LMK.put(matPsCream, ext([ring], y, y + 0.62), fid);
    }
    for (const e of edges(ring, 8)) {
      for (const t of [0.06, 0.50, 0.94]) {
        LMK.put(matPsCream, box(e.fr, t * e.l, 0.38, 26.5, 1.25, penY - 26.5, 0.85), fid);
      }
    }
    LMK.put(matFairGlass, ext([scaleR(ring, 0.88)], penY, H - 1.0), fid);
    LMK.put(w1Champ,      hollowRim(ring, penY - 0.3, penY + 1.4, 0.98, 0.91), fid);
    putQuarterArcSailCrown(scaleR(ring, 0.90), H, 6.5, matPsCream, matFairGlass, matWarmAmber, fid);
    LMK.put(matRoofDark,  ext([scaleR(ring, 0.82)], H - 1.2, H + 0.4), fid);
  });

  /* STC SENAYAN (`w119772927` — 26.6 m, VERIFIED `SAT-03` & `SV-08` step_47.png!):
     - Dark reddish-brown granite 2F podium + elevated entry steps + cantilevered glass-steel porte-cochere
     - Cream/tan horizontally banded upper walls + recessed tall vertical bronze-glass central atrium bay
     - TERRACOTTA-RED PITCHED HIP ROOF (`SAT-03`) + central skylight court + NE corner dome!
     - TRUE 3D `STC SENAYAN` channel letters + 5 dark metallic Prisma LED totems + flagpole! */
  addDet('w119772927', ({ fid, cx, cz, ring }) => {
    const H = 26.6;
    const inCore = safeInset(ring, 0.55) || ring;
    // 1) Dark reddish-brown granite 2F podium + deeply recessed retail vitrines
    LMK.put(matStcGranite, ext([ring], -0.15, 7.6), fid);
    LMK.put(matLuxShop,    ext([inCore], 1.2, 6.4), fid);
    // 2) Cream/tan horizontally banded upper walls + recessed bronze-glass strips
    LMK.put(matPsCream,    ext([ring], 7.6, H - 1.4), fid);
    LMK.put(matDprBronze,  ext([inCore], 8.6, 23.6), fid);
    for (const yB of [7.6, 11.4, 15.2, 19.0, 22.8, 25.0]) {
      LMK.put(matSencyStone, ext([ring], yB, yB + 1.05), fid);
    }
    for (const e of edges(ring, 12)) {
      const nPil = Math.max(3, Math.floor(e.l / 8.5));
      for (let k = 1; k < nPil; k++) {
        LMK.put(matSencyStone, box(e.fr, (k / nPil) * e.l, -0.18, 7.6, 0.95, H - 9.0, 0.65), fid);
      }
    }
    // 3) Tall vertical recessed bronze-glass central atrium bay + SE curved dark LED corner screen (`SV-08`)
    LMK.put(matDprBronze,    box(frame(-3219.8, 4888.0, 0), 0, 0, 7.0, 1.4, 18.0, 19.5), fid);
    LMK.put(matSencyAcp,     box(frame(-3220.4, 4888.0, 0), 0, 0, 24.8, 0.65, 0.65, 20.5), fid);
    LMK.put(matSencyLedDark, box(frame(-3218.2, 4910.0, 0), 0, 0, 9.5, 0.45, 9.8, 12.2), fid);
    // 4) Cantilevered glass-and-dark-steel West entrance porte-cochere (columns road-clear at x=-3221.4, overhead canopy overhangs drop-off!)
    const fStcP = frame(-3223.2, 4888.0, 0);
    LMK.put(matAndesite,      box(fStcP, 2.2, 0, -0.15, 3.6, 0.65, 18.0), fid);
    LMK.put(matSencyArcade,   box(fStcP, 0,   0, 6.45,  7.4, 0.52, 18.0), fid);
    LMK.put(matPsCanopyGlass, box(fStcP, 0,   0, 6.96,  6.6, 0.14, 17.0), fid);
    LMK.put(matWarmAmber,     box(fStcP, 0,   0, 6.32,  6.2, 0.12, 16.0), fid);
    for (const czCol of [4880.6, 4895.4]) {
      LMK.put(matSencyArcade, cyl(-3221.4, czCol, -0.15, 6.65, 0.28, 0.26, 8), fid);
    }
    // 5) BRIGHT TERRACOTTA-RED PITCHED HIP PERIMETER ROOF + PROUD WHITE CENTRAL SKYLIGHT ATRIUM COURT + NE CORNER DOME (`SAT-03`!)
    const ryStc = putCleanRoof(ring, H, matSencyStone, matPsRoofSand, fid, 0.85, 1.35, 0.0);
    // Warm bright terracotta (`matTerra`) pitched hip collar around perimeter leaving central skylight court proud!
    LMK.put(matTerra, polyLimasan(ring, ryStc + 0.45, 3.6, 0.25, 14.0, 14.0), fid);
    // Prominent bright white-framed glass central atrium skylight court (`SAT-03`!)
    LMK.put(matDprWhite,       box(frame(-3181.5, 4889.0, 0), 0, 0, ryStc + 3.4, 28.0, 1.55, 24.0), fid);
    LMK.put(matPsSkylightGlow, box(frame(-3181.5, 4889.0, 0), 0, 0, ryStc + 4.92, 24.5, 0.55, 20.5), fid);
    for (let dx = -9; dx <= 9; dx += 4.5) LMK.put(matDprWhite, box(frame(-3181.5 + dx, 4889.0, 0), 0, 0, ryStc + 5.45, 0.28, 0.16, 21.0), fid);
    for (let dz = -8; dz <= 8; dz += 4.0) LMK.put(matDprWhite, box(frame(-3181.5, 4889.0 + dz, 0), 0, 0, ryStc + 5.45, 25.0, 0.16, 0.28), fid);
    // Proud white drum + sculpted silver-white NE corner rotunda dome (`-3154.0, 4869.0`, verified `SAT-03`!)
    LMK.put(matDprWhite, cyl(-3154.0, 4869.0, ryStc + 2.4, 1.65, 7.1, 7.1, 20), fid);
    const gStcDome = new THREE.SphereGeometry(7.0, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
    gStcDome.scale(1, 0.65, 1);
    gStcDome.translate(-3154.0, ryStc + 4.0, 4869.0);
    LMK.put(matSencyAcp, gStcDome.toNonIndexed(), fid);
    // 6) TRUE 3D `STC SENAYAN` channel letters mounted proudly on dark granite upper West cornice header (ZERO flat sticker box!)
    LMK.put(matStcGranite, box(frame(-3220.2, 4888.0, 0), 0, 0, 23.6, 0.95, 3.1, 24.0), fid);
    put3DText(LMK, mat3dSenSilver, 'STC SENAYAN', -3220.68, 24.25, 4888.0, -1, 0, 1.85, 0.36, fid, 0.14, 0.40);
    void cx; void cz;
    // 7) 5 Dark Metallic Prisma LED Totem Pylons + Flagpole on STC raised curb (`roadClr >= +1.85 m`, ZERO Jl. Asia Afrika overlap!)
    for (const [tx, tz] of [[-3221.6, 4868.0], [-3221.6, 4878.0], [-3220.4, 4896.0], [-3220.4, 4904.0], [-3220.4, 4910.0]]) {
      const fPr = frame(tx, tz, 0);
      LMK.put(matAndesite,    box(fPr, 0, 0, -0.15, 0.72, 0.45, 1.25), fid);
      LMK.put(matSencyArcade, box(fPr, 0, 0, 0.30,  0.34, 4.2,  1.05), fid);
      LMK.put(matWarmAmber,   box(fPr, -0.18, 0, 1.2, 0.06, 2.8, 0.86), fid);
    }
    LMK.put(spireM, cyl(-3221.5, 4865.0, -0.15, 12.0, 0.08, 0.04, 6), fid);
  });
  addDet('w119772925', ({ fid, cx, cz, ring }) => {
    const H = 28.0;
    LMK.put(matDprWhite,   ext([scaleR(ring, 0.985)], -0.15, 6.5), fid);
    LMK.put(matMuliaGlass, ext([scaleR(ring, 0.95)], 6.5, H - 1.8), fid);
    for (let y = 10.5; y <= H - 3.0; y += 4.2) LMK.put(matDprWhite, ext([scaleR(ring, 0.962)], y, y + 0.55), fid);
    putCleanRoof(ring, H, matDprWhite, matRoofDark, fid, 1.15, 1.4, 0.0);
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.975), cx, cz, -1, 0, H - 1.5, 16.5, 4.2, logoPanin, {
      backing: { mat: matDprWhite, depth: 0.40, fid }, label: 'Panin Bank Senayan',
    });
  });
  /* =========================================================================
     BINUS UNIVERSITY INTERNATIONAL — JWC CAMPUS SENAYAN (w228066447, Jl. Hang Lekir I No. 6)
     + KOREKSI TETANGGA: UNIVERSITAS PROF. DR. MOESTOPO (BERAGAMA) (w228066448 & w493603621)!
     - FIX ARAH LOGO BINUS: Sebelumnya terbalik ke gang belakang Utara (0,-1)! Kini menghadap SELATAN (+Z)
       langsung ke Jl. Terusan Hang Lekir I + fasia sudut Timur menggunakan logo resmi `public/logos/binus.png`!
     - Portiko drop-off kaca-baja melayang tepat di ceruk halaman tenggara (x:-3393.5..-3374.5, z:5014..5025)
       sejajar langsung dengan jalur masuk OSM w675242235/236!
     - Bilah vertikal biru-oranye ikonik BINUS + fasad grid ACP perak-putih & curtain wall kaca biru-toska + atrium skylight!
     ========================================================================= */
  addDet('w228066447', ({ fid, ring }) => {
    const H = 21.0;
    /* Plinth granit gelap + INTI CURTAIN WALL KACA BIRU-TOSKA RESES NYATA (0.55 m di belakang pita ACP!) */
    LMK.put(matAndesite,   ext([safeInset(ring, 0.08)], -0.15, 0.95), fid);
    LMK.put(matBinusGlass, ext([safeInset(ring, 0.55)], 0.95, H - 1.45), fid);
    /* Pita spandrel ACP perak-putih menonjol berirama tiap lantai (5 lantai eksekutif modern!) */
    for (const [y0, y1] of [[0.95, 1.55], [4.35, 5.15], [7.75, 8.55], [11.15, 11.95], [14.55, 15.35], [17.95, 19.35]]) {
      LMK.put(matBinusAcp, ext([safeInset(ring, 0.08)], y0, y1), fid);
    }
    /* Pilaster vertikal grid ACP di sisi panjang + garis mahkota biru-oranye resmi BINUS */
    for (const e of edges(ring, 12)) {
      const nBay = Math.max(4, Math.floor(e.l / 5.2));
      for (let k = 0; k <= nBay; k++) {
        LMK.put(matBinusAcp, box(e.fr, (k / nBay) * e.l, -0.26, 0.95, 0.46, H - 1.5, 0.62), fid);
      }
    }
    LMK.put(matBinusBlue,   hollowParapet(ring, H - 1.65, H - 0.45, 0.04, 0.95), fid);
    LMK.put(matBinusOrange, hollowParapet(ring, H - 0.45, H + 0.05, 0.08, 0.65), fid);
    const ry = putCleanRoof(ring, H, matBinusAcp, matRoofDark, fid, 1.15, 1.35, 0.0);

    /* Bilah aksen vertikal arsitektural BIRU + ORANYE BINUS membingkai sudut utama SE (-3393.5, 5025.0) */
    const fFin = frame(-3393.4, 5025.1, 0);
    LMK.put(matBinusBlue,   box(fFin, -0.9, 0.25, 0.9, 1.35, H - 0.6, 0.85), fid);
    LMK.put(matBinusOrange, box(fFin,  0.1, 0.35, 0.9, 0.55, H - 0.3, 0.95), fid);
    LMK.put(matBinusBlue,   box(frame(-3432.0, 5025.0, 0), 0.7, 0.25, 0.9, 1.4, H - 0.8, 0.85), fid);

    /* Skylight atrium kaca tengah + penthouse HVAC + panel surya di atap blok barat BINUS JWC */
    const fRoofB = frame(-3412.5, 5005.0, 0);
    LMK.put(matBinusAcp,  box(fRoofB, -8.5, -2.0, ry, 14.0, 2.4, 12.0), fid);
    LMK.put(matCyanGlass, box(fRoofB,  6.5,  1.0, ry, 11.5, 1.65, 16.0), fid);
    LMK.put(matBinusAcp,  box(fRoofB,  6.5,  1.0, ry + 1.60, 12.0, 0.24, 16.5), fid);
    LMK.put(matPsSolar,   box(frame(-3384.0, 5001.5, 0), 0, 0, ry + 0.25, 10.5, 0.24, 14.5), fid);

    /* PORTIKO DROP-OFF KACA-BAJA KANTILEVER di ceruk SE (x:-3393.5..-3374.5, z:5014..5025.5) menghadap Jl. Hang Lekir I! */
    const fDrop = frame(-3384.0, 5019.8, 0);
    LMK.put(stoneLM,        box(fDrop, 0, 0, 0.06, 19.2, 0.16, 12.2), fid);
    LMK.put(matBinusGlass,  box(fDrop, 0, -5.2, 0.22, 16.5, 4.4, 1.2), fid);
    LMK.put(matBinusAcp,    box(fDrop, 0, 0.4, 4.55, 18.6, 0.56, 11.4), fid);
    LMK.put(matCyanGlass,   box(fDrop, 0, 0.4, 5.12, 15.6, 0.24, 8.6), fid);
    LMK.put(matBinusOrange, box(fDrop, 0, 6.05, 4.50, 18.8, 0.26, 0.28), fid);
    LMK.put(matWarmAmber,   box(fDrop, 0, 0.4, 4.42, 15.8, 0.12, 8.4), fid);
    for (const du of [-8.2, 0, 8.2]) {
      LMK.put(matSencyAcp, cyl(-3384.0 + du, 5024.8, 0.18, 4.4, 0.24, 0.22, 10), fid);
    }
    /* LOGO RESMI `BINUS UNIVERSITY INTERNATIONAL` (public/logos/binus.png) MENONJOL BERSIH DI DEPAN MULLION ACP! */
    mountLogoOnFrame(ctx, frame(-3412.8, 5025.92, 0), 0, 0, 17.6, 19.8, 7.1, 0, logoBinusOfficial, {
      mat: matBinusBlue, depth: 0.46, fid, label: 'BINUS JWC South Main Facade',
    });
    mountLogoOnFrame(ctx, fDrop, 0, 6.32, 5.55, 10.6, 3.8, 0, logoBinusOfficial, {
      mat: matBinusBlue, depth: 0.28, fid, label: 'BINUS JWC Drop-off Canopy',
    });
    mountLogoOnFrame(ctx, frame(-3373.58, 5001.8, 0), 0, 0, 17.6, 15.0, 5.4, Math.PI * 0.5, logoBinusOfficial, {
      mat: matBinusBlue, depth: 0.42, fid, label: 'BINUS JWC East Approach Facade',
    });
  });

  /* UNIVERSITAS PROF. DR. MOESTOPO (BERAGAMA) (w228066448 gedung utama bentuk-U 18.5 m + w493603621 paviliun tengah 9.5 m)
     — DIPISAHKAN AKURAT DARI BINUS JWC (dulu salah dilabeli "BINUS West Wing"!) */
  addDet('w228066448', ({ fid, ring }) => {
    const H = 18.5;
    LMK.put(matAndesite,    ext([safeInset(ring, 0.08)], -0.15, 1.05), fid);
    LMK.put(matDprBronze,   ext([safeInset(ring, 0.52)], 1.05, H - 1.45), fid);
    for (const [y0, y1] of [[1.05, 1.85], [4.75, 5.65], [8.55, 9.45], [12.35, 13.25], [15.75, 17.05]]) {
      LMK.put(matPsCream, ext([safeInset(ring, 0.08)], y0, y1), fid);
    }
    LMK.put(matMoestopoMar, hollowParapet(ring, H - 1.85, H - 0.35, 0.04, 1.05), fid);
    for (const e of edges(ring, 10)) {
      const nP = Math.max(3, Math.floor(e.l / 5.6));
      for (let k = 1; k < nP; k++) LMK.put(matPsCream, box(e.fr, (k / nP) * e.l, -0.26, 1.05, 0.52, H - 1.9, 0.65), fid);
    }
    putCleanRoof(ring, H, matPsCream, matRoofDark, fid, 1.05, 1.30, 0.0);
    /* Papan resmi Universitas Prof. Dr. Moestopo menonjol bersih menghadap selatan ke Jl. Terusan Hang Lekir I */
    mountLogoOnFrame(ctx, frame(-3490.0, 5030.78, 0), 0, 0, 16.0, 21.5, 4.6, 0, signMoestopo, {
      mat: matMoestopoMar, depth: 0.44, fid, label: 'Universitas Moestopo South',
    });
  });

  addDet('w493603621', ({ fid, ring }) => {
    const H = 9.2;
    LMK.put(matAndesite,    ext([safeInset(ring, 0.08)], -0.15, 0.85), fid);
    LMK.put(matDprBronze,   ext([safeInset(ring, 0.45)], 0.85, H - 0.85), fid);
    for (const [y0, y1] of [[0.85, 1.55], [4.45, 5.25], [7.85, 8.65]]) LMK.put(matPsCream, ext([safeInset(ring, 0.10)], y0, y1), fid);
    LMK.put(matMoestopoMar, ext([scaleR(ring, 1.02)], H - 0.85, H - 0.10), fid);
    LMK.put(matTerra,       polyLimasan(scaleR(ring, 1.045), H - 0.05, 2.8, 0.35, 3.6, 4), fid);
  });

  /* FX SUDIRMAN (w119772918 — FULL own:true persis foto fx_sudirman.jpg:
     drum kaca elips miring bermullion perak + kanopi bundar + pita geometris + logo fX!) */
  addDet('w119772918', ({ fid, cx, cz, ring, f, o }) => {
    const H = 36.0;
    /* Podium belakang ACP putih-perak + pita aksen geometris modern */
    LMK.put(matSencyAcp, ext([scaleR(ring, 0.96)], -0.15, H - 1.2), fid);
    LMK.put(matFxAccent, ext([scaleR(ring, 0.975)], 4.8, 7.6), fid);
    LMK.put(matRoofDark, ext([scaleR(ring, 0.88)], H - 1.0, H + 0.4), fid);
    /* Drum kaca elips miring ikonik fX menghadap Jl. Jenderal Sudirman (+x/+u) */
    const rx = Math.min(20, Math.max(12, o.W * 0.34)), rz = Math.min(24, Math.max(14, o.L * 0.32));
    const [dxC, dzC] = f.P(o.L * 0.16, 0);
    const gDrum = new THREE.CylinderGeometry(1.06, 0.94, 29.0, 24).scale(rx, 1, rz).rotateY(f.ry).translate(dxC, 19.5, dzC);
    LMK.put(matGbkGlass, gDrum, fid);
    for (let y = 7.5; y <= 33.5; y += 4.3) {
      LMK.put(matSencyAcp, new THREE.CylinderGeometry(1.07, 1.05, 0.48, 24).scale(rx * (0.94 + (y / 34) * 0.11), 1, rz * (0.94 + (y / 34) * 0.11)).rotateY(f.ry).translate(dxC, y, dzC), fid);
    }
    /* Kanopi bundar drop-off perak + menara fX Residence putih di belakang */
    LMK.put(matSencyAcp, new THREE.CylinderGeometry(1.18, 1.18, 0.95, 24).scale(rx, 1, rz).rotateY(f.ry).translate(dxC, 5.4, dzC), fid);
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.975), cx, cz, 1, 0, 24.0, 16, 4.8, logoFx, {
      backing: { mat: matRoofDark, depth: 0.45, fid }, label: 'fX Sudirman East',
    });
  });

  /* RATU PLAZA (w119772917 — Stepped Travertine Mall + Iconic 30F Ratu Plaza Office Tower!),
     PANIN BANK CENTER (w119772916 — Concave-Safe Overhaul + Banking Colonnade + Penthouse + Plaza!),
     SUMMITMAS I & II (w227442903, w119744459), KEMENDIKBUD (w122159938) */
  addDet('w119772917', ({ fid, cx, cz, ring }) => {
    const H = 24.5;
    LMK.put(matPsCream,   ext([safeInset(ring, 0.15)], -0.15, H - 1.2), fid);
    LMK.put(matLuxShop,   ext([safeInset(ring, 0.10)], 1.6, 7.6), fid);
    LMK.put(matDprBronze, ext([safeInset(ring, 0.12)], 8.6, 20.6), fid);
    for (let y = 7.6; y <= 21.0; y += 3.8) LMK.put(matPsCream, ext([ring], y, y + 1.02), fid);
    const ryRp = putCleanRoof(ring, H, matPsCream, matRoofDark, fid, 1.15, 1.55, 0.0);
    /* Skylight atrium kaca tengah podium Ratu Plaza */
    LMK.put(matPsSkylightGlow, box(frame(cx - 12, cz + 6, 0.45), 0, 0, ryRp + 0.1, 32.0, 2.2, 16.0), fid);
    /* Menara Perkantoran 30 Lantai Ratu Plaza Office Tower (h = 112 m) bangkit di sudut utara-timur podium! */
    const txR = cx + 22.0, tzR = cz - 14.0, twH = 112.0;
    const fRt = frame(txR, tzR, 0.42);
    LMK.put(matDprBronze, box(fRt, 0, 0, H, 34.0, twH - H - 3.5, 28.0), fid);
    for (let y = H + 3.5; y <= twH - 4.0; y += 3.85) {
      LMK.put(matPsCream, box(fRt, 0, 0, y, 35.0, 0.92, 29.0), fid);
    }
    for (const du of [-17.2, -5.8, 5.8, 17.2]) {
      for (const sd of [-1, 1]) LMK.put(matPsCream, box(fRt, du, sd * 14.2, H, 1.65, twH - H, 1.1), fid);
    }
    LMK.put(matPsCream,   box(fRt, 0, 0, twH - 3.5, 35.4, 5.2, 29.4), fid);
    LMK.put(matRoofDark,  box(fRt, 0, 0, twH + 1.4, 31.6, 0.65, 25.6), fid);
    LMK.put(matPsCream,   box(fRt, 0, 0, twH + 2.0, 16.0, 3.6, 12.0), fid);
    const signRatu = mkSenSign('ratuPlazaSign', 'RATU PLAZA', 'JL. JEND. SUDIRMAN KAV. 9 · SENAYAN', '#2a241e', '#f7efe0', '#c8a252', 768, 176);
    mountLogoOnFrame(ctx, fRt, 0, 15.0, twH - 0.8, 22.0, 4.4, 0, signRatu, { mat: matPsCream, depth: 0.42, fid, label: 'Ratu Plaza Tower' });
  });

  addDet('w119772916', ({ fid, cx, cz, ring }) => {
    const H = 48.0;
    /* Podium kolonade granit & vitrin perbankan 2 lantai + sayap kaca biru-perak lengkung-V dengan concave-safe parapet! */
    LMK.put(matSencyAcp,   ext([safeInset(ring, 0.15)], -0.15, 8.6), fid);
    LMK.put(matAndesite,   ext([ring], -0.05, 1.4), fid);
    LMK.put(matLuxShop,    ext([safeInset(ring, 0.08)], 1.4, 7.6), fid);
    LMK.put(matMuliaGlass, ext([safeInset(ring, 0.65)], 8.6, H - 2.4), fid);
    for (let y = 12.0; y <= H - 3.0; y += 4.0) {
      LMK.put(matSencyAcp, ext([safeInset(ring, 0.25)], y, y + 0.68), fid);
    }
    /* Mullion sirip perak vertikal & pilar kolonade granit lantai dasar */
    for (const e of edges(ring, 12)) {
      const nM = Math.max(2, Math.floor(e.l / 6.8));
      for (let k = 1; k < nM; k++) {
        LMK.put(matSencyAcp, box(e.fr, (k / nM) * e.l, -0.32, 8.6, 0.42, H - 10.6, 0.68), fid);
      }
      const nC = Math.max(2, Math.floor(e.l / 10.5));
      for (let k = 1; k < nC; k++) {
        LMK.put(matDprWhite, box(e.fr, (k / nC) * e.l, -0.22, 0.1, 1.05, 8.6, 0.95), fid);
      }
    }
    const ryPn = putCleanRoof(ring, H, matSencyAcp, matRoofDark, fid, 1.45, 1.55, 0.0);
    /* Pita cahaya tipis perak-biru di bibir mahkota + rumah mekanikal chiller rapi (mengisi atap yang tadinya kosong!) */
    LMK.put(matSencyAcp,  box(frame(-3096, 4918, 0.18), 0, 0, ryPn, 24.0, 3.6, 12.5), fid);
    LMK.put(matRoofDark,  box(frame(-3096, 4918, 0.18), 0, 0, ryPn + 3.6, 21.0, 0.45, 10.0), fid);
    LMK.put(matSencyAcp,  box(frame(-3070, 4912, -0.45), 0, 0, ryPn, 14.0, 2.8, 9.5), fid);
    /* Kanopi masuk utama kaca-perak + pelataran granit bersih menghadap Bundaran Senayan (+z) */
    const fPnEnt = frame(-3098.0, 4940.5, 0.12);
    LMK.put(stoneLM,       box(fPnEnt, 0, 4.0, 0.08, 74.0, 0.14, 16.0), fid);
    LMK.put(matSencyAcp,   box(fPnEnt, 0, 1.5, 6.2, 22.0, 0.85, 8.5), fid);
    LMK.put(matCyanGlass,  box(fPnEnt, 0, 1.5, 7.05, 18.0, 0.26, 6.4), fid);
    LMK.put(matWarmAmber,  box(fPnEnt, 0, 1.5, 6.02, 19.5, 0.16, 7.0), fid);
    for (const du of [-9.0, 9.0]) LMK.put(matDprWhite, cyl(...fPnEnt.P(du, 4.6), 0.18, 6.0, 0.36, 0.34, 10), fid);
    mountLogoFlushOnRing(ctx, safeInset(ring, 0.20), cx, cz, 0, 1, H - 1.2, 20.5, 5.0, logoPanin, {
      backing: { mat: matDprWhite, depth: 0.42, fid }, label: 'Panin Bank Center South',
    });
    mountLogoFlushOnRing(ctx, safeInset(ring, 0.20), cx, cz, 1, 0.4, H - 1.2, 18.0, 4.4, logoPanin, {
      backing: { mat: matDprWhite, depth: 0.42, fid }, label: 'Panin Bank Center East',
    });
  });

  /* Paviliun & Kanopi Lobi Panin Bank Center (w659759472 & w659759479 — hilangkan kotak gelap berantakan di kaki Panin!) */
  addDet('w659759472', ({ fid, ring }) => {
    LMK.put(matSencyAcp,  ext([ring], 4.0, 4.55), fid);
    LMK.put(matCyanGlass, ext([safeInset(ring, 1.0)], 4.52, 4.76), fid);
  });
  addDet('w659759479', ({ fid, ring }) => {
    LMK.put(matSencyAcp, ext([safeInset(ring, 0.15)], -0.15, 7.6), fid);
    LMK.put(matLuxShop,  ext([safeInset(ring, 0.10)], 1.4, 5.8), fid);
    putCleanRoof(ring, 7.6, matSencyAcp, matRoofDark, fid, 0.65, 1.0, 0.0);
  });

  for (const [id, H] of [['w227442903', 79], ['w119744459', 75]]) {
    addDet(id, ({ fid, ring }) => {
      LMK.put(matFairStone, ext([scaleR(ring, 0.98)], -0.15, 11.0), fid);
      LMK.put(matDprBronze, ext([scaleR(ring, 0.92)], 11.0, H - 4.0), fid);
      for (let y = 14.5; y <= H - 4.5; y += 3.9) LMK.put(matFairStone, ext([scaleR(ring, 0.945)], y, y + 0.82), fid);
      LMK.put(matFairStone, hollowRim(ring, H - 4.0, H + 1.8, 0.95, 0.86), fid);
      LMK.put(matRoofDark,  ext([scaleR(ring, 0.86)], H - 1.2, H + 0.6), fid);
    });
  }
  addDet('w122159938', ({ fid, ring }) => {
    const H = 79;
    LMK.put(matDprWhite,  ext([scaleR(ring, 0.98)], -0.15, 10.0), fid);
    LMK.put(matDprBronze, ext([scaleR(ring, 0.91)], 10.0, H - 4.5), fid);
    for (let y = 13.5; y <= H - 5.0; y += 3.7) LMK.put(matDprWhite, ext([scaleR(ring, 0.95)], y, y + 0.78), fid);
    LMK.put(matDprWhite,  hollowRim(ring, H - 4.5, H + 1.5, 0.96, 0.87), fid);
    LMK.put(matRoofDark,  ext([scaleR(ring, 0.87)], H - 1.5, H + 0.4), fid);
  });

  /* =========================================================================
     9) BUNDARAN SENAYAN · PATUNG PEMUDA MEMBANGUN (-3103.5, 5046.0 TRUE OSM CENTER!)
        + TEROWONGAN & KANOPI TRANSISI MRT SISINGAMANGARAJA (w1299042491, 326 m!)
        + PINTU MASUK MRT SENAYAN MASTERCARD
        + KEMENTERIAN ATR/BPN (SW) & KEMENPANRB (EAST) ARCHITECTURAL OVERHAUL!
     ========================================================================= */
  {
    /* A) BUNDARAN SENAYAN: PULAU TAMAN TETES AIR (w367667398) + KOLAM AIR MANCUR BERTINGKAT (w119773144)
          + MONUMEN PATUNG PEMUDA MEMBANGUN 25 M (IMAM SUPARDI & MUNIR PAMUNCAK, 1972)! */
    const bx = -3103.5, bz = 5046.0;
    const fid = addFeat('m', { id: 'jaksel_bundaran_senayan', n: 'Bundaran Senayan · Patung Pemuda Membangun', t: 'monument', h: 25 }, [bx, bz], 24);

    /* 1. Pulau Taman Tetes Air Bundaran Senayan mengikuti persis poligon OSM w367667398 (22 titik) + lis andesit-putih */
    const rParkBs = REC.a ? REC.a.find(x => x.id === 'w367667398') : null;
    if (rParkBs && rParkBs.r) {
      const rgPk = ctx.orient([ctx.pts2(rParkBs.r[0])])[0];
      LMK.put(matAndesite, ext([rgPk], -0.10, 0.56), fid);
      LMK.put(matDprWhite, ext([safeInset(rgPk, 0.45)], 0.52, 0.66), fid);
      const lawnR = safeInset(rgPk, 1.35);
      if (lawnR && lawnR.length >= 4) LMK.put(matGbkTurf, ext([lawnR], 0.62, 0.72), fid);
    }
    /* Parterre taman tropis formal di haluan utara tetes air (z = 5012..5029, 100% di luar kolam R = 17.6 m!) */
    {
      const fProw = frame(-3092.5, 5022.0, -0.45);
      LMK.put(matHedgeRed, box(fProw, 0, 0, 0.72, 12.5, 0.58, 4.4), fid);
      LMK.put(matHedgeGrn, box(fProw, 0, 0, 0.72, 15.6, 0.44, 7.2), fid);
      LMK.put(matDprWhite, box(fProw, 0, 0, 0.72, 17.2, 0.24, 8.6), fid);
      /* 3 tanaman hias sikas / palem kipas rendah terpangkas rapi & 8 bollard cahaya taman */
      for (const [px, pz] of [[-3088.5, 5016.5], [-3095.5, 5023.0], [-3085.5, 5025.5]]) {
        LMK.put(matPsTerra, cyl(px, pz, 0.72, 0.46, 1.35, 1.15, 12), fid);
        LMK.put(matLeafL,   new THREE.SphereGeometry(1.65, 8, 7).scale(1, 0.75, 1).translate(px, 1.85, pz), fid);
      }
      for (const [lx, lz] of [
        [-3086, 5013], [-3096, 5018], [-3106, 5023], [-3083, 5023],
        [-3082, 5033], [-3116, 5030],
      ]) {
        LMK.put(matDprIron,   cyl(lx, lz, 0.64, 0.88, 0.11, 0.10, 6), fid);
        LMK.put(matWarmAmber, cyl(lx, lz, 1.46, 0.18, 0.13, 0.13, 6), fid);
      }
    }

    /* 2. Kolam Air Mancur Granit Bertingkat 2-Tahap (R luar 17.6 m, persis w119773144 -> AIR BIRU-TOSKA JERNIH DI ATAS BATU!) */
    LMK.put(matAndesite,  cyl(bx, bz, -0.05, 0.85, 17.6, 17.3, 40), fid);
    LMK.put(matAndesite,  new THREE.CylinderGeometry(17.55, 17.55, 0.30, 40, 1, true).translate(bx, 0.90, bz), fid);
    LMK.put(matDprWhite,  new THREE.TorusGeometry(17.15, 0.38, 8, 40).rotateX(Math.PI * 0.5).translate(bx, 1.06, bz), fid);
    LMK.put(matPoolBlu,   cyl(bx, bz, 0.80, 0.18, 16.85, 16.85, 40), fid); /* permukaan air biru-toska jernih (top = 0.98 m!) */
    /* 24 rusuk batu penopang tepi luar kolam + 24 lampu sorot bawah air hangat + 16 nosel semburan perunggu */
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      const frR = frame(bx + Math.cos(a) * 17.35, bz + Math.sin(a) * 17.35, a);
      LMK.put(matDprWhite,  box(frR, 0, 0, 0.15, 0.72, 0.96, 0.52), fid);
      LMK.put(matWarmAmber, new THREE.SphereGeometry(0.24, 6, 5).translate(bx + Math.cos(a) * 16.1, 1.08, bz + Math.sin(a) * 16.1), fid);
      if (k % 3 === 0) {
        const nx = bx + Math.cos(a) * 13.8, nz = bz + Math.sin(a) * 13.8;
        LMK.put(matBronzeSculpt, cyl(nx, nz, 0.84, 0.45, 0.22, 0.14, 8), fid);
        LMK.put(matFoamWhite,    cyl(nx, nz, 1.02, 0.10, 0.88, 0.58, 10), fid);
      }
    }
    /* Cincin buih semburan air melingkar + kolam kaskade teratai tengah (R = 9.4 m, air top = 1.86 m!) */
    LMK.put(matFoamWhite, new THREE.TorusGeometry(11.6, 0.32, 6, 36).rotateX(Math.PI * 0.5).translate(bx, 1.04, bz), fid);
    LMK.put(matAndesite,  cyl(bx, bz, 0.85, 0.86, 9.5, 9.2, 32), fid);
    LMK.put(matDprWhite,  new THREE.TorusGeometry(9.2, 0.30, 8, 32).rotateX(Math.PI * 0.5).translate(bx, 1.88, bz), fid);
    LMK.put(matPoolBlu,   cyl(bx, bz, 1.70, 0.16, 8.95, 8.95, 32), fid);
    LMK.put(matFoamWhite, new THREE.TorusGeometry(6.1, 0.26, 6, 28).rotateX(Math.PI * 0.5).translate(bx, 1.90, bz), fid);

    /* 3. PEDESTAL MODERNIS BERALUR 8 SIRIP MELENGKUNG (LatheGeometry hiperbolik + 8 sirip proyeksi — NOL tumpukan silinder!) */
    LMK.put(matAndesite, cyl(bx, bz, 1.72, 1.25, 5.4, 4.9, 16), fid);
    LMK.put(matDprWhite, cyl(bx, bz, 2.95, 0.85, 4.75, 4.25, 16), fid);
    LMK.put(matBronzeSculpt, new THREE.TorusGeometry(4.42, 0.14, 6, 24).rotateX(Math.PI * 0.5).translate(bx, 3.35, bz), fid);
    /* Profil hiperbolik mulus (pinggang ramping di y=7.6 m lalu melebar megah menopang mahkota patung!) */
    const pedPts = [
      new THREE.Vector2(3.85, 3.75), new THREE.Vector2(3.10, 4.60), new THREE.Vector2(2.45, 5.80),
      new THREE.Vector2(2.12, 7.20), new THREE.Vector2(2.18, 8.40), new THREE.Vector2(2.58, 9.55),
      new THREE.Vector2(3.38, 10.55), new THREE.Vector2(3.62, 11.25), new THREE.Vector2(0.01, 11.35),
    ];
    const gPed = new THREE.LatheGeometry(pedPts, 24).translate(bx, 0, bz);
    LMK.put(matDprWhite, gPed.toNonIndexed(), fid);
    /* 8 Sirip beton vertikal lengkung megah memeluk pinggang pedestal + 8 lampu sorot uplight monumen */
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI * 0.125;
      const fFin = frame(bx, bz, a);
      /* Sirip bertingkat mengikuti kurva hiperbolik pedestal */
      LMK.put(matWhiteClean, box(fFin, 3.05, 0, 3.75, 1.45, 1.85, 0.52), fid);
      LMK.put(matWhiteClean, box(fFin, 2.55, 0, 5.55, 1.15, 2.65, 0.46), fid);
      LMK.put(matWhiteClean, box(fFin, 2.75, 0, 8.15, 1.35, 2.45, 0.48), fid);
      LMK.put(matWarmAmber,  new THREE.SphereGeometry(0.28, 6, 5).translate(bx + Math.cos(a) * 4.25, 3.88, bz + Math.sin(a) * 4.25), fid);
    }
    /* Mahkota plinth patung berlis perunggu */
    LMK.put(matDprWhite,     cyl(bx, bz, 11.15, 0.65, 3.72, 3.55, 16), fid);
    LMK.put(matBronzeSculpt, new THREE.TorusGeometry(3.64, 0.12, 6, 20).rotateX(Math.PI * 0.5).translate(bx, 11.45, bz), fid);

    /* 4. PATUNG PEMUDA MEMBANGUN HEROIK 13.5 M (y = 11.75 -> 25.2 m, menghadap NNE ke Jl. Jend. Sudirman!)
          Pose dinamis Soviet-Realis: kaki melangkah menerjang ke depan, torso kekar melengkung,
          kepala mendongak berseru, DUA lengan terangkat tinggi menyangga PIRING API & API ABADI berkobar! */
    const stYaw = -0.34; /* menghadap NNE sepanjang sumbu Jl. Jend. Sudirman */
    const fSt = frame(bx, bz, stYaw);
    const putLimb = (pA, pB, rA, rB, mat = matPemudaTerrazzo) => {
      const a = new THREE.Vector3(...pA), b = new THREE.Vector3(...pB);
      const dir = b.clone().sub(a), len = dir.length();
      if (len < 0.05) return;
      const g = new THREE.CylinderGeometry(rB, rA, len, 10);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      g.applyQuaternion(q);
      const m = a.clone().add(b).multiplyScalar(0.5);
      g.translate(m.x, m.y, m.z);
      LMK.put(mat, g.toNonIndexed(), fid);
    };
    const S3 = (u, y, v) => { const [wx, wz] = fSt.P(u, v); return [wx, y, wz]; };
    /* Alas tumpuan organik figur & lipatan kain heroik */
    LMK.put(matPemudaTerrazzo, cyl(bx, bz, 11.72, 0.55, 2.35, 1.95, 14), fid);
    /* Kaki kanan (belakang menumpu kuat) & kaki kiri (depan menekuk menerjang ke depan +v = NNE!) */
    putLimb(S3(-0.75, 12.1, -1.05), S3(-0.55, 14.3, -0.55), 0.50, 0.42);
    putLimb(S3(-0.55, 14.3, -0.55), S3(-0.38, 16.4, -0.10), 0.56, 0.48);
    putLimb(S3( 0.72, 12.1,  0.95), S3( 0.65, 14.4,  1.05), 0.50, 0.42);
    putLimb(S3( 0.65, 14.4,  1.05), S3( 0.36, 16.4,  0.15), 0.58, 0.48);
    /* Panggul, pinggang & torso kekar melengkung heroik ke atas-depan */
    putLimb(S3(0.0, 16.1, 0.0), S3(0.0, 18.8, 0.28), 1.02, 1.18);
    /* Dada & bahu lebar berotot */
    const [shX, shZ] = fSt.P(0, 0.32);
    LMK.put(matPemudaTerrazzo, new THREE.SphereGeometry(1.18, 12, 10).scale(1.22, 0.85, 0.78).rotateY(fSt.ry).translate(shX, 18.85, shZ), fid);
    /* Leher & kepala mendongak heroik */
    putLimb(S3(0.0, 19.3, 0.32), S3(0.0, 20.1, 0.38), 0.42, 0.38);
    const [hdX, hdZ] = fSt.P(0, 0.44);
    LMK.put(matPemudaTerrazzo, new THREE.SphereGeometry(0.66, 12, 10).scale(0.88, 1.08, 0.96).rotateY(fSt.ry).translate(hdX, 20.65, hdZ), fid);
    /* Lengan kiri & kanan terangkat melengkung menyangga Piring Api di atas kepala! */
    putLimb(S3(-1.18, 19.1, 0.26), S3(-1.72, 20.4, 0.20), 0.40, 0.34);
    putLimb(S3(-1.72, 20.4, 0.20), S3(-1.25, 21.85, 0.36), 0.34, 0.28);
    putLimb(S3( 1.18, 19.1, 0.36), S3( 1.68, 20.5, 0.42), 0.40, 0.34);
    putLimb(S3( 1.68, 20.5, 0.42), S3( 1.18, 21.90, 0.42), 0.34, 0.28);
    /* PIRING API IKONIK ("Pizza Platter", R = 2.05 m cekung di atas kedua tangan!) */
    const [plX, plZ] = fSt.P(0.0, 0.40);
    LMK.put(matPemudaTerrazzo, cyl(plX, plZ, 21.75, 0.38, 1.25, 2.05, 18), fid);
    LMK.put(matBronzeSculpt,   new THREE.TorusGeometry(2.02, 0.16, 8, 22).rotateX(Math.PI * 0.5).translate(plX, 22.12, plZ), fid);
    /* API ABADI BERKOBAR DINAMIS (7 lidah api spiral perunggu-emas & inti cahaya hangat malam!) */
    LMK.put(matFlameCore, new THREE.ConeGeometry(1.12, 3.25, 10).translate(plX, 23.72, plZ), fid);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const gT = new THREE.ConeGeometry(0.46, 2.15 + (k % 2) * 0.55, 7);
      gT.rotateZ(0.24); gT.rotateY(a);
      gT.translate(plX + Math.cos(a) * 0.62, 23.15, plZ + Math.sin(a) * 0.62);
      LMK.put(k % 2 === 0 ? matFlameCore : w1Champ, gT, fid);
    }

    /* Semburan air mancur bertingkat di pusat akurat (-3103.5, 5046.0) + 4 jet satelit */
    (ctx.state.JAKSEL_FOUNTAINS ||= []).push([bx, bz, 12.8, 560, 0.44]);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.4;
      ctx.state.JAKSEL_FOUNTAINS.push([bx + Math.cos(a) * 12.2, bz + Math.sin(a) * 12.2, 5.2, 160, 0.30]);
    }

    /* 8 Tiang Lampu Hias Protokol Bundaran Senayan di trotoar terluar (teratur rapi, NOL tabrak jalan/kanopi!) */
    for (const [lx, lz] of [
      [-3134, 5012], [-3074, 5004], [-3058, 5032], [-3062, 5066],
      [-3094, 5088], [-3130, 5082], [-3148, 5052], [-3142, 5026],
    ]) {
      LMK.put(matDprIron,   cyl(lx, lz, 0.15, 7.6, 0.22, 0.14, 8), fid);
      LMK.put(matDprIron,   cyl(lx, lz, 0.15, 0.9, 0.42, 0.34, 8), fid);
      LMK.put(matWarmAmber, new THREE.SphereGeometry(0.42, 8, 6).translate(lx, 7.92, lz), fid);
    }

    /* B) PINTU MASUK STASIUN MRT SENAYAN MASTERCARD (2 Paviliun Kanopi Lengkung Kaca-Perak + Totem M!) */
    const signMrtSny = mkSenSign('mrtSenayanEnt', 'STASIUN MRT SENAYAN', 'MASTERCARD · PINTU MASUK BUNDARAN', '#0c4a8a', '#ffffff', '#1a9c5a', 768, 176);
    for (const [ex, ez, eyaw] of [[-3044.0, 4950.5, 0.62], [-2976.0, 4944.0, -2.52]]) {
      const fEn = frame(ex, ez, eyaw);
      LMK.put(stoneLM,       box(fEn, 0, 0, 0.10, 15.5, 0.22, 7.6), fid);
      LMK.put(matAndesite,   box(fEn, 0, 0, 0.30, 11.8, 0.95, 5.2), fid);
      LMK.put(matRoofDark,   box(fEn, 0.4, 0, 0.32, 10.6, 0.98, 4.0), fid); /* lubang tangga turun eskalator */
      LMK.put(matCyanGlass,  box(fEn, 0, -2.6, 1.25, 12.2, 2.4, 0.18), fid);
      LMK.put(matCyanGlass,  box(fEn, 0,  2.6, 1.25, 12.2, 2.4, 0.18), fid);
      /* Atap kanopi baja perak-putih melandai dinamis khas MRT Jakarta + soffit LED hangat + lis biru-hijau */
      const gCan = new THREE.BoxGeometry(14.2, 0.36, 6.8);
      gCan.rotateZ(0.11); gCan.rotateY(fEn.ry);
      gCan.translate(ex, 4.35, ez);
      LMK.put(matSencyAcp, gCan, fid);
      LMK.put(matMrtBlueFascia, box(fEn, -6.9, 0, 3.65, 0.38, 0.82, 6.9), fid);
      LMK.put(matMrtGreenAcc,   box(fEn, -6.9, 0, 3.30, 0.42, 0.26, 6.9), fid);
      LMK.put(matWarmAmber,     box(fEn, 0, 0, 3.92, 11.8, 0.16, 4.8), fid);
      for (const du of [-5.4, 0, 5.4]) {
        for (const sd of [-2.6, 2.6]) LMK.put(matSencyAcp, cyl(...fEn.P(du, sd), 0.3, 3.95, 0.16, 0.14, 8), fid);
      }
      /* Totem pylon biru-hijau MRT di mulut eskalator */
      LMK.put(matMrtBlueFascia, box(fEn, -8.4, 2.6, 0.22, 0.52, 5.2, 1.15), fid);
      LMK.put(matMrtGreenAcc,   box(fEn, -8.4, 2.6, 4.95, 0.56, 0.45, 1.20), fid);
      mountLogoOnFrame(ctx, fEn, 0, 3.48, 4.35, 9.6, 1.45, 0, signMrtSny, { mat: matMrtBlueFascia, depth: 0.24, fid, label: 'MRT Senayan Portal' });
    }
  }

  /* C) TEROWONGAN & KANOPI TRANSISI MRT SISINGAMANGARAJA (w1299042491 — 326 m CURVED ARCHITECTURAL OVERHAUL!)
        Mengganti 100% kotak biru-abu generik cacat di jalan sebelah kiri Bundaran Senayan menjadi:
        - Dinding penahan beton U-trough + rel ganda MRT tersembunyi di dalamnya + tanaman median luar
        - 34 Rusuk lengkung portal baja putih arsitektural + atap kaca akustik sian melengkung
        - Pita fasia biru-hijau MRT Jakarta + lampu langit-langit terowongan malam
        - Gerbang portal utara melengkung megah menghadap Bundaran Senayan + haluan median taman! */
  addDet('w1299042491', ({ fid }) => {
    const spine = [
      [-3158.3, 5139.8], [-3176.8, 5179.3], [-3185.8, 5204.0],
      [-3195.3, 5234.3], [-3203.8, 5269.5], [-3209.5, 5301.5],
      [-3214.3, 5337.8], [-3216.3, 5379.5], [-3216.5, 5463.0],
    ];
    const halfW = 5.65;
    /* Sampling halus sepanjang spline 332 m setiap ~8.5 m */
    const samples = [];
    for (let i = 0; i < spine.length - 1; i++) {
      const [ax, az] = spine[i], [bx, bz] = spine[i + 1];
      const segL = Math.hypot(bx - ax, bz - az);
      const nSub = Math.max(2, Math.round(segL / 9.2));
      for (let j = 0; j < nSub; j++) {
        const t = j / nSub;
        samples.push([ax + (bx - ax) * t, az + (bz - az) * t]);
      }
    }
    samples.push(spine[spine.length - 1]);

    const glassPos = [], glassIdx = [];
    for (let i = 0; i < samples.length; i++) {
      const [cxM, czM] = samples[i];
      const prev = samples[Math.max(0, i - 1)], next = samples[Math.min(samples.length - 1, i + 1)];
      const tx = next[0] - prev[0], tz = next[1] - prev[1], tl = Math.hypot(tx, tz) || 1;
      const ux = tx / tl, uz = tz / tl;
      const nx = -uz, nz = ux; /* normal ke sisi kanan-kiri median */
      const yaw = Math.atan2(uz, ux);
      const fM = frame(cxM, czM, yaw);

      /* Ketinggian kanopi akustik: melandai elegan di ujung utara portal, tinggi lapang di badan transisi */
      const prog = i / (samples.length - 1);
      const wallH = 2.15 + Math.sin(prog * Math.PI) * 0.45;
      const archH = 5.45 + Math.sin(prog * Math.PI) * 0.95;

      /* Geometri atap kaca melengkung 5-titik melintang (membentuk kubah kapsul kaca akustik mulus!) */
      const prof = [
        [-halfW, wallH], [-halfW * 0.62, archH - 0.55], [0, archH],
        [ halfW * 0.62, archH - 0.55], [ halfW, wallH],
      ];
      for (const [lv, ly] of prof) {
        glassPos.push(cxM + nx * lv, ly, czM + nz * lv);
      }
      if (i < samples.length - 1) {
        const [nxM, nzM] = samples[i + 1];
        const sLen = Math.hypot(nxM - cxM, nzM - czM) + 0.45;
        const fSeg = frame((cxM + nxM) * 0.5, (czM + nzM) * 0.5, Math.atan2(nzM - czM, nxM - cxM));
        /* Lantai gelap jalur rel di atas aspal (y=0.68 m menutup total marka jalan!) + 2 pasang rel baja MRT Jakarta */
        LMK.put(matRoofDark, box(fSeg, 0, 0, 0.14, sLen, 0.58, halfW * 1.94), fid);
        for (const rv of [-2.4, -1.2, 1.2, 2.4]) LMK.put(matGbkMetal, box(fSeg, 0, rv, 0.73, sLen, 0.12, 0.14), fid);
        /* Dinding beton precast kiri-kanan + lis biru-hijau MRT + semak median luar */
        for (const sd of [-1, 1]) {
          LMK.put(matAndesite,      box(fSeg, 0, sd * (halfW + 0.12), 0.08, sLen, 0.55, 0.92), fid);
          LMK.put(matDprWhite,      box(fSeg, 0, sd * halfW, 0.62, sLen, wallH - 0.55, 0.62), fid);
          LMK.put(matMrtBlueFascia, box(fSeg, 0, sd * (halfW + 0.08), wallH - 0.25, sLen, 0.52, 0.72), fid);
          LMK.put(matMrtGreenAcc,   box(fSeg, 0, sd * (halfW + 0.14), wallH - 0.46, sLen, 0.18, 0.74), fid);
          LMK.put(matHedgeGrn,      box(fSeg, 0, sd * (halfW + 0.92), 0.14, sLen * 0.92, 0.65, 0.85), fid);
        }
        /* Pita lampu hangat bawah kubah terowongan */
        if (i % 2 === 0) LMK.put(matWarmAmber, box(fSeg, 0, 0, archH - 0.32, sLen * 0.62, 0.14, 0.55), fid);
      }

      /* 34 Rusuk lengkung portal baja putih arsitektural (memecah bentuk jadi struktur kelas dunia!) */
      const gRib = new THREE.TorusGeometry(halfW + 0.16, 0.26, 6, 16, Math.PI);
      gRib.scale(1.0, (archH - wallH + 0.28) / (halfW + 0.16), 1.0);
      gRib.rotateY(fM.ry + Math.PI * 0.5);
      gRib.translate(cxM, wallH, czM);
      LMK.put(matWhiteClean, gRib.toNonIndexed(), fid);
      /* Tiang kolom penopang rusuk di kanan-kiri */
      for (const sd of [-1, 1]) {
        LMK.put(matWhiteClean, box(fM, 0, sd * (halfW + 0.18), 0.15, 0.55, wallH + 0.2, 0.72), fid);
      }
    }
    for (let i = 0; i < samples.length - 1; i++) {
      for (let k = 0; k < 4; k++) {
        const a = i * 5 + k, b = a + 1, c = (i + 1) * 5 + k + 1, d = (i + 1) * 5 + k;
        glassIdx.push(a, b, c, a, c, d);
      }
    }
    const gRoofGl = new THREE.BufferGeometry();
    gRoofGl.setAttribute('position', new THREE.Float32BufferAttribute(glassPos, 3));
    gRoofGl.setIndex(glassIdx); gRoofGl.computeVertexNormals();
    LMK.put(matMrtCanopyGl, gRoofGl.toNonIndexed(), fid);

    /* Gerbang Portal Utara Megah menghadap Bundaran Senayan (-3158.3, 5139.8) + haluan median taman! */
    const nYaw = Math.atan2(spine[1][1] - spine[0][1], spine[1][0] - spine[0][0]);
    const fNorth = frame(spine[0][0], spine[0][1], nYaw);
    LMK.put(matDprWhite,      box(fNorth, -1.6, 0, 5.25, 3.8, 1.35, halfW * 2 + 1.8), fid);
    LMK.put(matMrtBlueFascia, box(fNorth, -3.55, 0, 5.35, 0.45, 0.95, halfW * 2 + 1.9), fid);
    LMK.put(matMrtGreenAcc,   box(fNorth, -3.62, 0, 5.05, 0.48, 0.28, halfW * 2 + 1.9), fid);
    for (const sd of [-1, 1]) LMK.put(matDprWhite, box(fNorth, -1.6, sd * (halfW + 0.45), 0.1, 3.6, 5.6, 1.45), fid);
    /* Haluan median taman granit meruncing 18 m ke arah Bundaran Senayan (rapi & elegan!) */
    LMK.put(matAndesite, box(fNorth, -11.5, 0, 0.10, 17.5, 0.42, 7.6), fid);
    LMK.put(matGbkTurf,  box(fNorth, -11.5, 0, 0.48, 15.2, 0.16, 5.8), fid);
    LMK.put(matHedgeRed, box(fNorth, -11.5, 0, 0.62, 11.2, 0.48, 2.4), fid);
    const signMrtTr = mkSenSign('mrtTransSign', 'MRT JAKARTA', 'PORTAL TRANSISI SISINGAMANGARAJA', '#0c4a8a', '#ffffff', '#1a9c5a', 768, 160);
    mountLogoOnFrame(ctx, fNorth, -3.9, 0, 5.85, 10.6, 1.65, -Math.PI * 0.5, signMrtTr, { mat: matMrtBlueFascia, depth: 0.28, fid, label: 'MRT Transition Portal North' });
  });

  /* D) KOMPLEKS KEMENTERIAN ATR/BPN RI (SW BUNDARAN SENAYAN: w227443129, w227443126..128, w520175318/321)
        + HALAMAN UPACARA TAMAN FORMAL & BENDERA MERAH PUTIH (mengganti lahan beton kosong kusam!) */
  {
    const signAtr = mkSenSign('atrBpnMainSign', 'KEMENTERIAN ATR / BPN RI', 'JL. SISINGAMANGARAJA NO. 2 · KEBAYORAN BARU', '#183654', '#ffffff', '#d4a644', 896, 176);
    addDet('w227443129', ({ fid, cx, cz, ring }) => {
      const H = 10.8;
      LMK.put(matAndesite,   ext([ring], -0.15, 1.15), fid);
      LMK.put(matPsCream,    ext([safeInset(ring, 0.15)], 1.15, H), fid);
      LMK.put(matDprBronze,  ext([safeInset(ring, 0.08)], 2.2, 5.0), fid);
      LMK.put(matDprBronze,  ext([safeInset(ring, 0.08)], 6.4, 9.2), fid);
      LMK.put(matDprWhite,   ext([ring], 5.1, 6.2), fid);
      LMK.put(matDprWhite,   ext([ring], H - 0.45, H + 0.45), fid);
      for (const e of edges(ring, 8)) {
        const nP = Math.max(2, Math.floor(e.l / 6.2));
        for (let k = 1; k < nP; k++) LMK.put(matDprWhite, box(e.fr, (k / nP) * e.l, -0.28, 1.1, 0.58, H - 1.2, 0.65), fid);
      }
      /* Atap limasan genteng terakota heritage rapi + lis putih bersih */
      LMK.put(matTerra, polyLimasan(ring, H + 0.40, 3.6, 0.36, 4.2, 4), fid);
      /* Portiko kolonade upacara putih menghadap langsung ke Bundaran Senayan (+x) */
      const fPortAtr = frame(-3183.5, 5066.0, 0.46);
      LMK.put(stoneLM,      box(fPortAtr, 4.5, 0, 0.10, 12.0, 0.25, 22.0), fid);
      LMK.put(matDprWhite,  box(fPortAtr, 3.5, 0, 5.6, 8.8, 0.95, 18.0), fid);
      LMK.put(matWarmAmber, box(fPortAtr, 3.5, 0, 5.42, 7.2, 0.14, 15.6), fid);
      LMK.put(matTerra,     box(fPortAtr, 3.5, 0, 6.55, 9.4, 0.55, 18.8), fid);
      for (const dv of [-7.6, -2.6, 2.6, 7.6]) LMK.put(matDprWhite, cyl(...fPortAtr.P(6.8, dv), 0.3, 5.3, 0.34, 0.30, 10), fid);
      mountLogoOnFrame(ctx, fPortAtr, 8.0, 0, 6.3, 14.5, 2.4, Math.PI * 0.5, signAtr, { mat: matDprWhite, depth: 0.36, fid, label: 'Kementerian ATR/BPN Main' });

      /* TAMAN UPACARA & PLAZA DEPAN ATR/BPN (x:-3178..-3144, z:5034..5092 — mengganti lahan beton kosong!) */
      const fYard = frame(-3164.0, 5064.0, 0.46);
      LMK.put(stoneLM,     box(fYard, 0, 0, 0.08, 28.0, 0.14, 52.0), fid);
      LMK.put(matGbkTurf,  cyl(-3162.5, 5062.0, 0.18, 0.16, 12.8, 12.6, 28), fid);
      LMK.put(matHedgeRed, cyl(-3162.5, 5062.0, 0.32, 0.32, 6.2, 5.8, 20), fid);
      LMK.put(matDprWhite, cyl(-3162.5, 5062.0, 0.32, 0.52, 2.2, 1.8, 14), fid);
      /* Tiang bendera Merah Putih upacara di tengah halaman ATR/BPN */
      LMK.put(matGbkMetal, cyl(-3162.5, 5062.0, 0.82, 14.5, 0.12, 0.07, 8), fid);
      LMK.put(matGbkSeatR, box(frame(-3161.2, 5062.0, 0.3), 0, 0, 14.4, 2.4, 0.65, 0.06), fid);
      LMK.put(matWhiteClean, box(frame(-3161.2, 5062.0, 0.3), 0, 0, 13.75, 2.4, 0.65, 0.06), fid);
      void cx; void cz;
    });
    for (const [aid, aH] of [['w227443126', 11.5], ['w227443127', 11.5], ['w227443128', 14.0], ['w520175318', 8.5], ['w520175321', 6.5]]) {
      addDet(aid, ({ fid, ring }) => {
        LMK.put(matAndesite,  ext([ring], -0.15, 0.95), fid);
        LMK.put(matPsCream,   ext([safeInset(ring, 0.15)], 0.95, aH), fid);
        LMK.put(matDprBronze, ext([safeInset(ring, 0.10)], 2.0, aH - 1.4), fid);
        for (let y = 4.6; y < aH - 1.2; y += 3.6) LMK.put(matDprWhite, ext([ring], y, y + 0.78), fid);
        LMK.put(matDprWhite,  ext([ring], aH - 0.35, aH + 0.35), fid);
        LMK.put(matTerra,     polyLimasan(ring, aH + 0.32, 3.0, 0.34, 3.8, 4), fid);
      });
    }

    /* E) KOMPLEKS KEMENPANRB RI — SUDUT TIMUR BUNDARAN SENAYAN (w122159960, w228016837, w1047766424/425) */
    const signPanrb = mkSenSign('kemenPanrbSign', 'KEMENPANRB RI', 'JL. JEND. SUDIRMAN KAV. 69 · SENAYAN', '#162f4d', '#ffffff', '#e0a938', 768, 176);
    addDet('w122159960', ({ fid, cx, cz, ring }) => {
      const H = 15.0;
      LMK.put(matAndesite,  ext([ring], -0.15, 1.55), fid);
      LMK.put(matGbkGlass,  ext([safeInset(ring, 0.20)], 1.55, H - 0.8), fid);
      LMK.put(matLuxShop,   ext([safeInset(ring, 0.16)], 1.55, 5.2), fid);
      for (const yB of [5.2, 8.8, 12.4]) LMK.put(matDprWhite, ext([ring], yB, yB + 0.92), fid);
      for (const e of edges(ring, 10)) {
        const nP = Math.max(2, Math.floor(e.l / 7.5));
        for (let k = 1; k < nP; k++) LMK.put(matDprWhite, box(e.fr, (k / nP) * e.l, -0.22, 1.5, 0.65, H - 2.0, 0.68), fid);
      }
      const ryP = putCleanRoof(ring, H, matDprWhite, matRoofDark, fid, 1.15, 1.35, 0.0);
      LMK.put(matDprWhite, box(frame(cx, cz, -0.75), 0, 0, ryP, 18.0, 2.4, 12.0), fid);
      mountLogoFlushOnRing(ctx, ring, cx, cz, -0.7, 0.7, 13.0, 16.5, 3.4, signPanrb, {
        off: 0.65, backing: { mat: matDprWhite, depth: 0.38, fid }, label: 'KemenPANRB Main',
      });
    });
    for (const [kid, kH, isLim] of [['w228016837', 8.8, true], ['w1047766424', 6.5, false], ['w1047766425', 5.5, false]]) {
      addDet(kid, ({ fid, ring }) => {
        LMK.put(matAndesite,  ext([ring], -0.15, 0.85), fid);
        LMK.put(matDprWhite,  ext([safeInset(ring, 0.15)], 0.85, kH), fid);
        LMK.put(matDprBronze, ext([safeInset(ring, 0.10)], 1.6, kH - 1.2), fid);
        if (isLim) {
          LMK.put(matDprWhite, ext([ring], kH - 0.35, kH + 0.35), fid);
          LMK.put(matTerra,    polyLimasan(ring, kH + 0.30, 2.8, 0.34, 3.4, 4), fid);
        } else {
          putCleanRoof(ring, kH, matDprWhite, matRoofDark, fid, 0.65, 0.95, 0.0);
        }
      });
    }
  }

  /* =========================================================================
     10) KAWASAN GELORA · LAPANGAN TEMBAK SENAYAN · KOMPLEKS KEMENPORA · SMA 24
         Perbaikan lengkap Photo 1 (Kurasi arsitektural semua gedung real +
         SMA Negeri 24 Jakarta + 150+ pohon fisik penghijauan anti-gersang!)
     ========================================================================= */
  {
    const signPerbakin = mkSenSign('perbakinSign', 'LAPANGAN TEMBAK SENAYAN', 'PERBAKIN · JL. GELORA NO. 1', '#1b2c44', '#ffffff', '#d62828', 768, 176);
    const signPpitkon  = mkSenSign('ppitkonSign',  'PP-ITKON KEMENPORA RI', 'SPORT SCIENCE & KLINIK OLAHRAGA', '#173766', '#ffffff', '#e0a938', 768, 176);
    const signWismaMp  = mkSenSign('wismaMpSign',  'WISMA MENPORA', 'KEMENTERIAN PEMUDA & OLAHRAGA', '#5c2c20', '#faf2e4', '#d4a24a', 768, 176);
    const signGelora   = mkSenSign('kelGeloraSign', 'KELURAHAN GELORA', 'TANAH ABANG · JAKARTA PUSAT', '#184232', '#ffffff', '#eab308', 640, 164);
    const signSma24    = mkSenSign('sma24Sign',    'SMA NEGERI 24 JAKARTA', 'JL. LAPANGAN TEMBAK · GELORA', '#1b355c', '#ffffff', '#e6a82e', 640, 164);

    /* A) LAPANGAN TEMBAK SENAYAN · PERBAKIN (w496025648, x:-3429..-3339, z:3256..3292) */
    addDet('w496025648', ({ fid, cx, cz, ring }) => {
      const H = 8.8;
      LMK.put(matAndesite,  ext([safeInset(ring, 0.15)], -0.15, 1.4), fid);
      LMK.put(matDprWhite,  ext([safeInset(ring, 0.35)], 1.4, H - 1.2), fid);
      LMK.put(matDprBronze, ext([safeInset(ring, 0.30)], 2.0, 5.6), fid);
      LMK.put(woodLM,       ext([safeInset(ring, 0.20)], 5.6, 6.4), fid);
      /* Kanopi baja putih kantilever miring pelindung firing bays & atap limasan metal rapi */
      LMK.put(matGbkMetal,  ext([scaleR(ring, 1.04)], H - 1.3, H - 0.55), fid);
      LMK.put(matGbkMetal,  polyLimasan(scaleR(ring, 1.03), H - 0.55, 2.4, 0.30, 3.8, 4), fid);
      for (const e of edges(ring, 14)) {
        const nBay = Math.max(4, Math.floor(e.l / 5.5));
        for (let k = 0; k <= nBay; k++) LMK.put(matDprWhite, box(e.fr, (k / nBay) * e.l, -0.25, 1.4, 0.36, H - 2.6, 0.55), fid);
      }
      mountLogoFlushOnRing(ctx, scaleR(ring, 1.02), cx, cz, 0, 1, 7.2, 18.0, 3.6, signPerbakin, {
        off: 0.65, backing: { mat: matDprWhite, depth: 0.40, fid }, label: 'Lapangan Tembak PERBAKIN',
      });
    });

    /* B) MASJID AL-MUWAHHIDIN KEMENPORA (w163526313, x:-3135..-3110, z:3169..3192) */
    addDet('w163526313', ({ fid, cx, cz, ring }) => {
      const H = 6.8;
      LMK.put(matAndesite,   ext([scaleR(ring, 1.03)], -0.15, 0.75), fid);
      LMK.put(matWhiteClean, ext([safeInset(ring, 0.2)], 0.75, H), fid);
      LMK.put(matDprBronze,  ext([safeInset(ring, 0.15)], 1.6, 5.0), fid);
      LMK.put(matWhiteClean, hollowParapet(ring, H - 0.5, H + 0.85, 0.0, 1.0), fid);
      LMK.put(matRoofDark,   ext([safeInset(ring, 0.9)], H - 0.3, H + 0.1), fid);
      /* Kubah hijau zamrud bertingkat + mustaka emas + menara azan ramping */
      LMK.put(matWhiteClean, cyl(cx, cz, H + 0.1, 1.25, 6.4, 6.2, 16), fid);
      const gDome = new THREE.SphereGeometry(6.1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52);
      gDome.scale(1, 0.86, 1); gDome.translate(cx, H + 1.3, cz);
      LMK.put(matDprShell, gDome.toNonIndexed(), fid);
      LMK.put(w1Champ, cyl(cx, cz, H + 6.5, 1.8, 0.24, 0.05, 8), fid);
      LMK.put(matWhiteClean, cyl(cx - 9.2, cz - 8.2, 0.2, 14.5, 1.15, 0.85, 8), fid);
      LMK.put(matDprShell,   new THREE.ConeGeometry(1.15, 2.4, 8).translate(cx - 9.2, 15.8, cz - 8.2), fid);
    });

    /* C) WISMA MENPORA (w228377019, x:-3140..-3099, z:3239..3288) */
    addDet('w228377019', ({ fid, cx, cz, ring }) => {
      const H = 9.2;
      LMK.put(matAndesite,  ext([scaleR(ring, 1.02)], -0.15, 1.1), fid);
      LMK.put(matPsCream,   ext([safeInset(ring, 0.2)], 1.1, H), fid);
      LMK.put(matLuxShop,   ext([safeInset(ring, 0.15)], 1.6, 5.2), fid);
      LMK.put(matPsCream,   ext([scaleR(ring, 1.025)], 5.3, 6.1), fid);
      LMK.put(matTerra,     polyLimasan(scaleR(ring, 1.045), H - 0.1, 3.8, 0.45, 5.2, 4), fid);
      for (const e of edges(ring, 10)) {
        const nC = Math.max(3, Math.floor(e.l / 5.2));
        for (let k = 0; k <= nC; k++) LMK.put(matPsCream, box(e.fr, (k / nC) * e.l, -0.32, 1.0, 0.55, H - 1.2, 0.65), fid);
      }
      mountLogoFlushOnRing(ctx, scaleR(ring, 1.02), cx, cz, -1, 0, 7.2, 15.0, 3.2, signWismaMp, {
        off: 0.65, backing: { mat: matPsCream, depth: 0.40, fid }, label: 'Wisma Menpora',
      });
    });

    /* D) PP-ITKON KEMENPORA RI (w228377025, x:-3239..-3199, z:3258..3334 — Sport Science & Klinik Atlet) */
    addDet('w228377025', ({ fid, cx, cz, ring }) => {
      const H = 14.5;
      LMK.put(matDprWhite,  ext([safeInset(ring, 0.15)], -0.15, H - 0.8), fid);
      LMK.put(matGbkGlass,  ext([safeInset(ring, 0.65)], 1.8, H - 1.6), fid);
      for (const yB of [4.8, 8.4, 12.0]) LMK.put(matDprWhite, ext([safeInset(ring, 0.10)], yB, yB + 0.78), fid);
      LMK.put(matFxAccent,  hollowParapet(ring, H - 1.5, H - 0.5, 0.08, 0.72), fid);
      const ry = putCleanRoof(ring, H, matDprWhite, matRoofDark, fid, 1.0, 1.35, 0.0);
      LMK.put(matDprWhite, box(frame(cx, cz, 0), 0, 0, ry, 14.0, 2.2, 10.0), fid);
      mountLogoFlushOnRing(ctx, scaleR(ring, 1.01), cx, cz, -1, 0, 11.4, 16.0, 3.4, signPpitkon, {
        off: 0.55, backing: { mat: matDprWhite, depth: 0.38, fid }, label: 'PP-ITKON Kemenpora',
      });
    });

    /* E) STUDIO MINI MENPORA & GEDUNG SEKRETARIAT/DIKLAT KEMENPORA (w493620951, w493620949, w493620950, w1449319679, w1379246755) */
    for (const [id, H, isTerraRoof] of [
      ['w493620951', 8.8,  true],
      ['w493620949', 11.5, false],
      ['w493620950', 11.5, false],
      ['w1449319679', 8.5, true],
      ['w1379246755', 11.5, false],
    ]) {
      addDet(id, ({ fid, ring }) => {
        LMK.put(matPsCream,  ext([safeInset(ring, 0.15)], -0.15, H - 0.6), fid);
        LMK.put(matGbkGlass, ext([safeInset(ring, 0.60)], 1.6, H - 1.4), fid);
        for (let y = 4.6; y < H - 1.4; y += 3.5) LMK.put(matPsCream, ext([safeInset(ring, 0.10)], y, y + 0.72), fid);
        if (isTerraRoof) {
          LMK.put(matPsCream, ext([scaleR(ring, 1.02)], H - 0.8, H + 0.15), fid);
          LMK.put(matTerra,   polyLimasan(scaleR(ring, 1.035), H + 0.10, 2.6, 0.35, 3.6, 4), fid);
        } else {
          putCleanRoof(ring, H, matPsCream, matRoofDark, fid, 0.95, 1.3, 0.0);
        }
      });
    }

    /* F) KANTOR KELURAHAN GELORA (w314220069), PUSKESMAS GELORA (w487354384) & BRI GELORA (w496025679) */
    addDet('w314220069', ({ fid, cx, cz, ring }) => {
      const H = 8.4;
      LMK.put(matDprWhite, ext([safeInset(ring, 0.15)], -0.15, H), fid);
      LMK.put(matGbkGlass, ext([safeInset(ring, 0.55)], 1.4, 7.2), fid);
      LMK.put(matPsCream,  ext([scaleR(ring, 1.02)], 4.2, 4.9), fid);
      LMK.put(matTerra,    polyLimasan(scaleR(ring, 1.05), H - 0.05, 3.0, 0.35, 3.8, 4), fid);
      mountLogoFlushOnRing(ctx, scaleR(ring, 1.02), cx, cz, -1, 0, 6.6, 12.0, 2.6, signGelora, {
        off: 0.55, backing: { mat: matDprWhite, depth: 0.35, fid }, label: 'Kelurahan Gelora',
      });
    });
    for (const [id, H, accM] of [['w487354384', 7.2, matDprShell], ['w496025679', 5.8, matFxAccent]]) {
      addDet(id, ({ fid, ring }) => {
        LMK.put(matDprWhite, ext([safeInset(ring, 0.15)], -0.15, H), fid);
        LMK.put(matGbkGlass, ext([safeInset(ring, 0.45)], 1.2, H - 1.2), fid);
        LMK.put(accM,        ext([scaleR(ring, 1.025)], H - 1.0, H - 0.2), fid);
        LMK.put(matTerra,    polyLimasan(scaleR(ring, 1.04), H - 0.1, 2.0, 0.25, 2.6, 4), fid);
      });
    }

    /* G) SMA NEGERI 24 JAKARTA (Tapak OSM w496025681, x:-3455..-3415, z:2946..3072 — mengisi lahan kosong kiri-atas Photo 1!) */
    {
      const fidS = addFeat('b', { id: 'sman24_gelora_campus', n: 'SMA Negeri 24 Jakarta', t: 'school', h: 12.5 }, [-3435, 2995], 38);
      /* 2 Sayap kelas 3 lantai berbentuk-L + lapangan upacara & basket + gerbang */
      const wings = [
        [-3443.0, 2992.0, 12.5, 58.0, 10.5],
        [-3429.0, 2962.0, 26.0, 12.0, 10.5],
      ];
      for (let i = 0; i < wings.length; i++) {
        const [wx, wz, wL, wD, wH] = wings[i];
        const fW = frame(wx, wz, 0);
        LMK.put(matDprWhite, box(fW, 0, 0, -0.15, wL, wH, wD), fidS);
        LMK.put(matGbkGlass, box(fW, 0, 0, 1.4, wL + 0.18, 2.2, wD - 2.0), fidS);
        LMK.put(matGbkGlass, box(fW, 0, 0, 5.2, wL + 0.18, 2.2, wD - 2.0), fidS);
        LMK.put(matPsCream,  box(fW, 0, 0, 4.0, wL + 0.55, 0.65, wD + 0.55), fidS);
        LMK.put(matPsCream,  box(fW, 0, 0, 7.8, wL + 0.55, 0.65, wD + 0.55), fidS);
        LMK.put(matTerra,    hip(fW, -wL * 0.55, wL * 0.55, -wD * 0.55, wD * 0.55, wH - 0.05, wH + 2.75), fidS);
        const rid = '__sman24_wing_' + i;
        if (ctx.LMSKIP) ctx.LMSKIP.add(rid);
        if (REC && REC.p) {
          const x0 = wx - wL * 0.55, x1 = wx + wL * 0.55, z0 = wz - wD * 0.55, z1 = wz + wD * 0.55;
          REC.p.push({ id: rid, h: wH, mh: 0, lm: true, r: [[x0 * 2, z0 * 2, x1 * 2, z0 * 2, x1 * 2, z1 * 2, x0 * 2, z1 * 2]] });
        }
      }
      /* Lapangan basket & upacara SMAN 24 Jakarta */
      LMK.put(matGbkCourt, box(frame(-3426.0, 3004.0, 0), 0, 0, 0.12, 16.0, 0.08, 28.0), fidS);
      LMK.put(matWhiteClean, box(frame(-3426.0, 3004.0, 0), 0, 0, 0.21, 15.2, 0.03, 0.22), fidS);
      LMK.put(spireM, cyl(-3424.0, 2986.0, 0.15, 11.0, 0.08, 0.04, 6), fidS);
      mountLogoOnFrame(ctx, frame(-3436.2, 2992.0, 0), 0, 0, 8.8, 12.0, 2.8, Math.PI * 0.5, signSma24, { mat: matDprWhite, depth: 0.32, fid: fidS, label: 'SMA Negeri 24 Jakarta' });
    }

    /* H) PENGHIJAUAN 150+ POHON FISIK MULTI-SPESIES (TREEDATA) + 120+ SEMAK DI KAWASAN GELORA,
          LAPANGAN TEMBAK, KEMENPORA, SMA 24 & PINTU SELATAN DPR (HAPUS KESAN GERSANG PHOTO 1!) */
    const TREES = ctx.state && Array.isArray(ctx.state.TREEDATA) ? ctx.state.TREEDATA : null;
    if (!window.__EXTRA_SHRUBS) window.__EXTRA_SHRUBS = [];
    const gSp = [0, 1, 11, 7, 3, 13, 6, 4, 11, 14, 0, 7];
    let gi = 0;
    const addGelTree = (x, z, sp) => {
      if (TREES) TREES.push(Math.round(x * 2), Math.round(z * 2), sp, 0);
    };
    const addGelBush = (x, z, ang = 0, col = [0.19, 0.54, 0.21]) => {
      window.__EXTRA_SHRUBS.push([x, 0.20, z, ang, 1.42, 0.88, 1.32, col[0], col[1], col[2]]);
    };
    /* 1) Sabuk hijau rimbun antara Jl. Tentara Pelajar, SMA 24, Pintu Belakang DPR & Lapangan Tembak (-3450..-3260, 2980..3255) */
    for (let x = -3448; x <= -3268; x += 18) {
      for (let z = 2985; z <= 3245; z += 18) {
        /* Hindari koridor aspal Jl. Gelora & badan SMA 24 / Lapangan Tembak */
        if (x < -3412 && z < 3065) continue;
        if (Math.abs(x - (-3305 + (z - 3200) * 0.22)) < 11) continue;
        const sp = gSp[(gi++) % gSp.length];
        addGelTree(x + ((gi % 3) - 1) * 4, z + (((gi >> 1) % 3) - 1) * 4, sp);
        if (gi % 2 === 0) addGelBush(x + 3.2, z - 2.6, gi * 0.6, sp === 13 ? [0.74, 0.60, 0.18] : [0.18, 0.53, 0.22]);
      }
    }
    /* 2) Rindang Jl. Gelora, Taman Kemenpora, Wisma Menpora, PP-ITKON, Kelurahan Gelora & Lapangan Tenis MPR */
    for (let x = -3258; x <= -3070; x += 20) {
      for (let z = 3115; z <= 3375; z += 22) {
        /* Hindari lapangan tenis & lapangan tembak */
        if (x > -3288 && x < -3242 && z > 3248 && z < 3294) continue;
        const sp = gSp[(gi++) % gSp.length];
        addGelTree(x + (gi % 5) - 2, z + ((gi * 3) % 5) - 2, sp);
        if (gi % 2 === 0) addGelBush(x + 2.8, z + 2.4, gi * 0.5, sp === 4 ? [0.74, 0.34, 0.44] : [0.20, 0.55, 0.22]);
      }
    }
    /* 3) Barisan pohon tepi Lapangan Tembak Senayan sisi selatan & barat (Jl. Gelora & Hotel Mulia utara) */
    for (let x = -3430; x <= -3312; x += 16) {
      addGelTree(x, 3348, gSp[(gi++) % gSp.length]);
      addGelTree(x, 3222, gSp[(gi++) % gSp.length]);
      addGelBush(x + 3, 3345, gi * 0.4);
    }

    /* =========================================================================
       11) COMPLIMENTARY SURROUNDINGS & CORRIDOR STREETSCAPES (TVRI · FAIRMONT · BINUS JWC)
           Menjawab celah procedural street-furniture (jalan `primary` & compound `own:true`
           dilewati empty-lot context & parkir jalanan -> kita bangun detailing komplementer lengkap:
           gerbang, pos jaga, OB Van TVRI, monumen nama, bendera, lampu PJU, bollard, pot taman,
           bangku publik, zebra cross & pepohonan tropis bebas tabrakan!)
       ========================================================================= */
    /* Sterilkan apron halaman depan TVRI, Fairmont & BINUS/Moestopo dari prop generik acak! */
    (ctx.CUSTOM_STERILE_RECTS ||= []).push(
      [-3085, -2875, 3274, 3344], // Halaman depan & parkir Kompleks TVRI Senayan
      [-3233, -3198, 4178, 4334], // Forecourt & drop-off Fairmont Jakarta
      [-3505, -3365, 5025, 5046], // Halaman kampus BINUS JWC & Universitas Moestopo
    );

    const putPjuLamp = (lx, lz, yaw, fidL, isBronze = false) => {
      const mPole = isBronze ? matFairBronze : matGbkSteel;
      const fL = frame(lx, lz, yaw);
      LMK.put(mPole,        cyl(lx, lz, 0.14, 8.6, 0.14, 0.08, 6), fidL);
      LMK.put(mPole,        box(fL, 0, 0.72, 8.45, 0.14, 0.12, 1.65), fidL);
      LMK.put(matWarmAmber, box(fL, 0, 1.42, 8.32, 0.42, 0.14, 0.72), fidL);
    };
    const putBench = (bx, bz, yaw, fidB) => {
      const fB = frame(bx, bz, yaw);
      LMK.put(matGbkSteel, box(fB, -0.78, 0, 0.18, 0.12, 0.44, 0.50), fidB);
      LMK.put(matGbkSteel, box(fB,  0.78, 0, 0.18, 0.12, 0.44, 0.50), fidB);
      LMK.put(woodLM,      box(fB, 0, 0, 0.58, 1.95, 0.08, 0.52), fidB);
      LMK.put(woodLM,      box(fB, 0, -0.22, 0.72, 1.95, 0.36, 0.08), fidB);
    };
    const putPlanter = (px, pz, yaw, fidP, wP = 2.4, dP = 1.15) => {
      LMK.put(matAndesite, box(frame(px, pz, yaw), 0, 0, 0.16, wP, 0.46, dP), fidP);
      addGelBush(px, pz, yaw, [0.18, 0.54, 0.22]);
    };
    const putObVan = (vx, vz, yaw, fidV) => {
      /* OB Van Siaran Luar TVRI: truk boks putih bersih + strip biru-navy TVRI + antena parabola uplink atap! */
      const fV = frame(vx, vz, yaw);
      LMK.put(matWhiteClean, box(fV, -0.65, 0, 0.48, 5.2, 2.35, 2.25), fidV);
      LMK.put(matTvriNavy,   box(fV, -0.65, 0, 1.25, 5.26, 0.42, 2.30), fidV);
      LMK.put(matTvriBlue,   box(fV, -0.65, 0, 1.68, 5.26, 0.18, 2.30), fidV);
      LMK.put(matWhiteClean, box(fV,  2.75, 0, 0.48, 1.75, 2.05, 2.15), fidV);
      LMK.put(matTvriGlass,  box(fV,  3.15, 0, 1.38, 1.05, 0.85, 2.20), fidV);
      LMK.put(matGbkTruss,   box(fV,  0.55, 0, 0.18, 6.2, 0.32, 1.95), fidV);
      /* Parabola uplink satelit di atap boks OB Van */
      const [dx, dz] = fV.P(-1.2, 0);
      LMK.put(matGbkSteel, cyl(dx, dz, 2.83, 0.55, 0.16, 0.12, 6), fidV);
      const gObD = new THREE.SphereGeometry(0.95, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.40);
      gObD.rotateX(0.65); gObD.translate(dx, 3.65, dz);
      LMK.put(matWhiteClean, gObD, fidV);
    };
    const putParkedSedan = (cxP, czP, yaw, matBody, fidC) => {
      const fC = frame(cxP, czP, yaw);
      LMK.put(matBody,      box(fC, 0, 0, 0.28, 4.35, 0.78, 1.80), fidC);
      LMK.put(matFairGlass, box(fC, -0.22, 0, 0.98, 2.35, 0.56, 1.56), fidC);
    };

    /* ---- 11A) KOMPLEKS TVRI SENAYAN & KORIDOR JL. GERBANG PEMUDA ---- */
    {
      const fidT = addFeat('m', { id: 'senayan_tvri_surroundings', n: 'Gerbang Utama, Parkir OB Van & Trotoar Jl. Gerbang Pemuda TVRI', t: 'streetscape', h: 7 }, [-2965, 3315], 24);
      const gpAng = Math.atan2(3312.5 - 3357.0, -2910.0 - (-3090.0)); // tepat sejajar Jl. Gerbang Pemuda (-0.242 rad)

      /* Gerbang Utama Monumental LPP TVRI membentang rapi di antara pos jaga w1389275313 & w1389275312 (bebas jalur w760197543!) */
      const fGate = frame(-2933.2, 3308.6, gpAng);
      LMK.put(matTvriConcrete, box(fGate, 0, 0, 5.45, 14.5, 1.05, 2.6), fidT);
      LMK.put(matTvriNavy,     box(fGate, 0, 1.32, 5.40, 14.7, 1.15, 0.26), fidT);
      LMK.put(matWarmAmber,    box(fGate, 0, 0, 5.32, 12.2, 0.14, 1.6), fidT);
      for (const du of [-6.4, 6.4]) {
        LMK.put(matTvriConcrete, box(fGate, du, 0, 0.10, 1.35, 5.4, 1.8), fidT);
        LMK.put(matTvriNavy,     box(fGate, du, 0.92, 0.10, 1.45, 1.2, 0.20), fidT);
      }
      /* Palang pintu boom merah-putih di gerbang masuk & keluar TVRI */
      LMK.put(matTvriMastRed, box(fGate, -3.4, 0.6, 1.05, 3.6, 0.12, 0.12), fidT);
      LMK.put(matWhiteClean,  box(fGate,  3.4, 0.6, 1.05, 3.6, 0.12, 0.12), fidT);
      mountLogoOnFrame(ctx, fGate, 0, 1.52, 6.10, 11.4, 2.75, 0, logoTvriGate, {
        mat: matTvriNavy, depth: 0.24, fid: fidT, label: 'Gerbang Utama LPP TVRI',
      });

      /* Monumen Landmark `LPP TVRI` bercahaya di depan taman Jl. Gerbang Pemuda (-2968, 3322) */
      const fTvMon = frame(-2968.0, 3322.5, gpAng);
      LMK.put(matAndesite,     box(fTvMon, 0, 0, 0.08, 12.6, 0.55, 2.6), fidT);
      LMK.put(matTvriConcrete, box(fTvMon, 0, 0, 0.62, 11.2, 3.15, 1.15), fidT);
      LMK.put(matTvriNavy,     box(fTvMon, 0, 0, 3.76, 11.4, 0.26, 1.25), fidT);
      mountLogoOnFrame(ctx, fTvMon, 0, 0.66, 2.30, 10.4, 2.55, 0, logoTvriGate, {
        mat: matTvriNavy, depth: 0.16, fid: fidT, label: 'Monumen Jl. Gerbang Pemuda TVRI',
      });

      /* Plasa Tiang Bendera Upacara TVRI di depan persimpangan GPPS & TVRI Jakarta (-2958.5, 3294.5) */
      LMK.put(stoneLM,     cyl(-2958.5, 3294.5, 0.06, 0.36, 4.6, 4.3, 18), fidT);
      LMK.put(matHedgeGrn, cyl(-2958.5, 3294.5, 0.36, 0.28, 3.2, 3.0, 18), fidT);
      for (const [dx, fc1, fc2] of [[-2.0, matTvriNavy, matTvriBlue], [0, matGbkSeatR, matWhiteClean], [2.0, matTvriBlue, matWhiteClean]]) {
        LMK.put(spireM, cyl(-2958.5 + dx, 3294.5, 0.42, dx === 0 ? 14.5 : 12.2, 0.10, 0.04, 6), fidT);
        const fy = dx === 0 ? 13.6 : 11.4;
        LMK.put(fc1, box(frame(-2957.4 + dx, 3294.5, 0.3), 0, 0, fy, 2.1, 0.62, 0.06), fidT);
        LMK.put(fc2, box(frame(-2957.4 + dx, 3294.5, 0.3), 0, 0, fy - 0.62, 2.1, 0.62, 0.06), fidT);
      }

      /* 5 OB Van Satelit TVRI + Deretan Mobil Parkir Rapi di Area Parkir Asli OSM (w1389275293, w1389275294, w1389275297) */
      for (const [vx, vz, vang] of [
        [-2978.0, 3304.0, gpAng],
        [-2969.0, 3302.0, gpAng],
        [-2986.0, 3325.0, gpAng + Math.PI * 0.5],
        [-2994.0, 3327.0, gpAng + Math.PI * 0.5],
        [-2892.0, 3286.0, 0],
      ]) putObVan(vx, vz, vang, fidT);
      const tvriCars = [
        [-3052, 3325, gpAng + 1.57, matCarSilver], [-3047, 3326.5, gpAng + 1.57, matCarLuxDark],
        [-3042, 3328, gpAng + 1.57, matWhiteClean], [-3035, 3330, gpAng + 1.57, matCarTaxiBlu],
        [-3014, 3329, gpAng + 1.57, matCarLuxDark], [-3008, 3327.5, gpAng + 1.57, matCarSilver],
        [-2918, 3286, 1.57, matCarLuxDark], [-2913, 3286, 1.57, matCarSilver],
        [-2908, 3286, 1.57, matWhiteClean], [-2902, 3286, 1.57, matCarLuxDark],
      ];
      for (const [cxP, czP, cAng, cMat] of tvriCars) {
        putParkedSedan(cxP, czP, cAng, cMat, fidT);
        /* Marka garis parkir putih terstruktur di bawah tiap mobil/OB van TVRI */
        LMK.put(matWhiteClean, box(frame(cxP, czP, cAng), 0, 1.45, 0.10, 4.6, 0.03, 0.12), fidT);
      }

      /* Promenade Trotoar Granit, Pagar Rendah Institusi, PJU, Bollard, Planter, Bangku & Zebra Cross Jl. Gerbang Pemuda! */
      const fGpSw = frame(-2996.0, 3332.5, gpAng);
      LMK.put(stoneLM, box(fGpSw, 0, 0, 0.08, 178.0, 0.14, 4.4), fidT);
      for (let u = -82; u <= 82; u += 18) {
        /* Sisakan mulut gerbang utama & gerbang barat TVRI */
        if (Math.abs(u - 64) < 12 || Math.abs(u + 68) < 12) continue;
        const [px, pz] = fGpSw.P(u, -1.5);
        LMK.put(matTvriConcrete, box(frame(px, pz, gpAng), 0, 0, 0.18, 14.5, 0.92, 0.36), fidT);
        LMK.put(matDprIron,      box(frame(px, pz, gpAng), 0, 0, 1.10, 14.5, 0.85, 0.10), fidT);
        const [lx, lz] = fGpSw.P(u + 4.5, 1.45);
        putPjuLamp(lx, lz, gpAng, fidT, false);
        const [bx, bz] = fGpSw.P(u - 4.0, 0.6);
        putPlanter(bx, bz, gpAng, fidT, 2.4, 1.1);
        if (Math.round(u) % 36 === 0) putBench(...fGpSw.P(u + 1.0, 0.2), gpAng, fidT);
        /* Bollard pedestrian tepi kerb Jl. Gerbang Pemuda */
        for (const bo of [-6.0, 0.0, 6.0]) {
          const [blx, blz] = fGpSw.P(u + bo, 1.95);
          LMK.put(matGbkSteel,  cyl(blx, blz, 0.20, 0.88, 0.10, 0.09, 6), fidT);
          LMK.put(matWarmAmber, cyl(blx, blz, 1.02, 0.14, 0.11, 0.11, 6), fidT);
        }
        /* Pohon rindang di sabuk hijau depan Kompleks TVRI */
        const [tx, tz] = fGpSw.P(u, -3.2);
        addGelTree(tx, tz, u % 36 === 0 ? 3 : 11);
      }
      /* Zebra Cross Penyeberangan Jl. Gerbang Pemuda (TVRI <-> Senayan Park SPARK!) */
      const fZebT = frame(-2952.0, 3334.5, gpAng);
      for (let dv = -4.2; dv <= 4.2; dv += 1.65) {
        LMK.put(matWhiteClean, box(fZebT, 0, dv, 0.14, 4.4, 0.03, 0.85), fidT);
      }
    }

    /* ---- 11B) KORIDOR PROMENADE MEWAH JL. ASIA AFRIKA — FAIRMONT JAKARTA (z = 4175..4440) ---- */
    {
      const fidF = addFeat('m', { id: 'senayan_fairmont_streetscape', n: 'Promenade Granit & Koridor Jl. Asia Afrika Fairmont Jakarta', t: 'streetscape', h: 9 }, [-3236, 4260], 20);
      /* Sambungkan trotoar granit mewah ke sisi timur Jl. Asia Afrika (z=4178..4445, x=-3232.0, bebas badan jalan w651878443!) */
      const fFaSw = frame(-3232.2, 4255.0, 0);
      LMK.put(stoneLM, box(fFaSw, 0, 0, 0.08, 3.6, 0.14, 152.0), fidF);
      /* Sisi barat Jl. Asia Afrika (tepi Senayan Golf Club, x=-3258.5, z=4180..4430) */
      LMK.put(stoneLM, box(frame(-3258.2, 4265.0, 0), 0, 0, 0.08, 3.6, 0.14, 165.0), fidF);
      for (let z = 4186; z <= 4332; z += 20) {
        /* Lewati mulut masuk-keluar driveway Fairmont di z~4176 dan z~4316 */
        const skipEast = Math.abs(z - 4316) < 10;
        if (!skipEast) {
          putPjuLamp(-3231.4, z, Math.PI * 0.5, fidF, true);
          LMK.put(matFairBronze, cyl(-3233.2, z + 5.5, 0.20, 0.90, 0.10, 0.09, 6), fidF);
          LMK.put(matWarmAmber,  cyl(-3233.2, z + 5.5, 1.04, 0.14, 0.11, 0.11, 6), fidF);
          if (Math.abs(z - 4254) > 26) {
            putPlanter(-3231.2, z + 10.0, Math.PI * 0.5, fidF, 2.2, 1.0);
            /* Hanya Palem Raja ramping (sp=3) di strip arrival Fairmont agar NOL tabrak kanopi Porte-Cochère! */
            if (z < 4226 || z > 4278) addGelTree(-3230.2, z + 10.0, 3);
          }
        }
        /* Sisi barat (Golf) + median tengah Jl. Asia Afrika (x = -3244.8) */
        putPjuLamp(-3257.4, z + 6, -Math.PI * 0.5, fidF, true);
        if (Math.abs(z - 4254) > 12) addGelTree(-3244.8, z + 4, 3);
      }
      /* Zebra Cross Penyeberangan Fairmont <-> Senayan National Golf Club (z = 4254.0) */
      for (let sx = -3254.5; sx <= -3234.5; sx += 2.6) {
        if (Math.abs(sx + 3244.8) < 2.2) continue;
        LMK.put(matWhiteClean, box(frame(sx, 4254.0, 0), 0, 0, 0.155, 1.75, 0.03, 4.2), fidF);
      }
      LMK.put(matAndesite, box(frame(-3244.8, 4254.0, 0), 0, 0, 0.14, 2.6, 0.22, 9.6), fidF);
      addGelBush(-3244.8, 4251.5, 0, [0.18, 0.54, 0.22]);
      addGelBush(-3244.8, 4256.5, 0, [0.18, 0.54, 0.22]);
    }

    /* ---- 11C) HALAMAN KAMPUS BINUS JWC · MOESTOPO & KORIDOR JL. TERUSAN HANG LEKIR I ---- */
    {
      const fidB = addFeat('m', { id: 'senayan_binus_hang_lekir_streetscape', n: 'Plasa Kampus BINUS JWC, Universitas Moestopo & Koridor Jl. Hang Lekir I', t: 'streetscape', h: 9 }, [-3415, 5038], 22);
      /* Apron paving granit halaman depan BINUS JWC (x:-3434..-3366, z:5025..5043.2 — bebas SPBU Pertamina x=-3359!) */
      LMK.put(stoneLM, box(frame(-3400.0, 5034.0, 0), 0, 0, 0.05, 68.0, 0.12, 18.2), fidB);
      /* Pos Keamanan Kampus & Palang Boom di pulau tengah antara jalur masuk x=-3395.5 & keluar x=-3384.5 */
      const fSecB = frame(-3390.0, 5039.2, 0);
      LMK.put(matAndesite,    box(fSecB, 0, 0, 0.14, 4.4, 0.26, 6.2), fidB);
      LMK.put(matBinusAcp,    box(fSecB, 0, -0.4, 0.40, 2.6, 2.75, 3.0), fidB);
      LMK.put(matBinusGlass,  box(fSecB, 0, -0.4, 1.25, 2.68, 1.15, 2.4), fidB);
      LMK.put(matBinusBlue,   box(fSecB, 0, -0.4, 3.15, 3.2, 0.34, 3.6), fidB);
      LMK.put(matBinusOrange, box(fSecB, 0, -0.4, 3.49, 3.25, 0.12, 3.65), fidB);
      /* Palang boom masuk & keluar BINUS JWC */
      LMK.put(matBinusOrange, box(fSecB, -3.4, 0.8, 1.02, 3.2, 0.10, 0.10), fidB);
      LMK.put(matBinusOrange, box(fSecB,  3.4, 0.8, 1.02, 3.2, 0.10, 0.10), fidB);

      /* MONUMEN PYLON RESMI `BINUS @SENAYAN · JWC CAMPUS` (public/logos/binus.png) menghadap Jl. Hang Lekir I! */
      const fBinPy = frame(-3407.5, 5041.2, 0);
      LMK.put(matAndesite,    box(fBinPy, 0, 0, 0.12, 9.2, 0.48, 1.9), fidB);
      LMK.put(matBinusAcp,    box(fBinPy, 0, 0, 0.58, 8.2, 2.85, 0.95), fidB);
      LMK.put(matBinusBlue,   box(fBinPy, -4.15, 0, 0.58, 0.45, 3.10, 1.08), fidB);
      LMK.put(matBinusOrange, box(fBinPy,  4.15, 0, 0.58, 0.45, 3.10, 1.08), fidB);
      mountLogoOnFrame(ctx, fBinPy, 0, 0.54, 2.05, 7.6, 1.95, 0, logoBinusPylon, {
        mat: matBinusBlue, depth: 0.14, fid: fidB, label: 'BINUS JWC Street Pylon',
      });

      /* 3 Tiang Bendera Kampus BINUS (Merah Putih + BINUS Blue + BINUS Orange) + Bangku Mahasiswa + Parkir Drop-off */
      LMK.put(matAndesite, box(frame(-3420.5, 5035.8, 0), 0, 0, 0.14, 7.8, 0.34, 2.6), fidB);
      for (const [fx, fc1, fc2] of [[-3422.8, matBinusBlue, matWhiteClean], [-3420.5, matGbkSeatR, matWhiteClean], [-3418.2, matBinusOrange, matWhiteClean]]) {
        LMK.put(spireM, cyl(fx, 5035.8, 0.42, fx === -3420.5 ? 11.8 : 10.2, 0.08, 0.04, 6), fidB);
        const fy = fx === -3420.5 ? 11.2 : 9.6;
        LMK.put(fc1, box(frame(fx + 0.95, 5035.8, 0.25), 0, 0, fy, 1.85, 0.55, 0.06), fidB);
        LMK.put(fc2, box(frame(fx + 0.95, 5035.8, 0.25), 0, 0, fy - 0.55, 1.85, 0.55, 0.06), fidB);
      }
      for (const bx of [-3426.0, -3413.5, -3401.5]) putBench(bx, 5027.8, 0, fidB);
      for (const [cxP, cMat] of [[-3428.5, matCarTaxiBlu], [-3423.0, matCarSilver], [-3417.5, matCarLuxDark], [-3404.0, matCarTaxiBlu]]) {
        putParkedSedan(cxP, 5031.2, Math.PI * 0.5, cMat, fidB);
      }
      /* Dinding pembatas rendah rapi antara BINUS JWC & Universitas Moestopo (x = -3436.8) */
      LMK.put(matAndesite, box(frame(-3436.8, 5012.0, 0), 0, 0, 0.08, 0.45, 1.45, 56.0), fidB);

      /* Halaman depan Universitas Prof. Dr. Moestopo (x:-3502..-3440, z:5029..5043.2) + gerbang & tiang bendera */
      LMK.put(stoneLM,        box(frame(-3471.0, 5036.0, 0), 0, 0, 0.05, 62.0, 0.12, 14.0), fidB);
      LMK.put(matMoestopoMar, box(frame(-3464.5, 5041.2, 0), 0, 0, 0.14, 1.2, 2.5, 1.2), fidB);
      LMK.put(matMoestopoMar, box(frame(-3457.5, 5041.2, 0), 0, 0, 0.14, 1.2, 2.5, 1.2), fidB);
      LMK.put(spireM,         cyl(-3484.0, 5035.5, 0.16, 11.5, 0.08, 0.04, 6), fidB);

      /* TROTOAR GRANIT, PJU, BOLLARD, PLANTER, BANGKU & 2 ZEBRA CROSS SEPANJANG JL. TERUSAN HANG LEKIR I! */
      LMK.put(stoneLM, box(frame(-3418.0, 5043.4, 0), 0, 0, 0.08, 174.0, 0.14, 2.4), fidB);
      LMK.put(stoneLM, box(frame(-3418.0, 5052.8, 0), 0, 0, 0.08, 174.0, 0.14, 2.6), fidB);
      for (let x = -3496; x <= -3334; x += 22) {
        const skipNorth = (x > -3398 && x < -3380) || (x > -3364 && x < -3354) || (x > -3466 && x < -3456);
        if (!skipNorth) {
          putPjuLamp(x, 5043.6, 0, fidB, false);
          putPlanter(x + 7.5, 5043.2, 0, fidB, 2.2, 0.95);
          /* Jaga jarak tajuk pohon dari sudut SW Moestopo (x < -3488) & sightline logo depan BINUS (-3424..-3396) */
          if (x > -3486 && (x < -3426 || x > -3394)) addGelTree(x + 7.5, 5042.2, 3);
        }
        /* Sisi selatan Jl. Terusan Hang Lekir I (sederet restoran / Beautika / kafe) */
        const skipSouth = x > -3462 && x < -3434; // bebas mulut simpang Jl. Hang Lekir
        if (!skipSouth) {
          putPjuLamp(x + 11, 5052.6, Math.PI, fidB, false);
          if (x % 44 === 0) putBench(x + 4, 5053.0, Math.PI, fidB);
        }
      }
      /* 2 Zebra Cross Penyeberangan Kampus: depan BINUS JWC (x=-3413) & depan Univ. Moestopo (x=-3472) */
      for (const zx of [-3413.0, -3472.0]) {
        for (let dz = -2.2; dz <= 2.2; dz += 1.1) {
          LMK.put(matWhiteClean, box(frame(zx, 5048.0 + dz, 0), 0, 0, 0.155, 3.8, 0.03, 0.56), fidB);
        }
      }
    }
  }

  /* Contextual Urban Environment Grammar — Jl. Asia Afrika Corridor (Plaza Senayan <-> Senayan City <-> Driving Range <-> STC) */
  initSenayanAsiaAfrikaCorridor(ctx, { matDprIron, matGbkSteel, matGbkTurf, matWarmAmber });
}
