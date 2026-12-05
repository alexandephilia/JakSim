import * as THREE from 'three';
import { mkOfficialLogoMat, mountLogoFlushOnRing, mountLogoOnFrame } from './official-logos.js';

/**
 * Jakarta Selatan Landmark Module C (Photo-Verified Architectural Overhaul):
 * - Portal Transisi MRT Sisingamangaraja & Masjid Agung Al-Azhar (w498482968)
 * - Kementerian PUPR (w519511030) & Sekretariat ASEAN 2019 Twin Towers + 40.5m Top Cantilever Skybridge (w519510982)
 * - Stasiun MRT ASEAN (w661773062) & Studio Lawang CSW Cakra Selaras Wahana + Halte CSW 1 (r16738416, w1225902150)
 * - Kejaksaan Agung RI Post-2022 Tri Krama Adhyaksa Complex: 22F Main Tower (w973041724), 11F Wing (w1295492663),
 *   Neoclassical Gedung Utama (w28715532), & Cylindrical Travertine Gedung Bundar Jampidsus (w227933877)
 * - M Bloc Space & Peruri Heritage Compound (w498427722, w659855773, w659855775, w659855777):
 *   1950s Jengki slanted V-pillars, pentagon-vent gables, LED marquee, red rooftop M logo, Wandelgang murals,
 *   concrete bata roster screens, & sawtooth-roof Live House
 * - Taman Literasi Martha Christina Tiahahu: sunken circular lotus pond, floating stone island, lit axial causeway,
 *   2-storey circular glass bookstore/cafe pavilion & 360-degree rooftop viewing deck
 * - Stasiun MRT Blok M BCA (w661773063), Plaza Blok M (w121870309, pale lilac-grey mosaic, ZERO floating roof!),
 *   Blok M Square (w516775426), Terminal Blok M Hub (w539176312), & Melawai Little Tokyo.
 */

export const BLOKM_CSW_MBLOC_CURATION = {
  r16738416:   { n: 'Simpang Temu CSW (Cakra Selaras Wahana)', h: 26, st: 2, t: 'transportation', own: true, note: 'Simpang Temu TOD 4-level karya Studio Lawang: cincin skybridge LED RGB (+6 m) di bawah MRT ASEAN (+11.5 m) & Halte CSW 1 Koridor 13 (+21.8 m).' },
  w1225902150: { n: 'Halte TransJakarta CSW 1 (Koridor 13)', h: 27, st: 2, t: 'transportation', own: true, note: 'Halte layang tertinggi di Jakarta (+21.8 m Koridor 13) beratap bertingkat putih-kaca melayang di atas jalur MRT Jakarta.' },
  w661773062:  { n: 'Stasiun MRT ASEAN', h: 20, st: 5, t: 'train_station', own: true, note: 'Stasiun layang open-bay MRT Jakarta beratap membran lengkung putih dengan jembatan kaca langsung ke Simpang Temu CSW.' },
  w122219250:  { n: 'Gardu Induk CSW (PLN GI Kebayoran)', h: 11, st: 2, t: 'industrial', own: true, note: 'Gardu induk tegangan tinggi PLN Kebayoran Baru tepat di sisi barat Stasiun MRT ASEAN.' },
  w966209526:  { n: 'Bank Mandiri Sisingamangaraja', h: 9.5, st: 2, t: 'bank', own: true, note: 'Kantor cabang Bank Mandiri koridor Sisingamangaraja Kebayoran Baru.' },
  w498427718:  { n: 'Paviliun Sudut Taman CSW Trunojoyo', h: 7.5, st: 1, t: 'commercial', own: true, note: 'Deretan ruko & kafe sudut Jl. Trunojoyo tepat di tenggara Simpang Temu CSW.' },
  w498427720:  { n: 'Perkantoran Jl. Trunojoyo Kebayoran Baru', h: 11, st: 2, t: 'office', own: true, note: 'Gedung kantor modern-tropis koridor Jl. Trunojoyo.' },
  w528308086:  { n: 'Gedung Perkantoran Hang Tuah · Sisingamangaraja', h: 14, st: 2, t: 'office', own: true, note: 'Gedung kantor bergaya modernis Kebayoran Baru di barat Stasiun MRT ASEAN.' },
  w528308088:  { n: 'Kantor Komersial Sisingamangaraja Barat', h: 11, st: 2, t: 'office', own: true, note: 'Bangunan komersial modern berlapis travertin & kaca di koridor Jl. Sisingamangaraja.' },
  w528308090:  { n: 'Wisma Hang Tuah Kebayoran Baru', h: 14, st: 2, t: 'office', own: true, note: 'Gedung perkantoran 4 lantai di sisi Jl. Hang Tuah Raya.' },
  w528308092:  { n: 'Gedung Layanan Publik Sisingamangaraja', h: 11, st: 2, t: 'office', own: true, note: 'Bangunan modernis beratap pelana gelap di seberang Stasiun MRT ASEAN.' },
  w519510982:  { n: 'Sekretariat ASEAN (ASEAN Headquarters)', h: 64, st: 2, t: 'government', own: true, note: 'Kompleks menara kembar 16 lantai (2019) dengan podium 5 lantai & skybridge kantilever atas 40,5 m pemecah rekor MURI.' },
  w519511030:  { n: 'Kementerian Pekerjaan Umum (PUPR)', h: 63, st: 2, t: 'government', own: true, note: 'Menara kaca hijau 18 lantai berbungkus sirip brise-soleil putih horizontal di Jl. Pattimura.' },
  w973041724:  { n: 'Menara Utama Kejaksaan Agung RI (22 Lantai)', h: 77, st: 2, t: 'government', own: true, note: 'Gedung Utama baru 22 lantai hasil rekonstruksi Tri Krama Adhyaksa (2022) berlapis pilaster batu travertin, kaca zamrud, helipad & lambang Satya Adhi Wicaksana.' },
  w1295492663: { n: 'Sayap Utara Kejaksaan Agung RI (11 Lantai)', h: 38.5, st: 2, t: 'government', own: true, note: 'Sayap perkantoran 11 lantai terintegrasi kompleks baru Kejaksaan Agung RI.' },
  w28715532:   { n: 'Podium Utama & Portiko Seremonial Kejaksaan Agung RI (7 Lantai)', h: 24.5, st: 2, t: 'government', own: true, note: 'Sayap timur 7 lantai & portiko agung 8 kolom neoklasik-modern Tri Krama Adhyaksa lengkap lambang resmi Satya Adhi Wicaksana.' },
  w227933877:  { n: 'Gedung Bundar Jampidsus Kejagung', h: 24.5, st: 1, t: 'government', own: true, note: 'Rotunda silinder 7 lantai berfasad rusuk travertin & kaca vertikal modern markas Jampidsus.' },
  w517849461:  { n: 'Masjid Baitul Adli Kejaksaan Agung RI', h: 16, st: 1, t: 'mosque', own: true, note: 'Masjid modern-tropis berkubah zamrud-emas & menara ramping di Kompleks Kejaksaan Agung RI.' },
  w28715537:   { n: 'Gedung Parkir Bertingkat Kejaksaan Agung RI', h: 28, st: 2, t: 'parking', own: true, note: 'Struktur parkir bertingkat 8 lantai berkisi beton arsitektural di sisi barat Kejaksaan Agung RI.' },
  w498423499:  { n: 'Pusat Pemulihan Aset Kejaksaan Agung RI', h: 38, st: 2, t: 'government', own: true, note: 'Menara perkantoran Pusat Pemulihan Aset Kejaksaan Agung RI berfasad batu putih & sirip kaca.' },
  w28715530:   { n: 'Kantor Pengacara Negara (Jamdatun)', h: 19, st: 2, t: 'government', own: true, note: 'Gedung Jaksa Agung Muda Bidang Perdata dan Tata Usaha Negara di Jl. Sultan Hasanuddin.' },
  w202098822:  { n: 'Gedung Bareskrim Mabes POLRI', h: 56, st: 2, t: 'police', own: true, note: 'Menara 16 lantai Bareskrim Mabes POLRI Jl. Trunojoyo berstandar green building berlapis kaca biru & sirip putih.' },
  w202098823:  { n: 'Gedung Rupatama Mabes POLRI', h: 16, st: 1, t: 'police', own: true, note: 'Gedung Rupatama & pelataran upacara Markas Besar Kepolisian Negara RI Jl. Trunojoyo.' },
  w157356460:  { n: 'Kementerian Agraria dan Tata Ruang / BPN', h: 18, st: 2, t: 'government', own: true, note: 'Kompleks Kementerian ATR/BPN Jl. Sisingamangaraja No. 2 Kebayoran Baru.' },
  w157356462:  { n: 'Ditjen Tata Ruang Kementerian ATR/BPN', h: 28, st: 2, t: 'government', own: true, note: 'Menara perkantoran Ditjen Tata Ruang Kementerian ATR/BPN di koridor Sisingamangaraja.' },
  w157356463:  { n: 'Graha Telkom Sisingamangaraja', h: 30.4, st: 2, t: 'office', own: true, note: 'Gedung perkantoran Telkom Indonesia koridor Kebayoran Baru dengan aksen merah-putih korporat.' },
  w119546668:  { n: 'PLN Area Bulungan', h: 14, st: 2, t: 'office', own: true, note: 'Kantor pelayanan PLN Area Bulungan Kebayoran Baru berfasad kaca biru-kuning.' },
  w229647107:  { n: 'GOR Bulungan Jakarta Selatan', h: 14, st: 5, t: 'sports_centre', own: true, note: 'Gelanggang Olahraga Remaja Bulungan beratap lengkung bentang lebar di kawasan Blok M.' },
  w516775418:  { n: 'Pasaraya Grande Blok M', h: 28, st: 2, t: 'mall', own: true, note: 'Pusat perbelanjaan & budaya Nusantara legendaris Blok M berfasad travertin & skylight atrium.' },
  w498987384:  { n: 'Hotel Grandhika Iskandarsyah', h: 72, st: 2, t: 'hotel', own: true, note: 'Menara hotel bisnis modern 18 lantai di Jl. Iskandarsyah Raya dengan mahkota & kolam atap.' },
  w498482968:  { n: 'Masjid Agung Al-Azhar Kebayoran Baru', h: 28, st: 1, t: 'mosque', own: true, note: 'Masjid modernis Kebayoran Baru (1958) berkubah bawang runcing putih murni & menara ramping.' },
  w498427722:  { n: 'M Bloc Space (Ruko Jengki Peruri 1950-an)', h: 9.5, st: 1, t: 'commercial', own: true, note: 'Deretan rumah dinas Peruri gaya Jengki 1950-an berkolom V miring, kanopi media LED, & logo M merah atap.' },
  w659855777:  { n: 'M Bloc Space — Wandelgang & Amfiteater', h: 6.5, st: 1, t: 'commercial', own: true, note: 'Lorong pejalan kaki batu alam, dinding bata roster putih, mural warna-warni & panggung terbuka M Bloc.' },
  w659855773:  { n: 'M Bloc Space — Sayap Kreatif Utara', h: 9.5, st: 1, t: 'commercial', own: true, note: 'Deretan galeri kreatif, kedai kopi, roster beton & halaman komunitas M Bloc.' },
  w659855775:  { n: 'M Bloc Live House & Eks Gudang Peruri', h: 14, st: 5, t: 'commercial', own: true, note: 'Bekas gudang percetakan uang Peruri beratap gergaji (sawtooth skylight) & bata merah ekspos.' },
  w661773063:  { n: 'Stasiun MRT Blok M BCA', h: 19.5, st: 5, t: 'train_station', own: true, note: 'Stasiun layang 3 jalur MRT Jakarta beratap membran lengkung putih dengan jembatan langsung ke Plaza Blok M.' },
  w121870309:  { n: 'Plaza Blok M', h: 41.5, st: 2, t: 'mall', own: true, note: 'Mal ikonik Blok M berfasad mosaik abu-ungu pucat, sudut lengkung, atrium skylight & akses langsung MRT.' },
  w516775426:  { n: 'Blok M Square', h: 26.6, st: 1, t: 'mall', own: true, note: 'Pusat perbelanjaan & kuliner legendaris Blok M berfasad travertin hangat & skylight kubah kaca.' },
  w539176312:  { n: 'Blok M Hub & Terminal Blok M', h: 9.5, st: 5, t: 'transportation', own: true, note: 'Terminal bus TransJakarta 6 jalur peron beratap sawtooth baja & area transit terintegrasi Blok M.' },
};

