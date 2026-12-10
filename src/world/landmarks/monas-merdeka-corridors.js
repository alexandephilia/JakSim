import * as THREE from 'three';
import { put3DText } from './text-3d.js';
import { TAMAN_PANDANG_RING } from './monas-park-plan.js';

/**
 * Curated April-May 2025 Google Maps Satellite & Street View verified architecture
 * across Jl. Medan Merdeka Utara (Kemendagri, MA-Kemendagri Gatehouses, Mabesad, Setkab)
 * and Jl. Medan Merdeka Barat (Kemenko Polkam, Kemenkomdigi, Kemenhub, Kemenko Perekonomian,
 * Kemendes, RRI, Kemenko PMK, Bank Mandiri Merdeka Barat, Kemhan West Annex).
 *
 * Every entry sets `own: true` and is paired 1:1 with a literal `addDet('<id>', ...)` builder below.
 * Zero new `patch()` shader keys — 100% shared `archSolidPBR`, `archGlassPBR`, `lampLM`, `lbGlow`, `goldM`.
 */
export const MONAS_MERDEKA_CORRIDOR_CURATION = {
  /* ---- JL. MEDAN MERDEKA UTARA: PURGE MISPLACED KAMPUNG HOUSES & DETAIL KEMENDAGRI + MABESAD + SETKAB ---- */
  w1047010270: { n: 'Pos Pengamanan & Gerbang Timur Mahkamah Agung RI', h: 3.8, st: 3, t: 'government_office', own: true, note: 'Paviliun pos pengamanan & portal gerbang timur Mahkamah Agung RI di tepi Jl. Veteran II (Apr 2025 Street View): massa rendah atap datar putih-granit, jendela kaca gelap, & pagar besi tempa seremonial.' },
  w1047010271: { n: 'Paviliun Keamanan Timur Mahkamah Agung RI', h: 3.6, st: 3, t: 'government_office', own: true, note: 'Paviliun keamanan & utilitas rendah kompleks timur Mahkamah Agung RI beratap dak beton gelap & parapet putih.' },
  w492890848:  { n: 'Pos Pengamanan & Gerbang Barat Kemendagri RI', h: 3.8, st: 3, t: 'government_office', own: true, note: 'Pos pengamanan barat Kementerian Dalam Negeri RI di sudut Jl. Veteran II & Jl. Medan Merdeka Utara: gardu beton putih datar & kanopi inspeksi kendaraan.' },
  w492890846:  { n: 'Portal Masuk Barat Kementerian Dalam Negeri RI', h: 3.6, st: 3, t: 'government_office', own: true, note: 'Portal masuk kendaraan & gardu protokol sisi barat halaman Kementerian Dalam Negeri RI.' },
  w28706103:   { n: 'Kementerian Dalam Negeri Republik Indonesia · Gedung Utama', h: 31.5, st: 3, t: 'government_office', own: true, note: 'Gedung Utama Kementerian Dalam Negeri RI (Jl. Medan Merdeka Utara No. 7): blok modernis putih pracetak 8 lantai ber-grid jendela persegi menjorok, kornis chamfer lebar bertuliskan 3D KEMENTERIAN DALAM NEGERI, & dak atap gelap ber-parapet rongga.' },
  w492890870:  { n: 'Kementerian Dalam Negeri RI · Menara Seremonial Timur', h: 34.0, st: 3, t: 'government_office', own: true, note: 'Menara Seremonial Timur Kemendagri RI (Apr 2025 Street View): menara vertikal putih monolitik diapit dua pilaster sudut arang penuh, mahkota kornis ber-slot gelap dengan tiang antena putih, & lambang Garuda-Kemendagri 3D monumental menghadap Monas.' },
  w292266495:  { n: 'Kementerian Dalam Negeri RI · Gedung B (Sekretariat Jenderal)', h: 28.0, st: 3, t: 'government_office', own: true, note: 'Gedung Sekretariat Jenderal Kemendagri RI (8 lantai): grid fasad beton putih pracetak serasi Gedung Utama & atap dak MEP.' },
  w493608147:  { n: 'Kementerian Dalam Negeri RI · Gedung C', h: 35.0, st: 3, t: 'government_office', own: true, note: 'Gedung C Kompleks Kementerian Dalam Negeri RI (10 lantai): menara perkantoran negara putih-abu ber-pita kaca tersembunyi & parapet rongga.' },
  w493608165:  { n: 'Kementerian Dalam Negeri RI · Gedung F (Utara)', h: 35.0, st: 3, t: 'government_office', own: true, note: 'Gedung F sisi utara Kompleks Kementerian Dalam Negeri RI (10 lantai).' },
  w492891133:  { n: 'Paviliun Pelayanan & Gerbang Timur Kemendagri RI', h: 7.5, st: 3, t: 'government_office', own: true, note: 'Paviliun pelayanan publik & gerbang timur Kemendagri RI menghadap Jl. Medan Merdeka Utara.' },
  w292266501:  { n: 'Markas Besar TNI Angkatan Darat (Mabesad) · Sayap Depan', h: 12.5, st: 3, t: 'government_office', own: true, note: 'Markas Besar TNI AD (Jl. Veteran No. 5 / Jl. Medan Merdeka Utara): bangunan bergaya kolonial-klasik batu pasir hangat ber-lengkung masuk agung & atap limasan gelap.' },
  w28756545:   { n: 'Markas Besar TNI Angkatan Darat (Mabesad) · Gedung Utama', h: 15.0, st: 3, t: 'government_office', own: true, note: 'Gedung Utama Markas Besar TNI AD ber-selasar kolonade krem-batu pasir & atap limasan gelap.' },
  w28706202:   { n: 'Kementerian Sekretariat Negara · Sekretariat Kabinet RI', h: 18.5, st: 3, t: 'government_office', own: true, note: 'Gedung Sekretariat Kabinet RI (Jl. Veteran / Merdeka Utara barat): arsitektur kenegaraan putih-krem ber-pilaster klasik, jendela menjorok, & atap limasan terakota.' },

  /* ---- JL. MEDAN MERDEKA BARAT: KEMENKO POLKAM, KOMDIGI, KEMENHUB, PEREKONOMIAN, RRI, PMK & SKYLINE ---- */
  w492953272:  { n: 'Kementerian Koordinator Bidang Politik dan Keamanan RI · Pendopo Utama', h: 12.5, st: 3, t: 'government_office', own: true, note: 'Pendopo Utama Kemenko Polkam RI (Jl. Medan Merdeka Barat No. 15, Apr 2025 Street View): paviliun seremonial beratap joglo limasan arang gelap ikonik di atas selasar putih & monumen Garuda emas.' },
  w28932386:   { n: 'Kementerian Koordinator Bidang Politik dan Keamanan RI · Gedung Kantor', h: 24.5, st: 3, t: 'government_office', own: true, note: 'Gedung Kantor Kemenko Polkam RI (7 lantai): fasad putih modernis ber-pita horizontal rapi, jendela gelap tersembunyi, & atap dak parapet rongga.' },
  w28932388:   { n: 'Kementerian Koordinator Bidang Politik dan Keamanan RI · Menara Belakang', h: 68.0, st: 3, t: 'government_office', own: true, note: 'Menara perkantoran tinggi kompleks Kemenko Polkam RI (18 lantai) ber-grid batu terang & kaca gelap tersembunyi.' },
  w497570494:  { n: 'Paviliun Protokol Kemenko Polkam RI', h: 10.5, st: 3, t: 'government_office', own: true, note: 'Paviliun protokol selatan Kompleks Kemenko Polkam RI beratap limasan arang.' },
  w28717125:   { n: 'Kementerian Komunikasi dan Digital RI (Kemenkomdigi · Gedung Utama)', h: 26.5, st: 3, t: 'government_office', own: true, note: 'Gedung Utama Kementerian Komunikasi dan Digital RI (Jl. Medan Merdeka Barat No. 9, Apr 2025 Street View): atap kanopi overstek putih melebar monumental ber-tulisan 3D KOMDIGI RI, 7 lantai pita putih-kaca biru langit, layar videotron biru raksasa, & kanopi membran lengkung.' },
  w497570504:  { n: 'Kementerian Komunikasi dan Digital RI · Gedung Belakang', h: 25.0, st: 3, t: 'government_office', own: true, note: 'Gedung belakang Kompleks Kementerian Komunikasi dan Digital RI ber-pita jendela biru & dak MEP.' },
  w497570502:  { n: 'Kementerian Perhubungan RI · Gedung Karya (Menara Prow)', h: 41.0, st: 3, t: 'government_office', own: true, note: 'Gedung Karya Kementerian Perhubungan RI (Jl. Medan Merdeka Barat No. 8, Apr 2025 Street View): fasad putih bertingkat ber-siluet haluan V / chevron horizontal mencolok & taman palem raja.' },
  w497570501:  { n: 'Kementerian Perhubungan RI · Gedung Cipta & Karsa (Menara Utama)', h: 80.5, st: 3, t: 'government_office', own: true, note: 'Menara Utama Kementerian Perhubungan RI (23 lantai, 80,5 m): menara putih-gading modernis ber-kisi horizontal halus & mahkota bertuliskan 3D KEMENTERIAN PERHUBUNGAN.' },
  w656103596:  { n: 'Kementerian Perhubungan RI · Sayap Selatan', h: 21.0, st: 3, t: 'government_office', own: true, note: 'Sayap selatan Kompleks Kementerian Perhubungan RI ber-pita putih & kaca tersembunyi.' },
  w496843542:  { n: 'Kementerian Koordinator Bidang Perekonomian (Merdeka Barat)', h: 56.0, st: 3, t: 'government_office', own: true, note: 'Menara kaca biru reflektif 15 lantai koridor Jl. Medan Merdeka Barat utara Kemenhub (Apr 2025 Street View).' },
  w121716538:  { n: 'Kementerian Desa PDTT · Gedung Merdeka Barat', h: 38.5, st: 3, t: 'government_office', own: true, note: 'Gedung perkantoran negara 10 lantai ber-pilaster batu krem & kisi peneduh horizontal.' },
  w122152287:  { n: 'Radio Republik Indonesia (RRI Pusat)', h: 28.0, st: 3, t: 'government_office', own: true, note: 'Kantor Pusat Radio Republik Indonesia (Jl. Medan Merdeka Barat No. 4-5): gedung penyiaran putih-biru ber-tulisan 3D RRI, parabola satelit, & menara pemancar.' },
  w122152251:  { n: 'Radio Republik Indonesia · Gedung Studio & Auditorium', h: 35.0, st: 3, t: 'government_office', own: true, note: 'Gedung Studio & Auditorium RRI Pusat (10 lantai) ber-dak gelap & parapet rongga.' },
  w493617133:  { n: 'Kementerian Koordinator Bidang Pembangunan Manusia dan Kebudayaan (Kemenko PMK)', h: 52.5, st: 3, t: 'government_office', own: true, note: 'Kemenko PMK RI (Jl. Medan Merdeka Barat No. 3, Apr 2025 Street View): paviliun cagar budaya 2 lantai beratap limasan terakota di depan menara 14 lantai putih-krem simetris bermahkota atap kantilever gelap & huruf 3D emas KEMENKO PMK.' },
  w656103603:  { n: 'Kemenko PMK RI · Sayap Barat', h: 52.5, st: 3, t: 'government_office', own: true, note: 'Sayap belakang menara Kemenko PMK RI serasi menara utama dengan dak MEP & parapet rongga.' },
  w122152097:  { n: 'Gedung Bank Mandiri · Jl. Tanah Abang Timur / Merdeka Barat', h: 42.0, st: 3, t: 'office', own: true, note: 'Gedung perkantoran modern 11 lantai ber-grid batu granit terang, kaca biru tua tersembunyi, & mahkota parapet rongga.' },
  w492953263:  { n: 'Kompleks Kementerian Pertahanan RI · Gedung Sayap Barat', h: 63.0, st: 3, t: 'government_office', own: true, note: 'Menara perkantoran 17 lantai sisi barat kompleks Kemhan RI ber-fasad putih-abu tegas & dak atap gelap ber-MEP.' },
};

