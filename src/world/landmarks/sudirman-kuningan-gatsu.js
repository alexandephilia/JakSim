import * as THREE from 'three';
import { mkOfficialLogoMat, mountLogoFlushOnRing, mountLogoOnFrame } from './official-logos.js';

/**
 * Jakarta Selatan Landmark Module D (`own: true` Photo-Verified Skyscraper Belt):
 * Covers Sudirman South, Semanggi, Mega Kuningan, Ciputra World, Gatot Subroto & HR Rasuna Said:
 *  - Fixes 4 critical OSM height defects:
 *      Gama Tower / Westin w227727799 (22m -> 285.5m!)
 *      Patra Jasa w484639235 (11.4m -> 80m!)
 *      The Ritz-Carlton Mega Kuningan w483409283 (15.2m -> 138m!)
 *      Oakwood Premier Cozmo w657098272 (19m -> 165m!)
 *  - Signature architectural silhouettes verified from Wikimedia photography:
 *      Balai Sarbini (1965 ribbed aluminum dome), Sampoerna Strategic Square (twin neoclassical domes),
 *      Menara Astra (lotus V-crown + rounded horizontal louvers), Jakarta Mori (KPF curved glass nose +
 *      65% white louvered wing), Sahid Sudirman, WTC 1-6, BRI I/II, Bakrie Tower (3 undulating dark navy
 *      diagrid blades!), Telkom Landmark, Capital Place / Four Seasons, Ciputra World (Raffles sail crown,
 *      DBS wave hood, Lotte Mall, Tokopedia, RDTX), Kuningan City (terracotta louver mall + AXA elliptical
 *      tower + Denpasar white towers), Trinity, World Capital, SMBC, Wisma Mulia 1-2, Centennial, Bank Mega!
 */

export const SUDIRMAN_KUNINGAN_CURATION = {
  /* Sudirman South & Semanggi */
  w119742886:  { n: 'Lippo Mall Nusantara · Balai Sarbini · Gedung Veteran RI (Nobu Bank)', h: 84, st: 2, t: 'mall', own: true, note: 'Kompleks ikonik Simpang Semanggi: Lippo Mall Nusantara (renovasi 2025 berfasad kisi batik & louver modern), kubah piring aluminium Balai Sarbini (1965), & menara kaca toska Gedung Veteran RI (Graha Purna Yudha / Nobu National Bank).' },
  w116712467:  { n: 'Sampoerna Strategic Square (North Tower)', h: 158, st: 1, t: 'office', own: true, note: 'Menara kembar neoklasik granit merah-muda bermahkota kubah kaca-baja bercahaya di Jl. Jend. Sudirman.' },
  w116712470:  { n: 'Sampoerna Strategic Square (South Tower)', h: 158, st: 1, t: 'office', own: true, note: 'Menara selatan Sampoerna Strategic Square terhubung atrium kaca melengkung megah.' },
  w455441406:  { n: 'Menara Astra', h: 261.5, st: 2, t: 'office', own: true, note: 'Menara 47 lantai (261,5 m) karya Nikken Sekkei berkaca navy-gelap bersirip louver horizontal melengkung & mahkota teratai.' },
  w1098419496: { n: 'Jakarta Mori Tower', h: 266, st: 2, t: 'office', own: true, note: 'Menara kaca perak-es 59 lantai (266 m) karya KPF berhidung kaca lengkung & sayap kisi putih bertingkat.' },
  w469597080:  { n: 'Sahid Sudirman Centre', h: 258, st: 2, t: 'office', own: true, note: 'Pencakar langit 59 lantai (258 m) berkaca perak-biru berpilaster granit lebar & mahkota rangka baja terbuka.' },
  w120827530:  { n: 'Millennium Centennial Centre', h: 254, st: 2, t: 'office', own: true, note: 'Menara perkantoran 53 lantai (254 m) berkaca biru-sampanye berbidang bevel di Jl. Jend. Sudirman.' },
  w494146333:  { n: 'Sinarmas MSIG Tower', h: 245, st: 2, t: 'office', own: true, note: 'Menara perkantoran 48 lantai (245 m) berfasad kisi logam perak-biru karya Marchetti-Gould.' },
  w228957616:  { n: 'International Financial Centre (IFC) Tower 2', h: 213, st: 2, t: 'office', own: true, note: 'Menara perkantoran LEED Platinum 48 lantai (213 m) bergrid sirip peneduh horizontal perak.' },
  w120827477:  { n: 'Indofood Tower (Sudirman Plaza)', h: 158, st: 1, t: 'office', own: true, note: 'Menara perkantoran granit krem & kaca zamrud 38 lantai di koridor Sudirman.' },
  w120827515:  { n: 'World Trade Center 1 Jakarta', h: 90, st: 1, t: 'office', own: true, note: 'Gedung WTC 1 berfasad marmer putih horizontal & jendela lengkung setengah lingkaran ikonik di lantai puncak.' },
  w116712464:  { n: 'World Trade Center 2 Jakarta', h: 160, st: 2, t: 'office', own: true, note: 'Menara kaca biru-es modern 30 lantai bagian kompleks World Trade Center Jakarta.' },
  w456738046:  { n: 'World Trade Center 3 Jakarta', h: 209, st: 2, t: 'office', own: true, note: 'Menara flagship 44 lantai (209 m) WTC Jakarta berkaca jernih & mahkota rangka diagrid.' },
  w120827472:  { n: 'World Trade Center 5 Jakarta', h: 67, st: 1, t: 'office', own: true, note: 'Gedung perkantoran putih-gelap modernis bagian kompleks WTC Sudirman.' },
  w116712471:  { n: 'World Trade Center 6 Jakarta', h: 67, st: 1, t: 'office', own: true, note: 'Gedung perkantoran putih-gelap kembar di gerbang barat WTC Sudirman.' },
  w120834549:  { n: 'Gedung BRI II', h: 143, st: 2, t: 'office', own: true, note: 'Menara kantor pusat BRI (143 m, 1:1 foto bri2_pin.jpg): podium granit coklat-mahoni 3 lantai berderet 11 jendela persegi, shaft kaca cermin biru-langit dengan 11 jendela loteng putih, & mahkota layar kisi-kisi merah lengkung.' },
  w120837226:  { n: 'Gedung BRI I', h: 95, st: 2, t: 'office', own: true, note: 'Menara BRI I hasil renovasi modern (95 m, 1:1 foto bri_tower_2025.jpg): bidang pracetak putih membelah diagonal di atas dinding tirai kaca biru-kobalt & emblem BRI biru bercahaya di puncak runcing.' },
  w120834557:  { n: 'Gedung Parkir BRI Sudirman', h: 27, st: 1, t: 'parking', own: true, note: 'Gedung parkir bertingkat 7 lapis kompleks BRI Sudirman dengan sirip spandrel beton putih horizontal & rongga parkir terbuka.' },
  w484874670:  { n: 'Gedung Olahraga BRI Sudirman', h: 15, st: 1, t: 'sports_hall', own: true, note: 'Gedung Olahraga BRI beratap lengkung membran putih di sisi utara kompleks BRI Sudirman.' },
  w120827529:  { n: 'Wisma Intiland (Wisma Dharmala Sakti)', h: 110, st: 1, t: 'office', own: true, note: 'Mahakarya brutalisme tropis Paul Rudolph (1986, 1:1 foto intiland_ext.jpg): kolom silinder putih eksternal, tumpukan kanopi peneduh miring diagonal berteras hijau, inti belakang putih beratap miring & logo intiland.' },
  w119773303:  { n: 'Wisma GKBI', h: 136, st: 2, t: 'office', own: true, note: 'Menara perkantoran 37 lantai (136 m, HOK) berkaca reflektif hijau-toska berjenjang sudut dengan drum kaca silinder perak-biru & logo GKBI di puncak.' },
  w491265975:  { n: 'AIA Central', h: 163, st: 2, t: 'office', own: true, note: 'Menara perkantoran kaca biru-baja 39 lantai bermahkota aksen merah AIA.' },
  w1188471209: { n: 'Mangkuluhur City Apartment Tower A (Regent Residences)', h: 224, st: 2, t: 'apartments', own: true, note: 'Menara residensial & hotel mewah 224 m berkaca biru-slate gelap berbingkai logam charcoal menjulang di belakang Mangkuluhur City.' },
  w481932419:  { n: 'Mangkuluhur City Office Tower One (KEB Hana Bank)', h: 118, st: 2, t: 'office', own: true, note: 'Menara perkantoran 33 lantai berkaca perak-biru horizontal diapit sayap logam charcoal gelap, cekungan sky-terrace terbuka & lobi berkolom KEB Hana Bank.' },
  w1188471208: { n: 'Mangkuluhur Residences by Lorin', h: 128, st: 2, t: 'apartments', own: true, note: 'Menara apartemen mewah 36 lantai berkaca toska-slate gelap dengan celah inti vertikal, balkon berpagar perak & mahkota charcoal gelap.' },

  /* Mega Kuningan, Ciputra World, Gatot Subroto & HR Rasuna Said */
  w227727799:  { n: 'Gama Tower (The Westin Jakarta)', h: 285.5, st: 2, t: 'office', own: true, note: 'Pencakar langit 64 lantai (285,5 m, FIX bug OSM 22 m!): shaft kaca biru-perak, cekungan Westin & drum kaca bundar Henshin di puncak.' },
  w121129239:  { n: 'Bakrie Tower (Rasuna Epicentrum)', h: 214, st: 2, t: 'office', own: true, note: 'Mahakarya HOK: 3 bilah menara kaca biru-tengah-malam berdiagrid yang meliuk bergelombang (twisting Z-form).' },
  w156830023:  { n: 'Menara Telkom Landmark', h: 220, st: 2, t: 'office', own: true, note: 'Menara 52 lantai (220 m) karya Woods Bagot berfasad layar aluminium putih melengkung & taman langit.' },
  w396809778:  { n: 'Capital Place & Four Seasons Hotel', h: 215, st: 2, t: 'office', own: true, note: 'Karya Cesar Pelli: gelombang sirip peneduh aluminium perak horizontal di atas podium hotel batu Four Seasons.' },
  w659613480:  { n: 'Raffles Hotel & Residences (Ciputra World 1)', h: 253.3, st: 2, t: 'hotel', own: true, note: 'Menara kaca biru-toska 52 lantai (253,3 m) bermahkota layar miring melengkung di Ciputra World 1.' },
  w512873524:  { n: 'DBS Bank Tower (Ciputra World 1)', h: 194, st: 2, t: 'office', own: true, note: 'Menara perkantoran kaca toska kembar bermahkota tudung lengkung & logo merah-perak DBS.' },
  w512873522:  { n: 'Lotte Mall (Ciputra World 1)', h: 26, st: 2, t: 'mall', own: true, note: 'Mal flagship Ciputra World 1 berfasad pita kaca lengkung & batu hangat di Jl. Prof. Dr. Satrio.' },
  w484645138:  { n: 'Tokopedia Tower (Ciputra World 2)', h: 207, st: 2, t: 'office', own: true, note: 'Menara perkantoran 51 lantai (207 m) berkaca zamrud-perak bersirip vertikal modern.' },
  w798556614:  { n: 'RDTX Place', h: 196, st: 2, t: 'office', own: true, note: 'Menara perkantoran modern 47 lantai (196 m) berkaca biru-perak berteras di Jl. Prof. Dr. Satrio.' },
  w228763259:  { n: 'Kuningan City Mall', h: 38, st: 2, t: 'mall', own: true, note: 'Mal modern berfasad kisi-kisi terakota-tembaga horizontal & atrium kaca miring di Jl. Prof. Dr. Satrio.' },
  w660496973:  { n: 'AXA Tower (Kuningan City)', h: 195, st: 2, t: 'office', own: true, note: 'Menara kaca hijau-toska berdenah elips melengkung 45 lantai bermahkota rangka lengkung.' },
  w660496974:  { n: 'Denpasar Residence (Kuningan City)', h: 218, st: 2, t: 'apartments', own: true, note: 'Menara apartemen putih tinggi 53 lantai berujung lengkung di kompleks Kuningan City.' },
  w850317449:  { n: 'Trinity Tower', h: 246, st: 2, t: 'office', own: true, note: 'Menara perkantoran 50 lantai (246 m) berkaca perak-biru berpotongan bevel tegas di Rasuna Said.' },
  w657098275:  { n: 'World Capital Tower (Mega Kuningan)', h: 244.3, st: 2, t: 'office', own: true, note: 'Menara Grade-A 51 lantai (244,3 m) berkaca biru reflektif & mahkota kaca transparan miring di Mega Kuningan.' },
  w483378449:  { n: 'Menara SMBC (BTPN Tower)', h: 223, st: 2, t: 'office', own: true, note: 'Menara perkantoran 48 lantai (223 m) bergrid sirip logam perak-zamrud di pusat Mega Kuningan.' },
  w483409283:  { n: 'The Ritz-Carlton Jakarta, Mega Kuningan', h: 138, st: 1, t: 'hotel', own: true, note: 'Hotel mewah 26 lantai (138 m, FIX bug OSM 15,2 m!) berfasad neoklasik krem-sampanye di Mega Kuningan.' },
  w104760635:  { n: 'JW Marriott Hotel Jakarta', h: 128, st: 1, t: 'hotel', own: true, note: 'Hotel bintang 5 30 lantai berfasad batu kapur krem-hangat & kubah kecil klasik di Mega Kuningan.' },
  w657098272:  { n: 'Oakwood Premier Cozmo', h: 165, st: 2, t: 'hotel', own: true, note: 'Menara apartemen servis mewah 45 lantai (165 m, FIX bug OSM 19 m!) berkaca biru-perak di Mega Kuningan.' },
  w125699132:  { n: 'Cyber 2 Tower', h: 156, st: 2, t: 'office', own: true, note: 'Menara perkantoran kaca biru-gelap & bingkai aluminium perak di HR Rasuna Said.' },
  w483610514:  { n: 'Sopo Del Tower A', h: 167, st: 2, t: 'office', own: true, note: 'Menara perkantoran modern berfasad batu krem & kaca gelap bertingkat di Mega Kuningan.' },
  w483602802:  { n: 'Sopo Del Tower B', h: 156, st: 2, t: 'office', own: true, note: 'Menara kembar selatan kompleks Sopo Del Mega Kuningan.' },
  w484639237:  { n: 'Wisma Mulia 1', h: 195, st: 1, t: 'office', own: true, note: 'Menara perkantoran 54 lantai (195 m) ikonik Gatot Subroto berfasad granit krem & kaca keemasan bermahkota cincin.' },
  w484661246:  { n: 'Wisma Mulia 2', h: 128, st: 1, t: 'office', own: true, note: 'Menara kembar modern Wisma Mulia berfasad granit krem-perunggu di Jl. Gatot Subroto.' },
  w123422053:  { n: 'Centennial Tower', h: 164, st: 1, t: 'office', own: true, note: 'Menara perkantoran 45 lantai berpodium batu putih klasik & shaft kaca biru-toska di Gatot Subroto.' },
  w484639235:  { n: 'Patra Jasa Office Tower', h: 80, st: 1, t: 'office', own: true, note: 'Menara perkantoran ikonik 21 lantai (80 m, FIX bug OSM 11,4 m!) bersirip beton putih horizontal di persimpangan Kuningan.' },
  w120840856:  { n: 'Menara Jamsostek (North Tower)', h: 92, st: 2, t: 'office', own: true, note: 'Menara utara BPJS Ketenagakerjaan berkaca toska gelap & bingkai perak di Gatot Subroto.' },
  w156834772:  { n: 'Menara Jamsostek (South Tower)', h: 104, st: 2, t: 'office', own: true, note: 'Menara selatan Jamsostek berkaca toska gelap & puncak piramida perak.' },
  w120840850:  { n: 'Menara Bank Mega (Transmedia)', h: 80.5, st: 2, t: 'office', own: true, note: 'Menara kantor pusat Bank Mega & Transmedia berkaca perunggu-emas melengkung di Jl. Kapten Tendean.' },
  w483611797:  { n: 'Gedung Kementerian Perindustrian RI', h: 94, st: 1, t: 'government', own: true, note: 'Menara Kementerian Perindustrian RI di Jl. Gatot Subroto (94 m, 1:1 foto kemenperin.jpg): deret sirip beton pracetak putih vertikal membingkai celah kaca perunggu gelap, inti samping putih beremblem roda gigi hijau-marun & parapet 3D KEMENTERIAN PERINDUSTRIAN.' },
  w120840864:  { n: 'Balai Kartini', h: 18, st: 1, t: 'commercial', own: true, note: 'Paviliun konvensi neoklasik-modernis putih Balai Kartini di Jl. Gatot Subroto (1:1 foto balai_kartini.jpg): pilaster beralur, kornis dentil, pedimen segitiga depan, lentera atap piramida runcing & halaman palem kipas.' },
  w484855155:  { n: 'SMESCO Indonesia (SME Tower)', h: 56, st: 2, t: 'commercial', own: true, note: 'Pusat UKM Nasional SMESCO Indonesia di Jl. Gatot Subroto (56 m, 1:1 foto smesco_tower.jpg): podium pameran berpintu pedimen kaca UKM GALLERY & menara sayap-V kupu-kupu putih memeluk atrium kaca biru-safir bermahkota SME TOWER.' },
  w122152070:  { n: 'Kantor Pusat BPJS Ketenagakerjaan', h: 52.5, st: 1, t: 'office', own: true, note: 'Gedung Kantor Pusat BPJS Ketenagakerjaan di Jl. Gatot Subroto: fasad pita abu-putih horizontal terbelah poros kaca gelap vertikal & mahkota layar lengkung bertingkat.' },
};

