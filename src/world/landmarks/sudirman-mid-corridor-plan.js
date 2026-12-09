/**
 * Pure Spatial Plan & Verified Architectural Curation for Sudirman Mid-Corridor:
 * Kav. 7–11 (Sudirman 7.8, Wisma Nugra Santana, MidPlaza 1 & 2, Menara Da Vinci, Wisma Tamara),
 * East Sudirman (Sudirman Plaza Podium, Plaza Marein, Prudential Tower, Chase Plaza, Chillax),
 * Setiabudi East Pocket (The Peak 4 Towers + Podium, HKBP Sudirman, SMPN 58, SDN Setiabudi 01,
 * Kantor Camat & Lurah Setiabudi, Setiabudi Barat retail), and West Karet Tengsin
 * (CityLofts, Pavilion 1–4 + Retail Arcade, Sahid City Residences/Hospital/Masjid,
 * Sudirman Park 46F Twins + LSPR, SMKN 38 Jakarta, Casa Domaine Privé, Karet mosques).
 *
 * Pure ES module (zero Three.js dependency) — imported by `osm-buildings.js?curation-only`,
 * `sudirman-mid-corridor.js`, and `tests/sudirman-mid-corridor.test.mjs`.
 *
 * All colors, silhouettes, crowns, signage & tenants verified via Google Maps Satellite (z17–z20)
 * and Google Street View (2021–2026) + `public/data/jakpus.json.gz`.
 */

