import * as THREE from 'three';

/* ============================================================================
   STASIUN TANAH ABANG BARU HUB UPGRADE + BANJIR KANAL BARAT WATERFRONT OVERHAUL
   Zero-overlap architectural, transit, parking & riparian landscape module:
    1) Stasiun Tanah Abang Baru (2025/2026 Revitalisasi DJKA/KAI):
       - Official-grade backlit Rotunda & North/South gable signage
       - Hanging platform digital PIDS boards (North & South halls)
       - Granite East Plaza, 3 compact station kiosks (Minimarket, Kopi, ATM),
         12 architectural plaza light masts, granite planters & benches
    2) Parkiran Mobil Terpadu (42 instanced 3D cars on real OSM aisles w1443046223/24/25)
       & Parkiran Motor Terpadu (3 shaded polycarbonate canopies + 148 instanced 3D bikes)
       with Pos Parkir KAI booths, automated dispensers, barrier arms & backlit signs
    3) Halte Integrasi TransJakarta / Mikrotrans JakLingko (real OSM Jalur 1–3)
       with 4 blue-white Mikrotrans vans + 1 TransJakarta Metrotrans bus
       & Zona Pick-Up Ojol (Gojek/Grab shelter + 20 green-accent Ojol motorbikes)
    4) Banjir Kanal Barat (BKB) 900 m Waterfront Overhaul (w762066649 & w493606860):
       - Concrete sheet-pile wall caps + galvanized safety guardrails on BOTH banks
       - West Bank RTH promenade, emerald grass embankment, 32 waterfront lamps, benches
       - Bespoke upgraded w506313910 Stasiun Pompa Air SDA DKI Jakarta + twin sluice gate
       - In-river orange-yellow Kubus Apung trash boom, Dermaga UPK Badan Air jetty,
         & 3 orange-blue UPK Badan Air river cleanup boats
       - 195+ real physical wind-swaying multi-species trees (TREEDATA) + 200+ shrubs!
   ============================================================================ */
