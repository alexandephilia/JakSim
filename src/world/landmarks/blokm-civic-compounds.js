import * as THREE from 'three';
import { mkOfficialLogoMat, mountLogoFlushOnRing, mountLogoOnFrame } from './official-logos.js';
import { safeInset, safeRoofBox, dominantWallAngle } from '../arch/tectonic-kernel.js';

/**
 * Blok M · CSW · ASEAN · Al-Azhar · PUPR · ATR/BPN · Mabes POLRI · SMAN 70 · Peruri · Melawai
 * Compound & Anchor Architectural Builder (Zero new patch() keys, zero Math.random()).
 *
 * All 73 curated building IDs are declared directly inside `BLOKM_CSW_MBLOC_CURATION`
 * in `blokm-csw-mbloc.js` so Vite `?curation-only`, `osm-buildings.js`, and `who-owns.mjs`
 * stay single-source while keeping heavy 3D compound builders cleanly modular.
 */
export function* initBlokmCivicCompounds(ctx, shared) {
  const { frame } = ctx.LK;
  const {
    LMK, addDet, box, cyl, edges, ext, goldM, matAndesite, matTerra,
    orient, pts2, spbuRed, stoneLM, woodLM,
  } = ctx;
  const {
    matCswWhite, matCswAlum, matCswSteel, matMrtBlue, matMrtGlass,
    matAseanGlass, matPuprGlass, matKejagWhite, matKejagGlass, matKejagGreen,
    matRoofDark, matSqCream, matBrickRed, matJengkiWhite, matJengkiMint,
    matJengkiOchre, matJengkiRed, matRoster, matMblocWarm, matSkylight,
    matGrassPark, matPlnSkyBlue, matCswLed, matTokyoLantern,
    logoPupr, logoPolri,
    scaleR, ringWallBand, hollowRim, gableRoof, addRealTree, addBush, addSeat,
  } = shared;

  /* Official brand logos for verified Blok M / Melawai / Bulungan flagship anchors */
  const logoKfc = mkOfficialLogoMat(ctx, 'kfc', { mode: 'fascia', bg: '#c81d25', accent: '#ffffff', wPx: 512, hPx: 180, padX: 0.14, padY: 0.12 });
  const logoMcd = mkOfficialLogoMat(ctx, 'mcdonalds', { mode: 'fascia', bg: '#1e2024', accent: '#f5b800', wPx: 512, hPx: 180, padX: 0.16, padY: 0.12 });
  const logoBca = mkOfficialLogoMat(ctx, 'bca', { mode: 'fascia', bg: '#0c4da2', invertDarkToWhite: true, wPx: 512, hPx: 160, padX: 0.14, padY: 0.14 });
  const logoMandiri = mkOfficialLogoMat(ctx, 'mandiri', { mode: 'fascia', bg: '#003d79', accent: '#f4b41a', invertDarkToWhite: true, wPx: 512, hPx: 160, padX: 0.12, padY: 0.14 });
  const logoBri = mkOfficialLogoMat(ctx, 'bri', { mode: 'fascia', bg: '#00529c', accent: '#f37021', invertDarkToWhite: true, wPx: 512, hPx: 160, padX: 0.14, padY: 0.14 });
  const logoBni = mkOfficialLogoMat(ctx, 'bni', { mode: 'fascia', bg: '#005e6a', accent: '#f15a22', invertDarkToWhite: true, wPx: 512, hPx: 160, padX: 0.14, padY: 0.14 });
  const logoCimb = mkOfficialLogoMat(ctx, 'cimb-niaga', { mode: 'fascia', bg: '#790008', accent: '#e31b23', invertDarkToWhite: true, wPx: 512, hPx: 160, padX: 0.12, padY: 0.14 });

  /* Shared tectonic helper: institutional/office wing with true mitered >=0.45m recessed glazing,
     pilasters, spandrels, capped parapet, and Liang-Barsky safeRoofBox rooftop equipment (ZERO concave-courtyard float!) */
  const buildModernWing = (ring, fid, opts) => {
    const {
      H, podH = 4.6, wallMat = matKejagWhite, glassMat = matPuprGlass,
      finMat = matCswWhite, accentMat = null, roofMat = matRoofDark,
      floorStep = 3.6, pilasterStep = 6.2, skylight = false, f = null,
    } = opts;
    const baseR = safeInset(ring, 0.08) || ring;
    const glsR = safeInset(ring, 0.56) || safeInset(ring, 0.45) || scaleR(ring, 0.945);
    const spandR = safeInset(ring, 0.14) || ring;
    const roofInR = safeInset(ring, 0.62) || scaleR(ring, 0.93);
    LMK.put(stoneLM, ext([ring], -0.15, 0.9), fid);
    LMK.put(wallMat, ext([baseR], 0.9, Math.min(podH, H - 1.5)), fid);
    if (H > podH + 1.8) {
      LMK.put(glassMat, ext([glsR], podH, H - 1.6), fid);
      for (let y = podH + floorStep; y < H - 1.8; y += floorStep) {
        LMK.put(finMat, ext([spandR], y, y + 0.56), fid);
      }
      for (const e of edges(spandR, 8)) {
        const nP = Math.max(2, Math.floor(e.l / pilasterStep));
        for (let k = 0; k <= nP; k++) {
          LMK.put(finMat, box(e.fr, (k / nP) * e.l, -0.34, podH - 0.1, 0.62, H - podH - 1.2, 0.76), fid);
        }
      }
    } else {
      const lowGlsR = safeInset(ring, 0.46) || scaleR(ring, 0.955);
      LMK.put(glassMat, ext([lowGlsR], 1.2, H - 1.2), fid);
    }
    if (accentMat) {
      LMK.put(accentMat, ringWallBand(ring, H - 1.8, H - 0.9, 0.85, 0.45), fid);
    }
    LMK.put(wallMat, ringWallBand(ring, H - 1.6, H + 0.95, 0.72, 0.5), fid);
    LMK.put(roofMat, ext([roofInR], H - 0.55, H + 0.15), fid);
    const rb = safeRoofBox(ring, { maxW: 9.0, maxD: 6.2, minW: 3.2, minD: 2.6, margin: 1.8 });
    if (rb) {
      const rFr = frame(rb.cx, rb.cz, rb.ang);
      LMK.put(matCswSteel, box(rFr, 0, 0, H + 0.15, Math.min(7.5, rb.pw * 0.78), 1.85, Math.min(5.5, rb.pd * 0.78)), fid);
      if (skylight) {
        const sb = safeRoofBox(ring, { maxW: 11.0, maxD: 6.4, minW: 4.0, minD: 3.0, margin: 2.0, preferOffsetU: 14.0 });
        if (sb && Math.hypot(sb.cx - rb.cx, sb.cz - rb.cz) > 6.5) {
          LMK.put(matSkylight, box(frame(sb.cx, sb.cz, sb.ang), 0, 0, H + 0.15, Math.min(9.5, sb.pw * 0.78), 1.2, Math.min(5.6, sb.pd * 0.78)), fid);
        }
      }
    }
    void f;
  };

  /* Helper: multi-ring (courtyard-preserving) civic/school wing so inner open-air courtyards are NEVER capped */
  const buildCourtyardSchool = (r, fid, H, wallMat = matJengkiWhite, accentMat = matKejagGreen) => {
    const rings = orient(r.r.map(pts2));
    const outer = rings[0];
    LMK.put(stoneLM, ext(rings, -0.15, 0.75), fid);
    LMK.put(wallMat, ext(rings, 0.75, H - 0.8), fid);
    /* Shaded selasar corridor bands along perimeter & inner courtyard faces */
    for (const rg of rings) {
      for (let y = 3.8; y < H - 1.2; y += 3.5) {
        LMK.put(matCswWhite, ringWallBand(rg, y, y + 0.42, 0.65, 0.5), fid);
      }
      LMK.put(matMrtGlass, ringWallBand(rg, 1.6, Math.min(H - 1.4, 3.4), 0.24, 0.35), fid);
      if (H >= 8.5) LMK.put(matMrtGlass, ringWallBand(rg, 5.0, Math.min(H - 1.4, 6.8), 0.24, 0.35), fid);
      LMK.put(accentMat, ringWallBand(rg, H - 1.15, H - 0.55, 0.78, 0.5), fid);
    }
    /* Capped parapet around both outer & inner courtyard edge + sunken roof slab strictly on solid wings */
    LMK.put(wallMat, ringWallBand(outer, H - 0.8, H + 0.75, 0.85, 0.5), fid);
    if (rings.length > 1) {
      for (let hi = 1; hi < rings.length; hi++) {
        LMK.put(wallMat, ringWallBand(rings[hi], H - 0.8, H + 0.65, 0.72, 0.5), fid);
      }
    }
    LMK.put(matTerra, ext(rings, H - 0.45, H + 0.15), fid);
  };

  /* Helper: neighborhood mosque with octagonal drum, dome, finial & slender minaret */
  const buildJakartaMosque = (cx, cz, ring, f, fid, opts = {}) => {
    const {
      H = 9.5, domeR = 7.2, domeMat = matKejagGreen, wallMat = matKejagWhite,
      minaretH = 22.0, minOffU = 0.42, minOffV = -0.38, o = { L: 26, W: 24 },
    } = opts;
    LMK.put(stoneLM, ext([scaleR(ring, 1.0)], -0.15, 0.85), fid);
    LMK.put(wallMat, ext([scaleR(ring, 0.985)], 0.85, H), fid);
    LMK.put(matKejagGlass, ringWallBand(scaleR(ring, 0.992), 2.2, H - 2.0, 0.25, 0.4), fid);
    LMK.put(wallMat, hollowRim(ring, H - 0.6, H + 0.9, 0.99, 0.91), fid);
    LMK.put(matRoofDark, ext([scaleR(ring, 0.92)], H - 0.4, H + 0.12), fid);
    /* Octagonal drum + dome + golden mastaka */
    LMK.put(wallMat, cyl(cx, cz, H + 0.1, 2.1, domeR * 1.08, domeR * 1.04, 12), fid);
    LMK.put(domeMat, new THREE.SphereGeometry(domeR, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.54).scale(1, 0.98, 1).translate(cx, H + 2.0, cz), fid);
    LMK.put(goldM, cyl(cx, cz, H + 2.0 + domeR * 0.95, 2.8, 0.24, 0.05, 8), fid);
    /* Slender minaret grounded to plinth */
    const [mx, mz] = f.P(o.L * minOffU, o.W * minOffV);
    LMK.put(wallMat, cyl(mx, mz, -0.15, minaretH, 1.35, 1.0, 10), fid);
    LMK.put(wallMat, cyl(mx, mz, minaretH - 3.6, 1.1, 1.9, 1.65, 10), fid);
    LMK.put(domeMat, new THREE.SphereGeometry(1.2, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55).translate(mx, minaretH - 0.1, mz), fid);
    LMK.put(goldM, cyl(mx, mz, minaretH + 1.0, 2.0, 0.14, 0.04, 6), fid);
  };

  /* =========================================================================
     1) KOMPLEKS PENDIDIKAN & UNIVERSITAS AL-AZHAR INDONESIA (UAI)
        Replaces generic procedural boxes overlapping/surrounding Masjid Agung Al-Azhar!
     ========================================================================= */
  addDet('w1082994642', ({ fid, ring, f }) => {
    /* Gedung YPI / Auditorium & SD-SMP Islam Al-Azhar (16 m, 41x78 m — strictly on true OSM polygon, ZERO overlap with Masjid Agung Al-Azhar!) */
    buildModernWing(ring, fid, {
      H: 16.5, podH: 4.4, wallMat: matCswWhite, glassMat: matPuprGlass,
      finMat: matKejagWhite, accentMat: matKejagGreen, floorStep: 3.8, pilasterStep: 5.8, skylight: true, f,
    });
  });

  addDet('w519511001', ({ fid, ring, f, o }) => {
    /* SMA Islam Al-Azhar 3 (11.5 m, 91x22 m): tropical modernist gallery school + dark-slate hip/gable roof + flagpole courtyard */
    const H = 11.2;
    LMK.put(stoneLM, ext([scaleR(ring, 1.0)], -0.15, 0.8), fid);
    LMK.put(matCswWhite, ext([scaleR(ring, 0.99)], 0.8, H - 0.4), fid);
    for (let y = 1.6; y < H - 1.4; y += 3.6) {
      LMK.put(matPuprGlass, ringWallBand(scaleR(ring, 0.995), y, y + 1.65, 0.24, 0.4), fid);
      LMK.put(matCswWhite, ringWallBand(ring, y + 1.65, y + 2.05, 0.65, 0.5), fid);
    }
    LMK.put(matKejagGreen, ringWallBand(ring, H - 0.95, H - 0.35, 0.72, 0.5), fid);
    LMK.put(matRoofDark, gableRoof(f, 0, 0, H - 0.3, Math.min(86, o.L * 0.95), Math.min(21, o.W * 0.95), 3.1), fid);
  });

  addDet('w519511008', ({ fid, ring, f }) => {
    /* Menara Universitas Al-Azhar Indonesia / UAI (31.5 m, 52x85 m) */
    buildModernWing(ring, fid, {
      H: 31.5, podH: 6.2, wallMat: matCswWhite, glassMat: matPuprGlass,
      finMat: matCswWhite, accentMat: matKejagGreen, floorStep: 3.6, pilasterStep: 6.0, skylight: true, f,
    });
    /* Symbolic Islamic emerald-gold rooftop crown lantern strictly contained by safeRoofBox */
    const cb = safeRoofBox(ring, { maxW: 14.0, maxD: 14.0, minW: 6.0, minD: 6.0, margin: 2.0 });
    if (cb) {
      const cFr = frame(cb.cx, cb.cz, cb.ang);
      LMK.put(matKejagGreen, box(cFr, 0, 0, 31.7, cb.pw, 2.4, cb.pd), fid);
      LMK.put(goldM, box(cFr, 0, 0, 34.1, cb.pw + 0.4, 0.36, cb.pd + 0.4), fid);
    }
  });

  addDet('w519511049', ({ fid, ring, f }) => {
    /* Gedung Fakultas & Perpustakaan Universitas Al-Azhar Indonesia (12 m, 65x80 m) */
    buildModernWing(ring, fid, {
      H: 12.0, podH: 4.0, wallMat: matKejagWhite, glassMat: matPuprGlass,
      finMat: matCswWhite, accentMat: matKejagGreen, floorStep: 3.6, pilasterStep: 6.4, f,
    });
  });

  addDet('w498482966', ({ fid, ring, f }) => {
    /* Paviliun Selatan & Kantor YPI Masjid Agung Al-Azhar (8.5 m) */
    buildModernWing(ring, fid, {
      H: 8.5, podH: 3.6, wallMat: matCswWhite, glassMat: matPuprGlass,
      finMat: matCswWhite, accentMat: matKejagGreen, floorStep: 3.4, pilasterStep: 5.5, f,
    });
  });

  /* =========================================================================
     2) KOMPLEKS KEMENTERIAN PUPR FULL CAMPUS (Jl. Pattimura No. 20)
        Cohesive white precast + deep teal glass + navy-gold PUPR institutional identity!
     ========================================================================= */
  addDet('w227802214', ({ fid, ring, f }) => {
    /* Ditjen Bina Marga Kementerian PUPR (28 m, 70x65 m) */
    buildModernWing(ring, fid, {
      H: 28.0, podH: 5.8, wallMat: matCswWhite, glassMat: matPuprGlass,
      finMat: matCswWhite, accentMat: matMrtBlue, floorStep: 3.5, pilasterStep: 5.8, skylight: true, f,
    });
  });

  yield;
  addDet('w525856294', ({ fid, ring, f }) => {
    /* Ditjen Sumber Daya Air (SDA) Kementerian PUPR (24.5 m, 94x49 m — strictly on true OSM polygon, ZERO overlap with Masjid As-Salam!) */
    buildModernWing(ring, fid, {
      H: 24.5, podH: 5.2, wallMat: matKejagWhite, glassMat: matPuprGlass,
      finMat: matCswWhite, accentMat: matMrtBlue, floorStep: 3.5, pilasterStep: 5.6, skylight: true, f,
    });
  });

  addDet('w618397463', ({ fid, ring, f }) => {
    /* Badan Pengembangan Infrastruktur Wilayah / BPIW (28 m, 53x27 m) */
    buildModernWing(ring, fid, {
      H: 28.0, podH: 5.2, wallMat: matCswWhite, glassMat: matPuprGlass,
      finMat: matCswWhite, accentMat: goldM, floorStep: 3.5, pilasterStep: 5.6, f,
    });
  });

  addDet('w525856292', ({ fid, ring, f }) => {
    /* Sayap Administrasi & Heritage Kementerian PUPR (16 m, 151x32 m — replaces generic orange-roof shed!) */
    buildModernWing(ring, fid, {
      H: 16.0, podH: 4.5, wallMat: matKejagWhite, glassMat: matPuprGlass,
      finMat: matCswWhite, accentMat: matMrtBlue, floorStep: 3.6, pilasterStep: 6.2, skylight: true, f,
    });
  });

  for (const [pid, pH] of [['w1304984753', 14.0], ['w525856288', 14.0]]) {
    addDet(pid, ({ fid, ring, f }) => {
      buildModernWing(ring, fid, {
        H: pH, podH: 4.2, wallMat: matCswWhite, glassMat: matPuprGlass,
        finMat: matCswWhite, accentMat: matMrtBlue, floorStep: 3.4, pilasterStep: 5.8, f,
      });
    });
  }

  addDet('w525856290', ({ fid, ring }) => {
    /* Gedung Parkir Bertingkat Kementerian PUPR (38.5 m, 21x49 m): ventilated precast horizontal deck fins! */
    const H = 38.5;
    const coreR = safeInset(ring, 0.65) || scaleR(ring, 0.93);
    const slabR = safeInset(ring, 0.10) || ring;
    LMK.put(matRoofDark, ext([coreR], -0.15, H - 0.5), fid);
    for (let y = 0; y < H; y += 3.3) {
      LMK.put(matCswWhite, ext([slabR], y, y + 1.25), fid);
    }
    for (const e of edges(slabR, 8)) {
      const nC = Math.max(3, Math.floor(e.l / 6.2));
      for (let k = 0; k <= nC; k++) LMK.put(matKejagWhite, box(e.fr, (k / nC) * e.l, -0.25, -0.15, 0.65, H + 0.8, 0.68), fid);
    }
    LMK.put(matMrtBlue, ringWallBand(ring, H - 1.4, H - 0.4, 0.82, 0.5), fid);
    LMK.put(matCswWhite, ringWallBand(ring, H - 0.4, H + 1.1, 0.72, 0.5), fid);
    const pb = safeRoofBox(ring, { maxW: 8.0, maxD: 6.0, minW: 3.2, minD: 2.6, margin: 1.8 });
    if (pb) LMK.put(matCswSteel, box(frame(pb.cx, pb.cz, pb.ang), 0, 0, H, pb.pw, 2.2, pb.pd), fid);
  });

  addDet('w1303022669', ({ fid, ring }) => {
    /* Struktur Parkir Selatan PUPR (4.5 m): ventilated shelter deck */
    LMK.put(stoneLM, ext([scaleR(ring, 0.99)], -0.15, 0.45), fid);
    LMK.put(matCswWhite, ext([scaleR(ring, 0.98)], 3.8, 4.45), fid);
    for (const e of edges(scaleR(ring, 0.96), 8)) {
      const nC = Math.max(3, Math.floor(e.l / 7.5));
      for (let k = 0; k <= nC; k++) LMK.put(matCswSteel, box(e.fr, (k / nC) * e.l, -0.2, 0.35, 0.42, 3.6, 0.42), fid);
    }
  });

  yield;
  addDet('w519511042', ({ fid, cx, cz, ring, f, o }) => {
    /* MASJID AS-SALAM KEMENTERIAN PUPR (-2884, 5899 — web-verified!):
       Modernist minimalist white walls + traditional 3-tier Javanese limasan/joglo pyramid roof
       + iconic futuristic ROCKET-SHAPED MINARET ringed by converging angled steel pipes! */
    const H = 8.4;
    LMK.put(stoneLM, ext([scaleR(ring, 1.0)], -0.15, 0.9), fid);
    LMK.put(matCswWhite, ext([scaleR(ring, 0.98)], 0.9, H), fid);
    /* Crisp minimalist square window bands */
    LMK.put(matPuprGlass, ringWallBand(scaleR(ring, 0.99), 2.4, 6.2, 0.24, 0.4), fid);
    for (const e of edges(scaleR(ring, 0.99), 6)) {
      const nC = Math.max(3, Math.floor(e.l / 4.2));
      for (let k = 0; k <= nC; k++) LMK.put(matCswWhite, box(e.fr, (k / nC) * e.l, -0.25, 0.9, 0.48, H - 0.9, 0.56), fid);
    }
    /* Traditional 3-tier stepped Javanese joglo/limasan roof */
    const rW = Math.min(26, o.W * 0.78), rL = Math.min(30, o.L * 0.78);
    LMK.put(matRoofDark, cyl(cx, cz, H - 0.1, 3.4, Math.max(rW, rL) * 0.56, Math.max(rW, rL) * 0.34, 4), fid);
    LMK.put(matCswWhite, cyl(cx, cz, H + 3.2, 0.9, Math.max(rW, rL) * 0.35, Math.max(rW, rL) * 0.33, 4), fid);
    LMK.put(matRoofDark, cyl(cx, cz, H + 4.0, 3.2, Math.max(rW, rL) * 0.36, Math.max(rW, rL) * 0.14, 4), fid);
    LMK.put(matRoofDark, cyl(cx, cz, H + 7.1, 2.8, Math.max(rW, rL) * 0.15, 0.35, 4), fid);
    LMK.put(goldM, cyl(cx, cz, H + 9.8, 2.6, 0.22, 0.05, 8), fid);
    /* Signature rocket-shaped minaret surrounded by 8 angled converging pipes! */
    const [rx, rz] = f.P(-o.L * 0.40, -o.W * 0.38);
    LMK.put(matCswWhite, cyl(rx, rz, -0.15, 21.0, 1.5, 0.95, 12), fid);
    LMK.put(matCswAlum, cyl(rx, rz, 20.8, 5.2, 0.95, 0.12, 12), fid);
    LMK.put(goldM, cyl(rx, rz, 25.9, 2.2, 0.12, 0.03, 6), fid);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const gPipe = new THREE.CylinderGeometry(0.11, 0.14, 21.5, 6);
      gPipe.rotateZ(0.06);
      gPipe.rotateY(a);
      gPipe.translate(rx + Math.cos(a) * 1.65, 10.6, rz + Math.sin(a) * 1.65);
      LMK.put(matCswSteel, gPipe, fid);
    }
  });

  /* PUPR Ceremonial Pattimura Gate & Forecourt Plaza (-2990, 5960) */
  {
    const fGate = frame(-2992, 5958, 0);
    for (const du of [-12, -5.5, 5.5, 12]) {
      LMK.put(matCswWhite, box(fGate, du, 0, -0.15, 1.3, 4.4, 1.3), -1);
      LMK.put(matMrtBlue, box(fGate, du, 0, 4.25, 1.45, 0.42, 1.45), -1);
    }
    LMK.put(matCswWhite, box(fGate, -9.0, 2.2, -0.15, 4.2, 3.1, 4.0), -1);
    LMK.put(matMrtBlue, box(fGate, -9.0, 2.2, 2.95, 4.7, 0.42, 4.5), -1);
    mountLogoOnFrame(ctx, fGate, 0, 0.72, 3.2, 10.5, 2.4, 0, logoPupr, { mat: matCswSteel, depth: 0.34, fid: -1, label: 'PUPR Gate Monolith' });
    /* Ceremonial Merah-Putih flagpole */
    LMK.put(stoneLM, cyl(-2992, 5944, -0.15, 0.8, 1.8, 1.4, 10), -1);
    LMK.put(matCswAlum, cyl(-2992, 5944, 0.65, 18.0, 0.14, 0.08, 8), -1);
    LMK.put(spbuRed, box(frame(-2990.8, 5944, 0), 0, 0, 17.5, 2.4, 0.85, 0.07), -1);
    LMK.put(matCswWhite, box(frame(-2990.8, 5944, 0), 0, 0, 16.65, 2.4, 0.85, 0.07), -1);
  }

  /* =========================================================================
     3) KEMENTERIAN ATR/BPN COURTYARD ANNEXES, MASJID NURRUR RAHMAN & TELKOM CORRIDOR
     ========================================================================= */
  for (const [id, h] of [['w498480784', 8.0], ['w498480785', 6.5], ['w498480786', 6.5], ['w498480787', 6.5]]) {
    addDet(id, ({ fid, ring }) => {
      buildModernWing(ring, fid, {
        H: h, podH: 3.2, wallMat: matKejagWhite, glassMat: matPuprGlass,
        finMat: matCswWhite, floorStep: 3.2, pilasterStep: 5.0,
      });
    });
  }

  addDet('w498480791', ({ fid, cx, cz, ring, f, o }) => {
    /* Masjid Nurrur Rahman (-3095, 5973) */
    buildJakartaMosque(cx, cz, ring, f, fid, { H: 8.6, domeR: 6.8, domeMat: matKejagGreen, minaretH: 21.0, o });
  });

  for (const [cid, cH, wM] of [['w1550494510', 15.2, matCswWhite], ['w1550494511', 8.5, matSqCream], ['w1550494512', 22.8, matKejagWhite]]) {
    addDet(cid, ({ fid, ring, f }) => {
      buildModernWing(ring, fid, {
        H: cH, podH: 4.4, wallMat: wM, glassMat: matAseanGlass,
        finMat: matCswWhite, accentMat: matCswSteel, floorStep: 3.5, pilasterStep: 5.5, f,
      });
    });
  }

  /* =========================================================================
     4) MABES POLRI FULL COMPOUND (Jl. Trunojoyo No. 3)
        Gedung Presisi 35 m, Sayap Utama Utara U-ring (112x55 m), Masjid Al-Ikhlas,
        Gedung Bhayangkara, SPB Dinas POLRI, & Jl. Trunojoyo Ceremonial Gate!
     ========================================================================= */
  yield;
  addDet('w750298724', ({ fid, cx, cz, ring, f }) => {
    /* Gedung Presisi Mabes POLRI (35 m, 25x77 m): contemporary smart command tower */
    buildModernWing(ring, fid, {
      H: 35.0, podH: 6.2, wallMat: matCswWhite, glassMat: matAseanGlass,
      finMat: matCswAlum, accentMat: goldM, floorStep: 3.5, pilasterStep: 5.4, skylight: true, f,
    });
    /* Roof communications spire & screened command penthouse strictly contained by safeRoofBox */
    const pb = safeRoofBox(ring, { maxW: 12.0, maxD: 10.0, minW: 4.5, minD: 4.0, margin: 1.8 });
    if (pb) {
      LMK.put(matCswSteel, box(frame(pb.cx, pb.cz, pb.ang), 0, 0, 35.2, pb.pw, 2.8, pb.pd), fid);
      LMK.put(matCswAlum, cyl(pb.cx, pb.cz, 38.0, 9.5, 0.24, 0.06, 8), fid);
    }
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.985), cx, cz, 0, 1, 33.4, 16.0, 3.4, logoPolri, {
      backing: { mat: matCswSteel, depth: 0.42, fid }, label: 'Gedung Presisi POLRI',
    });
  });

  addDet('w157356464', ({ fid, ring, f }) => {
    /* Sayap Utama Utara Mabes POLRI (16 m, 112x55 m — exact U/C OSM ring, ZERO overlap with Masjid Al-Ikhlas!) */
    buildModernWing(ring, fid, {
      H: 16.0, podH: 4.6, wallMat: matKejagWhite, glassMat: matAseanGlass,
      finMat: matCswWhite, accentMat: goldM, floorStep: 3.6, pilasterStep: 6.2, f,
    });
  });

  addDet('w498510288', ({ fid, cx, cz, ring, f, o }) => {
    /* Masjid Al-Ikhlas Mabes POLRI (-2893, 6072) */
    buildJakartaMosque(cx, cz, ring, f, fid, { H: 9.8, domeR: 7.4, domeMat: matKejagGreen, minaretH: 23.0, o });
  });

  for (const [pid, pH] of [
    ['w1274417608', 14.5], ['w202098820', 14.0], ['w498498940', 14.5],
    ['w498510273', 13.0], ['w498510274', 9.0], ['w498510275', 9.0],
  ]) {
    addDet(pid, ({ fid, ring, f }) => {
      buildModernWing(ring, fid, {
        H: pH, podH: 4.0, wallMat: matKejagWhite, glassMat: matAseanGlass,
        finMat: matCswWhite, floorStep: 3.5, pilasterStep: 5.8, f,
      });
    });
  }

  addDet('w498480777', ({ fid, f, o }) => {
    /* SPB Dinas Mabes POLRI (-2953, 6029): clean institutional fuel canopy */
    const L = Math.min(18, o.L * 0.92), W = Math.min(11, o.W * 0.90);
    LMK.put(stoneLM, box(f, 0, 0, -0.15, L + 1.5, 0.30, W + 1.5), fid);
    LMK.put(matCswWhite, box(f, 0, 0, 4.6, L, 0.72, W), fid);
    LMK.put(matMrtBlue, box(f, 0, 0, 5.28, L + 0.2, 0.28, W + 0.2), fid);
    LMK.put(matCswLed, box(f, 0, 0, 4.52, L - 1.4, 0.10, W - 1.4), fid);
    for (const du of [-L * 0.26, L * 0.26]) {
      LMK.put(matCswSteel, box(f, du, 0, 0.15, 0.55, 4.5, 0.55), fid);
      LMK.put(matCswWhite, box(f, du, 0, 0.18, 2.2, 1.35, 1.05), fid);
    }
  });

  /* Mabes POLRI Ceremonial Jl. Trunojoyo Gate, Upacara Plaza & Tactical Security Checkpoint (-2884, 6190) */
  {
    const fPol = frame(-2884, 6190, 0);
    LMK.put(stoneLM, box(fPol, 0, -8.5, 0.04, 68.0, 0.14, 18.0), -1);
    LMK.put(matAndesite, box(fPol, 0, -8.5, 0.12, 58.0, 0.08, 12.0), -1);
    /* Ceremonial Sang Saka Merah-Putih flagpole + granite plinth */
    LMK.put(stoneLM, cyl(-2884, 6182, -0.15, 0.9, 2.2, 1.7, 12), -1);
    LMK.put(matCswAlum, cyl(-2884, 6182, 0.75, 20.5, 0.16, 0.08, 8), -1);
    LMK.put(spbuRed, box(frame(-2882.4, 6182, 0), 0, 0, 19.9, 3.0, 1.05, 0.08), -1);
    LMK.put(matCswWhite, box(frame(-2882.4, 6182, 0), 0, 0, 18.85, 3.0, 1.05, 0.08), -1);
    /* Monumental Trunojoyo Security Gate Pillars + Pos Jaga + Tactical Barriers */
    for (const du of [-18.0, -7.2, 7.2, 18.0]) {
      LMK.put(matKejagWhite, box(fPol, du, 1.2, -0.15, 1.5, 4.8, 1.5), -1);
      LMK.put(goldM, box(fPol, du, 1.2, 4.65, 1.72, 0.34, 1.72), -1);
    }
    LMK.put(matKejagWhite, box(fPol, -12.6, -1.6, -0.15, 4.6, 3.3, 4.4), -1);
    LMK.put(matCswSteel, box(fPol, -12.6, -1.6, 3.15, 5.2, 0.42, 5.0), -1);
    /* Tactical security barriers (low charcoal bollards across gate threshold) */
    for (let du = -5.4; du <= 5.4; du += 1.8) {
      LMK.put(matCswSteel, cyl(-2884 + du, 6192.6, -0.15, 0.85, 0.16, 0.14, 8), -1);
      LMK.put(goldM, cyl(-2884 + du, 6192.6, 0.56, 0.12, 0.17, 0.17, 8), -1);
    }
    mountLogoOnFrame(ctx, fPol, 12.6, 1.98, 2.8, 8.8, 2.2, 0, logoPolri, { mat: matCswSteel, depth: 0.36, fid: -1, label: 'Mabes POLRI Gate' });
    for (const du of [-24, 24]) addSeat(fPol, du, -6.0, 0.20, 2.4, 1);
  }

  /* =========================================================================
     5) KEJAGUNG ANNEXES, SMAN 70 JAKARTA (OPEN COURTYARDS!) & MASJID GELANGGANG REMAJA
     ========================================================================= */
  yield;
  addDet('w498423498', ({ fid, ring, f }) => {
    /* Pusat Penerangan Hukum (Puspenkum) Kejagung (22.8 m) */
    buildModernWing(ring, fid, {
      H: 22.8, podH: 4.8, wallMat: matKejagWhite, glassMat: matKejagGlass,
      finMat: matKejagWhite, accentMat: goldM, floorStep: 3.6, pilasterStep: 5.4, f,
    });
  });

  addDet('w1295492660', ({ fid, ring }) => {
    /* Porte-Cochère Gedung Bundar Jampidsus (4.8 m) */
    LMK.put(stoneLM, ext([scaleR(ring, 0.99)], -0.15, 0.35), fid);
    LMK.put(matKejagWhite, ext([scaleR(ring, 0.98)], 4.0, 4.85), fid);
    LMK.put(goldM, ringWallBand(ring, 4.6, 4.92, 0.45, 0.4), fid);
    for (const e of edges(scaleR(ring, 0.92), 4)) {
      LMK.put(matCswWhite, box(e.fr, e.l * 0.5, -0.2, 0.25, 0.55, 3.9, 0.55), fid);
    }
  });

  addDet('r7570615', ({ r, fid }) => {
    /* SMAN 70 Jakarta (Kompleks Utama — 2-ring multipolygon: open-air upacara courtyard preserved!) */
    buildCourtyardSchool(r, fid, 11.2, matJengkiWhite, matMrtBlue);
    /* Upacara courtyard basketball court + flagpole centered strictly on inner hole0 (-3340.25, 6541.0) */
    const hole0 = r.r.length > 1 ? pts2(r.r[1]) : null;
    let hcx = -3340.25, hcz = 6541.0;
    if (hole0 && hole0.length) {
      hcx = hole0.reduce((s, p) => s + p[0], 0) / hole0.length;
      hcz = hole0.reduce((s, p) => s + p[1], 0) / hole0.length;
    }
    const fCt = frame(hcx, hcz, 0.04);
    LMK.put(matAndesite, box(fCt, 0, 0, 0.08, 28.0, 0.08, 20.0), fid);
    LMK.put(matMrtBlue, box(fCt, 0, 0, 0.16, 22.0, 0.05, 13.0), fid);
    LMK.put(matCswWhite, box(fCt, 0, 0, 0.21, 0.22, 0.02, 12.6), fid);
    LMK.put(matCswAlum, cyl(hcx + 16.5, hcz, 0.12, 12.5, 0.10, 0.06, 6), fid);
    LMK.put(spbuRed, box(frame(hcx + 17.5, hcz, 0), 0, 0, 11.7, 1.9, 0.65, 0.06), fid);
    LMK.put(matCswWhite, box(frame(hcx + 17.5, hcz, 0), 0, 0, 11.05, 1.9, 0.65, 0.06), fid);
  });

  addDet('r17756470', ({ r, fid }) => {
    /* SMAN 70 Jakarta Sayap Utara (2-ring multipolygon: courtyard preserved!) */
    buildCourtyardSchool(r, fid, 11.0, matJengkiWhite, matMrtBlue);
  });

  addDet('w498423493', ({ fid, cx, cz, ring, f, o }) => {
    /* Masjid Gelanggang Remaja Jakarta Selatan (-3367, 6501) */
    buildJakartaMosque(cx, cz, ring, f, fid, { H: 8.2, domeR: 5.4, domeMat: matKejagGreen, minaretH: 18.0, o });
  });

  /* =========================================================================
     6) MASJID FALATEHAN (Eks Peruri / M Bloc wings moved to blokm-mbloc-square-detail.js!)
     ========================================================================= */
  addDet('w498430691', ({ fid, cx, cz, ring, f, o }) => {
    /* Masjid Falatehan (-2978, 6412) */
    buildJakartaMosque(cx, cz, ring, f, fid, { H: 8.6, domeR: 5.8, domeMat: matKejagGreen, minaretH: 19.0, o });
  });

  /* =========================================================================
     7) BLOK M · MELAWAI · BULUNGAN FLAGSHIP COMMERCIAL, CHURCH, EMBASSY, HOTELS & BANKS
     ========================================================================= */
  addDet('w498423494', ({ fid, cx, cz, ring }) => {
    /* KFC Bulungan (-3399, 6688): iconic Kebayoran standalone QSR + red fascia + official KFC logo */
    const H = 9.2;
    const rfInR = safeInset(ring, 0.55) || scaleR(ring, 0.93);
    LMK.put(stoneLM, ext([ring], -0.15, 0.45), fid);
    LMK.put(matCswWhite, ext([safeInset(ring, 0.12) || ring], 0.45, H - 1.8), fid);
    LMK.put(matMblocWarm, ringWallBand(ring, 0.9, 4.2, 0.26, 0.4), fid);
    LMK.put(matJengkiRed, ringWallBand(ring, H - 2.2, H + 0.45, 0.85, 0.5), fid);
    LMK.put(matCswWhite, ringWallBand(ring, H - 2.45, H - 2.1, 0.92, 0.4), fid);
    LMK.put(matRoofDark, ext([rfInR], H - 0.5, H + 0.1), fid);
    const rb = safeRoofBox(ring, { maxW: 7.0, maxD: 5.0, minW: 3.2, minD: 2.6, margin: 1.8 });
    if (rb) LMK.put(matCswSteel, box(frame(rb.cx, rb.cz, rb.ang), 0, 0, H + 0.1, rb.pw, 1.6, rb.pd), fid);
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.99), cx, cz, 0, -1, H - 0.85, 9.5, 2.8, logoKfc, {
      backing: { mat: matJengkiRed, depth: 0.36, fid }, label: 'KFC Bulungan North',
    });
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.99), cx, cz, 1, 0, H - 0.85, 9.5, 2.8, logoKfc, {
      backing: { mat: matJengkiRed, depth: 0.36, fid }, label: 'KFC Bulungan East',
    });
  });

  yield;
  addDet('w539176976', ({ fid, cx, cz, ring }) => {
    /* McDonald's Melawai / Falatehan (-2811, 6487): charcoal-timber QSR + 3D Golden Arches + official logo */
    const H = 8.4;
    LMK.put(stoneLM, ext([ring], -0.15, 0.45), fid);
    LMK.put(matRoofDark, ext([safeInset(ring, 0.12) || ring], 0.45, H - 0.8), fid);
    LMK.put(woodLM, ringWallBand(ring, 4.0, H - 1.1, 0.35, 0.4), fid);
    LMK.put(matMblocWarm, ringWallBand(ring, 0.9, 3.9, 0.25, 0.4), fid);
    LMK.put(goldM, ringWallBand(ring, H - 0.95, H - 0.55, 0.88, 0.45), fid);
    LMK.put(matRoofDark, ringWallBand(ring, H - 0.55, H + 0.65, 0.72, 0.5), fid);
    const rb = safeRoofBox(ring, { maxW: 5.5, maxD: 4.5, minW: 3.2, minD: 2.6, margin: 1.8 });
    if (rb) {
      LMK.put(matCswSteel, box(frame(rb.cx, rb.cz, rb.ang), 0, 0, H, rb.pw, 1.4, rb.pd), fid);
      /* Sculpted 3D Golden Arches emblem perched cleanly inside safeRoofBox footprint */
      const ang = dominantWallAngle(ring);
      for (const dx of [-1.05, 1.05]) {
        const gArch = new THREE.TorusGeometry(1.05, 0.24, 8, 18, Math.PI);
        gArch.rotateY(-ang);
        gArch.translate(rb.cx + Math.cos(ang) * dx, H + 1.45, rb.cz + Math.sin(ang) * dx);
        LMK.put(goldM, gArch, fid);
      }
    }
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.99), cx, cz, -1, 0, H - 1.8, 7.2, 2.4, logoMcd, {
      backing: { mat: matRoofDark, depth: 0.34, fid }, label: 'McDonalds Melawai',
    });
  });

  addDet('w659808518', ({ fid, ring, f }) => {
    /* Gramedia Melawai (-2862, 6765): signature white-blue Kebayoran bookstore flagship */
    buildModernWing(ring, fid, {
      H: 10.5, podH: 4.2, wallMat: matCswWhite, glassMat: matMrtGlass,
      finMat: matCswWhite, accentMat: matMrtBlue, floorStep: 3.4, pilasterStep: 5.2, f,
    });
  });

  addDet('w498423514', ({ fid, ring, f, o }) => {
    /* Hanamasa Mahakam (-3442, 6642): warm timber Japanese dining hall + pitched dark roof + chochin lanterns */
    const H = 8.2;
    LMK.put(stoneLM, ext([scaleR(ring, 1.0)], -0.15, 0.5), fid);
    LMK.put(woodLM, ext([scaleR(ring, 0.98)], 0.5, H - 0.6), fid);
    LMK.put(matMblocWarm, ringWallBand(scaleR(ring, 0.986), 1.0, 3.8, 0.24, 0.4), fid);
    LMK.put(matRoofDark, gableRoof(f, 0, 0, H - 0.5, Math.min(22, o.L * 0.94), Math.min(22, o.W * 0.94), 3.0), fid);
    for (const sd of [-1, 1]) {
      const [lx, lz] = f.P(sd * 5.0, -(o.W * 0.5 + 0.8));
      LMK.put(matTokyoLantern, new THREE.SphereGeometry(0.42, 10, 8).scale(0.85, 1.3, 0.85).translate(lx, 3.8, lz), fid);
    }
  });

  addDet('w498433324', ({ fid, cx, cz, ring, f, o }) => {
    /* Gereja Katolik Santo Yohanes Penginjil Blok B (-3564, 6815): iconic modernist steep nave roof + tall bell-cross tower */
    const H = 10.5;
    LMK.put(stoneLM, ext([scaleR(ring, 1.0)], -0.15, 1.1), fid);
    LMK.put(matKejagWhite, ext([scaleR(ring, 0.985)], 1.1, H), fid);
    LMK.put(matAseanGlass, ringWallBand(scaleR(ring, 0.99), 2.5, H - 1.8, 0.24, 0.4), fid);
    /* Steep dark-slate modern church nave roof */
    LMK.put(matRoofDark, gableRoof(f, 0, 0, H - 0.2, Math.min(54, o.L * 0.90), Math.min(34, o.W * 0.86), 8.2), fid);
    /* Sculptural concrete belfry & cross spire at front corner */
    const [bx, bz] = f.P(-o.L * 0.42, -o.W * 0.34);
    LMK.put(matCswWhite, box(frame(bx, bz, f.a), 0, 0, -0.15, 3.6, 22.5, 3.6), fid);
    LMK.put(goldM, box(frame(bx, bz, f.a), 0, 0, 22.3, 0.45, 5.2, 0.45), fid);
    LMK.put(goldM, box(frame(bx, bz, f.a), 0, 0, 25.4, 3.2, 0.42, 0.45), fid);
    void cx; void cz;
  });

  addDet('w528315141', ({ fid, ring, f, o }) => {
    /* Kedutaan Besar Uzbekistan (-2718, 5675): diplomatic limestone villa + flagpole */
    const H = 8.6;
    LMK.put(stoneLM, ext([scaleR(ring, 1.0)], -0.15, 0.8), fid);
    LMK.put(matCswWhite, ext([scaleR(ring, 0.98)], 0.8, H - 0.4), fid);
    LMK.put(matAseanGlass, ringWallBand(scaleR(ring, 0.988), 1.8, H - 1.6, 0.24, 0.4), fid);
    LMK.put(matPlnSkyBlue, ringWallBand(ring, H - 0.85, H - 0.35, 0.72, 0.45), fid);
    LMK.put(matRoofDark, gableRoof(f, 0, 0, H - 0.3, Math.min(22, o.L * 0.95), Math.min(20, o.W * 0.95), 2.8), fid);
    const [fx, fz] = f.P(0, -(o.W * 0.5 + 2.8));
    LMK.put(matCswAlum, cyl(fx, fz, -0.15, 10.5, 0.09, 0.05, 6), fid);
    LMK.put(matPlnSkyBlue, box(frame(fx + 0.8, fz, f.a), 0, 0, 9.2, 1.5, 0.85, 0.06), fid);
  });

  addDet('w516566448', ({ fid, ring, f }) => {
    /* Kementerian Pertahanan RI Gedung Penunjang Operasional (-3025, 6526) */
    buildModernWing(ring, fid, {
      H: 15.0, podH: 4.4, wallMat: matKejagWhite, glassMat: matKejagGlass,
      finMat: matCswWhite, accentMat: goldM, floorStep: 3.5, pilasterStep: 5.5, f,
    });
  });

  addDet('r10674799', ({ fid, cx, cz, ring, f, o }) => {
    /* Masjid At-Taqwa (-2737, 6308) */
    buildJakartaMosque(cx, cz, ring, f, fid, { H: 9.2, domeR: 6.2, domeMat: matKejagGreen, minaretH: 20.0, o });
  });

  addDet('w1296446325', ({ fid, ring }) => {
    /* Old Town White Coffee Trunojoyo (-2926, 6250) */
    buildModernWing(ring, fid, {
      H: 8.2, podH: 3.8, wallMat: matSqCream, glassMat: matMblocWarm,
      finMat: woodLM, accentMat: matBrickRed, floorStep: 3.6, pilasterStep: 4.8,
    });
  });

  /* Melawai · Falatehan · Iskandarsyah Boutique & Business Hotel Cluster (10 named hotels) */
  const melawaiHotels = [
    ['w157354389', 24.0, matSqCream, matKejagWhite, goldM],     // Hotel Amoscozy
    ['w157354393', 24.0, matKejagWhite, matCswWhite, matMrtBlue], // Hotel Melawai
    ['w157354391', 24.0, matCswWhite, matSqCream, matJengkiOchre], // Hotel Boutiq
    ['w498495870', 14.0, matJengkiWhite, matCswWhite, woodLM],  // The Falatehan Hotel
    ['w539176991', 12.0, matCswWhite, matCswAlum, matJengkiRed], // Hotel Sotis
    ['w539176992', 16.0, matSqCream, matCswWhite, goldM],       // 38 Prima Hotel
    ['w659806400', 12.0, matKejagWhite, matCswWhite, matMrtBlue], // Hotel Dharmein
    ['w659806410', 12.0, matCswWhite, matSqCream, matJengkiOchre], // M Hotel Jakarta
    ['w539176973', 11.5, matJengkiWhite, matCswAlum, matJengkiMint], // Liberta Hub Blok M
    ['w539176975', 11.5, matSqCream, matCswWhite, woodLM],      // D'Cozie Hotel
  ];
  for (const [hid, hH, wM, fM, accM] of melawaiHotels) {
    yield;
    addDet(hid, ({ fid, ring, f }) => {
      buildModernWing(ring, fid, {
        H: hH, podH: 4.2, wallMat: wM, glassMat: matAseanGlass,
        finMat: fM, accentMat: accM, floorStep: 3.4, pilasterStep: 5.2, f,
      });
    });
  }

  /* Melawai · Mahakam · Iskandarsyah Bank Strip (7 named banks with official logos) */
  const melawaiBanks = [
    ['w516775411', 12.0, matMrtBlue, logoBca, 'BCA Melawai', 0, -1],
    ['w516775410', 12.0, matMrtBlue, logoMandiri, 'Mandiri Melawai', 0, -1],
    ['w498495881', 12.0, matMrtBlue, logoBri, 'BRI Melawai', -1, 0],
    ['w498435420', 10.5, matKejagGreen, logoBni, 'BNI Mahakam', 0, -1],
    ['w498435418', 14.0, matJengkiRed, logoCimb, 'CIMB Mahakam', 0, -1],
    ['w498485456', 10.5, matKejagGreen, null, 'Permata Bank', 0, -1],
    ['w498485455', 14.0, matMrtBlue, null, 'Bank Capital', 0, -1],
  ];
  for (const [bid, bH, accM, logoMat, lbl, nx, nz] of melawaiBanks) {
    addDet(bid, ({ fid, cx, cz, ring, f }) => {
      buildModernWing(ring, fid, {
        H: bH, podH: 4.2, wallMat: matCswWhite, glassMat: matMrtGlass,
        finMat: matCswWhite, accentMat: accM, floorStep: 3.4, pilasterStep: 5.0, f,
      });
      if (logoMat) {
        mountLogoFlushOnRing(ctx, scaleR(ring, 0.99), cx, cz, nx, nz, bH - 1.35, 8.2, 2.2, logoMat, {
          backing: { mat: accM, depth: 0.32, fid }, label: lbl,
        });
      }
    });
  }

  /* =========================================================================
     8) PENGHIJAUAN TAMBAHAN AL-AZHAR · PUPR · MABES POLRI · MELAWAI (EXTRA_TREES!)
     ========================================================================= */
  const extraCompoundTrees = [
    /* Halaman Masjid Agung Al-Azhar & Kampus UAI (palem & ketapang di perimeter terbuka) */
    [-3168, 5652, 3], [-3168, 5674, 3], [-3168, 5696, 3], [-3168, 5718, 3],
    [-3135, 5624, 11], [-3105, 5622, 13], [-3170, 5755, 11], [-3170, 5790, 7],
    /* Koridor hijau & halaman Kementerian PUPR Jl. Pattimura */
    [-2945, 5856, 11], [-2925, 5856, 13], [-2960, 5952, 3], [-3028, 5952, 3],
    [-2856, 5862, 11], [-2856, 5902, 7], [-2930, 5770, 11], [-2890, 5770, 13],
    /* Perimeter & pelataran upacara Mabes POLRI Jl. Trunojoyo */
    [-2926, 6190, 3], [-2842, 6190, 3], [-2812, 6190, 11], [-2776, 6190, 13],
    [-2986, 6112, 11], [-2986, 6148, 7], [-2806, 6088, 11], [-2806, 6124, 13],
    /* SMAN 70, GOR Bulungan, & koridor Melawai / Mahakam / Gereja Blok B */
    [-3410, 6588, 11], [-3380, 6610, 13], [-3535, 6785, 11], [-3535, 6840, 13],
    [-3175, 6822, 11], [-3120, 6822, 13], [-3045, 6822, 4], [-2940, 6822, 11],
  ];
  for (const [tx, tz, sp] of extraCompoundTrees) {
    addRealTree(tx, tz, sp);
    addBush(tx + 1.8, tz + 1.2, (tx + tz) * 0.08, 1.30, 0.80, 1.18, sp === 13 ? [0.76, 0.60, 0.18] : sp === 4 ? [0.68, 0.26, 0.34] : [0.18, 0.52, 0.21]);
  }
}