export function initMonasMerdekaCorridors(ctx) {
  const { frame, hollowParapet, polyLimasan, safeInset } = ctx.LK;
  const {
    LMK, OCC, ORN, WORLD_ANCHORS,
    addDet, archGlassPBR, archSolidPBR, box, centroid, cyl, edges, ext,
    goldM, insetRing, lampLM, lbGlow, matAndesite, matDarkCharc, matLeafD, matLeafL,
    matTerra, matWhiteClean, monasMarble, monasPlazaMat, obbOf,
    spireM, stoneLM, tileM, w1PO, waterMat, woodLM,
  } = ctx;

  /* ---- Shared PBR Material Palette (100% archSolidPBR / archGlassPBR -> ZERO new patch() keys!) ---- */
  const matCivicWhite = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xeeeae2, roughness: 0.44, metalness: 0.04 }), 'mmCivWht', { scale: 0.34, wetK: 0.18 });
  const matCivicSand  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xcab89e, roughness: 0.54, metalness: 0.05 }), 'mmCivSnd', { scale: 0.36, wetK: 0.20 });
  const matCivicSlate = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x30363f, roughness: 0.64, metalness: 0.14 }), 'mmCivSlt', { scale: 0.44, wetK: 0.24 });
  const matCivicIron  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1b2024, roughness: 0.44, metalness: 0.56 }), 'mmCivIrn', { scale: 0.38, wetK: 0.18 });
  const matCivicAlu   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xcbd2da, roughness: 0.30, metalness: 0.58 }), 'mmCivAlu', { scale: 0.34, wetK: 0.14 });
  const matCivicNavy  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x153566, roughness: 0.36, metalness: 0.22 }), 'mmCivNav', { scale: 0.36, wetK: 0.18 });
  const matCivicRed   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb62024, roughness: 0.44, metalness: 0.08 }), 'mmCivRed', { scale: 0.38, wetK: 0.18 });
  const matCivicBrick = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9b5649, roughness: 0.78, metalness: 0.03 }), 'mmBrick',  { scale: 0.42, wetK: 0.28 });
  const matCivicGrass = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b6e2f, roughness: 0.88, metalness: 0.02 }), 'mmGrass',  { scale: 0.48, wetK: 0.26 });
  const matBikeGreen  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2a8858, roughness: 0.74, metalness: 0.03 }), 'mmBikeGn', { scale: 0.42, wetK: 0.26 });
  const matAsphDark   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2d3138, roughness: 0.82, metalness: 0.04 }), 'mmAsphD',  { scale: 0.44, wetK: 0.30 });
  const matHazardYel  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe2a820, roughness: 0.48, metalness: 0.08 }), 'mmHazYel', { scale: 0.38, wetK: 0.18 });
  const matBlueGlass  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1e5c8e, roughness: 0.06, metalness: 0.18, ...w1PO }), 'mmBluGls', { floorH: 3.7, bayW: 2.1, envBoost: 1.95, nightLit: 1.25 });
  const matDarkGlass  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x192b3a, roughness: 0.07, metalness: 0.18, ...w1PO }), 'mmDrkGls', { floorH: 3.6, bayW: 2.0, envBoost: 1.80, nightLit: 1.35 });
  const matCarBlack   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1d2128, roughness: 0.22, metalness: 0.54 }), 'mmCarBlk', { scale: 0.30, wetK: 0.16 });
  const matCarSilver  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc4cbd2, roughness: 0.26, metalness: 0.56 }), 'mmCarSlv', { scale: 0.30, wetK: 0.16 });
  const matCarBlue    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1b79cc, roughness: 0.26, metalness: 0.44 }), 'mmCarBlu', { scale: 0.30, wetK: 0.16 });

  const pickFacingEdge = (ring, cx, cz, dirX, dirZ, minL = 8) => {
    const es = edges(ring, minL);
    let best = null, bestS = -1e9;
    for (const e of es) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
      const sc = (nx * dirX + nz * dirZ) * 3.0 + Math.min(e.l, 55) * 0.025;
      if (sc > bestS) { bestS = sc; best = { ...e, ox: nx, oz: nz, mx, mz }; }
    }
    return best;
  };

  /* Recessed dark waterproof roof deck + hollow architectural parapet + screened MEP house */
  const finishFifthFacade = (ring, o, H, wallMat, fid, opts = {}) => {
    const parH = opts.parH ?? 1.15;
    const thick = opts.thick ?? 1.15;
    const mepH = opts.mepH ?? 2.4;
    LMK.put(matCivicSlate, ext([ring], H - 0.55, H + 0.05), fid);
    LMK.put(wallMat, hollowParapet(ring, H - 0.50, H + parH, 0.12, thick), fid);
    if (opts.capMat) LMK.put(opts.capMat, hollowParapet(ring, H + parH - 0.12, H + parH + 0.12, 0.18, thick + 0.12), fid);
    const mw = Math.min(18, Math.max(5.5, (o.u1 - o.u0) * 0.38));
    const md = Math.min(14, Math.max(4.5, (o.v1 - o.v0) * 0.36));
    const um = (o.u0 + o.u1) * 0.5, vm = (o.v0 + o.v1) * 0.5;
    if (mw >= 5.0 && md >= 4.2 && !opts.noMep) {
      LMK.put(matCivicSlate, box(o, um, vm, H + 0.05, mw, mepH, md), fid);
      LMK.put(matCivicIron,  box(o, um, vm, H + 0.05 + mepH, mw + 0.24, 0.18, md + 0.24), fid);
      /* Subtle recessed louver bands on penthouse sides (matte dark — ZERO specular white-cube bloom!) */
      LMK.put(matCivicIron,  box(o, um, vm, H + 0.45, mw + 0.12, mepH * 0.45, md * 0.72), fid);
      if (opts.skylight) {
        LMK.put(matBlueGlass, box(o, um + mw * 0.65, vm, H + 0.05, Math.min(8.0, mw * 0.45), 0.75, Math.min(6.0, md * 0.55)), fid);
      }
    }
  };

  /* Lightweight merged parked sedan/bus strictly off-road in civic lots & IRTI */
  const putParkedCar = (wx, wz, yaw, matBody, y0 = 0.16, isBus = false) => {
    const fc = frame(wx, wz, yaw);
    const len = isBus ? 10.6 : 4.45, wid = isBus ? 2.45 : 1.82, h = isBus ? 3.15 : 1.44;
    if (isBus) {
      LMK.put(matBody,     box(fc, 0, 0, y0 + 0.36, len, h * 0.42, wid), -1);
      LMK.put(matDarkGlass, box(fc, 0.12, 0, y0 + 0.36 + h * 0.40, len * 0.94, h * 0.34, wid * 0.96), -1);
      LMK.put(matCivicWhite, box(fc, 0, 0, y0 + 0.36 + h * 0.74, len * 0.96, 0.26, wid * 0.94), -1);
      LMK.put(matCivicAlu, box(fc, 0, 0, y0 + 0.36 + h * 0.82, len * 0.44, 0.28, wid * 0.56), -1);
    } else {
      LMK.put(matBody,     box(fc, 0, 0, y0 + 0.24, len, h * 0.44, wid), -1);
      LMK.put(matDarkGlass, box(fc, -0.18, 0, y0 + 0.24 + h * 0.42, len * 0.54, h * 0.36, wid * 0.86), -1);
      LMK.put(matBody,     box(fc, -0.18, 0, y0 + 0.24 + h * 0.78, len * 0.48, 0.08, wid * 0.82), -1);
    }
    LMK.put(lbGlow,      box(fc,  len * 0.50, 0, y0 + 0.54, 0.06, 0.16, wid * 0.70), -1);
    LMK.put(matCivicRed, box(fc, -len * 0.50, 0, y0 + 0.54, 0.06, 0.16, wid * 0.70), -1);
  };

  /* Modern curved silver Merdeka boulevard PJU streetlamp + glowing warm LED head */
  const putBoulevardLamp = (wx, wz, yaw, twin = false, hPole = 7.4) => {
    const fl = frame(wx, wz, yaw);
    LMK.put(matCivicSlate, cyl(wx, wz, -0.12, 0.62, 0.24, 0.18, 6), -1);
    LMK.put(matCivicAlu,   cyl(wx, wz, 0.48, hPole, 0.095, 0.065, 6), -1);
    if (twin) {
      LMK.put(matCivicAlu, box(fl, 0, 0, hPole + 0.32, 0.10, 0.12, 2.95), -1);
      for (const dv of [-1.42, 1.42]) {
        LMK.put(matCivicSlate, box(fl, 0, dv, hPole + 0.26, 0.34, 0.14, 0.68), -1);
        LMK.put(lbGlow,        box(fl, 0, dv, hPole + 0.18, 0.28, 0.07, 0.56), -1);
      }
    } else {
      LMK.put(matCivicAlu,   box(fl, 0, 0.78, hPole + 0.32, 0.09, 0.12, 1.65), -1);
      LMK.put(matCivicSlate, box(fl, 0, 1.55, hPole + 0.26, 0.32, 0.14, 0.66), -1);
      LMK.put(lbGlow,        box(fl, 0, 1.55, hPole + 0.18, 0.26, 0.07, 0.54), -1);
    }
  };

  /* Classic Monas/Merdeka twin-globe heritage park lantern */
  const putParkLantern = (wx, wz, y0 = 0.16, h = 4.4) => {
    LMK.put(spireM, cyl(wx, wz, y0 - 0.12, 0.65, 0.24, 0.17, 6), -1);
    LMK.put(spireM, cyl(wx, wz, y0 + 0.50, h - 0.50, 0.085, 0.055, 6), -1);
    LMK.put(spireM, new THREE.BoxGeometry(1.05, 0.08, 0.08).translate(wx, y0 + h - 0.10, wz), -1);
    for (const sd of [-0.46, 0.46]) {
      LMK.put(lampLM, new THREE.SphereGeometry(0.24, 7, 6).translate(wx + sd, y0 + h + 0.12, wz), -1);
      LMK.put(goldM,  new THREE.ConeGeometry(0.26, 0.16, 7).translate(wx + sd, y0 + h + 0.34, wz), -1);
    }
  };

  /* ============================================================================
     PART 1: JL. MEDAN MERDEKA UTARA — PURGE KAMPUNG HOUSES + KEMENDAGRI + MABESAD
     ============================================================================ */

  /* 1A) 4 Sleek Civic Security Gatehouses & Portals flanking Jl. Veteran II (replaces 2 ugly kampung houses in Screenshot 3!) */
  const buildCivicGatehouse = (id, H = 3.6) => {
    addDet(id, ({ fid, ring, o, cx, cz, scaleR }) => {
      LMK.put(matAndesite,   ext([scaleR(ring, 1.03)], -0.18, 0.55), fid);
      LMK.put(matDarkGlass,  ext([safeInset(ring, 0.46) || scaleR(ring, 0.92)], 1.20, H - 0.85), fid);
      LMK.put(matCivicWhite, ext([ring], 0.55, 1.25), fid);
      LMK.put(matCivicWhite, ext([ring], H - 0.95, H - 0.45), fid);
      for (const e of edges(ring, 2.5)) {
        LMK.put(matCivicWhite, box(e.fr, 0.4, -0.16, 0.55, 0.65, H - 0.95, 0.32), fid);
        LMK.put(matCivicWhite, box(e.fr, e.l - 0.4, -0.16, 0.55, 0.65, H - 0.95, 0.32), fid);
      }
      /* Flat projecting cantilevered civic canopy roof + dark waterproof top + warm soffit light */
      LMK.put(matCivicWhite, ext([scaleR(ring, 1.12)], H - 0.45, H + 0.08), fid);
      LMK.put(matCivicSlate, ext([scaleR(ring, 1.04)], H + 0.06, H + 0.24), fid);
      LMK.put(lbGlow, box(o, (o.u0 + o.u1) * 0.5, (o.v0 + o.v1) * 0.5, H - 0.52, (o.u1 - o.u0) * 0.55, 0.08, (o.v1 - o.v0) * 0.55), fid);
    });
  };
  buildCivicGatehouse('w1047010270', 3.8);
  buildCivicGatehouse('w1047010271', 3.6);
  buildCivicGatehouse('w492890848', 3.8);
  buildCivicGatehouse('w492890846', 3.6);

  /* 1B) KEMENTERIAN DALAM NEGERI RI — GEDUNG UTAMA (w28706103, 31.5 m, Apr 2025 Street View step_47_shot_1!) */
  addDet('w28706103', ({ fid, ring, o, cx, cz, scaleR }) => {
    const H = 31.5;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.005)], -0.18, 2.6), fid);
    LMK.put(matDarkGlass,  ext([scaleR(ring, 0.980)], 2.6, H - 3.6), fid);
    for (let y = 2.6; y < H - 3.6; y += 3.55) {
      LMK.put(matCivicWhite, ext([scaleR(ring, 1.002)], y, y + 1.55), fid);
    }
    /* Deep precast vertical mullions framing crisp square punched windows on all 4 facades */
    for (const e of edges(ring, 6)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      for (let s = 1.6; s < e.l - 1.0; s += 3.2) {
        LMK.put(matCivicWhite, box(e.fr, s, -0.26 * outS, 2.6, 0.76, H - 6.0, 0.52), fid);
      }
    }
    /* Signature chamfered white cornice fascia crown + true 3D dark-navy "KEMENTERIAN DALAM NEGERI" channel letters! */
    LMK.put(matCivicWhite, ext([scaleR(ring, 1.018)], H - 3.6, H), fid);
    finishFifthFacade(ring, o, H, matCivicWhite, fid, { parH: 1.35, capMat: matCivicSlate, mepH: 2.8, skylight: true });
    const eSouth = pickFacingEdge(ring, cx, cz, 0, 1, 12);
    if (eSouth) {
      const fS = frame(eSouth.mx + eSouth.ox * 0.75, eSouth.mz + eSouth.oz * 0.75, Math.atan2(-eSouth.ox, eSouth.oz));
      LMK.put(matCivicWhite, box(fS, 0, 0, H + 0.15, Math.min(eSouth.l * 0.88, 34.0), 2.35, 0.85), fid);
      put3DText(LMK, matCivicNavy, 'KEMENTERIAN DALAM NEGERI', eSouth.mx + eSouth.ox * 1.24, H + 0.72, eSouth.mz + eSouth.oz * 1.24, eSouth.ox, eSouth.oz, 1.15, 0.24, fid, 0.14, 0.10);
      /* Deeply embedded ceremonial forecourt apron + vehicle drop-off canopy */
      LMK.put(stoneLM,       box(fS, 0, 10.5, -0.18, Math.min(eSouth.l * 1.15, 58.0), 0.34, 22.0), fid);
      LMK.put(matCivicWhite, box(fS, 0, 3.8, 4.4, 14.0, 0.75, 6.8), fid);
      LMK.put(lbGlow,        box(fS, 0, 3.8, 4.30, 11.5, 0.08, 4.8), fid);
      for (const du of [-5.8, 5.8]) LMK.put(matCivicWhite, box(fS, du, 6.4, -0.18, 0.85, 4.6, 0.85), fid);
    }
  });

  /* 1C) KEMENDAGRI ICONIC EAST CEREMONIAL TOWER (w492890870 — 1:1 Apr 2025 Street View step_47_shot_1!)
         Wing base + rising square vertical ceremonial tower framed by twin full-height charcoal edge pilasters,
         dark-slotted cantilevered attic crown, tall white antenna mast, & HUGE sculpted 3D Kemendagri crest! */
  addDet('w492890870', ({ fid, ring, o, cx, cz, scaleR }) => {
    const H = 28.0;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.005)], -0.18, 2.6), fid);
    LMK.put(matDarkGlass,  ext([scaleR(ring, 0.980)], 2.6, H - 2.2), fid);
    for (let y = 2.6; y < H - 2.2; y += 3.6) LMK.put(matCivicWhite, ext([scaleR(ring, 1.002)], y, y + 1.65), fid);
    finishFifthFacade(ring, o, H, matCivicWhite, fid, { parH: 1.15, capMat: matCivicSlate, mepH: 2.0 });
    /* Rising iconic square vertical ceremonial tower block on South frontage facing Monas (Apr 2025 step_47_shot_1!) */
    const eSouth = pickFacingEdge(ring, cx, cz, 0, 1, 10);
    if (eSouth) {
      const TH = 41.0, tW = 16.5, tD = 13.5;
      const fT = frame(eSouth.mx - eSouth.ox * 5.8, eSouth.mz - eSouth.oz * 5.8, Math.atan2(-eSouth.ox, eSouth.oz));
      LMK.put(matCivicWhite, box(fT, 0, 0, 2.2, tW, TH - 5.2, tD), fid);
      for (const sd of [-1, 1]) {
        LMK.put(matCivicIron, box(fT, sd * (tW * 0.5 - 0.55), tD * 0.5 - 0.10, 2.2, 1.25, TH - 5.0, 0.95), fid);
      }
      /* Projecting dark-slotted attic cornice crown (step_47_shot_1!) */
      LMK.put(matCivicSlate, box(fT, 0, 0, TH - 3.6, tW + 1.8, 0.85, tD + 1.6), fid);
      LMK.put(matCivicWhite, box(fT, 0, 0, TH - 2.75, tW + 2.4, 3.05, tD + 2.0), fid);
      LMK.put(matCivicSlate, box(fT, 0, 0, TH + 0.30, tW + 1.4, 0.35, tD + 1.2), fid);
      for (let su = -tW * 0.42; su <= tW * 0.42; su += 2.5) {
        LMK.put(matCivicIron, box(fT, su, tD * 0.5 + 0.96, TH - 2.05, 0.95, 1.55, 0.24), fid);
      }
      /* HUGE sculpted 3D Kemendagri Garuda / Shield Crest mounted squarely on the vertical white tower facing Monas! */
      const crY = TH * 0.64;
      LMK.put(matCivicSlate, box(fT, 0, tD * 0.5 + 0.16, crY - 3.4, 5.6, 7.4, 0.38), fid);
      LMK.put(goldM,         box(fT, 0, tD * 0.5 + 0.36, crY - 3.1, 4.9, 6.5, 0.28), fid);
      LMK.put(matCivicRed,   box(fT, 0, tD * 0.5 + 0.52, crY - 1.4, 2.6, 3.1, 0.22), fid);
      LMK.put(matCivicWhite, box(fT, 0, tD * 0.5 + 0.52, crY - 2.6, 2.6, 1.4, 0.22), fid);
      LMK.put(lbGlow,        box(fT, 0, tD * 0.5 + 0.45, crY - 4.1, 5.2, 0.14, 0.24), fid);
      ORN.garuda(fT, 0, tD * 0.5 + 0.58, crY + 2.3, 1.32, fid);
      const [mxT, mzT] = fT.P(0, 0);
      LMK.put(matCivicAlu, cyl(mxT, mzT, TH + 0.6, 17.5, 0.24, 0.06, 8), fid);
    }
  });

  /* 1D) Cohesive Kemendagri Campus Wings (w292266495, w493608147, w493608165, w492891133) */
  const buildKemendagriWing = (id, H) => {
    addDet(id, ({ fid, ring, o, cx, cz, scaleR }) => {
      LMK.put(matAndesite,  ext([scaleR(ring, 1.004)], -0.18, 2.2), fid);
      LMK.put(matDarkGlass, ext([scaleR(ring, 0.982)], 2.2, H - 1.4), fid);
      for (let y = 2.2; y < H - 1.4; y += 3.6) LMK.put(matCivicWhite, ext([scaleR(ring, 1.002)], y, y + 1.55), fid);
      for (const e of edges(ring, 8)) {
        const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
        const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
        for (let s = 2.4; s < e.l - 1.6; s += 4.2) {
          LMK.put(matCivicWhite, box(e.fr, s, -0.22 * outS, 2.2, 0.58, H - 3.6, 0.42), fid);
        }
      }
      finishFifthFacade(ring, o, H, matCivicWhite, fid, { parH: 1.15, capMat: matCivicSlate, mepH: H > 15 ? 2.4 : 1.4 });
    });
  };
  buildKemendagriWing('w292266495', 28.0);
  buildKemendagriWing('w493608147', 35.0);
  buildKemendagriWing('w493608165', 35.0);
  buildKemendagriWing('w492891133', 7.5);

  /* 1E) Mabes TNI AD (w292266501, w28756545) & Sekretariat Kabinet RI (w28706202) */
  const buildIndiesCivic = (id, H, wallMat, roofMat) => {
    addDet(id, ({ fid, ring, o, cx, cz, scaleR }) => {
      LMK.put(matAndesite,  ext([scaleR(ring, 1.005)], -0.18, 1.6), fid);
      LMK.put(matDarkGlass, ext([scaleR(ring, 0.980)], 1.6, H - 1.2), fid);
      for (let y = 1.6; y < H - 1.2; y += 3.6) LMK.put(wallMat, ext([scaleR(ring, 1.002)], y, y + 1.45), fid);
      for (const e of edges(ring, 6)) {
        const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
        const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
        for (let s = 2.0; s < e.l - 1.2; s += 3.8) {
          LMK.put(wallMat, box(e.fr, s, -0.26 * outS, 1.6, 0.72, H - 2.6, 0.48), fid);
        }
      }
      LMK.put(wallMat, ext([scaleR(ring, 1.015)], H - 1.2, H), fid);
      LMK.put(roofMat, polyLimasan(ring, H, 3.8, 0.45, 6.2, 5), fid);
    });
  };
  buildIndiesCivic('w292266501', 12.5, matCivicSand, tileM);
  buildIndiesCivic('w28756545',  15.0, matCivicSand, tileM);
  buildIndiesCivic('w28706202',  18.5, matCivicWhite, tileM);

  /* ============================================================================
     PART 2: JL. MEDAN MERDEKA BARAT — KEMENKO POLKAM, KOMDIGI, KEMENHUB, RRI, PMK
     ============================================================================ */

  /* 2A) KEMENKO POLKAM RI — DRAMATIC DARK-CHARCOAL JOGLO PAVILION (w492953272 — Apr 2025 Street View step_14_shot_4!) */
  addDet('w492953272', ({ fid, ring, o, cx, cz, scaleR }) => {
    const H = 8.4;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.006)], -0.18, 1.4), fid);
    LMK.put(matDarkGlass,  ext([scaleR(ring, 0.975)], 1.4, H - 0.8), fid);
    LMK.put(matCivicWhite, ext([scaleR(ring, 1.004)], 1.4, 3.0), fid);
    LMK.put(matCivicWhite, ext([scaleR(ring, 1.004)], H - 1.2, H), fid);
    for (const e of edges(ring, 6)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      for (let s = 2.0; s < e.l - 1.5; s += 3.8) LMK.put(matCivicWhite, box(e.fr, s, -0.28 * outS, 1.4, 0.65, H - 2.4, 0.52), fid);
    }
    /* Signature steep charcoal-black Joglo pyramid ceremonial roof (step_14_shot_4.png!) */
    LMK.put(matCivicSlate, polyLimasan(ring, H, 5.4, 0.85, 7.5, 6), fid);
    const inJ = (insetRing && insetRing(ring, 4.5)) || scaleR(ring, 0.65);
    LMK.put(matCivicIron,  polyLimasan(inJ, H + 4.4, 3.2, 0.25, 4.5, 4), fid);
    /* Embedded ceremonial forecourt + white-pier white wrought-iron fence + dark granite Garuda monolith facing Merdeka Barat (+X) */
    const eEast = pickFacingEdge(ring, cx, cz, 1, 0, 8);
    if (eEast) {
      const fE = frame(eEast.mx + eEast.ox * 24.0, eEast.mz + eEast.oz * 24.0, 0);
      LMK.put(matAsphDark, box(fE, -8.0, 0, -0.18, 34.0, 0.34, 48.0), fid);
      const monX = -546.8, monZ = cz;
      LMK.put(matCivicIron, box(frame(monX, monZ, 0), 0, 0, -0.18, 1.15, 2.75, 11.4), fid);
      LMK.put(goldM,        box(frame(monX + 0.62, monZ, 0), 0, 0, 2.45, 0.16, 0.16, 11.6), fid);
      ORN.garuda(frame(monX + 0.68, monZ, 0), 0, 0, 3.35, 1.15, fid);
      put3DText(LMK, goldM, 'KEMENKO POLKAM RI', monX + 0.66, 1.35, monZ, 1, 0, 0.62, 0.14, fid, 0.12, 0.08);
      for (let fz = cz - 26; fz <= cz + 26; fz += 6.2) {
        if (Math.abs(fz - cz) < 8.0) continue;
        LMK.put(matCivicWhite, box(frame(-546.2, fz, 0), 0, 0, -0.18, 0.72, 2.65, 0.72), fid);
        LMK.put(matCivicWhite, box(frame(-546.2, fz + 3.1, 0), 0, 0, 0.52, 0.09, 1.65, 5.4), fid);
      }
    }
  });

  const buildModernMinistry = (id, H, glassMat, wallMat, opts = {}) => {
    addDet(id, ({ fid, ring, o, cx, cz, scaleR }) => {
      LMK.put(matAndesite, ext([scaleR(ring, 1.005)], -0.18, 2.6), fid);
      LMK.put(glassMat,    ext([scaleR(ring, 0.982)], 2.6, H - 1.6), fid);
      const flH = opts.flH ?? 3.7;
      for (let y = 2.6; y < H - 1.6; y += flH) {
        LMK.put(wallMat, ext([scaleR(ring, 1.003)], y, y + (opts.spanH ?? 1.45)), fid);
      }
      if (!opts.ribbonOnly) {
        for (const e of edges(ring, 8)) {
          const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
          const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
          for (let s = 2.4; s < e.l - 1.4; s += (opts.bay ?? 4.6)) {
            LMK.put(wallMat, box(e.fr, s, -0.24 * outS, 2.6, 0.62, H - 4.0, 0.48), fid);
          }
        }
      }
      finishFifthFacade(ring, o, H, wallMat, fid, { parH: 1.25, capMat: matCivicSlate, mepH: H > 35 ? 3.2 : 2.1, skylight: opts.skylight });
      if (opts.label3d) {
        const eF = pickFacingEdge(ring, cx, cz, 1, 0, 10);
        if (eF) {
          put3DText(LMK, opts.labelMat || matCivicNavy, opts.label3d, eF.mx + eF.ox * 0.65, H - 0.15, eF.mz + eF.oz * 0.65, eF.ox, eF.oz, opts.labelH || 1.2, 0.24, fid, 0.14, 0.10);
        }
      }
    });
  };
  buildModernMinistry('w28932386', 24.5, matDarkGlass, matCivicWhite, { ribbonOnly: true, spanH: 1.65 });
  buildModernMinistry('w28932388', 68.0, matDarkGlass, matCivicWhite, { bay: 4.8 });
  buildIndiesCivic('w497570494',   10.5, matCivicWhite, matCivicSlate);

  /* 2B) KEMENTERIAN KOMUNIKASI DAN DIGITAL RI — KOMDIGI (w28717125, 26.5 m — 1:1 Apr 2025 Street View step_26_shot_2!)
         Deep flared cantilevered white roof overhang + 3D "KOMDIGI RI" fascia + 7F white/sky-blue ribbons + giant blue-framed LED videotron! */
  addDet('w28717125', ({ fid, ring, o, cx, cz, scaleR }) => {
    const H = 26.5;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.005)], -0.18, 2.8), fid);
    LMK.put(matBlueGlass,  ext([scaleR(ring, 0.980)], 2.8, H - 2.6), fid);
    for (let y = 2.8; y < H - 2.8; y += 3.35) {
      LMK.put(matCivicWhite, ext([scaleR(ring, 1.004)], y, y + 1.38), fid);
    }
    /* Iconic flared stepped overhanging cantilevered white roof cornice (step_26_shot_2.png!) */
    LMK.put(matCivicWhite, ext([scaleR(ring, 1.035)], H - 2.8, H - 1.6), fid);
    LMK.put(matCivicWhite, ext([scaleR(ring, 1.075)], H - 1.6, H + 0.15), fid);
    finishFifthFacade(ring, o, H + 0.15, matCivicWhite, fid, { parH: 1.05, capMat: matCivicNavy, mepH: 2.8, skylight: true });
    const eEast = pickFacingEdge(ring, cx, cz, 1, 0, 12);
    if (eEast) {
      /* True 3D navy lettering mounted cleanly on the cantilevered white overhang facing Jl. Medan Merdeka Barat! */
      put3DText(LMK, matCivicNavy, 'KOMDIGI RI', eEast.mx + eEast.ox * 2.8, H - 1.05, eEast.mz + eEast.oz * 2.8, eEast.ox, eEast.oz, 1.45, 0.28, fid, 0.14, 0.12);
      /* Giant rounded blue-framed LED videotron screen + curved tensile entry canopy in forecourt (step_26_shot_2!) */
      const vx = eEast.mx + eEast.ox * 9.5, vz = eEast.mz + 11.5;
      LMK.put(matCivicNavy, box(frame(vx, vz, 0), 0, 0, 3.2, 1.25, 7.6, 13.8), fid);
      LMK.put(lbGlow,       box(frame(vx + 0.68, vz, 0), 0, 0, 3.7, 0.10, 6.4, 12.6), fid);
      LMK.put(matCivicAlu,  cyl(vx, vz - 4.2, -0.18, 3.6, 0.35, 0.35, 8), fid);
      LMK.put(matCivicAlu,  cyl(vx, vz + 4.2, -0.18, 3.6, 0.35, 0.35, 8), fid);
      /* Embedded forecourt slab + white-pier fence */
      LMK.put(stoneLM, box(frame(eEast.mx + 14.0, eEast.mz, 0), 0, 0, -0.18, 28.0, 0.34, 48.0), fid);
      for (let fz = eEast.mz - 22; fz <= eEast.mz + 22; fz += 6.2) {
        if (Math.abs(fz - eEast.mz) < 7.0) continue;
        LMK.put(matCivicWhite, box(frame(-546.0, fz, 0), 0, 0, -0.18, 0.62, 2.75, 0.62), fid);
        LMK.put(matCivicIron,  box(frame(-546.0, fz + 3.1, 0), 0, 0, 0.65, 0.08, 1.80, 5.6), fid);
      }
    }
  });
  buildModernMinistry('w497570504', 25.0, matBlueGlass, matCivicWhite, { ribbonOnly: true, spanH: 1.45 });

  /* 2C) KEMENTERIAN PERHUBUNGAN RI — KEMENHUB (w497570502 chevron prow + w497570501 80.5 m main tower — step_26_shot_3!) */
  addDet('w497570502', ({ fid, ring, o, cx, cz, scaleR }) => {
    const H = 41.0;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.004)], -0.18, 2.6), fid);
    LMK.put(matDarkGlass, ext([scaleR(ring, 0.978)], 2.6, H - 1.6), fid);
    for (let y = 2.6; y < H - 1.6; y += 3.65) {
      LMK.put(matCivicWhite, ext([scaleR(ring, 1.008)], y, y + 1.55), fid);
    }
    /* Signature projecting prow/chevron horizontal sun-breaker ledges facing Jl. Medan Merdeka Barat!
       Rotate each wing around its own local frame (NEVER .rotateY() after world-translated box(), which orbits around origin into Monas Park!) */
    const eEast = pickFacingEdge(ring, cx, cz, 1, 0, 10);
    if (eEast) {
      const fP = frame(eEast.mx + eEast.ox * 1.4, eEast.mz + eEast.oz * 1.4, Math.atan2(-eEast.ox, eEast.oz));
      const fPL = frame(...fP.P(-3.5, 0.5), fP.a - 0.24);
      const fPR = frame(...fP.P( 3.5, 0.5), fP.a + 0.24);
      for (let y = 5.5; y < H - 2.0; y += 3.65) {
        LMK.put(matCivicWhite, box(fPL, 0, 0, y, 7.6, 1.45, 1.4), fid);
        LMK.put(matCivicWhite, box(fPR, 0, 0, y, 7.6, 1.45, 1.4), fid);
      }
      /* Forecourt royal-palm lawn + black granite monolith sign */
      LMK.put(matCivicGrass, box(frame(-558.0, cz, 0), 0, 0, -0.18, 24.0, 0.30, 34.0), fid);
      LMK.put(matCivicIron,  box(frame(-546.5, cz, 0), 0, 0, -0.18, 1.1, 2.6, 10.5), fid);
      put3DText(LMK, goldM, 'KEMENHUB RI', -545.88, 1.25, cz, 1, 0, 0.65, 0.14, fid, 0.12, 0.08);
    }
    finishFifthFacade(ring, o, H, matCivicWhite, fid, { parH: 1.25, capMat: matCivicSlate, mepH: 2.6 });
  });
  addDet('w497570501', ({ fid, ring, o, cx, cz, scaleR }) => {
    const H = 80.5;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.004)], -0.18, 3.2), fid);
    LMK.put(matDarkGlass, ext([scaleR(ring, 0.980)], 3.2, H - 3.0), fid);
    for (let y = 3.2; y < H - 3.0; y += 3.5) LMK.put(matCivicWhite, ext([scaleR(ring, 1.003)], y, y + 1.35), fid);
    for (const e of edges(ring, 10)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      for (let s = 2.0; s < e.l - 1.5; s += 5.4) LMK.put(matCivicWhite, box(e.fr, s, -0.28 * outS, 3.2, 0.85, H - 5.8, 0.58), fid);
    }
    LMK.put(matCivicWhite, ext([scaleR(ring, 1.012)], H - 3.2, H), fid);
    finishFifthFacade(ring, o, H, matCivicWhite, fid, { parH: 1.6, capMat: matCivicSlate, mepH: 3.6 });
    const eEast = pickFacingEdge(ring, cx, cz, 1, 0, 12);
    if (eEast) {
      put3DText(LMK, matCivicNavy, 'KEMENTERIAN PERHUBUNGAN', eEast.mx + eEast.ox * 0.72, H - 2.35, eEast.mz + eEast.oz * 0.72, eEast.ox, eEast.oz, 1.35, 0.28, fid, 0.14, 0.12);
    }
    LMK.put(matCivicAlu, cyl(cx, cz, H + 3.6, 14.0, 0.22, 0.06, 8), fid);
  });
  buildModernMinistry('w656103596', 21.0, matDarkGlass, matCivicWhite, { ribbonOnly: true });

  /* 2D) Kemenko Perekonomian (w496843542), Kemendes (w121716538), RRI (w122152287, w122152251) */
  buildModernMinistry('w496843542', 56.0, matBlueGlass, matCivicAlu, { bay: 4.0, spanH: 0.95 });
  buildModernMinistry('w121716538', 38.5, matDarkGlass, matCivicSand, { bay: 4.5, spanH: 1.5 });
  addDet('w122152287', ({ fid, ring, o, cx, cz, scaleR }) => {
    const H = 28.0;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.004)], -0.18, 2.4), fid);
    LMK.put(matBlueGlass, ext([scaleR(ring, 0.980)], 2.4, H - 2.2), fid);
    for (let y = 2.4; y < H - 2.2; y += 3.6) LMK.put(matCivicWhite, ext([scaleR(ring, 1.002)], y, y + 1.45), fid);
    LMK.put(matCivicNavy, ext([scaleR(ring, 1.014)], H - 2.2, H), fid);
    finishFifthFacade(ring, o, H, matCivicWhite, fid, { parH: 1.15, capMat: matCivicNavy, mepH: 2.2 });
    /* RRI rooftop satellite dish & red-white broadcast lattice tower */
    LMK.put(matCivicAlu, cyl(cx - 4, cz, H + 2.2, 22.0, 0.55, 0.12, 6), fid);
    LMK.put(matCivicRed, cyl(cx - 4, cz, H + 15.0, 4.0, 0.34, 0.26, 6), fid);
    LMK.put(matCivicWhite, new THREE.SphereGeometry(2.6, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45).rotateX(0.6).translate(cx + 6, H + 1.8, cz - 4), fid);
    const eEast = pickFacingEdge(ring, cx, cz, 1, 0, 10);
    if (eEast) put3DText(LMK, matCivicWhite, 'RRI', eEast.mx + eEast.ox * 0.72, H - 1.85, eEast.mz + eEast.oz * 0.72, eEast.ox, eEast.oz, 1.85, 0.32, fid, 0.16, 0.12);
  });
  buildModernMinistry('w122152251', 35.0, matBlueGlass, matCivicWhite, { bay: 4.6 });

  /* 2E) KEMENKO PMK RI (w493617133 + w656103603 — 1:1 Apr 2025 Street View step_35_shot_1!)
         2-story terracotta-roofed colonial front pavilion + 14-story cream-white symmetric tower + cantilevered dark crown & 3D gold KEMENKO PMK! */
  addDet('w493617133', ({ fid, ring, o, cx, cz, scaleR }) => {
    const H = 52.5;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.004)], -0.18, 2.8), fid);
    LMK.put(matDarkGlass,  ext([scaleR(ring, 0.980)], 2.8, H - 3.6), fid);
    for (let y = 2.8; y < H - 3.6; y += 3.55) LMK.put(matCivicWhite, ext([scaleR(ring, 1.003)], y, y + 1.65), fid);
    for (const e of edges(ring, 8)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      for (let s = 1.8; s < e.l - 1.2; s += 3.8) LMK.put(matCivicWhite, box(e.fr, s, -0.26 * outS, 2.8, 0.85, H - 6.0, 0.54), fid);
    }
    /* Signature cantilevered dark-brown/slate pitched roof brow crowning the central bay (step_35_shot_1!) */
    LMK.put(matCivicWhite, ext([scaleR(ring, 1.012)], H - 3.6, H), fid);
    LMK.put(matCivicSlate, ext([scaleR(ring, 1.055)], H, H + 1.45), fid);
    finishFifthFacade(ring, o, H + 1.45, matCivicWhite, fid, { parH: 0.95, capMat: matCivicSlate, mepH: 2.6 });
    const eEast = pickFacingEdge(ring, cx, cz, 1, 0, 10);
    if (eEast) {
      /* 2-story colonial heritage front pavilion with terracotta hipped roof facing Merdeka Barat */
      const fC = frame(eEast.mx + eEast.ox * 7.2, eEast.mz + eEast.oz * 7.2, Math.atan2(-eEast.ox, eEast.oz));
      LMK.put(matCivicWhite, box(fC, 0, 0, -0.18, 28.0, 6.8, 10.5), fid);
      LMK.put(matDarkGlass,  box(fC, 0, 5.28, 1.8, 24.0, 3.2, 0.18), fid);
      LMK.put(tileM,         ctx.LK.hip(fC, -14.8, 14.8, -6.0, 6.0, 6.6, 10.6), fid);
      /* 3D gold "KEMENKO PMK" on upper central crown bay + dark granite street monolith */
      put3DText(LMK, goldM, 'KEMENKO PMK', eEast.mx + eEast.ox * 0.78, H - 2.4, eEast.mz + eEast.oz * 0.78, eEast.ox, eEast.oz, 1.4, 0.26, fid, 0.14, 0.10);
      LMK.put(matCivicIron, box(frame(-546.2, cz, 0), 0, 0, -0.18, 1.05, 2.55, 11.2), fid);
    }
  });
  buildModernMinistry('w656103603', 52.5, matDarkGlass, matCivicWhite, { bay: 4.0, spanH: 1.65 });
  buildModernMinistry('w122152097', 42.0, matBlueGlass, matCivicSand,  { bay: 4.4, spanH: 1.45 });
  buildModernMinistry('w492953263', 63.0, matDarkGlass, matCivicWhite, { bay: 4.6, spanH: 1.50 });

  /* ============================================================================
     PART 3: MONAS INTERIOR PROMENADES, IRTI/LENGGANG & 4-BOULEVARD STREETSCAPE
     ============================================================================ */
  const mC = ctx.state.MONAS ? ctx.state.MONAS.c : [-39.25, -908.0];
  const [mx, mz] = mC;

  /* 3A) MONAS INTERIOR: Real Jl. Tugu Monas cobblestone rounded-square ring road, North Gate Plaza,
         Air Mancur Pesona Monas Amphitheater, Taman Pandang Istana, Exact-Footprint IRTI, & Istiqlal West Plaza */
  {
    /* 1) Border path of the central lawn block: 4 m terracotta paving on a rounded square, half 128.5 m, corner R 30 m
          (Esri z18 imagery; the wide paved Pelataran Merdeka ring outside it comes from monas-park-plan.js). Lanterns stand
          on the ring side of the path; their rhythm is PROPOSED, the imagery cannot resolve poles. */
    const ringPts = [];
    const rHalf = 128.5, rCrn = 30.0, rIn = rHalf - rCrn;
    const addCornerArc = (cxC, czC, a0, a1, nSeg = 14) => {
      for (let i = 0; i <= nSeg; i++) {
        const a = a0 + (a1 - a0) * (i / nSeg);
        ringPts.push([mx + cxC + Math.cos(a) * rCrn, mz + czC + Math.sin(a) * rCrn]);
      }
    };
    addCornerArc( rIn,  rIn, 0, Math.PI * 0.5);
    addCornerArc(-rIn,  rIn, Math.PI * 0.5, Math.PI);
    addCornerArc(-rIn, -rIn, Math.PI, Math.PI * 1.5);
    addCornerArc( rIn, -rIn, Math.PI * 1.5, Math.PI * 2);
    for (let i = 0; i < ringPts.length; i++) {
      const p0 = ringPts[i], p1 = ringPts[(i + 1) % ringPts.length];
      const segL = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      if (segL < 0.2) continue;
      const midX = (p0[0] + p1[0]) * 0.5, midZ = (p0[1] + p1[1]) * 0.5;
      const fs = frame(midX, midZ, Math.atan2(p1[1] - p0[1], p1[0] - p0[0]));
      LMK.put(stoneLM, box(fs, 0, 0, 0.02, segL + 0.45, 0.14, 4.0), -1);
      LMK.put(monasMarble, box(fs, 0, -2.08, 0.02, segL + 0.45, 0.22, 0.26), -1);
      LMK.put(monasMarble, box(fs, 0,  2.08, 0.02, segL + 0.45, 0.22, 0.26), -1);
    }
    for (let k = 0; k < 28; k++) {
      const a = (k / 28) * Math.PI * 2 + Math.PI / 28;
      const ca = Math.cos(a), sa = Math.sin(a);
      const sqR = (rHalf + 3.2) / Math.max(Math.abs(ca), Math.abs(sa));
      if (Math.abs(Math.abs(ca) - Math.abs(sa)) < 0.12) continue;
      putParkLantern(mx + ca * sqR, mz + sa * sqR, 0.14, 4.6);
      if (k % 2 === 0) {
        const bx = mx + ca * (sqR + 1.8), bz = mz + sa * (sqR + 1.8);
        const byaw = Math.abs(ca) > Math.abs(sa) ? Math.PI * 0.5 : 0;
        const fb = frame(bx, bz, byaw);
        LMK.put(stoneLM, box(fb, 0, 0, 0.14, 2.2, 0.42, 0.58), -1);
        LMK.put(woodLM,  box(fb, 0, 0, 0.56, 2.28, 0.08, 0.62), -1);
      }
    }

    /* 2) North Axis Ceremonial Promenade connecting Pelataran Utara -> North Reflecting Pool -> North Gate Plaza (-36.5, -1308)! */
    LMK.put(monasPlazaMat, new THREE.BoxGeometry(20.0, 0.30, 148.0).translate(-36.5, -0.02, -1258.0), -1);
    for (let pz = -1324; pz <= -1198; pz += 18.0) {
      for (const sd of [-1, 1]) {
        putParkLantern(-36.5 + sd * 13.5, pz, 0.14, 4.5);
        LMK.put(stoneLM,  new THREE.BoxGeometry(1.8, 0.46, 8.5).translate(-36.5 + sd * 15.6, 0.25, pz), -1);
        LMK.put(matLeafD, new THREE.BoxGeometry(1.3, 0.38, 7.6).translate(-36.5 + sd * 15.6, 0.58, pz), -1);
      }
    }
    /* North Monas Gate Ceremonial Welcome Plaza (links North Diamond Plaza cleanly to Jl. Medan Merdeka Utara — ZERO duplicate horse!) */
    LMK.put(monasMarble, new THREE.BoxGeometry(36.0, 0.36, 22.0).translate(-36.5, -0.02, -1312.0), -1);
    LMK.put(matAndesite, new THREE.BoxGeometry(28.0, 0.06, 14.0).translate(-36.5, 0.17, -1312.0), -1);
    for (const sd of [-1, 1]) {
      LMK.put(monasMarble, new THREE.BoxGeometry(3.2, 4.4, 2.2).translate(-36.5 + sd * 14.5, 2.02, -1321.5), -1);
      LMK.put(goldM,       new THREE.BoxGeometry(3.5, 0.32, 2.5).translate(-36.5 + sd * 14.5, 4.35, -1321.5), -1);
      putParkLantern(-36.5 + sd * 19.0, -1312.0, 0.14, 4.8);
    }

    /* 3) AIR MANCUR PESONA MONAS WEST AMPHITHEATER PLAZA (exact OSM basin w1155592733: x[-401..-321], z[-939..-892], center (-360.5,-915.3)) */
    {
      const fx = -360.5, fz = -915.3;
      /* Wide embedded granite viewing apron encircling all 4 sides of the 80x47m dancing fountain basin */
      LMK.put(monasPlazaMat, new THREE.BoxGeometry(108.0, 0.32, 74.0).translate(fx, -0.03, fz), -1);
      /* Crisp raised cream marble fountain basin coping framing exact basin edge */
      for (const sd of [-1, 1]) {
        LMK.put(monasMarble, new THREE.BoxGeometry(82.8, 0.46, 1.35).translate(fx, 0.22, fz + sd * 24.4), -1);
        LMK.put(monasMarble, new THREE.BoxGeometry(1.35, 0.46, 49.6).translate(fx + sd * 41.2, 0.22, fz), -1);
        /* North & South shaded architectural viewing pergolas + stepped stone planter beds */
        LMK.put(stoneLM,       new THREE.BoxGeometry(46.0, 0.48, 3.6).translate(fx, 0.24, fz + sd * 33.5), -1);
        LMK.put(matLeafD,      new THREE.BoxGeometry(44.2, 0.38, 2.4).translate(fx, 0.56, fz + sd * 33.5), -1);
        LMK.put(matCivicSlate, new THREE.BoxGeometry(28.0, 0.24, 5.2).translate(fx, 3.85, fz + sd * 29.5), -1);
        LMK.put(lbGlow,        new THREE.BoxGeometry(24.0, 0.08, 3.4).translate(fx, 3.70, fz + sd * 29.5), -1);
        for (const px of [-12.0, -4.0, 4.0, 12.0]) {
          LMK.put(monasMarble, cyl(fx + px, fz + sd * 31.4, 0.12, 3.75, 0.18, 0.16, 6), -1);
          LMK.put(woodLM, new THREE.BoxGeometry(2.4, 0.44, 0.62).translate(fx + px, 0.34, fz + sd * 27.6), -1);
        }
      }
      /* 20 warm twin-globe heritage lanterns wrapping the entire Air Mancur Pesona Monas promenade */
      for (let wx = -408; wx <= -312; wx += 19.2) {
        putParkLantern(wx, fz - 35.8, 0.14, 4.6);
        putParkLantern(wx, fz + 35.8, 0.14, 4.6);
      }
      for (let wz = -936; wz <= -894; wz += 21.0) {
        putParkLantern(-412.0, wz, 0.14, 4.6);
        putParkLantern(-309.0, wz, 0.14, 4.6);
      }
      /* Ceremonial Dancing Fountain Nozzle Rings & Illuminated Plumes inside the 80x47m Pesona Monas Basin */
      for (const [ox, rRing, hJet, nNoz] of [[0, 6.2, 5.2, 8], [-22.5, 4.2, 3.6, 6], [22.5, 4.2, 3.6, 6]]) {
        LMK.put(matAndesite, cyl(fx + ox, fz, 0.08, 0.38, 1.45, 1.65, 12), -1);
        LMK.put(lbGlow,      cyl(fx + ox, fz, 0.42, hJet, 0.22, 0.48, 8), -1);
        for (let k = 0; k < nNoz; k++) {
          const a = (k / nNoz) * Math.PI * 2;
          const nxP = fx + ox + Math.cos(a) * rRing, nzP = fz + Math.sin(a) * rRing;
          LMK.put(matAndesite, cyl(nxP, nzP, 0.08, 0.28, 0.42, 0.52, 8), -1);
          LMK.put(lbGlow,      cyl(nxP, nzP, 0.34, hJet * 0.62, 0.14, 0.28, 6), -1);
        }
      }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        LMK.put(monasMarble, new THREE.BoxGeometry(6.8, 0.56, 6.8).translate(fx + sx * 45.5, 0.28, fz + sz * 29.5), -1);
        LMK.put(matLeafL,    new THREE.BoxGeometry(5.4, 0.44, 5.4).translate(fx + sx * 45.5, 0.66, fz + sz * 29.5), -1);
        LMK.put(matCivicRed, new THREE.BoxGeometry(2.8, 0.34, 2.8).translate(fx + sx * 45.5, 0.94, fz + sz * 29.5), -1);
      }
    }

    /* 4) TAMAN PANDANG ISTANA (exact OSM footprint w1160791201: x[-472..-439.5], z[-1271..-1248], strictly clear of Silang NW carriageways & Monas perimeter fence!) */
    {
      const cx = -456.5, cz = -1259.8;
      /* Exact-footprint sandstone terrace plinth + low granite perimeter coping inside w1160791201 */
      const tpPlinth = (safeInset ? safeInset(TAMAN_PANDANG_RING, 0.45) : insetRing(TAMAN_PANDANG_RING, 0.45)) || TAMAN_PANDANG_RING;
      const tpParapet = (safeInset ? safeInset(TAMAN_PANDANG_RING, 0.40) : insetRing(TAMAN_PANDANG_RING, 0.40)) || TAMAN_PANDANG_RING;
      LMK.put(monasPlazaMat, ext([tpPlinth], -0.15, 0.34), -1);
      LMK.put(monasMarble,   hollowParapet(tpParapet, 0.30, 0.46, 0, 0.42), -1);
      /* Central dark-andesite circular expression court + 2 inlaid pale-granite quote rings */
      LMK.put(matAndesite, cyl(cx, cz, 0.32, 0.08, 5.8, 5.8, 24), -1);
      for (const rr of [4.5, 2.5]) {
        LMK.put(monasMarble, new THREE.RingGeometry(rr - 0.14, rr + 0.14, 32).rotateX(-Math.PI / 2).translate(cx, 0.408, cz), -1);
      }
      /* 3-tier curved exposed-concrete amphitheater steps along south arc facing Istana Merdeka (North -Z) */
      const stepRadii = [6.4, 7.5, 8.6];
      const stepTops  = [0.62, 0.94, 1.26];
      const arcSegs = 7, a0 = 0.28, a1 = 2.86, da = (a1 - a0) / arcSegs;
      for (let tier = 0; tier < 3; tier++) {
        const rad = stepRadii[tier], yTop = stepTops[tier];
        const chordLen = 2 * rad * Math.sin(da * 0.5) + 0.16;
        const stepMat = tier % 2 === 0 ? monasMarble : stoneLM;
        for (let s = 0; s < arcSegs; s++) {
          const ang = a0 + (s + 0.5) * da;
          const sx = cx + Math.cos(ang) * rad, sz = cz + Math.sin(ang) * rad;
          const fStep = frame(sx, sz, ang + Math.PI * 0.5);
          LMK.put(stepMat, box(fStep, 0, 0, 0.30, chordLen, yTop - 0.30, 1.06), -1);
        }
      }
      /* Contemporary red-white sculptural architectural portal frame facing Istana Merdeka (North -Z) */
      const pzPortal = -1266.8;
      LMK.put(matCivicRed,   new THREE.BoxGeometry(0.76, 4.10, 0.76).translate(cx - 4.10, 2.30, pzPortal), -1);
      LMK.put(matCivicWhite, new THREE.BoxGeometry(0.76, 4.10, 0.76).translate(cx + 4.10, 2.30, pzPortal), -1);
      LMK.put(matCivicRed,   new THREE.BoxGeometry(9.20, 0.64, 0.96).translate(cx, 4.22, pzPortal), -1);
      LMK.put(lbGlow,        new THREE.BoxGeometry(7.80, 0.08, 0.44).translate(cx, 3.86, pzPortal), -1);
      put3DText(LMK, matCivicWhite, 'TAMAN PANDANG', cx, 4.22, pzPortal - 0.50, 0, -1, 0.42, 0.12, -1, 0.10, 0.08);
      /* Sculptural exposed-concrete monolith carrying 3D RAGAM INSAN lettering facing NNW */
      const ragYaw = -0.45;
      const fRag = frame(-448.0, -1259.4, ragYaw);
      LMK.put(stoneLM,     box(fRag, 0, 0, 0.30, 4.8, 0.42, 1.30), -1);
      LMK.put(monasMarble, box(fRag, 0, 0, 0.70, 4.4, 1.55, 0.46), -1);
      const [rxT, rzT] = fRag.P(0, -0.26);
      put3DText(LMK, matCivicSlate, 'RAGAM INSAN', rxT, 1.54, rzT, Math.sin(ragYaw), -Math.cos(ragYaw), 0.38, 0.10, -1, 0.10, 0.06);
      /* Compact dark-slate + teak cantilevered west shade pavilion strictly inside w1160791201 */
      const pxPav = -466.0, pzPav = -1256.2;
      LMK.put(woodLM,        new THREE.BoxGeometry(4.6, 0.14, 6.6).translate(pxPav, 0.37, pzPav), -1);
      LMK.put(matCivicSlate, new THREE.BoxGeometry(4.8, 0.22, 6.8).translate(pxPav, 3.35, pzPav), -1);
      LMK.put(lbGlow,        new THREE.BoxGeometry(3.4, 0.06, 5.2).translate(pxPav, 3.21, pzPav), -1);
      for (const ox of [-1.9, 1.9]) for (const oz of [-2.8, 2.8]) {
        LMK.put(spireM, cyl(pxPav + ox, pzPav + oz, 0.34, 2.94, 0.10, 0.09, 6), -1);
      }
      for (const boz of [-1.4, 1.4]) {
        LMK.put(woodLM,       new THREE.BoxGeometry(0.54, 0.08, 2.1).translate(pxPav + 0.85, 0.80, pzPav + boz), -1);
        LMK.put(matCivicIron, new THREE.BoxGeometry(0.48, 0.36, 0.10).translate(pxPav + 0.85, 0.60, pzPav + boz - 0.78), -1);
        LMK.put(matCivicIron, new THREE.BoxGeometry(0.48, 0.36, 0.10).translate(pxPav + 0.85, 0.60, pzPav + boz + 0.78), -1);
      }
      /* Perimeter clipped tropical shrub planters & 6 heritage park lanterns strictly inside w1160791201 */
      for (const [sx, sz, rad] of [
        [-444.2, -1261.2, 1.15], [-446.5, -1266.2, 1.10], [-451.5, -1268.6, 1.05],
        [-462.5, -1267.8, 1.10], [-467.8, -1263.4, 1.15], [-469.6, -1251.4, 1.15],
        [-462.5, -1250.6, 1.10], [-449.5, -1252.2, 1.15], [-443.2, -1256.8, 1.10],
      ]) {
        LMK.put(stoneLM, cyl(sx, sz, 0.32, 0.36, rad, rad * 0.92, 10), -1);
        window.__EXTRA_SHRUBS?.push([sx, 0.56, sz, (sx * 0.3) % 3.14, rad * 0.88, 0.72, rad * 0.88, 0.24, 0.52, 0.16]);
      }
      for (const [lx, lz] of [
        [-463.4, -1265.2], [-449.6, -1266.2], [-443.4, -1259.6],
        [-449.0, -1253.0], [-463.0, -1251.6], [-469.2, -1260.4],
      ]) {
        putParkLantern(lx, lz, 0.32, 4.4);
      }
    }

    /* 5) EXACT-FOOTPRINT LAPANGAN PARKIR IRTI MONAS (OSM w1160194190: x[-211..-113], z[-509..-369], center (-161,-438))
          Eliminates empty grey south tarmac desert & dark night void: landscaped tree-curb islands, tour coaches,
          36 visitor sedans, exit ticket gatehouse + boom barriers, pedestrian canopy to Plaza Selatan & 12 high-mast LED floodlights! */
    {
      LMK.put(matAsphDark, new THREE.BoxGeometry(92.0, 0.32, 132.0).translate(-162.0, -0.02, -438.0), -1);
      /* 3 landscaped concrete curb divider islands with compact shade trees & shrubs */
      for (const iz of [-476.0, -438.0, -400.0]) {
        LMK.put(monasMarble, new THREE.BoxGeometry(74.0, 0.36, 3.2).translate(-162.0, 0.04, iz), -1);
        LMK.put(matCivicGrass, new THREE.BoxGeometry(72.0, 0.40, 2.2).translate(-162.0, 0.06, iz), -1);
        for (let tx = -190; tx <= -134; tx += 18.0) {
          if (ctx.state.EXTRA_TREES) ctx.state.EXTRA_TREES.push([tx, iz, 3, 0.82, 0.95, 2]);
          window.__EXTRA_SHRUBS?.push([tx + 6.0, 0.22, iz, tx * 0.3, 1.35, 1.05, 1.35, 0.22, 0.50, 0.16]);
        }
      }
      /* North section: 9 parked tourist & TransJakarta charter coaches */
      for (let bx = -196; bx <= -128; bx += 8.5) {
        LMK.put(matCivicWhite, new THREE.BoxGeometry(0.16, 0.04, 12.0).translate(bx - 4.2, 0.16, -492.0), -1);
        putParkedCar(bx, -492.0, Math.PI * 0.5, (Math.round(bx) % 2 === 0) ? matCarBlue : matCivicRed, 0.16, true);
      }
      /* Middle & South sections: 3 neat rows x 12 visitor cars/MPVs with bay striping */
      const carMats = [matCarBlack, matCarSilver, matCivicWhite, matCarBlue];
      let ci = 0;
      for (const rz of [-458.0, -419.0, -384.0]) {
        for (let cxP = -196; cxP <= -124; cxP += 6.2) {
          LMK.put(matCivicWhite, new THREE.BoxGeometry(0.14, 0.04, 5.2).translate(cxP - 3.0, 0.16, rz), -1);
          if ((ci % 5) !== 3) {
            putParkedCar(cxP, rz, Math.PI * 0.5, carMats[ci % carMats.length], 0.16, false);
          }
          ci++;
        }
      }
      /* IRTI South Entrance/Exit Ticket Gatehouse & yellow-black boom barriers (facing Jl. Medan Merdeka Selatan) */
      LMK.put(matCivicWhite, new THREE.BoxGeometry(14.5, 0.42, 6.2).translate(-162.0, 3.65, -372.5), -1);
      LMK.put(matCivicSlate, new THREE.BoxGeometry(14.8, 0.20, 6.4).translate(-162.0, 3.92, -372.5), -1);
      LMK.put(lbGlow,        new THREE.BoxGeometry(12.2, 0.08, 4.0).translate(-162.0, 3.40, -372.5), -1);
      for (const gx of [-167.5, -162.0, -156.5]) {
        LMK.put(matCivicWhite, new THREE.BoxGeometry(1.5, 2.8, 2.2).translate(gx, 1.54, -372.5), -1);
        LMK.put(matDarkGlass,  new THREE.BoxGeometry(1.56, 1.1, 2.26).translate(gx, 2.05, -372.5), -1);
      }
      LMK.put(matHazardYel, new THREE.BoxGeometry(3.4, 0.12, 0.12).translate(-164.8, 1.05, -370.5), -1);
      LMK.put(matHazardYel, new THREE.BoxGeometry(3.4, 0.12, 0.12).translate(-159.2, 1.05, -370.5), -1);
      /* Covered pedestrian walkway connecting IRTI East edge directly into Plaza Selatan (-112..-90, -455) */
      LMK.put(monasPlazaMat, new THREE.BoxGeometry(24.0, 0.30, 6.2).translate(-101.0, -0.01, -455.0), -1);
      LMK.put(matCivicSlate, new THREE.BoxGeometry(22.0, 0.22, 4.6).translate(-101.0, 3.45, -455.0), -1);
      LMK.put(lbGlow,        new THREE.BoxGeometry(19.0, 0.08, 2.4).translate(-101.0, 3.30, -455.0), -1);
      for (const px of [-110, -101, -92]) for (const sd of [-1.9, 1.9]) {
        LMK.put(spireM, cyl(px, -455.0 + sd, 0.14, 3.32, 0.12, 0.10, 6), -1);
      }
      /* 12 warm high-mast twin-head LED floodlight poles lighting every bay of IRTI at night! */
      for (const lx of [-198, -162, -126]) for (const lz of [-496, -458, -419, -380]) {
        putBoulevardLamp(lx, lz, 0, true, 8.2);
      }
    }

    /* 6) Air Mancur Masjid Istiqlal (w692558957, exact OSM center (337.2, -1297.7)) is now owned
          exclusively by katedral-istiqlal-hi.js (1:1 Silaban flared chalice, Ø40 m ring in emerald
          reflecting lake, Jl. Al Ikhlas brick promenade, Jl. Perwira fence & shelters, zero overlap!). */
  }

  /* 3B) JL. MEDAN MERDEKA UTARA (exact OSM median z = -1357.5 between north w382743656 [-1371] & south w681332273 [-1343]!) */
  {
    const northMedians = [[-415, -230], [-192, -40], [-18, 108]];
    for (const [x0, x1] of northMedians) {
      const wM = x1 - x0, cxM = (x0 + x1) * 0.5, mzM = -1357.5;
      LMK.put(matCivicGrass, new THREE.BoxGeometry(wM, 0.34, 7.6).translate(cxM, -0.01, mzM), -1);
      for (let kx = x0 + 0.8; kx <= x1 - 0.8; kx += 2.4) {
        const isW = ((Math.round(kx / 2.4)) & 1) === 0;
        LMK.put(isW ? matCivicWhite : matCivicIron, new THREE.BoxGeometry(1.18, 0.28, 0.34).translate(kx, 0.10, mzM - 3.85), -1);
        LMK.put(isW ? matCivicWhite : matCivicIron, new THREE.BoxGeometry(1.18, 0.28, 0.34).translate(kx, 0.10, mzM + 3.85), -1);
      }
      for (let bx = x0 + 6; bx <= x1 - 6; bx += 14.0) {
        LMK.put(matLeafL, new THREE.BoxGeometry(8.5, 0.42, 3.8).translate(bx, 0.34, mzM), -1);
        LMK.put(matCivicSlate, new THREE.BoxGeometry(0.95, 0.08, 0.95).translate(bx + 5.2, 0.16, mzM + 3.1), -1);
        window.__EXTRA_SHRUBS?.push([bx, 0.18, mzM, bx * 0.4, 1.45, 1.15, 1.45, 0.24, 0.52, 0.16]);
      }
      for (let lx = x0 + 8; lx <= x1 - 8; lx += 24.0) {
        putBoulevardLamp(lx, mzM, 0, true, 7.6);
        if (ctx.state.EXTRA_TREES) ctx.state.EXTRA_TREES.push([lx + 11.0, mzM, 3, 0.86, 1.0, 2]);
      }
    }
    /* North sidewalk cleanly split around Jl. Veteran II (x = -36..-22) so ZERO sidewalk clips across the junction! */
    LMK.put(matCivicBrick, new THREE.BoxGeometry(34.0, 0.32, 4.8).translate(-54.0, -0.02, -1380.8), -1);
    LMK.put(matCivicBrick, new THREE.BoxGeometry(188.0, 0.32, 4.8).translate(74.0, -0.02, -1380.8), -1);
    for (let fx = -48; fx <= 165; fx += 6.2) {
      if ((fx > -38 && fx < -18) || (fx > 8 && fx < 26) || (fx > 68 && fx < 88)) continue;
      LMK.put(matCivicWhite, new THREE.BoxGeometry(0.62, 2.75, 0.62).translate(fx, 1.22, -1384.2), -1);
      LMK.put(matCivicWhite, new THREE.BoxGeometry(5.5, 0.80, 0.32).translate(fx + 3.1, 0.24, -1384.2), -1);
      LMK.put(matCivicIron,  new THREE.BoxGeometry(5.5, 1.75, 0.08).translate(fx + 3.1, 1.52, -1384.2), -1);
    }
    for (const [px, pz] of [[5, -1404], [12, -1404], [19, -1404], [32, -1404], [39, -1404], [-82, -1406], [-74, -1406]]) {
      putParkedCar(px, pz, Math.PI * 0.5, (Math.abs(px) % 2 === 0) ? matCarBlack : matCarSilver, 0.16, false);
    }
    /* Wide sandstone Monas-north promenade sidewalk strictly south of south carriageway (-1343) */
    LMK.put(monasPlazaMat, new THREE.BoxGeometry(540.0, 0.30, 5.2).translate(-145.0, -0.02, -1336.5), -1);
    for (let lx = -405; lx <= 120; lx += 28.0) putBoulevardLamp(lx, -1336.5, Math.PI, false, 7.2);
  }

  /* 3C) JL. MEDAN MERDEKA BARAT: Taper-exact terracotta red-brick west sidewalk + planters + Monas sandstone promenade (0.0m road/Taman Pandang overlap!) */
  {
    const xWestBarat = z => -548.5 - (z + 450) * 0.024;
    const xEastBarat = z => -500.0 - (z + 470) * 0.029;
    const segsWest = [[-1300, -912], [-886, -490]]; // cleanly open across Jl. Museum (-912..-886)!
    const segsEast = [[-1246, -912], [-886, -490]]; // terminates cleanly south of Taman Pandang Istana (w1160791201)!
    for (const [z0, z1] of segsWest) {
      const zMid = (z0 + z1) * 0.5, len = z1 - z0;
      const xW0 = xWestBarat(z0), xW1 = xWestBarat(z1), yawW = Math.atan2(z1 - z0, xW1 - xW0);
      LMK.put(matCivicBrick, box(frame((xW0 + xW1) * 0.5 - 2.6, zMid, yawW), 0, 0, -0.18, len, 0.32, 5.4), -1);
      for (let kz = z0 + 2; kz <= z1 - 2; kz += 2.6) {
        const isW = ((Math.round(kz / 2.6)) & 1) === 0;
        LMK.put(isW ? matCivicWhite : matCivicIron, new THREE.BoxGeometry(0.36, 0.28, 1.28).translate(xWestBarat(kz), 0.10, kz), -1);
      }
      for (let pz = z0 + 6; pz <= z1 - 6; pz += 11.5) {
        if (Math.abs(pz + 812) < 9 || Math.abs(pz + 718) < 9 || Math.abs(pz + 563) < 8) continue;
        const px = xWestBarat(pz) - 1.2;
        LMK.put(matCivicWhite, cyl(px, pz, 0.12, 0.68, 0.46, 0.34, 8), -1);
        LMK.put(matLeafD,      new THREE.SphereGeometry(0.46, 7, 6).translate(px, 0.96, pz), -1);
      }
      for (let lz = z0 + 10; lz <= z1 - 10; lz += 26.0) {
        putBoulevardLamp(xWestBarat(lz) - 1.1, lz, -Math.PI * 0.5, false, 7.6);
      }
    }
    for (const [z0, z1] of segsEast) {
      const zMid = (z0 + z1) * 0.5, len = z1 - z0;
      const xE0 = xEastBarat(z0), xE1 = xEastBarat(z1), yawE = Math.atan2(z1 - z0, xE1 - xE0);
      LMK.put(monasPlazaMat, box(frame((xE0 + xE1) * 0.5 + 3.0, zMid, yawE), 0, 0, -0.18, len, 0.30, 6.2), -1);
      for (let lz = z0 + 10; lz <= z1 - 10; lz += 26.0) {
        putBoulevardLamp(xEastBarat(lz) + 1.2, lz,  Math.PI * 0.5, false, 7.4);
      }
    }
  }

  /* 3D) JL. MEDAN MERDEKA SELATAN: Exact OSM carriageway slope (zSouth -318..-344, zNorth -350..-370) -> ZERO overlap inside Monas Park! */
  {
    const zSouthEdge = x => -314.0 - (x + 420) * 0.044;
    const zNorthEdge = x => -355.5 - (x + 420) * 0.038;
    const sPts = [[-410, -155], [-135, 175], [195, 345]];
    for (const [x0, x1] of sPts) {
      const xm = (x0 + x1) * 0.5, zS0 = zSouthEdge(x0), zS1 = zSouthEdge(x1);
      const zN0 = zNorthEdge(x0), zN1 = zNorthEdge(x1);
      const lenS = Math.hypot(x1 - x0, zS1 - zS0), yawS = Math.atan2(zS1 - zS0, x1 - x0);
      const lenN = Math.hypot(x1 - x0, zN1 - zN0), yawN = Math.atan2(zN1 - zN0, x1 - x0);
      const fS = frame(xm, (zS0 + zS1) * 0.5, yawS);
      const fN = frame(xm, (zN0 + zN1) * 0.5, yawN);
      LMK.put(monasPlazaMat, box(fS, 0,  2.8, -0.18, lenS, 0.30, 5.2), -1);
      LMK.put(matBikeGreen,  box(fS, 0, -0.9,  0.11, lenS, 0.05, 1.65), -1);
      LMK.put(monasPlazaMat, box(fN, 0, -2.8, -0.18, lenN, 0.30, 5.2), -1);
      for (let kx = x0 + 2; kx <= x1 - 2; kx += 2.6) {
        const isW = ((Math.round(kx / 2.6)) & 1) === 0;
        LMK.put(isW ? matCivicWhite : matCivicIron, new THREE.BoxGeometry(1.28, 0.28, 0.36).translate(kx, 0.10, zSouthEdge(kx)), -1);
      }
      for (let lx = x0 + 10; lx <= x1 - 10; lx += 28.0) {
        const zs = zSouthEdge(lx), zn = zNorthEdge(lx);
        putBoulevardLamp(lx, zs + 1.4, Math.PI, false, 7.5);
        putBoulevardLamp(lx, zn - 1.4, 0, false, 7.2);
        if ((Math.round(lx) % 56) === 0) {
          LMK.put(matCivicNavy, box(frame(lx + 4.5, zs + 2.8, 0), 0, 0, 0.14, 0.72, 2.35, 0.22), -1);
          LMK.put(lbGlow,       box(frame(lx + 4.5, zs + 2.66, 0), 0, 0, 1.55, 0.56, 0.65, 0.05), -1);
          for (const [bo, bm] of [[-0.45, matBikeGreen], [0, matHazardYel], [0.45, matCivicRed]]) {
            LMK.put(bm, box(frame(lx + 7.2 + bo, zs + 3.2, 0), 0, 0, 0.14, 0.36, 0.78, 0.36), -1);
          }
        }
      }
    }
    for (const [px, pz] of [[-132, -294], [-125, -294], [-118, -294], [14, -300], [21, -300], [142, -306]]) {
      putParkedCar(px, pz, Math.PI * 0.5, (Math.abs(px) % 2 === 0) ? matCarBlack : matCarSilver, 0.16, false);
    }
  }

  /* 3E) JL. MEDAN MERDEKA TIMUR (exact diagonal taper [282,-1185] -> [384,-820] -> [468,-530]), STASIUN GAMBIR & KRL UNDERPASSES */
  {
    const xTimur = z => z < -820 ? (384.0 + (-820.0 - z) * (-102.0 / 365.0)) : (384.0 + (z + 820.0) * (84.0 / 290.0));
    /* Stasiun Gambir West Drop-Off & Damri Plaza (-0.18..0.14 m embedded asphalt + canopy lights + Bluebird taxis!) */
    LMK.put(matAsphDark, new THREE.BoxGeometry(34.0, 0.32, 134.0).translate(310.0, -0.02, -775.0), -1);
    LMK.put(monasPlazaMat, new THREE.BoxGeometry(7.8, 0.34, 130.0).translate(328.5, -0.01, -775.0), -1);
    for (let gz = -828; gz <= -722; gz += 12.0) {
      putParkedCar(314.0, gz, 0, (Math.abs(Math.round(gz)) % 24 === 0) ? matCarBlue : matCarSilver, 0.16, false);
      putBoulevardLamp(324.0, gz + 5.0, Math.PI * 0.5, false, 6.8);
    }
    /* Diagonal Jl. Medan Merdeka Timur east sidewalk & PJU lamps following exact OSM carriageway alignment */
    for (let lz = -1175; lz <= -545; lz += 28.0) {
      const tx = xTimur(lz) + 8.5;
      putBoulevardLamp(tx, lz, -Math.PI * 0.5, false, 7.6);
    }
    /* Note: KRL viaduct crossings (Jl. Medan Merdeka Selatan, Utara & Perwira) already render true elevated
       box-girder decks & piers at y = 9 m from rail geometry; disconnected floating 5 m underpass light/hazard
       bars removed permanently so zero orphan bars float over Monas NE grass or TransJakarta lanes. */
  }
}