export const SUDIRMAN_MID_CORRIDOR_CURATION = Object.freeze({
  /* --- Kav. 7–11 West Sudirman: Sudirman 7.8, Wisma Nugra Santana, MidPlaza 1/2, Da Vinci, Tamara, KEIAI Parkir --- */
  w1068757721: {
    n: 'Sudirman 7.8 (Tower 1)',
    h: 104.0, st: 2, t: 'office', own: true,
    note: 'Sudirman 7.8 (Jl. Jend. Sudirman Kav. 7-8, 104 m, VERIFIED SV Aug 2024 & May 2025): fasad gradasi piksel dari grid pracetak krem (#E5DFD3) ke bingkai arang (#3A3E42) & kaca biru-perak reflektif (#5C798E), podium ritel FamilyMart & Kopi Kenangan.',
  },
  w120827524: {
    n: 'Wisma Nugra Santana',
    h: 75.0, st: 1, t: 'office', own: true,
    note: 'Wisma Nugra Santana (Jl. Jend. Sudirman Kav. 7-8, 17 lantai, 75 m, VERIFIED SV May 2025): menara perkantoran postmodern bertingkat kaca gelap dengan showroom BYD Harmony Auto Sudirman, OK BANK & plaza kopi.',
  },
  w120827502: {
    n: 'Podium Parkir & Plaza Kav. 7–8 Sudirman',
    h: 15.0, st: 1, t: 'parking', own: true,
    note: 'Podium parkir & penghubung kavling 7-8 (dipangkas bersih x=-739..-712.5 bebas overlap Sudirman 7.8 & Wisma Nugra Santana) dengan dek taman atap & sirkulasi drop-off.',
  },
  w482138738: {
    n: 'MidPlaza 1 · Podium',
    h: 11.5, st: 1, t: 'commercial', own: true,
    note: 'Podium batu coklat-gelap lengkung MidPlaza (Jl. Jend. Sudirman Kav. 10-11, VERIFIED SV Aug 2024): ritel Biznet, Starbucks, Lawson, Bank BCA & Mandiri, terhubung langsung ke pintu MRT Setiabudi Astra.',
  },
  w482138739: {
    n: 'MidPlaza 1',
    h: 70.7, st: 1, t: 'office', own: true,
    note: 'MidPlaza 1 (70,7 m, naik bersih 11,5..70,7 m di atas podium w482138738): sirip vertikal pracetak sampanye-krem hangat (#CFC5B4) & pita kaca biru-arang gelap (#363B42) + papan 3D MIDPLAZA 1.',
  },
  w122152250: {
    n: 'MidPlaza 2',
    h: 100.0, st: 1, t: 'office', own: true,
    note: 'MidPlaza 2 (100 m, VERIFIED SV Aug 2024): menara perkantoran sampanye-krem bersirip vertikal & kaca biru-arang, podium batu coklat dengan Biznet/Lawson/Starbucks & akses MRT Setiabudi Astra.',
  },
  w655780519: {
    n: 'Kanopi Lobi Utama MidPlaza',
    h: 6.5, st: 2, t: 'roof', own: true,
    note: 'Kanopi kaca-tembaga arsitektural porte-cochere utama kompleks MidPlaza 1 & 2.',
  },
  w494146330: {
    n: 'Menara Da Vinci',
    h: 117.0, st: 1, t: 'apartments', own: true,
    note: 'Menara Da Vinci (Jl. Jend. Sudirman Kav. 12, 117 m, VERIFIED SV May 2025): pencakar langit neoklasik Barok Eropa krem-putih (#ECE4D5) berpilaster Korintus, pedimen segitiga, jendela melengkung, jendela mawar bundar, kubah kupola hijau-abu (#7F928E), & plaza batu bulat berhuruf emas DA VINCI.',
  },
  w120827511: {
    n: 'Wisma Tamara',
    h: 57.0, st: 1, t: 'office', own: true,
    note: 'Wisma Tamara (Jl. Jend. Sudirman Kav. 24, 57 m): gedung perkantoran granit krem-perunggu dengan cabang Bank BCA/CIMB Niaga, kanopi drop-off, & pelataran promenade Sudirman.',
  },
  w120827525: {
    n: 'Gedung Parkir Wisma KEIAI',
    h: 24.0, st: 1, t: 'parking', own: true,
    note: 'Gedung parkir bertingkat terbuka 6 lantai di belakang Wisma KEIAI dengan kisi-kisi parapet horizontal, rongga bayangan parkir, & kanopi atap.',
  },

  /* --- East Sudirman: Sudirman Plaza Podium, Plaza Marein, Prudential Tower, Chase Plaza, Chillax --- */
  w1068757711: {
    n: 'Sudirman Plaza (Podium Penghubung Indofood · Marein)',
    h: 14.0, st: 1, t: 'commercial', own: true,
    note: 'Podium bertingkat batu krem & terakota-coklat (#8F5B48 / #DFD5C5, VERIFIED SV May 2025) yang menyatukan Indofood Tower & Plaza Marein dengan arkade ritel Starbucks, Bank Mega, BCA, Indomaret & porte-cochere belakang.',
  },
  w120827513: {
    n: 'Plaza Marein (Sudirman Plaza)',
    h: 83.2, st: 1, t: 'office', own: true,
    note: 'Plaza Marein (83,2 m, VERIFIED SV Aug 2024 & May 2025): menara persegi batu krem & mullion perunggu (#DFD4C2 / #52453B) bermahkota bingkai pergola kisi putih terbuka ikonik, jalur masuk paving merah (#9B473D), & monumen hijau zamrud PLAZA MAREIN.',
  },
  w482138747: {
    n: 'Prudential Tower',
    h: 110.0, st: 2, t: 'office', own: true,
    note: 'Prudential Tower (Jl. Jend. Sudirman Kav. 79, 110 m, VERIFIED SV Aug 2024 & May 2025): menara kaca biru-toska reflektif (#2C6278) bermahkota 3D PRUDENTIAL di atas podium kotak kisi-kisi arang gelap (#26292E), pilon merah korporat, Kopi Kenangan & patung koin perunggu miring.',
  },
  w494146331: {
    n: 'Chase Plaza · Podium & Parkir',
    h: 28.0, st: 1, t: 'office', own: true,
    note: 'Podium 7 lantai & gedung parkir 5 lapis terbuka Chase Plaza (Jl. Jend. Sudirman Kav. 21, VERIFIED SV May 2025) dengan videotron sudut lengkung & cabang utama Bank BCA.',
  },
  w487637916: {
    n: 'Chase Plaza (Main Tower)',
    h: 118.0, st: 1, t: 'office', own: true,
    note: 'Chase Plaza Main Tower (25 lantai, 118 m, naik bersih 28..118 m di atas podium w494146331, VERIFIED SV May 2025): pita spandrel pracetak krem (#E0D9CC) berselang pita kaca gelap (#25292E) & mahkota 3D CHASE PLAZA.',
  },
  w120827468: {
    n: 'Chillax Sudirman (Paviliun Utara)',
    h: 8.5, st: 3, t: 'commercial', own: true,
    note: 'Chillax Sudirman Utara (VERIFIED SV May 2025): paviliun kuliner alfresco bergaya Eropa bata-krem berarkade lengkung, pergola kayu, payung kafe, & TOMA Brasserie.',
  },
  w483343146: {
    n: 'Chillax Sudirman (Paviliun Selatan)',
    h: 8.5, st: 3, t: 'commercial', own: true,
    note: 'Chillax Sudirman Selatan: paviliun alfresco kuliner & taman halaman batu-bata hangat di selatan Sinarmas MSIG Tower.',
  },

  /* --- Setiabudi East Pocket: The Peak at Sudirman (4 Towers + Podium), HKBP, SMPN 58, SDN Setiabudi 01, Kec/Kel Setiabudi --- */
  w511887636: {
    n: 'The Peak at Sudirman · Podium Resor & Fraser Deck',
    h: 14.0, st: 2, t: 'residential', own: true,
    note: 'Podium resor 3 lantai The Peak at Sudirman (FIX bug OSM 151 m yang menabrak Renais & Regis!): dek kolam resor, pagar besi tempa hitam berpilaster batu, & pos jaga Setiabudi.',
  },
  w1068757716: {
    n: 'The Peak at Sudirman · Renais Tower',
    h: 218.5, st: 2, t: 'apartments', own: true,
    note: 'The Peak Renais Tower (55 lantai, 218,5 m + antena, VERIFIED SV Apr 2025): menara hunian ramping bersirip beton putih vertikal (#EAECEF), kaca hijau-aqua (#4E8B8A), & mahkota sirip diagonal menyudut ikonik.',
  },
  w1068757717: {
    n: 'The Peak at Sudirman · Regis Tower',
    h: 218.5, st: 2, t: 'apartments', own: true,
    note: 'The Peak Regis Tower (55 lantai, 218,5 m + antena, VERIFIED SV Apr 2025): menara kembar barat bersirip beton putih vertikal, kaca hijau-aqua, & mahkota sirip diagonal menyudut.',
  },
  w1068757714: {
    n: 'The Peak at Sudirman · Regal Tower',
    h: 145.6, st: 2, t: 'apartments', own: true,
    note: 'The Peak Regal Tower (35 lantai, 145,6 m, VERIFIED SV Apr 2025): menara selatan-timur bersirip putih & kaca hijau-aqua bermahkota sirip diagonal.',
  },
  w1068757715: {
    n: 'The Peak at Sudirman · Regency Tower',
    h: 145.6, st: 2, t: 'apartments', own: true,
    note: 'The Peak Regency Tower (35 lantai, 145,6 m, VERIFIED SV Apr 2025): menara selatan-barat bersirip putih & kaca hijau-aqua bermahkota sirip diagonal.',
  },
  w511887632: {
    n: 'Gereja HKBP Ressort Sudirman',
    h: 14.5, st: 4, t: 'church', own: true,
    note: 'Gereja HKBP Sudirman (VERIFIED SV Mar 2021): arsitektur Batak beratap pelana curam marun-terakota (#8B3A3A), dinding krem hangat (#E8DEC8), menara salib, pelataran parkir paving bata & pos jaga.',
  },
  w511887634: {
    n: 'Gedung Dr. Ingwer Ludwig Nommensen (HKBP)',
    h: 10.5, st: 4, t: 'civic', own: true,
    note: 'Gedung serbaguna Dr. I.L. Nommensen di kompleks HKBP Sudirman dengan dinding krem, atap marun, & gerbang parkir Setiabudi.',
  },
  w482155905: {
    n: 'SMP Negeri 58 Jakarta',
    h: 11.5, st: 4, t: 'school', own: true,
    note: 'SMPN 58 Jakarta (Jl. Setiabudi Barat, VERIFIED SV): sayap kelas 3 lantai kuning-oranye oker hangat (#D9822B) bertrim coklat tua (#4E3629), atap genteng terakota (#B3563A), lapangan olahraga berwarna & logo Tut Wuri Handayani.',
  },
  w482155903: {
    n: 'SD Negeri Setiabudi 01 Pagi (UNJ Kampus E)',
    h: 10.5, st: 4, t: 'school', own: true,
    note: 'SDN Setiabudi 01 Pagi / UNJ Kampus E (VERIFIED SV): sayap sekolah hijau daun (#3D7A3A) dengan kotak planter hijau-kuning, atap genteng terakota, tiang bendera, & gapura sekolah.',
  },
  w157344274: {
    n: 'Kantor Kecamatan Setiabudi',
    h: 15.5, st: 4, t: 'government', own: true,
    note: 'Kantor Camat Setiabudi (Jl. Setiabudi Barat No. 8K, VERIFIED SV): gedung sipil 4 lantai berkolom arang-navy (#2B303A), spandrel putih, kanopi sirap coklat, lambang DKI Jakarta & layanan Bank DKI.',
  },
  w157344276: {
    n: 'Kantor Kelurahan Setiabudi',
    h: 10.5, st: 4, t: 'government', own: true,
    note: 'Kantor Lurah Setiabudi (VERIFIED SV): gedung pelayanan kelurahan krem-putih beratap limasan terakota, gerbang gapura & lambang Pemprov DKI Jakarta.',
  },
  w482155895: {
    n: 'Alfamart & Ruko Setiabudi Barat',
    h: 9.0, st: 7, t: 'commercial', own: true,
    note: 'Ruko komersial Jl. Setiabudi Barat (VERIFIED SV Apr 2025) dengan gerai resmi Alfamart, kanopi parkir motor, & fasad kost/ruko 3 lantai.',
  },
  w1049887987: {
    n: 'Indomaret Setiabudi',
    h: 6.5, st: 7, t: 'commercial', own: true,
    note: 'Gerai resmi Indomaret Setiabudi (VERIFIED OSM/SV) berfasad strip merah-biru-kuning, pintu kaca geser, & pelataran parkir.',
  },

  /* --- West Karet Tengsin: CityLofts, Pavilion 1–4, Sahid City, Sudirman Park 46F Twins + LSPR, SMKN 38, Casa Domaine --- */
  w155097883: {
    n: 'CityLofts Sudirman',
    h: 116.5, st: 2, t: 'apartments', own: true,
    note: 'CityLofts Sudirman (30,5..116,5 m di atas sayap selatan CityWalk Sudirman, VERIFIED SV May 2025): tumpukan kotak balkon loft putih kantilever (#EFEFEF) di atas kaca gelap reses.',
  },
  w122152122: {
    n: 'Apartemen Pavilion · Tower 1',
    h: 116.5, st: 3, t: 'apartments', own: true,
    note: 'Apartemen Pavilion Tower 1 (VERIFIED SV Mar 2026): menara oktagonal krem-beige hangat (#DFD5C3) berlogia kaca perunggu & mahkota atap berundak.',
  },
  w122152063: {
    n: 'Apartemen Pavilion · Tower 2',
    h: 116.5, st: 3, t: 'apartments', own: true,
    note: 'Apartemen Pavilion Tower 2: menara hunian oktagonal krem-beige hangat dengan balkon logia & taman resor palem.',
  },
  w122152105: {
    n: 'Apartemen Pavilion · Tower 3',
    h: 116.5, st: 3, t: 'apartments', own: true,
    note: 'Apartemen Pavilion Tower 3: menara hunian oktagonal krem-beige hangat di utara Pavilion Retail Arcade.',
  },
  w122152183: {
    n: 'Apartemen Pavilion · Tower 4',
    h: 116.5, st: 3, t: 'apartments', own: true,
    note: 'Apartemen Pavilion Tower 4: menara hunian oktagonal krem-beige hangat menghadap CityWalk & MidPlaza.',
  },
  w656473457: {
    n: 'Pavilion Retail Arcade',
    h: 16.0, st: 3, t: 'commercial', own: true,
    note: 'Pavilion Retail Arcade (VERIFIED SV Mar 2026): podium ritel dinding krem beratap perisai hijau zamrud (#2C6B48) berderet kafe Koultoura, La Posta, & teras tropis.',
  },
  w494970790: {
    n: 'Apartemen Sahid Sudirman Residence',
    h: 162.3, st: 3, t: 'apartments', own: true,
    note: 'Apartemen Sahid Sudirman Residence (162,3 m, VERIFIED SV May 2025): menara pracetak krem-beige (#DDD2C0) berbalkon sudut berundak, pagar putih, Kopi Kenangan & restoran Daikichi.',
  },
  w655780523: {
    n: 'Apartemen Sahid Sudirman · Sayap Barat',
    h: 163.2, st: 3, t: 'apartments', own: true,
    note: 'Sayap barat Apartemen Sahid Sudirman Residence selaras fasad krem-beige & balkon kaca perunggu.',
  },
  w655780524: {
    n: 'Istana Sahid · Tower Barat',
    h: 91.5, st: 3, t: 'apartments', own: true,
    note: 'Istana Sahid Tower Barat (VERIFIED SV May 2025): menara hunian terakota-beige (#C7A991) berlogia dalam & atap perisai terakota menghadap 2 lapangan tenis merah.',
  },
  w655780525: {
    n: 'Istana Sahid · Tower Timur',
    h: 91.5, st: 3, t: 'apartments', own: true,
    note: 'Istana Sahid Tower Timur: menara kembar terakota-beige berlogia & atap limasan terakota di loop batu bulat Jl. Sahid Sudirman.',
  },
  w655780526: {
    n: 'RS Sahid Sahirman Memorial Hospital',
    h: 14.0, st: 3, t: 'hospital', own: true,
    note: 'Rumah Sakit Sahid Sahirman di kawasan Sahid City: gedung medis krem-putih berkanopi IGD merah-putih & lambang kesehatan.',
  },
  w494970778: {
    n: 'Sahid Office Boutique',
    h: 16.0, st: 3, t: 'office', own: true,
    note: 'Deretan ruko kantor butik 4 lantai Sahid Office Boutique (LaSalle College & perkantoran) berfasad krem-kaca & kanopi drop-off.',
  },
  w122152269: {
    n: 'RS Murni Teguh Sudirman Jakarta',
    h: 62.4, st: 2, t: 'hospital', own: true,
    note: 'RS Murni Teguh Sudirman Jakarta (62,4 m): menara rumah sakit putih-toska modern dengan kanopi ambulans IGD, logo Kemenkes & huruf 3D rumah sakit.',
  },
  w162657891: {
    n: "Masjid Jami' Sahid Nurul Iman",
    h: 12.0, st: 4, t: 'mosque', own: true,
    note: "Masjid Jami' Sahid Nurul Iman (Sahid City, VERIFIED SV): portal batu krem terang (#E8DFCE) berpelengkung Islam tinggi, kisi mashrabiya biru-toska (#286C75), kubah perak, & kolam koi.",
  },
  w561043953: {
    n: 'Apartemen Sudirman Park · Tower A (Amarilis)',
    h: 148.0, st: 3, t: 'apartments', own: true,
    note: 'Sudirman Park Tower A Amarilis (46 lantai, 148 m, FIX bug OSM 6 m!): menara apartemen Agung Podomoro krem-terakota berbalkon reses, inti vertikal, & pergola atap.',
  },
  w561043954: {
    n: 'Apartemen Sudirman Park · Tower B (Bougenville)',
    h: 148.0, st: 3, t: 'apartments', own: true,
    note: 'Sudirman Park Tower B Bougenville (46 lantai, 148 m, FIX bug OSM 6 m!): menara kembar selatan mengapit kolam laguna resor w655011386 & taman tropis.',
  },
  w655011393: {
    n: 'Sudirman Park · Podium Komersial & Penghubung',
    h: 14.0, st: 3, t: 'commercial', own: true,
    note: 'Podium penghubung komersial Sudirman Park (FIX OSM 6 m!): deret ritel resmi Indomaret, Alfamart, FamilyMart, Kopi Kenangan, Starbucks & akses LSPR.',
  },
  w494970796: {
    n: 'LSPR Institute Campus & Ruko Sudirman Park',
    h: 11.0, st: 7, t: 'college', own: true,
    note: 'Kampus LSPR (London School of Public Relations) & blok ruko 4 lantai beratap mansard arang di Jl. K.H. Mas Mansyur (VERIFIED SV Apr 2025) dengan gerai Indomaret, Alfamart, Kopi Kenangan & Food Square.',
  },
  w1069204678: {
    n: 'IALF Jakarta',
    h: 11.5, st: 3, t: 'school', own: true,
    note: 'Gedung pendidikan IALF Jakarta di kompleks Sudirman Park berfasad krem-biru modern & kanopi masuk.',
  },
  w334982997: {
    n: 'SMK Negeri 38 Jakarta',
    h: 14.0, st: 4, t: 'school', own: true,
    note: 'SMKN 38 Jakarta (selatan Shangri-La Jakarta): kompleks sekolah kejuruan 3 lantai krem-biru beratap genteng terakota, lapangan upacara, tiang bendera & lambang Tut Wuri Handayani.',
  },
  w496543972: {
    n: 'Casa Domaine Privé',
    h: 210.0, st: 2, t: 'apartments', own: true,
    note: 'Casa Domaine Privé (210 m, barat Shangri-La Residences): menara hunian super-mewah berkaca perak-biru & sirip balkon putih ramping.',
  },
  w334968139: {
    n: 'Masjid Al-Ijtihad Karet Tengsin',
    h: 9.0, st: 4, t: 'mosque', own: true,
    note: 'Masjid Al-Ijtihad (Jl. Karet Pasar Baru Timur 5, VERIFIED SV): masjid kampung Karet Tengsin putih-hijau berkubah rusuk & kanopi teras merah-hijau.',
  },
  w334982526: {
    n: "Masjid Jami' Al-Muttaqien Karet Tengsin",
    h: 8.0, st: 4, t: 'mosque', own: true,
    note: "Masjid Jami' Al-Muttaqien Karet Tengsin: masjid lingkungan putih-hijau berkubah perak & serambi lengkung.",
  },
});