export function initTanahAbangHubWaterfront(ctx) {
  const { frame, hollowParapet } = ctx.LK;
  const {
    LMK, WORLD_ANCHORS, SLAB_CLIP, addDet, archGlassPBR, archSolidPBR,
    box, cyl, ext, matAndesite, matWhiteClean, mkArchSign, patch,
    putArchSign, rep, scene, stoneLM, w1Bronze, w1Champ, w1PO, w1SkyGlass, woodLM
  } = ctx;

  const TREES = ctx.state && Array.isArray(ctx.state.TREEDATA) ? ctx.state.TREEDATA : null;
  if (!window.__EXTRA_SHRUBS) window.__EXTRA_SHRUBS = [];
  if (!ctx.CUSTOM_NO_TREE_RECTS) ctx.CUSTOM_NO_TREE_RECTS = [];
  if (!ctx.CUSTOM_STERILE_RECTS) ctx.CUSTOM_STERILE_RECTS = [];
  const waSeats = WORLD_ANCHORS ? WORLD_ANCHORS.seats : null;
  const _roadNear = typeof ctx.roadNear === 'function' ? ctx.roadNear : () => false;

  /* Register parking canopies, halte & ojol footprints so random OSM trees/PKL never pierce them */
  const LOCAL_PROTECT_RECTS = [
    [-1787.5, -1738.5, -145.5, -112.5], // Parkiran Mobil Terpadu
    [-1787.5, -1759.5, -107.5, -61.0],  // Parkiran Motor Terpadu (3 kanopi)
    [-1759.5, -1740.0,  -91.5, -17.0],  // Halte Integrasi TransJakarta / JakLingko (Jalur 1-3)
    [-1785.5, -1755.5,    5.0,  25.0],  // Zona Pick-Up Ojol
  ];
  ctx.CUSTOM_NO_TREE_RECTS.push(...LOCAL_PROTECT_RECTS);
  ctx.CUSTOM_STERILE_RECTS.push(...LOCAL_PROTECT_RECTS);

  let _seed = 6214907;
  const rnd = () => { _seed = (_seed * 1664525 + 1013904223) >>> 0; return _seed / 4294967296; };

  const inProtected = (x, z) => {
    if (x > -1896 && x < -1814 && z > -146 && z < 72) return true; // Platform canopies
    if (Math.hypot(x - (-1811.5), z - (-25.5)) < 33.8) return true; // Rotunda + barrel vault
    for (let i = 0; i < LOCAL_PROTECT_RECTS.length; i++) {
      const r = LOCAL_PROTECT_RECTS[i];
      if (x > r[0] && x < r[1] && z > r[2] && z < r[3]) return true;
    }
    return false;
  };
  let _nTreesAdded = 0, _nShrubsAdded = 0;
  const pushTree = (x, z, sp) => {
    if (!TREES || inProtected(x, z)) return;
    TREES.push(Math.round(x * 2), Math.round(z * 2), sp, 0);
    _nTreesAdded++;
  };
  const pushShrub = (x, z, y = 0.18, sc = 1.35, col = [0.20, 0.54, 0.22]) => {
    if (inProtected(x, z)) return;
    window.__EXTRA_SHRUBS.push([x, y, z, rnd() * 6.28, sc, sc * 0.65, sc * 0.92, col[0], col[1], col[2]]);
    _nShrubsAdded++;
  };

  /* ---- Dedicated PBR Materials (shared shader cache keys for instant Metal compile!) ---- */
  const matAsphalt  = patch(new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.88, metalness: 0.03, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2 }), 'taFlatPbr');
  const matStripe   = patch(new THREE.MeshStandardMaterial({ color: 0xeceee8, roughness: 0.62, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 }), 'taFlatPbr');
  const matYellow   = patch(new THREE.MeshStandardMaterial({ color: 0xebb924, roughness: 0.54, metalness: 0.06, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -3 }), 'taFlatPbr');
  const matGranite  = patch(new THREE.MeshStandardMaterial({ color: 0xc8c3b8, roughness: 0.76, metalness: 0.03, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -1 }), 'taFlatPbr');
  const matConcCap  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xbcbab2, roughness: 0.72, metalness: 0.05 }), 'bkbConcCap', { scale: 0.42, wetK: 0.25 });
  const matGalv     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9aa4ae, roughness: 0.34, metalness: 0.68 }), 'bkbGalvStl', { scale: 0.45, wetK: 0.20 });
  const matCharc    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.42, metalness: 0.34 }), 'taHubCharc', { scale: 0.40, wetK: 0.20 });
  const matKaiNavy  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1e2c5c, roughness: 0.40, metalness: 0.20 }), 'taKaiNavy', { scale: 0.38, wetK: 0.18 });
  const matKaiOrg   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xed6b23, roughness: 0.42, metalness: 0.14 }), 'taKaiOrg', { scale: 0.38, wetK: 0.18 });
  const matTjBlue   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1668b4, roughness: 0.38, metalness: 0.18 }), 'taTjBlue', { scale: 0.38, wetK: 0.18 });
  const matOjolGrn  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x0f9a44, roughness: 0.44, metalness: 0.14 }), 'taOjolGrn', { scale: 0.38, wetK: 0.18 });
  const matPolyRoof = patch(new THREE.MeshStandardMaterial({ color: 0x8fb5cf, roughness: 0.18, metalness: 0.12, transparent: true, opacity: 0.72 }), 'taFlatPbr');
  const matTurfBkb  = patch(new THREE.MeshStandardMaterial({ color: 0x3b7e38, roughness: 0.88, metalness: 0.01, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 1 }), 'taFlatPbr');
  const matPromSt   = patch(new THREE.MeshStandardMaterial({ color: 0xd0cbc0, roughness: 0.76, metalness: 0.03, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -1 }), 'taFlatPbr');
  const matPumpBlu  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1b5c94, roughness: 0.42, metalness: 0.34 }), 'bkbPumpBlu', { scale: 0.40, wetK: 0.22 });
  const matUpkOrg   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xf46212, roughness: 0.40, metalness: 0.10 }), 'bkbUpkOrg', { scale: 0.40, wetK: 0.22 });
  const matRedGate  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd62b24, roughness: 0.44, metalness: 0.10 }), 'taGateRed', { scale: 0.40, wetK: 0.18 });
  const matLampGlow = patch(new THREE.MeshStandardMaterial({ color: 0xfff5dc, roughness: 0.22, emissive: 0xffd584, emissiveIntensity: 0.22 }), 'taLampLed', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += vec3(1.15, 0.88, 0.48) * (0.14 + 3.4 * smoothstep(0.05, 0.58, uNight));`);
  });
  const matPidsGlow = patch(new THREE.MeshStandardMaterial({ color: 0x152236, roughness: 0.25, emissive: 0xffb840, emissiveIntensity: 0.30 }), 'taPidsLed', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float _px = step(0.18, fract(vWPos.z * 6.0)) * step(0.25, fract(vWPos.y * 8.0));
      totalEmissiveRadiance += vec3(1.10, 0.74, 0.24) * (0.28 + 1.55 * smoothstep(0.05, 0.55, uNight)) * (0.45 + 0.55 * _px);`);
  });

  const makeSign = (_key, title, sub, bg, fg, accent, accent2 = null, wPx = 1024, hPx = 240) => {
    const m = mkArchSign(wPx, hPx, 'taHubSign_shared', (c, w, h) => {
      c.fillStyle = bg; c.fillRect(0, 0, w, h);
      if (accent) { c.fillStyle = accent; c.fillRect(0, h - 22, w, 22); }
      if (accent2) { c.fillStyle = accent2; c.fillRect(0, 0, w, 14); }
      c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `900 ${sub ? 56 : 74}px "Helvetica Neue", Arial, sans-serif`;
      c.fillText(title, w * 0.5, sub ? h * 0.41 : h * 0.52);
      if (sub) {
        c.font = '700 30px "Helvetica Neue", Arial, sans-serif';
        c.globalAlpha = 0.92;
        c.fillText(sub, w * 0.5, h * 0.72);
        c.globalAlpha = 1;
      }
    }, 'vec3(1.0, 0.96, 0.88)', 1.75);
    m.side = THREE.FrontSide;
    return m;
  };

  const putLampMast = (x, z, h = 7.4, armYaw = 0) => {
    const fL = frame(x, z, armYaw);
    LMK.put(matAndesite, cyl(x, z, 0.0, 0.48, 0.24, 0.28, 8), -1);
    LMK.put(matCharc,    cyl(x, z, 0.48, h - 0.48, 0.08, 0.11, 8), -1);
    LMK.put(matCharc,    box(fL, 0.62, 0, h - 0.08, 1.45, 0.10, 0.14), -1);
    LMK.put(matLampGlow, box(fL, 1.15, 0, h - 0.16, 0.62, 0.09, 0.26), -1);
  };

  const putBench = (x, z, yaw, y0 = 0.16) => {
    const fB = frame(x, z, yaw);
    LMK.put(matAndesite, box(fB, 0, 0, y0, 2.2, 0.42, 0.54), -1);
    LMK.put(woodLM,      box(fB, 0, 0, y0 + 0.42, 2.28, 0.08, 0.58), -1);
    if (waSeats) waSeats.push({ x, y: y0 + 0.46, z, yaw: yaw + Math.PI * 0.5, kind: 'shelter', occ: -1 });
  };

  /* Exact Stasiun Tanah Abang Baru track axis (mirrors transit-decor.js 1:1) */
  const C0 = [-1854, 70], dX = 29, dZ = 385, dL = Math.hypot(dX, dZ);
  const ax = [dX / dL, dZ / dL], nv = [-ax[1], ax[0]];
  const W2 = (u, v) => [C0[0] + ax[0] * u + nv[0] * v, C0[1] + ax[1] * u + nv[1] * v];
  const angTA = Math.atan2(ax[1], ax[0]); // frame angle whose +u axis = ax

  /* ==========================================================================
     1) STASIUN TANAH ABANG BARU SIGNAGE, DIGITAL PIDS & EAST GRANITE PLAZA
     ========================================================================== */
  {
    const matTaMainSign = makeSign(
      'taMainRotSign', 'STASIUN TANAH ABANG BARU', 'KAI COMMUTER  ·  DJKA KEMENHUB RI',
      '#1a2648', '#ffffff', '#ed6b23', '#d62b24', 1280, 256
    );
    const matTaGableSign = makeSign(
      'taGableSign', 'STASIUN TANAH ABANG', 'COMMUTER LINE  ·  KA BANDARA',
      '#1a2648', '#ffffff', '#ed6b23', null, 1024, 224
    );

    /* Welcome Portal Arch cleanly framing the East Plaza entrance (0% overlap with Rotunda's curved KAI fascia!) */
    const fPlzArch = frame(-1775.5, -25.5, Math.PI * 0.5); // +u = South (+Z), -v = East (+X)
    LMK.put(matCharc, cyl(-1775.5, -31.8, 0.14, 4.75, 0.14, 0.16, 8), -1);
    LMK.put(matCharc, cyl(-1775.5, -19.2, 0.14, 4.75, 0.14, 0.16, 8), -1);
    LMK.put(matCharc, box(fPlzArch, 0, 0, 4.35, 13.4, 1.38, 0.34), -1);
    LMK.put(matKaiOrg, box(fPlzArch, 0, -0.18, 4.22, 13.5, 0.16, 0.10), -1);
    putArchSign(matTaMainSign, 12.6, 1.18, fPlzArch, 0, -0.20, 5.04, Math.PI);

    /* TAMAN TRANSIT STASIUN TANAH ABANG (transforms the bare dirt lot x=-1806..-1787, z=-138..-102 into lush plaza park + Kiss & Ride!) */
    {
      const fTm = frame(-1796.5, -119.0, 0);
      LMK.put(matGranite, box(fTm, 0, 0, 0.04, 21.0, 0.10, 35.0), -1);
      LMK.put(matTurfBkb, box(fTm, -4.5, -6.5, 0.10, 9.2, 0.14, 15.5), -1);
      LMK.put(matTurfBkb, box(fTm,  4.8, -6.5, 0.10, 8.2, 0.14, 15.5), -1);
      LMK.put(matTurfBkb, box(fTm, -4.5,  8.5, 0.10, 9.2, 0.14, 12.0), -1);
      LMK.put(matTurfBkb, box(fTm,  4.8,  8.5, 0.10, 8.2, 0.14, 12.0), -1);
      /* Central covered Kiss & Ride / Passenger Waiting Pergola */
      LMK.put(matCharc,   box(fTm, 0, 1.0, 3.25, 14.5, 0.22, 4.0), -1);
      LMK.put(matKaiOrg,  box(fTm, 0, 1.0, 3.08, 14.7, 0.18, 4.1), -1);
      for (const px of [-6.4, 0, 6.4]) {
        LMK.put(matCharc, cyl(-1796.5 + px, -118.0, 0.12, 3.0, 0.10, 0.11, 8), -1);
      }
      putBench(-1799.5, -118.0, 0, 0.16);
      putBench(-1793.5, -118.0, 0, 0.16);
      putLampMast(-1805.0, -134.0, 6.8, 0.4);
      putLampMast(-1788.0, -134.0, 6.8, 2.7);
      putLampMast(-1805.0, -104.0, 6.8, -0.4);
      putLampMast(-1788.0, -104.0, 6.8, -2.7);
    }

    /* North & South Platform Hall Gable Signage */
    const [nxG, nzG] = W2(-193.5, 0);
    const fGableN = frame(nxG, nzG, angTA + Math.PI * 0.5);
    LMK.put(matCharc, box(fGableN, 0, 0, 11.4, 15.6, 2.45, 0.45), -1);
    putArchSign(matTaGableSign, 15.0, 2.18, fGableN, 0, -0.26, 12.62, Math.PI);

    const [sxG, szG] = W2(195.8, 0);
    const fGableS = frame(sxG, szG, angTA - Math.PI * 0.5);
    LMK.put(matCharc, box(fGableS, 0, 0, 11.2, 15.6, 2.45, 0.45), -1);
    putArchSign(matTaGableSign, 15.0, 2.18, fGableS, 0, -0.26, 12.42, Math.PI);

    /* Hanging Digital PIDS LED Departure Boards on North & South Platforms (all 4 platforms!) */
    const PIDS_US = [-156, -104, -46, 122, 168];
    const PIDS_VS = [-16.2, -5.2, 5.4, 15.8];
    for (const pu of PIDS_US) {
      for (const pv of PIDS_VS) {
        const [px, pz] = W2(pu, pv);
        const fP = frame(px, pz, angTA);
        LMK.put(matCharc,    box(fP, 0, 0, 4.45, 0.24, 0.72, 2.45), -1);
        LMK.put(matPidsGlow, box(fP, 0, 0, 4.54, 0.30, 0.50, 2.26), -1);
        LMK.put(matGalv,     cyl(px, pz, 5.15, 5.6, 0.04, 0.04, 6), -1);
      }
    }

    /* East Granite Pedestrian Forecourt linking Rotunda -> Kiosks -> Halte -> Parking */
    const fPlz = frame(-1773.5, -26.5, 0);
    LMK.put(matGranite, box(fPlz, 0, 0, 0.04, 28.0, 0.12, 62.0), -1);

    /* 3 Compact Modern Station Kiosks on Forecourt Walkway (Minimarket, Kopi Stasiun, ATM Center) */
    const KIOSKS = [
      { z: -43.5, title: 'MINIMARKET', sub: '24 JAM · STASIUN', bg: '#15549a', acc: '#ed6b23' },
      { z: -32.5, title: 'KOPI STASIUN', sub: 'ESPRESSO · ROTI', bg: '#3e271d', acc: '#d49d4a' },
      { z: -21.5, title: 'ATM CENTER', sub: 'BRI · MANDIRI · BCA · BNI', bg: '#183a64', acc: '#28a866' },
    ];
    for (let ki = 0; ki < KIOSKS.length; ki++) {
      const k = KIOSKS[ki];
      const fK = frame(-1767.8, k.z, Math.PI * 0.5);
      LMK.put(matAndesite, box(fK, 0, 0, 0.14, 5.6, 0.22, 3.4), -1);
      LMK.put(matCharc,    box(fK, 0, 0, 0.36, 5.2, 2.75, 3.0), -1);
      LMK.put(w1SkyGlass,  box(fK, 0, -1.48, 0.56, 4.4, 1.95, 0.12), -1);
      LMK.put(w1Champ,     box(fK, 0, 0, 3.10, 5.8, 0.34, 3.7), -1);
      const mKs = makeSign('taKiosk_' + ki, k.title, k.sub, k.bg, '#ffffff', k.acc, null, 512, 144);
      putArchSign(mKs, 5.2, 0.66, fK, 0, -1.88, 3.26, Math.PI);
    }

    /* 12 Architectural Plaza & Parking Perimeter Light Masts + Seating Benches */
    const MASTS = [
      [-1784.5, -52, 0.4], [-1784.5, -4, -0.4], [-1776.0, -56, 1.5], [-1776.0, 2, -1.5],
      [-1761.5, -52, 2.8], [-1761.5, -6, 2.8],  [-1784.5, -84, 0.0], [-1784.5, -132, 0.0],
      [-1741.0, -132, 3.14], [-1741.0, -76, 3.14], [-1741.0, -32, 3.14], [-1762.0, 22, 1.57],
    ];
    for (const [mx, mz, myaw] of MASTS) putLampMast(mx, mz, 7.2, myaw);
    putBench(-1775.5, -38.0, Math.PI * 0.5, 0.16);
    putBench(-1775.5, -27.0, Math.PI * 0.5, 0.16);
    putBench(-1775.5, -16.0, Math.PI * 0.5, 0.16);
  }

  /* ==========================================================================
     2) PARKIRAN MOBIL TERPADU (x: -1786..-1739, z: -145..-113 — 3 REAL OSM AISLES!)
     ========================================================================== */
  const CAR_INSTS = [];
  {
    const fLot = frame(-1762.5, -129.0, 0);
    /* Crisp asphalt pad + perimeter concrete curbs */
    LMK.put(matAsphalt,  box(fLot, 0, 0, 0.02, 47.0, 0.11, 32.0), -1);
    LMK.put(matAndesite, box(fLot, 0, -16.0, 0.04, 47.4, 0.24, 0.45), -1);
    LMK.put(matAndesite, box(fLot, 0,  16.0, 0.04, 47.4, 0.24, 0.45), -1);
    LMK.put(matAndesite, box(fLot, -23.5, 0, 0.04, 0.45, 0.24, 32.4), -1);
    LMK.put(matAndesite, box(fLot,  23.5, 0, 0.04, 0.45, 0.24, 32.4), -1);

    /* Painted white parking bay stripes + 42 realistic 3D parked cars across 4 rows! */
    const ROW_ZS = [-141.4, -133.2, -126.8, -118.4];
    const CAR_COLS = [0xe8eaec, 0x262a32, 0x9aa2ac, 0x4b5462, 0xc8ccd2, 0x8b1e24, 0x1e3c68, 0xd8cdb8, 0x2f4b3c, 0x3b3f48];
    for (let ri = 0; ri < ROW_ZS.length; ri++) {
      const rz = ROW_ZS[ri];
      const fRow = frame(-1762.5, rz, 0);
      LMK.put(matStripe, box(fRow, 0, 0, 0.132, 43.2, 0.015, 0.14), -1); // centerline stop bar
      for (let slot = 0; slot < 14; slot++) {
        const sx = -1782.4 + slot * 2.98;
        LMK.put(matStripe, box(frame(sx - 1.49, rz, 0), 0, 0, 0.132, 0.12, 0.015, 4.6), -1);
        /* Leave entrance/exit aisle (slot 6-7 on south row) open + ~20% natural open spots */
        if (ri === 3 && (slot === 6 || slot === 7)) continue;
        if (rnd() < 0.20) continue;
        CAR_INSTS.push({
          x: sx + (rnd() - 0.5) * 0.16,
          z: rz + (rnd() - 0.5) * 0.22,
          yaw: (ri % 2 === 0 ? 0 : Math.PI) + (rnd() - 0.5) * 0.08,
          col: CAR_COLS[(rnd() * CAR_COLS.length) | 0],
          isSuv: rnd() < 0.48,
        });
      }
    }

    /* Pos Parkir Mobil KAI + Ticket Dispenser + Red-White Barrier Arm + Backlit Overhead Sign */
    const fGateC = frame(-1762.2, -113.8, 0);
    LMK.put(matAndesite, box(fGateC, -2.8, 0, 0.12, 2.2, 0.20, 2.4), -1);
    LMK.put(matKaiNavy,  box(fGateC, -2.8, 0, 0.32, 1.9, 2.45, 2.1), -1);
    LMK.put(w1SkyGlass,  box(fGateC, -2.8, 0, 1.25, 2.0, 1.05, 1.65), -1);
    LMK.put(matKaiOrg,   box(fGateC, -2.8, 0, 2.75, 2.35, 0.32, 2.55), -1);
    /* Automated barrier housing + horizontal arm */
    LMK.put(matKaiOrg,   box(fGateC, -1.2, 0.4, 0.14, 0.42, 1.05, 0.42), -1);
    LMK.put(matRedGate,  box(fGateC,  0.5, 0.4, 0.92, 3.2, 0.08, 0.08), -1);
    LMK.put(matStripe,   box(fGateC,  0.5, 0.4, 0.925, 1.6, 0.09, 0.09), -1);
    /* Overhead Portal Sign: PARKIR MOBIL · STASIUN TANAH ABANG */
    LMK.put(matGalv, cyl(-1766.4, -113.5, 0.12, 4.6, 0.12, 0.14, 8), -1);
    LMK.put(matGalv, cyl(-1758.0, -113.5, 0.12, 4.6, 0.12, 0.14, 8), -1);
    LMK.put(matCharc, box(fGateC, 0, 0.3, 4.25, 8.8, 1.25, 0.26), -1);
    const mParkCar = makeSign('taParkCarSign', 'P  PARKIR MOBIL', 'STASIUN TANAH ABANG · KAI SERVICES', '#183868', '#ffffff', '#ed6b23', null, 768, 176);
    putArchSign(mParkCar, 8.4, 1.08, fGateC, 0, 0.46, 4.88, 0);
  }

  /* ==========================================================================
     3) PARKIRAN MOTOR TERPADU (x: -1786..-1760, z: -107..-62 — 3 SHADED CANOPIES + 148 BIKES!)
     ========================================================================== */
  const MOTO_INSTS = [];
  {
    const fMot = frame(-1773.2, -84.5, 0);
    LMK.put(matAsphalt,  box(fMot, 0, 0, 0.02, 26.8, 0.11, 45.0), -1);
    LMK.put(matAndesite, box(fMot, 0, -22.5, 0.04, 27.2, 0.22, 0.38), -1);
    LMK.put(matAndesite, box(fMot, -13.4, 0, 0.04, 0.38, 0.22, 45.2), -1);
    LMK.put(matAndesite, box(fMot,  13.4, 0, 0.04, 0.38, 0.22, 45.2), -1);

    /* 3 Shaded Polycarbonate Steel Canopies running North-South (6.0 m wide x 39 m long) */
    const CAN_XS = [-1782.0, -1773.2, -1764.4];
    const MOTO_COLS = [0x1c1f24, 0xebedf0, 0xc82224, 0x223862, 0x8d959e, 0x204d38, 0x6a1c28, 0x3b4048, 0xd8a828];
    for (let ci = 0; ci < CAN_XS.length; ci++) {
      const cx = CAN_XS[ci];
      const fC = frame(cx, -84.5, 0);
      /* Translucent arched polycarbonate roof + charcoal beams */
      LMK.put(matPolyRoof, box(fC, 0, 0, 3.18, 5.8, 0.12, 39.2), -1);
      LMK.put(matCharc,    box(fC, -2.75, 0, 3.06, 0.18, 0.20, 39.4), -1);
      LMK.put(matCharc,    box(fC,  2.75, 0, 3.06, 0.18, 0.20, 39.4), -1);
      LMK.put(matStripe,   box(fC, 0, 0, 0.132, 0.14, 0.015, 38.0), -1);
      for (let cz = -103; cz <= -66; cz += 7.4) {
        LMK.put(matCharc, cyl(cx, cz, 0.12, 3.05, 0.09, 0.10, 8), -1);
        LMK.put(matCharc, box(frame(cx, cz, 0), 0, 0, 3.06, 5.7, 0.16, 0.16), -1);
      }
      /* Double rows of parked motorcycles cleanly lined up underneath each canopy (~50 bikes per canopy!) */
      for (let k = 0; k < 28; k++) {
        const mz = -102.2 + k * 1.32;
        for (const sd of [-1, 1]) {
          if (rnd() < 0.12) continue;
          MOTO_INSTS.push({
            x: cx + sd * (1.42 + (rnd() - 0.5) * 0.18),
            z: mz + (rnd() - 0.5) * 0.14,
            yaw: (sd > 0 ? Math.PI * 0.5 : -Math.PI * 0.5) + (rnd() - 0.5) * 0.16,
            col: MOTO_COLS[(rnd() * MOTO_COLS.length) | 0],
            isOjol: false,
          });
        }
      }
    }

    /* Pos Parkir Motor + Barrier Arm + Backlit Sign on South Entrance (z = -62) */
    const fGateM = frame(-1773.2, -61.8, 0);
    LMK.put(matKaiNavy, box(fGateM, 8.8, 0, 0.14, 1.8, 2.35, 1.8), -1);
    LMK.put(w1SkyGlass, box(fGateM, 8.8, 0, 1.10, 1.9, 0.95, 1.45), -1);
    LMK.put(matKaiOrg,  box(fGateM, 8.8, 0, 2.50, 2.2, 0.28, 2.2), -1);
    LMK.put(matRedGate, box(fGateM, 6.4, 0.2, 0.88, 2.6, 0.08, 0.08), -1);
    LMK.put(matGalv, cyl(-1777.8, -61.6, 0.12, 4.3, 0.11, 0.13, 8), -1);
    LMK.put(matGalv, cyl(-1768.6, -61.6, 0.12, 4.3, 0.11, 0.13, 8), -1);
    LMK.put(matCharc, box(fGateM, 0, 0.2, 3.95, 9.6, 1.18, 0.24), -1);
    const mParkMot = makeSign('taParkMotSign', 'P  PARKIR MOTOR', 'KAI SERVICES · TARIF RESMI', '#1e2c5c', '#ffffff', '#ed6b23', null, 768, 176);
    putArchSign(mParkMot, 9.1, 1.02, fGateM, 0, 0.36, 4.54, 0);
  }

  /* ==========================================================================
     4) HALTE INTEGRASI TRANSJAKARTA / MIKROTRANS JAKLINGKO (OSM JALUR 1–3)
        + ZONA PICK-UP OJOL (GOJEK / GRAB)
     ========================================================================== */
  {
    const mHalteSign = makeSign('taHalteSign', 'HALTE INTEGRASI JAKLINGKO', 'TRANSJAKARTA  ·  MIKROTRANS  ·  JALUR 1-3', '#125ea8', '#ffffff', '#ed6b23', null, 1024, 208);

    /* 2 Modern Blue-White Island Shelters neatly aligned between OSM Jalur 1/2/3 */
    const SHELTER_XS = [-1754.2, -1747.8];
    for (let si = 0; si < SHELTER_XS.length; si++) {
      const sx = SHELTER_XS[si];
      const fS = frame(sx, -54.0, Math.PI * 0.5); // +u = South (+Z), -v = East (+X)
      LMK.put(matAndesite, box(fS, 0, 0, 0.04, 58.0, 0.32, 2.35), -1);
      LMK.put(matYellow,   box(fS, 0, -1.06, 0.365, 57.6, 0.02, 0.22), -1);
      LMK.put(matYellow,   box(fS, 0,  1.06, 0.365, 57.6, 0.02, 0.22), -1);
      /* Canopy roof + blue TransJakarta fascia + columns */
      LMK.put(matWhiteClean, box(fS, 0, 0, 3.55, 59.0, 0.24, 3.25), -1);
      LMK.put(matTjBlue,     box(fS, 0, 0, 3.30, 59.2, 0.34, 3.35), -1);
      LMK.put(matKaiOrg,     box(fS, 0, 0, 3.18, 59.3, 0.12, 3.38), -1);
      for (let uz = -26; uz <= 26; uz += 6.5) {
        LMK.put(matGalv, cyl(sx, -54.0 + uz, 0.34, 3.05, 0.08, 0.09, 8), -1);
        LMK.put(matGalv, box(fS, uz, 0, 0.95, 2.8, 0.06, 0.06), -1); // stainless queue rail
      }
      if (si === 1) {
        putArchSign(mHalteSign, 12.0, 0.92, fS, 0, -1.72, 3.52, Math.PI);
      } else {
        putArchSign(mHalteSign, 12.0, 0.92, fS, 0,  1.72, 3.52, 0);
      }
    }

    /* 4 Parked Blue-White Mikrotrans JakLingko Minivans waiting in Jalur 1 & Jalur 2 */
    const MIKROS = [
      [-1756.4, -74.0], [-1756.2, -56.0], [-1750.8, -68.0], [-1750.5, -42.0],
    ];
    for (const [vx, vz] of MIKROS) {
      const fV = frame(vx, vz, Math.PI * 0.5);
      LMK.put(matCharc,      box(fV, 0, 0, 0.16, 4.1, 0.28, 1.62), -1); // underbody/wheels
      LMK.put(matWhiteClean, box(fV, 0, 0, 0.44, 4.35, 1.48, 1.66), -1); // upper white van body
      LMK.put(matTjBlue,     box(fV, 0, 0, 0.44, 4.38, 0.68, 1.68), -1); // lower JakLingko blue wrap
      LMK.put(matKaiOrg,     box(fV, 0, 0, 1.12, 4.40, 0.10, 1.70), -1); // JakLingko orange stripe
      LMK.put(w1SkyGlass,    box(fV, 0.2, 0, 1.24, 3.6, 0.52, 1.70), -1); // side & front windows
      LMK.put(matWhiteClean, box(fV, -0.2, 0, 1.92, 1.4, 0.18, 1.05), -1); // roof AC unit
    }

    /* 1 Full-Size TransJakarta Metrotrans Blue-White Bus docked at Jalur 3! */
    {
      const fBus = frame(-1744.6, -54.0, Math.PI * 0.5);
      LMK.put(matCharc,      box(fBus, 0, 0, 0.22, 11.4, 0.45, 2.38), -1);
      LMK.put(matWhiteClean, box(fBus, 0, 0, 0.66, 11.8, 2.35, 2.48), -1);
      LMK.put(matTjBlue,     box(fBus, 0, 0, 0.66, 11.86, 0.96, 2.52), -1);
      LMK.put(matKaiOrg,     box(fBus, 0, 0, 1.62, 11.88, 0.14, 2.54), -1);
      LMK.put(w1SkyGlass,    box(fBus, 0.2, 0, 1.82, 10.6, 0.94, 2.53), -1);
      LMK.put(matWhiteClean, box(fBus, -0.4, 0, 3.02, 4.4, 0.34, 1.65), -1); // rooftop AC pod
    }

    /* Zona Pick-Up Ojol (Gojek / Grab) on South-East Apron (x: -1784..-1756, z: +6..+24) */
    const fOj = frame(-1770.5, 15.0, 0);
    LMK.put(matAsphalt,  box(fOj, 0, 0, 0.02, 28.0, 0.10, 18.0), -1);
    LMK.put(matOjolGrn,  box(fOj, 0, -8.8, 0.06, 28.2, 0.18, 0.36), -1);
    LMK.put(matOjolGrn,  box(fOj, 0,  8.8, 0.06, 28.2, 0.18, 0.36), -1);
    /* Modern Green-Trimmed Ojol Waiting Shelter Canopy */
    LMK.put(matCharc,    box(fOj, 0, -4.2, 3.25, 19.5, 0.26, 4.4), -1);
    LMK.put(matOjolGrn,  box(fOj, 0, -4.2, 3.05, 19.7, 0.28, 4.55), -1);
    for (let ox = -8.5; ox <= 8.5; ox += 4.25) {
      LMK.put(matCharc, cyl(-1770.5 + ox, 10.8, 0.12, 3.0, 0.10, 0.11, 8), -1);
    }
    const mOjolSign = makeSign('taOjolSign', 'ZONA PICK-UP OJOL', 'GOJEK  ·  GRAB  ·  DROP-OFF PENUMPANG', '#0d7a38', '#ffffff', '#f5c418', null, 768, 176);
    putArchSign(mOjolSign, 8.8, 0.92, fOj, 0, -1.88, 3.30, 0);
    putBench(-1775.0, 10.8, 0, 0.14);
    putBench(-1766.0, 10.8, 0, 0.14);

    /* 20 Parked Ojol Motorbikes waiting in pickup bays! */
    for (let oi = 0; oi < 20; oi++) {
      const row = (oi / 10) | 0;
      const colI = oi % 10;
      MOTO_INSTS.push({
        x: -1781.2 + colI * 2.25 + (rnd() - 0.5) * 0.22,
        z: (row === 0 ? 15.8 : 20.4) + (rnd() - 0.5) * 0.25,
        yaw: (row === 0 ? 0 : Math.PI) + (rnd() - 0.5) * 0.24,
        col: 0x109c44,
        isOjol: true,
      });
    }
  }

  /* ---- Build Crisp Instanced 3D Parked Car & Motorcycle Fleets (Zero-Draw-Call Overhead!) ---- */
  {
    const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
    const _Y = new THREE.Vector3(0, 1, 0), _c = new THREE.Color();

    /* Instanced Parked Cars (Body + Tinted Cabin Glass + Dark Wheel/Undercarriage) */
    if (CAR_INSTS.length) {
      const nC = CAR_INSTS.length;
      const clipOpt = SLAB_CLIP ? { clippingPlanes: SLAB_CLIP } : {};
      const mCarBody = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.30, metalness: 0.42, ...clipOpt }), 'taFlatPbr');
      const mCarGlass = patch(new THREE.MeshStandardMaterial({ color: 0x1a2634, roughness: 0.10, metalness: 0.28, ...clipOpt }), 'taFlatPbr');
      const mCarTire = patch(new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.82, metalness: 0.08, ...clipOpt }), 'taFlatPbr');
      const imBody  = new THREE.InstancedMesh(new THREE.BoxGeometry(1.78, 0.66, 4.18), mCarBody, nC);
      const imCabin = new THREE.InstancedMesh(new THREE.BoxGeometry(1.56, 0.56, 2.38), mCarGlass, nC);
      const imRoof  = new THREE.InstancedMesh(new THREE.BoxGeometry(1.52, 0.10, 2.15), mCarBody, nC);
      const imBase  = new THREE.InstancedMesh(new THREE.BoxGeometry(1.74, 0.30, 3.85), mCarTire, nC);
      for (let i = 0; i < nC; i++) {
        const c = CAR_INSTS[i];
        const suvK = c.isSuv ? 1.18 : 1.0;
        _q.setFromAxisAngle(_Y, c.yaw);
        _m.compose(_p.set(c.x, 0.27, c.z), _q, _s.set(1, 1, 1));
        imBase.setMatrixAt(i, _m);
        _m.compose(_p.set(c.x, 0.64, c.z), _q, _s.set(1, suvK, 1));
        imBody.setMatrixAt(i, _m);
        _m.compose(_p.set(c.x, 1.08 + (c.isSuv ? 0.12 : 0), c.z), _q, _s.set(1, suvK, c.isSuv ? 1.14 : 1.0));
        imCabin.setMatrixAt(i, _m);
        _m.compose(_p.set(c.x, 1.38 + (c.isSuv ? 0.16 : 0), c.z), _q, _s.set(1, 1, c.isSuv ? 1.14 : 1.0));
        imRoof.setMatrixAt(i, _m);
        _c.setHex(c.col);
        imBody.setColorAt(i, _c);
        imRoof.setColorAt(i, _c);
      }
      for (const im of [imBase, imBody, imCabin, imRoof]) {
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.castShadow = true; im.receiveShadow = true;
        scene.add(im);
      }
    }

    /* Instanced Parked Motorcycles (Fairing + Handlebar Shield + Seat/Wheels — 168 bikes!) */
    if (MOTO_INSTS.length) {
      const nM = MOTO_INSTS.length;
      const clipOptM = SLAB_CLIP ? { clippingPlanes: SLAB_CLIP } : {};
      const mMotoCol = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.34, metalness: 0.34, ...clipOptM }), 'taFlatPbr');
      const mMotoDk  = patch(new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.78, metalness: 0.12, ...clipOptM }), 'taFlatPbr');
      const imFair = new THREE.InstancedMesh(new THREE.BoxGeometry(0.46, 0.56, 1.56), mMotoCol, nM);
      const imHead = new THREE.InstancedMesh(new THREE.BoxGeometry(0.56, 0.36, 0.32), mMotoCol, nM);
      const imSeat = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.34, 1.72), mMotoDk,  nM);
      for (let i = 0; i < nM; i++) {
        const b = MOTO_INSTS[i];
        _q.setFromAxisAngle(_Y, b.yaw);
        const sY = Math.sin(b.yaw), cY = Math.cos(b.yaw);
        _m.compose(_p.set(b.x, 0.36, b.z), _q, _s.set(1, 1, 1));
        imSeat.setMatrixAt(i, _m);
        _m.compose(_p.set(b.x, 0.62, b.z), _q, _s.set(1, 1, 1));
        imFair.setMatrixAt(i, _m);
        _m.compose(_p.set(b.x + sY * 0.52, 0.96, b.z + cY * 0.52), _q, _s.set(1, 1, 1));
        imHead.setMatrixAt(i, _m);
        _c.setHex(b.col);
        imFair.setColorAt(i, _c);
        imHead.setColorAt(i, b.isOjol ? _c.setHex(0x16b850) : _c);
      }
      for (const im of [imSeat, imFair, imHead]) {
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.castShadow = false; im.receiveShadow = true;
        scene.add(im);
      }
    }
  }

  /* ==========================================================================
     5) BESPOKE UPGRADED w506313910 STASIUN POMPA AIR SDA DKI JAKARTA (BKB WEST BANK)
     ========================================================================== */
  addDet('w506313910', ({ fid, ring, cx, cz }) => {
    const H = 6.2;
    LMK.put(matAndesite,   ext([ring], 0, 1.15), fid);
    LMK.put(w1Champ,       ext([ring], 1.15, H - 0.6), fid);
    LMK.put(matPumpBlu,    hollowParapet(ring, H - 0.6, H + 0.55, 0.0, 0.45), fid);
    LMK.put(matAndesite,   ext([ring], H - 0.65, H - 0.45), fid);
    /* Rooftop pump machinery & twin exhaust vents */
    LMK.put(matGalv,       cyl(cx - 1.2, cz - 0.8, H - 0.4, 1.6, 0.55, 0.55, 10), fid);
    LMK.put(matGalv,       cyl(cx + 1.2, cz + 0.8, H - 0.4, 1.6, 0.55, 0.55, 10), fid);
    /* Backlit SDA DKI JAKARTA plaque facing east toward BKB & Stasiun Tanah Abang */
    const mPumpSign = makeSign('bkbPumpSign', 'STASIUN POMPA AIR', 'DINAS SDA DKI JAKARTA · BANJIR KANAL BARAT', '#154e82', '#ffffff', '#f2b71c', null, 768, 176);
    const fSign = frame(cx, cz, Math.PI * 0.5);
    putArchSign(mPumpSign, 6.2, 1.15, fSign, 0, -3.55, 5.15, Math.PI);
    /* Twin heavy blue-steel discharge pipes extending east from Pump Station down to BKB Sluice Gate! */
    const fPipe = frame(-1931.5, 62.5, 0.08);
    LMK.put(matPumpBlu,  box(fPipe, 0, -1.1, 0.65, 29.0, 0.72, 0.72), fid);
    LMK.put(matPumpBlu,  box(fPipe, 0,  1.1, 0.65, 29.0, 0.72, 0.72), fid);
    /* Steel Sluice-Gate Headframe (Pintu Air) on the West Canal Edge */
    const fSluice = frame(-1916.2, 63.8, Math.PI * 0.5 - 0.08);
    LMK.put(matConcCap,  box(fSluice, 0, 0, 0.0, 6.4, 1.4, 2.2), fid);
    LMK.put(matPumpBlu,  box(fSluice, -2.6, 0, 1.4, 0.36, 3.8, 0.42), fid);
    LMK.put(matPumpBlu,  box(fSluice,  0.0, 0, 1.4, 0.36, 3.8, 0.42), fid);
    LMK.put(matPumpBlu,  box(fSluice,  2.6, 0, 1.4, 0.36, 3.8, 0.42), fid);
    LMK.put(matPumpBlu,  box(fSluice,  0.0, 0, 5.0, 5.8, 0.46, 0.62), fid);
    LMK.put(matYellow,   box(fSluice, -1.3, 0, 5.45, 0.65, 0.55, 0.55), fid); // motorized gate hoist 1
    LMK.put(matYellow,   box(fSluice,  1.3, 0, 5.45, 0.65, 0.55, 0.55), fid); // motorized gate hoist 2
  });

  /* ==========================================================================
     6) BANJIR KANAL BARAT (BKB) 900 m WATERFRONT OVERHAUL
        Exact OSM centerline w762066649 (-355..+546) + north w493606860 (-560..-355)
     ========================================================================== */
  const BKB_MAIN = [[-1941, -355], [-1905.5, 65], [-1867.5, 385.5], [-1860.5, 546]];
  const BKB_NORTH = [[-2069, -589.5], [-1961, -429], [-1941, -355]];

  /* Helper: sample exact centerline + unit tangent (southbound) + west normal (+nx = West, -nx = East) */
  const sampleBkb = (pts, segIdx, u) => {
    const a = pts[segIdx], b = pts[segIdx + 1];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    const tx = dx / L, tz = dz / L;
    const nx = -tz, nz = tx; // Points WEST (-X)!
    return { x: a[0] + dx * u, z: a[1] + dz * u, tx, tz, nx, nz, L, ang: Math.atan2(tz, tx) };
  };
  const isBridgeGap = (z) => (z > -145 && z < -98) || (z > 130 && z < 182) || (z > 522 && z < 562);

  /* 6A) Concrete Sheet-Pile Wall Caps, Galvanized Guardrails, West Promenade, Emerald Turf, Streetlamps & Benches */
  {
    let lampAccum = 10;
    let benchAccum = 18;
    for (let si = 0; si < BKB_MAIN.length - 1; si++) {
      const a = BKB_MAIN[si], b = BKB_MAIN[si + 1];
      const segL = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const step = 12.0;
      const nSteps = Math.max(2, Math.round(segL / step));
      const actualStep = segL / nSteps;

      for (let k = 0; k < nSteps; k++) {
        const uMid = (k + 0.5) / nSteps;
        const st = sampleBkb(BKB_MAIN, si, uMid);
        if (isBridgeGap(st.z)) continue;

        /* West Bank (+10.0 m) & East Bank (-10.0 m): Concrete Embankment Coping Wall + Galvanized Safety Guardrail */
        for (const side of [1, -1]) {
          const dWall = side * 9.95;
          const wx = st.x + st.nx * dWall, wz = st.z + st.nz * dWall;
          const fW = frame(wx, wz, st.ang);
          LMK.put(matConcCap, box(fW, 0, 0, 0.10, actualStep + 0.25, 0.48, 0.65), -1);
          /* Galvanized double horizontal rails + posts every 4 m */
          LMK.put(matGalv,    box(fW, 0, 0, 1.38, actualStep + 0.15, 0.08, 0.08), -1);
          LMK.put(matGalv,    box(fW, 0, 0, 0.96, actualStep + 0.15, 0.06, 0.06), -1);
          for (const po of [-actualStep * 0.33, 0, actualStep * 0.33]) {
            const [px, pz] = fW.P(po, 0);
            LMK.put(matGalv, cyl(px, pz, 0.56, 0.88, 0.045, 0.05, 6), -1);
          }
        }

        /* West Bank Paved Inspection Promenade (d = +10.6..+15.6 m) + Lush Emerald Greenbelt Turf (d = +15.8..+29.5 m) */
        const promX = st.x + st.nx * 13.1, promZ = st.z + st.nz * 13.1;
        LMK.put(matPromSt, box(frame(promX, promZ, st.ang), 0, 0, 0.06, actualStep + 0.35, 0.10, 5.0), -1);

        /* Emerald grass greenbelt strip seamlessly filling the entire West embankment up to Jalan Inspeksi BKB! */
        const turfW = st.z > 200 ? 20.5 : 16.2;
        const turfOff = 15.6 + turfW * 0.5;
        const turfX = st.x + st.nx * turfOff, turfZ = st.z + st.nz * turfOff;
        LMK.put(matTurfBkb, box(frame(turfX, turfZ, st.ang), 0, 0, 0.04, actualStep + 0.45, 0.08, turfW), -1);

        /* Warm Waterfront Streetlamps every ~26 m along West Promenade */
        lampAccum += actualStep;
        if (lampAccum >= 26.0) {
          lampAccum = 0;
          const lx = st.x + st.nx * 11.2, lz = st.z + st.nz * 11.2;
          putLampMast(lx, lz, 6.4, st.ang - Math.PI * 0.5);
        }

        /* Public Waterfront Stone/Wood Benches every ~48 m overlooking the canal */
        benchAccum += actualStep;
        if (benchAccum >= 48.0) {
          benchAccum = 0;
          const bx = st.x + st.nx * 14.5, bz = st.z + st.nz * 14.5;
          putBench(bx, bz, st.ang, 0.16);
        }
      }
    }
  }

  /* 6B) In-River Banjir Kanal Barat Elements: Kubus Apung Trash Boom, Dermaga UPK Badan Air & 3 Cleanup Boats! */
  {
    /* Interpolate exact point on main canal segment 0 ([-1941,-355] -> [-1905.5,65]) or segment 1 (65..385.5) */
    const canalAtZ = (zT) => {
      const si = zT <= 65 ? 0 : (zT <= 385.5 ? 1 : 2);
      const a = BKB_MAIN[si], b = BKB_MAIN[si + 1];
      const u = Math.max(0, Math.min(1, (zT - a[1]) / (b[1] - a[1])));
      return sampleBkb(BKB_MAIN, si, u);
    };

    /* 1) Floating Orange-Yellow Kubus Apung / Saringan Sampah (UPK Badan Air) angled across canal at z = +36..+44! */
    const cBoomA = canalAtZ(34);
    const cBoomB = canalAtZ(45);
    const bStart = [cBoomA.x + cBoomA.nx * 8.6, cBoomA.z + cBoomA.nz * 8.6];
    const bEnd   = [cBoomB.x - cBoomB.nx * 8.6, cBoomB.z - cBoomB.nz * 8.6];
    const bdx = bEnd[0] - bStart[0], bdz = bEnd[1] - bStart[1], bAng = Math.atan2(bdz, bdx);
    const nCubes = 20;
    for (let i = 0; i <= nCubes; i++) {
      const f = i / nCubes;
      const cx = bStart[0] + bdx * f, cz = bStart[1] + bdz * f;
      const fCb = frame(cx, cz, bAng);
      LMK.put(i % 2 === 0 ? matUpkOrg : matYellow, box(fCb, 0, 0, 0.10, 0.88, 0.34, 0.72), -1);
    }
    /* Anchor bollards on both banks */
    LMK.put(matYellow, cyl(cBoomA.x + cBoomA.nx * 9.8, cBoomA.z + cBoomA.nz * 9.8, 0.56, 0.75, 0.18, 0.20, 8), -1);
    LMK.put(matYellow, cyl(cBoomB.x - cBoomB.nx * 9.8, cBoomB.z - cBoomB.nz * 9.8, 0.56, 0.75, 0.18, 0.20, 8), -1);

    /* 2) Dermaga UPK Badan Air Maintenance Jetty on West Bank (z = +14) */
    const cPier = canalAtZ(14);
    const pxP = cPier.x + cPier.nx * 7.8, pzP = cPier.z + cPier.nz * 7.8;
    const fPier = frame(pxP, pzP, cPier.ang);
    LMK.put(matConcCap, box(fPier, 0, 0, 0.18, 13.5, 0.36, 3.4), -1);
    LMK.put(woodLM,     box(fPier, 0, 0, 0.54, 13.2, 0.08, 3.1), -1);
    for (const po of [-5.8, -2.0, 2.0, 5.8]) {
      const [pilX, pilZ] = fPier.P(po, -1.4);
      LMK.put(matCharc, cyl(pilX, pilZ, 0.0, 1.45, 0.14, 0.14, 8), -1);
      LMK.put(matUpkOrg, cyl(pilX, pilZ, 1.45, 0.18, 0.16, 0.16, 8), -1);
    }
    /* Small UPK Badan Air equipment shelter & sign on West Bank right behind jetty */
    const shX = cPier.x + cPier.nx * 12.6, shZ = cPier.z + cPier.nz * 12.6;
    const fUpkSh = frame(shX, shZ, cPier.ang);
    LMK.put(matUpkOrg,     box(fUpkSh, 0, 0, 0.16, 4.4, 2.5, 2.6), -1);
    LMK.put(matTjBlue,     box(fUpkSh, 0, 0, 2.66, 4.8, 0.28, 3.0), -1);
    const mUpkSign = makeSign('bkbUpkSign', 'UPK BADAN AIR DKI', 'POSKO KEBERSIHAN BANJIR KANAL BARAT', '#e8580c', '#ffffff', '#125ea8', null, 512, 144);
    putArchSign(mUpkSign, 3.8, 0.68, fUpkSh, 0, -1.36, 2.10, Math.PI);

    /* 3) 3 Sculpted Orange-Blue UPK Badan Air Cleanup Boats floating on the water! */
    const putUpkBoat = (zB, latOff, yawDelta = 0) => {
      const cB = canalAtZ(zB);
      const bx = cB.x + cB.nx * latOff, bz = cB.z + cB.nz * latOff;
      const fBt = frame(bx, bz, cB.ang + yawDelta);
      LMK.put(matUpkOrg,     box(fBt, 0, 0, 0.12, 4.6, 0.56, 1.65), -1); // fiberglass orange hull
      LMK.put(matUpkOrg,     box(fBt, 2.65, 0, 0.18, 1.05, 0.50, 1.15), -1); // tapered bow
      LMK.put(matTjBlue,     box(fBt, 0, 0, 0.66, 4.8, 0.12, 1.74), -1); // blue gunwale rim
      LMK.put(matWhiteClean, box(fBt, -0.8, 0, 0.48, 0.55, 0.12, 1.50), -1); // aft bench
      LMK.put(matWhiteClean, box(fBt,  0.9, 0, 0.48, 0.55, 0.12, 1.50), -1); // mid bench
      LMK.put(matCharc,      box(fBt, -2.35, 0, 0.36, 0.52, 0.68, 0.38), -1); // outboard motor
      LMK.put(matYellow,     box(fBt,  0.05, 0, 0.48, 1.05, 0.55, 1.12), -1); // floating waste basket
    };
    putUpkBoat(14.5, 4.4, 0.04);   // Moored right alongside Dermaga UPK Badan Air
    putUpkBoat(29.0, 0.6, -0.22);  // Active skimmer boat approaching the Kubus Apung trash boom!
    putUpkBoat(258.0, 2.8, 0.12);  // Second patrol cleanup boat south of Flyover Jatibaru!
  }

  /* ==========================================================================
     7) 195+ REAL PHYSICAL MULTI-SPECIES TREES (TREEDATA) + 200+ TROPICAL SHRUBS
        Valid species indices: 0=angsana, 1=trembesi, 3=palem, 4=tabebuya_pink,
        6=beringin, 7=mahoni, 11=ketapang_tier, 12=bambu, 13=tabebuya_yel, 15=semak
     ========================================================================== */
  {
    const RIP_WEST_SP = [12, 1, 11, 0, 3, 12, 13, 11, 1, 4, 15, 7];
    const RIP_EAST_SP = [12, 11, 3, 15, 12, 13];
    const PLAZA_SP    = [11, 3, 13, 4, 0, 11, 3];
    const SHRUB_COLS  = [[0.18, 0.52, 0.20], [0.24, 0.58, 0.22], [0.16, 0.48, 0.19], [0.28, 0.56, 0.20]];

    /* 7A) West Bank Banjir Kanal Barat Lush Riparian Corridor (z = -348 .. +532, ~115 physical trees + ~130 shrubs!) */
    let tIdx = 0;
    for (let si = 0; si < BKB_MAIN.length - 1; si++) {
      const a = BKB_MAIN[si], b = BKB_MAIN[si + 1];
      const segL = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let dist = 8; dist < segL - 6; dist += 11.5) {
        const st = sampleBkb(BKB_MAIN, si, dist / segL);
        if (isBridgeGap(st.z)) continue;
        /* Skip directly inside Pump Station footprint (-1948, 62) */
        const nearPump = Math.hypot(st.x + st.nx * 24 - (-1948.3), st.z + st.nz * 24 - 61.8) < 12;

        /* Row 1: Promenade-edge tall shade canopy (d = +17.5..+20.5 m) */
        const d1 = 17.6 + rnd() * 2.6;
        const x1 = st.x + st.nx * d1, z1 = st.z + st.nz * d1;
        if (!_roadNear(x1, z1, -1, 1.2)) {
          pushTree(x1, z1, RIP_WEST_SP[tIdx++ % RIP_WEST_SP.length]);
        }

        /* Row 2: Inner embankment riparian cluster (d = +23.5..+28.8 m, safely east of Jalan Inspeksi!) */
        if (!nearPump && (tIdx % 2 === 0 || st.z > 190)) {
          const d2 = (st.z > 190 ? 25.0 : 23.2) + rnd() * 4.5;
          const x2 = st.x + st.nx * d2, z2 = st.z + st.nz * d2;
          if (!_roadNear(x2, z2, -1, 1.5)) {
            pushTree(x2, z2, RIP_WEST_SP[(tIdx + 4) % RIP_WEST_SP.length]);
          }
        }

        /* Dense riverside tropical shrubs flanking embankment & promenade (d = +16.2 & +22.0) */
        const sx1 = st.x + st.nx * (16.2 + rnd() * 1.6), sz1 = st.z + st.nz * (16.2 + rnd() * 1.6);
        pushShrub(sx1, sz1, 0.16, 1.45 + rnd() * 0.45, SHRUB_COLS[tIdx % SHRUB_COLS.length]);
        if (tIdx % 2 === 0 && !nearPump) {
          const sx2 = st.x + st.nx * (21.5 + rnd() * 4.2), sz2 = st.z + st.nz * (21.5 + rnd() * 4.2);
          pushShrub(sx2, sz2, 0.16, 1.55 + rnd() * 0.50, SHRUB_COLS[(tIdx + 1) % SHRUB_COLS.length]);
        }
      }
    }

    /* 7B) North BKB Continuation (w493606860, z = -555 .. -360): 22 lush riparian trees + 22 shrubs! */
    for (let si = 0; si < BKB_NORTH.length - 1; si++) {
      const a = BKB_NORTH[si], b = BKB_NORTH[si + 1];
      const segL = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let dist = 10; dist < segL - 6; dist += 14.0) {
        const st = sampleBkb(BKB_NORTH, si, dist / segL);
        const dW = 13.5 + rnd() * 6.0;
        const xw = st.x + st.nx * dW, zw = st.z + st.nz * dW;
        if (!_roadNear(xw, zw, -1, 1.2)) pushTree(xw, zw, RIP_WEST_SP[tIdx++ % RIP_WEST_SP.length]);
        pushShrub(st.x + st.nx * 11.2, st.z + st.nz * 11.2, 0.16, 1.4, SHRUB_COLS[tIdx % SHRUB_COLS.length]);
      }
    }

    /* 7C) East Bank BKB Narrow Green Strip (strictly clear of railway tracks: z < -152 & z > +272!) */
    for (let si = 0; si < BKB_MAIN.length - 1; si++) {
      const a = BKB_MAIN[si], b = BKB_MAIN[si + 1];
      const segL = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let dist = 10; dist < segL - 10; dist += 15.0) {
        const st = sampleBkb(BKB_MAIN, si, dist / segL);
        if (isBridgeGap(st.z)) continue;
        /* Always safe low shrubs right behind East guardrail (-10.8 m, clear of tracks!) */
        if (st.z < -148 || st.z > 268) {
          const xe = st.x - st.nx * (12.2 + rnd() * 2.2), ze = st.z - st.nz * (12.2 + rnd() * 2.2);
          if (!_roadNear(xe, ze, -1, 1.4)) pushTree(xe, ze, RIP_EAST_SP[tIdx++ % RIP_EAST_SP.length]);
        }
        if (dist % 30 < 15) {
          pushShrub(st.x - st.nx * 10.9, st.z - st.nz * 10.9, 0.16, 1.15, SHRUB_COLS[tIdx % SHRUB_COLS.length]);
        }
      }
    }

    /* 7D) Stasiun Tanah Abang Baru East Plaza, Parking Perimeter & Jl. Jatibaru Boulevard Trees (~44 trees + ~45 shrubs!) */
    const PLAZA_TREES = [
      /* Taman Transit Stasiun Tanah Abang (fills bare dirt lot x=-1806..-1787, z=-138..-102 with lush tropical canopy!) */
      [-1802.5, -131.5, 11], [-1796.5, -131.5, 13], [-1791.0, -131.5, 3],
      [-1802.5, -124.5, 4],  [-1791.0, -124.5, 11],
      [-1802.5, -111.5, 11], [-1796.5, -110.0, 13], [-1791.0, -111.5, 3],
      [-1802.5, -104.5, 0],  [-1791.0, -104.5, 4],
      /* North perimeter along Jl. Taman Jatibaru (north of Parkiran Mobil, z = -148.5) */
      [-1784, -149.2, 11], [-1775, -149.2, 3], [-1766, -149.2, 13], [-1757, -149.2, 11], [-1748, -149.2, 3], [-1739, -149.2, 11],
      /* Divider green strip between Parkiran Mobil (z=-113) and Parkiran Motor (z=-107) */
      [-1785, -110.2, 3], [-1778, -110.2, 11], [-1770, -110.2, 13], [-1754, -110.2, 3], [-1745, -110.2, 11],
      /* West border between Station North Wing & Parking Lots (x = -1791) */
      [-1791.5, -140, 3], [-1791.5, -128, 11], [-1791.5, -116, 4], [-1791.5, -100, 3], [-1791.5, -88, 11], [-1791.5, -76, 13], [-1791.5, -64, 3],
      /* East Plaza Promenade & Rotunda Forecourt Framing (strictly outside Rotunda r > 34 m & outside parking/halte!) */
      [-1776, -57.5, 11], [-1766, -57.5, 13], [-1762, -49.5, 3], [-1762, -37.5, 11], [-1762, -26.5, 4], [-1762, -15.5, 3],
      [-1776, 1.5, 11], [-1766, 1.5, 13], [-1754, -8.5, 11], [-1744, -8.5, 3],
      /* East border outside Halte Integrasi Jalur 3 (x = -1736) */
      [-1736.5, -86, 11], [-1736.5, -72, 3], [-1736.5, -58, 13], [-1736.5, -44, 11], [-1736.5, -30, 4], [-1736.5, -18, 3],
      /* South border outside Zona Ojol & Jl. Jatibaru sidewalk (z = +26..+36) */
      [-1788, 12, 11], [-1788, 22, 3], [-1782, 26.8, 13], [-1772, 26.8, 11], [-1762, 26.8, 3], [-1752, 26.8, 11],
      /* Jl. Jatibaru South & Skybridge approach shade trees */
      [-1804, 168, 11], [-1800, 198, 13], [-1796, 232, 11], [-1792, 266, 3],
    ];
    for (let i = 0; i < PLAZA_TREES.length; i++) {
      const [tx, tz, sp] = PLAZA_TREES[i];
      pushTree(tx, tz, sp ?? PLAZA_SP[i % PLAZA_SP.length]);
      pushShrub(tx + 1.4, tz + 1.2, 0.16, 1.18, SHRUB_COLS[i % SHRUB_COLS.length]);
    }
  }

  window.__tanahAbangHubAudit = {
    parkedCars: CAR_INSTS.length,
    parkedMotos: MOTO_INSTS.filter(m => !m.isOjol).length,
    ojolMotos: MOTO_INSTS.filter(m => m.isOjol).length,
    treesAdded: _nTreesAdded,
    shrubsAdded: _nShrubsAdded,
  };
}