export function initSudirmanKuninganGatsu(ctx) {
  const { frame, safeInset, hollowParapet } = ctx.LK;
  const {
    LMK, addDet, archGlassPBR, archSolidPBR, box, cyl, ext,
    matAndesite, matCyanGlass, mkCanvasPBR, patch, rep, spireM, w1Bronze, w1Champ, w1PO,
  } = ctx;

  const scaleR = (rg, k) => {
    let sx = 0, sz = 0; for (const p of rg) { sx += p[0]; sz += p[1]; }
    sx /= rg.length; sz /= rg.length;
    return rg.map(p => [sx + (p[0] - sx) * k, sz + (p[1] - sz) * k]);
  };
  /* Exact length²-weighted mod-90° orthogonal frame (ZERO PCA skew on squares & rectangles!) */
  const rectFrameOf = (ring, prefDir = null) => {
    let sx = 0, sy = 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
      if (l < 1.5) continue;
      const ang = Math.atan2(dz, dx);
      sx += Math.cos(4 * ang) * l * l;
      sy += Math.sin(4 * ang) * l * l;
    }
    let a0 = Math.atan2(sy, sx) * 0.25;
    if (prefDir) {
      let bestA = a0, bestDot = -1e9;
      const pl = Math.hypot(prefDir[0], prefDir[1]) || 1;
      const px = prefDir[0] / pl, pz = prefDir[1] / pl;
      for (let k = 0; k < 4; k++) {
        const ak = a0 + k * Math.PI * 0.5;
        const d = Math.cos(ak) * px + Math.sin(ak) * pz;
        if (d > bestDot) { bestDot = d; bestA = ak; }
      }
      a0 = bestA;
    }
    const ux = Math.cos(a0), uz = Math.sin(a0), vx = -uz, vz = ux;
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const [x, z] of ring) {
      const u = x * ux + z * uz, v = x * vx + z * vz;
      if (u < u0) u0 = u; if (u > u1) u1 = u;
      if (v < v0) v0 = v; if (v > v1) v1 = v;
    }
    const uc = (u0 + u1) * 0.5, vc = (v0 + v1) * 0.5;
    const fr = frame(uc * ux + vc * vx, uc * uz + vc * vz, a0);
    return Object.assign(fr, { L: u1 - u0, W: v1 - v0, hL: (u1 - u0) * 0.5, hW: (v1 - v0) * 0.5 });
  };

  /* ---------- Photo-Verified Architectural PBR Materials (Distinct per Landmark!) ---------- */
  const matSkWhite   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xefede6, roughness: 0.42, metalness: 0.08 }), 'skWht',  { scale: 0.28, wetK: 0.18, floodK: 0.88 });
  const matSkSilver  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xcad2dc, roughness: 0.28, metalness: 0.66 }), 'skSlv',  { scale: 0.34, wetK: 0.14 });
  const matSkAlum    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd6dce2, roughness: 0.24, metalness: 0.78 }), 'skAlm',  { scale: 0.30, wetK: 0.12 });
  const matSkCream   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdccdb7, roughness: 0.48, metalness: 0.08 }), 'skCrm',  { scale: 0.32, wetK: 0.20 });
  const matSkPinkGr  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc9b4aa, roughness: 0.48, metalness: 0.10 }), 'skPnkG', { scale: 0.32, wetK: 0.20 });
  const matSkCopper  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xa45e3d, roughness: 0.48, metalness: 0.26 }), 'skCop',  { scale: 0.34, wetK: 0.18 });
  const matSkDark    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x202630, roughness: 0.42, metalness: 0.52 }), 'skDk',   { scale: 0.36, wetK: 0.20 });
  const matSkRoof    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.76, metalness: 0.14 }), 'skRf',   { scale: 0.42, wetK: 0.22 });
  const matSkCrimson = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc42a2a, roughness: 0.38, metalness: 0.24 }), 'skCrmR', { scale: 0.38, wetK: 0.16 });
  const matSkGreen   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x346f3a, roughness: 0.86, metalness: 0.0 }),  'skGrn',  { scale: 0.46, wetK: 0.12 });

  const matAstraGlass   = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x162230, roughness: 0.06, metalness: 0.26, ...w1PO }), 'astGls', { floorH: 4.0, bayW: 1.9, envBoost: 1.95, nightLit: 1.35 });
  const matMoriGlass    = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x6c90aa, roughness: 0.05, metalness: 0.22, ...w1PO }), 'mriGls', { floorH: 4.1, bayW: 2.0, envBoost: 2.15, nightLit: 1.32 });
  const matGamaGlass    = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x385a74, roughness: 0.06, metalness: 0.24, ...w1PO }), 'gamGls', { floorH: 4.0, bayW: 2.0, envBoost: 2.05, nightLit: 1.38 });
  const matBakrieGlass  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x132036, roughness: 0.05, metalness: 0.30, ...w1PO }), 'bkrGls', { floorH: 4.0, bayW: 1.8, envBoost: 2.10, nightLit: 1.30 });
  const matCiputraGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x226878, roughness: 0.06, metalness: 0.22, ...w1PO }), 'cipGls', { floorH: 4.0, bayW: 2.0, envBoost: 2.08, nightLit: 1.34 });
  const matAxaGlass     = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x185c5c, roughness: 0.06, metalness: 0.22, ...w1PO }), 'axaGls', { floorH: 3.9, bayW: 2.0, envBoost: 2.02, nightLit: 1.32 });
  const matGoldGlass    = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x625236, roughness: 0.06, metalness: 0.30, ...w1PO }), 'gldGls', { floorH: 3.9, bayW: 2.1, envBoost: 2.00, nightLit: 1.30 });
  const matSlateGlass   = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x263c50, roughness: 0.06, metalness: 0.22, ...w1PO }), 'sltGls', { floorH: 4.0, bayW: 2.0, envBoost: 1.96, nightLit: 1.28 });

  const matRimWarm = patch(new THREE.MeshStandardMaterial({ color: 0xfff2d8, roughness: 0.22, emissive: 0xffd07a, emissiveIntensity: 0.06 }), 'skRmW', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.30, 1.05, 0.68) * (0.03 + 1.25 * uNight);');
  });
  const matRimCool = patch(new THREE.MeshStandardMaterial({ color: 0xdcf4ff, roughness: 0.20, emissive: 0x6ec6ff, emissiveIntensity: 0.06 }), 'skRmC', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.55, 1.00, 1.42) * (0.03 + 1.20 * uNight);');
  });

  /* ---------- Official Bundled Logos via official-logos.js ---------- */
  const logoAstra       = mkOfficialLogoMat(ctx, 'astra',        { mode: 'fascia', bg: '#0c1828', accent: '#3aa0e8', invertDarkToWhite: true, wPx: 512, hPx: 160, padX: 0.08, padY: 0.12 });
  const logoMori        = mkOfficialLogoMat(ctx, 'jakarta-mori', { mode: 'fascia', bg: '#111d2a', accent: '#4cb8ec', wPx: 512, hPx: 160, padX: 0.06, padY: 0.10 });
  const logoSahid       = mkOfficialLogoMat(ctx, 'sahid',        { mode: 'fascia', bg: '#101d2e', accent: '#74baee', wPx: 512, hPx: 160, padX: 0.06, padY: 0.10 });
  const logoWtc         = mkOfficialLogoMat(ctx, 'wtc-jakarta',  { mode: 'fascia', bg: '#132234', accent: '#aacce8', wPx: 512, hPx: 160, padX: 0.08, padY: 0.10 });
  const logoBri         = mkOfficialLogoMat(ctx, 'bri',          { mode: 'fascia', bg: '#f6f8fc', accent: '#00529c', wPx: 512, hPx: 160, padX: 0.08, padY: 0.12 });
  const logoSampoerna   = mkOfficialLogoMat(ctx, 'sampoerna',    { mode: 'fascia', bg: '#1a1612', accent: '#d4ae5c', wPx: 512, hPx: 160, padX: 0.06, padY: 0.10 });
  const logoAia         = mkOfficialLogoMat(ctx, 'aia',          { mode: 'fascia', bg: '#ffffff', accent: '#d31145', wPx: 512, hPx: 160, padX: 0.08, padY: 0.14 });
  const logoSinarmas    = mkOfficialLogoMat(ctx, 'sinarmas',     { mode: 'fascia', bg: '#161a20', accent: '#d92828', invertDarkToWhite: true, wPx: 512, hPx: 160, padX: 0.08, padY: 0.12 });
  const logoWestin      = mkOfficialLogoMat(ctx, 'westin',       { mode: 'fascia', bg: '#16202a', accent: '#d8e4ec', invertDarkToWhite: true, wPx: 512, hPx: 150, padX: 0.08, padY: 0.14 });
  const logoSeabank     = mkOfficialLogoMat(ctx, 'seabank',      { mode: 'fascia', bg: '#142030', accent: '#f36f21', invertDarkToWhite: true, wPx: 512, hPx: 150, padX: 0.08, padY: 0.12 });
  const logoBakrie      = mkOfficialLogoMat(ctx, 'bakrie',       { mode: 'fascia', bg: '#0f1726', accent: '#e23e2a', wPx: 512, hPx: 160, padX: 0.08, padY: 0.10 });
  const logoTelkom      = mkOfficialLogoMat(ctx, 'telkom',       { mode: 'fascia', bg: '#f8f8fa', accent: '#e21c24', wPx: 512, hPx: 160, padX: 0.08, padY: 0.12 });
  const logoFourSeasons = mkOfficialLogoMat(ctx, 'four-seasons', { mode: 'fascia', bg: '#181614', accent: '#e0c68c', wPx: 512, hPx: 160, padX: 0.06, padY: 0.10 });
  const logoRaffles     = mkOfficialLogoMat(ctx, 'raffles',      { mode: 'fascia', bg: '#141a20', accent: '#d6b66a', invertDarkToWhite: true, wPx: 512, hPx: 160, padX: 0.08, padY: 0.12 });
  const logoDbs         = mkOfficialLogoMat(ctx, 'dbs',          { mode: 'fascia', bg: '#16222c', accent: '#e01e24', invertDarkToWhite: true, wPx: 512, hPx: 160, padX: 0.08, padY: 0.12 });
  const logoLotte       = mkOfficialLogoMat(ctx, 'lotte',        { mode: 'fascia', bg: '#f8f6f2', accent: '#d41b2c', wPx: 512, hPx: 160, padX: 0.10, padY: 0.14 });
  const logoTokopedia   = mkOfficialLogoMat(ctx, 'tokopedia',    { mode: 'fascia', bg: '#122218', accent: '#42b549', invertDarkToWhite: true, wPx: 512, hPx: 160, padX: 0.08, padY: 0.12 });
  const logoKuncit      = mkOfficialLogoMat(ctx, 'kuningan-city',{ mode: 'fascia', bg: '#261812', accent: '#ee9844', wPx: 512, hPx: 160, padX: 0.06, padY: 0.10 });
  const logoAxa         = mkOfficialLogoMat(ctx, 'axa',          { mode: 'fascia', bg: '#102446', accent: '#e0242a', wPx: 512, hPx: 160, padX: 0.10, padY: 0.12 });
  const logoSmbc        = mkOfficialLogoMat(ctx, 'smbc',         { mode: 'fascia', bg: '#0c3022', accent: '#80c832', invertDarkToWhite: true, wPx: 512, hPx: 160, padX: 0.08, padY: 0.12 });
  const logoRitz        = mkOfficialLogoMat(ctx, 'ritz-carlton', { mode: 'fascia', bg: '#14171f', accent: '#d8b566', wPx: 512, hPx: 180, padX: 0.06, padY: 0.10 });
  const logoJw          = mkOfficialLogoMat(ctx, 'jw-marriott',  { mode: 'fascia', bg: '#181410', accent: '#d6b062', wPx: 512, hPx: 160, padX: 0.06, padY: 0.10 });
  const logoBankMega    = mkOfficialLogoMat(ctx, 'bank-mega',    { mode: 'fascia', bg: '#1a1610', accent: '#f29f05', invertDarkToWhite: true, wPx: 512, hPx: 160, padX: 0.08, padY: 0.12 });
  const logoPlazaSem    = mkOfficialLogoMat(ctx, 'plaza-semanggi', { mode: 'fascia', bg: '#181a22', accent: '#d8b056', wPx: 512, hPx: 160, padX: 0.06, padY: 0.10 });

  const hollowRim = (ring, y0, y1, oSc = 0.96, iSc = 0.88) => ext([scaleR(ring, oSc), [...scaleR(ring, iSc)].reverse()], y0, y1);
  /* 4-wall hollow rectangular parapet (corner-trimmed so zero walls overlap or z-fight on rooftops!) */
  const putHollowBoxParapet = (rf, y0, h, L, W, th, mat, fid) => {
    LMK.put(mat, box(rf, 0, +(W * 0.5 - th * 0.5), y0, L, h, th), fid);
    LMK.put(mat, box(rf, 0, -(W * 0.5 - th * 0.5), y0, L, h, th), fid);
    const inW = Math.max(0.5, W - th * 2);
    LMK.put(mat, box(rf, +(L * 0.5 - th * 0.5), 0, y0, th, h, inW), fid);
    LMK.put(mat, box(rf, -(L * 0.5 - th * 0.5), 0, y0, th, h, inW), fid);
  };
  const addCleanCrown = (ring, H, pMat, rimMat, fid, crownH = 5.0, oSc = 0.95, iSc = 0.87) => {
    LMK.put(pMat, hollowRim(ring, H - 0.5, H + crownH, oSc, iSc), fid);
    LMK.put(matSkRoof, ext([scaleR(ring, iSc + 0.01)], H - 0.5, H + 0.9), fid);
    LMK.put(matSkDark, ext([scaleR(ring, 0.52)], H + 0.9, H + Math.min(3.8, crownH * 0.72)), fid);
    LMK.put(rimMat, hollowRim(ring, H + crownH - 0.42, H + crownH + 0.06, oSc + 0.006, oSc - 0.018), fid);
  };
  const addVerticalFins = (f, L, W, y0, y1, nU, nV, finMat, fid, th = 0.55, proj = 0.85) => {
    const h = y1 - y0;
    for (let i = 0; i < nU; i++) {
      const u = ((i / Math.max(1, nU - 1)) - 0.5) * L * 0.90;
      for (const sd of [-1, 1]) LMK.put(finMat, box(f, u, sd * (W * 0.5), y0, th, h, proj), fid);
    }
    for (let j = 0; j < nV; j++) {
      const v = ((j / Math.max(1, nV - 1)) - 0.5) * W * 0.90;
      for (const sd of [-1, 1]) LMK.put(finMat, box(f, sd * (L * 0.5), v, y0, proj, h, th), fid);
    }
  };

  /* =========================================================================
     1) LIPPO MALL NUSANTARA (2025) · BALAI SARBINI (1965) · GEDUNG VETERAN RI / NOBU NATIONAL BANK (w119742886)
        1:1 Photo & Satellite Verified (Lippo Mall Nusantara 2025, plazasem_2.jpg, sarbini_2.jpg, semanggi_overlay_z18.png!):
        - Balai Sarbini: exact satellite center (-1446.4, 3982.2), Ø 46 m low inverted-saucer aluminum dome +
          24 vertical concrete drum buttresses + circular soffit glow + cable-stayed west lobby porch
        - Curved Green-Planted Parking Amphitheater Crescent wrapping N/NE/E behind Balai Sarbini (leaving W/Semanggi view open!)
        - Lippo Mall Nusantara (2025 Renovation): warm-taupe geometric batik-lattice mid-band, dark metallic
          horizontal louver crown, 3-story storefront glass + corrugated metal awning, LIPPO MALL NUSANTARA,
          CINÉPOLIS, & DECATHLON signage
        - Gedung Veteran RI (Graha Purna Yudha / Nobu National Bank): exact satellite footprint (-1478.4, 4024.9),
          bright aqua-teal glass box (70 m) + bold red NOBU BANK fascia + taller stepped silver-louvered core tower (84.5 m)!
     ========================================================================= */
  {
    const matLippoTaupe = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xa79f95, roughness: 0.56, metalness: 0.12 }), 'lmnTpe', { scale: 0.30, wetK: 0.20, floodK: 0.85 });
    const matLippoBatik = mkCanvasPBR(512, 256, 'lmnBatik', (c, W, H) => {
      c.fillStyle = '#9c958c'; c.fillRect(0, 0, W, H);
      /* Upper pixel-mosaic band + lower vertical diamond batik lattice (exact Lippo Mall Nusantara 2025 facade!) */
      for (let y = 0; y < H * 0.45; y += 22) {
        for (let x = 0; x < W; x += 28) {
          c.fillStyle = ((x + y) % 56 === 0) ? '#b5aea4' : ((x * 3 + y) % 84 === 0) ? '#847e76' : '#9c958c';
          c.fillRect(x, y, 26, 20);
        }
      }
      c.fillStyle = '#8b847b'; c.fillRect(0, H * 0.45, W, H * 0.55);
      c.strokeStyle = '#d4cec4'; c.lineWidth = 3.2;
      for (let x = 0; x < W; x += 24) {
        c.beginPath();
        c.moveTo(x + 12, H * 0.48); c.lineTo(x + 22, H * 0.72); c.lineTo(x + 12, H * 0.96); c.lineTo(x + 2, H * 0.72); c.closePath();
        c.stroke();
      }
    }, { roughness: 0.52, metalness: 0.16 });
    const matLippoLouver = mkCanvasPBR(256, 256, 'lmnLvr', (c, W, H) => {
      c.fillStyle = '#36393e'; c.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 14) {
        c.fillStyle = (y % 28 === 0) ? '#8c8a84' : '#6c6b67';
        c.fillRect(0, y, W, 6);
      }
      c.fillStyle = '#24272c';
      for (let x = 0; x < W; x += 48) c.fillRect(x, 0, 4, H);
    }, { roughness: 0.42, metalness: 0.48 });
    const matGvriAqua = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x4db5ae, roughness: 0.06, metalness: 0.22, ...w1PO }), 'gvriAq', { floorH: 3.6, bayW: 1.9, envBoost: 2.12, nightLit: 1.32 });
    const matGvriLouver = mkCanvasPBR(256, 256, 'gvriLvr', (c, W, H) => {
      c.fillStyle = '#d4d6d8'; c.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 9) {
        c.fillStyle = '#3c434a'; c.fillRect(0, y, W, 4);
      }
      c.fillStyle = '#e8eaec';
      c.fillRect(0, 0, 12, H); c.fillRect(W - 12, 0, 12, H);
    }, { roughness: 0.40, metalness: 0.42 });
    const matSarbiniDome = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xeaece8, roughness: 0.34, metalness: 0.46 }), 'srbDm', { scale: 0.26, wetK: 0.16, floodK: 0.92 });

    const signLippoMain = mkOfficialLogoMat(ctx, null, {
      bg: '#2c3036', wPx: 768, hPx: 192, dayGlow: 0.10, nightGain: 1.75,
      extraDraw: (c, W, H) => {
        for (let y = 8; y < H - 8; y += 14) { c.fillStyle = 'rgba(180,176,168,0.22)'; c.fillRect(0, y, W, 5); }
        c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '800 84px "Helvetica Neue", Arial, sans-serif';
        c.fillText('LIPPO MALL', W * 0.5, H * 0.42);
        c.font = '600 38px "Helvetica Neue", Arial, sans-serif';
        c.fillStyle = '#f2ede4';
        c.fillText('N  U  S  A  N  T  A  R  A', W * 0.5, H * 0.80);
      },
    });
    const signNobuBank = mkOfficialLogoMat(ctx, null, {
      bg: '#d41f2c', wPx: 512, hPx: 144, dayGlow: 0.12, nightGain: 1.65,
      extraDraw: (c, W, H) => {
        c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 4; c.strokeRect(4, 4, W - 8, H - 8);
        c.fillStyle = '#ffffff';
        c.beginPath(); c.arc(76, H * 0.5, 42, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#d41f2c';
        c.beginPath(); c.arc(76, H * 0.5, 34, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#ffffff'; c.font = '800 38px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('N', 76, H * 0.52);
        c.font = '800 58px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'left';
        c.fillText('NOBU BANK', 136, H * 0.52);
      },
    });
    const signCinepolis = mkOfficialLogoMat(ctx, null, {
      bg: '#1c3d72', wPx: 320, hPx: 128, dayGlow: 0.10, nightGain: 1.55,
      extraDraw: (c, W, H) => {
        c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '700 54px "Helvetica Neue", Arial, sans-serif';
        c.fillText('cinépolis', W * 0.5, H * 0.45);
        c.font = '600 22px "Helvetica Neue", Arial, sans-serif';
        c.fillStyle = '#d4e4ff';
        c.fillText('CINEMAS', W * 0.64, H * 0.78);
      },
    });
    const signDecathlon = mkOfficialLogoMat(ctx, null, {
      bg: '#0070ba', wPx: 384, hPx: 120, dayGlow: 0.08, nightGain: 1.50,
      extraDraw: (c, W, H) => {
        c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '800 50px "Helvetica Neue", Arial, sans-serif';
        c.fillText('DECATHLON', W * 0.5, H * 0.52);
      },
    });
    const signPermataAtm = mkOfficialLogoMat(ctx, null, {
      bg: '#00573d', wPx: 384, hPx: 112, dayGlow: 0.14, nightGain: 1.85,
      extraDraw: (c, W, H) => {
        c.fillStyle = '#8cc63f'; c.fillRect(0, H - 14, W, 14);
        c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '800 40px "Helvetica Neue", Arial, sans-serif';
        c.fillText('PermataBank ATM', W * 0.5, H * 0.44);
      },
    });

    addDet('w119742886', ({ fid, ring }) => {
      /* 1A) Ground Plaza & Lower Concourse Apron following exact OSM footprint (leaves Balai Sarbini plaza open!) */
      LMK.put(matLippoTaupe, ext([safeInset(ring, 0.25)], -0.15, 3.6), fid);

      /* 1B) BALAI SARBINI (1965) — EXACT Satellite Center (-1446.4, 3982.2), Ø 46 m Low Saucer Aluminum Dome! */
      const bx = -1446.4, bz = 3982.2;
      LMK.put(matSkWhite,     cyl(bx, bz, -0.15, 13.4, 21.6, 22.6, 36), fid);
      LMK.put(matSlateGlass,  cyl(bx, bz, 3.6, 8.6, 22.2, 22.8, 36), fid);
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2;
        LMK.put(matSkWhite, cyl(bx + Math.cos(a) * 23.0, bz + Math.sin(a) * 23.0, 0.0, 13.8, 0.56, 0.44, 6), fid);
      }
      /* Projecting circular saucer rim (dy=1.65m > 1.50m so LMK never culls!) + warm soffit ring */
      LMK.put(matSkSilver,    cyl(bx, bz, 12.8, 1.65, 24.4, 23.9, 36), fid);
      LMK.put(matRimWarm,     new THREE.TorusGeometry(24.3, 0.24, 6, 36).rotateX(Math.PI * 0.5).translate(bx, 13.1, bz), fid);
      /* Iconic low inverted-saucer white/aluminum roof dome (y=14.1 -> 22.2 m, exact sarbini_2.jpg & sarbini_3.jpg profile!) */
      const gDome = new THREE.SphereGeometry(23.8, 36, 16, 0, Math.PI * 2, 0, Math.PI * 0.44)
        .scale(1, 0.36, 1).translate(bx, 13.9, bz);
      LMK.put(matSarbiniDome, gDome, fid);
      LMK.put(matSkAlum,      cyl(bx, bz, 22.1, 0.55, 3.4, 3.0, 16), fid);
      /* West-facing cable-stayed entrance lobby canopy & twin steel masts (sarbini_3.jpg bottom-left!) */
      const fbPort = frame(bx - 21.0, bz + 8.5, 2.55);
      LMK.put(matSkAlum, box(fbPort, 0, 0, 5.2, 13.0, 0.45, 7.2), fid);
      for (const du of [-4.2, 4.2]) {
        LMK.put(matSkSilver, cyl(...fbPort.P(du, 1.8), 0.0, 9.6, 0.24, 0.18, 8), fid);
      }

      /* 1C) Curved Multi-Level Green-Planted Parking Amphitheater Crescent wrapping N/NE/E behind Balai Sarbini (sarbini_2.jpg!) */
      const nArc = 11, a0 = -1.96, a1 = 0.62; // sweeps N -> NE -> E -> SE strictly inside OSM ring, leaving W/SW Semanggi side open!
      const rIn = 26.8, rOut = 37.8;
      for (let i = 0; i < nArc; i++) {
        const ta = a0 + (i / nArc) * (a1 - a0), tb = a0 + ((i + 1) / nArc) * (a1 - a0);
        const tm = (ta + tb) * 0.5, segLen = (tb - ta) * ((rIn + rOut) * 0.5) + 0.55;
        const fx = bx + Math.cos(tm) * ((rIn + rOut) * 0.5);
        const fz = bz + Math.sin(tm) * ((rIn + rOut) * 0.5);
        const fArc = frame(fx, fz, tm + Math.PI * 0.5);
        /* Stepped terraced amphitheater parking body + dark shadow bays + planted green planter balconies (sarbini_3.jpg left!) */
        LMK.put(matSkDark,     box(fArc, 0, 0, 3.4, segLen, 19.6, rOut - rIn - 1.2), fid);
        LMK.put(matLippoTaupe, box(fArc, 0, 0, 3.4, segLen + 0.15, 2.2, rOut - rIn), fid);
        for (const yLvl of [7.8, 12.2, 16.6, 21.0]) {
          LMK.put(matLippoTaupe, box(fArc, 0, 0, yLvl, segLen + 0.2, 1.62, rOut - rIn + 0.4), fid);
          LMK.put(matSkGreen,    box(fArc, 0, -(rOut - rIn) * 0.5 - 0.18, yLvl + 1.15, segLen * 0.88, 0.72, 0.75), fid);
        }
        LMK.put(matSkRoof,  box(fArc, 0, 0, 22.6, segLen + 0.2, 1.0, rOut - rIn - 0.4), fid);
        LMK.put(matSkWhite, box(fArc, 0, +(rOut - rIn) * 0.5 + 0.15, 3.4, 0.55, 20.6, 0.65), fid);
      }

      /* 1D) LIPPO MALL NUSANTARA (2025 RENOVATION) — SE Retail Atrium Wing & SW Flagship Corner facing Simpang Semanggi! */
      const angSE = Math.atan2(4094.5 - 4008.5, -1490.5 - (-1372.5)); // aligns cleanly along SE Jl. Garnisun Dalam edge
      /* Main SE/E Mall Wing (between Balai Sarbini and Jl. Garnisun Dalam) */
      const fSE = frame(-1427.5, 4032.5, angSE);
      LMK.put(matLippoTaupe,  box(fSE, 0, 0, 0.0, 92.0, 4.2, 26.0), fid);
      LMK.put(matSlateGlass,  box(fSE, 0, 0, 4.2, 91.2, 9.6, 25.4), fid);
      LMK.put(matSkAlum,      box(fSE, 0, 0, 4.3, 94.0, 0.52, 28.4), fid); // corrugated silver street awning canopy!
      for (let du = -42; du <= 42; du += 7.0) {
        LMK.put(matLippoTaupe, box(fSE, du, 0, 4.2, 0.85, 9.8, 26.1), fid);
      }
      LMK.put(matLippoBatik,  box(fSE, 0, 0, 13.8, 92.6, 5.4, 26.4), fid);
      LMK.put(matLippoLouver, box(fSE, 0, 0, 19.2, 93.0, 5.8, 26.8), fid);
      LMK.put(matSkRoof,      box(fSE, 0, 0, 24.4, 88.0, 1.1, 23.0), fid);
      /* Iconic 2025 Lippo Mall Nusantara signage facing SE (Jl. Garnisun) & Cinépolis + Decathlon billboards! */
      mountLogoOnFrame(ctx, fSE, -12.0, -13.65, 22.2, 24.0, 5.2, Math.PI, signLippoMain, { mat: matSkDark, depth: 0.35, fid });
      mountLogoOnFrame(ctx, fSE,  16.0, -13.55, 16.8,  9.5, 3.6, Math.PI, signCinepolis, { mat: matSkDark, depth: 0.30, fid });
      mountLogoOnFrame(ctx, fSE, -30.0, -13.55, 16.8, 12.0, 3.4, Math.PI, signDecathlon, { mat: matSkDark, depth: 0.30, fid });

      /* SW Chamfered Flagship Corner Wing facing Simpang Semanggi / Jl. Gatot Subroto (exact sarbini_3.jpg hero view!) */
      const fSW = frame(-1481.5, 4059.5, angSE);
      LMK.put(matLippoTaupe,  box(fSW, 0, 0, 0.0, 44.0, 4.2, 30.0), fid);
      LMK.put(matSlateGlass,  box(fSW, 0, 0, 4.2, 43.2, 9.6, 29.2), fid);
      LMK.put(matSkAlum,      box(fSW, 0, 0, 4.3, 46.2, 0.52, 32.4), fid);
      LMK.put(matLippoBatik,  box(fSW, 0, 0, 13.8, 44.6, 5.4, 30.4), fid);
      LMK.put(matLippoLouver, box(fSW, 0, 0, 19.2, 45.0, 5.8, 30.8), fid);
      LMK.put(matSkRoof,      box(fSW, 0, 0, 24.4, 41.0, 1.1, 27.0), fid);
      /* Hero LIPPO MALL NUSANTARA illuminated crown sign facing SW/W toward Simpang Semanggi (+u) & SE (-v)! */
      mountLogoOnFrame(ctx, fSW,  22.75, 0.0, 22.2, 22.0, 5.0, Math.PI * 0.5, signLippoMain, { mat: matSkDark, depth: 0.35, fid });
      mountLogoOnFrame(ctx, fSW,  22.65, 6.5, 16.8,  9.2, 3.5, Math.PI * 0.5, signCinepolis, { mat: matSkDark, depth: 0.30, fid });
      mountLogoOnFrame(ctx, fSW,  0.0, -15.65, 22.2, 22.0, 5.0, Math.PI, signLippoMain, { mat: matSkDark, depth: 0.35, fid });
      mountLogoOnFrame(ctx, fSW,  10.0, -15.55, 10.0, 11.5, 3.2, Math.PI, signNobuBank, { mat: matSkDark, depth: 0.28, fid });

      /* 1E) GEDUNG VETERAN RI (GRAHA PURNA YUDHA / NOBU NATIONAL BANK TOWER — 1:1 plazasem_2.jpg & satellite!)
             EXACT satellite center (-1478.4, 4024.9), aligned parallel to NE/SE edges (ang=0.865 rad):
             - Bright aqua-teal curtain-wall box (31.5 m x 38.5 m, y=18..70 m) with crisp silver mullion grid
             - Bold red NOBU BANK corporate sign on NW Semanggi face & SE face
             - Taller stepped white-and-silver horizontal-louvered stair/elevator core tower (y=18..84.5 m) on NE flank! */
      const vf = frame(-1475.8, 4028.0, 0.865); // +u = SE, -u = NW (facing Simpang Semanggi!), +v = SW, -v = NE (100% strictly inside OSM ring!)
      LMK.put(matLippoTaupe, box(vf, 0, 0, 0.0, 30.8, 18.2, 36.8), fid);
      LMK.put(matGvriAqua,   box(vf, 0, 0, 18.0, 30.2, 52.0, 36.2), fid);
      /* Crisp silver structural corner & horizontal parapet coping (dy=1.65m -> permanent!) */
      LMK.put(matSkAlum,     box(vf, 0, 0, 69.2, 30.8, 1.85, 36.8), fid);
      LMK.put(matSkRoof,     box(vf, 0, 0, 70.6, 28.0, 0.85, 34.0), fid);
      for (const su of [-1, 1]) for (const sv of [-1, 1]) {
        LMK.put(matSkSilver, box(vf, su * 15.15, sv * 18.15, 18.0, 0.65, 53.0, 0.65), fid);
      }
      /* Rooftop triangular steel ornament frame on SW corner (visible top-right of plazasem_2.jpg!) */
      LMK.put(matSkAlum, box(vf, -6.0, 13.5, 71.4, 0.55, 5.2, 9.2), fid);
      /* TALLER STEPPED WHITE-AND-SILVER HORIZONTAL-LOUVERED CORE TOWER on NE flank (plazasem_2.jpg top-left!) */
      LMK.put(matGvriLouver, box(vf, -5.5, -17.2, 18.0, 14.4, 59.5, 13.2), fid);
      LMK.put(matSkWhite,    box(vf, -5.5, -17.2, 76.8, 15.0, 1.65, 13.8), fid);
      LMK.put(matGvriLouver, box(vf, -5.5, -17.2, 78.4, 9.4, 6.2, 8.6), fid);
      LMK.put(matSkWhite,    box(vf, -5.5, -17.2, 84.4, 9.8, 0.75, 9.0), fid);
      LMK.put(spireM,        cyl(...vf.P(-5.5, -17.2), 85.0, 7.5, 0.16, 0.05, 6), fid);
      /* Bold Red NOBU BANK Fascia Sign on NW (-u, facing Simpang Semanggi!) & SE (+u) upper aqua-glass faces! */
      mountLogoOnFrame(ctx, vf, -15.35, 0.0, 61.5, 17.2, 4.4, -Math.PI * 0.5, signNobuBank, { mat: matSkDark, depth: 0.32, fid });
      mountLogoOnFrame(ctx, vf, +15.35, 0.0, 61.5, 17.2, 4.4, +Math.PI * 0.5, signNobuBank, { mat: matSkDark, depth: 0.32, fid });

      /* 1F) PERMATA BANK ATM PAVILION & LIPPO MALL NUSANTARA NW FORECOURT PLAZA (1:1 satellite media_1796514995773_e2b0df5e.jpg!) */
      const fAtm = frame(-1474.5, 3964.0, -0.66);
      LMK.put(matSkSilver,  box(fAtm, 0, 0, -0.10, 8.6, 0.32, 5.4), fid);
      LMK.put(matCyanGlass, box(fAtm, 0, 0, 0.22, 7.2, 3.05, 3.8), fid);
      LMK.put(matSkDark,    box(fAtm, 0, 0, 3.25, 8.2, 0.85, 4.8), fid);
      for (const sd of [-1, 1]) LMK.put(matSkSilver, box(fAtm, sd * 3.7, 0, 0.22, 0.26, 3.1, 3.9), fid);
      mountLogoOnFrame(ctx, fAtm, 0, -2.46, 3.68, 7.2, 0.92, Math.PI, signPermataAtm, { mat: matSkDark, depth: 0.16, fid });
      mountLogoOnFrame(ctx, fAtm, 0, +2.46, 3.68, 7.2, 0.92, 0,       signPermataAtm, { mat: matSkDark, depth: 0.16, fid });
    });
  }

  /* =========================================================================
     2) SAMPOERNA STRATEGIC SQUARE NORTH & SOUTH (w116712467, w116712470 — Twin Neoclassical Domes!)
     ========================================================================= */
  for (const [id, isNorth] of [['w116712467', true], ['w116712470', false]]) {
    addDet(id, ({ fid, cx, cz, ring, f, o }) => {
      const H = 142, L = Math.max(28, o.L * 0.86), W = Math.max(24, o.W * 0.86);
      LMK.put(matSkPinkGr,   ext([scaleR(ring, 0.99)], -0.15, 20.0), fid);
      LMK.put(matSlateGlass, ext([scaleR(ring, 0.92)], 20.0, H - 10.0), fid);
      addVerticalFins(f, L, W, 20.0, H - 8.0, 7, 6, matSkPinkGr, fid, 1.15, 1.05);
      for (let y = 28.0; y <= H - 12.0; y += 16.0) LMK.put(matSkPinkGr, ext([scaleR(ring, 0.945)], y, y + 1.4), fid);
      LMK.put(matSkPinkGr, ext([scaleR(ring, 0.95)], H - 10.0, H), fid);
      /* Mahkota kubah neoklasik kaca-baja bercahaya khas Sampoerna Strategic Square! */
      const rD = Math.min(L, W) * 0.42;
      LMK.put(matSkPinkGr, cyl(cx, cz, H, 5.2, rD * 1.08, rD * 1.14, 16), fid);
      LMK.put(matCyanGlass, new THREE.SphereGeometry(rD, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.52).scale(1, 0.92, 1).translate(cx, H + 4.8, cz), fid);
      for (let k = 0; k < 8; k++) {
        const gRib = new THREE.TorusGeometry(rD + 0.25, 0.28, 6, 20, Math.PI).rotateY((k / 8) * Math.PI).scale(1, 0.92, 1).translate(cx, H + 4.8, cz);
        LMK.put(w1Champ, gRib.toNonIndexed(), fid);
      }
      LMK.put(matRimWarm, new THREE.TorusGeometry(rD * 1.08, 0.30, 6, 28).rotateX(Math.PI * 0.5).translate(cx, H + 5.2, cz), fid);
      LMK.put(spireM, cyl(cx, cz, H + 4.8 + rD * 0.92, 11.0, 0.22, 0.06, 8), fid);
      if (isNorth) {
        mountLogoFlushOnRing(ctx, scaleR(ring, 0.95), cx, cz, -1, 0, H - 5.0, 20, 4.8, logoSampoerna, {
          backing: { mat: matSkDark, depth: 0.42, fid }, label: 'Sampoerna Strategic',
        });
      }
    });
  }

  /* =========================================================================
     3) MENARA ASTRA (w455441406 — 261.5 m, verified menara_astra.jpg!)
        Charcoal-navy curved glass wrapped in tight horizontal metallic louvers + lotus V-flare crown!
     ========================================================================= */
  addDet('w455441406', ({ fid, cx, cz, ring, f, o }) => {
    const H = 261.5, L = Math.max(46, o.L * 0.72), W = Math.max(28, o.W * 0.48);
    /* Podium luas Menara Astra */
    LMK.put(matSkDark,    ext([scaleR(ring, 0.98)], -0.15, 16.0), fid);
    LMK.put(matAstraGlass, ext([scaleR(ring, 0.986)], 2.8, 13.5), fid);
    LMK.put(matSkSilver,  ext([scaleR(ring, 0.99)], 15.0, 16.8), fid);
    /* Shaft utama kaca charcoal-navy dengan sirip louver horizontal melengkung rapat (persis menara_astra.jpg!) */
    LMK.put(matAstraGlass, box(f, 0, 0, 16.0, L, H - 40.0, W), fid);
    for (const sd of [-1, 1]) {
      LMK.put(matAstraGlass, cyl(...f.P(sd * (L * 0.5), 0), 16.0, H - 40.0, W * 0.5, W * 0.5, 16), fid);
    }
    for (let y = 20.0; y <= H - 28.0; y += 4.2) {
      LMK.put(matSkDark, box(f, 0, 0, y, L + 0.8, 0.55, W + 1.1), fid);
      for (const sd of [-1, 1]) LMK.put(matSkDark, cyl(...f.P(sd * (L * 0.5), 0), y, 0.55, W * 0.5 + 0.55, W * 0.5 + 0.55, 16), fid);
    }
    /* Mahkota kaca teratai melengkung V-flare di puncak (y=237..261.5 m) */
    LMK.put(matAstraGlass, box(f, 0, 0, H - 25.0, L + 2.0, 22.0, W + 1.2), fid);
    for (const sd of [-1, 1]) {
      const gFlare = new THREE.BoxGeometry(12.0, 26.0, W + 1.8);
      gFlare.rotateZ(sd * -0.14); gFlare.rotateY(f.ry);
      const [fx, fz] = f.P(sd * (L * 0.5 + 1.8), 0);
      gFlare.translate(fx, H - 11.5, fz);
      LMK.put(matAstraGlass, gFlare, fid);
    }
    LMK.put(matSkRoof,  box(f, 0, 0, H - 3.5, L * 0.86, 2.2, W * 0.84), fid);
    LMK.put(matRimCool, box(f, 0, 0, H - 2.8, L + 2.4, 0.42, W + 1.6), fid);
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.86), cx, cz, 1, 0, H - 14.0, 22, 5.4, logoAstra, {
      backing: { mat: matSkDark, depth: 0.45, fid }, label: 'Menara Astra Crown',
    });
  });

  /* =========================================================================
     4) JAKARTA MORI TOWER (w1098419496 — 266 m, verified jakarta_mori.jpg!)
        KPF bright ice-silver glass with smooth rounded nose + crisp white louvered 65% wing!
     ========================================================================= */
  addDet('w1098419496', ({ fid, cx, cz, ring, f, o }) => {
    const H = 266, L = Math.max(42, o.L * 0.78), W = Math.max(26, o.W * 0.58);
    /* Podium gelap berusuk vertikal (persis sudut bawah kanan jakarta_mori.jpg!) */
    LMK.put(matSkDark,   ext([scaleR(ring, 0.98)], -0.15, 22.0), fid);
    LMK.put(matMoriGlass, box(f, +L * 0.08, 0, 22.0, L * 0.78, H - 24.0, W), fid);
    /* Hidung kaca melengkung mulus menghadap Jl. Sudirman (+u) */
    LMK.put(matMoriGlass, cyl(...f.P(+L * 0.47, 0), 22.0, H - 24.0, W * 0.50, W * 0.50, 20), fid);
    for (let y = 30.0; y <= H - 8.0; y += 12.0) {
      LMK.put(matSkSilver, box(f, +L * 0.08, 0, y, L * 0.79, 0.48, W + 0.5), fid);
    }
    /* Sayap kiri kisi putih bersih setinggi 65% (172 m) dengan celah sky-notch gelap! */
    LMK.put(matSkWhite, box(f, -L * 0.34, 0, 22.0, L * 0.24, 150.0, W * 0.92), fid);
    LMK.put(matSkWhite, box(f, -L * 0.28, 0, 178.0, L * 0.16, 86.0, W * 0.88), fid);
    LMK.put(matSkSilver, box(f, +L * 0.08, 0, H - 2.5, L * 0.80, 3.2, W + 0.6), fid);
    LMK.put(matSkRoof,   box(f, +L * 0.08, 0, H + 0.4, L * 0.68, 1.4, W * 0.78), fid);
    LMK.put(matRimCool,  box(f, +L * 0.08, 0, H + 0.6, L * 0.81, 0.36, W + 0.8), fid);
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.98), cx, cz, 1, 0, 19.0, 20, 4.6, logoMori, {
      backing: { mat: matSkDark, depth: 0.42, fid }, label: 'Jakarta Mori Podium',
    });
  });

  /* =========================================================================
     5) SAHID SUDIRMAN (258 m), MILLENNIUM (254 m), SINARMAS MSIG (245 m), IFC 2 (213 m),
        WTC 1-6, BRI I/II, INDOFOOD, WISMA GKBI, AIA CENTRAL & MANGKULUHUR CITY
     ========================================================================= */
  addDet('w469597080', ({ fid, cx, cz, ring, f, o }) => {
    /* SAHID SUDIRMAN CENTRE (258 m, verified sahid_sudirman.jpg!): silver-blue glass + broad silver precast ribs + double-notched truss crown */
    const H = 258, L = Math.max(36, o.L * 0.86), W = Math.max(30, o.W * 0.86);
    LMK.put(matSkSilver,  ext([scaleR(ring, 0.98)], -0.15, 18.0), fid);
    LMK.put(matMoriGlass, ext([scaleR(ring, 0.93)], 18.0, H - 6.0), fid);
    addVerticalFins(f, L, W, 18.0, H + 2.0, 3, 3, matSkSilver, fid, 3.2, 1.1);
    for (let y = 26.0; y <= H - 8.0; y += 8.4) LMK.put(matSkSilver, ext([scaleR(ring, 0.94)], y, y + 0.45), fid);
    addCleanCrown(ring, H - 6.0, matSkSilver, matRimCool, fid, 7.2, 0.94, 0.86);
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.94), cx, cz, -1, 0, H - 2.0, 20, 4.8, logoSahid, {
      backing: { mat: matSkDark, depth: 0.42, fid }, label: 'Sahid Sudirman',
    });
  });

  addDet('w120827530', ({ fid, ring }) => {
    /* MILLENNIUM CENTENNIAL CENTRE (254 m) */
    const H = 254;
    LMK.put(matSkDark,    ext([scaleR(ring, 0.98)], -0.15, 18.0), fid);
    LMK.put(matGamaGlass, ext([scaleR(ring, 0.92)], 18.0, 218.0), fid);
    LMK.put(matGamaGlass, ext([scaleR(ring, 0.84)], 218.0, H - 6.0), fid);
    for (let y = 26.0; y <= H - 10.0; y += 11.0) LMK.put(w1Champ, ext([scaleR(ring, y < 218 ? 0.932 : 0.852)], y, y + 0.55), fid);
    addCleanCrown(ring, H - 6.0, w1Champ, matRimWarm, fid, 6.8, 0.85, 0.77);
  });

  addDet('w494146333', ({ fid, cx, cz, ring }) => {
    /* SINARMAS MSIG TOWER (245 m) */
    const H = 245;
    LMK.put(matSkSilver,  ext([scaleR(ring, 0.98)], -0.15, 18.0), fid);
    LMK.put(matSlateGlass, ext([scaleR(ring, 0.92)], 18.0, H - 5.0), fid);
    for (let y = 24.0; y <= H - 8.0; y += 7.6) LMK.put(matSkSilver, ext([scaleR(ring, 0.938)], y, y + 0.52), fid);
    addCleanCrown(ring, H - 5.0, matSkSilver, matRimWarm, fid, 6.2, 0.94, 0.86);
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.94), cx, cz, -1, 0, H - 1.5, 18, 4.6, logoSinarmas, {
      backing: { mat: matSkDark, depth: 0.42, fid }, label: 'Sinarmas MSIG',
    });
  });

  addDet('w228957616', ({ fid, ring }) => {
    /* IFC TOWER 2 (213 m — LEED Platinum horizontal louver shading grid) */
    const H = 213;
    LMK.put(matSkSilver, ext([scaleR(ring, 0.98)], -0.15, 16.0), fid);
    LMK.put(matAxaGlass, ext([scaleR(ring, 0.92)], 16.0, H - 5.0), fid);
    for (let y = 20.0; y <= H - 6.0; y += 4.4) LMK.put(matSkSilver, ext([scaleR(ring, 0.94)], y, y + 0.48), fid);
    addCleanCrown(ring, H - 5.0, matSkSilver, matRimCool, fid, 5.5, 0.94, 0.86);
  });

  /* WORLD TRADE CENTRE 1, 2, 3, 5 & 6 (verified wtc_jakarta.jpg!) */
  addDet('w120827515', ({ fid, cx, cz, ring }) => {
    /* WTC 1 (90 m): pure white marble horizontal ribbons + dark recessed glass + top arch crown */
    const H = 90;
    LMK.put(matSkWhite,    ext([scaleR(ring, 0.98)], -0.15, 10.0), fid);
    LMK.put(matAstraGlass, ext([scaleR(ring, 0.93)], 10.0, H - 5.0), fid);
    for (let y = 12.0; y <= H - 6.0; y += 4.5) LMK.put(matSkWhite, ext([scaleR(ring, 0.968)], y, y + 1.65), fid);
    LMK.put(matSkWhite, hollowParapet(ring, H - 5.5, H + 1.35, 0.0, 1.65), fid);
    LMK.put(matSkRoof,  ext([safeInset(ring, 1.50)], H - 1.6, H - 0.45), fid);
    mountLogoFlushOnRing(ctx, safeInset(ring, 0.15), cx, cz, -1, 0, H - 2.0, 18, 4.4, logoWtc, {
      backing: { mat: matSkDark, depth: 0.42, fid }, label: 'WTC 1 Jakarta',
    });
  });
  for (const [id, H] of [['w120827472', 67], ['w116712471', 67]]) {
    addDet(id, ({ fid, ring }) => {
      LMK.put(matSkWhite,    ext([scaleR(ring, 0.98)], -0.15, 8.0), fid);
      LMK.put(matAstraGlass, ext([scaleR(ring, 0.93)], 8.0, H - 3.5), fid);
      for (let y = 10.0; y <= H - 4.0; y += 4.5) LMK.put(matSkWhite, ext([scaleR(ring, 0.965)], y, y + 1.65), fid);
      LMK.put(matSkWhite, hollowParapet(ring, H - 3.5, H + 1.05, 0.0, 1.55), fid);
      LMK.put(matSkRoof,  ext([safeInset(ring, 1.40)], H - 1.4, H - 0.45), fid);
    });
  }
  addDet('w116712464', ({ fid, ring }) => {
    /* WTC 2 (160 m — glacier-blue glass + rectangular crown frame) */
    const H = 160;
    LMK.put(matSkSilver,  ext([scaleR(ring, 0.98)], -0.15, 14.0), fid);
    LMK.put(matMoriGlass, ext([scaleR(ring, 0.93)], 14.0, H - 5.0), fid);
    for (let y = 20.0; y <= H - 8.0; y += 8.2) LMK.put(matSkSilver, ext([scaleR(ring, 0.942)], y, y + 0.48), fid);
    addCleanCrown(ring, H - 5.0, matSkSilver, matRimCool, fid, 6.2, 0.94, 0.86);
  });
  addDet('w456738046', ({ fid, ring }) => {
    /* WTC 3 (209 m — crisp tall glacier glass + stepped crown) */
    const H = 209;
    LMK.put(matSkSilver,  ext([scaleR(ring, 0.98)], -0.15, 16.0), fid);
    LMK.put(matGamaGlass, ext([scaleR(ring, 0.92)], 16.0, H - 6.0), fid);
    for (let y = 24.0; y <= H - 10.0; y += 8.4) LMK.put(matSkSilver, ext([scaleR(ring, 0.935)], y, y + 0.52), fid);
    addCleanCrown(ring, H - 6.0, matSkSilver, matRimCool, fid, 7.0, 0.94, 0.86);
  });

  /* =========================================================================
     GEDUNG BRI II (w120834549, 143 m), GEDUNG BRI I (w120837226, 95 m),
     GEDUNG PARKIR BRI (w120834557, 27 m) & GEDUNG OLAHRAGA BRI (w484874670, 15 m)
     1:1 Photo Verified: bri2_pin.jpg, bri_gkbi_sh.jpg & bri_tower_2025.jpg!
     ========================================================================= */
  {
    const matBriMahog    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4b322d, roughness: 0.28, metalness: 0.18 }), 'briMhg', { scale: 0.28, wetK: 0.16, floodK: 0.78 });
    const matBriSkyGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x3b76b0, roughness: 0.04, metalness: 0.28, ...w1PO }), 'briSkyG', { floorH: 3.9, bayW: 1.9, envBoost: 2.38, nightLit: 1.38 });
    const logoBriSq = mkOfficialLogoMat(ctx, null, {
      bg: '#00529c', wPx: 256, hPx: 256, dayGlow: 0.16, nightGain: 1.95,
      extraDraw: (c, W, H) => {
        c.strokeStyle = '#ffffff'; c.lineWidth = 10; c.strokeRect(12, 12, W - 24, H - 24);
        c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '900 104px "Helvetica Neue", Arial, sans-serif';
        c.fillText('BRI', W * 0.5, H * 0.54);
      },
    });

    /* A) GEDUNG BRI II (w120834549 — 143 m, exact 47.3 x 47.3 m square, ZERO coplanar rooftop faces!) */
    addDet('w120834549', ({ fid, ring }) => {
      const rf = rectFrameOf(ring, [1, -1]); // +u = NE along Sudirman, +v = SE facing Jl. Sudirman!
      const L = Math.max(44, rf.L - 0.6), W = Math.max(44, rf.W - 0.6);
      /* 1) Dark Mahogany-Brown Polished Granite 3-Story Podium (y=-0.15..14.0 m, bri2_pin.jpg!) */
      LMK.put(matMoriGlass, box(rf, 0, 0, -0.15, L - 2.6, 8.0, W - 2.6), fid); // recessed pale-glass double-height colonnade
      LMK.put(matBriMahog,  box(rf, 0, 0, 7.6, L + 0.3, 6.4, W + 0.3), fid);   // upper mahogany granite podium entablature (top 14.0)
      LMK.put(matSkSilver,  box(rf, 0, 0, 14.0, L + 0.6, 0.80, W + 0.6), fid); // crisp silver-granite water table (14.0..14.8)
      // Colonnade piers around all 4 podium facades + signature 11 recessed dark square podium windows!
      for (let i = 0; i < 11; i++) {
        const u = ((i + 0.5) / 11 - 0.5) * (L - 5.2);
        const v = ((i + 0.5) / 11 - 0.5) * (W - 5.2);
        for (const sd of [-1, 1]) {
          LMK.put(matAstraGlass, box(rf, u, sd * (W * 0.5 + 0.24), 9.4, 2.15, 2.55, 0.26), fid);
          LMK.put(matAstraGlass, box(rf, sd * (L * 0.5 + 0.24), v, 9.4, 0.26, 2.55, 2.15), fid);
        }
      }
      for (let i = 0; i <= 7; i++) {
        const u = (i / 7 - 0.5) * (L - 1.6), v = (i / 7 - 0.5) * (W - 1.6);
        for (const sd of [-1, 1]) {
          LMK.put(matBriMahog, box(rf, u, sd * (W * 0.5 - 0.4), -0.15, 1.35, 7.75, 1.35), fid);
          LMK.put(matBriMahog, box(rf, sd * (L * 0.5 - 0.4), v, -0.15, 1.35, 7.75, 1.35), fid);
        }
      }
      /* 2) Soaring Seamless Reflective Sky/Cobalt-Blue Curtain-Wall Shaft (y=14.8..121.8 m — stops cleanly below attic!) */
      LMK.put(matBriSkyGlass, box(rf, 0, 0, 14.8, L - 2.0, 107.0, W - 2.0), fid);
      // Slender silver-grey granite corner piers (stop cleanly at y=126.8 into parapet base — zero top-plane fighting!)
      for (const su of [-1, 1]) for (const sv of [-1, 1]) {
        LMK.put(matSkSilver, box(rf, su * (L * 0.5 - 1.15), sv * (W * 0.5 - 1.15), 14.8, 2.35, 112.0, 2.35), fid);
      }
      for (let y = 26.0; y <= 116.0; y += 15.6) {
        LMK.put(matSkSilver, box(rf, 0, 0, y, L - 1.72, 0.36, W - 1.72), fid);
      }
      /* 3) Signature Top-Floor Band of 11 White-Mullioned Square Attic Windows (y=121.8..126.8 m, bri2_pin.jpg!) */
      LMK.put(matSkWhite, box(rf, 0, 0, 121.8, L - 1.4, 5.0, W - 1.4), fid);
      for (let i = 0; i < 11; i++) {
        const u = ((i + 0.5) / 11 - 0.5) * (L - 6.0);
        const v = ((i + 0.5) / 11 - 0.5) * (W - 6.0);
        for (const sd of [-1, 1]) {
          LMK.put(matAstraGlass, box(rf, u, sd * (W * 0.5 - 0.54), 122.7, 2.2, 3.1, 0.30), fid);
          LMK.put(matAstraGlass, box(rf, sd * (L * 0.5 - 0.54), v, 122.7, 0.30, 3.1, 2.2), fid);
        }
      }
      /* 4) Main Roof Deck (126.8..127.6 m) + TRUE Hollow 4-Wall Silver Parapet (126.8..128.6 m — 1.0m clear separation!) */
      LMK.put(matSkRoof, box(rf, 0, 0, 126.8, L - 3.6, 0.80, W - 3.6), fid);
      putHollowBoxParapet(rf, 126.8, 1.80, L - 0.9, W - 0.9, 1.35, matSkSilver, fid);
      /* 5) Stepped Silver-Blue Glass Mechanical Attic (127.6..134.8 m) + Hollow Crown Parapet (134.8..136.4 m) */
      LMK.put(matMoriGlass, box(rf, 0, 0, 127.6, L * 0.80, 7.2, W * 0.80), fid);
      LMK.put(matSkRoof,    box(rf, 0, 0, 134.8, L * 0.78, 0.75, W * 0.78), fid);
      putHollowBoxParapet(rf, 134.8, 1.60, L * 0.82, W * 0.82, 1.20, matSkSilver, fid);
      /* 6) Iconic Curved Red-Louvered Rooftop Sail / Crest (plinth 135.55..136.45, ribs cleanly above 136.45..144.8!) */
      LMK.put(matSkSilver, box(rf, 0, 0, 135.55, 29.2, 0.90, 4.2), fid);
      for (let k = -5; k <= 5; k++) {
        const t = k / 5;
        const sailH = 2.4 + (1.0 - t * t) * 6.2;
        LMK.put(matSkCrimson, box(rf, k * 2.55, 0, 136.45, 1.15, sailH, W * 0.54 * (1.0 - 0.28 * Math.abs(t))), fid);
      }
      /* Crisp BRI Logo mounted cleanly on SE (Jl. Sudirman) & NW mechanical attic faces */
      mountLogoOnFrame(ctx, rf, 0, +(W * 0.40 + 0.22), 131.6, 18.0, 4.4, 0,       logoBri, { mat: matSkWhite, depth: 0.30, fid });
      mountLogoOnFrame(ctx, rf, 0, -(W * 0.40 + 0.22), 131.6, 18.0, 4.4, Math.PI, logoBri, { mat: matSkWhite, depth: 0.30, fid });
    });

    /* B) GEDUNG BRI I (w120837226 — 95 m, 1:1 bri_tower_2025.jpg: Diagonal White Architectural Slice + Sky-Cobalt Glass!) */
    addDet('w120837226', ({ fid, ring }) => {
      const H = 95;
      const rf = rectFrameOf(ring, [1, -1]); // +u = NE along Sudirman, +v = SE facing Jl. Sudirman
      const L = Math.max(54, rf.L * 0.82), W = Math.max(36, rf.W * 0.78);
      /* Ground Granite Podium + Porte-Cochère */
      LMK.put(matBriMahog,    ext([scaleR(ring, 0.98)], -0.15, 10.5), fid);
      LMK.put(matBriSkyGlass, ext([scaleR(ring, 0.99)], 1.6, 8.6), fid);
      LMK.put(matSkSilver,    box(rf, 0, W * 0.5 + 3.6, 5.2, 22.0, 0.55, 7.6), fid);
      /* Main Vibrant Sky-Cobalt Reflective Curtain-Wall Tower (y=10.5..93.0 m) */
      LMK.put(matBriSkyGlass, box(rf, 0, 0, 10.5, L, H - 12.5, W), fid);
      for (let y = 18.0; y <= H - 6.0; y += 7.8) {
        LMK.put(matSkSilver, box(rf, 0, 0, y, L + 0.35, 0.32, W + 0.35), fid);
      }
      /* Recessed Dark Roof Deck (93.0..94.0 m) + TRUE Hollow 4-Wall Silver Parapet (93.0..95.4 m — ZERO coplanar fighting!) */
      LMK.put(matSkRoof, box(rf, 0, 0, H - 2.0, L - 2.6, 1.00, W - 2.6), fid);
      putHollowBoxParapet(rf, H - 2.0, 2.40, L + 0.4, W + 0.4, 1.50, matSkSilver, fid);
      /* Signature Renovated Sweeping Diagonal Pure-White Precast Triangular Facade Plane (clears parapet cleanly!) */
      const mkDiagSlab = (sv) => {
        const sh = new THREE.Shape();
        sh.moveTo(-L * 0.505, 10.4);
        sh.lineTo(+L * 0.505, 10.4);
        sh.lineTo(+L * 0.505, H + 1.0);
        sh.lineTo(-L * 0.14,  H + 1.0);
        sh.lineTo(-L * 0.505, 10.4);
        const g = new THREE.ExtrudeGeometry(sh, { depth: 1.05, bevelEnabled: false });
        g.translate(0, 0, sv > 0 ? W * 0.5 + 0.46 : -(W * 0.5 + 1.51));
        g.rotateY(rf.ry);
        g.translate(rf.cx, 0, rf.cz);
        return g.index ? g.toNonIndexed() : g;
      };
      LMK.put(matSkWhite, mkDiagSlab(+1), fid);
      LMK.put(matSkWhite, mkDiagSlab(-1), fid);
      /* Subtle horizontal architectural reveal grooves across the diagonal white precast face */
      for (let y = 20.0; y <= H - 4.0; y += 11.5) {
        const frac = (y - 10.4) / (H + 1.0 - 10.4);
        const uLeft = -L * 0.505 + frac * (L * 0.365);
        const segW = L * 0.505 - uLeft;
        const uMid = (uLeft + L * 0.505) * 0.5;
        for (const sv of [-1, 1]) {
          LMK.put(matSkSilver, box(rf, uMid, sv * (W * 0.5 + 1.56), y, segW, 0.24, 0.14), fid);
        }
      }
      /* Glowing Blue Square BRI Emblem right at the sharp white peak (bri_tower_2025.jpg top-left!) */
      mountLogoOnFrame(ctx, rf, +L * 0.33, +(W * 0.5 + 1.62), H - 7.5, 8.2, 8.2, 0,       logoBriSq, { mat: matSkWhite, depth: 0.26, fid });
      mountLogoOnFrame(ctx, rf, +L * 0.33, -(W * 0.5 + 1.62), H - 7.5, 8.2, 8.2, Math.PI, logoBriSq, { mat: matSkWhite, depth: 0.26, fid });
    });

    /* C) GEDUNG PARKIR BRI SUDIRMAN (w120834557 — 27 m, 7-Level White Precast Multi-Story Parking Deck!) */
    addDet('w120834557', ({ fid, ring }) => {
      const H = 27.0;
      const rf = rectFrameOf(ring, [1, -1]);
      LMK.put(matSkDark,  ext([safeInset(ring, 0.95)], -0.15, H - 0.6), fid); // deep shadow parking bay recesses
      LMK.put(matSkWhite, ext([safeInset(ring, 0.15)], -0.15, 2.2), fid);
      for (let y = 3.2; y <= H - 1.0; y += 3.5) {
        LMK.put(matSkWhite, ext([safeInset(ring, 0.12)], y, y + 1.48), fid); // crisp bright precast safety spandrels
      }
      // Corner elevator/stair vertical concrete shafts + open rooftop car deck parapet
      for (const su of [-1, 1]) {
        LMK.put(matSkWhite, box(rf, su * (rf.hL - 4.8), rf.hW - 3.6, -0.15, 7.6, H + 3.2, 6.2), fid);
      }
      LMK.put(matSkRoof, ext([safeInset(ring, 1.3)], H - 1.2, H - 0.25), fid);
    });

    /* D) GEDUNG OLAHRAGA BRI SUDIRMAN (w484874670 — 15 m, White Breathable Tensile-Membrane Sports Hall!) */
    addDet('w484874670', ({ fid, ring }) => {
      const rf = rectFrameOf(ring, [1, -1]);
      const L = Math.max(20, rf.L - 0.4), W = Math.max(10, rf.W - 0.4);
      LMK.put(matSkSilver, ext([safeInset(ring, 0.12)], -0.15, 4.6), fid);
      LMK.put(matSkWhite,  box(rf, 0, 0, 4.6, L - 0.4, 5.2, W - 0.4), fid);
      // Barrel-vault arched white tensile membrane roof spanning sports hall
      const gArch = new THREE.CylinderGeometry(W * 0.52, W * 0.52, L, 18, 1, false, 0, Math.PI);
      gArch.rotateZ(Math.PI * 0.5);
      gArch.scale(1, 0.68, 1);
      gArch.rotateY(rf.ry);
      gArch.translate(rf.cx, 9.6, rf.cz);
      LMK.put(matSkWhite, gArch.index ? gArch.toNonIndexed() : gArch, fid);
      for (let du = -L * 0.42; du <= L * 0.42 + 0.1; du += L * 0.21) {
        LMK.put(matSkSilver, box(rf, du, 0, 0.0, 0.48, 10.0, W + 0.5), fid);
      }
    });
  }

  /* =========================================================================
     WISMA INTILAND / WISMA DHARMALA SAKTI (w120827529 — 110 m, Paul Rudolph 1986)
     1:1 Photo Verified intiland_ext.jpg:
     Pure-white stacked cantilevered diagonal-pitched tropical sun-visor roofs on
     bold cylindrical white columns, deep recessed dark-bronze glass, trailing green
     terrace planters, tall solid white rear service core with diagonal gable peak,
     folded white sloped atrium podium, & crisp 'intiland' wordmark!
     ========================================================================= */
  {
    const signIntiland = mkOfficialLogoMat(ctx, null, {
      bg: '#efede6', wPx: 512, hPx: 140, dayGlow: 0.06, nightGain: 1.50,
      extraDraw: (c, W, H) => {
        c.fillStyle = '#0e4c8a'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '800 84px "Helvetica Neue", Arial, sans-serif';
        c.fillText('intiland', W * 0.5, H * 0.52);
      },
    });
    addDet('w120827529', ({ fid, ring }) => {
      const rf = rectFrameOf(ring, [1, 0]);
      const L = Math.max(46, rf.L - 1.0), W = Math.max(44, rf.W - 1.0);
      /* 1) Folded White Sloped Tropical Atrium Podium + Lush Garden Deck (y=-0.15..14.0 m) */
      LMK.put(matSkWhite,    ext([safeInset(ring, 0.15)], -0.15, 4.8), fid);
      LMK.put(matAstraGlass, ext([safeInset(ring, 1.8)],  4.8, 12.8), fid);
      LMK.put(matSkWhite,    ext([safeInset(ring, 0.45)], 11.8, 14.2), fid);
      LMK.put(matSkGreen,    ext([safeInset(ring, 2.2)],  13.8, 15.2), fid);
      /* 2) Deep Recessed Dark-Bronze Glass Core (y=14.0..92.6 m — cleanly below top visor 94.15!) */
      LMK.put(matAstraGlass, box(rf, 0, 0, 14.0, L * 0.68, 78.6, W * 0.68), fid);
      /* 3) 8 Bold Cylindrical White Exterior Structural Columns (intiland_ext.jpg!) */
      for (const [cu, cv] of [
        [-L * 0.36, -W * 0.36], [0, -W * 0.40], [L * 0.36, -W * 0.36],
        [-L * 0.40, 0],                         [L * 0.40, 0],
        [-L * 0.36, +W * 0.36], [0, +W * 0.40], [L * 0.36, +W * 0.36],
      ]) {
        const [px, pz] = rf.P(cu, cv);
        LMK.put(matSkWhite, cyl(px, pz, -0.15, 92.5, 1.55, 1.55, 12), fid);
      }
      /* 4) Stacked Cantilevered Diagonal-Pitched White Tropical Sun-Visor Roofs + Trailing Green Terraces! */
      const visorLevels = [18, 30, 42, 54, 66, 78, 90];
      for (let i = 0; i < visorLevels.length; i++) {
        const yv = visorLevels[i];
        const shrink = i >= 5 ? (i - 4) * 3.8 : 0;
        const vL = L * 0.90 - shrink, vW = W * 0.90 - shrink;
        // Bold horizontal white floor slab + projecting stepped pitched tropical eaves!
        LMK.put(matSkWhite, box(rf, 0, 0, yv, vL, 1.45, vW), fid);
        LMK.put(matSkWhite, box(rf, 0, 0, yv + 1.4, vL - 3.0, 1.45, vW - 3.0), fid);
        LMK.put(matSkWhite, box(rf, 0, 0, yv + 2.8, vL - 6.0, 1.35, vW - 6.0), fid);
        // Lush tropical green planter rims tucked on alternating cantilevered terraces
        if (i % 2 === 0) {
          LMK.put(matSkGreen, box(rf, 0, +(vW * 0.5 - 1.1), yv + 1.45, vL - 5.0, 1.15, 1.4), fid);
          LMK.put(matSkGreen, box(rf, -(vL * 0.5 - 1.1), 0, yv + 1.45, 1.4, 1.15, vW - 5.0), fid);
        }
      }
      /* 5) Tall Solid White Rear Service Core Tower with Paul Rudolph's Diagonal Gable Peak (y=0..112 m!) */
      const coreU = -L * 0.16, coreV = -W * 0.16;
      LMK.put(matSkWhite, box(rf, coreU, coreV, 14.0, 18.5, 86.0, 16.5), fid);
      // Iconic diagonal gable peak crowning the rear white core
      const shPk = new THREE.Shape();
      shPk.moveTo(-9.25, 0); shPk.lineTo(9.25, 0); shPk.lineTo(9.25, 12.2); shPk.lineTo(-9.25, 2.2); shPk.closePath();
      const gPk = new THREE.ExtrudeGeometry(shPk, { depth: 16.5, bevelEnabled: false });
      gPk.translate(coreU, 99.8, coreV - 8.25);
      gPk.rotateY(rf.ry);
      gPk.translate(rf.cx, 0, rf.cz);
      LMK.put(matSkWhite, gPk.index ? gPk.toNonIndexed() : gPk, fid);
      mountLogoOnFrame(ctx, rf, coreU, coreV + 8.42, 95.0, 14.8, 3.8, 0, signIntiland, { mat: matSkWhite, depth: 0.22, fid });
    });
  }

  /* INDOFOOD TOWER (158 m), WISMA GKBI (131 m), AIA CENTRAL (163 m), MANGKULUHUR CITY */
  addDet('w120827477', ({ fid, ring }) => {
    const H = 158;
    LMK.put(matSkCream, ext([scaleR(ring, 0.98)], -0.15, 16.0), fid);
    LMK.put(matAxaGlass, ext([scaleR(ring, 0.92)], 16.0, H - 10.0), fid);
    for (let y = 22.0; y <= H - 12.0; y += 8.0) LMK.put(matSkCream, ext([scaleR(ring, 0.945)], y, y + 1.25), fid);
    addCleanCrown(ring, H - 10.0, matSkCream, matRimWarm, fid, 10.0, 0.93, 0.85);
  });
  /* =========================================================================
     WISMA GKBI (w119773303 — 1:1 Photo Verified wisma_gkbi.jpg & sarbini_2.jpg!)
     Vibrant emerald-teal reflective stepped-corner glass curtain wall, pale seafoam
     horizontal spandrel accents, stepped upper setbacks + roof gardens, central
     cylindrical silver-blue glass crown drum with triangular green GKBI emblem,
     & protruding curved vertical glass front spine flanked by silver wing-fins!
     ========================================================================= */
  {
    const matGkbiTealG = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x2f8e86, roughness: 0.05, metalness: 0.24, ...w1PO }), 'gkbiTlG', { floorH: 3.6, bayW: 1.9, envBoost: 2.18, nightLit: 1.36 });
    const matGkbiFoam  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x76bdb5, roughness: 0.34, metalness: 0.26 }), 'gkbiFm', { scale: 0.30, wetK: 0.14 });
    const signGkbi = mkOfficialLogoMat(ctx, null, {
      bg: '#6d8ea6', wPx: 256, hPx: 140, dayGlow: 0.08, nightGain: 1.45,
      extraDraw: (c, W, H) => {
        c.strokeStyle = '#0c5e4e'; c.fillStyle = '#147a66'; c.lineWidth = 10;
        /* Iconic geometric triangular 'M / GKBI' emblem visible at top of cylindrical drum in wisma_gkbi.jpg! */
        c.beginPath();
        c.moveTo(W * 0.20, H * 0.78); c.lineTo(W * 0.42, H * 0.22); c.lineTo(W * 0.56, H * 0.62);
        c.lineTo(W * 0.68, H * 0.24); c.lineTo(W * 0.82, H * 0.78);
        c.stroke();
      },
    });
    addDet('w119773303', ({ fid, cx, cz, ring }) => {
      const rf = rectFrameOf(ring, [1, -1]); // +u = NE, +v = SE (facing Jl. Sudirman & Simpang Semanggi!)
      /* Dark granite base lobby podium + porte-cochère */
      LMK.put(matSkDark,    ext([scaleR(ring, 0.99)], -0.15, 11.5), fid);
      LMK.put(matGkbiTealG, ext([scaleR(ring, 0.995)], 2.4, 9.8), fid);
      LMK.put(matSkAlum,    ext([scaleR(ring, 1.00)], 10.6, 12.2), fid);
      /* Main stepped-corner emerald-teal glass shaft (follows exact 26-vertex stepped OSM polygon!) */
      LMK.put(matGkbiTealG, ext([scaleR(ring, 0.96)], 12.0, 108.0), fid);
      for (let y = 16.5; y <= 104.0; y += 5.4) {
        LMK.put(matGkbiFoam, ext([scaleR(ring, 0.972)], y, y + 0.52), fid);
      }
      /* Stepped upper crown terraces (y=108..122 m) + subtle roof garden green rims (wisma_gkbi.jpg top!) */
      LMK.put(matGkbiTealG, ext([scaleR(ring, 0.89)], 108.0, 117.0), fid);
      LMK.put(matSkGreen,   ext([scaleR(ring, 0.94)], 107.6, 109.2), fid);
      LMK.put(matGkbiTealG, ext([scaleR(ring, 0.82)], 117.0, 123.5), fid);
      LMK.put(matSkGreen,   ext([scaleR(ring, 0.87)], 116.6, 118.2), fid);
      LMK.put(matSkRoof,    ext([scaleR(ring, 0.80)], 122.4, 123.8), fid);
      /* Iconic Protruding Vertical Cylindrical Silver-Blue Spine facing SE (+v) + 8 cantilevered side fin-brackets! */
      const [sx, sz] = rf.P(0, rf.hW * 0.84);
      LMK.put(matMoriGlass, cyl(sx, sz, 12.0, 114.0, 5.2, 5.2, 20), fid);
      for (let yF = 92.0; yF <= 122.0; yF += 4.2) {
        for (const su of [-1, 1]) {
          LMK.put(matSkSilver, box(rf, su * 6.2, rf.hW * 0.84, yF, 3.8, 0.45, 2.4), fid);
        }
      }
      /* ICONIC CENTRAL CYLINDRICAL SILVER-BLUE GLASS DRUM CROWN (y=122..136.5 m, exact wisma_gkbi.jpg!) */
      LMK.put(matMoriGlass, cyl(cx, cz, 122.5, 14.0, 16.4, 16.4, 32), fid);
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2;
        LMK.put(matSkDark, cyl(cx + Math.cos(a) * 16.55, cz + Math.sin(a) * 16.55, 122.5, 14.1, 0.18, 0.18, 6), fid);
      }
      LMK.put(matSkDark,   cyl(cx, cz, 136.0, 1.55, 16.8, 16.6, 32), fid);
      LMK.put(matSkRoof,   cyl(cx, cz, 135.8, 0.85, 15.6, 15.6, 28), fid);
      LMK.put(matSkSilver, new THREE.SphereGeometry(8.2, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.45).scale(1, 0.42, 1).translate(cx, 136.5, cz), fid);
      LMK.put(matRimCool,  new THREE.TorusGeometry(16.7, 0.24, 6, 32).rotateX(Math.PI * 0.5).translate(cx, 137.3, cz), fid);
      /* Iconic Green GKBI Emblem facing SE (+v) toward Simpang Semanggi on the cylindrical drum! */
      mountLogoOnFrame(ctx, rf, 0, 16.85, 131.0, 7.6, 4.4, 0, signGkbi, { mat: matSkDark, depth: 0.25, fid });
    });
  }

  addDet('w491265975', ({ fid, cx, cz, ring }) => {
    const H = 163;
    LMK.put(matSkDark,    ext([scaleR(ring, 0.98)], -0.15, 14.0), fid);
    LMK.put(matGamaGlass, ext([scaleR(ring, 0.93)], 14.0, H - 4.0), fid);
    for (let y = 22.0; y <= H - 6.0; y += 8.4) LMK.put(matSkSilver, ext([scaleR(ring, 0.942)], y, y + 0.45), fid);
    addCleanCrown(ring, H - 4.0, matSkCrimson, matRimWarm, fid, 4.6, 0.94, 0.86);
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.94), cx, cz, -1, 0, H - 1.2, 18, 4.6, logoAia, {
      backing: { mat: matSkWhite, depth: 0.42, fid }, label: 'AIA Central',
    });
  });

  /* =========================================================================
     MANGKULUHUR CITY SUPERBLOCK (1:1 Photo Verified mangkuluhur_t1.webp, mangkuluhur_lorin.png, sarbini_2.jpg!)
     - Office Tower One / KEB Hana Bank (w481932419, 118 m): gunmetal vertical-ribbed side cores,
       blue-silver horizontal glass front, signature open sky-terrace notch at y=78..88 m, & pillared granite lobby!
     - Mangkuluhur Residences by Lorin (w1188471208, 128 m): deep teal-slate glass residential tower,
       central vertical slit, stacked silver-rail balconies, lower-right sky-balcony cut, & tall charcoal crown!
     - Mangkuluhur City Apartment Tower A / Regent (w1188471209, 224 m): sleek dark charcoal-slate & deep teal
       supertall monolith with mid-tower refuge band & stepped mechanical crown!
     ========================================================================= */
  {
    const matMkcGun  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2a2e36, roughness: 0.44, metalness: 0.56 }), 'mkcGun',  { scale: 0.34, wetK: 0.18, floodK: 0.80 });
    const matMkcBluG = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x52748e, roughness: 0.05, metalness: 0.26, ...w1PO }), 'mkcBluG', { floorH: 3.6, bayW: 1.9, envBoost: 2.15, nightLit: 1.38 });
    const matMkcResG = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1c3d4c, roughness: 0.06, metalness: 0.24, ...w1PO }), 'mkcResG', { floorH: 3.4, bayW: 1.8, envBoost: 2.02, nightLit: 1.34 });
    const signHana = mkOfficialLogoMat(ctx, null, {
      bg: '#232830', wPx: 512, hPx: 120, dayGlow: 0.08, nightGain: 1.55,
      extraDraw: (c, W, H) => {
        c.fillStyle = '#009178';
        c.beginPath(); c.arc(72, H * 0.5, 30, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#ffffff'; c.font = '700 44px "Helvetica Neue", Arial, sans-serif';
        c.textAlign = 'left'; c.textBaseline = 'middle';
        c.fillText('KEB Hana Bank', 120, H * 0.52);
      },
    });

    /* A) Mangkuluhur City Office Tower One (w481932419 — 118 m, exact mangkuluhur_t1.webp!) */
    addDet('w481932419', ({ fid, ring }) => {
      const rf = rectFrameOf(ring, [1, -1]); // +u = SW->NE (~59 m), -v = NW (facing Simpang Semanggi / Jl. Gatot Subroto!)
      const L = Math.max(46, rf.L - 1.2), W = Math.max(28, rf.W - 1.2), H = 118.0;
      const coreL = L * 0.24, midL = L - coreL * 2.0;

      /* Tall Double-Height Pillared Granite & Recessed Glass Lobby (y=0..11.5 m, mangkuluhur_t1.webp!) */
      LMK.put(matMkcBluG, box(rf, 0, 0, -0.15, L - 4.2, 11.2, W - 4.2), fid);
      LMK.put(matMkcGun,  box(rf, 0, 0, 10.6, L + 0.4, 1.65, W + 0.4), fid);
      for (let du = -L * 0.46; du <= L * 0.46 + 0.1; du += L * 0.23) {
        for (const sv of [-1, 1]) {
          LMK.put(matSkSilver, box(rf, du, sv * (W * 0.5 - 0.8), -0.15, 1.35, 11.0, 1.35), fid);
        }
      }
      /* KEB Hana Bank Lobby Fascia facing NW (-v) toward Simpang Semanggi */
      mountLogoOnFrame(ctx, rf, 0, -(W * 0.5 - 1.5), 7.8, 16.5, 3.6, Math.PI, signHana, { mat: matMkcGun, depth: 0.28, fid });

      /* Flanking Dark Gunmetal Vertical-Ribbed Side Cores (left & right wings full height to 118 m!) */
      for (const su of [-1, 1]) {
        const cu = su * (midL * 0.5 + coreL * 0.5);
        LMK.put(matMkcGun, box(rf, cu, 0, 11.5, coreL, H - 11.5, W), fid);
        /* Vertical fluted ribs along outer flanks (mangkuluhur_t1.webp right/left vertical stripes!) */
        for (let dv = -W * 0.44; dv <= W * 0.44; dv += 3.2) {
          LMK.put(matSkDark, box(rf, su * (L * 0.5 + 0.18), dv, 12.0, 0.45, H - 12.5, 0.72), fid);
        }
        for (let du = -coreL * 0.42; du <= coreL * 0.42; du += 2.8) {
          for (const sv of [-1, 1]) {
            LMK.put(matSkDark, box(rf, cu + du, sv * (W * 0.5 + 0.18), 12.0, 0.52, H - 12.5, 0.42), fid);
          }
        }
      }

      /* Central Blue-Silver Horizontal-Banded Reflective Glass Shaft with SIGNATURE OPEN SKY-TERRACE NOTCH (y=78..88 m)! */
      LMK.put(matMkcBluG, box(rf, 0, 0, 11.5, midL + 0.8, 67.0, W - 0.6), fid); // Lower shaft: 11.5 -> 78.5 m
      for (let y = 15.2; y <= 76.0; y += 3.8) {
        LMK.put(matMkcGun, box(rf, 0, 0, y, midL + 1.0, 0.42, W + 0.2), fid);
      }
      /* Projecting Cantilever Sky-Terrace Slab & Deep Open-Air Recessed Void with Columns (y=78.5 -> 88.0 m!) */
      LMK.put(matSkSilver, box(rf, 0, -0.8, 78.2, midL + 1.6, 1.58, W + 1.4), fid);
      LMK.put(matMkcBluG,  box(rf, 0, +2.6, 79.5, midL - 0.4, 8.8,  W - 8.2), fid); // deep recessed core glass!
      for (const cu of [-midL * 0.34, 0, midL * 0.34]) {
        LMK.put(matSkSilver, box(rf, cu, -(W * 0.5 - 1.6), 79.5, 1.15, 8.8, 1.15), fid);
      }
      /* Upper Glass Crown Shaft above Sky-Terrace (y=88.0 -> 118.0 m) */
      LMK.put(matMkcBluG, box(rf, 0, 0, 88.0, midL + 0.8, H - 88.0, W - 0.6), fid);
      for (let y = 91.6; y <= 115.0; y += 3.8) {
        LMK.put(matMkcGun, box(rf, 0, 0, y, midL + 1.0, 0.42, W + 0.2), fid);
      }
      LMK.put(matMkcGun,  box(rf, 0, 0, H - 1.6, L + 0.6, 2.8, W + 0.6), fid);
      LMK.put(matSkRoof,  box(rf, 0, 0, H - 0.2, L - 4.0, 1.2, W - 4.0), fid);
      LMK.put(matRimCool, box(rf, 0, 0, H + 1.05, L + 0.7, 0.28, W + 0.7), fid);
    });

    /* B) Mangkuluhur Residences by Lorin (w1188471208 — 128 m, exact mangkuluhur_lorin.png!) */
    addDet('w1188471208', ({ fid, ring }) => {
      const rf = rectFrameOf(ring, [1, -1]);
      const L = Math.max(30, rf.L - 1.0), W = Math.max(24, rf.W - 1.0), H = 128.0;
      LMK.put(matMkcGun,  ext([scaleR(ring, 0.98)], -0.15, 10.5), fid);
      LMK.put(matMkcResG, box(rf, 0, 0, 10.5, L, H - 22.0, W), fid);
      /* Central vertical dark shadow slit dividing the twin residential glazed halves (mangkuluhur_lorin.png!) */
      for (const sv of [-1, 1]) {
        LMK.put(matSkDark, box(rf, 0, sv * (W * 0.5 + 0.12), 10.5, 2.8, H - 22.0, 0.55), fid);
      }
      /* Stacked horizontal pale-silver balcony guardrails along left & right facade bands */
      for (let y = 14.0; y <= H - 14.0; y += 3.6) {
        for (const su of [-1, 1]) {
          LMK.put(matSkSilver, box(rf, su * (L * 0.28), 0, y, L * 0.34, 0.46, W + 0.75), fid);
        }
      }
      /* Projecting thin dark cornice ledge + signature tall inset charcoal-slate mechanical crown (y=116.5..128 m!) */
      LMK.put(matMkcGun,  box(rf, 0, 0, H - 12.2, L + 1.6, 1.60, W + 1.6), fid);
      LMK.put(matMkcGun,  box(rf, 0, 0, H - 10.6, L - 2.4, 10.6, W - 2.4), fid);
      LMK.put(matSkRoof,  box(rf, 0, 0, H - 0.6,  L - 5.0, 1.0,  W - 5.0), fid);
      LMK.put(matRimWarm, box(rf, 0, 0, H - 0.1,  L - 2.3, 0.28, W - 2.3), fid);
    });

    /* C) Mangkuluhur City Apartment Tower A / Regent Residences (w1188471209 — 224 m supertall, sarbini_2.jpg!) */
    addDet('w1188471209', ({ fid, ring }) => {
      const rf = rectFrameOf(ring, [1, -1]);
      const L = Math.max(32, rf.L - 1.2), W = Math.max(24, rf.W - 1.2), H = 224.0;
      LMK.put(matMkcGun,  ext([scaleR(ring, 0.98)], -0.15, 16.0), fid);
      LMK.put(matMkcResG, box(rf, 0, 0, 16.0, L, H - 30.0, W), fid);
      /* Vertical charcoal corner fins & mid-height sky-refuge terrace band (y=118..124 m) */
      for (const su of [-1, 1]) for (const sv of [-1, 1]) {
        LMK.put(matMkcGun, box(rf, su * (L * 0.5 + 0.15), sv * (W * 0.5 + 0.15), 16.0, 1.25, H - 24.0, 1.25), fid);
      }
      for (let y = 24.0; y <= H - 18.0; y += 7.2) {
        LMK.put(matMkcGun, box(rf, 0, 0, y, L + 0.65, 0.58, W + 0.65), fid);
      }
      LMK.put(matSkDark,   box(rf, 0, 0, 118.0, L - 1.8, 6.2, W - 1.8), fid);
      LMK.put(matSkSilver, box(rf, 0, 0, 117.4, L + 1.0, 1.56, W + 1.0), fid);
      LMK.put(matSkSilver, box(rf, 0, 0, 123.6, L + 1.0, 1.56, W + 1.0), fid);
      /* Stepped dark-charcoal mechanical penthouse crown (208 -> 224 m) + subtle warm sky-beacon rim */
      LMK.put(matMkcGun,  box(rf, 0, 0, H - 16.0, L + 0.8, 11.5, W + 0.8), fid);
      LMK.put(matSkDark,  box(rf, 0, 0, H - 4.8,  L - 5.2, 5.2,  W - 5.2), fid);
      LMK.put(matSkRoof,  box(rf, 0, 0, H - 0.2,  L - 7.0, 0.8,  W - 7.0), fid);
      LMK.put(matRimWarm, box(rf, 0, 0, H - 4.6,  L + 0.9, 0.34, W + 0.9), fid);
    });
  }

  /* =========================================================================
     6) GAMA TOWER / THE WESTIN JAKARTA (w227727799 — FIX OSM 22 m -> 285.5 m!)
        Persis foto gama_tower_real.jpg: twin-mass blue-silver horizontal striped shaft,
        recessed upper WESTIN + SeaBank sky-frame notch, & cylindrical Henshin glass drum crown!
     ========================================================================= */
  addDet('w227727799', ({ fid, cx, cz, ring, f, o }) => {
    const H = 266.0, L = Math.max(44, o.L * 0.68), W = Math.max(30, o.W * 0.56);
    /* Podium granit mewah & kanopi drop-off The Westin */
    LMK.put(matSkCream,   ext([scaleR(ring, 0.98)], -0.15, 16.0), fid);
    LMK.put(matGamaGlass, ext([scaleR(ring, 0.985)], 3.0, 12.8), fid);
    LMK.put(matCyanGlass, new THREE.SphereGeometry(7.2, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5).translate(cx, 15.8, cz), fid);
    /* Shaft utama kembar berjenjang (sayap kiri sedikit lebih pendek & bergaris putih-perak rapat; sayap kanan gelap-biru!) */
    LMK.put(matGamaGlass,  box(f, -L * 0.22, 0, 16.0, L * 0.46, H - 22.0, W * 0.92), fid);
    LMK.put(matSlateGlass, box(f, +L * 0.20, 0, 16.0, L * 0.48, H - 16.0, W * 0.98), fid);
    for (let y = 20.0; y <= H - 8.0; y += 4.3) {
      LMK.put(matSkSilver, box(f, -L * 0.22, 0, y, L * 0.47, 0.62, W * 0.93), fid);
    }
    /* Cekungan sky-frame WESTIN & SeaBank di ~75% tinggi (y=192..204 m, persis gama_tower_real.jpg!) */
    LMK.put(matSkWhite, box(f, +L * 0.20, 0, 192.0, L * 0.50, 1.4, W * 1.01), fid);
    LMK.put(matSkWhite, box(f, +L * 0.20, 0, 203.0, L * 0.50, 1.4, W * 1.01), fid);
    /* DRUM KACA SILINDER HENSHIN IKONIK DI PUNCAK (y=264..283 m + tiang pemancar ke 296 m!) */
    LMK.put(matSkSilver,  cyl(cx, cz, H - 1.0, 2.4, 15.8, 15.8, 32), fid);
    LMK.put(matMoriGlass, cyl(cx, cz, H + 1.4, 16.5, 14.8, 14.8, 32), fid);
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      LMK.put(matSkSilver, cyl(cx + Math.cos(a) * 15.0, cz + Math.sin(a) * 15.0, H + 1.4, 16.6, 0.22, 0.22, 6), fid);
    }
    LMK.put(matSkSilver, cyl(cx, cz, H + 17.8, 2.2, 15.6, 15.2, 32), fid);
    LMK.put(matRimWarm,  new THREE.TorusGeometry(15.6, 0.30, 6, 32).rotateX(Math.PI * 0.5).translate(cx, H + 18.8, cz), fid);
    LMK.put(matSkRoof,   box(f, 0, 0, H + 19.6, 18.0, 3.8, 14.0), fid);
    LMK.put(spireM,      cyl(cx, cz, H + 23.0, 16.0, 0.32, 0.08, 8), fid);
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.72), cx, cz, -1, 0, 198.0, 22, 5.2, logoWestin, {
      backing: { mat: matSkDark, depth: 0.45, fid }, label: 'The Westin Gama Tower',
    });
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.72), cx, cz, 1, 0, 184.0, 20, 4.6, logoSeabank, {
      backing: { mat: matSkDark, depth: 0.45, fid }, label: 'SeaBank Gama Tower',
    });
  });

  /* =========================================================================
     7) BAKRIE TOWER (w121129239 — 214 m, verified bakrie_tower.jpg!)
        HOK 3 bundled twisting/undulating dark midnight-blue diagrid glass blades stepped at the crown!
     ========================================================================= */
  addDet('w121129239', ({ fid, cx, cz, ring, f, o }) => {
    const L = Math.max(36, o.L * 0.78), W = Math.max(26, o.W * 0.68);
    LMK.put(matSkDark, ext([scaleR(ring, 0.96)], -0.15, 12.0), fid);
    /* 3 Bilah Menara Bergelombang (Sinusoidal Undulating Z-Twist Blades — persis foto bakrie_tower.jpg!) */
    const blades = [
      [-L * 0.28, 214.0, 0.0],
      [0.0,       204.0, 0.65],
      [+L * 0.28, 192.0, 1.30],
    ];
    const segs = 16;
    for (const [uBase, hMax, ph] of blades) {
      const bL = L * 0.31, bW = W * 0.72;
      const dy = (hMax - 10.0) / segs;
      for (let i = 0; i < segs; i++) {
        const t = i / segs, y0 = 10.0 + i * dy;
        const twistU = Math.sin(t * Math.PI * 2.0 + ph) * 3.8;
        const twistV = Math.cos(t * Math.PI * 1.6 + ph) * 3.4;
        const bulge = 1.0 + 0.14 * Math.sin(t * Math.PI * 2.2);
        LMK.put(matBakrieGlass, box(f, uBase + twistU, twistV, y0, bL * bulge, dy + 0.35, bW * bulge), fid);
        /* Pita diagrid perak halus di sekeliling setiap segmen gelombang */
        if (i % 2 === 0) {
          LMK.put(matSkSilver, box(f, uBase + twistU, twistV, y0 + dy * 0.5, bL * bulge + 0.45, 0.42, bW * bulge + 0.45), fid);
        }
      }
      LMK.put(matRimCool, box(f, uBase, 0, hMax + 0.2, bL * 0.96, 0.38, bW * 0.68), fid);
    }
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.96), cx, cz, -1, 0, 10.0, 18, 4.4, logoBakrie, {
      backing: { mat: matSkDark, depth: 0.42, fid }, label: 'Bakrie Tower Podium',
    });
  });

  /* =========================================================================
     8) MENARA TELKOM LANDMARK (220 m) & CAPITAL PLACE / FOUR SEASONS (215 m)
     ========================================================================= */
  addDet('w156830023', ({ fid, cx, cz, ring, f, o }) => {
    /* TELKOM LANDMARK TOWER (220 m — Woods Bagot white laser-cut curved sail facade + cyan core!) */
    const H = 220, L = Math.max(36, o.L * 0.84), W = Math.max(30, o.W * 0.82);
    LMK.put(matSkWhite,    ext([scaleR(ring, 0.98)], -0.15, 22.0), fid);
    LMK.put(matCiputraGlass, ext([scaleR(ring, 0.90)], 22.0, H - 6.0), fid);
    /* Fasad layar aluminium putih melengkung berteras taman langit */
    for (let y = 26.0; y <= H - 8.0; y += 7.2) {
      const k = 0.945 + 0.025 * Math.sin((y / H) * Math.PI);
      LMK.put(matSkWhite, ext([scaleR(ring, k)], y, y + 1.35), fid);
    }
    LMK.put(matSkGreen, ext([scaleR(ring, 0.95)], 78.0, 79.4), fid);
    LMK.put(matSkGreen, ext([scaleR(ring, 0.95)], 148.0, 149.4), fid);
    addCleanCrown(ring, H - 6.0, matSkWhite, matRimCool, fid, 7.5, 0.94, 0.85);
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.94), cx, cz, 0, -1, H - 2.0, 20, 5.2, logoTelkom, {
      backing: { mat: matSkWhite, depth: 0.45, fid }, label: 'Telkom Landmark',
    });
  });

  addDet('w396809778', ({ fid, cx, cz, ring }) => {
    /* CAPITAL PLACE & FOUR SEASONS (215 m — Cesar Pelli undulating anodized aluminum sunshade waves!) */
    const H = 215;
    LMK.put(matSkCream,   ext([scaleR(ring, 0.99)], -0.15, 24.0), fid);
    LMK.put(matMoriGlass, ext([scaleR(ring, 0.90)], 24.0, H - 6.0), fid);
    /* Gelombang sirip peneduh aluminium perak Cesar Pelli */
    for (let y = 26.0; y <= H - 8.0; y += 4.6) {
      const waveSc = 0.918 + 0.024 * Math.sin(y * 0.14);
      LMK.put(matSkAlum, ext([scaleR(ring, waveSc)], y, y + 0.65), fid);
    }
    addCleanCrown(ring, H - 6.0, matSkAlum, matRimWarm, fid, 6.4, 0.93, 0.85);
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.99), cx, cz, 0, -1, 18.0, 22, 5.2, logoFourSeasons, {
      backing: { mat: matSkDark, depth: 0.45, fid }, label: 'Four Seasons Capital Place',
    });
  });

  /* =========================================================================
     9) CIPUTRA WORLD 1 & 2 (verified ciputra_world.jpg!):
        RAFFLES (253.3 m sail crown!), DBS BANK TOWER (194 m wave hood!), LOTTE MALL, TOKOPEDIA, RDTX
     ========================================================================= */
  addDet('w659613480', ({ fid, cx, cz, ring, f, o }) => {
    const H = 240, L = Math.max(38, o.L * 0.80), W = Math.max(30, o.W * 0.72);
    LMK.put(matSkCream,      ext([scaleR(ring, 0.98)], -0.15, 24.0), fid);
    LMK.put(matCiputraGlass, ext([scaleR(ring, 0.91)], 24.0, H), fid);
    for (let y = 32.0; y <= H - 8.0; y += 11.0) LMK.put(matSkSilver, ext([scaleR(ring, 0.922)], y, y + 0.50), fid);
    /* Mahkota sirip layar miring melengkung Raffles (y=240..258 m, persis ciputra_world.jpg kiri!) */
    const gSail = new THREE.BoxGeometry(L * 0.90, 18.0, W * 0.74);
    gSail.rotateZ(0.28); gSail.rotateY(f.ry); gSail.translate(cx, H + 6.8, cz);
    LMK.put(matCiputraGlass, gSail, fid);
    LMK.put(matSkSilver, hollowRim(ring, H - 1.5, H + 2.8, 0.92, 0.84), fid);
    LMK.put(matRimWarm,  hollowRim(ring, H + 2.4, H + 2.9, 0.925, 0.905), fid);
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.92), cx, cz, 0, -1, H - 8.0, 20, 5.0, logoRaffles, {
      backing: { mat: matSkDark, depth: 0.42, fid }, label: 'Raffles Ciputra World',
    });
  });

  addDet('w512873524', ({ fid, cx, cz, ring, f, o }) => {
    /* DBS BANK TOWER (194 m, verified ciputra_world.jpg kanan!): teal glass + sweeping curved wave hood crown + DBS logo! */
    const H = 186, L = Math.max(38, o.L * 0.88), W = Math.max(24, o.W * 0.84);
    LMK.put(matSkSilver,     ext([scaleR(ring, 0.98)], -0.15, 20.0), fid);
    LMK.put(matCiputraGlass, ext([scaleR(ring, 0.93)], 20.0, H), fid);
    for (let y = 26.0; y <= H - 6.0; y += 9.0) LMK.put(matSkSilver, ext([scaleR(ring, 0.942)], y, y + 0.46), fid);
    /* Tudung mahkota melengkung khas DBS Bank Tower */
    const gHood = new THREE.CylinderGeometry(W * 0.56, W * 0.56, L * 0.92, 16, 1, false, 0, Math.PI);
    gHood.rotateZ(Math.PI * 0.5); gHood.rotateY(f.ry); gHood.scale(1, 0.55, 1); gHood.translate(cx, H + 1.5, cz);
    LMK.put(matCiputraGlass, gHood.toNonIndexed(), fid);
    LMK.put(matSkSilver, box(f, 0, 0, H + 1.0, L * 0.95, 1.4, W * 0.96), fid);
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.94), cx, cz, 0, -1, H - 6.0, 20, 5.4, logoDbs, {
      backing: { mat: matSkDark, depth: 0.45, fid }, label: 'DBS Bank Tower',
    });
  });

  addDet('w512873522', ({ fid, cx, cz, ring }) => {
    /* LOTTE MALL (Ciputra World 1 — full own:true retail podium!) */
    const H = 26;
    LMK.put(matSkCream,      ext([scaleR(ring, 0.99)], -0.15, H - 1.2), fid);
    LMK.put(matCiputraGlass, ext([scaleR(ring, 0.996)], 4.5, 18.5), fid);
    for (let y = 5.0; y <= 20.0; y += 4.6) LMK.put(matSkSilver, ext([scaleR(ring, 1.002)], y, y + 0.65), fid);
    LMK.put(matSkCream, hollowParapet(ring, H - 1.5, H + 1.05, 0.0, 1.65), fid);
    LMK.put(matSkRoof,  ext([safeInset(ring, 1.50)], H - 1.4, H - 0.45), fid);
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.002), cx, cz, 0, -1, 21.0, 22, 5.4, logoLotte, {
      backing: { mat: matSkWhite, depth: 0.45, fid }, label: 'Lotte Mall Satrio',
    });
  });

  addDet('w484645138', ({ fid, cx, cz, ring }) => {
    /* TOKOPEDIA TOWER (207 m) */
    const H = 207;
    LMK.put(matSkDark,  ext([scaleR(ring, 0.98)], -0.15, 18.0), fid);
    LMK.put(matAxaGlass, ext([scaleR(ring, 0.92)], 18.0, H - 5.0), fid);
    for (let y = 26.0; y <= H - 8.0; y += 9.5) LMK.put(matSkSilver, ext([scaleR(ring, 0.935)], y, y + 0.50), fid);
    addCleanCrown(ring, H - 5.0, matSkSilver, matRimCool, fid, 6.0, 0.94, 0.86);
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.94), cx, cz, 0, -1, H - 1.5, 20, 4.8, logoTokopedia, {
      backing: { mat: matSkDark, depth: 0.42, fid }, label: 'Tokopedia Tower',
    });
  });

  addDet('w798556614', ({ fid, ring }) => {
    /* RDTX PLACE (196 m) */
    const H = 196;
    LMK.put(matSkSilver,  ext([scaleR(ring, 0.98)], -0.15, 18.0), fid);
    LMK.put(matMoriGlass, ext([scaleR(ring, 0.92)], 18.0, 146.0), fid);
    LMK.put(matMoriGlass, ext([scaleR(ring, 0.85)], 146.0, H - 5.0), fid);
    LMK.put(matSkGreen,   ext([scaleR(ring, 0.925)], 145.6, 146.5), fid);
    addCleanCrown(ring, H - 5.0, matSkSilver, matRimCool, fid, 5.6, 0.86, 0.78);
  });

  /* =========================================================================
     10) KUNINGAN CITY MALL, AXA TOWER (195 m), DENPASAR RESIDENCE (218 m) — verified kuningan_city.jpg!
     ========================================================================= */
  addDet('w228763259', ({ fid, cx, cz, ring }) => {
    /* KUNINGAN CITY MALL (38 m): unmistakable warm terracotta-copper horizontally louvered facade! */
    const H = 38;
    LMK.put(matSkDark,   ext([scaleR(ring, 0.99)], -0.15, 12.0), fid);
    LMK.put(matAxaGlass, ext([scaleR(ring, 0.995)], 2.5, 11.5), fid);
    LMK.put(matSkCopper, ext([scaleR(ring, 0.992)], 12.0, H - 1.5), fid);
    for (let y = 14.5; y <= H - 3.0; y += 3.8) LMK.put(matSkDark, ext([scaleR(ring, 0.998)], y, y + 0.55), fid);
    LMK.put(matSkRoof,   ext([scaleR(ring, 0.93)], H - 1.0, H + 0.4), fid);
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.998), cx, cz, 0, -1, 26.0, 24, 5.8, logoKuncit, {
      backing: { mat: matSkDark, depth: 0.45, fid }, label: 'Kuningan City Mall',
    });
  });

  addDet('w660496973', ({ fid, cx, cz, ring, f, o }) => {
    /* AXA TOWER (195 m): elliptical emerald-teal glass tower + open silver crown ring + dark mechanical roof! */
    const H = 195, rx = Math.max(16, o.L * 0.46), rz = Math.max(13, o.W * 0.46);
    LMK.put(matAxaGlass, new THREE.CylinderGeometry(1, 1, H - 5.0, 28, 1, true).scale(rx, 1, rz).rotateY(f.ry).translate(cx, (H - 5.0) * 0.5, cz), fid);
    for (let y = 24.0; y <= H - 8.0; y += 8.2) {
      LMK.put(matSkSilver, new THREE.CylinderGeometry(1.015, 1.015, 0.48, 28, 1, true).scale(rx, 1, rz).rotateY(f.ry).translate(cx, y, cz), fid);
    }
    /* Open-ended parapet ring + dark recessed mechanical roof deck (ZERO blinding flat white oval!) */
    LMK.put(matSkSilver, new THREE.CylinderGeometry(1.01, 1.01, 5.5, 28, 1, true).scale(rx, 1, rz).rotateY(f.ry).translate(cx, H - 2.2, cz), fid);
    LMK.put(matSkRoof,   new THREE.CylinderGeometry(0.98, 0.98, 1.4, 28).scale(rx, 1, rz).rotateY(f.ry).translate(cx, H - 4.4, cz), fid);
    LMK.put(matSkDark,   new THREE.CylinderGeometry(0.54, 0.54, 3.2, 20).scale(rx, 1, rz).rotateY(f.ry).translate(cx, H - 2.2, cz), fid);
    LMK.put(matRimCool,  new THREE.TorusGeometry(1, 0.015, 6, 32).scale(rx * 1.02, rz * 1.02, 1).rotateX(Math.PI * 0.5).rotateY(f.ry).translate(cx, H + 0.5, cz), fid);
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.94), cx, cz, 0, -1, H - 2.0, 18, 4.6, logoAxa, {
      backing: { mat: matSkDark, depth: 0.42, fid }, label: 'AXA Tower Kuningan',
    });
  });

  addDet('w660496974', ({ fid, ring }) => {
    /* DENPASAR RESIDENCE (218 m — pure white residential tower with horizontal balcony stripes!) */
    const H = 218;
    LMK.put(matSkWhite,    ext([scaleR(ring, 0.98)], -0.15, 24.0), fid);
    LMK.put(matSlateGlass, ext([scaleR(ring, 0.90)], 24.0, H - 5.0), fid);
    for (let y = 27.0; y <= H - 6.0; y += 5.2) LMK.put(matSkWhite, ext([scaleR(ring, 0.955)], y, y + 1.25), fid);
    addCleanCrown(ring, H - 5.0, matSkWhite, matRimWarm, fid, 6.2, 0.96, 0.86);
  });

  /* =========================================================================
     11) MEGA KUNINGAN & GATOT SUBROTO SKYSCRAPER CLUSTER:
         TRINITY (246 m), WORLD CAPITAL (244.3 m), SMBC (223 m), RITZ-CARLTON MK (FIX 138 m!),
         JW MARRIOTT (128 m), OAKWOOD (FIX 165 m!), CYBER 2 (156 m), SOPO DEL A/B,
         WISMA MULIA 1/2, CENTENNIAL (164 m), PATRA JASA (FIX 80 m!), JAMSOSTEK N/S, BANK MEGA
     ========================================================================= */
  addDet('w850317449', ({ fid, ring }) => {
    const H = 246;
    LMK.put(matSkDark,    ext([scaleR(ring, 0.98)], -0.15, 18.0), fid);
    LMK.put(matMoriGlass, ext([scaleR(ring, 0.92)], 18.0, 198.0), fid);
    LMK.put(matMoriGlass, ext([scaleR(ring, 0.84)], 198.0, H - 6.0), fid);
    for (let y = 28.0; y <= H - 10.0; y += 11.0) LMK.put(matSkSilver, ext([scaleR(ring, y < 198 ? 0.932 : 0.852)], y, y + 0.55), fid);
    addCleanCrown(ring, H - 6.0, matSkSilver, matRimCool, fid, 6.8, 0.86, 0.78);
  });

  addDet('w657098275', ({ fid, ring }) => {
    const H = 244.3;
    LMK.put(matSkSilver,  ext([scaleR(ring, 0.98)], -0.15, 18.0), fid);
    LMK.put(matGamaGlass, ext([scaleR(ring, 0.92)], 18.0, H - 6.0), fid);
    for (let y = 26.0; y <= H - 8.0; y += 9.0) LMK.put(matSkSilver, ext([scaleR(ring, 0.935)], y, y + 0.48), fid);
    addCleanCrown(ring, H - 6.0, matSkAlum, matRimCool, fid, 7.2, 0.94, 0.86);
  });

  addDet('w483378449', ({ fid, cx, cz, ring }) => {
    const H = 223;
    LMK.put(matSkDark,  ext([scaleR(ring, 0.98)], -0.15, 16.0), fid);
    LMK.put(matAxaGlass, ext([scaleR(ring, 0.92)], 16.0, H - 5.0), fid);
    for (let y = 24.0; y <= H - 8.0; y += 8.0) LMK.put(matSkSilver, ext([scaleR(ring, 0.938)], y, y + 0.52), fid);
    addCleanCrown(ring, H - 5.0, matSkSilver, matRimWarm, fid, 6.2, 0.94, 0.86);
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.94), cx, cz, 0, -1, H - 1.5, 18, 4.6, logoSmbc, {
      backing: { mat: matSkDark, depth: 0.42, fid }, label: 'Menara SMBC',
    });
  });

  addDet('w483409283', ({ fid, cx, cz, ring }) => {
    /* THE RITZ-CARLTON MEGA KUNINGAN (FIX 15.2 m -> 138 m!) */
    const H = 138;
    LMK.put(matSkCream,   ext([scaleR(ring, 0.99)], -0.15, 22.0), fid);
    LMK.put(matGoldGlass, ext([scaleR(ring, 0.82)], 22.0, H - 8.0), fid);
    for (let y = 28.0; y <= H - 10.0; y += 7.5) LMK.put(matSkCream, ext([scaleR(ring, 0.845)], y, y + 1.25), fid);
    addCleanCrown(ring, H - 8.0, w1Champ, matRimWarm, fid, 8.2, 0.85, 0.77);
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.85), cx, cz, 0, -1, H - 3.5, 20, 5.0, logoRitz, {
      backing: { mat: matSkDark, depth: 0.42, fid }, label: 'Ritz-Carlton Mega Kuningan',
    });
  });

  addDet('w104760635', ({ fid, cx, cz, ring }) => {
    /* JW MARRIOTT JAKARTA (128 m) */
    const H = 128;
    LMK.put(matSkCream,   ext([scaleR(ring, 0.98)], -0.15, 18.0), fid);
    LMK.put(matGoldGlass, ext([scaleR(ring, 0.90)], 18.0, H - 6.0), fid);
    for (let y = 24.0; y <= H - 8.0; y += 7.0) LMK.put(matSkCream, ext([scaleR(ring, 0.925)], y, y + 1.15), fid);
    addCleanCrown(ring, H - 6.0, matSkCream, matRimWarm, fid, 6.2, 0.92, 0.84);
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.92), cx, cz, 0, -1, H - 2.5, 18, 4.6, logoJw, {
      backing: { mat: matSkDark, depth: 0.42, fid }, label: 'JW Marriott Jakarta',
    });
  });

  addDet('w657098272', ({ fid, ring }) => {
    /* OAKWOOD PREMIER COZMO (FIX 19 m -> 165 m!) */
    const H = 165;
    LMK.put(matSkSilver,  ext([scaleR(ring, 0.98)], -0.15, 20.0), fid);
    LMK.put(matMoriGlass, ext([scaleR(ring, 0.84)], 20.0, H - 5.0), fid);
    for (let y = 26.0; y <= H - 8.0; y += 6.6) LMK.put(matSkWhite, ext([scaleR(ring, 0.865)], y, y + 1.05), fid);
    addCleanCrown(ring, H - 5.0, matSkWhite, matRimWarm, fid, 5.8, 0.87, 0.78);
  });

  for (const [id, H, gMat, sMat] of [
    ['w125699132', 156, matSlateGlass, matSkSilver],
    ['w483610514', 167, matSlateGlass, matSkCream],
    ['w483602802', 156, matSlateGlass, matSkCream],
    ['w123422053', 164, matCiputraGlass, matSkWhite],
    ['w120840856', 92,  matAxaGlass, matSkSilver],
    ['w156834772', 104, matAxaGlass, matSkSilver],
  ]) {
    addDet(id, ({ fid, ring }) => {
      LMK.put(sMat, ext([scaleR(ring, 0.98)], -0.15, 14.0), fid);
      LMK.put(gMat, ext([scaleR(ring, 0.92)], 14.0, H - 5.0), fid);
      for (let y = 20.0; y <= H - 8.0; y += 8.4) LMK.put(sMat, ext([scaleR(ring, 0.94)], y, y + 0.72), fid);
      addCleanCrown(ring, H - 5.0, sMat, matRimCool, fid, 5.4, 0.94, 0.86);
    });
  }

  /* WISMA MULIA 1 (195 m) & 2 (128 m) — iconic warm cream granite & golden-bronze glass + circular crown ring! */
  for (const [id, H] of [['w484639237', 195], ['w484661246', 128]]) {
    addDet(id, ({ fid, cx, cz, ring }) => {
      LMK.put(matSkCream,   ext([scaleR(ring, 0.98)], -0.15, 18.0), fid);
      LMK.put(matGoldGlass, ext([scaleR(ring, 0.92)], 18.0, H - 8.0), fid);
      for (let y = 24.0; y <= H - 10.0; y += 7.4) LMK.put(matSkCream, ext([scaleR(ring, 0.945)], y, y + 1.15), fid);
      addCleanCrown(ring, H - 8.0, w1Champ, matRimWarm, fid, 8.2, 0.94, 0.85);
      LMK.put(w1Champ, cyl(cx, cz, H + 0.2, 5.2, 13.5, 14.5, 24), fid);
    });
  }

  /* PATRA JASA OFFICE TOWER (w484639235 — FIX OSM 11.4 m -> 80 m iconic white-ribbed modernist tower!) */
  addDet('w484639235', ({ fid, ring }) => {
    const H = 80;
    LMK.put(matSkWhite,    ext([scaleR(ring, 0.96)], -0.15, 14.0), fid);
    LMK.put(matAstraGlass, ext([scaleR(ring, 0.64)], 14.0, H - 4.0), fid);
    for (let y = 17.5; y <= H - 5.0; y += 4.0) LMK.put(matSkWhite, ext([scaleR(ring, 0.68)], y, y + 0.95), fid);
    addCleanCrown(ring, H - 4.0, matSkWhite, matRimWarm, fid, 4.4, 0.68, 0.60);
  });

  /* MENARA BANK MEGA TENDEAN (w120840850 — 80.5 m warm champagne-gold & dark bronze corporate HQ!) */
  addDet('w120840850', ({ fid, cx, cz, ring }) => {
    const H = 80.5;
    LMK.put(w1Bronze,     ext([scaleR(ring, 0.98)], -0.15, 12.0), fid);
    LMK.put(matGoldGlass, ext([scaleR(ring, 0.93)], 12.0, H - 4.0), fid);
    for (let y = 18.0; y <= H - 6.0; y += 6.2) LMK.put(w1Champ, ext([scaleR(ring, 0.95)], y, y + 0.72), fid);
    addCleanCrown(ring, H - 4.0, w1Champ, matRimWarm, fid, 4.8, 0.95, 0.86);
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.95), cx, cz, 0, -1, H - 1.5, 18, 4.6, logoBankMega, {
      backing: { mat: matSkDark, depth: 0.42, fid }, label: 'Menara Bank Mega',
    });
  });

  /* =========================================================================
     GATOT SUBROTO EAST PHOTO-VERIFIED CIVIC & INSTITUTIONAL CORRIDOR:
     1) KEMENTERIAN PERINDUSTRIAN RI (w483611797 — 94 m, 1:1 kemenperin.jpg)
     2) BALAI KARTINI (w120840864 — 18 m, 1:1 balai_kartini.jpg)
     3) SMESCO INDONESIA / SME TOWER (w484855155 — 56 m, 1:1 smesco_tower.jpg)
     4) KANTOR PUSAT BPJS KETENAGAKERJAAN (w122152070 — 52.5 m, halte_semanggi.jpg bg)
     ========================================================================= */
  {
    const matSmescoBlue = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x16559a, roughness: 0.30, metalness: 0.32 }), 'smsBlu', { scale: 0.32, wetK: 0.14 });
    const signKemenperin = mkOfficialLogoMat(ctx, null, {
      bg: '#efede6', wPx: 768, hPx: 144, dayGlow: 0.08, nightGain: 1.55,
      extraDraw: (c, W, H) => {
        c.fillStyle = '#1d2430'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '800 44px "Helvetica Neue", Arial, sans-serif';
        c.fillText('KEMENTERIAN PERINDUSTRIAN', W * 0.5, H * 0.52);
      },
    });
    const signKemenGear = mkOfficialLogoMat(ctx, null, {
      bg: '#efede6', wPx: 256, hPx: 256, dayGlow: 0.08, nightGain: 1.55,
      extraDraw: (c, W, H) => {
        c.strokeStyle = '#186e3c'; c.lineWidth = 22;
        c.beginPath(); c.arc(W * 0.5, H * 0.5, 76, 0, Math.PI * 2); c.stroke();
        c.fillStyle = '#9a1d28';
        c.beginPath(); c.arc(W * 0.5, H * 0.5, 42, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#f2c430';
        c.beginPath(); c.arc(W * 0.5, H * 0.5, 18, 0, Math.PI * 2); c.fill();
      },
    });
    const signBalaiKartini = mkOfficialLogoMat(ctx, null, {
      bg: '#1c2b44', wPx: 512, hPx: 120, dayGlow: 0.10, nightGain: 1.65,
      extraDraw: (c, W, H) => {
        c.strokeStyle = '#d4b468'; c.lineWidth = 5; c.strokeRect(8, 8, W - 16, H - 16);
        c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '800 54px Georgia, serif';
        c.fillText('BALAI KARTINI', W * 0.5, H * 0.54);
      },
    });
    const signSmesco = mkOfficialLogoMat(ctx, null, {
      bg: '#16559a', wPx: 512, hPx: 136, dayGlow: 0.12, nightGain: 1.75,
      extraDraw: (c, W, H) => {
        c.fillStyle = '#f2b824'; c.fillRect(0, H - 14, W, 14);
        c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '900 66px "Helvetica Neue", Arial, sans-serif';
        c.fillText('SME TOWER', W * 0.5, H * 0.45);
      },
    });
    const signUkmGallery = mkOfficialLogoMat(ctx, null, {
      bg: '#1c2430', wPx: 512, hPx: 120, dayGlow: 0.12, nightGain: 1.65,
      extraDraw: (c, W, H) => {
        c.fillStyle = '#f2c438'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '800 52px "Helvetica Neue", Arial, sans-serif';
        c.fillText('SMESCO · UKM GALLERY', W * 0.5, H * 0.52);
      },
    });
    const signBpjsTk = mkOfficialLogoMat(ctx, null, {
      bg: '#0c5288', wPx: 640, hPx: 128, dayGlow: 0.12, nightGain: 1.65,
      extraDraw: (c, W, H) => {
        c.fillStyle = '#38a448'; c.fillRect(0, 0, W, 16);
        c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '800 44px "Helvetica Neue", Arial, sans-serif';
        c.fillText('BPJS KETENAGAKERJAAN', W * 0.5, H * 0.58);
      },
    });

    /* 1) GEDUNG KEMENTERIAN PERINDUSTRIAN RI (w483611797 — 94 m, 1:1 kemenperin.jpg!) */
    addDet('w483611797', ({ fid, ring }) => {
      const H = 94.0;
      const rf = rectFrameOf(ring, [1, 1]); // +u along Gatot Subroto SE, -v faces NE onto Jl. Gatot Subroto!
      const L = Math.max(48, rf.L - 0.8), W = Math.max(40, rf.W - 0.8);
      /* Dark granite & recessed glass ceremonial ministry lobby base (y=-0.15..10.0 m) */
      LMK.put(matSkDark,     box(rf, 0, 0, -0.15, L - 0.6, 10.0, W - 0.6), fid);
      LMK.put(matAstraGlass, box(rf, 0, 0, 1.4, L - 1.2, 7.2, W - 1.2), fid);
      LMK.put(matSkWhite,    box(rf, 0, -(W * 0.5 + 3.0), 4.8, 22.0, 0.55, 7.2), fid); // entrance portico canopy
      /* Deep recessed dark-bronze glass tower core (y=10.0..88.5 m) */
      LMK.put(matAstraGlass, box(rf, 0, 0, 10.0, L - 2.4, H - 15.5, W - 2.4), fid);
      /* Bold Pure-White Square-Tiled Precast Vertical Fins & Horizontal Spandrels (1:1 kemenperin.jpg!) */
      addVerticalFins(rf, L - 0.4, W - 0.4, 10.0, H - 5.5, 13, 10, matSkWhite, fid, 0.85, 1.45);
      for (let y = 14.0; y <= H - 7.0; y += 3.9) {
        LMK.put(matSkWhite, box(rf, 0, 0, y, L - 1.5, 0.92, W - 1.5), fid);
      }
      /* Tall Solid White Side Service Core bearing the Green-Maroon Industrial Gear Emblem */
      LMK.put(matSkWhite, box(rf, -L * 0.44, 0, 10.0, 8.8, H - 9.0, W * 0.72), fid);
      /* Crisp 3D KEMENTERIAN PERINDUSTRIAN Hollow Parapet Crown (y=88.5..94.6 m, recessed roof 91.8..93.0 m!) */
      putHollowBoxParapet(rf, H - 5.8, 6.4, L + 0.4, W + 0.4, 1.85, matSkWhite, fid);
      LMK.put(matSkRoof, box(rf, 0, 0, H - 2.2, L - 3.6, 1.2, W - 3.6), fid);
      mountLogoOnFrame(ctx, rf, 0, -(W * 0.5 + 0.35), H - 2.6, 36.0, 4.6, Math.PI, signKemenperin, { mat: matSkWhite, depth: 0.24, fid });
      mountLogoOnFrame(ctx, rf, 0, +(W * 0.5 + 0.35), H - 2.6, 36.0, 4.6, 0,       signKemenperin, { mat: matSkWhite, depth: 0.24, fid });
      mountLogoOnFrame(ctx, rf, -L * 0.5 - 0.35, 0, H - 16.0, 9.6, 9.6, -Math.PI * 0.5, signKemenGear, { mat: matSkWhite, depth: 0.22, fid });
    });

    /* 2) BALAI KARTINI (w120840864 — 18 m, 1:1 balai_kartini.jpg: Classical-Modernist White Convention Pavilion!) */
    addDet('w120840864', ({ fid, ring }) => {
      const H = 15.6;
      const rf = rectFrameOf(ring, [1, 1]);
      const L = Math.max(70, rf.L - 1.2), W = Math.max(66, rf.W - 1.2);
      /* Crisp White Classical Base Plinth + Recessed Fluted-Louver Window Bays */
      LMK.put(matSkWhite,    ext([safeInset(ring, 0.15)], -0.15, 3.2), fid);
      LMK.put(matAstraGlass, ext([safeInset(ring, 1.35)], 3.2, H - 2.0), fid);
      /* White Classical Fluted Pilasters + Dentil Cornice Frieze (balai_kartini.jpg!) */
      addVerticalFins(rf, L - 0.8, W - 0.8, 3.0, H - 1.8, 15, 13, matSkWhite, fid, 1.15, 1.35);
      LMK.put(matSkWhite,    hollowParapet(ring, H - 2.0, H + 0.65, 0.0, 1.85), fid);
      LMK.put(matRimWarm,    hollowParapet(ring, H - 2.28, H - 2.0, 0.02, 0.55), fid); // subtle classical warm uplighting band
      LMK.put(matSkRoof,     ext([safeInset(ring, 1.80)], H - 1.4, H - 0.55), fid);
      /* Pointed Pyramid Glass/White Roof Lantern over Main Ballroom + Classical Front Triangular Pediment! */
      const gPyr = new THREE.ConeGeometry(Math.min(L, W) * 0.34, 6.8, 4);
      gPyr.rotateY(rf.ry + Math.PI * 0.25);
      gPyr.translate(rf.cx, H + 3.6, rf.cz);
      LMK.put(matSkWhite, gPyr.index ? gPyr.toNonIndexed() : gPyr, fid);
      // Central front triangular pediment & porte-cochère facing NE onto Jl. Gatot Subroto (-v)
      const shPed = new THREE.Shape();
      shPed.moveTo(-16.0, 0); shPed.lineTo(16.0, 0); shPed.lineTo(0, 5.4); shPed.closePath();
      const gPed = new THREE.ExtrudeGeometry(shPed, { depth: 3.4, bevelEnabled: false });
      gPed.translate(0, H - 0.4, -(W * 0.5 + 1.2));
      gPed.rotateY(rf.ry);
      gPed.translate(rf.cx, 0, rf.cz);
      LMK.put(matSkWhite, gPed.index ? gPed.toNonIndexed() : gPed, fid);
      LMK.put(matSkSilver, box(rf, 0, -(W * 0.5 + 4.4), 5.2, 24.0, 0.55, 8.8), fid);
      mountLogoOnFrame(ctx, rf, 0, -(W * 0.5 + 1.35), H - 1.2, 18.0, 3.2, Math.PI, signBalaiKartini, { mat: matSkDark, depth: 0.24, fid });
    });

    /* 3) SMESCO INDONESIA / SME TOWER (w484855155 — 56 m, 1:1 smesco_tower.jpg: V-Wing Butterfly Tower + UKM Gallery Podium!) */
    addDet('w484855155', ({ fid, ring }) => {
      const H = 56.0;
      const rf = rectFrameOf(ring, [1, 0]);
      /* Broad 3-Story White & Sapphire Exhibition Podium following exact 61-vertex OSM polygon */
      LMK.put(matSkWhite,    ext([safeInset(ring, 0.20)], -0.15, 4.0), fid);
      LMK.put(matGamaGlass,  ext([safeInset(ring, 1.0)],  4.0, 12.0), fid);
      LMK.put(matSkWhite,    hollowParapet(ring, 11.6, 13.8, 0.0, 1.70), fid);
      LMK.put(matSmescoBlue, hollowParapet(ring, 13.8, 14.7, 0.0, 1.65), fid);
      LMK.put(matSkRoof,     ext([safeInset(ring, 1.65)], 12.6, 13.5), fid);
      /* Gold-Trimmed Pitched Glass Pediment 'UKM GALLERY' Entrance Podium facing North toward Jl. Gatot Subroto */
      LMK.put(matMoriGlass, box(rf, -14.0, -(rf.hW * 0.62), 0.0, 32.0, 12.6, 14.0), fid);
      LMK.put(w1Champ,      box(rf, -14.0, -(rf.hW * 0.62), 12.4, 34.0, 0.85, 15.2), fid);
      mountLogoOnFrame(ctx, rf, -14.0, -(rf.hW * 0.62 + 7.7), 10.6, 22.0, 3.4, Math.PI, signUkmGallery, { mat: matSkDark, depth: 0.26, fid });
      /* Iconic V-Wing / Butterfly SME Tower (y=14..56 m) opening onto Jl. Gatot Subroto around Sapphire Glass Atrium! */
      const fCent = frame(rf.cx - 12.0, rf.cz + 6.0, rf.ry);
      LMK.put(matGamaGlass, box(fCent, 0, 0, 14.0, 26.0, H - 15.5, 22.0), fid); // recessed sapphire central atrium
      for (const sd of [-1, 1]) {
        // Sweeping angled V-wings with crisp white horizontal tiled facade + sapphire-blue vertical corner fins!
        const [wx, wz] = fCent.P(sd * 19.5, -2.5);
        const fWing = frame(wx, wz, rf.ry + sd * 0.34);
        LMK.put(matSkWhite,    box(fWing, 0, 0, 14.0, 22.0, H - 14.0, 14.5), fid);
        LMK.put(matGamaGlass,  box(fWing, 0, 0, 17.5, 20.6, H - 21.0, 15.0), fid);
        for (let y = 20.5; y <= H - 4.5; y += 3.8) {
          LMK.put(matSkWhite, box(fWing, 0, 0, y, 22.4, 1.35, 15.2), fid);
        }
        LMK.put(matSmescoBlue, box(fWing, sd * 10.8, -7.2, 14.0, 1.4, H - 12.0, 1.6), fid);
      }
      /* Overhanging Horizontal-Slat White SME TOWER Crown Frame (smesco_tower.jpg top!) */
      LMK.put(matSkWhite,    box(fCent, 0, -4.5, H - 3.6, 62.0, 3.8, 22.0), fid);
      LMK.put(matSmescoBlue, box(fCent, 0, -4.5, H + 0.1, 63.0, 0.9, 23.0), fid);
      mountLogoOnFrame(ctx, fCent, 0, -15.7, H - 1.8, 24.0, 4.4, Math.PI, signSmesco, { mat: matSkDark, depth: 0.30, fid });
    });

    /* 4) KANTOR PUSAT BPJS KETENAGAKERJAAN (w122152070 — 52.5 m, halte_semanggi.jpg background!) */
    addDet('w122152070', ({ fid, ring }) => {
      const H = 52.5;
      const rf = rectFrameOf(ring, [1, 1]);
      const L = Math.max(30, rf.L - 0.8), W = Math.max(30, rf.W - 0.8);
      /* Light-Grey / White Horizontal Striped Ministry-Corporate Shaft split by Recessed Dark Central Glass Spine */
      LMK.put(matSkDark,     ext([safeInset(ring, 0.15)], -0.15, 6.2), fid);
      LMK.put(matSlateGlass, box(rf, 0, 0, 6.2, L - 1.2, H - 10.2, W - 1.2), fid);
      for (let y = 7.4; y <= H - 4.5; y += 3.8) {
        LMK.put(matSkSilver, box(rf, 0, 0, y, L, 1.45, W), fid);
      }
      // Deep recessed dark vertical center glass shaft splitting the facade (visible right behind Halte Semanggi!)
      LMK.put(matAstraGlass, box(rf, 0, 0, 6.2, 7.2, H - 8.0, W + 0.55), fid);
      LMK.put(matSkWhite,    box(rf, 0, 0, H - 4.0, L + 0.5, 4.2, W + 0.5), fid);
      /* Stepped Curved Silver-White Sail Crown (y=52.5..56.5 m) */
      LMK.put(matSkSilver,   box(rf, 0, 0, H + 0.2, L * 0.72, 2.2, W * 0.58), fid);
      LMK.put(matSkWhite,    box(rf, 0, 0, H + 2.4, L * 0.44, 2.0, W * 0.40), fid);
      mountLogoOnFrame(ctx, rf, 0, -(W * 0.5 + 0.38), H - 1.9, 22.0, 3.6, Math.PI, signBpjsTk, { mat: matSkDark, depth: 0.22, fid });
    });
  }
}