/** Raw OSM building:part IDs suppressed via ctx.LMSKIP to eliminate ghost cores inside Menara Astra & Menara Da Vinci. */
export const SUDIRMAN_MID_SKIP_PART_IDS = Object.freeze([
  'w1068757719', // Menara Da Vinci cupola part
  'w1068757720', // Menara Da Vinci upper shaft part
  'w1068757722', // Menara Da Vinci lantern part
  'w1068757723', // Menara Da Vinci mid shaft part
  'w1068757725', // Menara Astra main tower part
  'w1068757726', // Menara Astra lower shaft part
]);

/** Tight exclusion boxes ONLY over water basins, tennis courts, sports pitches & plaza fountains so Stage-0 trees & parcel props stay lush around every building setback. */
export const SUDIRMAN_MID_NO_TREE_RECTS = Object.freeze([
  [-872, -814, 2614, 2650], // Anandamaya resort pool & red tennis court
  [-1076, -1054, 2428, 2462], // Sudirman Park resort lagoon pool
  [-986, -946, 2886, 2920], // Istana Sahid twin red tennis courts
  [-1068, -1058, 2782, 2814], // CityWalk Sudirman West Lobby fountain
  [-794, -764, 2922, 2948], // Menara Da Vinci motor-court fountain
  [-1075, -1044, 2203, 2224], // SMKN 38 basketball/upacara court
  [-420, -391, 2797, 2812], // SMPN 58 & SDN Setiabudi 01 basketball court
  [-319, -268, 2946, 2990], // Setiabudi Mini Soccer pitch
  [-1006, -961, 2595, 2671], // Karet Tengsin / Pavilion community sports pitch
]);