export function initBlokmCswMbloc(ctx) {
  const { frame } = ctx.LK;
  const {
    LMK, WORLD_ANCHORS, addDet, addFeat, archGlassPBR, archSolidPBR, box, cyl, edges, ext,
    goldM, matAndesite, matTerra, mkArchSign,
    mkCanvasPBR, orient, patch, pts2, putArchSign, rep, spbuRed, stoneLM, w1PO, w1Pool, woodLM,
  } = ctx;
  const _addRealTree = (x, z, sp = 0) => {
    if (ctx.state && Array.isArray(ctx.state.TREEDATA)) {
      ctx.state.TREEDATA.push(Math.round(x * 2), Math.round(z * 2), sp, 0);
    }
  };
  const _addBush = (x, z, yaw = 0, sx = 1.35, sy = 0.85, sz = 1.25, col = [0.19, 0.52, 0.21]) => {
    if (!window.__EXTRA_SHRUBS) window.__EXTRA_SHRUBS = [];
    window.__EXTRA_SHRUBS.push([x, 0.20, z, yaw, sx, sy, sz, col[0], col[1], col[2]]);
  };
  const _addSeat = (fr, du, dv, y0, len = 2.2, faceDir = 1) => {
    const [bx, bz] = fr.P(du, dv);
    LMK.put(matAndesite, box(fr, du, dv, y0, len, 0.42, 0.54), -1);
    LMK.put(woodLM,      box(fr, du, dv, y0 + 0.42, len + 0.08, 0.08, 0.58), -1);
    if (WORLD_ANCHORS && WORLD_ANCHORS.seats) {
      WORLD_ANCHORS.seats.push({ x: bx, z: bz, dir: fr.a + (faceDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5), y: y0 + 0.48 });
    }
  };
  const scaleR = (rg, k) => {
    let sx = 0, sz = 0; for (const p of rg) { sx += p[0]; sz += p[1]; }
    sx /= rg.length; sz /= rg.length;
    return rg.map(p => [sx + (p[0] - sx) * k, sz + (p[1] - sz) * k]);
  };

  /* ---------- Material PBR khusus klaster CSW / M Bloc / Taman Literasi / Blok M ---------- */
  const matCswWhite = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xf0efea, roughness: 0.34, metalness: 0.16, side: THREE.DoubleSide }), 'cswWht2', { scale: 0.28, wetK: 0.18, floodK: 0.90 });
  const matCswAlum = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd8dce2, roughness: 0.28, metalness: 0.56, side: THREE.DoubleSide }), 'cswAlum', { scale: 0.30, wetK: 0.16 });
  const matCswSteel = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x38404a, roughness: 0.42, metalness: 0.68 }), 'cswStl2', { scale: 0.38, wetK: 0.18 });
  const matMrtBlue = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x0c4da2, roughness: 0.38, metalness: 0.24 }), 'mrtBlu2', { scale: 0.38, wetK: 0.18 });
  const matMrtCanopy = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xf4f5f2, roughness: 0.32, metalness: 0.14, side: THREE.DoubleSide }), 'mrtCan', { scale: 0.26, wetK: 0.15 });
  const matMrtGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1b4662, roughness: 0.06, metalness: 0.14, ...w1PO }), 'mrtGls2', { floorH: 3.8, bayW: 2.0, envBoost: 1.80, nightLit: 1.30 });
  const matCswLed = patch(new THREE.MeshStandardMaterial({ color: 0xfff5de, roughness: 0.18, emissive: 0xffd284, emissiveIntensity: 0.10 }), 'cswLed2', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.15, 0.95, 0.65) * (0.05 + 1.55 * uNight);');
  });
  /* Pita LED RGB ikonik Simpang Temu CSW (magenta-pink, coral-amber, hijau zamrud, cyan-violet di malam hari; aksen hangat elegan di siang hari!) */
  const matCswRgbLed = patch(new THREE.MeshStandardMaterial({ color: 0xf4ede4, roughness: 0.24, metalness: 0.16, side: THREE.DoubleSide }), 'cswRgbLed', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        vec2 _dC = vWPos.xz - vec2(-3221.0, 6222.0);
        float _ang = atan(_dC.y, _dC.x);
        float _ph = fract((_ang + 3.14159265) / 6.2831853 + vWPos.y * 0.018);
        vec3 _cMag = vec3(1.55, 0.14, 0.72);
        vec3 _cAmb = vec3(1.55, 0.62, 0.14);
        vec3 _cGrn = vec3(0.22, 1.40, 0.42);
        vec3 _cCyn = vec3(0.26, 0.44, 1.55);
        vec3 _rgb = _ph < 0.25 ? mix(_cMag, _cAmb, _ph * 4.0)
                  : _ph < 0.50 ? mix(_cAmb, _cGrn, (_ph - 0.25) * 4.0)
                  : _ph < 0.75 ? mix(_cGrn, _cCyn, (_ph - 0.50) * 4.0)
                  : mix(_cCyn, _cMag, (_ph - 0.75) * 4.0);
        float _nOn = smoothstep(0.06, 0.56, uNight);
        float _pulse = 0.92 + 0.08 * sin(_ang * 2.0 + uTime * 0.35);
        diffuseColor.rgb = mix(vec3(0.92, 0.62, 0.32), _rgb * 0.65, _nOn);
        totalEmissiveRadiance += mix(vec3(0.22, 0.13, 0.06), _rgb * 1.35 * _pulse, _nOn);
      }`);
  });
  const matCswRedTile = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xa6443e, roughness: 0.78, metalness: 0.02 }), 'cswRedTl', { scale: 0.44, wetK: 0.26 });
  const matPlnSkyBlue = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2682c4, roughness: 0.38, metalness: 0.14 }), 'plnSkyB', { scale: 0.34, wetK: 0.18 });
  const matChevronWht = patch(new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.62, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -5 }), 'k13Chv');
  const matK13Asph = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x353940, roughness: 0.84, metalness: 0.02 }), 'k13Asph', { scale: 0.45, wetK: 0.32 });
  const matAseanGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1c4a74, roughness: 0.06, metalness: 0.16, ...w1PO }), 'aseanGls2', { floorH: 3.6, bayW: 2.1, envBoost: 1.85, nightLit: 1.25 });
  const matPuprGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x195b54, roughness: 0.07, metalness: 0.16, ...w1PO }), 'puprGls', { floorH: 3.5, bayW: 2.0, envBoost: 1.80, nightLit: 1.22 });
  const matKejagWhite = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xeae5da, roughness: 0.46, metalness: 0.04 }), 'kejagWht2', { scale: 0.30, wetK: 0.22, floodK: 0.85 });
  const matKejagGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x193f46, roughness: 0.07, metalness: 0.16, ...w1PO }), 'kejagGls', { floorH: 3.5, bayW: 2.0, envBoost: 1.75, nightLit: 1.18 });
  const matBundarStone = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd4cec2, roughness: 0.50, metalness: 0.06 }), 'bundarSt', { scale: 0.34, wetK: 0.20 });
  /* Plaza Blok M pale cool lilac-grey mosaic tile (from real Wikimedia photo plaza_blokm.jpg!) */
  const matBlokMLilac = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd3d2df, roughness: 0.44, metalness: 0.08 }), 'blokmLilac', { scale: 0.24, wetK: 0.20 });
  const matRoofDark = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x52575e, roughness: 0.72, metalness: 0.12 }), 'blokmRfDk', { scale: 0.42, wetK: 0.24 });
  const matSqCream = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdfd4c0, roughness: 0.56, metalness: 0.04 }), 'blokmSqCr', { scale: 0.36, wetK: 0.22 });
  const matBrickRed = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x994432, roughness: 0.80, metalness: 0.02 }), 'mblocBrk2', { scale: 0.52, wetK: 0.28 });
  const matJengkiWhite = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xede7da, roughness: 0.62, metalness: 0.02 }), 'jengkiWh', { scale: 0.42, wetK: 0.24 });
  const matJengkiMint = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x89b3a2, roughness: 0.64, metalness: 0.02 }), 'jengkiMn2', { scale: 0.44, wetK: 0.24 });
  const matJengkiOchre = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd8a354, roughness: 0.64, metalness: 0.02 }), 'jengkiOc2', { scale: 0.44, wetK: 0.24 });
  const matJengkiRed = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc22b26, roughness: 0.42, metalness: 0.14 }), 'jengkiRed', { scale: 0.38, wetK: 0.18 });
  const matRoster = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe6e2d8, roughness: 0.74, metalness: 0.02 }), 'mblocRost', { scale: 0.48, wetK: 0.26 });
  const matMural = mkCanvasPBR(512, 128, 'mblocMural', (c, W, H) => {
    const cols = ['#e6553b', '#f2b838', '#2a8f7e', '#325a9b', '#d94d78', '#f0e6d2'];
    for (let i = 0; i < 12; i++) {
      c.fillStyle = cols[i % cols.length];
      c.fillRect((i / 12) * W, 0, W / 12 + 2, H);
      c.fillStyle = cols[(i + 2) % cols.length];
      c.beginPath(); c.arc(((i + 0.5) / 12) * W, H * 0.5, H * 0.30, 0, Math.PI * 2); c.fill();
    }
  }, { roughness: 0.76, metalness: 0.02 });
  const matMblocMedia = mkCanvasPBR(512, 64, 'mblocMedia', (c, W, H) => {
    const g = c.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, '#222631'); g.addColorStop(0.22, '#d84f34'); g.addColorStop(0.45, '#f4c24e');
    g.addColorStop(0.72, '#2d8b7b'); g.addColorStop(1, '#1d222b');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = '#ffffff'; c.font = '800 32px "Helvetica Neue", Arial, sans-serif';
    c.textBaseline = 'middle'; c.fillText('M BLOC SPACE  ·  CREATIVE HUB  ·  LIVE HOUSE', 24, H * 0.52);
  }, { roughness: 0.26, metalness: 0.10, emissive: 0xffe4b8, emissiveIntensity: 0.32 });
  const matMblocWarm = patch(new THREE.MeshStandardMaterial({ color: 0xffe2a4, roughness: 0.22, emissive: 0xffb347, emissiveIntensity: 0.14 }), 'mblocGlw2', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.75, 1.12, 0.42) * (0.08 + 1.65 * uNight);');
  });
  const matLitGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x264852, roughness: 0.06, metalness: 0.12, ...w1PO }), 'litGlass', { floorH: 3.6, bayW: 2.2, envBoost: 1.70, nightLit: 1.85 });
  const matPoolRefl = patch(new THREE.MeshStandardMaterial({ color: 0x1b6d7c, roughness: 0.05, metalness: 0.22 }), 'litPool2', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.18, 0.48, 0.56) * (0.04 + uNight * 0.55);');
  });
  const matTokyoLantern = patch(new THREE.MeshStandardMaterial({ color: 0xff5a42, roughness: 0.26, emissive: 0xff3b28, emissiveIntensity: 0.16 }), 'tokyoLnt2', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.85, 0.42, 0.22) * (0.10 + 1.75 * uNight);');
  });
  const matSkylight = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x4f7f9e, roughness: 0.08, metalness: 0.20 }), 'blokmSky', { floorH: 4, bayW: 3, envBoost: 1.9, nightLit: 0.65 });
  const matGrassPark = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b6e3c, roughness: 0.90, metalness: 0.0 }), 'litGrass', { scale: 0.42, wetK: 0.12 });

  /* ---------- Official Logos via official-logos.js (ZERO floating text boxes!) ---------- */
  const logoMrt = mkOfficialLogoMat(ctx, 'mrt-jakarta', { mode: 'fascia', bg: '#0c4da2', invertDarkToWhite: true, wPx: 512, hPx: 140, padX: 0.12, padY: 0.14 });
  const logoMrtBca = mkOfficialLogoMat(ctx, 'bca', { mode: 'badge-text', bg: '#0c4da2', fg: '#ffffff', title: 'BLOK M BCA', sub: 'STASIUN MRT JAKARTA', accent: '#38d0ff', invertDarkToWhite: true, badgeFrac: 0.26, wPx: 512, hPx: 140 });
  const logoTJ = mkOfficialLogoMat(ctx, 'transjakarta', { mode: 'fascia', bg: '#0d3e7c', accent: '#f2c12e', invertDarkToWhite: true, wPx: 512, hPx: 140, padX: 0.10, padY: 0.16 });
  const logoAsean = mkOfficialLogoMat(ctx, 'asean', { mode: 'badge-text', bg: '#13336e', fg: '#ffffff', title: 'ASEAN SECRETARIAT', sub: 'JAKARTA HEADQUARTERS', accent: '#f2c12e', badgeFrac: 0.24, wPx: 512, hPx: 140 });
  const logoPupr = mkOfficialLogoMat(ctx, 'pupr', { mode: 'badge-text', bg: '#183768', fg: '#ffffff', title: 'KEMENTERIAN PUPR', sub: 'REPUBLIK INDONESIA', accent: '#f4c531', badgeFrac: 0.20, wPx: 512, hPx: 140 });
  const logoKejagung = mkOfficialLogoMat(ctx, 'kejagung', { mode: 'badge-text', bg: '#163524', fg: '#f8f3e4', title: 'KEJAKSAAN AGUNG RI', sub: 'SATYA ADHI WICAKSANA', accent: '#e5bc48', badgeFrac: 0.24, wPx: 768, hPx: 192, nightGain: 1.75 });
  const logoKejagCrest = mkOfficialLogoMat(ctx, 'kejagung', { mode: 'cutout', wPx: 512, hPx: 512, nightGain: 1.55 });
  const logoTelkom = mkOfficialLogoMat(ctx, 'telkom', { mode: 'fascia', bg: '#ffffff', accent: '#d62228', wPx: 512, hPx: 160, padX: 0.12, padY: 0.14 });
  const logoPolri = mkOfficialLogoMat(ctx, 'garuda-pancasila', { mode: 'badge-text', bg: '#172844', fg: '#f6f4ec', title: 'MABES POLRI · BARESKRIM', sub: 'KEPOLISIAN NEGARA REPUBLIK INDONESIA', accent: '#d8b24c', badgeFrac: 0.20, wPx: 768, hPx: 176 });
  const logoAtr = mkOfficialLogoMat(ctx, 'garuda-pancasila', { mode: 'badge-text', bg: '#193b35', fg: '#f8f5ea', title: 'KEMENTERIAN ATR / BPN', sub: 'REPUBLIK INDONESIA', accent: '#e2b94b', badgeFrac: 0.20, wPx: 768, hPx: 176 });
  const logoMBloc = mkOfficialLogoMat(ctx, 'm-bloc', { mode: 'cutout', wPx: 512, hPx: 220, nightGain: 1.85 });
  const logoTamanLit = mkOfficialLogoMat(ctx, 'taman-literasi', { mode: 'fascia', bg: '#1a382e', accent: '#d8b46a', wPx: 512, hPx: 180, padX: 0.06, padY: 0.08 });
  const logoPlazaBlokM = mkOfficialLogoMat(ctx, 'plaza-blok-m', { mode: 'cutout', wPx: 512, hPx: 360, nightGain: 1.60 });
  const logoMatahari = mkOfficialLogoMat(ctx, 'matahari', { mode: 'fascia', bg: '#262930', invertDarkToWhite: true, wPx: 512, hPx: 200, padX: 0.10, padY: 0.12 });

  /* Helper: cincin cakram arsitektural melingkar tertutup (CSW tapered disc & Taman Literasi) */
  const taperedDiscRing = (cx, cz, rOutBot, rOutTop, rInBot, rInTop, yBot, yTop, segs = 56) => {
    const pos = [], idx = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      pos.push(
        cx + ca * rOutTop, yTop, cz + sa * rOutTop,
        cx + ca * rInTop,  yTop, cz + sa * rInTop,
        cx + ca * rOutBot, yBot, cz + sa * rOutBot,
        cx + ca * rInBot,  yBot, cz + sa * rInBot,
      );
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

  /* Helper: atap membran lengkung melintang stasiun MRT Jakarta (persis foto plaza_blokm.jpg & mrt_asean.jpg!) */
  const curvedCanopyRoof = (fr, L, W, yEave, rise, segs = 12) => {
    const pos = [], idx = [];
    const hL = L * 0.5, thick = 0.45;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, v = (t - 0.5) * W;
      const arc = Math.sin(t * Math.PI);
      const yT = yEave + rise * arc;
      const yB = yT - thick;
      const [x0, z0] = fr.P(-hL, v), [x1, z1] = fr.P(hL, v);
      pos.push(x0, yT, z0, x1, yT, z1, x0, yB, z0, x1, yB, z1);
    }
    for (let i = 0; i < segs; i++) {
      const a = i * 4, b = (i + 1) * 4;
      idx.push(a, a + 1, b + 1, a, b + 1, b);
      idx.push(a + 2, b + 3, a + 3, a + 2, b + 2, b + 3);
      idx.push(a, b, b + 2, a, b + 2, a + 2);
      idx.push(a + 1, a + 3, b + 3, a + 1, b + 3, b + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g.toNonIndexed();
  };

  /* Helper: atap pelana segitiga (gable) dengan normal mengarah tepat ke atas (+Y) untuk rumah dinas Jengki M Bloc! */
  const gableRoof = (fr, du, dv, yBase, len, wid, rise) => {
    const hL = len * 0.5, hW = wid * 0.5;
    const [ax, az] = fr.P(du - hL, dv - hW), [bx, bz] = fr.P(du + hL, dv - hW);
    const [cx2, cz2] = fr.P(du + hL, dv + hW), [dx, dz] = fr.P(du - hL, dv + hW);
    const [rx0, rz0] = fr.P(du - hL, dv), [rx1, rz1] = fr.P(du + hL, dv);
    const yR = yBase + rise;
    const P = [];
    const pushUp = (p0, p1, p2) => {
      const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
      const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
      const ny = uz * vx - ux * vz;
      if (ny >= 0) P.push(...p0, ...p1, ...p2);
      else         P.push(...p0, ...p2, ...p1);
    };
    const qUp = (a, b, c, d) => { pushUp(a, b, c); pushUp(a, c, d); };
    qUp([ax, yBase, az], [bx, yBase, bz], [rx1, yR, rz1], [rx0, yR, rz0]);
    qUp([cx2, yBase, cz2], [dx, yBase, dz], [rx0, yR, rz0], [rx1, yR, rz1]);
    P.push(dx, yBase, dz, ax, yBase, az, rx0, yR, rz0, bx, yBase, bz, cx2, yBase, cz2, rx1, yR, rz1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.computeVertexNormals();
    return g;
  };
  /* Helper: dinding/parapet keliling poligon (100% aman untuk poligon cekung L/U/H — NOL bug atap terisi kuning solid!) */
  const ringWallBand = (ring, y0, y1, thick = 0.85, shiftIn = 0.5) => {
    const P = [];
    let sA = 0;
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length];
      sA += p[0] * q[1] - q[0] * p[1];
    }
    const sgn = sA >= 0 ? 1 : -1; /* inward normal = sgn * (-dz/L, dx/L) */
    const h = Math.max(0.05, y1 - y0), ym = (y0 + y1) * 0.5;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      if (L < 0.25) continue;
      const inX = sgn * (-dz / L), inZ = sgn * (dx / L);
      const mx = (a[0] + b[0]) * 0.5 + inX * (thick * shiftIn);
      const mz = (a[1] + b[1]) * 0.5 + inZ * (thick * shiftIn);
      const ang = Math.atan2(-dz, dx);
      const g = new THREE.BoxGeometry(L + thick * 0.85, h, thick);
      g.rotateY(ang);
      g.translate(mx, ym, mz);
      const ng = g.index ? g.toNonIndexed() : g;
      const pa = ng.attributes.position.array;
      for (let k = 0; k < pa.length; k++) P.push(pa[k]);
      g.dispose();
      if (ng !== g) ng.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    out.computeVertexNormals();
    return out;
  };
  const hollowRim = (ring, y0, y1, oSc = 0.97, iSc = 0.92) => {
    const thick = Math.max(0.55, Math.min(2.1, Math.abs(oSc - iSc) * 20));
    return ringWallBand(ring, y0, y1, thick, 0.5);
  };

  /* =========================================================================
     1) PORTAL TRANSISI TEROWONGAN MRT SISINGAMANGARAJA (-3216.5, 5506..5614)
        1:1 CP103 Cut-and-Cover Tunnel Portal & Transition U-Trough (lebar tepat 10.0m:
        x in [-3221.5 .. -3211.5], jarak aman >=1.95m dari kedua busway Koridor 1 & ZERO tabrak jalan!):
        - Ruang terowongan kembar gelap gulita (z=5506..5536) + dinding pemisah tengah + lampu darurat
        - Gedung ventilasi ber-louver gelap + kanopi portal putih khas MRT Jakarta + pita biru-hijau & logo resmi
        - 5 balok peredam silau & akustik (sun-baffle ribs) di mulut terowongan (z=5541..5557)
        - Dinding beton precast U-trough menanjak mulus mengikuti yOfZ(z) hingga menyatu ke U-girder layang (z=5614),
          pilaster sambungan muai, median tengah rel, chevron kuning-hitam, & planter semak hijau tepi luar!
     ========================================================================= */
  {
    const px = -3216.5, pz = 5534;
    const fid = addFeat('m', { id: 'jaksel_mrt_portal', n: 'Portal Transisi Terowongan MRT Jakarta Sisingamangaraja', t: 'infrastructure', h: 7.5 }, [px, pz], 12);
    const fr = frame(px, pz, Math.PI * 0.5); // +u = South (+z), +v = West (-x), -v = East (+x)
    const matTunnelVoid = patch(new THREE.MeshStandardMaterial({ color: 0x05070b, roughness: 0.96, metalness: 0.02 }), 'mrtTunVd');
    const matMrtGreen   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1d9b4e, roughness: 0.36, metalness: 0.18 }), 'mrtGrnP', { scale: 0.36, wetK: 0.16 });
    const matPrecastCon = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xbcbab3, roughness: 0.72, metalness: 0.05 }), 'mrtPreC', { scale: 0.42, wetK: 0.24 });
    const matPrecastDk  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x767a80, roughness: 0.78, metalness: 0.08 }), 'mrtPreD', { scale: 0.44, wetK: 0.24 });
    const matHazYel     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe8b920, roughness: 0.44, metalness: 0.10 }), 'mrtHazY', { scale: 0.40, wetK: 0.16 });
    const logoMrtPortal = mkOfficialLogoMat(ctx, 'mrt-jakarta', { mode: 'fascia', bg: '#0c3f84', accent: '#28a952', invertDarkToWhite: true, wPx: 512, hPx: 140, padX: 0.08, padY: 0.14 });

    const yOfMrtZ = z => {
      const t = Math.max(0, Math.min(1, (z - 5534) / 196));
      return 0.25 + (11.5 - 0.25) * (t * t * (3 - 2 * t));
    };

    /* 1A) Gedung Kepala Terowongan & Ventilasi (u = -28 .. +2 => z = 5506 .. 5536, lebar total 10.0 m -> x in [-3221.5 .. -3211.5])
           Bagian dalam kosong berongga gelap gulita agar kereta Ratangga benar-benar keluar-masuk dari mulut terowongan! */
    /* Dinding tutup belakang utara (z=5506..5508) & ruang gelap interior */
    LMK.put(matTunnelVoid, box(fr, -27.2, 0, -0.10, 1.6, 5.75, 9.4), fid);
    LMK.put(matTunnelVoid, box(fr, -13.0, 0, 0.08, 28.0, 0.26, 9.2), fid);   // lantai beton gelap dalam terowongan
    LMK.put(matTunnelVoid, box(fr, -13.0, 0, 5.20, 28.0, 0.45, 9.4), fid);   // plafon gelap dalam terowongan
    LMK.put(matTunnelVoid, box(fr, -12.0, 0, 0.15, 25.0, 5.15, 0.78), fid);  // dinding pemisah tengah twin-bore (di x=-3216.5)
    for (const sd of [-1, 1]) {
      /* Dinding samping terowongan & gedung ventilasi */
      LMK.put(matPrecastDk,  box(fr, -13.5, sd * 4.78, -0.15, 29.0, 6.25, 0.48), fid);
      LMK.put(matTunnelVoid, box(fr, -13.5, sd * 4.42, 0.15, 27.6, 5.10, 0.26), fid);
      /* Sirip louver ventilasi arsitektural di sisi luar gedung portal */
      for (let uL = -25.0; uL <= -3.0; uL += 3.2) {
        LMK.put(matCswSteel, box(fr, uL, sd * 5.04, 1.4, 2.2, 3.8, 0.12), fid);
      }
      /* Lampu darurat LED hangat tersembunyi di bibir dinding dalam terowongan */
      LMK.put(matCswLed, box(fr, -3.5, sd * 4.24, 3.55, 8.5, 0.16, 0.10), fid);
    }
    /* Atap datar gedung ventilasi + kisi unit exhaust blower terowongan */
    LMK.put(matRoofDark,  box(fr, -14.2, 0, 5.65, 27.6, 0.65, 10.05), fid);
    LMK.put(matPrecastCon, box(fr, -14.2, 0, 6.25, 27.6, 0.35, 10.15), fid);
    for (const uEx of [-22.5, -16.5, -10.5]) {
      LMK.put(matCswSteel, box(fr, uEx, 0, 6.55, 4.2, 0.85, 6.8), fid);
      LMK.put(matCswAlum,  box(fr, uEx, 0, 7.38, 4.4, 0.16, 7.0), fid);
    }

    /* 1B) Kanopi Mulut Portal Ikonik MRT Jakarta (u = +0.5 .. +5.6 => z = 5534.5 .. 5539.6, terbuka penuh di bawah y=5.35 m!) */
    LMK.put(matCswWhite, box(fr, 2.8, 0, 5.38, 5.4, 1.38, 10.32), fid);
    LMK.put(matMrtBlue,  box(fr, 5.48, 0, 5.62, 0.32, 0.92, 10.36), fid);
    LMK.put(matMrtGreen, box(fr, 5.52, 0, 5.36, 0.36, 0.28, 10.36), fid);
    for (const sd of [-1, 1]) {
      /* Pilar kaki gerbang portal beton putih presisi */
      LMK.put(matCswWhite, box(fr, 2.8, sd * 4.78, -0.15, 5.2, 5.65, 0.68), fid);
      LMK.put(matHazYel,   box(fr, 5.45, sd * 4.78, 0.40, 0.16, 1.65, 0.56), fid);
    }
    /* Logo resmi MRT Jakarta menghadap selatan (+u) tepat di atas mulut terowongan */
    mountLogoOnFrame(ctx, fr, 5.72, 0, 6.08, 6.8, 1.15, Math.PI * 0.5, logoMrtPortal, { mat: matMrtBlue, depth: 0.18, fid });

    /* 1C) 5 Balok Peredam Silau & Akustik Transisi Cahaya (Sun-Baffle Concrete Portal Ribs: z = 5541.5 .. 5557.5) */
    for (const zRib of [5541.5, 5545.5, 5549.5, 5553.5, 5557.5]) {
      const uRib = zRib - pz;
      const yDeck = yOfMrtZ(zRib);
      const yRibBot = Math.max(5.55, yDeck + 5.15);
      LMK.put(matPrecastCon, box(fr, uRib, 0, yRibBot, 0.85, 0.72, 9.95), fid);
      for (const sd of [-1, 1]) {
        LMK.put(matPrecastCon, box(fr, uRib, sd * 4.78, yDeck + 1.25, 0.85, yRibBot - (yDeck + 1.25) + 0.3, 0.56), fid);
      }
    }

    /* 1D) U-Trough Dinding Penahan Beton Precast & Trackbed Transisi Menanjak Mulus (z = 5536 .. 5614 -> nyambung 0mm ke U-Girder z=5610!) */
    const nSeg = 10, zT0 = 5536.0, zT1 = 5614.0, dZ = (zT1 - zT0) / nSeg;
    for (let i = 0; i < nSeg; i++) {
      const za = zT0 + i * dZ, zb = za + dZ, zm = (za + zb) * 0.5, um = zm - pz;
      const ym = yOfMrtZ(zm);
      const wallTop = ym + 1.28;
      /* Fondasi dek beton penahan tanah + slab jalur rel gelap */
      LMK.put(matPrecastDk, box(fr, um, 0, -0.15, dZ + 0.18, ym + 0.36, 9.96), fid);
      LMK.put(matK13Asph,   box(fr, um, 0, ym + 0.16, dZ + 0.14, 0.12, 9.10), fid);
      /* Pemisah rendah tengah antara rel Selatan (-3219.5) & rel Utara (-3213.5) */
      LMK.put(matPrecastCon, box(fr, um, 0, ym + 0.24, dZ + 0.10, 0.44, 0.42), fid);
      for (const sd of [-1, 1]) {
        /* Dinding parapet akustik beton precast di x=-3221.30 & x=-3211.70 (total luar 10.0m, 100% bebas busway!) */
        LMK.put(matPrecastCon, box(fr, um, sd * 4.78, -0.15, dZ + 0.16, wallTop + 0.15, 0.44), fid);
        LMK.put(matCswWhite,   box(fr, um, sd * 4.78, wallTop - 0.04, dZ + 0.18, 0.18, 0.50), fid);
        /* Pilaster sambungan muai tiap 7.8 m */
        LMK.put(matPrecastDk,  box(fr, za - pz, sd * 4.98, -0.15, 0.28, wallTop + 0.05, 0.18), fid);
      }
      /* Semak hijau tropis rapat memeluk dasar luar dinding transisi (persis foto mrtsis_2.jpg!) */
      if (i >= 1) {
        for (const sd of [-1, 1]) {
          const [bx, bz] = fr.P(um, sd * 5.26);
          _addBush(bx, bz, Math.PI * 0.5, 3.4, 0.72, 0.62, [0.16, 0.48, 0.19]);
        }
      }
    }
    /* Hidung pengaman kuning-hitam di ujung selatan U-trough */
    LMK.put(matHazYel, box(fr, 5539.5 - pz, 0, 0.25, 0.55, 1.35, 0.62), fid);
  }

  /* =========================================================================
     2) MASJID AGUNG AL-AZHAR KEBAYORAN BARU (w498482968)
     ========================================================================= */
  addDet('w498482968', ({ fid, cx, cz, f, o }) => {
    const L = Math.min(72, Math.max(52, o.L * 0.78)), W = Math.min(58, Math.max(44, o.W * 0.78));
    /* Podium marmer putih bertangga + serambi kolonnade lengkung + ruang salat utama putih murni */
    LMK.put(stoneLM,       box(f, 0, 0, 0, L + 8, 1.2, W + 8), fid);
    LMK.put(matKejagWhite, box(f, 0, 0, 1.2, L, 11.2, W), fid);
    LMK.put(matKejagWhite, box(f, 0, 0, 12.2, L + 2.6, 1.0, W + 2.6), fid);
    /* Kisi lengkung & jendela hijau-biru gelap di sekeliling ruang salat */
    LMK.put(matMrtGlass,   box(f, 0, 0, 2.8, L + 0.4, 6.2, W * 0.68), fid);
    LMK.put(matMrtGlass,   box(f, 0, 0, 2.8, L * 0.68, 6.2, W + 0.4), fid);
    for (let u = -L * 0.44; u <= L * 0.44; u += 6.5) {
      for (const sd of [-1, 1]) LMK.put(matCswWhite, box(f, u, sd * (W * 0.5 + 0.3), 1.2, 0.85, 11.0, 0.9), fid);
    }
    /* Tambur oktagonal putih + kubah bawang runcing khas Al-Azhar 1958 + mastaka emas */
    LMK.put(matCswWhite, cyl(cx, cz, 13.0, 3.6, 16.5, 15.8, 16), fid);
    LMK.put(matMrtGlass, cyl(cx, cz, 13.8, 1.8, 16.7, 16.3, 16), fid);
    LMK.put(matCswWhite, new THREE.SphereGeometry(15.4, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.54).scale(1, 1.15, 1).translate(cx, 16.2, cz), fid);
    LMK.put(goldM,       cyl(cx, cz, 33.6, 4.8, 0.42, 0.08, 10), fid);
    /* Menara ramping putih 48 m di sisi Jl. Sisingamangaraja */
    const [mx, mz] = f.P(-L * 0.44, -W * 0.44);
    LMK.put(matCswWhite,  cyl(mx, mz, 0, 42, 2.7, 1.95, 12), fid);
    LMK.put(matCswWhite,  cyl(mx, mz, 34, 1.5, 3.8, 3.3, 12), fid);
    LMK.put(matMblocWarm, cyl(mx, mz, 35.6, 0.55, 3.4, 3.4, 12), fid);
    LMK.put(matCswWhite,  new THREE.SphereGeometry(2.2, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(1, 1.2, 1).translate(mx, 42.0, mz), fid);
    LMK.put(goldM,        cyl(mx, mz, 44.6, 3.2, 0.22, 0.05, 8), fid);
  });

  /* =========================================================================
     3) KEMENTERIAN PUPR (w519511030 — 18F curved green-glass + white horizontal fins!)
     ========================================================================= */
  addDet('w519511030', ({ fid, cx, cz, ring, f, o }) => {
    const H = 63;
    const podRing = scaleR(ring, 0.98), shaftRing = scaleR(ring, 0.88);
    LMK.put(matKejagWhite, ext([podRing], 0, 12.0), fid);
    LMK.put(matPuprGlass,  ext([shaftRing], 12.0, H - 3.5), fid);
    /* Sirip brise-soleil putih horizontal rapat tiap lantai khas menara utama Kementerian PUPR */
    for (let y = 14.5; y <= H - 3.5; y += 3.5) {
      LMK.put(matCswWhite, ext([scaleR(ring, 0.91)], y, y + 0.55), fid);
    }
    LMK.put(matCswWhite, ext([scaleR(ring, 0.92)], H - 3.5, H), fid);
    LMK.put(matRoofDark, ext([scaleR(ring, 0.78)], H, H + 2.8), fid);
    mountLogoFlushOnRing(ctx, podRing, cx, cz, -1, 0, 9.2, 16, 4.2, logoPupr, {
      backing: { mat: matCswSteel, depth: 0.40, fid }, label: 'Kementerian PUPR',
    });
  });

  /* =========================================================================
     4) STASIUN MRT ASEAN (w661773062 — 100% OPEN-BAY!) + SIMPANG TEMU CSW
        4-LEVEL REALISTIC ARCHITECTURE (r16738416 + w1225902150):
        - Level 0 (y=0.0): Simpang 4 terbuka + trotoar merah bata CSW + Halte CSW 2 (Koridor 1)
        - Level 1 (y=5.6..8.64 m): Cincin skybridge melayang Studio Lawang dari poligon OSM ASLI
          dengan pita LED RGB ikonik & downlight bundar — 1.46 m BERSIH DI BAWAH rel MRT (+11.5 m)!
        - Level 1-3 Sayap Eskalator & Atrium Melengkung di sisi TIMUR & BARAT (30 m di luar rel MRT!)
        - Level 2 (y=11.5 m): Viaduk & Stasiun MRT ASEAN terbuka bebas (NOL kereta menembus gedung!)
        - Level 3 (y=21.8..26.8 m): Jalan Layang Koridor 13 + Halte CSW 1 atap bertingkat + chevron!
     ========================================================================= */
  addDet('w661773062', ({ fid, f, o }) => {
    /* STASIUN MRT ASEAN — 100% OPEN-BAY (NOL dinding kaca memotong rel MRT!) */
    const L = Math.max(146, Math.min(166, o.L));
    const trackClearHalf = 5.4; /* 10.8 m koridor rel terbuka penuh untuk 2 jalur MRT Ratangga! */
    const platW = 4.6, platV = trackClearHalf + platW * 0.5;
    const totalW = (trackClearHalf + platW + 0.8) * 2; /* ~21.6 m */
    /* 1) Kolom portal beton kangkang menapak di trotoar kiri-kanan Jl. Sisingamangaraja (bebas jalan raya!) */
    for (let u = -L * 0.44; u <= L * 0.44; u += 16) {
      for (const sd of [-1, 1]) {
        LMK.put(matCswWhite, box(f, u, sd * 8.4, -0.15, 1.65, 6.8, 1.45), fid);
      }
      LMK.put(matCswWhite, box(f, u, 0, 5.85, 1.45, 1.15, 18.2), fid);
    }
    /* 2) Concourse tiket menggantung BERSIH DI BAWAH rel MRT (y = 6.2 .. 9.6 m, di bawah soffit U-girder 10.0 m!) */
    LMK.put(matCswWhite, box(f, 0, 0, 6.20, L * 0.86, 0.55, totalW - 2.4), fid);
    LMK.put(matMrtGlass, box(f, 0, 0, 6.75, L * 0.84, 2.75, totalW - 3.2), fid);
    LMK.put(matCswAlum,  box(f, 0, 0, 9.50, L * 0.90, 0.48, totalW - 1.4), fid);
    /* 3) Peron kembar kiri-kanan (y = 11.35..12.55 m) + PSD kaca + dinding kisi aluminium luar — UJUNG UTARA & SELATAN 100% TERBUKA! */
    for (const sd of [-1, 1]) {
      LMK.put(matCswWhite, box(f, 0, sd * platV, 11.20, L * 0.94, 1.35, platW), fid);
      /* Platform Screen Doors (PSD) kaca pembatas peron menghadap rel */
      LMK.put(matMrtGlass, box(f, 0, sd * (trackClearHalf + 0.28), 12.55, L * 0.88, 2.05, 0.16), fid);
      LMK.put(matCswAlum,  box(f, 0, sd * (trackClearHalf + 0.28), 14.55, L * 0.88, 0.18, 0.22), fid);
      /* Dinding samping kisi kaca & fasad luar stasiun (hanya di tepi luar, bukan di tengah rel!) */
      LMK.put(matMrtGlass, box(f, 0, sd * (totalW * 0.5 - 0.55), 11.40, L * 0.92, 5.65, 0.32), fid);
      LMK.put(matMrtBlue,  box(f, 0, sd * (totalW * 0.5 - 0.15), 16.85, L * 0.96, 1.05, 0.58), fid);
      /* Garis lampu interior hangat menyusuri langit-langit peron (tampak bercahaya dari ujung portal terbuka seperti foto #5 & #6!) */
      LMK.put(matCswLed,   box(f, 0, sd * (platV - 0.4), 17.55, L * 0.90, 0.18, 0.95), fid);
      for (let u = -L * 0.45; u <= L * 0.45; u += 12) {
        LMK.put(matCswAlum, box(f, u, sd * (totalW * 0.5 - 0.38), 11.20, 0.42, 6.65, 0.48), fid);
      }
    }
    /* 4) Atap cangkang membran lengkung putih terang khas MRT Jakarta (y = 17.85 .. 20.8 m) + rusuk baja melengkung */
    LMK.put(matMrtCanopy, curvedCanopyRoof(f, L * 0.98, totalW + 2.8, 17.85, 2.95, 14), fid);
    for (let u = -L * 0.46; u <= L * 0.46; u += 11) {
      LMK.put(matCswAlum, box(f, u, 0, 17.65, 0.36, 0.42, totalW + 2.2), fid);
    }
    /* Logo resmi MRT Jakarta menempel rapat di fascia barat & timur */
    mountLogoOnFrame(ctx, f, 0, -(totalW * 0.5 + 0.34), 17.35, 15.0, 3.8, Math.PI, logoMrt, { mat: matMrtBlue, depth: 0.40, fid, label: 'MRT ASEAN West' });
    mountLogoOnFrame(ctx, f, 0, +(totalW * 0.5 + 0.34), 17.35, 15.0, 3.8, 0,       logoMrt, { mat: matMrtBlue, depth: 0.40, fid, label: 'MRT ASEAN East' });
  });

  addDet('r16738416', ({ r, fid }) => {
    /* =======================================================================
       SIMPANG TEMU CSW (CAKRA SELARAS WAHANA — REWORK 1:1 FOTO AERIAL ASLI!)
       Pusat simpang sejati: (-3221.0, 6222.0)
       - Level 0 (y=0.0): 4 sudut trotoar bata merah CSW + bollard + Halte CSW 2 (Koridor 1)
       - Level 1 (y=5.65..8.64 m): Cincin skybridge melayang Studio Lawang dari poligon OSM ASLI
         (ring 0 + inner hole ring 1) + kanopi putih downlight bundar + pita LED RGB!
         Celah bersih 1.46 m DI BAWAH viaduk MRT Jakarta (+11.5 m -> NOL tabrak kereta!)
       - Level 1-3: Sayap Atrium & Eskalator bertingkat melengkung di TIMUR & BARAT
         (30+ m di luar jalur MRT!), naik mulus ke Halte CSW 1 Koridor 13 (+21.8 m)!
       ======================================================================= */
    const ix = -3221.0, iz = 6222.0;
    const cswRings = orient(r.r.map(pts2));

    /* 1) LEVEL 0: 4 Apron Trotoar Bata Merah Melengkung Khas CSW (rapi di dalam sudut trotoar, NOL tumpah ke rumput taman!) + Bollard + Halte CSW 2 */
    for (const [ax, az] of [
      [-3247, 6197], /* NW corner apron */
      [-3193, 6197], /* NE corner apron */
      [-3193, 6246], /* SE corner apron */
      [-3247, 6246], /* SW corner apron */
    ]) {
      LMK.put(matCswRedTile, cyl(ax, az, 0.06, 0.16, 10.2, 10.6, 20), fid);
      /* Deretan bollard bulat tepi trotoar putih-hitam melengkung menghadap simpang */
      const baseA = Math.atan2(iz - az, ix - ax);
      for (let k = -3; k <= 3; k++) {
        const ba = baseA + k * 0.24;
        const bx = ax + Math.cos(ba) * 9.4, bz = az + Math.sin(ba) * 9.4;
        LMK.put(matCswWhite, cyl(bx, bz, 0.22, 0.72, 0.18, 0.16, 8), fid);
        LMK.put(matCswSteel, cyl(bx, bz, 0.62, 0.16, 0.19, 0.19, 8), fid);
      }
    }
    /* Halte TransJakarta CSW 2 (Koridor 1 permukaan) tepat di median tengah Jl. Panglima Polim (x=-3219.5, bebas aspal & busway!) */
    {
      const frH2 = frame(-3219.5, 6282.0, Math.PI * 0.5);
      LMK.put(stoneLM,     box(frH2, 0, 0, 0.10, 36, 0.90, 4.6), fid);
      LMK.put(matMrtGlass, box(frH2, 0, 0, 1.00, 32, 2.90, 3.8), fid);
      LMK.put(matCswWhite, box(frH2, 0, 0, 3.90, 38, 0.42, 5.4), fid);
      LMK.put(matMrtBlue,  box(frH2, 0, 0, 4.32, 36, 0.28, 4.8), fid);
      LMK.put(matCswLed,   box(frH2, 0, 0, 3.74, 32, 0.14, 2.6), fid);
    }

    /* 2) LEVEL 1 (y = 5.65 .. 8.64 m): CINCIN SKYBRIDGE MELAYANG CSW DARI POLIGON OSM ASLI!
          Berhenti tegas di y = 8.64 m -> 1.46 m RUANG UDARA BERSIH DI BAWAH VIADUK MRT (+11.5 m)! */
    LMK.put(matCswWhite, ext(cswRings, 5.65, 6.26), fid); /* dek struktural skybridge */
    LMK.put(matMrtCanopy, ext(cswRings, 8.22, 8.64), fid); /* kanopi atap lengkung putih */
    for (const rg of cswRings) {
      /* Pagar kaca melingkar (y = 6.26..7.36 m) + pita LED RGB ikonik di soffit bawah & lis kanopi atas! */
      LMK.put(matMrtGlass,  ringWallBand(rg, 6.26, 7.36, 0.22, 0.5), fid);
      LMK.put(matCswRgbLed, ringWallBand(rg, 5.60, 6.32, 0.34, 0.15), fid);
      LMK.put(matCswRgbLed, ringWallBand(rg, 8.16, 8.68, 0.28, 0.15), fid);
      /* Tiang rusuk kaca vertikal sepanjang perimeter skybridge (setiap titik simpul) */
      for (let i = 0; i < rg.length; i += 2) {
        LMK.put(matCswSteel, cyl(rg[i][0], rg[i][1], 6.26, 1.98, 0.09, 0.09, 6), fid);
      }
    }
    /* Titik lampu bundar langit-langit & skylight bundar di atas kanopi melingkar (persis foto #3, #4, #5!) */
    for (let k = 0; k < 36; k++) {
      const a = (k / 36) * Math.PI * 2;
      const dx = Math.cos(a) * 31.2, dz = Math.sin(a) * 31.2;
      LMK.put(matCswLed, cyl(ix + dx, iz + dz, 8.58, 0.14, 1.05, 1.05, 10), fid);
      LMK.put(matCswLed, cyl(ix + dx, iz + dz, 8.12, 0.10, 0.72, 0.72, 8), fid);
    }
    /* Kolom baja ramping penopang cincin skybridge (ditempatkan khusus di sudut trotoar, NOL di badan jalan!) */
    for (const [px, pz] of [
      [-3248, 6198], [-3194, 6198], [-3194, 6247], [-3248, 6247],
      [-3218, 6268], [-3218, 6298], [-3246, 6188], [-3238, 6174],
    ]) {
      LMK.put(matCswSteel, cyl(px, pz, -0.15, 5.85, 0.52, 0.44, 10), fid);
    }

    /* 3) TWIN MEGA-PIERS BETON PUTIH PENOPANG KORIDOR 13 DI TEPI SIMPANG (persis foto #2 & #5 — bebas jalan & bebas MRT!) */
    for (const [mpx, mpz] of [[-3244.5, 6221.8], [-3196.5, 6221.8]]) {
      const frMP = frame(mpx, mpz, 0);
      LMK.put(matCswWhite, box(frMP, 0, 0, -0.15, 2.4, 20.6, 5.4), fid);
      LMK.put(matCswAlum,  box(frMP, 0, 0, 19.6, 3.8, 1.4, 8.2), fid);
    }

    /* 4) SAYAP ATRIUM & ESKALATOR BERTINGKAT TIMUR (x = -3184..-3136) & BARAT (x = -3289..-3254)
          Lantai dasar ramping (8.4 m, 100% di dalam median jalan raya Trunojoyo/Kyai Maja -> NOL mobil nembus dinding!),
          lantai atas (y = 5.65..20.7 m) berkantilever melengkung elegan 14.2 m berpita LED RGB di bawah dek Koridor 13 (+22.39 m)! */
    const buildCswWing = (wx, wz, wLen, escDir) => {
      const frW = frame(wx, wz, 0);
      const wGnd = 8.4, wUp = 14.2;
      /* Lantai 0 (y = 0.10..5.65 m): inti median ramping 8.4 m bebas total dari lajur Jl. Trunojoyo & Jl. Kyai Maja! */
      const boxGnd = Math.max(8, wLen - wGnd), rGnd = wGnd * 0.5;
      LMK.put(matCswWhite,  box(frW, 0, 0, 0.08, boxGnd, 0.52, wGnd), fid);
      LMK.put(matMrtGlass,  box(frW, 0, 0, 0.60, boxGnd - 0.6, 5.05, wGnd - 0.8), fid);
      LMK.put(matMblocWarm, box(frW, 0, 0, 0.95, boxGnd - 1.8, 3.4, wGnd - 0.6), fid);
      for (const sd of [-1, 1]) {
        const ex = wx + sd * (boxGnd * 0.5);
        LMK.put(matCswWhite, cyl(ex, wz, 0.08, 0.52, rGnd, rGnd, 18), fid);
        LMK.put(matMrtGlass, cyl(ex, wz, 0.60, 5.05, rGnd - 0.4, rGnd - 0.4, 18), fid);
      }
      /* Lantai 1–3 berkantilever (y = 5.65, 10.65, 15.65, soffit 20.15 m — berhenti bersih di bawah girder Koridor 13 20.8 m!) */
      const floors = [5.65, 10.65, 15.65, 20.15];
      const boxUp = Math.max(8, wLen - wUp), rUp = wUp * 0.5;
      for (let fi = 0; fi < floors.length; fi++) {
        const yF = floors[fi];
        const cant = fi === 3 ? 0.8 : (fi % 2 === 0 ? 0.55 : 0.20);
        LMK.put(matCswWhite,  box(frW, 0, 0, yF, boxUp, 0.64, wUp + cant), fid);
        LMK.put(matCswRgbLed, box(frW, 0, 0, yF + 0.08, boxUp + 0.3, 0.42, wUp + cant + 0.28), fid);
        for (const sd of [-1, 1]) {
          const ex = wx + sd * (boxUp * 0.5);
          LMK.put(matCswWhite,  cyl(ex, wz, yF, 0.64, rUp + cant * 0.5, rUp + cant * 0.5, 20), fid);
          LMK.put(matCswRgbLed, cyl(ex, wz, yF + 0.08, 0.42, rUp + cant * 0.5 + 0.16, rUp + cant * 0.5 + 0.16, 20), fid);
        }
        if (fi < floors.length - 1) {
          const hFl = floors[fi + 1] - (yF + 0.64);
          LMK.put(matMrtGlass, box(frW, 0, 0, yF + 0.64, boxUp - 0.8, hFl, wUp - 1.2), fid);
          for (const sd of [-1, 1]) {
            const ex = wx + sd * (boxUp * 0.5);
            LMK.put(matMrtGlass, cyl(ex, wz, yF + 0.64, hFl, rUp - 0.6, rUp - 0.6, 18), fid);
          }
        }
      }
      /* Eskalator kaca silang miring (crisscross diagonal trusses) terlihat dari luar naik dari Level 1 -> Level 3! */
      for (let ei = 0; ei < 3; ei++) {
        const y0 = 6.2 + ei * 4.8, y1 = y0 + 4.8;
        const gEsc = new THREE.BoxGeometry(14.0, 0.55, 2.2);
        gEsc.rotateZ(escDir * (ei % 2 === 0 ? 0.34 : -0.34));
        gEsc.translate(wx, (y0 + y1) * 0.5, wz + (ei % 2 === 0 ? 2.2 : -2.2));
        LMK.put(matCswAlum, gEsc, fid);
      }
      /* Inti lift kaca vertikal di ujung luar sayap (berhenti bersih di bawah dek Koridor 13 20.8 m) */
      const lx = wx + escDir * (boxGnd * 0.38);
      LMK.put(matCswSteel, box(frame(lx, wz, 0), 0, 0, 0, 4.2, 20.75, 4.4), fid);
      LMK.put(matMrtGlass, box(frame(lx, wz, 0), 0, 0, 0.6, 4.4, 19.6, 3.4), fid);
    };
    buildCswWing(-3160.0, 6221.7, 44.0, +1); /* Sayap Timur (Jl. Trunojoyo, 30 m timur rel MRT!) */
    buildCswWing(-3271.5, 6221.7, 34.0, -1); /* Sayap Barat (Jl. Kyai Maja, 33 m barat rel MRT!) */

    /* 5) JEMBATAN PENGHUBUNG SKYBRIDGE KACA KE STASIUN MRT ASEAN (sisi barat Jl. Sisingamangaraja, x = -3235.5, y = 6.2..9.0 m) */
    {
      const skFr = frame(-3235.5, 6138.0, Math.PI * 0.5);
      LMK.put(matCswWhite,  box(skFr, 0, 0, 6.20, 114, 0.55, 5.4), fid);
      LMK.put(matMrtGlass,  box(skFr, 0, 0, 6.75, 112, 2.05, 4.8), fid);
      LMK.put(matMrtCanopy, box(skFr, 0, 0, 8.80, 115, 0.38, 6.2), fid);
      LMK.put(matCswRgbLed, box(skFr, 0, 0, 6.18, 114, 0.34, 5.68), fid);
      for (let u = -48; u <= 48; u += 16) {
        const [cxC, czC] = skFr.P(u, 0);
        LMK.put(matCswSteel, cyl(cxC, czC, -0.15, 6.35, 0.42, 0.36, 8), fid);
        LMK.put(matCswLed,   cyl(cxC, czC, 8.70, 0.10, 0.62, 0.62, 8), fid);
      }
      /* Belokan halus di utara masuk langsung ke concourse bawah Stasiun MRT ASEAN (x=-3235 -> -3226, z=6082) */
      const turnFr = frame(-3231.0, 6082.0, 0);
      LMK.put(matCswWhite,  box(turnFr, 0, 0, 6.20, 12.0, 0.55, 7.2), fid);
      LMK.put(matMrtGlass,  box(turnFr, 0, 0, 6.75, 11.5, 2.15, 6.4), fid);
      LMK.put(matMrtCanopy, box(turnFr, 0, 0, 8.85, 12.6, 0.38, 7.8), fid);
    }
  });

  addDet('w1225902150', ({ fid }) => {
    /* HALTE TRANSJAKARTA CSW 1 (KORIDOR 13 — HALTE TERTINGGI DI JAKARTA, y = 21.8 .. 26.8 m!)
       Duduk tepat di pulau tengah di antara jalur bypass utara (z=6216) & selatan (z=6227) — NOL bus tembus halte!
       Persis foto #2, #3, #4, #5, #6: dinding kaca-baja gelap memanjang, lampu hangat dalam,
       atap putih bertingkat 2-step + marka chevron diagonal putih di kedua ujung dek melebar! */
    const hx = -3222.0, hz = 6221.5;
    const fH = frame(hx, hz, 0);
    const L = 78.0, W = 5.4, yDeck = 22.39; /* tepat rata aspal Koridor 13 (0.592 + 21.8 = 22.392 m)! */
    /* 1) Pelat dek jembatan bawah halte & apron aspal melebar (flared deck 5 cm di bawah ribbon busway -> NOL Z-fighting!) */
    LMK.put(matK13Asph,  box(fH, 0, 0, yDeck - 0.28, 134, 0.23, 15.2), fid);
    LMK.put(matCswWhite, box(fH, 0, 0, yDeck - 1.56, 134, 1.30, 14.4), fid);
    /* Marka chevron/hatch diagonal putih tegas tepat +4 cm di atas permukaan aspal di kedua ujung pulau Halte CSW 1 (foto #3 & #4!) */
    for (const sd of [-1, 1]) {
      for (let k = 0; k < 6; k++) {
        const cu = sd * (L * 0.5 + 3.2 + k * 3.6);
        const stripW = Math.max(1.2, 5.2 - k * 0.72);
        const gChv = new THREE.BoxGeometry(1.15, 0.04, stripW);
        gChv.rotateY(sd * 0.42);
        gChv.translate(hx + cu, yDeck + 0.04, hz);
        LMK.put(matChevronWht, gChv, fid);
      }
    }
    /* 2) Peron pulau beton + garis tepi aman kuning + rangka baja gelap & dinding kaca penumpang full-height */
    LMK.put(matCswAlum,  box(fH, 0, 0, yDeck + 0.08, L, 0.88, W), fid);
    LMK.put(matCswSteel, box(fH, 0, 0, yDeck + 0.96, L - 1.2, 2.72, W - 0.65), fid);
    LMK.put(matMrtGlass, box(fH, 0, 0, yDeck + 1.06, L - 2.4, 2.45, W - 0.32), fid);
    LMK.put(matCswLed,   box(fH, 0, 0, yDeck + 3.35, L - 4.0, 0.20, W - 1.0), fid);
    for (let u = -L * 0.46; u <= L * 0.46; u += 4.8) {
      for (const sd of [-1, 1]) LMK.put(matCswSteel, box(fH, u, sd * (W * 0.5 - 0.18), yDeck + 0.96, 0.26, 2.78, 0.28), fid);
    }
    /* 3) Atap putih metalik bertingkat 2-step (stepped double cantilevered roof khas Halte CSW 1 foto #2, #3, #5, #6!) */
    LMK.put(matCswWhite, box(fH, 0, 0, yDeck + 3.68, L + 4.8, 0.48, W + 2.6), fid);
    LMK.put(matCswSteel, box(fH, 0, 0, yDeck + 4.16, L * 0.64, 0.55, W + 0.4), fid);
    LMK.put(matCswWhite, box(fH, 0, 0, yDeck + 4.68, L * 0.68, 0.42, W + 1.6), fid);
    /* 4) Tiang lampu jalan LED ramping di pagar dek Koridor 13 */
    for (const u of [-58, -36, -12, 12, 36, 58]) {
      for (const sd of [-1, 1]) {
        const lx = hx + u, lz = hz + sd * 7.6;
        LMK.put(matCswAlum, cyl(lx, lz, yDeck + 0.2, 6.2, 0.09, 0.06, 6), fid);
        LMK.put(matCswLed,  box(frame(lx, lz - sd * 0.7, 0), 0, 0, yDeck + 6.3, 0.45, 0.12, 1.4), fid);
      }
    }
    /* Logo resmi TransJakarta menempel rapat pada fascia utara & selatan Halte CSW 1 */
    mountLogoOnFrame(ctx, fH, 0, +(W * 0.5 + 1.38), yDeck + 3.92, 14.5, 2.8, 0,       logoTJ, { mat: matCswSteel, depth: 0.34, fid, label: 'Halte CSW 1 South' });
    mountLogoOnFrame(ctx, fH, 0, -(W * 0.5 + 1.38), yDeck + 3.92, 14.5, 2.8, Math.PI, logoTJ, { mat: matCswSteel, depth: 0.34, fid, label: 'Halte CSW 1 North' });
  });

  /* =========================================================================
     5) SEKRETARIAT ASEAN 2019 (w519510982 — Twin 16F Towers + 5F Podium + Top 40.5m Cantilever Skybridge!)
     ========================================================================= */
  addDet('w519510982', ({ fid, cx, cz, f, o }) => {
    const L = Math.min(132, Math.max(96, o.L * 0.86)), W = Math.min(76, Math.max(54, o.W * 0.78));
    /* Podium seremonial 5 lantai (y = 0 .. 17 m) + porte-cochere kanopi putih */
    LMK.put(matCswWhite,   box(f, 0, 0, 0, L, 1.4, W), fid);
    LMK.put(matAseanGlass, box(f, 0, 0, 1.4, L - 1.6, 14.8, W - 2.0), fid);
    for (let y = 5.2; y <= 16.2; y += 3.7) LMK.put(matCswWhite, box(f, 0, 0, y, L + 0.6, 0.65, W + 0.6), fid);
    LMK.put(matCswWhite,   box(f, 0, -(W * 0.5 + 4.5), 5.6, 26, 0.65, 9.2), fid);
    for (const du of [-11, 11]) LMK.put(matCswSteel, box(f, du, -(W * 0.5 + 8.0), 0, 0.7, 5.7, 0.7), fid);
    /* Menara Kembar 16 lantai (y = 16.2 .. 62.5 m) dipisahkan bentang 40.5 m */
    const twU = L * 0.255, twW = Math.min(34, L * 0.28), twD = Math.min(44, W * 0.70);
    for (const sd of [-1, 1]) {
      LMK.put(matAseanGlass, box(f, sd * twU, 0, 16.2, twW, 45.8, twD), fid);
      /* Sirip louver horizontal putih khas Platinum Green Building ASEAN 2019 */
      for (let y = 19.6; y <= 60.5; y += 3.4) {
        LMK.put(matCswWhite, box(f, sd * twU, 0, y, twW + 0.9, 0.48, twD + 0.9), fid);
      }
      LMK.put(matCswWhite, box(f, sd * twU, 0, 62.0, twW + 1.2, 2.2, twD + 1.2), fid);
      LMK.put(matRoofDark, box(f, sd * twU, 0, 64.2, twW * 0.72, 2.2, twD * 0.72), fid);
    }
    /* SKYBRIDGE KANTILEVER BEBAS KOLOM 40.5 M di lantai atas (L12-L15: y = 47.0 .. 58.2 m — persis aslinya!) */
    const brSpan = twU * 2 - twW + 2.4;
    LMK.put(matCswWhite,   box(f, 0, 0, 47.0, brSpan, 1.35, 16.8), fid);
    LMK.put(matCswLed,     box(f, 0, 0, 46.82, brSpan - 2.0, 0.20, 12.0), fid);
    LMK.put(matAseanGlass, box(f, 0, 0, 48.35, brSpan, 8.6, 15.6), fid);
    LMK.put(matCswWhite,   box(f, 0, 0, 52.6, brSpan + 0.4, 0.55, 16.6), fid);
    LMK.put(matCswWhite,   box(f, 0, 0, 56.95, brSpan + 0.6, 1.35, 17.2), fid);
    /* Sirip vertikal baja-putih irama fasad Platinum Green Building ASEAN */
    for (const sd of [-1, 1]) {
      for (let fu = -twW * 0.42; fu <= twW * 0.42; fu += 5.4) {
        LMK.put(matCswAlum, box(f, sd * twU + fu, -(twD * 0.5 + 0.55), 16.5, 0.34, 45.2, 0.65), fid);
        LMK.put(matCswAlum, box(f, sd * twU + fu, +(twD * 0.5 + 0.55), 16.5, 0.34, 45.2, 0.65), fid);
      }
    }
    /* Plaza 10 Tiang Bendera Negara Anggota ASEAN menghadap Jl. Sisingamangaraja */
    const aseanCols = [matMrtBlue, matJengkiRed, matCswWhite, goldM, matMrtBlue, matJengkiRed, goldM, matMrtBlue, matJengkiRed, matCswWhite];
    for (let k = 0; k < 10; k++) {
      const du = -27.0 + k * 6.0;
      const [fx, fz] = f.P(du, -(W * 0.5 + 11.5));
      LMK.put(matCswAlum, cyl(fx, fz, 0.15, 11.2, 0.10, 0.06, 6), fid);
      LMK.put(aseanCols[k], box(f, du + 0.75, -(W * 0.5 + 11.5), 9.6, 1.45, 0.92, 0.08), fid);
    }
    /* Logo resmi ASEAN menempel rapat pada skybridge & fasad podium menghadap Jl. Sisingamangaraja */
    mountLogoOnFrame(ctx, f, 0, -(16.8 * 0.5 + 0.35), 52.6, 20, 5.2, Math.PI, logoAsean, { mat: matCswSteel, depth: 0.48, fid, label: 'ASEAN Skybridge' });
    mountLogoOnFrame(ctx, f, 0, -(W * 0.5 + 0.38), 11.8, 22, 5.4, Math.PI, logoAsean, { mat: matCswSteel, depth: 0.48, fid, label: 'ASEAN Podium' });
  });

  /* =========================================================================
     6) KEJAKSAAN AGUNG RI — TRI KRAMA ADHYAKSA COMPLEX (POST-2022 RECONSTRUCTION!)
        Fix total cacat atap piramida merah w28715532 yang menabrak Menara 22F w973041724:
        - w28715532: Sayap Timur 7 Lantai & Podium Seremonial menyatu rapi mengikuti ring OSM asli
          (ZERO piramida terakota tabrak menara!) + Portiko Agung 8 Kolom Klasik + Pedimen Satya Adhi Wicaksana!
        - w973041724: Menara Utama 22 Lantai (77 m) berpilaster batu travertin vertikal, kaca zamrud,
          mahkota emas Adhyaksa, Helipad H atap, & lambang resmi Satya Adhi Wicaksana 2 sisi!
        - w1295492663: Sayap Utara 11 Lantai (38.5 m) menyatu harmonis
        - w227933877: Gedung Bundar Jampidsus + plakat resmi
        - Lapangan Upacara Kejagung + Tiang Merah-Putih + Kolam Air Mancur Aktif + Masjid Baitul Adli + Gedung Parkir!
     ========================================================================= */
  const matKejagGreen = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1b4730, roughness: 0.42, metalness: 0.16 }), 'kejagGrn', { scale: 0.36, wetK: 0.18 });
  addDet('w973041724', ({ fid, cx, cz, ring, f }) => {
    /* Menara Utama Baru 22 Lantai (77 m, selesai akhir 2022 pasca kebakaran 2020) */
    const H = 77;
    const baseR = scaleR(ring, 0.99), midR = scaleR(ring, 0.94), topR = scaleR(ring, 0.88);
    LMK.put(matKejagWhite, ext([baseR], 0, 14.5), fid);
    LMK.put(matKejagGlass, ext([midR], 14.5, H - 5.5), fid);
    /* Pilaster vertikal batu travertin putih modern-neoklasik di sekeliling 4 sisi menara */
    for (const e of edges(midR, 10)) {
      const nP = Math.max(3, Math.floor(e.l / 5.4));
      for (let k = 0; k <= nP; k++) {
        LMK.put(matKejagWhite, box(e.fr, (k / nP) * e.l, -0.35, 14.2, 0.72, H - 19.2, 0.82), fid);
      }
    }
    /* Sabuk lantai & sky-gallery kehormatan lantai 12 berbingkai emas Adhyaksa */
    for (let y = 18.0; y <= H - 6.0; y += 7.0) {
      LMK.put(matKejagWhite, ext([scaleR(ring, 0.965)], y, y + 0.78), fid);
    }
    LMK.put(matKejagGreen, ext([scaleR(ring, 0.968)], 41.0, 42.2), fid);
    LMK.put(goldM,         ext([scaleR(ring, 0.972)], 42.2, 42.65), fid);
    /* Mahkota atap berundak travertin-emas + parapet berongga + Helipad H atap */
    LMK.put(matKejagWhite, hollowRim(ring, H - 5.5, H + 0.4, 0.97, 0.87), fid);
    LMK.put(goldM,         hollowRim(ring, H + 0.4, H + 1.05, 0.978, 0.92), fid);
    LMK.put(matKejagWhite, hollowRim(ring, H + 1.0, H + 3.4, 0.95, 0.86), fid);
    LMK.put(matRoofDark,   ext([scaleR(ring, 0.88)], H - 0.6, H + 1.5), fid);
    LMK.put(matCswSteel,   ext([scaleR(ring, 0.48)], H + 1.5, H + 4.0), fid);
    /* Helipad H di atas mahkota Menara Utama Kejagung */
    LMK.put(matAndesite,   cyl(cx, cz, H + 4.0, 0.35, 7.2, 7.2, 24), fid);
    LMK.put(goldM,         new THREE.TorusGeometry(5.6, 0.24, 6, 28).rotateX(Math.PI * 0.5).translate(cx, H + 4.38, cz), fid);
    LMK.put(matCswWhite,   box(f, -1.6, 0, H + 4.36, 0.65, 0.08, 4.6), fid);
    LMK.put(matCswWhite,   box(f,  1.6, 0, H + 4.36, 0.65, 0.08, 4.6), fid);
    LMK.put(matCswWhite,   box(f,  0.0, 0, H + 4.36, 3.2,  0.08, 0.65), fid);
    /* Lambang Resmi Satya Adhi Wicaksana & Papan "KEJAKSAAN AGUNG RI" di Sisi Timur (+X menghadap CSW/Sultan Hasanuddin) & Selatan (+Z menghadap Blok M!) */
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.97), cx, cz, 1, 0, H - 2.6, 20.5, 4.9, logoKejagung, {
      backing: { mat: matKejagGreen, depth: 0.46, fid }, label: 'Kejagung Tower 22F East',
    });
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.97), cx, cz, 0, 1, H - 2.6, 17.5, 4.4, logoKejagung, {
      backing: { mat: matKejagGreen, depth: 0.46, fid }, label: 'Kejagung Tower 22F South',
    });
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.97), cx, cz, 1, 0, 62.5, 8.6, 8.6, logoKejagCrest, {
      off: 0.36, label: 'Kejagung Satya Adhi Wicaksana Emblem',
    });
  });

  addDet('w1295492663', ({ fid, ring }) => {
    /* Sayap Utara 11 Lantai (38.5 m) menyatu harmonis dengan Menara Utama 22F */
    const H = 38.5;
    LMK.put(matKejagWhite, ext([scaleR(ring, 0.985)], 0, 9.5), fid);
    LMK.put(matKejagGlass, ext([scaleR(ring, 0.94)], 9.5, H - 3.0), fid);
    for (const e of edges(scaleR(ring, 0.94), 10)) {
      const nP = Math.max(3, Math.floor(e.l / 5.4));
      for (let k = 0; k <= nP; k++) LMK.put(matKejagWhite, box(e.fr, (k / nP) * e.l, -0.30, 9.5, 0.62, H - 12.2, 0.72), fid);
    }
    for (let y = 13.0; y <= H - 3.5; y += 6.5) LMK.put(matKejagWhite, ext([scaleR(ring, 0.96)], y, y + 0.65), fid);
    LMK.put(matKejagWhite, hollowRim(ring, H - 3.0, H + 1.0, 0.97, 0.89), fid);
    LMK.put(goldM,         hollowRim(ring, H + 0.7, H + 1.15, 0.974, 0.925), fid);
    LMK.put(matRoofDark,   ext([scaleR(ring, 0.90)], H - 1.2, H + 0.15), fid);
    LMK.put(matCswSteel,   ext([scaleR(ring, 0.54)], H + 0.15, H + 2.2), fid);
  });

  addDet('w28715532', ({ fid, cx, cz, ring, f, o }) => {
    /* GEDUNG UTAMA & SAYAP TIMUR 7 LANTAI TRI KRAMA ADHYAKSA (24.5 m):
       Mengikuti ring OSM asli tanpa piramida merah bertabrakan menara!
       Dilengkapi Portiko Seremonial 8 Kolom Klasik Putih menghadap Jl. Sultan Hasanuddin (+X) + Pedimen + Lambang Resmi Satya Adhi Wicaksana! */
    const H = 24.5;
    const baseR = scaleR(ring, 0.99), midR = scaleR(ring, 0.965);
    LMK.put(stoneLM,       ext([scaleR(ring, 1.005)], 0, 1.8), fid);
    LMK.put(matKejagWhite, ext([baseR], 1.8, 7.6), fid);
    LMK.put(matKejagGlass, ext([midR], 7.6, H - 2.6), fid);
    for (const e of edges(midR, 10)) {
      const nP = Math.max(3, Math.floor(e.l / 5.2));
      for (let k = 0; k <= nP; k++) {
        LMK.put(matKejagWhite, box(e.fr, (k / nP) * e.l, -0.32, 7.4, 0.70, H - 9.8, 0.78), fid);
      }
    }
    for (let y = 11.2; y <= H - 3.0; y += 3.8) {
      LMK.put(matKejagWhite, ext([scaleR(ring, 0.978)], y, y + 0.62), fid);
    }
    /* Parapet atap datar modern-neoklasik berongga + lis emas tipis keliling + skylight atrium (NOL atap emas penuh & NOL piramida!) */
    LMK.put(matKejagWhite, hollowRim(ring, H - 2.6, H + 1.2, 0.985, 0.91), fid);
    LMK.put(goldM,         hollowRim(ring, H + 0.85, H + 1.32, 0.99, 0.945), fid);
    LMK.put(matRoofDark,   ext([scaleR(ring, 0.92)], H - 1.0, H + 0.25), fid);
    LMK.put(matSkylight,   box(f, 0, 8.0, H + 0.25, 18.0, 1.6, 12.0), fid);

    /* Portiko Agung Seremonial 8 Kolom Klasik Putih menghadap Timur (+X: Jl. Sultan Hasanuddin / CSW) */
    const fPort = frame(cx + 22.8, cz + 6.0, 0);
    /* Tangga seremonial granit putih lebar 32 m */
    for (let st = 0; st < 5; st++) {
      LMK.put(stoneLM, box(fPort, 3.2 + st * 0.72, 0, 0, 0.80, 1.80 - st * 0.32, 32.0 + st * 1.4), fid);
    }
    LMK.put(matKejagWhite, box(fPort, 0.0, 0, 1.8, 6.4, 0.65, 31.0), fid);
    /* 8 Kolom Fluted Putih Agung + Entablature + Pedimen Segitiga Klasik Berbingkai Emas */
    for (let k = 0; k < 8; k++) {
      const dv = -13.3 + k * 3.8;
      const [px, pz] = fPort.P(2.4, dv);
      LMK.put(matCswWhite,   cyl(px, pz, 2.2, 13.8, 0.66, 0.56, 14), fid);
      LMK.put(matKejagWhite, cyl(px, pz, 1.8, 0.65, 0.88, 0.76, 14), fid);
      LMK.put(goldM,         cyl(px, pz, 15.8, 0.45, 0.82, 0.64, 14), fid);
    }
    LMK.put(matKejagWhite, box(fPort, 0.4, 0, 16.2, 7.6, 2.8, 32.8), fid);
    LMK.put(goldM,         box(fPort, 0.4, 0, 19.0, 7.9, 0.38, 33.2), fid);
    /* Pedimen berundak monumental di atas portiko dengan lambang resmi Satya Adhi Wicaksana + tulisan KEJAKSAAN AGUNG RI */
    LMK.put(matKejagWhite, box(fPort, 0.6, 0, 19.35, 6.2, 2.4, 24.0), fid);
    LMK.put(matKejagWhite, box(fPort, 0.6, 0, 21.75, 5.4, 1.6, 15.5), fid);
    mountLogoOnFrame(ctx, fPort, 4.32, 0, 17.6, 24.0, 3.6, Math.PI * 0.5, logoKejagung, { mat: matKejagGreen, depth: 0.44, fid, label: 'Kejagung Grand Portico Sign' });
    mountLogoOnFrame(ctx, fPort, 3.88, 0, 21.2, 5.2, 5.2, Math.PI * 0.5, logoKejagCrest, { label: 'Kejagung Portico Medallion' });
    void o;
  });

  addDet('w227933877', ({ fid, cx, cz }) => {
    /* GEDUNG BUNDAR JAMPIDSUS (7 lantai, diresmikan renovasi modern):
       Rotunda silinder travertin & kaca gelap modern bertingkat dengan mahkota cincin datar (BUKAN kubah bola masjid!) */
    LMK.put(stoneLM,        cyl(cx, cz, 0, 2.2, 20.6, 20.2, 32), fid);
    LMK.put(matKejagGlass,  cyl(cx, cz, 2.2, 20.8, 18.6, 18.6, 32), fid);
    /* Cincin lantai horizontal & 24 pilar sirip travertin melingkar */
    for (let y = 5.4; y <= 22.8; y += 3.4) {
      LMK.put(matBundarStone, cyl(cx, cz, y, 0.58, 19.4, 19.4, 32), fid);
    }
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      const frR = frame(cx + Math.cos(a) * 19.1, cz + Math.sin(a) * 19.1, a);
      LMK.put(matBundarStone, box(frR, 0, 0, 2.2, 0.85, 21.2, 0.58), fid);
    }
    /* Mahkota cincin atap datar modern + penthouse mekanikal gelap di tengah + plakat resmi */
    LMK.put(matBundarStone, taperedDiscRing(cx, cz, 19.8, 20.2, 16.2, 16.5, 23.0, 25.0, 32), fid);
    LMK.put(goldM,          new THREE.TorusGeometry(20.1, 0.18, 6, 32).rotateX(Math.PI * 0.5).translate(cx, 24.9, cz), fid);
    LMK.put(matRoofDark,    cyl(cx, cz, 23.2, 1.4, 16.4, 16.4, 24), fid);
    LMK.put(matCswSteel,    cyl(cx, cz, 24.6, 2.0, 7.6, 7.2, 18), fid);
    const fBunE = frame(cx + 20.3, cz, 0);
    mountLogoOnFrame(ctx, fBunE, 0, 0, 24.0, 12.5, 2.6, Math.PI * 0.5, logoKejagung, { mat: matKejagGreen, depth: 0.38, fid, label: 'Gedung Bundar Jampidsus' });
  });

  /* 6B) LAPANGAN UPACARA, GERBANG AGUNG, KOLAM AIR MANCUR AKTIF, MASJID BAITUL ADLI & SAYAP KEJAGUNG */
  {
    /* Lapangan Upacara Seremonial Kejaksaan Agung RI di ruang hijau selatan-timur (-3275, 6435) */
    const fPlz = frame(-3275.0, 6436.0, 0.05);
    LMK.put(stoneLM,       box(fPlz, 0, 0, 0.08, 44.0, 0.14, 56.0), -1);
    LMK.put(matAndesite,   box(fPlz, 0, 0, 0.14, 38.0, 0.10, 50.0), -1);
    LMK.put(matGrassPark,  box(fPlz, -14.5, 0, 0.18, 12.0, 0.08, 42.0), -1);
    LMK.put(matGrassPark,  box(fPlz,  14.5, 0, 0.18, 12.0, 0.08, 42.0), -1);
    /* Kolam Air Mancur Seremonial di tengah plaza + semburan air hidup di ctx.state.JAKSEL_FOUNTAINS! */
    const [fxF, fzF] = fPlz.P(0, -4.0);
    LMK.put(stoneLM,     cyl(fxF, fzF, 0.18, 0.45, 7.2, 7.0, 28), -1);
    LMK.put(w1Pool,      cyl(fxF, fzF, 0.24, 0.34, 6.2, 6.2, 24), -1);
    LMK.put(matCswWhite, cyl(fxF, fzF, 0.42, 1.25, 1.4, 0.9, 14), -1);
    if (!ctx.state.JAKSEL_FOUNTAINS) ctx.state.JAKSEL_FOUNTAINS = [];
    ctx.state.JAKSEL_FOUNTAINS.push([fxF, fzF, 2.2, 180, 0.55]);
    /* Tiang Bendera Agung Sang Saka Merah Putih (22 m) */
    const [mxF, mzF] = fPlz.P(0, 14.0);
    LMK.put(stoneLM,     cyl(mxF, mzF, 0.18, 0.85, 2.4, 1.9, 12), -1);
    LMK.put(matCswAlum,  cyl(mxF, mzF, 1.0, 21.0, 0.18, 0.09, 8), -1);
    LMK.put(spbuRed,     box(fPlz, 1.65, 14.0, 20.2, 3.2, 1.15, 0.08), -1);
    LMK.put(matCswWhite, box(fPlz, 1.65, 14.0, 19.05, 3.2, 1.15, 0.08), -1);
    /* Gerbang Utama Travertin-Besi + Pos Pengamanan di sisi Jl. Sultan Hasanuddin */
    const fGtK = frame(-3246.0, 6420.0, 0.05);
    for (const dv of [-14.0, -5.5, 5.5, 14.0]) {
      LMK.put(matKejagWhite, box(fGtK, 0, dv, 0.12, 1.45, 4.6, 1.45), -1);
      LMK.put(goldM,         box(fGtK, 0, dv, 4.72, 1.62, 0.34, 1.62), -1);
    }
    LMK.put(matKejagWhite, box(fGtK, -2.4, -10.5, 0.12, 4.2, 3.4, 5.2), -1);
    LMK.put(matKejagGreen, box(fGtK, -2.4, -10.5, 3.52, 4.8, 0.45, 5.8), -1);
    /* Bangku plaza terdaftar di WORLD_ANCHORS.seats */
    for (const dv of [-16, 4, 20]) { _addSeat(fPlz, -9.2, dv, 0.24, 2.2, 1); _addSeat(fPlz, 9.2, dv, 0.24, 2.2, -1); }

    /* Masjid Baitul Adli Kejaksaan Agung RI (w517849461) */
    addDet('w517849461', ({ fid, cx, cz, f, o }) => {
      const L = Math.min(34, Math.max(24, o.L * 0.84)), W = Math.min(26, Math.max(18, o.W * 0.82));
      LMK.put(stoneLM,       box(f, 0, 0, 0, L + 3, 1.0, W + 3), fid);
      LMK.put(matKejagWhite, box(f, 0, 0, 1.0, L, 7.6, W), fid);
      LMK.put(matKejagGlass, box(f, 0, 0, 2.2, L + 0.3, 4.4, W * 0.68), fid);
      LMK.put(matKejagWhite, cyl(cx, cz, 8.6, 2.2, 8.6, 8.2, 16), fid);
      LMK.put(matKejagGreen, new THREE.SphereGeometry(8.1, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52).scale(1, 0.92, 1).translate(cx, 10.6, cz), fid);
      LMK.put(goldM,         cyl(cx, cz, 18.0, 3.2, 0.28, 0.06, 8), fid);
      const [mnx, mnz] = f.P(L * 0.44, -W * 0.42);
      LMK.put(matKejagWhite, cyl(mnx, mnz, 0, 24.0, 1.5, 1.15, 10), fid);
      LMK.put(matKejagGreen, new THREE.SphereGeometry(1.4, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55).translate(mnx, 24.0, mnz), fid);
      LMK.put(goldM,         cyl(mnx, mnz, 25.4, 2.0, 0.15, 0.04, 6), fid);
    });

    /* Gedung Parkir Bertingkat Kejagung (w28715537, 28 m) — ganti kotak abu kaku dengan dek kisi parkir berventilasi! */
    addDet('w28715537', ({ fid, ring }) => {
      const H = 28;
      LMK.put(matRoofDark,   ext([scaleR(ring, 0.94)], 0, H - 0.6), fid);
      for (let y = 0.0; y < H; y += 3.5) {
        LMK.put(matKejagWhite, ext([scaleR(ring, 0.985)], y, y + 1.35), fid);
      }
      for (const e of edges(scaleR(ring, 0.985), 10)) {
        const nC = Math.max(4, Math.floor(e.l / 6.5));
        for (let k = 0; k <= nC; k++) LMK.put(matKejagWhite, box(e.fr, (k / nC) * e.l, -0.25, 0, 0.72, H + 0.6, 0.72), fid);
      }
      LMK.put(matKejagWhite, hollowRim(ring, H - 0.8, H + 1.1, 0.99, 0.93), fid);
      LMK.put(matCswSteel,   ext([scaleR(ring, 0.50)], H, H + 2.2), fid);
    });

    /* Pusat Pemulihan Aset (w498423499, 38 m), Kantor Pengacara Negara (w28715530, 19 m), & Sayap Operasional Kejagung (w28715555, w521288625) */
    for (const [kid, defH] of [['w498423499', 38], ['w28715530', 19], ['w28715555', 14], ['w521288625', 14]]) {
      addDet(kid, ({ fid, ring, r }) => {
        const H = r.h || defH;
        LMK.put(matKejagWhite, ext([scaleR(ring, 0.99)], 0, 5.2), fid);
        LMK.put(matKejagGlass, ext([scaleR(ring, 0.95)], 5.2, H - 2.0), fid);
        for (let y = 8.4; y < H - 2.0; y += 3.6) LMK.put(matKejagWhite, ext([scaleR(ring, 0.975)], y, y + 0.58), fid);
        LMK.put(matKejagWhite, hollowRim(ring, H - 2.0, H + 0.9, 0.985, 0.91), fid);
        LMK.put(matRoofDark,   ext([scaleR(ring, 0.92)], H - 0.6, H + 0.1), fid);
      });
    }
  }

  /* =========================================================================
     6C) KAWASAN SEKITAR CSW · KEJAGUNG · BLOK M (ANTI-GENERIC PROCEDURAL BOXES!)
         Mabes POLRI (Bareskrim & Rupatama), Kementerian ATR/BPN, Telkom Sisingamangaraja,
         PLN Bulungan, SMAN 70, GOR Bulungan, Lapangan Tenis Bulungan, Pasaraya Grande,
         Hotel Grandhika Iskandarsyah, Melawai Plaza, & Hotel Amoscozy / Melawai!
     ========================================================================= */
  {
    /* Mabes POLRI — Gedung Bareskrim 16F (w202098822, 56 m) & Gedung Rupatama (w202098823, 16 m) */
    addDet('w202098822', ({ fid, cx, cz, ring }) => {
      const H = 56;
      LMK.put(matCswWhite,   ext([scaleR(ring, 0.99)], 0, 10.0), fid);
      LMK.put(matAseanGlass, ext([scaleR(ring, 0.94)], 10.0, H - 3.2), fid);
      for (let y = 13.6; y <= H - 3.6; y += 3.6) LMK.put(matCswAlum, ext([scaleR(ring, 0.965)], y, y + 0.48), fid);
      for (const e of edges(scaleR(ring, 0.95), 14)) {
        const nP = Math.max(4, Math.floor(e.l / 7.2));
        for (let k = 0; k <= nP; k++) LMK.put(matCswWhite, box(e.fr, (k / nP) * e.l, -0.35, 10.0, 0.65, H - 13.0, 0.85), fid);
      }
      LMK.put(matCswWhite, hollowRim(ring, H - 3.2, H + 1.4, 0.975, 0.89), fid);
      LMK.put(goldM,       hollowRim(ring, H + 1.0, H + 1.45, 0.98, 0.935), fid);
      LMK.put(matRoofDark, ext([scaleR(ring, 0.90)], H - 0.8, H + 0.35), fid);
      LMK.put(matCswSteel, ext([scaleR(ring, 0.46)], H + 0.35, H + 3.2), fid);
      mountLogoFlushOnRing(ctx, scaleR(ring, 0.975), cx, cz, -1, 0, H - 1.5, 22.0, 4.4, logoPolri, {
        backing: { mat: matCswSteel, depth: 0.44, fid }, label: 'Mabes POLRI Bareskrim',
      });
    });
    addDet('w202098823', ({ fid, ring, f }) => {
      const H = 16;
      LMK.put(matKejagWhite, ext([scaleR(ring, 0.99)], 0, H - 1.5), fid);
      LMK.put(matAseanGlass, ext([scaleR(ring, 0.996)], 4.0, H - 4.0), fid);
      LMK.put(matKejagWhite, hollowRim(ring, H - 1.6, H + 0.9, 0.995, 0.92), fid);
      LMK.put(matRoofDark,   ext([scaleR(ring, 0.93)], H - 0.5, H + 0.1), fid);
      LMK.put(matCswWhite,   box(f, 0, -21.0, 1.0, 22.0, 12.0, 4.5), fid);
    });

    /* Kementerian ATR/BPN (w157356460, w157356462) & Graha Telkom Sisingamangaraja (w157356463) & PLN Bulungan (w119546668) */
    for (const [aid, defH, hasLogo] of [['w157356460', 18, true], ['w157356462', 28, false]]) {
      addDet(aid, ({ fid, cx, cz, ring, r }) => {
        const H = r.h || defH;
        LMK.put(matKejagWhite, ext([scaleR(ring, 0.99)], 0, 5.2), fid);
        LMK.put(matPuprGlass,  ext([scaleR(ring, 0.95)], 5.2, H - 2.0), fid);
        for (let y = 8.6; y < H - 2.0; y += 3.6) LMK.put(matCswWhite, ext([scaleR(ring, 0.975)], y, y + 0.55), fid);
        LMK.put(matCswWhite, hollowRim(ring, H - 2.0, H + 1.0, 0.985, 0.91), fid);
        LMK.put(matRoofDark, ext([scaleR(ring, 0.92)], H - 0.6, H + 0.1), fid);
        if (hasLogo) {
          mountLogoFlushOnRing(ctx, scaleR(ring, 0.985), cx, cz, -1, 0, H - 0.6, 18.0, 3.8, logoAtr, {
            backing: { mat: matKejagGreen, depth: 0.42, fid }, label: 'Kementerian ATR/BPN',
          });
        }
      });
    }
    addDet('w157356463', ({ fid, cx, cz, ring }) => {
      const H = 30.4;
      LMK.put(matCswWhite,   ext([scaleR(ring, 0.99)], 0, 6.0), fid);
      LMK.put(matAseanGlass, ext([scaleR(ring, 0.95)], 6.0, H - 3.2), fid);
      LMK.put(matJengkiRed,  ext([scaleR(ring, 0.975)], H - 3.2, H - 0.4), fid);
      LMK.put(matCswWhite,   hollowRim(ring, H - 0.4, H + 1.0, 0.98, 0.91), fid);
      LMK.put(matRoofDark,   ext([scaleR(ring, 0.92)], H - 0.4, H + 0.2), fid);
      mountLogoFlushOnRing(ctx, scaleR(ring, 0.975), cx, cz, -1, 0, H - 1.8, 12.5, 3.4, logoTelkom, {
        backing: { mat: matCswWhite, depth: 0.36, fid }, label: 'Telkom Sisingamangaraja',
      });
    });
    addDet('w119546668', ({ fid, cx, cz, ring, f }) => {
      /* PLN AREA BULUNGAN & KANTOR CSW (persis foto #2, #5, #6 di barat Stasiun MRT ASEAN!):
         Gedung modernis 6 lantai putih-biru langit mencolok + menara transmisi/telekom baja tinggi di belakangnya!
         (Hapus 100% bug atap kuning mustar!) */
      const H = 19.5;
      LMK.put(stoneLM,       ext([scaleR(ring, 1.00)], 0, 3.6), fid);
      LMK.put(matCswWhite,   ext([scaleR(ring, 0.985)], 3.6, H - 0.6), fid);
      /* Pita jendela kaca gelap + pilaster biru langit vertikal ikonik khas bangunan PLN sebelah MRT ASEAN! */
      for (let y = 5.0; y < H - 1.5; y += 3.3) {
        LMK.put(matMrtGlass, ext([scaleR(ring, 0.992)], y, y + 1.65), fid);
      }
      for (const e of edges(ring, 6)) {
        const nP = Math.max(2, Math.floor(e.l / 8.5));
        for (let k = 0; k <= nP; k++) {
          LMK.put(matPlnSkyBlue, box(e.fr, (k / nP) * e.l, -0.35, 3.4, 2.25, H - 3.2, 0.72), fid);
        }
      }
      LMK.put(matPlnSkyBlue, ringWallBand(ring, H - 1.2, H + 0.65, 0.95, 0.5), fid);
      LMK.put(matRoofDark,   ext([scaleR(ring, 0.95)], H - 0.6, H + 0.10), fid);
      LMK.put(matCswAlum,    box(f, 0, 0, H + 0.10, 12.0, 2.2, 8.0), fid);
      /* Menara baja transmisi / relay telekomunikasi tinggi 44 m persis di foto #2, #5, #6! */
      const tx = cx + 10.0, tz = cz - 24.0;
      LMK.put(matCswSteel, cyl(tx, tz, 0, 38.0, 1.55, 0.42, 4), fid);
      LMK.put(matCswAlum,  cyl(tx, tz, 38.0, 7.5, 0.32, 0.08, 6), fid);
      for (const hy of [12, 22, 31, 38]) LMK.put(matCswSteel, box(frame(tx, tz, 0), 0, 0, hy, 3.4 - hy * 0.05, 0.35, 3.4 - hy * 0.05), fid);
      LMK.put(spbuRed,     cyl(tx, tz, 45.2, 0.55, 0.28, 0.28, 8), fid);
    });
    addDet('w122219250', ({ fid, ring, f }) => {
      /* Gardu Induk CSW (PLN GI Kebayoran): bangunan GIS berventilasi baja & gardu trafo luar */
      const H = 11.0;
      LMK.put(matCswWhite,   ext([scaleR(ring, 0.99)], 0, H - 0.8), fid);
      LMK.put(matPlnSkyBlue, ringWallBand(ring, H - 2.2, H - 0.6, 0.65, 0.4), fid);
      LMK.put(matCswSteel,   ringWallBand(ring, H - 0.6, H + 0.45, 0.70, 0.5), fid);
      LMK.put(matRoofDark,   ext([scaleR(ring, 0.94)], H - 0.5, H + 0.05), fid);
      LMK.put(matCswAlum,    box(f, 0, 0, H + 0.05, 8.0, 1.6, 12.0), fid);
    });
    addDet('w966209526', ({ fid, ring }) => {
      /* Bank Mandiri Sisingamangaraja: fasad putih-navy-emas rapi */
      const H = 9.5;
      LMK.put(matCswWhite, ext([scaleR(ring, 0.99)], 0, H - 1.4), fid);
      LMK.put(matMrtGlass, ext([scaleR(ring, 0.996)], 1.2, H - 2.6), fid);
      LMK.put(matMrtBlue,  ringWallBand(ring, H - 1.5, H + 0.35, 0.75, 0.5), fid);
      LMK.put(goldM,       ringWallBand(ring, H - 1.85, H - 1.45, 0.82, 0.4), fid);
      LMK.put(matRoofDark, ext([scaleR(ring, 0.94)], H - 0.5, H + 0.05), fid);
    });
    /* Kurasi bangunan sekitar CSW & Sisingamangaraja / Trunojoyo (ganti kotak prosedural generik!) */
    for (const [nid, defH, wallM, roofStyle] of [
      ['w498427718', 7.5,  matJengkiWhite, 'hip'],
      ['w498427720', 11.5, matKejagWhite,  'flat'],
      ['w528308086', 14.5, matCswWhite,    'flat'],
      ['w528308088', 11.0, matSqCream,     'flat'],
      ['w528308090', 14.0, matKejagWhite,  'flat'],
      ['w528308092', 11.0, matCswWhite,    'hip'],
    ]) {
      addDet(nid, ({ fid, ring, f, o, r }) => {
        const H = r.h ? Math.max(defH, r.h) : defH;
        LMK.put(stoneLM,     ext([scaleR(ring, 1.00)], 0, 1.4), fid);
        LMK.put(wallM,       ext([scaleR(ring, 0.99)], 1.4, H - 0.6), fid);
        for (let y = 2.6; y < H - 1.4; y += 3.4) LMK.put(matMrtGlass, ext([scaleR(ring, 0.996)], y, y + 1.55), fid);
        if (roofStyle === 'hip') {
          LMK.put(matRoofDark, gableRoof(f, 0, 0, H - 0.5, o.L * 0.96, o.W * 0.96, 2.4), fid);
        } else {
          LMK.put(wallM,       ringWallBand(ring, H - 0.8, H + 0.65, 0.78, 0.5), fid);
          LMK.put(matRoofDark, ext([scaleR(ring, 0.94)], H - 0.5, H + 0.05), fid);
        }
      });
    }

    /* GOR Bulungan (w229647107, atap melengkung bentang lebar!), Lapangan Tenis Bulungan (w28260071), & SMAN 70 (r7570615, r17756470) */
    addDet('w229647107', ({ fid, f, o }) => {
      const L = Math.min(46, o.L * 0.92), W = Math.min(36, o.W * 0.92);
      LMK.put(matKejagWhite, box(f, 0, 0, 0, L, 9.6, W), fid);
      LMK.put(matMrtGlass,   box(f, 0, 0, 2.2, L + 0.35, 4.8, W * 0.72), fid);
      LMK.put(matCswAlum,    curvedCanopyRoof(f, L + 2.4, W + 2.8, 9.6, 4.8, 12), fid);
      for (let u = -L * 0.42; u <= L * 0.42; u += 7.5) LMK.put(matCswSteel, box(f, u, 0, 9.4, 0.42, 1.4, W + 2.2), fid);
    });
    {
      /* Lapangan Tenis Bulungan (w28260071): 2 lapangan tenis biru-hijau bergaris putih & net! */
      const fTen = frame(-3444, 6137, 0.04);
      LMK.put(matGrassPark, box(fTen, 0, 0, 0.10, 36.0, 0.08, 34.0), -1);
      for (const du of [-8.5, 8.5]) {
        LMK.put(matMrtBlue,  box(fTen, du, 0, 0.18, 12.0, 0.06, 25.0), -1);
        LMK.put(matCswWhite, box(fTen, du, 0, 0.25, 11.4, 0.03, 0.24), -1);
        LMK.put(matCswWhite, box(fTen, du, 0, 0.25, 11.4, 0.95, 0.08), -1);
      }
    }

    /* Pasaraya Grande Blok M (w516775418, 28 m) & Hotel Grandhika Iskandarsyah (w498987384, 72 m) */
    addDet('w516775418', ({ fid, ring, f }) => {
      const H = 28;
      LMK.put(stoneLM,       ext([scaleR(ring, 0.99)], 0, 6.2), fid);
      LMK.put(matSqCream,    ext([scaleR(ring, 0.96)], 6.2, H - 1.8), fid);
      LMK.put(matMrtGlass,   ext([scaleR(ring, 0.968)], 7.2, 12.2), fid);
      for (let y = 14.5; y <= H - 3.0; y += 4.2) LMK.put(matKejagWhite, ext([scaleR(ring, 0.974)], y, y + 0.55), fid);
      LMK.put(matKejagWhite, hollowRim(ring, H - 1.8, H + 1.2, 0.975, 0.91), fid);
      LMK.put(matRoofDark,   ext([scaleR(ring, 0.92)], H - 0.6, H + 0.2), fid);
      LMK.put(matSkylight,   curvedCanopyRoof(f, 48, 28, H + 0.3, 4.6, 10), fid);
    });
    addDet('w498987384', ({ fid, ring, f }) => {
      const H = 72;
      LMK.put(matKejagWhite, ext([scaleR(ring, 0.99)], 0, 11.0), fid);
      LMK.put(matAseanGlass, ext([scaleR(ring, 0.93)], 11.0, H - 3.0), fid);
      for (let y = 14.5; y < H - 3.0; y += 3.5) LMK.put(matSqCream, ext([scaleR(ring, 0.958)], y, y + 0.52), fid);
      LMK.put(matKejagWhite, hollowRim(ring, H - 3.0, H + 1.4, 0.965, 0.88), fid);
      LMK.put(matMblocWarm,  hollowRim(ring, H + 1.0, H + 1.45, 0.972, 0.935), fid);
      LMK.put(matRoofDark,   ext([scaleR(ring, 0.89)], H - 0.8, H + 0.35), fid);
      LMK.put(woodLM,        box(f, 0, 0, H + 0.2, 22.0, 0.35, 14.0), fid);
      LMK.put(w1Pool,        box(f, 0, 0, H + 0.55, 15.0, 0.16, 8.2), fid);
    });
  }

  /* =========================================================================
     7) M BLOC SPACE & PERURI HERITAGE COMPOUND (w498427722, w659855773, w659855775, w659855777)
        Persis foto asli mbloc.jpg: kolom V Jengki, kanopi media LED, gable pentagon, logo M merah atap,
        lorong Wandelgang batu alam, bata roster, mural warna-warni, & Live House atap sawtooth!
     ========================================================================= */
  addDet('w498427722', ({ fid, f, o }) => {
    const L = Math.min(138, Math.max(98, o.L * 0.96)), W = Math.min(16, Math.max(12, o.W * 0.96));
    const nBay = 12, bayL = L / nBay;
    const jMats = [matJengkiWhite, matJengkiMint, matJengkiWhite, matJengkiOchre];
    /* Pelataran trotoar depan batu alam Jl. Panglima Polim */
    LMK.put(stoneLM, box(f, 0, -(W * 0.5 + 3.2), 0.04, L + 6, 0.16, 7.2), fid);
    for (let i = 0; i < nBay; i++) {
      const u = -L * 0.5 + (i + 0.5) * bayL;
      const bodyM = jMats[i % jMats.length];
      LMK.put(bodyM, box(f, u, 0, 0.16, bayL - 0.18, 6.4, W - 0.6), fid);
      /* Etalase kaca kafe / indie store menyala hangat di lantai dasar */
      LMK.put(matMblocWarm, box(f, u, -(W * 0.5 - 0.25), 0.7, bayL * 0.72, 2.7, 0.35), fid);
      /* Dinding roster beton berpola & ventilasi pentagon Jengki di lantai 2 */
      LMK.put(matRoster,    box(f, u, -(W * 0.5 - 0.12), 4.1, bayL * 0.42, 1.7, 0.36), fid);
      /* Atap pelana miring terakota Jengki (setiap 2 bay bergantian arah/tinggi halus) */
      LMK.put(matTerra, gableRoof(f, u, 0, 6.55, bayL + 0.15, W + 0.8, (i % 2 === 0 ? 2.6 : 2.1)), fid);
      /* Kolom V miring ikonik Jengki (persis foto mbloc.jpg!) menopang kanopi horizontal depan */
      const colFr = frame(...f.P(u - bayL * 0.36, -(W * 0.5 + 2.4)), f.a);
      const colG = new THREE.CylinderGeometry(0.46, 0.22, 3.6, 6);
      colG.rotateZ(0.14); colG.rotateY(colFr.ry); colG.translate(colFr.cx, 1.95, colFr.cz);
      LMK.put(matJengkiWhite, colG, fid);
    }
    /* Kanopi marquee horizontal menerus + pita layar LED media khas pintu masuk M Bloc Space */
    LMK.put(matJengkiWhite, box(f, 0, -(W * 0.5 + 1.8), 3.65, L + 1.5, 0.42, 4.4), fid);
    LMK.put(matMblocMedia,  box(f, 0, -(W * 0.5 + 4.02), 3.85, L * 0.56, 1.15, 0.18), fid);
    /* Logo 3D merah ikonik M BLOC SPACE di atas marquee dengan rangka baja (persis mbloc.jpg!) */
    mountLogoOnFrame(ctx, f, -L * 0.14, -(W * 0.5 + 3.7), 6.25, 11.5, 4.9, Math.PI, logoMBloc, {
      rooftop: { roofY: 4.05, postMat: matCswSteel, fid }, label: 'M Bloc Rooftop M',
    });
  });

  addDet('w659855777', ({ fid, f, o }) => {
    /* M BLOC WANDELGANG, BATU ALAM, DINDING MURAL, BATA ROSTER & AMFITEATER TERBUKA */
    const L = Math.min(46, Math.max(30, o.L * 0.96)), W = Math.min(20, Math.max(14, o.W * 0.94));
    LMK.put(stoneLM,     box(f, 0, 0, 0.05, L, 0.18, W), fid);
    /* Dinding galeri bata ekspos + mural jalanan penuh warna + layar roster beton */
    LMK.put(matBrickRed, box(f, -L * 0.24, W * 0.32, 0.18, L * 0.48, 5.2, 5.5), fid);
    LMK.put(matMural,    box(f, -L * 0.24, W * 0.32 - 2.86, 0.9, L * 0.44, 3.4, 0.16), fid);
    LMK.put(matRoster,   box(f,  L * 0.22, W * 0.34, 0.18, L * 0.42, 3.6, 0.45), fid);
    /* Amfiteater undakan kayu-bata & kanopi kafe berlampu string hangat */
    for (let st = 0; st < 4; st++) {
      LMK.put(st % 2 === 0 ? woodLM : matBrickRed, box(f, L * 0.16, -W * 0.12 + st * 1.15, 0.18 + st * 0.42, 16 - st * 1.2, 0.44, 1.1), fid);
    }
    LMK.put(matMblocWarm, box(f, 0, -W * 0.28, 4.6, L * 0.72, 0.14, 0.14), fid);
    for (let u = -L * 0.36; u <= L * 0.36; u += 8.5) {
      const [tx, tz] = f.P(u, -W * 0.28);
      LMK.put(matCswSteel, cyl(tx, tz, 0.18, 4.5, 0.09, 0.08, 6), fid);
    }
  });

  addDet('w659855773', ({ fid, f, o }) => {
    /* M BLOC CREATIVE WING UTARA (galeri seni, kedai kopi, bata roster & atap miring Jengki) */
    const L = Math.min(92, Math.max(58, o.L * 0.94)), W = Math.min(20, Math.max(14, o.W * 0.92));
    LMK.put(stoneLM,        box(f, 0, 0, 0.04, L + 3, 0.18, W + 3), fid);
    LMK.put(matJengkiWhite, box(f, 0, 0, 0.22, L, 6.8, W), fid);
    LMK.put(matMblocWarm,   box(f, 0, W * 0.5 + 0.06, 0.9, L * 0.86, 2.8, 0.24), fid);
    LMK.put(matRoster,      box(f, 0, W * 0.5 + 0.12, 4.2, L * 0.88, 1.9, 0.32), fid);
    LMK.put(matMural,       box(f, -L * 0.18, -(W * 0.5 + 0.08), 1.0, 22, 4.2, 0.16), fid);
    LMK.put(matTerra,       gableRoof(f, 0, 0, 7.0, L + 0.8, W + 1.2, 2.4), fid);
  });

  addDet('w659855775', ({ fid, f, o }) => {
    /* M BLOC LIVE HOUSE & EKS GUDANG PERCETAKAN UANG PERURI:
       Dinding bata merah ekspos + rangka baja + ATAP GERGAJI (SAWTOOTH SKYLIGHT) industrial asli! */
    const L = Math.min(76, Math.max(48, o.L * 0.94)), W = Math.min(46, Math.max(32, o.W * 0.92));
    LMK.put(matBrickRed,  box(f, 0, 0, 0, L, 10.2, W), fid);
    LMK.put(matCswSteel,  box(f, 0, 0, 10.0, L + 0.8, 0.65, W + 0.8), fid);
    /* Pilaster baja & pintu loading dock industrial + aksen kaca hangat */
    for (let u = -L * 0.44; u <= L * 0.44; u += 9.0) {
      for (const sd of [-1, 1]) LMK.put(matCswSteel, box(f, u, sd * (W * 0.5 + 0.18), 0, 0.55, 10.2, 0.45), fid);
    }
    LMK.put(matMblocWarm, box(f, 0, -(W * 0.5 + 0.12), 1.2, 16, 4.2, 0.25), fid);
    /* 5 bay atap sawtooth (gergaji miring + kaca clerestory utara) */
    const nSaw = 5, sawL = L / nSaw;
    for (let i = 0; i < nSaw; i++) {
      const u = -L * 0.5 + (i + 0.5) * sawL;
      const gSlope = new THREE.BoxGeometry(sawL * 1.06, 0.34, W + 1.0);
      gSlope.rotateZ(0.24);
      gSlope.rotateY(f.ry);
      const [sx, sz] = f.P(u, 0);
      gSlope.translate(sx, 12.1, sz);
      LMK.put(matRoofDark, gSlope, fid);
      LMK.put(matSkylight, box(f, u - sawL * 0.46, 0, 10.5, 0.32, 3.0, W - 0.6), fid);
    }
  });

  /* =========================================================================
     8) TAMAN LITERASI MARTHA CHRISTINA TIAHAHU (-3191.2, 6601.7)
        Persis foto asli taman_literasi.jpg: kolam refleksi teratai melingkar, pulau batu terapung di tengah,
        jembatan aksial berderet lampu bollard hangat, paviliun baca kaca 2 lantai melingkar + dek jalan atap 360°!
     ========================================================================= */
  {
    const cx = -3191.2, cz = 6601.7;
    const fid = addFeat('m', { id: 'jaksel_taman_literasi', n: 'Taman Literasi Martha Christina Tiahahu', t: 'park', h: 7.2 }, [cx, cz], 9);
    /* Alas taman hijau landscraper & healing garden cekung */
    LMK.put(matGrassPark, cyl(cx, cz, 0.04, 0.18, 44.5, 45.2, 48), fid);
    /* Kolam refleksi teratai cekung (r = 18.2 m) + bibir batu andesit */
    LMK.put(stoneLM,     taperedDiscRing(cx, cz, 19.6, 19.6, 18.0, 18.0, 0.14, 0.58, 48), fid);
    LMK.put(matPoolRefl, cyl(cx, cz, 0.16, 0.24, 18.1, 18.1, 44), fid);
    /* Pulau plaza melingkar terapung di tengah kolam (persis taman_literasi.jpg!) + rim cahaya hangat */
    LMK.put(stoneLM,      cyl(cx, cz, 0.24, 0.34, 9.6, 9.4, 36), fid);
    LMK.put(matMblocWarm, new THREE.TorusGeometry(9.5, 0.12, 6, 36).rotateX(Math.PI * 0.5).translate(cx, 0.44, cz), fid);
    /* Jembatan aksial batu alam melintasi kolam (utara-selatan) berderet 12 lampu bollard LED hangat */
    const axFr = frame(cx, cz, 0.22);
    LMK.put(stoneLM, box(axFr, 0, 0, 0.38, 3.6, 0.26, 38.0), fid);
    for (let v = -17.5; v <= 17.5; v += 3.5) {
      if (Math.abs(v) < 9.2) continue;
      for (const sd of [-1, 1]) {
        const [bx, bz] = axFr.P(sd * 1.65, v);
        LMK.put(matCswSteel,  cyl(bx, bz, 0.52, 0.72, 0.10, 0.10, 6), fid);
        LMK.put(matMblocWarm, cyl(bx, bz, 1.15, 0.16, 0.11, 0.11, 6), fid);
      }
    }
    /* Paviliun Literasi 2 lantai berbentuk busur C terbuka (~290°) berkaca penuh + kafe hangat + dek jalan atap berpagar baja */
    const rInP = 19.8, rOutP = 27.2, a0 = -0.58 * Math.PI, a1 = 1.04 * Math.PI, segs = 36;
    const buildArc = (r0, r1, y0, y1) => {
      const pos = [], idx = [];
      for (let i = 0; i <= segs; i++) {
        const a = a0 + (a1 - a0) * (i / segs), ca = Math.cos(a), sa = Math.sin(a);
        pos.push(cx + ca * r1, y1, cz + sa * r1, cx + ca * r0, y1, cz + sa * r0, cx + ca * r1, y0, cz + sa * r1, cx + ca * r0, y0, cz + sa * r0);
      }
      for (let i = 0; i < segs; i++) {
        const p = i * 4, q = (i + 1) * 4;
        idx.push(p, q, q + 1, p, q + 1, p + 1);
        idx.push(p + 2, q + 3, q + 2, p + 2, p + 3, q + 3);
        idx.push(p, p + 2, q + 2, p, q + 2, q);
        idx.push(p + 1, q + 3, p + 3, p + 1, q + 1, q + 3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx); g.computeVertexNormals();
      return g.toNonIndexed();
    };
    LMK.put(matCswWhite,  buildArc(rInP, rOutP, 0.18, 0.62), fid);
    LMK.put(matLitGlass,  buildArc(rInP + 0.65, rOutP - 0.65, 0.62, 4.55), fid);
    LMK.put(matMblocWarm, buildArc(rInP + 0.9, rInP + 1.25, 0.85, 4.30), fid);
    /* Dek atap jalan kaki (rooftop viewing promenade) berpagar baja ramping + kolom beton melingkar */
    LMK.put(matCswWhite,  buildArc(rInP - 0.6, rOutP + 0.8, 4.55, 5.15), fid);
    LMK.put(matCswSteel,  buildArc(rInP - 0.45, rInP - 0.25, 5.15, 6.25), fid);
    LMK.put(matCswSteel,  buildArc(rOutP + 0.45, rOutP + 0.65, 5.15, 6.25), fid);
    for (let i = 0; i <= 14; i++) {
      const a = a0 + (a1 - a0) * (i / 14);
      LMK.put(matCswWhite, cyl(cx + Math.cos(a) * (rInP + 0.2), cz + Math.sin(a) * (rInP + 0.2), 0.2, 4.4, 0.24, 0.24, 8), fid);
    }
    /* HAPUS 100% POHON PALSU ICOSAHEDRON! Ganti dengan 28 Pohon Fisik Berangin Multi-Spesies Asli (trees-wind-bakes.js) + 32 Semak Tropis Berbunga! */
    const litSpecies = [11, 1, 13, 6, 4, 7, 15, 0, 14, 11, 3, 12];
    for (let k = 0; k < 28; k++) {
      const a = (k / 28) * Math.PI * 2;
      const rad = 31.5 + (k % 3) * 4.2;
      const tx = cx + Math.cos(a) * rad, tz = cz + Math.sin(a) * rad;
      _addRealTree(tx, tz, litSpecies[k % litSpecies.length]);
    }
    for (let k = 0; k < 32; k++) {
      const a = (k / 32) * Math.PI * 2 + 0.1;
      const rad = 28.8 + (k % 4) * 3.1;
      const bx = cx + Math.cos(a) * rad, bz = cz + Math.sin(a) * rad;
      const bCol = k % 5 === 0 ? [0.68, 0.24, 0.32] : k % 4 === 0 ? [0.76, 0.62, 0.18] : [0.18, 0.54, 0.22];
      _addBush(bx, bz, a, 1.25 + (k % 3) * 0.25, 0.78 + (k % 2) * 0.28, 1.20, bCol);
    }
    if (!ctx.state.JAKSEL_FOUNTAINS) ctx.state.JAKSEL_FOUNTAINS = [];
    ctx.state.JAKSEL_FOUNTAINS.push([cx, cz, 3.6, 140, 0.36]);
    /* Monolit plakat gerbang Taman Literasi dengan logo resmi menempel rapat */
    const monFr = frame(cx + 12.0, cz + 29.5, 0.12);
    LMK.put(matCswSteel, box(monFr, 0, 0, 0.18, 8.8, 3.1, 0.72), fid);
    mountLogoOnFrame(ctx, monFr, 0, 0.44, 1.8, 8.2, 2.6, 0, logoTamanLit, { mat: matCswSteel, depth: 0.36, fid, label: 'Taman Literasi Monolith' });
  }

  /* =========================================================================
     9) STASIUN MRT BLOK M BCA (w661773063) + PLAZA BLOK M (w121870309 — ZERO FLOATING ROOF!)
     ========================================================================= */
  addDet('w661773063', ({ fid, f, o }) => {
    /* STASIUN MRT BLOK M BCA — 100% OPEN-BAY 3-JALUR (termasuk sepur tengah Ratangga cadangan!) */
    const L = Math.max(154, Math.min(178, o.L));
    const trackClearHalf = 7.6; /* 15.2 m ruang terbuka lebar untuk 3 jalur rel MRT! */
    const platW = 4.8, platV = trackClearHalf + platW * 0.5;
    const totalW = (trackClearHalf + platW + 0.8) * 2; /* ~26.4 m */
    /* 1) Kolom portal beton kangkang di luar badan jalan Jl. Panglima Polim */
    for (let u = -L * 0.44; u <= L * 0.44; u += 16) {
      for (const sd of [-1, 1]) {
        LMK.put(matCswWhite, box(f, u, sd * 10.4, -0.15, 1.75, 6.8, 1.55), fid);
      }
      LMK.put(matCswWhite, box(f, u, 0, 5.85, 1.55, 1.15, 22.4), fid);
    }
    /* 2) Concourse tiket menggantung bersih di bawah rel MRT (y = 6.2 .. 9.6 m) */
    LMK.put(matCswWhite, box(f, 0, 0, 6.20, L * 0.86, 0.55, totalW - 2.6), fid);
    LMK.put(matMrtGlass, box(f, 0, 0, 6.75, L * 0.84, 2.75, totalW - 3.4), fid);
    LMK.put(matCswAlum,  box(f, 0, 0, 9.50, L * 0.90, 0.48, totalW - 1.6), fid);
    /* 3) Peron sisi kembar + PSD kaca + dinding luar + lampu cove hangat — UJUNG UTARA & SELATAN 100% TERBUKA! */
    for (const sd of [-1, 1]) {
      LMK.put(matCswWhite, box(f, 0, sd * platV, 11.20, L * 0.94, 1.35, platW), fid);
      LMK.put(matMrtGlass, box(f, 0, sd * (trackClearHalf + 0.28), 12.55, L * 0.88, 2.05, 0.16), fid);
      LMK.put(matCswAlum,  box(f, 0, sd * (trackClearHalf + 0.28), 14.55, L * 0.88, 0.18, 0.22), fid);
      LMK.put(matMrtGlass, box(f, 0, sd * (totalW * 0.5 - 0.55), 11.40, L * 0.92, 5.85, 0.32), fid);
      LMK.put(matMrtBlue,  box(f, 0, sd * (totalW * 0.5 - 0.15), 17.05, L * 0.96, 1.05, 0.58), fid);
      LMK.put(matCswLed,   box(f, 0, sd * (platV - 0.4), 17.75, L * 0.90, 0.18, 0.95), fid);
      for (let u = -L * 0.45; u <= L * 0.45; u += 12) {
        LMK.put(matCswAlum, box(f, u, sd * (totalW * 0.5 - 0.38), 11.20, 0.44, 6.85, 0.50), fid);
      }
    }
    /* 4) Atap membran lengkung putih terang ikonik Stasiun MRT Blok M BCA (y = 18.0 .. 21.4 m) */
    LMK.put(matMrtCanopy, curvedCanopyRoof(f, L * 0.98, totalW + 3.2, 18.05, 3.25, 14), fid);
    for (let u = -L * 0.46; u <= L * 0.46; u += 11) {
      LMK.put(matCswAlum, box(f, u, 0, 17.85, 0.40, 0.45, totalW + 2.6), fid);
    }
    /* Jembatan kaca langsung menembus ke podium lantai 2 Plaza Blok M (sisi barat) */
    LMK.put(matCswAlum,  box(f, 0, -(totalW * 0.5 + 8.5), 11.2, 14.5, 0.75, 18.0), fid);
    LMK.put(matMrtGlass, box(f, 0, -(totalW * 0.5 + 8.5), 11.95, 13.8, 3.8, 17.2), fid);
    LMK.put(matCswWhite, box(f, 0, -(totalW * 0.5 + 8.5), 15.75, 15.0, 0.65, 18.8), fid);
    /* Logo resmi MRT Blok M BCA menempel rapat */
    mountLogoOnFrame(ctx, f, 0, +(totalW * 0.5 + 0.38), 17.55, 16, 4.0, 0,       logoMrtBca, { mat: matMrtBlue, depth: 0.42, fid, label: 'MRT Blok M BCA East' });
    mountLogoOnFrame(ctx, f, 0, -(totalW * 0.5 + 0.38), 17.55, 16, 4.0, Math.PI, logoMrtBca, { mat: matMrtBlue, depth: 0.42, fid, label: 'MRT Blok M BCA West' });
  });

  addDet('w121870309', ({ fid, cx, cz, ring, f, o }) => {
    /* PLAZA BLOK M — REBUILD TOTAL MENGIKUTI POLIGON OSM ASLI + FOTO ASLI plaza_blokm.jpg!
       HAPUS 100% ATAP TERRACOTTA ORANYE RAKSASA MELAYANG!
       Fasad asli: keramik mosaik abu-ungu pucat (lilac-grey), sudut membulat, kaca vertikal, atap teknis abu gelap + skylight atrium! */
    const H = 39.5;
    const baseR = scaleR(ring, 0.99), mainR = scaleR(ring, 0.96);
    LMK.put(stoneLM,       ext([baseR], 0, 5.2), fid);
    LMK.put(matBlokMLilac, ext([mainR], 5.2, H), fid);
    /* Garis aksen mosaik abu gelap horizontal tiap 2 lantai khas Plaza Blok M (persis plaza_blokm.jpg!) */
    for (let y = 9.5; y <= H - 2.0; y += 7.2) {
      LMK.put(matCswSteel, ext([scaleR(ring, 0.968)], y, y + 0.42), fid);
    }
    /* Parapet atap berongga (hollowRim) agar pelat atap mekanikal abu-abu gelap & 2 skylight kaca atrium terlihat nyata! */
    LMK.put(matBlokMLilac, hollowRim(ring, H - 0.8, H + 1.5, 0.968, 0.915), fid);
    LMK.put(matRoofDark,   ext([scaleR(ring, 0.92)], H - 0.4, H + 0.3), fid);
    LMK.put(matCswSteel,   box(f, -18, 0, H + 0.3, 22, 2.2, 16), fid);
    LMK.put(matSkylight,   box(f,  16, 0, H + 0.3, 28, 2.6, 18), fid);
    LMK.put(matSkylight,   box(f, -44, 0, H + 0.3, 20, 2.2, 14), fid);
    /* Logo retro ikonik Plaza Blok M & Matahari menempel rapat di fasad timur menghadap MRT Blok M BCA! */
    mountLogoFlushOnRing(ctx, mainR, cx, cz, 1, 0, 22.0, 14.5, 10.2, logoPlazaBlokM, {
      off: 0.22, backing: { mat: matBlokMLilac, depth: 0.36, fid }, label: 'Plaza Blok M East',
    });
    mountLogoFlushOnRing(ctx, mainR, cx, cz, 1, 0, 32.8, 12.5, 4.8, logoMatahari, {
      off: 0.26, backing: { mat: matCswSteel, depth: 0.44, fid }, label: 'Matahari Plaza Blok M',
    });
  });

  /* =========================================================================
     10) BLOK M SQUARE (w516775426) & TERMINAL BLOK M HUB (w539176312)
     ========================================================================= */
  addDet('w516775426', ({ fid, ring, f }) => {
    const H = 26.6;
    LMK.put(stoneLM,     ext([scaleR(ring, 0.99)], 0, 4.8), fid);
    LMK.put(matSqCream,  ext([scaleR(ring, 0.96)], 4.8, H - 1.5), fid);
    LMK.put(matMrtGlass, ext([scaleR(ring, 0.968)], 5.4, 9.6), fid);
    for (let y = 13.0; y <= H - 3.0; y += 4.4) {
      LMK.put(matKejagWhite, ext([scaleR(ring, 0.972)], y, y + 0.55), fid);
    }
    LMK.put(matKejagWhite, hollowRim(ring, H - 1.0, H + 1.1, 0.968, 0.915), fid);
    LMK.put(matRoofDark,   ext([scaleR(ring, 0.92)], H - 0.6, H + 0.2), fid);
    /* Kubah skylight kaca melengkung di atrium tengah Blok M Square */
    LMK.put(matSkylight,   curvedCanopyRoof(f, 44, 34, H + 0.4, 5.2, 10), fid);
    LMK.put(matCswSteel,   box(f, -34, 0, H + 0.4, 18, 2.2, 22), fid);
  });

  addDet('w539176312', ({ fid, f, o }) => {
    /* Terminal Blok M Hub: 6 jalur peron bus TransJakarta beratap kanopi sawtooth modern */
    const L = Math.min(340, Math.max(180, o.L * 0.92)), W = Math.min(48, Math.max(32, o.W * 0.90));
    LMK.put(stoneLM, box(f, 0, 0, 0.05, L, 0.28, W), fid);
    const nBays = 6, bayW = W / nBays;
    for (let b = 0; b < nBays; b++) {
      const dv = -W * 0.5 + (b + 0.5) * bayW;
      LMK.put(matCswWhite, box(f, 0, dv, 0.30, L * 0.94, 0.72, 2.6), fid);
      LMK.put(matMrtBlue,  box(f, 0, dv, 5.25, L * 0.94, 0.42, 4.6), fid);
      LMK.put(matCswAlum,  box(f, 0, dv, 5.65, L * 0.96, 0.35, 5.2), fid);
      for (let u = -L * 0.44; u <= L * 0.44; u += 18) {
        LMK.put(matCswSteel, box(f, u, dv, 0.9, 0.36, 4.4, 0.36), fid);
      }
    }
    mountLogoOnFrame(ctx, f, -L * 0.475, 0, 6.2, 12.5, 3.2, -Math.PI * 0.5, logoTJ, { mat: matCswSteel, depth: 0.40, fid, label: 'Terminal Blok M TJ' });
  });

  /* =========================================================================
     11) LITTLE TOKYO MELAWAI (Gerbang Torii kayu & lentera izakaya tertambat rapi di Jl. Melawai VI)
     ========================================================================= */
  {
    const fid = addFeat('m', { id: 'jaksel_little_tokyo', n: 'Little Tokyo Blok M (Melawai)', t: 'commercial', h: 7 }, [-3110, 6780], 8);
    /* Gerbang selamat datang bergaya kayu-vermilion + deretan tiang lentera tertambat di trotoar */
    const gFr = frame(-3146, 6772, 0.04);
    for (const sd of [-1, 1]) LMK.put(matJengkiRed, cyl(...gFr.P(0, sd * 4.2), 0.15, 5.6, 0.24, 0.20, 8), fid);
    LMK.put(matJengkiRed, box(gFr, 0, 0, 5.4, 0.48, 0.42, 10.6), fid);
    LMK.put(matCswSteel,  box(gFr, 0, 0, 5.82, 0.62, 0.18, 11.0), fid);
    for (let i = 0; i < 8; i++) {
      const lx = -3138 + i * 9.5, lz = 6778 + (i % 2 === 0 ? -4.8 : 4.8);
      LMK.put(matCswSteel,     cyl(lx, lz, 0.15, 4.0, 0.08, 0.07, 6), fid);
      LMK.put(matTokyoLantern, new THREE.SphereGeometry(0.46, 10, 8).scale(0.85, 1.35, 0.85).translate(lx, 4.25, lz), fid);
    }
  }

  /* =========================================================================
     12) PENGHIJAUAN FISIK MULTI-SPESIES & SEMAK TROTOAR KEBAYORAN BARU (CSW · KEJAGUNG · M BLOC · BULUNGAN · ASEAN)
         100% masuk ke `ctx.state.TREEDATA` (pohon fisik berangin asli!) + `window.__EXTRA_SHRUBS` (semak rimbun) — NOL pohon palsu!
     ========================================================================= */
  {
    const kbTrees = [
      /* Perimeter & halaman Lapangan Upacara Kejaksaan Agung RI + Gedung Bundar */
      [-3254, 6396, 3], [-3254, 6414, 3], [-3254, 6432, 3], [-3254, 6452, 3], [-3254, 6470, 3],
      [-3296, 6402, 11], [-3296, 6422, 13], [-3296, 6444, 11], [-3296, 6468, 7],
      [-3312, 6486, 6], [-3260, 6492, 11], [-3246, 6508, 13], [-3258, 6532, 7],
      [-3326, 6394, 1], [-3342, 6406, 11], [-3348, 6468, 14], [-3330, 6510, 1],
      [-3270, 6286, 11], [-3306, 6278, 7], [-3360, 6268, 1], [-3398, 6266, 11],
      [-3424, 6246, 3], [-3442, 6226, 11], [-3468, 6258, 1], [-3458, 6328, 7],
      /* Koridor hijau Jl. Sisingamangaraja (Sekretariat ASEAN, PUPR, ATR/BPN, CSW) */
      [-3184, 6190, 11], [-3184, 6162, 13], [-3184, 6132, 11], [-3184, 6100, 7], [-3184, 6066, 11],
      [-3184, 6030, 4],  [-3184, 5994, 11], [-3184, 5958, 7],  [-3184, 5922, 13],
      [-3246, 6178, 11], [-3246, 6146, 7],  [-3246, 6112, 11], [-3246, 6074, 13], [-3246, 6034, 1],
      [-3120, 6198, 3],  [-3090, 6198, 3],  [-3060, 6198, 3],  [-3030, 6198, 11], [-3000, 6198, 14],
      [-3150, 6252, 11], [-3120, 6264, 1],  [-3088, 6268, 13], [-3052, 6264, 11], [-3016, 6252, 7],
      /* Taman sudut luar Simpang CSW (r > 48 m dari pusat simpang — NOL pohon menembus pilar / skybridge CSW!) & koridor Jl. Trunojoyo / Mabes POLRI */
      [-3272, 6278, 11], [-3166, 6276, 13], [-3270, 6176, 11], [-3164, 6178, 4],
      [-2994, 6182, 11], [-2944, 6188, 7],  [-2896, 6192, 11], [-2848, 6188, 13],
      [-2994, 6086, 1],  [-2944, 6082, 11], [-2896, 6084, 6],  [-2848, 6088, 14],
      /* Halaman M Bloc Space, Wandelgang, Jl. Panglima Polim, & Sekitar Blok M Plaza / Square */
      [-3202, 6366, 11], [-3202, 6396, 13], [-3202, 6426, 4],  [-3202, 6456, 11], [-3202, 6486, 7],
      [-3156, 6348, 1],  [-3136, 6442, 11], [-3106, 6462, 12], [-3062, 6448, 13], [-3028, 6442, 11],
      [-3236, 6542, 11], [-3236, 6578, 13], [-3236, 6618, 11], [-3236, 6656, 7],
      [-3358, 6628, 1],  [-3378, 6648, 11], [-3352, 6588, 6],  [-3396, 6596, 13],
      [-3412, 6426, 11], [-3448, 6416, 1],  [-3466, 6454, 7],  [-3458, 6512, 11],
      [-3112, 6686, 11], [-3068, 6686, 13], [-3020, 6686, 4],  [-2956, 6686, 11], [-2892, 6686, 7],
      [-2840, 6692, 11], [-2800, 6754, 13], [-2746, 6774, 11], [-2686, 6764, 1],
    ];
    for (const [tx, tz, sp] of kbTrees) {
      _addRealTree(tx, tz, sp);
      _addBush(tx + 2.2, tz + 1.4, (tx + tz) * 0.1, 1.35, 0.85, 1.25, sp === 13 ? [0.76, 0.60, 0.18] : sp === 4 ? [0.68, 0.26, 0.34] : [0.18, 0.52, 0.21]);
    }
    /* Hamparan semak berbunga di halaman Kejagung, M Bloc, & koridor CSW */
    for (let z = 6396; z <= 6476; z += 7.5) {
      _addBush(-3260, z, 0.1, 1.45, 0.78, 1.25, [0.20, 0.54, 0.22]);
      _addBush(-3292, z, 0.4, 1.40, 0.75, 1.20, z % 15 < 7 ? [0.68, 0.24, 0.30] : [0.18, 0.50, 0.21]);
    }
    for (let z = 6340; z <= 6470; z += 9.0) {
      _addBush(-3194, z, 0.2, 1.25, 0.72, 1.15, [0.22, 0.55, 0.22]);
    }
  }
}
