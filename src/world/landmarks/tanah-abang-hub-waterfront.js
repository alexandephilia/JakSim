import * as THREE from 'three';
import { tubeBetween } from '../arch/tectonic-kernel.js';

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

  const EXTRA_TREES = (ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || []);
  if (!window.__EXTRA_SHRUBS) window.__EXTRA_SHRUBS = [];
  if (!ctx.CUSTOM_NO_TREE_RECTS) ctx.CUSTOM_NO_TREE_RECTS = [];
  if (!ctx.CUSTOM_STERILE_RECTS) ctx.CUSTOM_STERILE_RECTS = [];
  const waSeats = WORLD_ANCHORS ? WORLD_ANCHORS.seats : null;
  const _roadNear = typeof ctx.roadNear === 'function' ? ctx.roadNear : () => false;

  /* Fast local KRL rail clearance index for Tanah Abang -> Karet / Palmerah (zero branches clipping trains!) */
  const _railSegs = [];
  for (const rl of (ctx.RAILPL || [])) {
    const p = rl.pl && rl.pl.p;
    if (!p || p.length < 2) continue;
    for (let i = 0; i < p.length - 1; i++) {
      const ax = p[i][0], az = p[i][1], bx = p[i + 1][0], bz = p[i + 1][1];
      if (Math.max(ax, bx) < -2380 || Math.min(ax, bx) > -1280 || Math.max(az, bz) < -620 || Math.min(az, bz) > 2120) continue;
      _railSegs.push([ax, az, bx, bz]);
    }
  }
  const _railNear = (px, pz, pad = 8.4) => {
    for (let i = 0; i < _railSegs.length; i++) {
      const s = _railSegs[i];
      const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz || 1;
      const u = Math.max(0, Math.min(1, ((px - s[0]) * dx + (pz - s[1]) * dz) / l2));
      if (Math.hypot(s[0] + dx * u - px, s[1] + dz * u - pz) < pad) return true;
    }
    return false;
  };

  /* Register parking canopies, halte, ojol, and BKB South active sports/RPTRA courts so random OSM trees/PKL never pierce them */
  const LOCAL_PROTECT_RECTS = [
    [-1787.5, -1738.5, -145.5, -112.5], // Parkiran Mobil Terpadu
    [-1787.5, -1759.5, -107.5, -61.0],  // Parkiran Motor Terpadu (3 kanopi)
    [-1759.5, -1740.0,  -91.5, -17.0],  // Halte Integrasi TransJakarta / JakLingko (Jalur 1-3)
    [-1785.5, -1755.5,    5.0,  25.0],  // Zona Pick-Up Ojol
    [-1814.5, -1800.5,    5.0,  71.0],  // South Plaza Shaded Walkway Canopy ONLY (keeps flanking garden islands open for 3D trees!)
    [-1798.0, -1790.0,   13.0,  20.5],  // Pos Layanan KAI Commuter
    [-2045.0, -2019.0, 1126.0, 1154.0], // Taman Olahraga BKB Petamburan Futsal/Basket Court
    [-2038.0, -2018.0,  910.0,  930.0], // Taman Bermain & Gazebo Petamburan Utara
    [-1492.0, -1464.0, 1829.0, 1844.0], // RPTRA Bonti active pavilion & play court
    [-1884.0, -1867.0, 1866.0, 1894.0], // Taman RT 001/07 Pejompongan court
    [-1744.0, -1720.0, 1846.0, 1870.0], // Taman Pertemuan Kali Krukut - BKB circular plaza
    [-1796.5, -1788.0,  572.5,  583.0], // Halte JPO Blok G waiting apron (zero trees piercing shelter roof!)
    [-1796.5, -1779.0,  598.5,  609.0], // Simpang Jl. Jembatan Tinggi / KS Tubun traffic splitter island (sightline clear!)
  ];
  ctx.CUSTOM_NO_TREE_RECTS.push(
    ...LOCAL_PROTECT_RECTS,
    [-1812.0, -1787.0, 558.0, 588.0], // NW JPO Blok G commuter plaza & pocket park (curated trees only!)
    [-1782.0, -1764.0, 571.0, 602.0], // Pasar Tanah Abang Blok G west pedestrian forecourt (curated tree pits only!)
  );
  ctx.CUSTOM_STERILE_RECTS.push(
    ...LOCAL_PROTECT_RECTS,
    [-1842.0, -1784.0,   2.0, 102.0], // Stasiun Tanah Abang Baru South Intermodal Transit Forecourt (PKL/clutter sterile only!)
    [-1768.0, -1696.0, 634.0, 722.0], // Taman & Parkir Selatan Pasar Tanah Abang Blok G (PKL/clutter sterile only!)
    [-1813.0, -1787.0, 558.0, 588.0], // NW JPO Blok G commuter plaza & pocket park (curated props only!)
    [-1782.0, -1764.0, 571.0, 602.0], // Pasar Tanah Abang Blok G west pedestrian forecourt (curated props only!)
  );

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
  /* CRITICAL STAGE-1 FIX: Route ALL Tanah Abang Hub & BKB Waterfront trees to ctx.state.EXTRA_TREES (consumed by flushStage1Trees),
     NEVER stale TREEDATA! Enforce KRL rail clearance so zero canopies clip trains. */
  const pushTree = (x, z, sp, sc = 0.96) => {
    if (inProtected(x, z) || _railNear(x, z, 8.2)) return;
    EXTRA_TREES.push([x, z, sp, sc, 1.05, 2]);
    _nTreesAdded++;
  };
  const pushShrub = (x, z, y = 0.18, sc = 1.35, col = [0.20, 0.54, 0.22], kind = 'shrub') => {
    if (inProtected(x, z) || _railNear(x, z, 5.2)) return;
    window.__EXTRA_SHRUBS.push([x, y, z, rnd() * 6.28, sc, sc * 0.65, sc * 0.92, col[0], col[1], col[2], kind]);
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
  const matPolyRoof = patch(new THREE.MeshStandardMaterial({ color: 0x8fb5cf, roughness: 0.18, metalness: 0.12, transparent: true, opacity: 0.72, depthWrite: false }), 'taFlatPbr');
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

    /* ========================================================================
       1B) STASIUN TANAH ABANG BARU SOUTH INTERMODAL TRANSIT PLAZA (Img 3!)
       Replaces the entire bare brown mud wasteland between Rotunda / South Wing
       (`z = +2..+25`), KRL Platform 1 (`x = -1842`), and Flyover Jl. Jatibaru (`z = +50..+105`)
       with multi-tone granite concourse paving, shaded commuter walkway canopy
       toward JPM Skybridge, sculpted tropical planter courts, benches, lamp masts,
       security/ticket kiosk, wayfinding totems, and layered trees/shrubs!
       ======================================================================== */
    {
      const _roadClearPlz = (px, pz, pad = 1.6) => !_roadNear(px, pz, -1, pad) && !_railNear(px, pz, 5.2);
      /* 1) Diagonal-fitted multi-tone granite & andesite plaza apron covering 100% of bare soil without clipping Jl. Jatibaru or KRL tracks */
      for (let pz = 4; pz <= 94; pz += 6.0) {
        for (let px = -1838; px <= -1784; px += 6.0) {
          /* Skip inside Rotunda stair circle & South Wing footprint */
          if (Math.hypot(px - (-1811.5), pz - (-25.5)) < 26.8) continue;
          if (px < -1820 && pz < 25.5) continue;
          /* Diagonal southeastern limit strictly north-west of Jl. Jatibaru Raya carriageway */
          const zFlyLim = 44.0 + ((-1760 - px) * 0.72);
          if (pz > zFlyLim) continue;
          if (!_roadClearPlz(px, pz, 1.35)) continue;
          const isBand = ((Math.floor((px + 1840) / 6) + Math.floor(pz / 6)) & 1) === 0;
          LMK.put(isBand ? matGranite : matPromSt, box(frame(px, pz, 0), 0, 0, 0.04, 6.2, 0.11, 6.2), -1);
        }
      }
      /* 2) Shaded Architectural Commuter Walkway Canopy linking Rotunda South Stairs -> Jatibaru / JPM Link (`[-1805, +6]` -> `[-1810, +72]`) */
      const cA = [-1804.0, 7.0], cB = [-1811.0, 68.0];
      const cdx = cB[0] - cA[0], cdz = cB[1] - cA[1], cLen = Math.hypot(cdx, cdz);
      const cAng = Math.atan2(cdz, cdx);
      const fCan = frame((cA[0] + cB[0]) * 0.5, (cA[1] + cB[1]) * 0.5, cAng);
      /* Granite walkway runner + yellow tactile guiding block strip along canopy centerline */
      LMK.put(matAndesite, box(fCan, 0, 0, 0.08, cLen + 2.0, 0.12, 5.2), -1);
      LMK.put(matYellow,   box(fCan, 0, 0, 0.205, cLen + 1.0, 0.015, 0.42), -1);
      /* Charcoal portal frames + translucent sky-glass skylight + warm soffit LED strip + timber accent fascia */
      LMK.put(matCharc,    box(fCan, 0, -2.25, 3.35, cLen + 1.2, 0.24, 0.34), -1);
      LMK.put(matCharc,    box(fCan, 0,  2.25, 3.35, cLen + 1.2, 0.24, 0.34), -1);
      LMK.put(matKaiOrg,   box(fCan, 0, -2.42, 3.32, cLen + 1.2, 0.14, 0.08), -1);
      LMK.put(matKaiOrg,   box(fCan, 0,  2.42, 3.32, cLen + 1.2, 0.14, 0.08), -1);
      LMK.put(matPolyRoof, box(fCan, 0, 0, 3.50, cLen + 0.8, 0.12, 4.35), -1);
      LMK.put(matLampGlow, box(fCan, 0, 0, 3.34, cLen - 2.0, 0.06, 0.24), -1);
      for (let u = -cLen * 0.46; u <= cLen * 0.46 + 0.1; u += 7.4) {
        LMK.put(matCharc, box(fCan, u, 0, 3.36, 0.20, 0.22, 4.75), -1);
        for (const sd of [-1, 1]) {
          const [px, pz] = fCan.P(u, sd * 2.15);
          LMK.put(matAndesite, cyl(px, pz, -0.15, 0.58, 0.22, 0.24, 8), -1);
          LMK.put(matCharc,    cyl(px, pz,  0.42, 3.00, 0.11, 0.12, 8), -1);
        }
      }
      /* 3) Three Sculpted Raised Tropical Transit Garden Planter Islands flanking the canopy */
      const PLZ_GARDENS = [
        { x: -1824.5, z: 42.0, w: 14.5, d: 18.0, a: 0.075 },
        { x: -1823.0, z: 68.0, w: 13.0, d: 16.5, a: 0.075 },
        { x: -1793.5, z: 36.0, w: 11.0, d: 16.0, a: 0.075 },
      ];
      for (let gi = 0; gi < PLZ_GARDENS.length; gi++) {
        const g = PLZ_GARDENS[gi];
        const fG = frame(g.x, g.z, g.a);
        /* Sculpted 2-tier transit plaza planter: lower perimeter granite seat bench (0.48 m) + elevated stone planter wall (1.18 m)
           so every 3D tree (yBase = 1.18 m > 1.0 m) & flowering shrub (y = 1.24 m > 1.2 m) renders lushly above demolished OSM w493626825! */
        LMK.put(matAndesite, box(fG, 0, 0, 0.08, g.w + 0.8, 0.44, g.d + 0.8), -1);
        LMK.put(matGranite,  box(fG, 0, 0, 0.48, g.w + 0.9, 0.10, g.d + 0.9), -1);
        LMK.put(matConcCap,  box(fG, 0, 0, 0.56, g.w - 0.6, 0.64, g.d - 0.6), -1);
        LMK.put(matAndesite, box(fG, 0, 0, 1.16, g.w - 0.4, 0.10, g.d - 0.4), -1);
        LMK.put(matTurfBkb,  box(fG, 0, 0, 1.12, g.w - 1.2, 0.16, g.d - 1.2), -1);
        /* Stepped inner stone feature bar + lush multi-species trees & dense flowering border! */
        LMK.put(matGranite, box(fG, 0, 0, 1.22, g.w - 3.6, 0.10, 1.15), -1);
        const tPts = [
          [-g.w * 0.22, -g.d * 0.26, gi === 0 ? 11 : 13],
          [ g.w * 0.22, -g.d * 0.24, 3],
          [-g.w * 0.20,  g.d * 0.26, 3],
          [ g.w * 0.20,  g.d * 0.24, gi === 2 ? 11 : 13],
        ];
        for (let ti = 0; ti < tPts.length; ti++) {
          const [du, dv, sp] = tPts[ti];
          const [tx, tz] = fG.P(du, dv);
          if (!_railNear(tx, tz, 7.6)) {
            EXTRA_TREES.push([tx, tz, sp, sp === 3 ? 0.96 : 0.88, 1.0, 2, 1.18]);
            _nTreesAdded++;
          }
        }
        for (let su = -g.w * 0.34; su <= g.w * 0.34 + 0.1; su += 2.5) {
          for (const sv of [-g.d * 0.34, 0, g.d * 0.34]) {
            if (Math.abs(sv) < 0.8 && Math.abs(su) < g.w * 0.28) continue;
            const [sx, sz] = fG.P(su, sv);
            const isFl = ((gi + Math.round(su + sv)) & 1) === 1;
            window.__EXTRA_SHRUBS.push([
              sx, 1.24, sz, rnd() * 6.28, 1.48, 0.96, 1.38,
              isFl ? 0.84 : 0.18, isFl ? 0.26 : 0.50, isFl ? 0.44 : 0.20,
              isFl ? 'shrubBloom' : (sv === 0 ? 'shrubPucuk' : 'shrubPalm'),
            ]);
            _nShrubsAdded++;
          }
        }
        const [bxS, bzS] = fG.P(g.w * 0.5 + 1.05, 0);
        putBench(bxS, bzS, g.a + Math.PI * 0.5, 0.16);
      }
      /* 4) Compact Pos Pengamanan & Layanan Informasi KAI + Backlit Wayfinding Totem + Plaza Light Masts & Bollards */
      const fPos = frame(-1794.0, 16.5, 0.075);
      LMK.put(matAndesite, box(fPos, 0, 0, 0.08, 6.2, 0.22, 4.2), -1);
      LMK.put(matKaiNavy,  box(fPos, 0, 0, 0.30, 5.4, 2.75, 3.4), -1);
      LMK.put(w1SkyGlass,  box(fPos, 0, -1.68, 0.62, 4.4, 1.85, 0.14), -1);
      LMK.put(matWhiteClean, box(fPos, 0, 0, 3.05, 6.4, 0.30, 4.6), -1);
      LMK.put(matKaiOrg,   box(fPos, 0, 0, 2.90, 6.5, 0.16, 4.7), -1);
      const mPosSign = makeSign('taPosKai', 'LAYANAN KAI COMMUTER', 'INFORMASI · TIKET · PENGAMANAN', '#1a2c58', '#ffffff', '#ed6b23', null, 512, 144);
      putArchSign(mPosSign, 5.6, 0.64, fPos, 0, -2.36, 3.16, Math.PI);
      /* Backlit Intermodal Wayfinding Totem facing arriving passengers near Flyover / JPM approach */
      const fTot = frame(-1806.5, 68.5, 0.075);
      LMK.put(matAndesite, box(fTot, 0, 0, 0.08, 1.8, 0.32, 0.72), -1);
      LMK.put(matKaiNavy,  box(fTot, 0, 0, 0.40, 1.45, 3.65, 0.42), -1);
      LMK.put(matKaiOrg,   box(fTot, 0, 0, 3.82, 1.50, 0.24, 0.46), -1);
      const mTotSign = makeSign('taTotemJpm', 'STASIUN TANAH ABANG', '↑ PERON KRL  ·  ← JPM SKYBRIDGE  ·  → JAKLINGKO', '#183464', '#ffffff', '#ed6b23', null, 768, 192);
      putArchSign(mTotSign, 1.38, 0.68, fTot, 0, 0.24, 2.75, 0);
      /* Plaza architectural lamp masts + protective sidewalk bollards */
      const S_MASTS = [
        [-1814.5, 22.0, 0.2], [-1814.5, 52.0, 0.2], [-1814.5, 74.0, 0.2],
        [-1799.5, 22.0, 3.1], [-1800.5, 52.0, 3.1], [-1788.0, 48.0, 2.4],
      ];
      for (const [mx, mz, myaw] of S_MASTS) if (_roadClearPlz(mx, mz, 1.2)) putLampMast(mx, mz, 7.0, myaw);
      for (let bi = 0; bi < 10; bi++) {
        const bx = -1832.0 + bi * 4.4;
        const bz = 40.0 + ((-1760 - bx) * 0.70);
        if (_roadClearPlz(bx, bz, 1.0)) {
          LMK.put(matGalv, cyl(bx, bz, 0.08, 0.86, 0.075, 0.08, 8), -1);
          LMK.put(matYellow, cyl(bx, bz, 0.72, 0.14, 0.082, 0.082, 8), -1);
        }
      }
      /* Commuter seating benches along plaza promenade */
      putBench(-1814.5, 30.0, Math.PI * 0.5, 0.16);
      putBench(-1815.5, 56.0, Math.PI * 0.5, 0.16);
      putBench(-1800.5, 30.0, -Math.PI * 0.5, 0.16);
      putBench(-1801.5, 56.0, -Math.PI * 0.5, 0.16);
    }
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

  /* ---- Route Tanah Abang Hub Parked Cars & Motorcycles into Unified High-Quality VGEO Pool (Zero BoxGeometry!) ---- */
  if (ctx.WORLD_ANCHORS) {
    if (!ctx.WORLD_ANCHORS.parkedVehicles) ctx.WORLD_ANCHORS.parkedVehicles = [];
    const pv = ctx.WORLD_ANCHORS.parkedVehicles;
    const _c = new THREE.Color();
    for (let i = 0; i < CAR_INSTS.length; i++) {
      const c = CAR_INSTS[i];
      _c.setHex(c.col);
      pv.push({ x: c.x, y: 0.12, z: c.z, yaw: c.yaw + Math.PI * 0.5, kind: c.isSuv ? 'suv' : 'car', r: _c.r, g: _c.g, b: _c.b });
    }
    for (let i = 0; i < MOTO_INSTS.length; i++) {
      const b = MOTO_INSTS[i];
      _c.setHex(b.isOjol ? 0x16b850 : b.col);
      pv.push({ x: b.x, y: 0.12, z: b.z, yaw: b.yaw + Math.PI * 0.5, kind: b.isOjol ? 'motoOjol' : 'moto', r: _c.r, g: _c.g, b: _c.b });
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
  const BKB_FULL = [
    [-1941.0, -355.0], [-1905.5, 65.0], [-1867.5, 385.5], [-1860.5, 546.0],
    [-1891.0, 645.0],  [-1965.0, 802.5], [-2008.0, 989.5], [-1993.5, 1365.0],
    [-1972.0, 1475.5], [-1963.5, 1533.0], [-1957.0, 1588.5], [-1942.0, 1604.5],
    [-1923.5, 1624.0], [-1806.5, 1738.0], [-1750.5, 1786.0], [-1701.5, 1818.5],
    [-1627.0, 1853.0], [-1509.0, 1879.0], [-1414.5, 1901.0],
  ];
  const matBikeGrn   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2d7d46, roughness: 0.78, metalness: 0.02 }), 'bkbBikeGrn', { scale: 0.42, wetK: 0.24 });

  /* Helper: sample exact centerline + unit tangent (southbound) + west normal (+nx = West, -nx = East) */
  const sampleBkb = (pts, segIdx, u) => {
    const a = pts[segIdx], b = pts[segIdx + 1];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    const tx = dx / L, tz = dz / L;
    const nx = -tz, nz = tx; // Points WEST (-X)!
    return { x: a[0] + dx * u, z: a[1] + dz * u, tx, tz, nx, nz, L, ang: Math.atan2(tz, tx) };
  };
  const isBridgeLampGap = (x, z) => (
    (z > -140 && z < -104) || (z > 138 && z < 178) || (z > 560 && z < 616) || (z > 1574 && z < 1626) ||
    Math.hypot(x - (-1774), z - 1775) < 14 || Math.hypot(x - (-1999), z - 955) < 8 || Math.hypot(x - (-1994), z - 1340) < 8 ||
    Boolean(window.__elevDeckAt?.(x, z, 4.5))
  );

  /* Continuous vertex-mitered solid ribbon builder (clamped 1.25x miter matching roads.js turap 1:1 -> ZERO corner notches, ZERO bridge holes, ZERO duplicate walls!) */
  const emitMiteredRibbon = (pts, side, dIn, dOut, yBot, yTop, mat, skipMidFn = null, stepM = 6.0) => {
    if (!pts || pts.length < 2) return;
    const nV = pts.length;
    const segN = [];
    for (let i = 0; i < nV - 1; i++) {
      const dx = pts[i + 1][0] - pts[i][0], dz = pts[i + 1][1] - pts[i][1], L = Math.hypot(dx, dz) || 1;
      segN.push([-dz / L, dx / L]); // West (+left of southbound tangent)
    }
    const miterN = new Array(nV);
    for (let i = 0; i < nV; i++) {
      if (i === 0) miterN[i] = segN[0];
      else if (i === nV - 1) miterN[i] = segN[nV - 2];
      else {
        const ax = segN[i - 1][0] + segN[i][0], az = segN[i - 1][1] + segN[i][1];
        const aL = Math.hypot(ax, az) || 1;
        const bx = ax / aL, bz = az / aL;
        const dot = Math.max(0.78, bx * segN[i][0] + bz * segN[i][1]);
        const k = Math.min(1.25, 1 / dot);
        miterN[i] = [bx * k, bz * k];
      }
    }
    const pos = [], nor = [];
    const pushQuad = (a, b, c, d, nx, ny, nz) => {
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]);
      for (let t = 0; t < 6; t++) nor.push(nx, ny, nz);
    };
    const quads = [];
    for (let i = 0; i < nV - 1; i++) {
      const p0 = pts[i], p1 = pts[i + 1];
      const dx = p1[0] - p0[0], dz = p1[1] - p0[1], segL = Math.hypot(dx, dz);
      if (segL < 0.5) continue;
      const tx = dx / segL, tz = dz / segL;
      const n0 = miterN[i], n1 = miterN[i + 1];
      const aIn0  = [p0[0] + n0[0] * side * dIn,  p0[1] + n0[1] * side * dIn];
      const bIn0  = [p1[0] + n1[0] * side * dIn,  p1[1] + n1[1] * side * dIn];
      const aOut0 = [p0[0] + n0[0] * side * dOut, p0[1] + n0[1] * side * dOut];
      const bOut0 = [p1[0] + n1[0] * side * dOut, p1[1] + n1[1] * side * dOut];
      const nSub = Math.max(1, Math.ceil(segL / stepM));
      for (let k = 0; k < nSub; k++) {
        const f0 = k / nSub, f1 = (k + 1) / nSub;
        const aIn  = [aIn0[0]  + (bIn0[0]  - aIn0[0])  * f0, aIn0[1]  + (bIn0[1]  - aIn0[1])  * f0];
        const bIn  = [aIn0[0]  + (bIn0[0]  - aIn0[0])  * f1, aIn0[1]  + (bIn0[1]  - aIn0[1])  * f1];
        const aOut = [aOut0[0] + (bOut0[0] - aOut0[0]) * f0, aOut0[1] + (bOut0[1] - aOut0[1]) * f0];
        const bOut = [aOut0[0] + (bOut0[0] - aOut0[0]) * f1, aOut0[1] + (bOut0[1] - aOut0[1]) * f1];
        const mx = (aIn[0] + bIn[0] + aOut[0] + bOut[0]) * 0.25;
        const mz = (aIn[1] + bIn[1] + aOut[1] + bOut[1]) * 0.25;
        if (skipMidFn && skipMidFn(mx, mz)) {
          quads.push(null);
          continue;
        }
        const aE = side > 0 ? aIn : aOut, aW = side > 0 ? aOut : aIn;
        const bE = side > 0 ? bIn : bOut, bW = side > 0 ? bOut : bIn;
        quads.push({ aE, aW, bE, bW, tx, tz, wx: -tz, wz: tx });
      }
    }
    for (let qi = 0; qi < quads.length; qi++) {
      const q = quads[qi];
      if (!q) continue;
      const { aE, aW, bE, bW, tx, tz, wx, wz } = q;
      const aEt = [aE[0], yTop, aE[1]], aWt = [aW[0], yTop, aW[1]], bWt = [bW[0], yTop, bW[1]], bEt = [bE[0], yTop, bE[1]];
      const aEb = [aE[0], yBot, aE[1]], aWb = [aW[0], yBot, aW[1]], bWb = [bW[0], yBot, bW[1]], bEb = [bE[0], yBot, bE[1]];
      pushQuad(aEt, aWt, bWt, bEt, 0, 1, 0);
      pushQuad(aWt, aWb, bWb, bWt, wx, 0, wz);
      pushQuad(aEt, bEt, bEb, aEb, -wx, 0, -wz);
      if (qi === 0 || !quads[qi - 1]) pushQuad(aEt, aEb, aWb, aWt, -tx, 0, -tz);
      if (qi === quads.length - 1 || !quads[qi + 1]) pushQuad(bWt, bWb, bEb, bEt, tx, 0, tz);
    }
    if (!pos.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    LMK.put(mat, g, -1);
  };

  /* 6A) UNIFIED 2.25 km CONTINUOUS VERTEX-MITERED BKB WATERFRONT PROMENADE, BIKE LANE, CURB, LAMPS & BENCHES
         Relies on roads.js's authoritative continuous mitered concrete turap + double galvanized guardrail (d=9.18..9.60m, y=0.44m),
         hugging flush from d=9.54..15.38m straight underneath KS Tubun, Jatibaru, & KRL bridges (ZERO gaps, ZERO double walls!) */
  {
    const skipWest = (mx, mz) => Math.hypot(mx - (-1806.5), mz - 1738.0) < 12.5; // Exact Kali Krukut river mouth ONLY!
    const skipEast = (_mx, mz) => mz < 480.0; // East bank promenade begins smoothly south of Stasiun Tanah Abang platform tracks
    /* West Bank continuous ribbon (z = -355 .. +1901) */
    emitMiteredRibbon(BKB_FULL,  1,  9.54, 13.75, -0.15, 0.38, matPromSt,  skipWest, 6.0);
    emitMiteredRibbon(BKB_FULL,  1, 13.75, 15.10, -0.15, 0.39, matBikeGrn, (mx, mz) => mz < 420.0 || skipWest(mx, mz), 6.0);
    emitMiteredRibbon(BKB_FULL,  1, 15.10, 15.38, -0.15, 0.41, matConcCap, skipWest, 6.0);
    emitMiteredRibbon(BKB_FULL,  1, 15.38, 31.80, -0.10, 0.14, matTurfBkb, (_mx, mz) => mz > 548.0, 8.0);
    /* East Bank continuous ribbon (z = +480 .. +1901 — seamlessly under Jembatan KS Tubun & KRL Merak bridge!) */
    emitMiteredRibbon(BKB_FULL, -1,  9.54, 13.75, -0.15, 0.38, matPromSt,  skipEast, 6.0);
    emitMiteredRibbon(BKB_FULL, -1, 13.75, 15.10, -0.15, 0.39, matBikeGrn, skipEast, 6.0);
    emitMiteredRibbon(BKB_FULL, -1, 15.10, 15.38, -0.15, 0.41, matConcCap, skipEast, 6.0);

    /* Waterfront Streetlamps (every ~28 m, strictly skipping overhead bridge clearances) & Benches (every ~48 m on promenade y=0.38m) */
    let lampAccum = 10, benchAccum = 18, lampToggle = 0;
    for (let si = 0; si < BKB_FULL.length - 1; si++) {
      const a = BKB_FULL[si], b = BKB_FULL[si + 1];
      const segL = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const nSteps = Math.max(2, Math.round(segL / 10.0));
      const actualStep = segL / nSteps;
      for (let k = 0; k < nSteps; k++) {
        const st = sampleBkb(BKB_FULL, si, (k + 0.5) / nSteps);
        lampAccum += actualStep;
        if (lampAccum >= 28.0) {
          lampAccum = 0;
          const sdL = (st.z >= 500 && (lampToggle++ & 1) === 1) ? -1 : 1;
          const lx = st.x + st.nx * (sdL * 10.7), lz = st.z + st.nz * (sdL * 10.7);
          if (!isBridgeLampGap(lx, lz) && !(sdL > 0 && skipWest(lx, lz)) && !_railNear(lx, lz, 7.2)) {
            putLampMast(lx, lz, 6.4, st.ang + (sdL > 0 ? -Math.PI * 0.5 : Math.PI * 0.5));
          }
        }
        benchAccum += actualStep;
        if (benchAccum >= 48.0) {
          benchAccum = 0;
          const sdB = (st.z >= 540 && (k & 1) === 1) ? -1 : 1;
          const bx = st.x + st.nx * (sdB * 12.8), bz = st.z + st.nz * (sdB * 12.8);
          if (!isBridgeLampGap(bx, bz) && !(sdB > 0 && skipWest(bx, bz)) && !_railNear(bx, bz, 7.2)) {
            putBench(bx, bz, st.ang, 0.38);
          }
        }
      }
    }
    /* Register sterile corridor along BKB South RTH waterfront (z=540..1580, ±26m — verified 0 buildings!) so random kampung tents/poskams stay off the park & inspection strip */
    for (let si = 3; si < 11; si++) {
      const a = BKB_FULL[si], b = BKB_FULL[si + 1];
      const nBox = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 36));
      for (let bi = 0; bi < nBox; bi++) {
        const f0 = bi / nBox, f1 = (bi + 1) / nBox;
        const x0 = a[0] + (b[0] - a[0]) * f0, z0 = a[1] + (b[1] - a[1]) * f0;
        const x1 = a[0] + (b[0] - a[0]) * f1, z1 = a[1] + (b[1] - a[1]) * f1;
        ctx.CUSTOM_STERILE_RECTS.push([Math.min(x0, x1) - 26, Math.max(x0, x1) + 26, Math.min(z0, z1) - 18, Math.max(z0, z1) + 18]);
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
    const RIP_WEST_ROW1 = [11, 13, 4, 12, 11, 15, 3]; // Compact promenade-edge species (ZERO wide trembesi/beringin hanging over canal water!)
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
        if (isBridgeLampGap(st.x, st.z)) continue;
        /* Skip directly inside Pump Station footprint (-1948, 62) */
        const nearPump = Math.hypot(st.x + st.nx * 24 - (-1948.3), st.z + st.nz * 24 - 61.8) < 12;

        /* Row 1: Promenade-edge compact shade canopy (d = +18.2..+20.8 m, zero overhang into canal water!) */
        const d1 = 18.2 + rnd() * 2.6;
        const x1 = st.x + st.nx * d1, z1 = st.z + st.nz * d1;
        if (!_roadNear(x1, z1, -1, 1.2)) {
          const sp1 = RIP_WEST_ROW1[tIdx++ % RIP_WEST_ROW1.length];
          pushTree(x1, z1, sp1, sp1 === 15 ? 0.56 : 0.78 + rnd() * 0.10);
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
        if (isBridgeLampGap(st.x, st.z)) continue;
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

  /* ==========================================================================
     8) BANJIR KANAL BARAT SOUTH FULL 1.55 km WATERFRONT, ARCH FOOTBRIDGES,
        RTH PETAMBURAN–PEJOMPONGAN PARKS, KALI KRUKUT CONFLUENCE & 500+ TREES
        (Exact OSM w762066649 vertices v15 [-1860.5, 546] -> v0 [-1414.5, 1901] -> [-1327, 1920])
     ========================================================================== */
  {
    const BKB_SOUTH = [
      [-1860.5, 546.0], [-1891.0, 645.0], [-1965.0, 802.5], [-2008.0, 989.5],
      [-1993.5, 1365.0], [-1972.0, 1475.5], [-1963.5, 1533.0], [-1957.0, 1588.5],
      [-1942.0, 1604.5], [-1923.5, 1624.0], [-1806.5, 1738.0], [-1750.5, 1786.0],
      [-1701.5, 1818.5], [-1627.0, 1853.0], [-1509.0, 1879.0], [-1414.5, 1901.0], [-1327.0, 1920.0],
    ];
    const KRUKUT_CONFL = [
      [-1806.5, 1738.0], [-1812.0, 1825.0], [-1815.0, 1915.0], [-1816.5, 1990.0], [-1817.0, 2063.0],
    ];
    const matCourtBlu  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2a69a2, roughness: 0.72, metalness: 0.02 }), 'bkbCrtBlu',  { scale: 0.44, wetK: 0.24 });
    const matPlayTerr  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc9553c, roughness: 0.74, metalness: 0.02 }), 'bkbPlayTer', { scale: 0.40, wetK: 0.24 });
    const matPlayGold  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdca834, roughness: 0.74, metalness: 0.02 }), 'bkbPlayGld', { scale: 0.40, wetK: 0.24 });

    /* Helper: Slatted Timber & Steel Architectural Community Gazebo (ZERO primitive solid box roofs!) */
    const putSlattedGazebo = (gx, gz, ang, len = 7.4, wid = 5.2, hPost = 3.15, yBase = 0.16) => {
      const fG = frame(gx, gz, ang);
      const hl = len * 0.5, hw = wid * 0.5;
      LMK.put(matGranite, box(fG, 0, 0, yBase - 0.06, len + 1.8, 0.14, wid + 1.8), -1);
      for (const su of [-hl + 0.30, hl - 0.30]) for (const sv of [-hw + 0.30, hw - 0.30]) {
        LMK.put(matCharc, box(fG, su, sv, yBase, 0.22, hPost, 0.22), -1);
      }
      LMK.put(matCharc, box(fG, 0, -hw + 0.30, yBase + hPost - 0.16, len, 0.20, 0.20), -1);
      LMK.put(matCharc, box(fG, 0,  hw - 0.30, yBase + hPost - 0.16, len, 0.20, 0.20), -1);
      LMK.put(matCharc, box(fG, -hl + 0.30, 0, yBase + hPost - 0.16, 0.20, 0.20, wid), -1);
      LMK.put(matCharc, box(fG,  hl - 0.30, 0, yBase + hPost - 0.16, 0.20, 0.20, wid), -1);
      const nSl = Math.max(7, Math.round(len / 0.58));
      for (let si = 0; si <= nSl; si++) {
        const du = -hl + 0.32 + (si / nSl) * (len - 0.64);
        LMK.put(woodLM, box(fG, du, 0, yBase + hPost + 0.04, 0.13, 0.11, wid - 0.12), -1);
      }
      LMK.put(matLampGlow, box(fG, 0, 0, yBase + hPost - 0.20, len - 1.4, 0.06, 0.16), -1);
      for (const sv of [-hw + 1.05, hw - 1.05]) {
        const [bx, bz] = fG.P(0, sv);
        putBench(bx, bz, ang, yBase + 0.06);
      }
    };

    /* Helper: Sculpted Steel-Arch Pedestrian Footbridge (JPO Kampung BKB Petamburan <-> Kebon Melati) */
    const putArchFootbridge = (st, spanW = 24.5, deckW = 3.4, deckY = 3.45, archRise = 3.85) => {
      const fBr = frame(st.x, st.z, st.ang + Math.PI * 0.5); // +u = across canal (West), +v = along canal (South)
      const hSpan = spanW * 0.5, hDeck = deckW * 0.5;
      /* Grounded granite abutments & short stepped entry ramps on both banks */
      for (const sgn of [-1, 1]) {
        LMK.put(matConcCap, box(fBr, sgn * (hSpan - 1.2), 0, -0.20, 3.6, deckY + 0.22, deckW + 0.9), -1);
        for (let stp = 0; stp < 5; stp++) {
          const uStp = sgn * (hSpan + 0.6 + stp * 1.15);
          const hStp = deckY * (1 - (stp + 0.5) / 5.5);
          LMK.put(matGranite, box(fBr, uStp, 0, 0.04, 1.25, hStp, deckW + 0.2), -1);
        }
      }
      /* Continuous structural bridge deck + warm soffit light strip */
      LMK.put(matCharc,   box(fBr, 0, 0, deckY - 0.32, spanW, 0.36, deckW + 0.3), -1);
      LMK.put(matGranite, box(fBr, 0, 0, deckY + 0.04, spanW - 0.4, 0.12, deckW - 0.2), -1);
      LMK.put(matLampGlow,box(fBr, 0, 0, deckY - 0.36, spanW - 4.0, 0.08, 0.28), -1);
      /* Twin curved tubular steel arches + vertical suspender rods + double safety guardrails (tubeBetween!) */
      const nArch = 10;
      for (const sd of [-1, 1]) {
        const vEdge = sd * hDeck;
        const pA0 = fBr.P(-hSpan + 1.0, vEdge), pA1 = fBr.P(hSpan - 1.0, vEdge);
        LMK.put(matGalv, tubeBetween([pA0[0], deckY + 1.12, pA0[1]], [pA1[0], deckY + 1.12, pA1[1]], 0.055, 6), -1);
        LMK.put(matGalv, tubeBetween([pA0[0], deckY + 0.62, pA0[1]], [pA1[0], deckY + 0.62, pA1[1]], 0.045, 5), -1);
        for (let ai = 0; ai < nArch; ai++) {
          const t0 = ai / nArch, t1 = (ai + 1) / nArch;
          const u0 = -hSpan + 1.2 + t0 * (spanW - 2.4), u1 = -hSpan + 1.2 + t1 * (spanW - 2.4);
          const y0 = deckY + 0.15 + Math.sin(t0 * Math.PI) * archRise;
          const y1 = deckY + 0.15 + Math.sin(t1 * Math.PI) * archRise;
          const [x0, z0] = fBr.P(u0, vEdge), [x1, z1] = fBr.P(u1, vEdge);
          LMK.put(matTjBlue, tubeBetween([x0, y0, z0], [x1, y1, z1], 0.14, 6), -1);
          if (ai > 0) {
            LMK.put(matGalv, cyl(x0, z0, deckY + 0.05, y0 - deckY - 0.05, 0.045, 0.045, 6), -1);
          }
        }
      }
      /* Overhead portal cross-braces tying both arches at crown */
      for (const uTie of [-4.2, 0, 4.2]) {
        const t = (uTie + hSpan - 1.2) / (spanW - 2.4);
        const yTie = deckY + 0.15 + Math.sin(t * Math.PI) * archRise;
        const pL = fBr.P(uTie, -hDeck), pR = fBr.P(uTie, hDeck);
        LMK.put(matGalv, tubeBetween([pL[0], yTie, pL[1]], [pR[0], yTie, pR[1]], 0.08, 5), -1);
      }
    };

    /* 8A) Unified continuous vertex-mitered BKB South waterfront promenades, cycling lanes & lamps are emitted in Section 6A along BKB_FULL! */

    /* 8B) 2 Sculpted Steel-Arch Footbridges (z=955 & z=1340) + Upstream Kubus Apung Boom (z=1445) + 3 UPK Badan Air Boats! */
    {
      const sampleSouthZ = (zT) => {
        for (let si = 0; si < BKB_SOUTH.length - 1; si++) {
          const a = BKB_SOUTH[si], b = BKB_SOUTH[si + 1];
          if ((zT >= a[1] && zT <= b[1]) || (zT >= b[1] && zT <= a[1])) {
            const u = Math.max(0, Math.min(1, (zT - a[1]) / ((b[1] - a[1]) || 1)));
            return sampleBkb(BKB_SOUTH, si, u);
          }
        }
        return sampleBkb(BKB_SOUTH, 3, 0.5);
      };
      putArchFootbridge(sampleSouthZ(955),  24.5, 3.4, 3.45, 3.85);
      putArchFootbridge(sampleSouthZ(1340), 24.5, 3.4, 3.45, 3.85);

      /* Upstream Kubus Apung floating trash boom at z = 1440..1452 (upstream of KRL Merak bridge!) */
      const cA = sampleSouthZ(1438), cB = sampleSouthZ(1450);
      const b0 = [cA.x + cA.nx * 8.6, cA.z + cA.nz * 8.6], b1 = [cB.x - cB.nx * 8.6, cB.z - cB.nz * 8.6];
      const bdx = b1[0] - b0[0], bdz = b1[1] - b0[1], bAng = Math.atan2(bdz, bdx);
      for (let i = 0; i <= 20; i++) {
        const f = i / 20;
        LMK.put(i % 2 === 0 ? matUpkOrg : matYellow, box(frame(b0[0] + bdx * f, b0[1] + bdz * f, bAng), 0, 0, 0.10, 0.88, 0.34, 0.72), -1);
      }
      LMK.put(matYellow, cyl(cA.x + cA.nx * 9.8, cA.z + cA.nz * 9.8, 0.56, 0.75, 0.18, 0.20, 8), -1);
      LMK.put(matYellow, cyl(cB.x - cB.nx * 9.8, cB.z - cB.nz * 9.8, 0.56, 0.75, 0.18, 0.20, 8), -1);

      /* 3 UPK Badan Air Patrol Cleanup Boats along BKB South (z=1080, z=1432, and Pejompongan Confluence z=1726) */
      for (const [zBt, latOff, yawD] of [[1080, 3.2, 0.08], [1432, -1.8, -0.18], [1726, 2.5, 0.14]]) {
        const cb = sampleSouthZ(zBt);
        const fBt = frame(cb.x + cb.nx * latOff, cb.z + cb.nz * latOff, cb.ang + yawD);
        LMK.put(matUpkOrg,     box(fBt, 0, 0, 0.12, 4.6, 0.56, 1.65), -1);
        LMK.put(matUpkOrg,     box(fBt, 2.65, 0, 0.18, 1.05, 0.50, 1.15), -1);
        LMK.put(matTjBlue,     box(fBt, 0, 0, 0.66, 4.8, 0.12, 1.74), -1);
        LMK.put(matWhiteClean, box(fBt, -0.8, 0, 0.48, 0.55, 0.12, 1.50), -1);
        LMK.put(matWhiteClean, box(fBt,  0.9, 0, 0.48, 0.55, 0.12, 1.50), -1);
        LMK.put(matCharc,      box(fBt, -2.35, 0, 0.36, 0.52, 0.68, 0.38), -1);
        LMK.put(matYellow,     box(fBt,  0.05, 0, 0.48, 1.05, 0.55, 1.12), -1);
      }
    }

    /* 8C) Kali Krukut Confluence Embankment (w1457060593, z = 1740..2060): continuous mitered guardrail crest over roads.js concrete turap */
    emitMiteredRibbon(KRUKUT_CONFL,  1, 4.18, 4.28, 1.12, 1.22, matGalv, (_mx, mz) => mz > 1944 && mz < 1978, 8.0);
    emitMiteredRibbon(KRUKUT_CONFL, -1, 4.18, 4.28, 1.12, 1.22, matGalv, (_mx, mz) => mz > 1944 && mz < 1978, 8.0);

    /* 8D) ACTIVE RTH COMMUNITY PARK NODES (Taman BKB Petamburan, RTH Tenaga Listrik, Kali Krukut Confluence, RPTRA Bonti, Taman RT 001/07) */
    /* 1) Taman Olahraga & Interaksi BKB Petamburan (West Bank w483435412 at [-2032, 1140], verified wide-open!) */
    {
      const fCrt = frame(-2032.0, 1140.0, 0.04);
      LMK.put(matGranite,    box(fCrt, 0, 0, 0.06, 25.0, 0.10, 17.5), -1);
      LMK.put(matBikeGrn,    box(fCrt, 0, 0, 0.12, 22.8, 0.06, 15.2), -1);
      LMK.put(matCourtBlu,   box(fCrt, 0, 0, 0.16, 19.6, 0.04, 11.8), -1);
      /* Court boundary, center line & twin futsal goal frames */
      LMK.put(matWhiteClean, box(fCrt, 0, 0, 0.20, 0.16, 0.02, 11.4), -1);
      for (const sd of [-1, 1]) {
        LMK.put(matWhiteClean, box(fCrt, sd * 9.5, 0, 0.20, 0.16, 0.02, 11.4), -1);
        LMK.put(matWhiteClean, box(fCrt, 0, sd * 5.7, 0.20, 19.2, 0.02, 0.16), -1);
        LMK.put(matWhiteClean, cyl(...fCrt.P(sd * 9.6, -1.6), 0.18, 2.1, 0.05, 0.05, 6), -1);
        LMK.put(matWhiteClean, cyl(...fCrt.P(sd * 9.6,  1.6), 0.18, 2.1, 0.05, 0.05, 6), -1);
        LMK.put(matWhiteClean, box(fCrt, sd * 9.6, 0, 2.25, 0.10, 0.10, 3.3), -1);
      }
      for (const su of [-11.2, 11.2]) for (const sv of [-7.4, 7.4]) {
        const [lx, lz] = fCrt.P(su, sv);
        LMK.put(matCharc,    cyl(lx, lz, 0.12, 6.2, 0.08, 0.10, 6), -1);
        LMK.put(matLampGlow, box(frame(lx, lz, fCrt.a), 0, 0, 6.25, 0.55, 0.24, 0.36), -1);
      }
      putSlattedGazebo(-2032.0, 1122.0, 0.04, 8.2, 4.6, 3.15, 0.16);
    }
    /* 2) Taman Bermain & Gazebo Petamburan Utara ([-2028, 920]) + South Footbridge Plaza ([-2016, 1340]) */
    {
      LMK.put(matGranite,  cyl(-2028.0, 920.0, 0.06, 0.12, 8.8, 9.0, 20), -1);
      LMK.put(matPlayGold, cyl(-2028.0, 920.0, 0.14, 0.08, 6.4, 6.4, 20), -1);
      LMK.put(matPlayTerr, cyl(-2028.0, 920.0, 0.20, 0.08, 3.8, 3.8, 18), -1);
      putSlattedGazebo(-2028.0, 907.5, 0.08, 6.8, 4.4, 3.05, 0.16);
      putSlattedGazebo(-2016.0, 1340.0, 0.06, 7.2, 4.6, 3.05, 0.16);
    }
    /* 3) East Bank RTH Jalan Tenaga Listrik Pavilions (w483435411: [-1940, 880] & [-1952, 1280]) */
    putSlattedGazebo(-1940.0,  880.0, -0.22, 7.6, 4.8, 3.10, 0.16);
    putSlattedGazebo(-1952.0, 1280.0,  0.04, 7.6, 4.8, 3.10, 0.16);

    /* 4) Taman Pertemuan Kali Krukut - BKB Pejompongan ([-1732, 1858], verified dBKB=46m, dBldg=18m!) */
    {
      LMK.put(matGranite,  cyl(-1732.0, 1858.0, 0.06, 0.14, 10.2, 10.5, 22), -1);
      LMK.put(matPromSt,   cyl(-1732.0, 1858.0, 0.16, 0.08,  8.6,  8.6, 22), -1);
      putSlattedGazebo(-1732.0, 1858.0, -0.42, 7.8, 5.2, 3.15, 0.20);
      /* Connecting stone walkways toward BKB South promenade and Jl. Penjernihan 1 */
      LMK.put(matPromSt, box(frame(-1742.0, 1830.0, -1.20), 0, 0, 0.06, 42.0, 0.10, 3.0), -1);
      LMK.put(matPromSt, box(frame(-1710.0, 1872.0,  0.52), 0, 0, 0.06, 38.0, 0.10, 2.8), -1);
      putLampMast(-1744.0, 1848.0, 5.8, 0.6);
      putLampMast(-1720.0, 1868.0, 5.8, -2.5);
    }
    /* 5) RPTRA Bonti (w492962224 [-1478, 1836]) & Taman RT 001/07 (w496809374 [-1875, 1880]) */
    {
      const fBonti = frame(-1478.0, 1836.0, -0.18);
      LMK.put(matGranite,  box(fBonti, 0, 0, 0.06, 26.0, 0.12, 10.5), -1);
      LMK.put(matCourtBlu, box(fBonti, -5.5, 0, 0.14, 11.5, 0.06, 7.6), -1);
      putSlattedGazebo(-1471.0, 1835.0, -0.18, 8.0, 5.2, 3.15, 0.16);
      LMK.put(matPlayGold, cyl(-1875.0, 1880.0, 0.08, 0.10, 5.8, 5.8, 18), -1);
      putSlattedGazebo(-1875.0, 1880.0, 0.0, 6.2, 4.2, 3.00, 0.16);
    }

    /* 8E) 480+ REAL PHYSICAL WIND-SWAYING 3D TREES + 420+ SHRUBS ALONG FULL 1.55 km BKB SOUTH, RTH w483435411/412, KALI KRUKUT & KRL GREEN BUFFERS! */
    const RIP_S_ROW1 = [11, 13, 4, 12, 11, 15, 3]; // Promenade-edge compact species (zero wide trembesi/beringin overhanging canal water!)
    const RIP_S_SP   = [12, 1, 11, 0, 3, 12, 13, 11, 1, 4, 15, 7, 11, 3];
    const SHRUB_S_CL = [[0.18, 0.52, 0.20], [0.24, 0.58, 0.22], [0.84, 0.30, 0.48], [0.20, 0.54, 0.22], [0.58, 0.24, 0.18]];
    const SHRUB_S_KD = ['shrubPalm', 'shrub', 'shrubBloom', 'shrubGrass', 'shrubPucuk'];
    let stIdx = 0;

    /* 1) Multi-row riparian forest along BOTH West & East banks of BKB_SOUTH (z = 546..1920)
          Extended deep across FULL width of w483435412 (West Petamburan RTH up to 58 m) & w483435411 (East Tenaga Listrik RTH up to 78 m!) */
    for (let si = 0; si < BKB_SOUTH.length - 1; si++) {
      const a = BKB_SOUTH[si], b = BKB_SOUTH[si + 1];
      const segL = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let dist = 7; dist < segL - 5; dist += 10.5) {
        const st = sampleBkb(BKB_SOUTH, si, dist / segL);
        /* West / South Bank (side = +1): 4 layered canopy rows from promenade (18.5 m) all the way to Jl. Petamburan edge (56 m)! */
        for (const [dBase, dVar, every] of [[18.8, 2.8, 1], [28.0, 6.0, 1], [38.5, 7.5, 1], [49.5, 7.5, 2]]) {
          if (stIdx % every !== 0) { stIdx++; continue; }
          const dW = dBase + rnd() * dVar;
          const xw = st.x + st.nx * dW, zw = st.z + st.nz * dW;
          if (!_roadNear(xw, zw, -1, 1.3)) {
            const isFrontRow = dBase < 22;
            const sp = isFrontRow ? RIP_S_ROW1[stIdx % RIP_S_ROW1.length] : RIP_S_SP[stIdx % RIP_S_SP.length];
            const sc = sp === 15 ? 0.56 : (isFrontRow ? 0.74 + rnd() * 0.10 : 0.94 + rnd() * 0.14);
            pushTree(xw, zw, sp, sc);
          }
          if (dBase < 22 || (dBase > 35 && stIdx % 2 === 0)) {
            const kI = stIdx % SHRUB_S_CL.length;
            pushShrub(xw + (rnd() - 0.5) * 3.0, zw + (rnd() - 0.5) * 3.0, 0.16, 1.45 + rnd() * 0.45, SHRUB_S_CL[kI], SHRUB_S_KD[kI]);
            if (dBase < 22 && stIdx % 2 === 0) pushTree(st.x + st.nx * (22.5 + rnd() * 3.0), st.z + st.nz * (22.5 + rnd() * 3.0), 15, 0.56);
          }
          stIdx++;
        }
        /* East / North Bank (side = -1): 5 layered canopy rows filling ALL of w483435411 (19 m -> 76 m) right up to Jl. Tenaga Listrik & KRL fence! */
        for (const [dBase, dVar, every] of [[18.8, 3.0, 1], [28.5, 6.5, 1], [40.0, 7.5, 1], [53.0, 8.5, 1], [65.5, 9.5, 2]]) {
          if (stIdx % every !== 0) { stIdx++; continue; }
          const dE = dBase + rnd() * dVar;
          const xe = st.x - st.nx * dE, ze = st.z - st.nz * dE;
          if (!_roadNear(xe, ze, -1, 1.3)) {
            const isFrontRow = dBase < 22;
            const sp = isFrontRow ? RIP_S_ROW1[(stIdx + 3) % RIP_S_ROW1.length] : RIP_S_SP[(stIdx + 5) % RIP_S_SP.length];
            const sc = sp === 15 ? 0.56 : (isFrontRow ? 0.74 + rnd() * 0.10 : 0.92 + rnd() * 0.14);
            pushTree(xe, ze, sp, sc);
          }
          if (dBase < 22 || (dBase > 45 && stIdx % 2 === 0)) {
            const kI = (stIdx + 2) % SHRUB_S_CL.length;
            pushShrub(xe + (rnd() - 0.5) * 3.0, ze + (rnd() - 0.5) * 3.0, 0.16, 1.42 + rnd() * 0.45, SHRUB_S_CL[kI], SHRUB_S_KD[kI]);
          }
          stIdx++;
        }
      }
    }

    /* 1B) Winding East-Bank RTH Jogging Path, Benches & Lamp Avenue (strictly on dry East-Bank RTH land, +15.2..+51.7 m EAST of BKB, ZERO water crossings!) */
    {
      const eastPathPts = [
        [-1887, 672], [-1874, 682], [-1900, 748], [-1934, 835], [-1952, 940],
        [-1958, 1050], [-1956, 1165], [-1950, 1280], [-1936, 1390], [-1924, 1495],
      ];
      const skipEastPath = (mx, mz) => _roadNear(mx, mz, -1, 1.2) || _railNear(mx, mz, 8.5) || Boolean(ctx.isInOpenWater?.(mx, mz, 3.0));
      emitMiteredRibbon(eastPathPts, 1, -1.35, 1.35, -0.08, 0.16, matPromSt, skipEastPath, 8.0);
      emitMiteredRibbon(eastPathPts, 1, -1.52, -1.35, -0.08, 0.19, matConcCap, skipEastPath, 8.0);
      emitMiteredRibbon(eastPathPts, 1,  1.35,  1.52, -0.08, 0.19, matConcCap, skipEastPath, 8.0);
      for (let ei = 1; ei < eastPathPts.length - 1; ei++) {
        const a = eastPathPts[ei], b = eastPathPts[ei + 1];
        const angP = Math.atan2(b[1] - a[1], b[0] - a[0]);
        const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5;
        if (!skipEastPath(mx, mz)) {
          putLampMast(mx - 2.3, mz, 5.8, angP);
          if (ei % 2 === 1) putBench(mx + 2.2, mz, angP, 0.14);
        }
      }
      /* Boulevard shade trees framing Jl. Penjernihan 1 (z = 1946..1986, x = -1960..-1420) & Pejompongan South verge */
      for (let bx = -1940; bx <= -1430; bx += 18.0) {
        for (const bz of [1944, 1982, 2002]) {
          const px = bx + (rnd() - 0.5) * 4.5, pz = bz + (rnd() - 0.5) * 3.5;
          if (!_roadNear(px, pz, -1, 1.5)) {
            pushTree(px, pz, RIP_S_SP[stIdx++ % RIP_S_SP.length], 0.94);
            if (stIdx % 2 === 0) pushShrub(px + 1.6, pz + 1.2, 0.16, 1.35, SHRUB_S_CL[stIdx % SHRUB_S_CL.length], SHRUB_S_KD[stIdx % SHRUB_S_KD.length]);
          }
        }
      }
    }

    /* 2) Kali Krukut Confluence & Pejompongan Greenbelt Grove (x=-1835..-1620, z=1745..2050 — lush riparian woodland!) */
    for (let ki = 0; ki < KRUKUT_CONFL.length - 1; ki++) {
      const a = KRUKUT_CONFL[ki], b = KRUKUT_CONFL[ki + 1];
      const segL = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let dist = 8; dist < segL - 6; dist += 12.0) {
        const st = sampleBkb(KRUKUT_CONFL, ki, dist / segL);
        for (const side of [1, -1]) {
          const tx = st.x + st.nx * (side * (9.5 + rnd() * 5.0));
          const tz = st.z + st.nz * (side * (9.5 + rnd() * 5.0));
          if (!_roadNear(tx, tz, -1, 1.4)) pushTree(tx, tz, RIP_S_SP[stIdx++ % RIP_S_SP.length], 0.95);
          pushShrub(st.x + st.nx * (side * 6.8), st.z + st.nz * (side * 6.8), 0.16, 1.38, SHRUB_S_CL[stIdx % SHRUB_S_CL.length], SHRUB_S_KD[stIdx % SHRUB_S_KD.length]);
        }
      }
    }
    for (let gx = -1795; gx <= -1635; gx += 15.0) {
      for (let gz = 1790; gz <= 1945; gz += 15.0) {
        const px = gx + (rnd() - 0.5) * 6.5, pz = gz + (rnd() - 0.5) * 6.5;
        if (!_roadNear(px, pz, -1, 1.5)) {
          const sp = RIP_S_SP[stIdx++ % RIP_S_SP.length];
          pushTree(px, pz, sp, sp === 15 ? 0.58 : 0.94);
          if (stIdx % 2 === 0) pushShrub(px + 2.2, pz - 1.8, 0.16, 1.45, SHRUB_S_CL[stIdx % SHRUB_S_CL.length], SHRUB_S_KD[stIdx % SHRUB_S_KD.length]);
        }
      }
    }

    /* 3) KRL Tanah Abang–Merak & Tanah Abang–Manggarai Green Embankment Acoustic Buffers + East Rail Precast Safety Wall + Kebon Melati Pockets (Img 4 & Img 5!) */
    /* 3A) Continuous Precast Concrete KRL Boundary Wall along East Rail Right-of-Way (z = 602..1490) + Taman & Parkir Selatan Pasar Blok G! */
    {
      const EAST_RAIL_WALL = [
        [-1816.5, 605], [-1826.0, 675], [-1840.0, 745], [-1856.0, 815], [-1874.5, 885],
        [-1891.5, 955], [-1900.5, 1025], [-1898.5, 1095], [-1890.5, 1170], [-1880.0, 1245],
        [-1860.0, 1315], [-1835.0, 1380], [-1808.0, 1445], [-1782.0, 1500],
      ];
      for (let wi = 0; wi < EAST_RAIL_WALL.length - 1; wi++) {
        const a = EAST_RAIL_WALL[wi], b = EAST_RAIL_WALL[wi + 1];
        const segL = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const nS = Math.max(2, Math.round(segL / 10.0));
        const stL = segL / nS, wAng = Math.atan2(b[1] - a[1], b[0] - a[0]);
        for (let k = 0; k < nS; k++) {
          const f = (k + 0.5) / nS;
          const wx = a[0] + (b[0] - a[0]) * f, wz = a[1] + (b[1] - a[1]) * f;
          if (_roadNear(wx, wz, -1, 2.2) || _railNear(wx, wz, 3.8)) continue;
          const fWl = frame(wx, wz, wAng);
          LMK.put(matAndesite, box(fWl, 0, 0, -0.10, stL + 0.16, 0.45, 0.36), -1);
          LMK.put(matConcCap,  box(fWl, 0, 0,  0.32, stL + 0.08, 1.48, 0.22), -1);
          LMK.put(matCharc,    box(fWl, 0, 0,  1.80, stL + 0.12, 0.14, 0.28), -1);
          LMK.put(matAndesite, box(fWl, -stL * 0.5, 0, 0.0, 0.34, 2.02, 0.34), -1);
        }
      }
      /* 3B) Taman & Parkir Komunitas Selatan Pasar Tanah Abang Blok G (replaces bald green patch [-1766..-1698, 636..720] in Img 5!) */
      const fBgLot = frame(-1736.0, 678.0, 0.04);
      LMK.put(matGranite, box(fBgLot, 0, 0, 0.04, 54.0, 0.10, 48.0), -1);
      LMK.put(matAsphalt, box(fBgLot, -6.0, -4.0, 0.09, 34.0, 0.08, 28.0), -1);
      for (let bi = -13; bi <= 13; bi += 3.2) {
        LMK.put(matStripe, box(fBgLot, -6.0 + bi, -11.5, 0.175, 0.12, 0.014, 4.6), -1);
        LMK.put(matStripe, box(fBgLot, -6.0 + bi,   3.5, 0.175, 0.12, 0.014, 4.6), -1);
      }
      LMK.put(matTurfBkb, box(fBgLot, 17.5, -2.0, 0.10, 14.0, 0.16, 36.0), -1);
      LMK.put(matTurfBkb, box(fBgLot, -6.0, 16.5, 0.10, 36.0, 0.16, 10.0), -1);
      putSlattedGazebo(-1718.5, 676.0, 0.04, 7.6, 4.8, 3.10, 0.16);
      putLampMast(-1756.0, 658.0, 6.6, 0.3);
      putLampMast(-1756.0, 696.0, 6.6, -0.3);
      putLampMast(-1714.0, 658.0, 6.6, 2.8);
      putLampMast(-1714.0, 696.0, 6.6, -2.8);
      for (const [tx, tz, sp] of [
        [-1719, 661, 11], [-1719, 691, 13], [-1713, 668, 3], [-1713, 684, 11],
        [-1752, 695, 11], [-1738, 695, 3], [-1724, 695, 13], [-1756, 676, 2],
      ]) {
        pushTree(tx, tz, sp, 0.90);
        pushShrub(tx + 1.5, tz + 1.2, 0.16, 1.32, SHRUB_S_CL[stIdx++ % SHRUB_S_CL.length], SHRUB_S_KD[stIdx % SHRUB_S_KD.length]);
      }
      /* 3C) Two Pocket Neighborhood Taman RT Kebon Melati along the KRL Inspection Strip (Img 4 & Img 5: [-1846, 710] & [-1866, 935]) */
      for (const [px, pz, pAng] of [[-1842.0, 712.0, 0.22], [-1866.0, 945.0, 0.28], [-1876.0, 1020.0, 0.24]]) {
        if (!_roadNear(px, pz, -1, 2.0) && !_railNear(px, pz, 9.5)) {
          LMK.put(matGranite, cyl(px, pz, 0.06, 0.12, 7.2, 7.4, 16), -1);
          putSlattedGazebo(px, pz, pAng, 6.4, 4.2, 3.05, 0.16);
          putLampMast(px + 6.0, pz - 4.0, 5.8, pAng);
          for (let ak = 0; ak < 4; ak++) {
            const aa = ak * Math.PI * 0.5 + 0.45;
            pushTree(px + Math.cos(aa) * 9.5, pz + Math.sin(aa) * 9.5, ak % 2 === 0 ? 11 : 13, 0.86);
            pushShrub(px + Math.cos(aa) * 7.8, pz + Math.sin(aa) * 7.8, 0.16, 1.28, SHRUB_S_CL[(stIdx + ak) % SHRUB_S_CL.length], SHRUB_S_KD[(stIdx + ak) % SHRUB_S_KD.length]);
          }
        }
      }
      /* 3D) SIMPANG JL. JEMBATAN TINGGI / FLYOVER KS TUBUN / HALTE JPO BLOK G / FORECOURT BARAT PASAR BLOK G
         Replaces stray arterial clutter with authentic Jakarta Bina Marga / Dinas Pertamanan infrastructure:
         - Precast KRL North Safety Wall extension (z=516..583) cleanly separating rails from JPO Blok G plaza
         - Granite commuter apron + pocket RTH garden west of Halte JPO Blok G (zero tree/pole shelter piercing)
         - Chamfered arterial traffic splitter island ([-1794.5, 601.5] -> [-1783.5, 604.8]) with reflective nose
           keep-left bollard, low bougainvillea/pucuk merah planting, and DKI green RPPJ overhead cantilever sign
         - Pasar Tanah Abang Blok G west pedestrian forecourt with stainless anti-motor U-bollards, 3-bin waste
           sorting stations, benches, and granite-rimmed compact shade tree pits! */
      {
        const putSortBins = (bx, bz, ang, y0 = 0.22) => {
          const fBin = frame(bx, bz, ang);
          LMK.put(matAndesite, box(fBin, 0, 0, y0, 1.56, 0.08, 0.56), -1);
          for (const [ox, matB] of [[-0.48, matOjolGrn], [0, matYellow], [0.48, matRedGate]]) {
            LMK.put(matCharc, box(fBin, ox, 0, y0 + 0.08, 0.38, 0.72, 0.36), -1);
            LMK.put(matB,     box(fBin, ox, 0, y0 + 0.78, 0.42, 0.14, 0.40), -1);
          }
        };
        const putUBollard = (bx, bz, ang, y0 = 0.22) => {
          const fU = frame(bx, bz, ang);
          LMK.put(matAndesite, box(fU, 0, 0, y0, 0.88, 0.06, 0.22), -1);
          LMK.put(matGalv,     cyl(bx - Math.cos(ang) * 0.34, bz - Math.sin(ang) * 0.34, y0 + 0.04, 0.78, 0.045, 0.045, 8), -1);
          LMK.put(matGalv,     cyl(bx + Math.cos(ang) * 0.34, bz + Math.sin(ang) * 0.34, y0 + 0.04, 0.78, 0.045, 0.045, 8), -1);
          LMK.put(matGalv,     box(fU, 0, 0, y0 + 0.79, 0.76, 0.08, 0.08), -1);
          LMK.put(matYellow,   box(fU, 0, 0, y0 + 0.64, 0.72, 0.06, 0.09), -1);
        };
        const putLampBollard = (bx, bz, y0 = 0.22) => {
          LMK.put(matAndesite, cyl(bx, bz, y0, 0.14, 0.16, 0.18, 8), -1);
          LMK.put(matCharc,    cyl(bx, bz, y0 + 0.14, 0.68, 0.09, 0.10, 8), -1);
          LMK.put(matLampGlow, cyl(bx, bz, y0 + 0.82, 0.18, 0.085, 0.085, 8), -1);
          LMK.put(matCharc,    cyl(bx, bz, y0 + 1.00, 0.07, 0.11, 0.09, 8), -1);
        };
        const putTreePit = (tx, tz, sp, sc = 0.84, y0 = 0.22) => {
          const fTp = frame(tx, tz, 0);
          LMK.put(matAndesite, box(fTp, 0, 0, y0, 2.35, 0.20, 2.35), -1);
          LMK.put(matConcCap,  box(fTp, 0, 0, y0 + 0.20, 2.48, 0.07, 2.48), -1);
          LMK.put(matTurfBkb,  box(fTp, 0, 0, y0 + 0.22, 1.88, 0.06, 1.88), -1);
          EXTRA_TREES.push([tx, tz, sp, sc, 0.85, 3]);
          _nTreesAdded++;
        };

        /* 1) North KRL East Embankment Precast Wall extension (z=516..583, verified dRail>=5.1m & dRoad>=3.3m!) */
        const NORTH_RAIL_WALL = [[-1802.5, 516.0], [-1806.8, 550.0], [-1812.5, 583.0]];
        for (let wi = 0; wi < NORTH_RAIL_WALL.length - 1; wi++) {
          const a = NORTH_RAIL_WALL[wi], b = NORTH_RAIL_WALL[wi + 1];
          const segL = Math.hypot(b[0] - a[0], b[1] - a[1]);
          const nS = Math.max(2, Math.round(segL / 9.0));
          const stL = segL / nS, wAng = Math.atan2(b[1] - a[1], b[0] - a[0]);
          for (let k = 0; k < nS; k++) {
            const f = (k + 0.5) / nS;
            const wx = a[0] + (b[0] - a[0]) * f, wz = a[1] + (b[1] - a[1]) * f;
            if (_roadNear(wx, wz, -1, 2.0) || _railNear(wx, wz, 3.8)) continue;
            const fWl = frame(wx, wz, wAng);
            LMK.put(matAndesite, box(fWl, 0, 0, -0.10, stL + 0.16, 0.45, 0.36), -1);
            LMK.put(matConcCap,  box(fWl, 0, 0,  0.32, stL + 0.08, 1.48, 0.22), -1);
            LMK.put(matCharc,    box(fWl, 0, 0,  1.80, stL + 0.12, 0.14, 0.28), -1);
            LMK.put(matAndesite, box(fWl, -stL * 0.5, 0, 0.0, 0.34, 2.02, 0.34), -1);
          }
        }

        /* 2) NW Halte JPO Blok G Commuter Waiting Plaza & Pocket RTH (x=-1810..-1793, z=560..585) */
        const fNwPlz = frame(-1798.2, 575.5, 0.24);
        LMK.put(matGranite, box(fNwPlz, 0, 0, 0.10, 11.2, 0.11, 18.5), -1);
        LMK.put(matPromSt,  box(fNwPlz, 2.2, 0, 0.205, 5.2, 0.04, 15.8), -1);
        /* Sculpted granite-bordered pocket garden bed west of the waiting promenade */
        const fNwGdn = frame(-1806.0, 572.5, 0.14);
        LMK.put(matAndesite, box(fNwGdn, 0, 0, 0.08, 7.6, 0.24, 22.8), -1);
        LMK.put(matConcCap,  box(fNwGdn, 0, 0, 0.32, 7.8, 0.07, 23.0), -1);
        LMK.put(matTurfBkb,  box(fNwGdn, 0, 0, 0.33, 6.7, 0.08, 21.8), -1);
        putBench(-1799.2, 570.5, -Math.PI * 0.5 + 0.22, 0.22);
        putBench(-1799.5, 580.8, -Math.PI * 0.5 + 0.22, 0.22);
        putSortBins(-1796.2, 572.2, Math.PI * 0.5 + 0.22, 0.22);
        putLampBollard(-1801.5, 564.0, 0.22);
        putLampBollard(-1801.0, 582.5, 0.22);
        putLampMast(-1802.2, 567.2, 6.4, 0.24);
        for (const [tx, tz, sp, sc] of [[-1806.5, 563.0, 11, 0.72], [-1807.2, 572.5, 13, 0.62], [-1807.4, 581.5, 11, 0.68]]) {
          EXTRA_TREES.push([tx, tz, sp, sc, 0.90, 3]);
          _nTreesAdded++;
        }
        for (const [sx, sz, col, kd] of [
          [-1805.2, 566.5, [0.58, 0.24, 0.18], 'shrubPucuk'],
          [-1807.2, 570.2, [0.84, 0.30, 0.48], 'shrubBloom'],
          [-1803.6, 578.0, [0.18, 0.52, 0.20], 'shrubPalm'],
          [-1806.8, 577.8, [0.84, 0.30, 0.48], 'shrubBloom'],
          [-1805.0, 583.0, [0.58, 0.24, 0.18], 'shrubPucuk'],
        ]) {
          window.__EXTRA_SHRUBS.push([sx, 0.38, sz, rnd() * 6.28, 1.28, 0.82, 1.18, col[0], col[1], col[2], kd]);
          _nShrubsAdded++;
        }

        /* 3) Simpang Jl. Jembatan Tinggi / KS Tubun Sculpted Traffic Splitter Island ([-1794.2, 601.5] -> [-1785.2, 604.2]) */
        const islAng = Math.atan2(604.2 - 601.5, -1785.2 - (-1794.2));
        const fIsl = frame(-1789.8, 602.7, islAng);
        /* Stepped andesite island curb + warm stone coping + raised low planter bed (strictly inside triangle curbs, sightline <= 0.80m!) */
        LMK.put(matAndesite, box(fIsl, 0, 0, 0.14, 9.6, 0.24, 2.52), -1);
        LMK.put(matConcCap,  box(fIsl, 0, 0, 0.38, 9.8, 0.06, 2.66), -1);
        LMK.put(matTurfBkb,  box(fIsl, 0.5, 0, 0.40, 7.2, 0.06, 1.80), -1);
        /* West nose reflective black-yellow keep-left chevron bollard facing incoming Flyover KS Tubun traffic */
        LMK.put(matAndesite, cyl(-1794.0, 601.5, 0.16, 0.28, 0.56, 0.62, 10), -1);
        LMK.put(matYellow,   cyl(-1794.0, 601.5, 0.44, 0.12, 0.58, 0.58, 10), -1);
        LMK.put(matCharc,    cyl(-1794.0, 601.5, 0.56, 1.38, 0.07, 0.08, 8), -1);
        const fChev = frame(-1794.0, 601.5, islAng + Math.PI * 0.5);
        LMK.put(matTjBlue,   box(fChev, 0, 0, 1.65, 0.68, 0.68, 0.08), -1);
        LMK.put(matStripe,   box(fChev, 0, 0.05, 1.65, 0.42, 0.12, 0.02), -1);
        /* Authentic DKI Green RPPJ Directional Cantilever Sign at island midpoint (facing west toward incoming Flyover KS Tubun traffic!) */
        const rppjSignMat = makeSign('ta_rppj_jbt', '↑ KEBON JATI · BLOK A / G', '← ST. TANAH ABANG · JATIBARU   |   → FACHRUDIN', '#0d5e38', '#ffffff', '#e6ece8', '#f2c12e', 1024, 280);
        const fRp = frame(-1790.2, 602.5, islAng + Math.PI * 0.5);
        LMK.put(matAndesite, cyl(-1790.2, 602.5, 0.18, 0.55, 0.28, 0.34, 8), -1);
        LMK.put(matGalv,     cyl(-1790.2, 602.5, 0.72, 4.95, 0.11, 0.14, 8), -1);
        LMK.put(matGalv,     box(fRp, 0, 0, 5.15, 3.65, 0.14, 0.14), -1);
        LMK.put(matCharc,    box(fRp, 0, 0, 4.95, 3.52, 1.14, 0.12), -1);
        putArchSign(rppjSignMat, 3.38, 1.02, fRp, 0,  0.08, 5.52, 0);
        putArchSign(rppjSignMat, 3.38, 1.02, fRp, 0, -0.08, 5.52, Math.PI);
        for (const [sx, sz, col, kd] of [
          [-1791.8, 602.1, [0.84, 0.28, 0.48], 'shrubBloom'],
          [-1788.6, 603.0, [0.58, 0.24, 0.18], 'shrubPucuk'],
          [-1786.6, 603.6, [0.84, 0.28, 0.48], 'shrubBloom'],
        ]) {
          window.__EXTRA_SHRUBS.push([sx, 0.44, sz, rnd() * 6.28, 0.88, 0.52, 0.84, col[0], col[1], col[2], kd]);
          _nShrubsAdded++;
        }

        /* 4) Pasar Tanah Abang Blok G West Forecourt Promenade (x=-1776..-1765, z=575..596) */
        const fBgW = frame(-1770.2, 585.5, 0);
        LMK.put(matGranite, box(fBgW, 0, 0, 0.14, 9.8, 0.09, 19.6), -1);
        LMK.put(matPromSt,  box(fBgW, -1.4, 0, 0.225, 4.2, 0.03, 18.2), -1);
        /* Brushed stainless anti-motorcycle U-bollards keeping the Blok G pedestrian sidewalk clear */
        for (const [bx, bz, ba] of [
          [-1780.2, 582.0, -1.25], [-1778.8, 586.5, -1.22],
          [-1777.2, 591.0, -1.16], [-1775.4, 595.2, -1.10],
        ]) {
          putUBollard(bx, bz, ba, 0.22);
        }
        putBench(-1767.4, 581.8, -Math.PI * 0.5, 0.22);
        putBench(-1767.4, 590.5, -Math.PI * 0.5, 0.22);
        putSortBins(-1767.4, 575.5, Math.PI * 0.5, 0.22);
        putSortBins(-1766.8, 597.2, Math.PI * 0.5, 0.22);
        putTreePit(-1771.5, 577.5, 13, 0.74, 0.22);
        putTreePit(-1771.5, 586.5, 11, 0.76, 0.22);
        putTreePit(-1771.2, 594.0, 11, 0.72, 0.22);
      }
    }
    for (const rl of (ctx.RAILPL || [])) {
      const p = rl.pl && rl.pl.p;
      if (!p || p.length < 2) continue;
      for (let i = 0; i < p.length - 1; i++) {
        const ax = p[i][0], az = p[i][1], bx = p[i + 1][0], bz = p[i + 1][1];
        if (Math.max(ax, bx) < -2320 || Math.min(ax, bx) > -1350 || Math.max(az, bz) < 550 || Math.min(az, bz) > 2020) continue;
        const l = Math.hypot(bx - ax, bz - az);
        if (l < 8) continue;
        const tx = (bx - ax) / l, tz = (bz - az) / l;
        const nx = -tz, nz = tx;
        for (let s = 5; s < l - 4; s += 12.5) {
          const cxR = ax + tx * s, czR = az + tz * s;
          for (const side of [1, -1]) {
            const off = 10.6 + rnd() * 5.2;
            const px = cxR + nx * side * off, pz = czR + nz * side * off;
            if (px > -1816 && px < -1770 && pz > 548 && pz < 618) { stIdx++; continue; }
            if (!_roadNear(px, pz, -1, 1.4)) {
              const sp = (stIdx % 5 === 0) ? 15 : ((stIdx % 4 === 0) ? 2 : ((stIdx % 3 === 0) ? 3 : 11));
              pushTree(px, pz, sp, sp === 15 ? 0.56 : 0.90);
              if (stIdx % 2 === 0) pushShrub(cxR + nx * side * 8.6, czR + nz * side * 8.6, 0.16, 1.30, SHRUB_S_CL[stIdx % SHRUB_S_CL.length], SHRUB_S_KD[stIdx % SHRUB_S_KD.length]);
            }
            stIdx++;
          }
        }
      }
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