/**
 * Curated multi-species corridor, forecourt & courtyard trees (`[x, z, speciesName, scale]`).
 * Species strictly obey AGENTS.md urban setback rules (compact `ketapang_tier`, `tabebuya`,
 * `tabebuya_yel`, `palem`, `glodokan`, `semak_tropis` near walls; `angsana` on wide setbacks).
 * Every position is runtime-guarded against roads (`roadIdx`) and building footprints.
 */
export const SUDIRMAN_MID_TREES = Object.freeze([
  /* Jl. Jenderal Sudirman West Promenade (Wisma KEIAI -> Menara Astra -> Nugra Santana -> MidPlaza -> Da Vinci -> Grand Sahid) */
  [-630, 2465, 'ketapang_tier', 0.95], [-634, 2492, 'tabebuya', 0.92], [-639, 2520, 'palem', 1.05],
  [-645, 2552, 'palem', 1.08],         [-648, 2638, 'ketapang_tier', 0.96], [-658, 2678, 'tabebuya_yel', 0.94],
  [-666, 2714, 'palem', 1.05],         [-676, 2754, 'ketapang_tier', 0.95], [-692, 2792, 'palem', 1.04],
  [-704, 2828, 'tabebuya', 0.92],      [-714, 2868, 'ketapang_tier', 0.96], [-726, 2906, 'glodokan', 1.02],
  [-736, 2944, 'palem', 1.08],         [-750, 2984, 'ketapang_tier', 0.95], [-768, 3032, 'tabebuya_yel', 0.94],
  [-784, 3082, 'ketapang_tier', 0.95], [-796, 3132, 'palem', 1.04],

  /* Jl. Jenderal Sudirman East Promenade (Wisma Indocement -> Bumiputera -> Indofood -> Marein -> Prudential -> Chase -> Sinarmas) */
  [-548, 2452, 'palem', 1.08],         [-560, 2502, 'ketapang_tier', 0.96], [-574, 2556, 'tabebuya', 0.92],
  [-586, 2608, 'palem', 1.06],         [-594, 2662, 'ketapang_tier', 0.95], [-604, 2708, 'palem', 1.05],
  [-614, 2758, 'tabebuya_yel', 0.92],  [-624, 2806, 'ketapang_tier', 0.96], [-636, 2856, 'palem', 1.06],
  [-648, 2902, 'tabebuya', 0.92],      [-672, 2962, 'ketapang_tier', 0.96], [-688, 3016, 'palem', 1.05],
  [-708, 3064, 'tabebuya_yel', 0.92],  [-732, 3118, 'ketapang_tier', 0.96],

  /* Menara Astra & Anandamaya Forecourt / Resort Garden Palms */
  [-774, 2568, 'palem', 1.05],         [-778, 2642, 'palem', 1.05],         [-845, 2600, 'ketapang_tier', 0.92],
  [-848, 2664, 'tabebuya', 0.90],      [-814, 2594, 'palem', 1.02],

  /* Menara Da Vinci Formal Cypress/Glodokan Flanking Plaza */
  [-744, 2918, 'glodokan', 1.05],      [-748, 2952, 'glodokan', 1.05],      [-816, 2918, 'palem', 1.02],

  /* Sudirman Park & LSPR Courtyard Tropical Palms & Shade Canopy (Jl. KH Mas Mansyur) */
  [-1098, 2368, 'palem', 1.06],        [-1096, 2418, 'ketapang_tier', 0.95],[-1094, 2468, 'tabebuya', 0.92],
  [-1092, 2516, 'palem', 1.06],        [-1010, 2376, 'ketapang_tier', 0.94],[-1004, 2472, 'tabebuya_yel', 0.92],
  [-1118, 2426, 'ketapang_tier', 0.96],[-1114, 2492, 'palem', 1.04],

  /* Pavilion, CityWalk & Jl. KH Mas Mansyur Boulevard Shade */
  [-1086, 2588, 'ketapang_tier', 0.96],[-1084, 2648, 'tabebuya', 0.92],     [-1082, 2714, 'palem', 1.05],
  [-1074, 2762, 'ketapang_tier', 0.92],[-1074, 2834, 'tabebuya_yel', 0.92], [-1038, 2652, 'palem', 1.06],
  [-1034, 2734, 'ketapang_tier', 0.94],[-942, 2786, 'palem', 1.04],

  /* Sahid City Internal Palm Loop & Masjid Nurul Iman Garden */
  [-934, 2876, 'palem', 1.05],         [-934, 2928, 'palem', 1.05],         [-904, 2940, 'ketapang_tier', 0.94],
  [-946, 2962, 'tabebuya', 0.90],      [-1038, 2902, 'ketapang_tier', 0.95],

  /* Setiabudi East Pocket: HKBP, SMPN 58, SDN Setiabudi 01, Kantor Camat & The Peak */
  [-476, 2862, 'ketapang_tier', 0.94], [-476, 2918, 'tabebuya', 0.90],      [-462, 2746, 'palem', 1.02],
  [-382, 2742, 'ketapang_tier', 0.92], [-348, 2896, 'glodokan', 1.04],      [-348, 2942, 'palem', 1.06],
  [-442, 2928, 'ketapang_tier', 0.94], [-392, 2992, 'tabebuya_yel', 0.92],

  /* SMKN 38 Jakarta & Two Sudirman South Verge */
  [-1042, 2248, 'ketapang_tier', 0.95],[-1102, 2248, 'tabebuya', 0.92],     [-826, 2328, 'ketapang_tier', 0.96],
  [-824, 2436, 'palem', 1.04],
]);
