import * as THREE from 'three';

/* ============================================================================
   JAKARTA SELATAN ICONIC VENUES, SPORTS COMPLEXES, GOLF & CIVIC LANDSCAPES
   100% zero-overlap complementary module covering landmarks & open-air venues
   verified directly from Alex's 4 satellite maps (SCBD, Senayan, GBK, DPR/TVRI):
   1) Jakarta Convention Center (JCC Plenary Turquoise Dome + Hall B + Plaza)
   2) Senayan National Golf Club & Cork&Screw Country Club (Fairways, Bunkers, Lake, Pool)
   3) GrandLucky Superstore SCBD, SCBD Fairgrounds & Élysée Lifestyle Pavilions
   4) Direktorat Jenderal Pajak Pusat (KPDJP / Kemenkeu) & DJP Park
   5) Apartemen Plaza Senayan Trio, ARTOTEL Gelora Senayan, GBK Arena & PPK GBK
   6) GBK Baseball/Softball Diamonds, Olympic Blue Hockey Fields, FIFA Fields & TUKU GBK
   7) DPR/MPR SW Triple-X Parterre Garden, TVRI Production Studios & Lapangan Tembak
   ============================================================================ */
export function initJakselIconicVenues(ctx) {
  const { frame, polyLimasan, safeInset } = ctx.LK;
  const {
    LMK, REC, WORLD_ANCHORS, archGlassPBR, archSolidPBR, box, cyl, edges, ext,
    lbGlow, matAndesite, matWhiteClean, mkArchSign, obbOf, orient, patch, pts2,
    putArchSign, rep, spbuBlu, spbuYel, stoneLM, w1Bronze, w1Champ, w1PO, w1Pool,
    w1SkyGlass, woodLM
  } = ctx;
  const TREES = ctx.state && ctx.state.TREEDATA ? ctx.state.TREEDATA : null;
  const pushTree = (x, z, sp) => { if (TREES) TREES.push(Math.round(x * 2), Math.round(z * 2), sp, 0); };

  if (!window.__EXTRA_SHRUBS) window.__EXTRA_SHRUBS = [];
  const waSeats = WORLD_ANCHORS ? WORLD_ANCHORS.seats : null;

  /* ---- Material PBR Khusus Jakarta Selatan Venues (harmonized with JakSim lighting/wet/cel!) ---- */
  const matJccDome    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x267988, roughness: 0.36, metalness: 0.28 }), 'jccDomeTeal', { scale: 0.36, wetK: 0.24 });
  const matJccMetal   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xbfc6cc, roughness: 0.34, metalness: 0.46 }), 'jccMetalRoof', { scale: 0.40, wetK: 0.20 });
  const matGolfRough  = patch(new THREE.MeshStandardMaterial({ color: 0x255c2b, roughness: 0.91, metalness: 0.01 }), 'golfRoughBase');
  const matGolfUnder  = patch(new THREE.MeshStandardMaterial({ color: 0x1b4621, roughness: 0.93, metalness: 0.01, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), 'golfUnderBase');
  const matGolfFair   = patch(new THREE.MeshStandardMaterial({ color: 0x3b8a3f, roughness: 0.86, metalness: 0.01 }), 'golfFairway');
  const matGolfFairB  = patch(new THREE.MeshStandardMaterial({ color: 0x479c47, roughness: 0.84, metalness: 0.01 }), 'golfFairwayB');
  const matGolfGreen  = patch(new THREE.MeshStandardMaterial({ color: 0x54b550, roughness: 0.80, metalness: 0.01 }), 'golfPutting');
  const matGolfSand   = patch(new THREE.MeshStandardMaterial({ color: 0xe8ddc2, roughness: 0.90, metalness: 0.01 }), 'golfBunker');
  const matGolfWater  = patch(new THREE.MeshStandardMaterial({ color: 0x0b5264, roughness: 0.48, metalness: 0.02, emissive: 0x052d38, emissiveIntensity: 0.38 }), 'golfPond');
  const matCartPath   = patch(new THREE.MeshStandardMaterial({ color: 0xcbc6ba, roughness: 0.78, metalness: 0.02 }), 'golfCartPath');
  const matRangeTeal  = patch(new THREE.MeshStandardMaterial({ color: 0x2b7e86, roughness: 0.80, metalness: 0.04 }), 'golfRangeTeal');
  const matRangeNet   = patch(new THREE.MeshStandardMaterial({ color: 0x1c3d44, roughness: 0.65, metalness: 0.12, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }), 'golfRangeNet');
  const matGolfPerimNet = patch(new THREE.MeshStandardMaterial({ color: 0x172924, roughness: 0.72, metalness: 0.15, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false }), 'golfPerimNet');
  const matBusGlass   = patch(new THREE.MeshStandardMaterial({ color: 0x2c4e64, roughness: 0.14, metalness: 0.22, transparent: true, opacity: 0.68, side: THREE.DoubleSide }), 'senBusGlass');
  const matCarObsid   = patch(new THREE.MeshStandardMaterial({ color: 0x191d24, roughness: 0.24, metalness: 0.58 }), 'senCarObs');
  const matCarPearl   = patch(new THREE.MeshStandardMaterial({ color: 0xe8eaec, roughness: 0.26, metalness: 0.42 }), 'senCarPrl');
  const matCarNavy    = patch(new THREE.MeshStandardMaterial({ color: 0x1a2d4c, roughness: 0.24, metalness: 0.56 }), 'senCarNvy');
  const matCarSilv    = patch(new THREE.MeshStandardMaterial({ color: 0xaeb6bf, roughness: 0.24, metalness: 0.56 }), 'senCarSlv');
  const matBinGrn     = patch(new THREE.MeshStandardMaterial({ color: 0x24783c, roughness: 0.48, metalness: 0.14 }), 'senBinGrn');
  const matBinYel     = patch(new THREE.MeshStandardMaterial({ color: 0xd99b22, roughness: 0.48, metalness: 0.14 }), 'senBinYel');
  const matClayCourt  = patch(new THREE.MeshStandardMaterial({ color: 0xb2513a, roughness: 0.82, metalness: 0.02 }), 'psClayCourt');
  const matFenceMesh  = patch(new THREE.MeshStandardMaterial({ color: 0x204032, roughness: 0.65, metalness: 0.22, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false }), 'psCourtFence');
  const matTeakClub   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x7b5230, roughness: 0.62, metalness: 0.04 }), 'corkTeak', { scale: 0.44, wetK: 0.22 });
  const matGlNavy     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x163462, roughness: 0.42, metalness: 0.18 }), 'glNavy', { scale: 0.40, wetK: 0.18 });
  const matDjpCobalt  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x174880, roughness: 0.06, metalness: 0.18, ...w1PO }), 'djpCobaltG', { floorH: 3.9, bayW: 2.2, envBoost: 1.92, nightLit: 1.18 });
  const matDjpStone   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe6e1d7, roughness: 0.48, metalness: 0.05 }), 'djpStone', { scale: 0.36, wetK: 0.20 });
  const matArtTerra   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xa4543a, roughness: 0.52, metalness: 0.06 }), 'artTerra', { scale: 0.40, wetK: 0.22 });
  const matArtCharc   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x262a31, roughness: 0.40, metalness: 0.24 }), 'artCharc', { scale: 0.42, wetK: 0.18 });
  const matClayField  = patch(new THREE.MeshStandardMaterial({ color: 0xb8764a, roughness: 0.88, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 0 }), 'gbkClay');
  const matHockeyBlue = patch(new THREE.MeshStandardMaterial({ color: 0x1b5fa8, roughness: 0.72, metalness: 0.04, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 1 }), 'gbkHockeyBlu');
  const matPitchGrnA  = patch(new THREE.MeshStandardMaterial({ color: 0x2f7e38, roughness: 0.84, metalness: 0.01, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 1 }), 'gbkPitchA');
  const matPitchGrnB  = patch(new THREE.MeshStandardMaterial({ color: 0x3b8f42, roughness: 0.84, metalness: 0.01, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 0 }), 'gbkPitchB');
  const matFlagRed    = patch(new THREE.MeshStandardMaterial({ color: 0xd92b27, roughness: 0.46, metalness: 0.06 }), 'gbkFlagRed');
  const matParterreSt = patch(new THREE.MeshStandardMaterial({ color: 0xdcd6c8, roughness: 0.68, metalness: 0.04 }), 'dprPartSt');
  const matTvriSlate  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3d4854, roughness: 0.44, metalness: 0.22 }), 'tvriSlate', { scale: 0.40, wetK: 0.18 });
  const matFloodLed   = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22, emissive: 0xfff4dc, emissiveIntensity: 0.08 }), 'gbkFloodLed', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += vec3(1.0, 0.94, 0.82) * (0.08 + 3.2 * smoothstep(0.04, 0.58, uNight));`);
  });

  const findRec = id => REC.b.find(x => x.id === id) || REC.a.find(x => x.id === id);
  const scaleRing = (ring, k) => {
    let cx = 0, cz = 0; for (const p of ring) { cx += p[0]; cz += p[1]; }
    cx /= ring.length; cz /= ring.length;
    return ring.map(([x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k]);
  };
  const makeSign = (key, title, sub, bg, fg, accent, wPx = 1024, hPx = 224) => {
    const m = mkArchSign(wPx, hPx, key, (c, w, h) => {
      c.fillStyle = bg; c.fillRect(0, 0, w, h);
      if (accent) { c.fillStyle = accent; c.fillRect(0, h - 18, w, 18); }
      c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `800 ${sub ? 58 : 78}px "Helvetica Neue", Arial, sans-serif`;
      c.fillText(title, w * 0.5, sub ? h * 0.40 : h * 0.52);
      if (sub) {
        c.font = '700 30px "Helvetica Neue", Arial, sans-serif';
        c.globalAlpha = 0.90;
        c.fillText(sub, w * 0.5, h * 0.74);
        c.globalAlpha = 1;
      }
    }, 'vec3(1.0, 0.97, 0.90)', 1.55);
    m.side = THREE.FrontSide;
    return m;
  };
  const putSeatBench = (fr, du, dv, y0, len = 2.2, faceDir = 1) => {
    const [bx, bz] = fr.P(du, dv);
    LMK.put(matAndesite, box(fr, du, dv, y0, len, 0.42, 0.54), -1);
    LMK.put(woodLM,      box(fr, du, dv, y0 + 0.42, len + 0.08, 0.08, 0.58), -1);
    if (waSeats) waSeats.push({ x: bx, z: bz, dir: fr.a + (faceDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5), y: y0 + 0.48 });
  };
  const putFloodMast = (x, z, h = 24, yaw = 0) => {
    const fM = frame(x, z, yaw);
    LMK.put(matAndesite, cyl(x, z, 0.0, 1.4, 0.65, 0.55, 8), -1);
    LMK.put(matJccMetal, cyl(x, z, 1.4, h - 1.4, 0.42, 0.22, 8), -1);
    LMK.put(matArtCharc, box(fM, 0, 0.35, h - 1.2, 4.8, 2.2, 0.55), -1);
    LMK.put(matFloodLed, box(fM, 0, 0.68, h - 1.0, 4.4, 1.75, 0.14), -1);
  };

  let venuesBuilt = 0;

  /* ==========================================================================
     1) JAKARTA CONVENTION CENTER — JCC (w153303496 Plenary Dome + w1371873078 Hall B)
        Soejoedi's iconic ribbed turquoise Plenary Hall dome + Exhibition Hall B + Grand Portico!
     ========================================================================== */
  {
    const rJcc = findRec('w153303496');
    const rHallB = findRec('w1371873078');
    /* Plenary Hall Turquoise Ribbed Dome (posisi ikonik timur laut JCC menghadap Semanggi/Gatot Subroto, persis citra satelit!) */
    const dx = -2166.0, dz = 3352.0;
    const fDom = frame(dx, dz, 0.18);
    LMK.put(matDjpStone,  cyl(dx, dz, 0.0, 9.6, 33.5, 32.5, 32), -1);
    LMK.put(w1SkyGlass,   cyl(dx, dz, 2.2, 5.4, 33.8, 33.6, 32), -1);
    LMK.put(matWhiteClean, cyl(dx, dz, 9.4, 1.4, 34.8, 34.4, 32), -1);
    /* Kubah utama toska-biru JCC + 24 rusuk meridian putih tegas + lentera puncak bercahaya malam! */
    const gDome = new THREE.SphereGeometry(31.5, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.46);
    gDome.scale(1.0, 0.54, 1.0);
    gDome.translate(dx, 10.2, dz);
    LMK.put(matJccDome, gDome, -1);
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      const frR = frame(dx + Math.cos(a) * 16.2, dz + Math.sin(a) * 16.2, a);
      const gRib = new THREE.BoxGeometry(26.5, 0.55, 0.42);
      gRib.rotateZ(-0.42); gRib.rotateY(frR.ry);
      const [rx, rz] = frR.P(0, 0);
      gRib.translate(rx, 18.2, rz);
      LMK.put(matWhiteClean, gRib, -1);
    }
    LMK.put(matWhiteClean, cyl(dx, dz, 26.2, 2.2, 6.2, 5.4, 18), -1);
    LMK.put(lbGlow,        cyl(dx, dz, 26.8, 1.0, 6.35, 6.35, 18), -1);
    LMK.put(matJccDome,    cyl(dx, dz, 28.4, 1.1, 5.8, 1.2, 18), -1);

    /* Hall B & Exhibition Hall A JCC (w1371873078 + sayap selatan w153303496): atap bergerigi metalik + portiko upacara putih! */
    if (rHallB && rHallB.r) {
      const rgB = orient([pts2(rHallB.r[0])])[0];
      const obB = obbOf(rgB);
      const fB = frame(obB.cx, obB.cz, obB.a);
      LMK.put(matDjpStone,  ext([scaleRing(rgB, 1.022)], 0.0, 16.8), -1);
      LMK.put(w1SkyGlass,   ext([scaleRing(rgB, 1.028)], 2.2, 8.8), -1);
      LMK.put(matWhiteClean, ext([scaleRing(rgB, 1.035)], 15.8, 17.6), -1);
      /* 7 rusuk atap ruang pameran Exhibition Hall B */
      for (let u = -obB.L * 0.42; u <= obB.L * 0.42; u += obB.L / 6.5) {
        LMK.put(matJccMetal, box(fB, u, 0, 17.6, 4.2, 1.65, obB.W * 0.92), -1);
      }
      /* Portiko drop-off utama JCC menghadap Jl. Gerbang Pemuda / Selatan + papan nama menyala */
      LMK.put(matWhiteClean, box(fB, obB.L * 0.5 + 4.5, 0, 6.4, 10.5, 0.85, 42.0), -1);
      for (const dv of [-17, -6, 6, 17]) LMK.put(matDjpStone, cyl(...fB.P(obB.L * 0.5 + 8.5, dv), 0.15, 6.3, 0.55, 0.50, 10), -1);
      const matJccSign = makeSign('jccMainSign', 'JAKARTA CONVENTION CENTER', 'BALAI SIDANG SENAYAN · PLENARY & EXHIBITION HALL', '#143b54', '#ffffff', '#2da6b8');
      putArchSign(matJccSign, 24.0, 3.2, fB, obB.L * 0.5 + 9.8, 0, 7.6, Math.PI * 0.5);
    }
    if (rJcc) {
      /* Plaza air mancur & taman depan JCC */
      LMK.put(stoneLM,     cyl(dx - 38, dz + 52, 0.15, 0.22, 14.5, 14.5, 24), -1);
      LMK.put(matGolfWater, cyl(dx - 38, dz + 52, 0.32, 0.18, 10.5, 10.5, 24), -1);
      for (const a of [0, 1.2, 2.4, 3.6, 4.8]) {
        window.__EXTRA_SHRUBS.push([dx - 38 + Math.cos(a) * 16, 0.22, dz + 52 + Math.sin(a) * 16, a, 1.45, 0.95, 1.35, 0.20, 0.54, 0.22]);
      }
    }
    void fDom;
    venuesBuilt++;
  }

  /* ==========================================================================
     2) SENAYAN NATIONAL GOLF CLUB & CORK&SCREW COUNTRY CLUB (1:1 IMAGE #2 OVERHAUL!)
        - ALL 16 OSM golf fairways (North to South z=3671..4863!) with bright inner mown strips,
          sculpted putting greens + red flagsticks & 20+ creamy-white scalloped sand bunkers!
        - Iconic 182 m x 46 m Teal-Netted Driving Range south of Clubhouse (2-tier covered bays,
          yardage target rings, 18.5 m white steel stanchions & translucent netting!)
        - Authentic Telaga Senayan lakes & golf ponds (100% clear of Driving Range!)
        - Winding light-concrete golf cart paths (from real OSM polylines w403736638/639 + south loop!)
        - 400+ collision-free wind-swaying multi-species tropical trees framing every single fairway,
          Jl. Asia Afrika (z=3890..4940), GBK park triangle, Fairmont & Plaza Senayan!
     ========================================================================== */
  {
    /* Stage-1 Protected Tree Pusher (ctx.state.EXTRA_TREES, protMode = 2 -> 100% rendered via flushStage1Trees!) */
    ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
    const pushProtTree = (x, z, sp, sc = 1.0, rPad = 0.85) => {
      ctx.state.EXTRA_TREES.push([x, z, sp, sc, rPad, 2]);
    };
    /* Exact OSM West curb curve of Jl. Asia Afrika (always 11-13 m West of West carriageway centerline!) */
    const asiaAfrikaWestX = (z) => {
      if (z >= 4792) return -3258.5;
      if (z >= 4549) return -3253.5;
      if (z >= 4408) return -3253.5 - ((4549 - z) / 141) * 2.0;
      if (z >= 4342) return -3255.5 - ((4408 - z) / 66) * 5.0;
      if (z >= 4252) return -3260.5 - ((4342 - z) / 90) * 3.0;
      if (z >= 4140) return -3263.5 - ((4252 - z) / 112) * 4.0;
      if (z >= 4028) return -3267.5 - ((4140 - z) / 112) * 3.5;
      if (z >= 3997) return -3271.0 + ((4028 - z) / 31) * 2.0;
      if (z >= 3876) return -3269.0 + ((3997 - z) / 121) * 1.5;
      return -3266.0 + Math.max(0, (3876 - z) / 220) * 2.5;
    };
    const asiaAfrikaEastX = (z) => {
      if (z >= 4770) return -3220.0;
      if (z >= 4548) return -3220.5;
      if (z >= 4421) return -3220.5 - ((4548 - z) / 127) * 1.5;
      if (z >= 4318) return -3222.0 - ((4421 - z) / 103) * 5.5;
      if (z >= 4169) return -3227.5 - ((4318 - z) / 149) * 4.5;
      if (z >= 3982) return -3232.0 + ((4169 - z) / 187) * 1.0;
      return -3229.0;
    };
    const bushPalette = [
      [0.14, 0.44, 0.16], [0.18, 0.50, 0.18], [0.22, 0.54, 0.19],
      [0.12, 0.39, 0.15], [0.24, 0.52, 0.17], [0.16, 0.47, 0.18],
    ];
    const putBush = (x, z, sx, sy, sz, idx = 0, y = 0.22, flower = false) => {
      const col = flower ? (idx % 2 === 0 ? [0.68, 0.16, 0.42] : [0.78, 0.24, 0.28]) : bushPalette[Math.abs(idx) % bushPalette.length];
      window.__EXTRA_SHRUBS.push([x, y, z, (x * 0.37 + z * 0.23 + idx * 0.9) % 6.28, sx, sy, sz, col[0], col[1], col[2]]);
    };
    const putParkCar = (x, z, yaw, matBody, y0 = 0.16) => {
      const fc = frame(x, z, yaw);
      LMK.put(matBody,     box(fc, 0, 0, y0 + 0.26, 4.45, 0.62, 1.84), -1);
      LMK.put(matBody,     box(fc, -0.22, 0, y0 + 0.84, 2.38, 0.54, 1.58), -1);
      LMK.put(w1SkyGlass,  box(fc, -0.22, 0, y0 + 0.86, 2.16, 0.42, 1.62), -1);
      LMK.put(matArtCharc, box(fc, 0, 0, y0 + 0.08, 4.10, 0.26, 1.72), -1);
    };
    const putGolfCart = (x, z, yaw, y0 = 0.22) => {
      const fg = frame(x, z, yaw);
      LMK.put(matWhiteClean, box(fg, 0, 0, y0 + 0.18, 2.35, 0.42, 1.18), -1);
      LMK.put(matArtCharc,   box(fg, -0.20, 0, y0 + 0.60, 0.95, 0.32, 1.04), -1);
      LMK.put(matWhiteClean, box(fg, -0.10, 0, y0 + 1.62, 1.85, 0.09, 1.14), -1);
      for (const [du, dv] of [[-0.85, -0.50], [-0.85, 0.50], [0.55, -0.50], [0.55, 0.50]]) {
        LMK.put(matArtCharc, cyl(...fg.P(du, dv), y0 + 0.56, 1.08, 0.03, 0.03, 5), -1);
      }
      LMK.put(matFlagRed,    cyl(...fg.P(-0.98, -0.22), y0 + 0.55, 0.72, 0.14, 0.12, 6), -1);
      LMK.put(matCarNavy,    cyl(...fg.P(-0.98,  0.22), y0 + 0.55, 0.72, 0.14, 0.12, 6), -1);
    };
    const putBusShelter = (x, z, yaw, signKey, label) => {
      const fb = frame(x, z, yaw);
      /* Granite platform + yellow tactile edge strip + charcoal frame + cantilevered glass canopy + glowing ad lightbox */
      LMK.put(matAndesite,   box(fb, 0, 0, 0.12, 10.6, 0.24, 3.4), -1);
      LMK.put(matBinYel,     box(fb, 0, 1.48, 0.35, 10.2, 0.04, 0.28), -1);
      LMK.put(matArtCharc,   box(fb, 0, -1.15, 0.36, 9.2, 0.18, 0.18), -1);
      LMK.put(matBusGlass,   box(fb, -1.0, -1.15, 0.52, 6.4, 2.35, 0.09), -1);
      for (const du of [-4.4, -1.4, 1.6, 4.4]) {
        LMK.put(matArtCharc, box(fb, du, -1.15, 0.36, 0.16, 2.92, 0.16), -1);
        LMK.put(matArtCharc, box(fb, du,  0.15, 3.12, 0.14, 0.14, 2.85), -1);
      }
      LMK.put(matArtCharc,   box(fb, 0, 0.10, 3.22, 10.2, 0.16, 3.05), -1);
      LMK.put(matBusGlass,   box(fb, 0, 0.10, 3.36, 9.8, 0.07, 2.75), -1);
      LMK.put(lbGlow,        box(fb, 0, 0.10, 3.10, 8.6, 0.08, 0.26), -1);
      /* Illuminated route/ad citylight totem on end panel */
      LMK.put(matArtCharc,   box(fb, 3.4, -0.35, 0.36, 0.24, 2.65, 1.55), -1);
      LMK.put(lbGlow,        box(fb, 3.4, -0.35, 0.65, 0.28, 2.05, 1.25), -1);
      /* Stainless waiting bench + dual waste sorting bin */
      putSeatBench(fb, -1.2, -0.55, 0.36, 4.4, 1);
      LMK.put(matBinGrn,     box(fb, -4.8, -0.55, 0.36, 0.42, 0.86, 0.42), -1);
      LMK.put(matBinYel,     box(fb, -4.8,  0.02, 0.36, 0.42, 0.86, 0.42), -1);
      const matBusSgn = makeSign(signKey, 'BUS STOP · TRANSJAKARTA', label, '#0f365c', '#ffffff', '#f0a818', 1024, 180);
      putArchSign(matBusSgn, 6.2, 0.72, fb, -0.4, 1.54, 3.38, 0);
    };
    const putWayfindingTotem = (x, z, yaw = 0) => {
      const ft = frame(x, z, yaw);
      LMK.put(matAndesite, box(ft, 0, 0, 0.14, 1.05, 0.24, 0.52), -1);
      LMK.put(matArtCharc, box(ft, 0, 0, 0.38, 0.84, 2.65, 0.26), -1);
      LMK.put(lbGlow,      box(ft, 0, 0, 0.95, 0.68, 1.65, 0.30), -1);
      LMK.put(w1Bronze,    box(ft, 0, 0, 2.98, 0.88, 0.10, 0.30), -1);
    };
    const putSortBins = (x, z, yaw = 0, y0 = 0.20) => {
      const fbn = frame(x, z, yaw);
      LMK.put(matArtCharc, box(fbn, 0, 0, y0, 1.08, 0.08, 0.52), -1);
      LMK.put(matBinGrn,   box(fbn, -0.26, 0, y0 + 0.08, 0.44, 0.84, 0.42), -1);
      LMK.put(matBinYel,   box(fbn,  0.26, 0, y0 + 0.08, 0.44, 0.84, 0.42), -1);
      LMK.put(matArtCharc, box(fbn, 0, 0, y0 + 0.92, 1.02, 0.08, 0.46), -1);
    };

    const golfIds = [
      'w403736651', 'w403736652', 'w403736653', 'w504950093',
      'w475898693', 'w475898694', 'w475898695', 'w475898696',
      'w475898698', 'w475898701', 'w475898705', 'w475898708',
      'w475898712', 'w475898715', 'w475898719', 'w475898722',
    ];

    /* ========================================================================
       2.0) CONTINUOUS LUSH MULTI-TONE GOLF COURSE, ACTA PARK & FAIRMONT TERRAIN BASE!
            Eliminates 100% of raw grey concrete voids between the 16 narrow OSM fairways!
            Top face sits cleanly at y = 0.122 (BELOW Kali Grogol 0.146+, fairways 0.140..0.162,
            ponds 0.148..0.228, cart paths 0.19+, and roads!) -> ZERO z-fighting!
       ======================================================================== */
    {
      const golfCourseBaseRing = orient([[
        [-3544, 3889], [-3267, 3888], [-3269, 3997], [-3271, 4028],
        [-3267, 4140], [-3263, 4252], [-3260, 4342], [-3255, 4408],
        [-3253, 4549], [-3253, 4703], [-3326, 4703], [-3326, 4743],
        [-3454, 4743], [-3466, 4862], [-3515, 4894], [-3608, 4892],
        [-3610, 4840], [-3605, 4750], [-3596, 4645], [-3586, 4473],
        [-3587, 4400], [-3612, 4365], [-3606, 4260], [-3586, 4145],
        [-3560, 3973],
      ]])[0];
      LMK.put(matGolfRough, ext([golfCourseBaseRing], 0.040, 0.122), -1);

      /* Deeper shaded emerald forest-floor strips beneath central inter-fairway wooded spines (organic aerial depth!) */
      for (const spine of [
        [[-3475, 3920], [-3440, 3920], [-3468, 4330], [-3505, 4330]],
        [[-3372, 3930], [-3338, 3930], [-3360, 4465], [-3396, 4465]],
        [[-3292, 3915], [-3266, 3915], [-3258, 4510], [-3288, 4510]],
        [[-3568, 4410], [-3530, 4410], [-3555, 4865], [-3590, 4865]],
      ]) {
        LMK.put(matGolfUnder, ext([orient([spine])[0]], 0.080, 0.129), -1);
      }

      /* North ACTA Brasserie & Patal Senayan Creekside Parkland Base (strictly clear of Kali Grogol, sits at y=0.153 above bare ground!) */
      const actaParkEastRing = orient([[
        [-3362, 3622], [-3264, 3622], [-3264, 3850], [-3274, 3860], [-3360, 3864], [-3360, 3802], [-3364, 3748],
      ]])[0];
      LMK.put(matGolfRough, ext([actaParkEastRing], 0.040, 0.153), -1);
      const actaParkWestRing = orient([[
        [-3466, 3626], [-3396, 3626], [-3392, 3740], [-3402, 3800], [-3452, 3700],
      ]])[0];
      LMK.put(matGolfRough, ext([actaParkWestRing], 0.040, 0.153), -1);

      /* GBK Madya East Parkland Base (East of Jl. Asia Afrika z = 3645..3952 -> eliminates huge bare grey concrete opposite ACTA/Golf!) */
      const gbkMadyaParkRing = orient([[
        [-3224, 3645], [-3142, 3645], [-3142, 3952], [-3226, 3952],
      ]])[0];
      LMK.put(matGolfRough, ext([gbkMadyaParkRing], 0.040, 0.153), -1);
      for (let gx = -3216, gi = 0; gx <= -3152; gx += 16, gi++) {
        for (let gz = 3662; gz <= 3938; gz += 18) {
          /* Strictly skip GBK Madya running track + west grandstand roof footprint (x > -3194, z = 3685..3935 -> ZERO roof trees!) */
          if (gx > -3194 && gz > 3685 && gz < 3935) continue;
          const jx = ((gx * 7 + gz * 11) % 7) - 3;
          const jz = ((gx * 13 + gz * 5) % 7) - 3;
          pushProtTree(gx + jx, gz + jz, [0, 6, 11, 1, 3][(gi + Math.round(gz)) % 5], 1.12, 0.75);
          putBush(gx + jx + 2.5, gz + jz - 2.0, 2.8, 1.85, 2.7, gi + Math.round(gz), 0.22);
        }
      }
      /* Massive roadside bush wall along East side of Jl. Asia Afrika framing GBK Madya (z = 3650..3945) */
      for (let gz = 3652, k = 0; gz <= 3946; gz += 5.5, k++) {
        if (Math.abs(gz - 3862) < 16) continue; // intersection opposite Jl. Patal Senayan
        putBush(-3223.5, gz, 3.0 + (k % 3) * 0.6, 1.95 + (k % 2) * 0.6, 3.3 + (k % 3) * 0.5, k, 0.22, k % 11 === 0);
        if (k % 3 === 0) pushProtTree(-3222.0, gz, k % 2 === 0 ? 6 : 11, 1.14, 0.75);
      }

      /* Fairmont / GBK Madya Triangle Parkland Base (East of Jl. Asia Afrika z = 3948..4132) */
      const fairmontTriRing = orient([[
        [-3228, 3955], [-3150, 3955], [-3150, 4092], [-3175, 4128], [-3224, 4128],
      ]])[0];
      LMK.put(matGolfRough, ext([fairmontTriRing], 0.040, 0.146), -1);
    }
    const pointInPoly = (px, pz, poly) => {
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1];
        if (((zi > pz) !== (zj > pz)) && (px < ((xj - xi) * (pz - zi)) / (zj - zi + 1e-9) + xi)) inside = !inside;
      }
      return inside;
    };
    const distToSegSq = (px, pz, ax, az, bx, bz) => {
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
      const t = l2 > 1e-6 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
      const qx = ax + t * dx - px, qz = az + t * dz - pz;
      return qx * qx + qz * qz;
    };
    const distToPolyline = (px, pz, pts) => {
      let best = 1e12;
      for (let i = 0; i < pts.length - 1; i++) {
        const d2 = distToSegSq(px, pz, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
        if (d2 < best) best = d2;
      }
      return Math.sqrt(best);
    };

    /* Kumpulkan geometri Kali Grogol & cart paths OSM untuk deteksi bebas-tabrakan 100%! */
    const grogolPts = [
      [-3512.5, 4912], [-3499, 4884.5], [-3491.5, 4862], [-3478.5, 4838], [-3460.5, 4802.5],
      [-3444.5, 4711], [-3444, 4655], [-3448.5, 4627.5], [-3452.5, 4574.5], [-3461, 4529],
      [-3468, 4477], [-3480, 4426], [-3477.5, 4391], [-3401.5, 3968.5], [-3393, 3933.5],
      [-3387, 3893], [-3379.5, 3844.5], [-3367.5, 3800],
    ];
    const fairwayPolys = [];
    const waterPolys = [];
    for (const wid of ['w403736634', 'w403736631', 'w403736635']) {
      const rw = findRec(wid);
      if (rw && rw.r) waterPolys.push(orient([pts2(rw.r[0])])[0]);
    }

    const isInsideDrvRange = (x, z) => x > -3430 && x < -3366 && z > 4552 && z < 4748;
    const isInsideClubOrCork = (x, z) =>
      (x > -3406 && x < -3334 && z > 4484 && z < 4556) ||
      (x > -3328 && x < -3258 && z > 4655 && z < 4706);

    for (const gid of golfIds) {
      const gr = findRec(gid);
      if (!gr || !gr.r) continue;
      const rg = orient([pts2(gr.r[0])])[0];
      fairwayPolys.push(rg);
      LMK.put(matGolfFair, ext([rg], 0.140, 0.162), -1);
      /* Jalur rumput dalam sedikit lebih cerah (two-tone fairway striping) aman untuk poligon cekung */
      const innerR = safeInset(rg, 4.2);
      if (innerR && innerR.length >= 4 && gid !== 'w475898696') {
        LMK.put(matGolfFairB, ext([innerR], 0.156, 0.170), -1);
      }
      /* Putting green, bunker pasir putih, & bendera merah otomatis di 1-2 titik dalam fairway (100% aman dari Driving Range & Kali!) */
      if (gid === 'w475898696') continue;
      const obG = obbOf(rg);
      const fG = frame(obG.cx, obG.cz, obG.a);
      const candU = obG.L > 180 ? [-obG.L * 0.26, obG.L * 0.26] : [0];
      for (const du of candU) {
        const [gx, gz] = fG.P(du, 0);
        if (!pointInPoly(gx, gz, rg) || isInsideDrvRange(gx, gz) || isInsideClubOrCork(gx, gz)) continue;
        if (distToPolyline(gx, gz, grogolPts) < 12.0) continue;
        const rx = Math.min(13.0, Math.max(7.5, obG.W * 0.24));
        const rz = Math.min(10.0, Math.max(6.5, obG.W * 0.20));
        const gGr = new THREE.CylinderGeometry(1, 1, 0.14, 20);
        gGr.scale(rx, 1, rz); gGr.rotateY(fG.ry); gGr.translate(gx, 0.174, gz);
        LMK.put(matGolfGreen, gGr, -1);
        LMK.put(matWhiteClean, cyl(gx, gz, 0.21, 3.5, 0.05, 0.04, 6), -1);
        LMK.put(matFlagRed,    box(frame(gx + 0.45, gz, 0.2), 0, 0, 3.15, 0.98, 0.54, 0.05), -1);
        /* 1-2 Bunker pasir krem-putih mengapit putting green & fairway dogleg */
        for (const [bu, bv, sc] of [[rx * 0.95, rz * 0.45, 1.0], [-rx * 0.85, -rz * 0.55, 0.78]]) {
          const [bx, bz] = fG.P(du + bu, bv);
          if (!pointInPoly(bx, bz, rg) || distToPolyline(bx, bz, grogolPts) < 9.5) continue;
          const gBk = new THREE.CylinderGeometry(1, 1, 0.12, 16);
          gBk.scale(rx * 0.48 * sc, 1, rz * 0.34 * sc); gBk.rotateY(fG.ry + 0.45); gBk.translate(bx, 0.178, bz);
          LMK.put(matGolfSand, gBk, -1);
        }
      }
    }

    /* Bunker tambahan khas dogleg sepanjang fairway tengah & utara (persis titik pasir krem di Image #2!) */
    const extraBunkers = [
      [-3538, 4050, 7.2, 4.2, 0.3], [-3480, 4085, 6.8, 3.8, -0.2], [-3402, 4020, 7.0, 4.0, 0.1],
      [-3355, 4190, 6.5, 3.8, 0.4], [-3322, 4305, 6.8, 3.6, -0.1], [-3278, 4395, 6.2, 3.5, 0.2],
      [-3535, 4560, 7.5, 4.2, -0.3], [-3510, 4715, 7.2, 4.0, 0.25], [-3475, 4790, 6.6, 3.8, -0.2],
    ];
    for (const [bx, bz, rx, rz, ang] of extraBunkers) {
      const gBk = new THREE.CylinderGeometry(1, 1, 0.12, 16);
      gBk.scale(rx, 1, rz); gBk.rotateY(ang); gBk.translate(bx, 0.178, bz);
      LMK.put(matGolfSand, gBk, -1);
    }

    /* DANAU & KOLAM ALAMI SENAYAN GOLF / TELAGA SENAYAN (persis Image #2, 100% bebas Driving Range & Cork&Screw!) */
    const pondSpots = [
      [-3514, 3972, 18, 34,  0.22], /* Kolam Utara-Barat */
      [-3448, 4135, 14, 44,  0.06], /* Danau Tengah memanjang utara ATM LINK */
      [-3524, 4375, 24, 42, -0.20], /* Pemancingan Telaga Senayan utama */
      [-3504, 4298, 14, 20,  0.12], /* Teluk utara Telaga Senayan */
      [-3542, 4688, 18, 36, -0.30], /* Kolam Fairway Barat-Daya dekat Simprug Golf 1 */
      [-3516, 4830, 13, 22, -0.22], /* Kolam Selatan dekat Simprug */
      [-3342, 4652, 13, 24,  0.08], /* Kolam Resor Country Club persis barat Cork&Screw */
    ];
    for (const [px, pz, rx, rz, ang] of pondSpots) {
      /* Natural stone/earth bank rim + deeper reflective tropical golf lake + dense riparian shrubs */
      const gRim = new THREE.CylinderGeometry(1, 1, 0.12, 24);
      gRim.scale(rx + 1.4, 1, rz + 1.4); gRim.rotateY(ang); gRim.translate(px, 0.132, pz);
      LMK.put(matGolfUnder, gRim, -1);
      const gP = new THREE.CylinderGeometry(1, 1, 0.16, 24);
      gP.scale(rx, 1, rz); gP.rotateY(ang); gP.translate(px, 0.150, pz);
      LMK.put(matGolfWater, gP, -1);
      const nSh = 16;
      for (let k = 0; k < nSh; k++) {
        const a = (k / nSh) * Math.PI * 2 + ang * 0.5;
        const sx = px + Math.cos(a) * (rx + 1.8), sz = pz + Math.sin(a) * (rz + 1.8);
        if (sx > -3322 || isInsideDrvRange(sx, sz)) continue;
        putBush(sx, sz, 1.85 + (k % 3) * 0.45, 1.15 + (k % 2) * 0.45, 1.75 + (k % 3) * 0.35, k, 0.20, k % 7 === 0);
      }
    }
    /* Render OSM North Lakes (w403736631 right south of ACTA Brasserie + w403736630) cleanly ABOVE w504950093 green! */
    for (const nWid of ['w403736631', 'w403736630']) {
      const rw = findRec(nWid);
      if (rw && rw.r) {
        const rgW = orient([pts2(rw.r[0])])[0];
        LMK.put(matGolfUnder, ext([scaleRing(rgW, 1.06)], 0.130, 0.168), -1);
        LMK.put(matGolfWater, ext([rgW], 0.155, 0.184), -1);
        for (let k = 0; k < rgW.length; k += Math.max(1, Math.floor(rgW.length / 12))) {
          const [bx, bz] = rgW[k];
          putBush(bx, bz, 2.2, 1.45, 2.1, k, 0.22);
        }
      }
    }
    /* Jembatan kayu golf cart melintasi kolam Country Club (-3342, 4652) */
    const fBrG = frame(-3342, 4652, 0.08);
    LMK.put(matTeakClub, box(fBrG, 0, 0, 0.26, 24.0, 0.22, 3.0), -1);
    for (const sd of [-1.35, 1.35]) LMK.put(matWhiteClean, box(fBrG, 0, sd, 0.48, 23.6, 0.68, 0.12), -1);

    /* ========================================================================
       2.5) SENAYAN GOLF DRIVING RANGE IKONIK (182 m x 46 m, BERJARING HIJAU-TOSKA!)
            Persis citra satelit Image #2 tepat di selatan The MAJ Clubhouse & timur Kali Grogol!
            Lengkap lapangan hijau-toska, ring target 50/100/150 m, paviliun 2 lantai tee-bay,
            paviliun kafe tepi range, 26 tiang jaring putih 18.5 m & jaring pengaman transparan!
       ======================================================================== */
    {
      const drX = -3398.0, drZ = 4651.0, drAng = 0.075;
      const drW = 44.0, drL = 178.0;
      const fDr = frame(drX, drZ, drAng);
      /* Landasan beton tepi & hamparan rumput sintetis biru-toska Driving Range */
      LMK.put(matCartPath,  box(fDr, 0, 0, 0.145, drW + 3.2, 0.08, drL + 3.2), -1);
      LMK.put(matRangeTeal, box(fDr, 0, 0, 0.185, drW, 0.08, drL), -1);
      /* 3 Ring target jarak (50 m, 100 m, 150 m) + garis yardage putih */
      for (const dz of [-48, 0, 48]) {
        const [tx, tz] = fDr.P(0, dz);
        LMK.put(matGolfGreen,  cyl(tx, tz, 0.23, 0.06, 8.2, 8.2, 20), -1);
        LMK.put(matWhiteClean, new THREE.TorusGeometry(8.3, 0.22, 6, 20).rotateX(Math.PI * 0.5).translate(tx, 0.28, tz), -1);
        LMK.put(matWhiteClean, cyl(tx, tz, 0.28, 3.2, 0.05, 0.04, 6), -1);
        LMK.put(matFlagRed,    box(frame(tx + 0.45, tz, drAng), 0, 0, 2.95, 0.92, 0.52, 0.05), -1);
        LMK.put(matWhiteClean, box(fDr, 0, dz - 24, 0.24, drW - 2.0, 0.03, 0.24), -1);
      }
      /* Paviliun Tee-Bay 2 Lantai Beratap Kayu-Putih di sisi Utara Driving Range (-3391, 4564) */
      LMK.put(matAndesite,  box(fDr, 0, -drL * 0.5 - 3.5, 0.16, drW + 2.0, 0.45, 11.5), -1);
      LMK.put(matDjpStone,  box(fDr, 0, -drL * 0.5 - 7.8, 0.60, drW + 1.2, 7.2, 3.2), -1);
      LMK.put(matTeakClub,  box(fDr, 0, -drL * 0.5 - 3.5, 4.10, drW + 1.6, 0.36, 10.6), -1);
      LMK.put(matWhiteClean, box(fDr, 0, -drL * 0.5 - 3.2, 7.80, drW + 3.4, 0.55, 12.8), -1);
      LMK.put(lbGlow,       box(fDr, 0, -drL * 0.5 + 1.4, 7.45, drW - 2.0, 0.18, 0.22), -1);
      LMK.put(lbGlow,       box(fDr, 0, -drL * 0.5 + 1.4, 3.92, drW - 2.0, 0.14, 0.20), -1);
      for (let du = -drW * 0.46; du <= drW * 0.46 + 0.1; du += 5.0) {
        const [px, pz] = fDr.P(du, -drL * 0.5 + 1.4);
        LMK.put(matTeakClub, cyl(px, pz, 0.60, 7.2, 0.18, 0.16, 6), -1);
      }
      /* Paviliun Lounge & Range House di sisi tenggara Driving Range (persis bangunan beratap gelap miring di kanan range Image #2!) */
      const fRngH = frame(-3359.5, 4698.0, 0.36);
      LMK.put(matAndesite,  box(fRngH, 0, 0, 0.12, 16.5, 0.55, 34.0), -1);
      LMK.put(matTeakClub,  box(fRngH, 0, 0, 0.65, 14.2, 4.6, 30.0), -1);
      LMK.put(matArtCharc,  box(fRngH, 0, 0, 5.20, 16.8, 0.85, 33.0), -1);
      LMK.put(lbGlow,       box(fRngH, -7.2, 0, 4.85, 0.20, 0.16, 28.0), -1);

      /* 26 Tiang Baja Putih Tinggi (18.5 m) & Jaring Pengaman Transparan Mengelilingi Driving Range! */
      const netH = 18.5;
      for (const sd of [-1, 1]) {
        for (let dz = -drL * 0.48; dz <= drL * 0.49; dz += drL / 8) {
          const [px, pz] = fDr.P(sd * (drW * 0.5 + 0.6), dz);
          LMK.put(matWhiteClean, cyl(px, pz, 0.18, netH, 0.24, 0.14, 6), -1);
          if (Math.abs(dz) < drL * 0.42 && Math.round(dz) % 2 === 0) {
            LMK.put(matFloodLed, box(frame(px, pz, drAng + (sd > 0 ? Math.PI : 0)), 0, 0, netH - 1.2, 0.45, 0.95, 2.4), -1);
          }
        }
        LMK.put(matRangeNet, box(fDr, sd * (drW * 0.5 + 0.6), 0, 0.4, 0.14, netH - 0.6, drL), -1);
        LMK.put(matWhiteClean, box(fDr, sd * (drW * 0.5 + 0.6), 0, netH, 0.22, 0.22, drL), -1);
      }
      for (let du = -drW * 0.45; du <= drW * 0.46; du += drW / 4) {
        const [px, pz] = fDr.P(du, drL * 0.5 + 0.6);
        LMK.put(matWhiteClean, cyl(px, pz, 0.18, netH, 0.24, 0.14, 6), -1);
      }
      LMK.put(matRangeNet,   box(fDr, 0, drL * 0.5 + 0.6, 0.4, drW + 1.2, netH - 0.6, 0.14), -1);
      LMK.put(matWhiteClean, box(fDr, 0, drL * 0.5 + 0.6, netH, drW + 1.2, 0.22, 0.22), -1);
    }

    /* ========================================================================
       2.6) JALUR KERETA GOLF BETON TERANG MELIUK (Winding Concrete Cart Paths!)
            Mengambil poliline asli OSM (w403736638 & w403736639) + jalur putar selatan!
       ======================================================================== */
    const cartPolylines = [];
    const buildCartRibbon = (pts, width = 2.6, y0 = 0.185) => {
      if (!pts || pts.length < 2) return;
      cartPolylines.push(pts);
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
        const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
        if (len < 0.8 || len > 180) continue;
        const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
        if (isInsideDrvRange(mx, mz)) continue;
        const ang = Math.atan2(dz, dx);
        LMK.put(matCartPath, box(frame(mx, mz, ang), 0, 0, y0, len + 1.2, 0.06, width), -1);
      }
    };
    const roadRecs = REC.r || [];
    for (const cid of ['w403736638', 'w403736639', 'w403736637', 'w403736644', 'w1078087925', 'w403736633']) {
      const rr = roadRecs.find(x => x.id === cid);
      if (rr && rr.p) buildCartRibbon(pts2(rr.p), cid.startsWith('w403736638') || cid.startsWith('w403736639') ? 2.7 : 2.3, 0.19);
    }
    /* Jalur cart path selatan dari Clubhouse menyeberang Kali Grogol menuju fairway Simprug (persis Image #2 bawah-kiri!) */
    buildCartRibbon([
      [-3370, 4548], [-3402, 4552], [-3436, 4595], [-3465, 4632],
      [-3492, 4668], [-3518, 4712], [-3545, 4760], [-3565, 4815],
      [-3578, 4865], [-3555, 4885], [-3515, 4865], [-3480, 4820],
      [-3465, 4755], [-3458, 4680], [-3456, 4620],
    ], 2.5, 0.19);
    /* Jalur akses masuk dari Jl. Asia Afrika menuju The MAJ Clubhouse & driving range */
    buildCartRibbon([
      [-3260, 4542], [-3298, 4542], [-3338, 4536], [-3352, 4520],
    ], 5.2, 0.19);

    /* Material sirap kayu Bali gelap & kaca restoran hangat khusus Cork&Screw + The MAJ Clubhouse */
    const matBaliRoof = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b2f28, roughness: 0.72, metalness: 0.08 }), 'baliShingle', { scale: 0.42, wetK: 0.24 });
    const matClubGlow = patch(new THREE.MeshStandardMaterial({ color: 0x3a2e22, roughness: 0.16, metalness: 0.16, emissive: 0xffc978, emissiveIntensity: 0.14 }), 'clubWarmG', sh => {
      sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(1.25, 0.86, 0.44) * (0.14 + 1.35 * smoothstep(0.05, 0.65, uNight));`);
    });

    /* ========================================================================
       2A) CORK&SCREW COUNTRY CLUB (w493602953, own:true! x:-3310.5..-3264.5, z:4663.5..4698.0)
           Arsitektur resor Bali modern: atap sirap limasan lebar, kisi kayu jati,
           dek kolam renang infinity menghadap barat ke danau golf (100% bebas jalan!),
           cabana putih, lampu taman senja & lobi masuk dari Jl. Asia Afrika!
       ======================================================================== */
    const rCork = findRec('w493602953');
    if (rCork && rCork.r) {
      const rgC = orient([pts2(rCork.r[0])])[0];
      const cxC = -3287.5, czC = 4680.8;
      /* Tubuh utama paviliun 2 lantai: plinth batu alam, ruang makan kaca hangat & atap sirap kayu Bali lebar */
      LMK.put(matAndesite,  ext([rgC], -0.15, 1.35), -1);
      LMK.put(matClubGlow,  ext([safeInset(rgC, 0.45)], 1.35, 8.2), -1);
      LMK.put(matTeakClub,  ext([scaleRing(rgC, 1.035)], 4.4, 5.05), -1);
      LMK.put(matTeakClub,  ext([scaleRing(rgC, 1.065)], 8.0, 9.15), -1);
      /* Atap limasan sirap kayu tropis Bali bertingkat + lentera puncak hangat */
      LMK.put(matBaliRoof,  polyLimasan(scaleRing(rgC, 1.08), 9.10, 3.65, 0.38, 4.2, 4), -1);
      LMK.put(matTeakClub,  ext([safeInset(rgC, 4.5)], 11.4, 12.1), -1);
      LMK.put(matBaliRoof,  polyLimasan(safeInset(rgC, 4.0), 12.05, 1.85, 0.25, 2.2, 4), -1);
      /* Deretan kisi kayu jati vertikal tropis keliling */
      for (const e of edges(rgC, 5)) {
        const nS = Math.max(4, Math.floor(e.l / 2.4));
        for (let k = 0; k <= nS; k++) LMK.put(matTeakClub, box(e.fr, (k / nS) * e.l, -0.28, 1.3, 0.16, 6.9, 0.44), -1);
      }
      /* DEK KOLAM RENANG INFINITY & CABANA RESOR (100% di SISI BARAT x=-3325..-3310.5 menghadap danau golf!) */
      const fDeck = frame(-3317.8, 4680.8, 0);
      LMK.put(matAndesite, box(fDeck, 0, 0, 0.08, 16.0, 0.28, 48.0), -1);
      LMK.put(woodLM,      box(fDeck, 0.3, 0, 0.34, 15.2, 0.24, 46.5), -1);
      LMK.put(w1Pool,      box(fDeck, -2.4, 0, 0.48, 8.8, 0.18, 34.0), -1);
      LMK.put(matAndesite, box(fDeck, -7.0, 0, 0.20, 0.55, 0.46, 35.2), -1); /* bibir infinity edge menghadap danau */
      /* 6 parasol & daybed resor putih + bar tepi kolam + lampu string senja menyala hangat */
      for (let dz = -18.5; dz <= 18.5; dz += 7.4) {
        const ux = -3312.6, uz = 4680.8 + dz;
        LMK.put(matTeakClub,   cyl(ux, uz, 0.56, 2.55, 0.06, 0.05, 6), -1);
        LMK.put(matWhiteClean, cyl(ux, uz, 2.95, 0.56, 1.85, 0.18, 10), -1);
        LMK.put(matWhiteClean, box(frame(ux - 0.6, uz, 0), 0, 0, 0.58, 1.9, 0.38, 1.05), -1);
        LMK.put(lbGlow,        new THREE.SphereGeometry(0.16, 6, 6).translate(ux, 2.84, uz), -1);
        putSeatBench(frame(ux + 0.5, uz, 0), 0, 0, 0.56, 1.85, -1);
      }
      /* Bar cabana tropis di sudut selatan dek kolam */
      const fBar = frame(-3315.5, 4700.5, 0);
      LMK.put(matTeakClub, box(fBar, 0, 0, 0.56, 6.8, 1.15, 2.6), -1);
      for (const dx of [-3.0, 3.0]) LMK.put(matTeakClub, cyl(-3315.5 + dx, 4700.5, 0.56, 3.1, 0.12, 0.12, 6), -1);
      LMK.put(matBaliRoof, box(fBar, 0, 0, 3.55, 8.2, 0.48, 4.4), -1);
      LMK.put(lbGlow,      box(fBar, 0, 0, 3.38, 6.4, 0.16, 0.18), -1);

      /* Kanopi masuk & signage elegan menghadap Jl. Asia Afrika (sisi timur x=-3264.5..-3257.5) */
      const fEntC = frame(-3261.2, 4680.8, 0);
      LMK.put(stoneLM,     box(fEntC, 0, 0, 0.10, 7.6, 0.16, 26.0), -1);
      LMK.put(matTeakClub, box(fEntC, -0.4, 0, 4.4, 6.2, 0.45, 16.0), -1);
      LMK.put(matBaliRoof, box(fEntC, -0.4, 0, 4.82, 6.8, 0.38, 16.8), -1);
      LMK.put(lbGlow,      box(fEntC, -0.4, 0, 4.24, 5.2, 0.14, 14.4), -1);
      for (const dz of [-6.8, 6.8]) LMK.put(matTeakClub, cyl(-3258.6, 4680.8 + dz, 0.24, 4.2, 0.22, 0.20, 8), -1);
      const matCorkSign = makeSign('corkScrewSign', 'CORK&SCREW', 'COUNTRY CLUB · SENAYAN GOLF', '#2b211a', '#f6eee0', '#c89b54', 1024, 224);
      putArchSign(matCorkSign, 13.5, 2.3, frame(-3263.4, 4680.8, 0), 0, 0, 8.6, Math.PI * 0.5);
      putArchSign(matCorkSign, 13.5, 2.3, frame(-3311.4, 4680.8, 0), 0, 0, 8.6, -Math.PI * 0.5);
      /* Palem resor & semak frangipani mengelilingi Cork&Screw (protMode = 2 -> 100% rendered!) */
      for (const [tx, tz, sp] of [
        [-3260, 4660, 3], [-3260, 4702, 3], [-3278, 4658, 11], [-3298, 4658, 3],
        [-3282, 4705, 11], [-3302, 4706, 3], [-3322, 4654, 3], [-3322, 4708, 3],
      ]) pushProtTree(tx, tz, sp, 1.06, 0.70);
      for (const [sx, sz] of [
        [-3260, 4668], [-3260, 4694], [-3276, 4661], [-3294, 4661], [-3276, 4701], [-3296, 4701],
      ]) putBush(sx, sz, 2.25, 1.45, 2.15, Math.round(sz), 0.24);
      void cxC; void czC;
    }

    /* ========================================================================
       2A-EXT) CORK&SCREW / PANIN TOWER EXECUTIVE VALET COURTYARD (w458184109,
               x: -3323..-3260.5, z: 4706.5..4741.0)
               Transforms bare grey parking concrete into landscaped tropical
               country-club valet court: 2 palm planter islands, 14 painted bays,
               9 parked luxury sedans, timber-glass valet booth, bollards & walkway!
       ======================================================================== */
    {
      const fVal = frame(-3292.0, 4724.0, 0);
      /* Warm dark-andesite valet court surface + granite curb border + pedestrian timber-stone link to Cork&Screw */
      LMK.put(matAndesite, box(fVal, 0, 0, 0.10, 61.5, 0.12, 33.5), -1);
      LMK.put(stoneLM,     box(frame(-3288.0, 4707.5, 0), 0, 0, 0.18, 44.0, 0.12, 3.6), -1);
      /* 2 Landscaped Tropical Planter Islands dividing the valet lanes */
      for (const [iz, pCols] of [[4716.8, [-3314, -3302, -3290, -3278]], [4731.2, [-3314, -3302, -3290, -3278]]]) {
        LMK.put(stoneLM,     box(frame(-3296.0, iz, 0), 0, 0, 0.18, 44.0, 0.34, 3.2), -1);
        LMK.put(matGolfFair, box(frame(-3296.0, iz, 0), 0, 0, 0.44, 42.8, 0.12, 2.4), -1);
        for (let k = 0; k < pCols.length; k++) {
          pushProtTree(pCols[k], iz, k % 2 === 0 ? 3 : 11, 1.04, 0.65);
          LMK.put(matArtCharc, cyl(pCols[k] + 5.5, iz, 0.46, 0.88, 0.08, 0.07, 6), -1);
          LMK.put(lbGlow,      cyl(pCols[k] + 5.5, iz, 1.30, 0.15, 0.09, 0.09, 6), -1);
        }
        for (let bx = -3316; bx <= -3276; bx += 3.8) {
          putBush(bx, iz, 1.85, 1.15, 1.65, Math.round(bx + iz), 0.48, Math.round(bx) % 19 === 0);
        }
      }
      /* 14 Crisp Painted Valet Bays + 9 Parked Luxury Sedans/SUVs */
      const carMats = [matCarObsid, matCarPearl, matCarSilv, matCarNavy, matCarObsid, matCarPearl, matCarObsid, matCarSilv, matCarNavy];
      let ci = 0;
      for (const [rz, yaw] of [[4711.6, Math.PI * 0.5], [4724.0, Math.PI * 0.5], [4736.6, -Math.PI * 0.5]]) {
        for (let bx = -3316; bx <= -3278; bx += 6.2) {
          LMK.put(matWhiteClean, box(frame(bx - 1.5, rz, 0), 0, 0, 0.21, 0.12, 0.02, 4.6), -1);
          if ((Math.round(bx + rz) % 3) !== 0 && ci < carMats.length) {
            putParkCar(bx + 1.4, rz, yaw, carMats[ci++], 0.20);
          }
        }
      }
      /* Timber-and-Glass Valet Pergola Booth & Monument Sign near East Entry (-3265.5, 4724) */
      const fBooth = frame(-3266.0, 4724.0, 0);
      LMK.put(matAndesite, box(fBooth, 0, 0, 0.18, 4.4, 0.20, 6.2), -1);
      LMK.put(matTeakClub, box(fBooth, 0, 0, 0.36, 3.2, 2.75, 4.2), -1);
      LMK.put(matClubGlow, box(fBooth, 0.3, 0, 1.15, 2.8, 1.55, 3.6), -1);
      LMK.put(matBaliRoof, box(fBooth, 0, 0, 3.10, 5.2, 0.48, 7.2), -1);
      LMK.put(lbGlow,      box(fBooth, 0, 0, 2.98, 4.0, 0.12, 5.6), -1);
      putSeatBench(frame(-3276.0, 4707.5, 0), 0, 0, 0.28, 2.4, 1);
      putSeatBench(frame(-3296.0, 4707.5, 0), 0, 0, 0.28, 2.4, 1);
      putSortBins(-3270.0, 4707.5, 0, 0.28);
    }

    /* ========================================================================
       2B) THE MAJ SENAYAN · SENAYAN NATIONAL GOLF CLUBHOUSE (w228318358, own:true!
           x:-3398.0..-3342.5, z:4490.5..4550.0) — Sebelumnya kotak abu-abu generik!
       ======================================================================== */
    const rMaj = findRec('w228318358');
    if (rMaj && rMaj.r) {
      const rgM = orient([pts2(rMaj.r[0])])[0];
      LMK.put(matAndesite,  ext([rgM], -0.15, 1.6), -1);
      LMK.put(matDjpStone,  ext([safeInset(rgM, 0.35)], 1.6, 10.6), -1);
      LMK.put(matClubGlow,  ext([safeInset(rgM, 0.25)], 2.2, 8.8), -1);
      LMK.put(matTeakClub,  ext([scaleRing(rgM, 1.03)], 5.4, 6.05), -1);
      LMK.put(matTeakClub,  ext([scaleRing(rgM, 1.055)], 10.4, 11.4), -1);
      /* Atap limasan ganda khas clubhouse golf Bali modern + monitor clerestory */
      LMK.put(matBaliRoof,  polyLimasan(scaleRing(rgM, 1.07), 11.35, 4.4, 0.40, 5.2, 4), -1);
      LMK.put(matClubGlow,  ext([safeInset(rgM, 10.5)], 14.2, 15.3), -1);
      LMK.put(matBaliRoof,  polyLimasan(safeInset(rgM, 9.8), 15.25, 1.9, 0.24, 2.8, 4), -1);
      for (const e of edges(rgM, 8)) {
        const nP = Math.max(4, Math.floor(e.l / 3.8));
        for (let k = 0; k <= nP; k++) LMK.put(matTeakClub, box(e.fr, (k / nP) * e.l, -0.32, 1.6, 0.28, 8.8, 0.56), -1);
      }
      /* Beranda golf kayu sisi barat (-x menghadap fairway) & porte-cochère sisi timur (+x) */
      LMK.put(woodLM,      box(frame(-3401.5, 4520.0, 0), 0, 0, 0.25, 7.2, 0.30, 44.0), -1);
      LMK.put(matTeakClub, box(frame(-3337.5, 4520.0, 0), 0, 0, 5.2, 10.5, 0.55, 22.0), -1);
      LMK.put(matBaliRoof, box(frame(-3337.5, 4520.0, 0), 0, 0, 5.75, 11.4, 0.55, 23.0), -1);
      LMK.put(lbGlow,      box(frame(-3337.5, 4520.0, 0), 0, 0, 5.05, 8.8, 0.14, 19.6), -1);
      for (const dz of [-9.2, 0, 9.2]) LMK.put(matDjpStone, cyl(-3333.2, 4520.0 + dz, 0.15, 5.1, 0.38, 0.34, 8), -1);
      const matMajSign = makeSign('theMajGolfSign', 'THE MAJ SENAYAN', 'SENAYAN NATIONAL GOLF CLUB', '#233529', '#f7f1e3', '#c8a048', 1024, 224);
      putArchSign(matMajSign, 16.5, 2.6, frame(-3341.2, 4520.0, 0), 0, 0, 9.8, Math.PI * 0.5);
      for (const [tx, tz, sp] of [
        [-3334, 4496, 3], [-3334, 4544, 3], [-3352, 4484, 11], [-3386, 4484, 3],
        [-3352, 4556, 11], [-3386, 4556, 3], [-3408, 4504, 3], [-3408, 4538, 3],
      ]) pushProtTree(tx, tz, sp, 1.08, 0.70);
      /* The MAJ Arrival Roundabout Planter, Monument Sign, Warm Drive Bollards & 6 Golf Carts */
      LMK.put(matAndesite, cyl(-3316.0, 4522.0, 0.14, 0.36, 5.4, 5.2, 20), -1);
      LMK.put(matGolfFair, cyl(-3316.0, 4522.0, 0.46, 0.14, 4.6, 4.6, 20), -1);
      pushProtTree(-3316.0, 4522.0, 3, 1.15, 0.60);
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        putBush(-3316.0 + Math.cos(a) * 3.1, 4522.0 + Math.sin(a) * 3.1, 1.65, 1.05, 1.55, k, 0.52, k % 3 === 0);
      }
      /* Low granite landmark wall at Senayan Golf entry (-3266, 4534) */
      LMK.put(matAndesite, box(frame(-3266.5, 4533.0, 0), 0, 0, 0.16, 1.4, 2.2, 7.6), -1);
      const matGolfGateSgn = makeSign('senGolfGateSign', 'SENAYAN GOLF CLUB', 'THE MAJ SENAYAN · JAKARTA', '#1b2e22', '#f7f1e0', '#c8a048', 1024, 200);
      putArchSign(matGolfGateSgn, 6.8, 1.35, frame(-3265.7, 4533.0, 0), 0, 0, 1.35, Math.PI * 0.5);
      /* 6 Staged Golf Carts beside Clubhouse Porte-Cochere & Cart Staging Deck */
      for (let g = 0; g < 6; g++) {
        putGolfCart(-3342.0 - (g % 2) * 3.2, 4552.0 + Math.floor(g / 2) * 3.8, g % 2 === 0 ? 0.12 : -0.08, 0.22);
      }
      for (let dx = -3328; dx <= -3268; dx += 10) {
        LMK.put(matArtCharc, cyl(dx, 4538.0, 0.18, 0.90, 0.08, 0.07, 6), -1);
        LMK.put(lbGlow,      cyl(dx, 4538.0, 1.04, 0.14, 0.09, 0.09, 6), -1);
        LMK.put(matArtCharc, cyl(dx, 4546.5, 0.18, 0.90, 0.08, 0.07, 6), -1);
        LMK.put(lbGlow,      cyl(dx, 4546.5, 1.04, 0.14, 0.09, 0.09, 6), -1);
      }
    }

    /* ========================================================================
       2B-EXT) ACTA BRASSERIE (w1516167271, own:true! x: -3350..-3328.5, z: 3661..3679)
               & PATAL SENAYAN CREEKSIDE GARDEN (persis bagian atas citra satelit Alex!)
               Contemporary tropical teak-charcoal-glass dining pavilion + outdoor
               parasol garden terrace + lakeside wooden deck + lush riparian forest!
       ======================================================================== */
    {
      const rActa = findRec('w1516167271');
      if (rActa && rActa.r) {
        const rgA = orient([pts2(rActa.r[0])])[0];
        LMK.put(matDjpStone, ext([rgA], -0.15, 1.05), -1);
        LMK.put(matClubGlow, ext([safeInset(rgA, 0.35)], 1.05, 6.2), -1);
        LMK.put(matArtCharc, ext([scaleRing(rgA, 1.04)], 6.0, 6.75), -1);
        LMK.put(matBaliRoof, polyLimasan(scaleRing(rgA, 1.12), 6.70, 2.75, 0.35, 3.2, 4), -1);
        LMK.put(lbGlow,      ext([scaleRing(rgA, 1.01)], 5.75, 5.95), -1);
        for (const e of edges(rgA, 5)) {
          const nC = Math.max(3, Math.floor(e.l / 3.2));
          for (let k = 0; k <= nC; k++) LMK.put(matTeakClub, box(e.fr, (k / nC) * e.l, -0.22, 1.0, 0.20, 5.1, 0.34), -1);
        }
        const matActaSign = makeSign('actaBrassSign', 'ACTA BRASSERIE', 'SENAYAN PARK · ALL-DAY TROPICAL DINING', '#1d2420', '#f6f0e2', '#c8a050', 1024, 210);
        putArchSign(matActaSign, 11.5, 1.9, frame(-3327.6, 3670.0, 0), 0, 0, 6.3, Math.PI * 0.5);
        putArchSign(matActaSign, 11.5, 1.9, frame(-3339.2, 3680.2, 0), 0, 0, 6.3, 0);
      }
      /* Outdoor Garden Dining Terrace (timber deck + 5 cream parasols + teak tables + warm bollards!) */
      const fTerr = frame(-3324.0, 3682.0, -0.18);
      LMK.put(matAndesite, box(fTerr, 0, 0, 0.14, 15.5, 0.24, 18.0), -1);
      LMK.put(woodLM,      box(fTerr, 0, 0, 0.36, 14.4, 0.16, 16.8), -1);
      for (const [pu, pv] of [[-4.2, -5.0], [3.2, -5.0], [-4.2, 1.2], [3.2, 1.2], [-0.5, 6.2]]) {
        const [ux, uz] = fTerr.P(pu, pv);
        LMK.put(matTeakClub,   cyl(ux, uz, 0.50, 2.45, 0.05, 0.04, 6), -1);
        LMK.put(matWhiteClean, cyl(ux, uz, 2.80, 0.52, 1.75, 0.16, 10), -1);
        LMK.put(matTeakClub,   cyl(ux, uz, 0.50, 0.74, 0.68, 0.65, 8), -1);
        LMK.put(lbGlow,        new THREE.SphereGeometry(0.14, 6, 6).translate(ux, 2.72, uz), -1);
      }
      /* Wooden Lakeside Viewing Deck overlooking North Pond w403736631 (-3312, 3765) */
      const fDkN = frame(-3326.0, 3766.0, 0.22);
      LMK.put(woodLM,      box(fDkN, 0, 0, 0.24, 12.0, 0.22, 5.2), -1);
      LMK.put(matTeakClub, box(fDkN, 0, -2.4, 0.45, 11.6, 0.85, 0.14), -1);
      putSeatBench(fDkN, -2.5, -1.6, 0.44, 2.2, 1);
      putSeatBench(fDkN,  2.5, -1.6, 0.44, 2.2, 1);
      putSortBins(-3333.5, 3762.0, 0.22, 0.20);
      /* Riparian & Forest Canopy surrounding ACTA Brasserie, w403736629 Forest & Kali Grogol North Bank */
      const actaTrees = [
        [-3362, 3656, 0], [-3375, 3672, 6], [-3360, 3688, 1], [-3344, 3696, 11],
        [-3322, 3654, 3], [-3304, 3652, 6], [-3286, 3660, 11], [-3278, 3682, 3],
        [-3378, 3714, 0], [-3366, 3740, 6], [-3356, 3770, 1], [-3352, 3798, 11],
        [-3358, 3826, 6], [-3342, 3846, 3], [-3312, 3844, 11], [-3286, 3838, 6],
        [-3276, 3802, 3], [-3274, 3754, 11], [-3276, 3712, 3],
      ];
      for (let i = 0; i < actaTrees.length; i++) {
        const [tx, tz, sp] = actaTrees[i];
        pushProtTree(tx, tz, sp, 1.06 + (i % 3) * 0.12, 0.70);
        putBush(tx + 2.4, tz - 1.8, 2.6 + (i % 3) * 0.6, 1.7 + (i % 2) * 0.5, 2.5 + (i % 3) * 0.5, i, 0.22, i % 6 === 0);
      }
    }

    /* ========================================================================
       2C) KORIDOR BOULEVARD MEWAH JL. ASIA AFRIKA (z=3640..4975), MASSIVE
           ROADSIDE BUSH WALL (SENAYAN CITY -> CORK&SCREW -> SENAYAN GOLF ->
           JL. PATAL SENAYAN) + PUBLIC STREETSCAPE & BUS STOP SHELTERS!
       ======================================================================== */
    {

      /* A) PULAU MEDIAN PAGAR TANAMAN HIJAU & PALEM DEPAN PLAZA SENAYAN (x = -3213.5, bebas Jl. Asia Afrika -3224 & Driveway -3203!) */
      for (const [zA, zB] of [[4506.0, 4590.0], [4608.0, 4628.0], [4648.0, 4716.0], [4732.0, 4770.0]]) {
        const zM = (zA + zB) * 0.5, zL = zB - zA;
        LMK.put(matAndesite, box(frame(-3213.5, zM, 0), 0, 0, 0.08, 4.4, 0.28, zL), -1);
        LMK.put(matGolfFair, box(frame(-3213.5, zM, 0), 0, 0, 0.34, 3.6, 0.14, zL - 0.8), -1);
        /* Pagar semak lebat berlapis 1.6-2.1 m + tiang bendera putih */
        for (let zs = zA + 2.2; zs <= zB - 2.2; zs += 3.6) {
          putBush(-3213.5, zs, 2.25, 1.55, 2.35, Math.round(zs), 0.42, Math.round(zs) % 21 === 0);
        }
        for (let zp = zA + 6.0; zp <= zB - 5.0; zp += 13.5) {
          const idxP = Math.floor(zp / 13.5);
          pushProtTree(-3213.5, zp, idxP % 3 === 1 ? 11 : 3, idxP % 3 === 1 ? 1.02 : 1.14, 0.80);
          if (idxP % 2 === 0) {
            LMK.put(matWhiteClean, cyl(-3211.2, zp + 4.0, 0.20, 6.2, 0.07, 0.05, 6), -1);
            LMK.put(matWhiteClean, box(frame(-3211.2, zp + 4.0, 0), 0, 0.45, 3.2, 0.08, 2.6, 0.72), -1);
          }
        }
      }

      /* B) GRANITE SIDEWALK PROMENADE (FULL LENGTH z=3888..4950) & MASSIVE 3-TIER ROADSIDE BUSH WALL! */
      LMK.put(stoneLM, box(frame(-3257.5, 4765.0, 0), 0, 0, 0.08, 5.2, 0.14, 335.0), -1);
      LMK.put(stoneLM, box(frame(-3220.5, 4845.0, 0), 0, 0, 0.08, 4.8, 0.14, 165.0), -1);
      /* Continuous granite sidewalk segments curving along Jl. Asia Afrika North (z = 3888..4600, both West & East!) */
      for (let zs = 3895; zs < 4600; zs += 22) {
        const zMid = zs + 11;
        const wx0 = asiaAfrikaWestX(zs), wx1 = asiaAfrikaWestX(zs + 22);
        const ex0 = asiaAfrikaEastX(zs), ex1 = asiaAfrikaEastX(zs + 22);
        const angW = Math.atan2(wx1 - wx0, 22), angE = Math.atan2(ex1 - ex0, 22);
        LMK.put(stoneLM, box(frame((wx0 + wx1) * 0.5 + 1.4, zMid, -angW), 0, 0, 0.08, 3.8, 0.14, 23.2), -1);
        if (Math.abs(zMid - 4253) > 20 && Math.abs(zMid - 4148) > 24) {
          LMK.put(stoneLM, box(frame((ex0 + ex1) * 0.5 - 1.0, zMid, -angE), 0, 0, 0.08, 3.8, 0.14, 23.2), -1);
        }
      }

      /* B1) MASSIVE 3-TIER ROADSIDE TROPICAL BUSH WALL — RIGHT BESIDE SENAYAN CITY (z=4756..4932) ->
             CORK&SCREW (z=4658..4742) -> FULL SENAYAN GOLF PERIMETER (z=3888..4658) -> ACTA NORTH (z=3640..3852)!
             Skips ONLY verified vehicle driveway mouths! */
      let bwIdx = 0;
      for (let z = 3642; z <= 4932; z += 4.6) {
        /* Skip exact road crossings & vehicle entrances:
           - Jl. Patal Senayan intersection (3852..3887)
           - The MAJ / Senayan Golf main entrance (4532..4566)
           - Cork&Screw entry (4668..4690) & valet/north road entry (4734..4755)
           - Senayan City main drop-off mouth (4808..4851) */
        const skipEntrance =
          (z >= 3852 && z <= 3887) ||
          (z >= 4532 && z <= 4566) ||
          (z >= 4668 && z <= 4690) ||
          (z >= 4734 && z <= 4755) ||
          (z >= 4808 && z <= 4851);
        if (skipEntrance) { bwIdx++; continue; }

        const bxEdge = asiaAfrikaWestX(z);
        const hVar = ((bwIdx * 17) % 7) / 6; // deterministic 0..1 organic variation
        const isSenayanCity = z >= 4756;
        const isGolfPerim   = z >= 3888 && z < 4658;

        if (isSenayanCity) {
          /* BESIDE SENAYAN CITY: Lush raised granite planter curb + MASSIVE 2-tier dense roadside bush wall
             sitting 100% clear of service lanes w1232203871 (-3255), w1503119101 (-3270.5) & w1043601093 (-3265.5)
             so ZERO bushes get culled by roadNear() — PLUS towering foundation bushes hugging Senayan City's East terrace! */
          if (z < 4808) {
            /* North wing beside Panin Tower & Senayan City NE (clear pocket x = -3261.8..-3265.4 + foundation x = -3277..-3281) */
            if (bwIdx % 2 === 0) LMK.put(matAndesite, box(frame(-3263.5, z, 0), 0, 0, 0.14, 4.6, 0.44, 9.2), -1);
            putBush(-3262.0, z,        3.3 + hVar * 1.0, 2.2 + hVar * 0.8, 3.8 + hVar * 0.9, bwIdx,     0.48, bwIdx % 8 === 0);
            putBush(-3265.2, z + 2.2,  3.8 + hVar * 1.1, 2.7 + hVar * 0.9, 4.2 + hVar * 1.0, bwIdx + 3, 0.44);
            putBush(-3278.5, z + 1.0,  3.6 + hVar * 1.0, 2.4 + hVar * 0.8, 4.0 + hVar * 0.9, bwIdx + 5, 0.28, bwIdx % 10 === 0);
          } else {
            /* South wing beside Senayan City SE & SCTV Tower (clear pocket x = -3258.5..-3261.4 + foundation x = -3274..-3279, skip fountain!) */
            if (bwIdx % 2 === 0) LMK.put(matAndesite, box(frame(-3259.8, z, 0), 0, 0, 0.14, 3.6, 0.44, 9.2), -1);
            putBush(-3258.8, z,        3.2 + hVar * 0.9, 2.1 + hVar * 0.8, 3.8 + hVar * 0.9, bwIdx,     0.48, bwIdx % 9 === 0);
            putBush(-3261.2, z + 2.2,  3.6 + hVar * 1.0, 2.6 + hVar * 0.9, 4.2 + hVar * 1.0, bwIdx + 2, 0.44);
            if (z < 4904) {
              putBush(-3276.0, z + 1.5, 3.5 + hVar * 1.0, 2.3 + hVar * 0.8, 3.9 + hVar * 0.9, bwIdx + 4, 0.28);
            }
          }
        } else if (isGolfPerim) {
          /* ALONG SENAYAN GOLF CLUB (770 m continuous!):
             MASSIVE 3-TIER TROPICAL BUSH WALL (2.0..4.0 m tall!) + low andesite retaining curb + 8.5 m dark golf safety netting! */
          if (bwIdx % 3 === 0) {
            LMK.put(matAndesite, box(frame(bxEdge - 1.6, z, 0), 0, 0, 0.12, 0.65, 0.62, 13.8), -1);
          }
          /* Tier 1 (curbside dense tropical hedge, 1.8-2.4m tall) */
          putBush(bxEdge - 2.3, z,       3.0 + hVar * 0.8, 1.85 + hVar * 0.65, 3.6 + hVar * 0.8, bwIdx,     0.22, bwIdx % 11 === 0);
          /* Tier 2 (MASSIVE towering mid bush wall, 2.6-3.6m tall!) */
          putBush(bxEdge - 5.0, z + 2.1, 4.1 + hVar * 1.1, 2.75 + hVar * 0.95, 4.6 + hVar * 1.1, bwIdx + 2, 0.22);
          /* Tier 3 (deep jungle thicket understory behind fence, 3.1-4.2m tall!) */
          if (bwIdx % 2 === 0) {
            putBush(bxEdge - 8.2, z - 1.5, 4.8 + hVar * 1.2, 3.25 + hVar * 0.95, 5.2 + hVar * 1.2, bwIdx + 5, 0.20);
          }
          /* Dark Golf Perimeter Safety Netting (8.5 m tall slender charcoal stanchions + translucent mesh) */
          if (bwIdx % 4 === 0 && z <= 4645) {
            LMK.put(matArtCharc,     cyl(bxEdge - 3.8, z, 0.14, 8.6, 0.11, 0.08, 6), -1);
            LMK.put(matGolfPerimNet, box(frame(bxEdge - 3.8, z + 9.2, 0), 0, 0, 0.8, 0.10, 7.8, 18.4), -1);
          }
        } else {
          /* Cork&Screw frontage & ACTA North roadside edge: lush 2-tier roadside bush wall! */
          putBush(bxEdge - 2.2, z,       2.9 + hVar * 0.8, 1.85 + hVar * 0.65, 3.4 + hVar * 0.9, bwIdx,     0.22, bwIdx % 8 === 0);
          putBush(bxEdge - 4.8, z + 2.0, 3.6 + hVar * 1.0, 2.45 + hVar * 0.85, 4.0 + hVar * 1.0, bwIdx + 4, 0.22);
        }
        bwIdx++;
      }

      /* B2) JL. PATAL SENAYAN MASSIVE ROADSIDE BUSH WALL (BOTH SIDES x=-3546..-3272, skipping Kali Grogol bridge -3398..-3372!) */
      for (let x = -3546, k = 0; x <= -3274; x += 5.4, k++) {
        if (x > -3400 && x < -3370) continue; // Kali Grogol bridge span
        const tP = (x + 3550) / 278;
        const zSouth = 3889.0 - tP * 7.5; // south edge hugging Senayan Golf North fence
        const zNorth = 3864.5 - tP * 8.5; // north edge hugging ACTA park (east of kampung x > -3400)
        const hV = ((k * 13) % 5) / 4;
        putBush(x, zSouth + 2.2, 3.3 + hV * 1.0, 2.1 + hV * 0.8, 3.0 + hV * 0.8, k,     0.22, k % 10 === 0);
        putBush(x, zSouth + 5.2, 4.2 + hV * 1.1, 2.8 + hV * 0.9, 3.8 + hV * 1.0, k + 3, 0.20);
        if (k % 3 === 0) pushProtTree(x, zSouth + 4.4, k % 2 === 0 ? 6 : 11, 1.12, 0.75);
        if (x > -3370) {
          putBush(x, zNorth - 2.6, 3.1 + hV * 0.9, 2.0 + hV * 0.7, 2.9 + hV * 0.8, k + 2, 0.22);
          if (k % 3 === 1) pushProtTree(x, zNorth - 5.2, 3, 1.08, 0.75);
        }
      }
      /* Kali Grogol stone bridge parapets on Jl. Patal Senayan (-3396..-3374) */
      for (const zb of [3866.8, 3878.2]) {
        LMK.put(matAndesite, box(frame(-3385.0, zb, 0), 0, 0, 0.16, 22.0, 1.05, 0.45), -1);
        LMK.put(matWhiteClean, box(frame(-3385.0, zb, 0), 0, 0, 1.20, 22.2, 0.14, 0.56), -1);
      }

      /* B3) JL. ASIA AFRIKA EAST SIDE LUSH HEDGE BORDER (z = 3905..4950, GBK Madya -> Fairmont -> Plaza Senayan -> STC!) */
      for (let z = 3905, k = 0; z <= 4948; z += 5.5, k++) {
        const skipE =
          (z > 4118 && z < 4174) || // Jl. Pintu Satu Senayan
          (z > 4226 && z < 4282) || // Fairmont main porte-cochere
          (z > 4458 && z < 4504) || // Plaza Senayan North entry
          (z > 4590 && z < 4646) || // Plaza Senayan Main entry
          (z > 4716 && z < 4736) || // Sentral Senayan III entry
          (z > 4868 && z < 4898);   // STC Senayan entry
        if (skipE) continue;
        const ex = asiaAfrikaEastX(z) + 1.8;
        putBush(ex, z, 2.3 + (k % 3) * 0.45, 1.35 + (k % 2) * 0.45, 2.6 + (k % 3) * 0.4, k, 0.22, k % 12 === 0);
      }

      /* B4) 3 MODERN JAKARTA GLASS-AND-STEEL BUS STOP SHELTERS + PUBLIC WAYFINDING TOTEMS + CORNER PLAZA! */
      putBusShelter(-3257.4, 4878.0,  Math.PI * 0.5, 'busSency',   'SENAYAN CITY · JL. ASIA AFRIKA');
      putBusShelter(-3219.8, 4688.0, -Math.PI * 0.5, 'busPlazaS',  'PLAZA SENAYAN · SENTRAL SENAYAN');
      putBusShelter(-3260.2, 4385.0,  Math.PI * 0.5, 'busSenGolf', 'SENAYAN GOLF · FAIRMONT');
      /* Illuminated Jakarta City Wayfinding Totems + Dual Sorting Bins at Key Pedestrian Crossings */
      for (const [tx, tz, yaw] of [
        [-3257.2, 4838.0, Math.PI * 0.5], [-3256.8, 4663.0, Math.PI * 0.5],
        [-3256.5, 4526.0, Math.PI * 0.5], [-3264.5, 4240.0, Math.PI * 0.5],
        [-3267.5, 3896.0, Math.PI * 0.25], [-3220.4, 4784.0, -Math.PI * 0.5],
      ]) {
        putWayfindingTotem(tx, tz, yaw);
        putSortBins(tx, tz + 2.8, yaw, 0.20);
      }
      /* Patal Senayan x Jl. Asia Afrika Corner Pocket Plaza Landmark Wall (-3272, 3896) */
      LMK.put(stoneLM,     box(frame(-3271.5, 3896.5, -0.35), 0, 0, 0.14, 9.5, 0.22, 6.5), -1);
      LMK.put(matAndesite, box(frame(-3273.5, 3898.0, -0.35), 0, 0, 0.34, 6.8, 1.85, 0.95), -1);
      const matPatalSgn = makeSign('patalCornerSign', 'SENAYAN · ASIA AFRIKA', 'SENAYAN GOLF & GBK PRECINCT', '#182b24', '#f7f1e0', '#d4a644', 1024, 196);
      putArchSign(matPatalSgn, 6.2, 1.15, frame(-3273.0, 3897.2, -0.35), 0, 0, 1.32, 0);
      putSeatBench(frame(-3269.5, 3895.0, -0.35), 0, 0, 0.34, 2.4, 1);

      /* 3 Zebra Cross & Pulau Median Penyeberangan Utama (Plaza Senayan <-> Cork&Screw & Senayan City <-> STC/Plaza Senayan) */
      for (const [zc, medX] of [[4668.0, -3235.0], [4784.0, -3234.8], [4834.0, -3238.5]]) {
        for (let sx = medX - 11.5; sx <= medX + 11.5; sx += 3.0) {
          if (Math.abs(sx - medX) < 1.8) continue;
          LMK.put(matWhiteClean, box(frame(sx, zc, 0), 0, 0, 0.155, 2.0, 0.03, 4.4), -1);
        }
        LMK.put(matAndesite, box(frame(medX, zc, 0), 0, 0, 0.14, 2.2, 0.22, 9.6), -1);
        for (const dz of [-3.8, 3.8]) {
          LMK.put(matArtCharc, cyl(medX, zc + dz, 0.34, 0.92, 0.12, 0.10, 6), -1);
          LMK.put(lbGlow,      cyl(medX, zc + dz, 1.18, 0.14, 0.13, 0.13, 6), -1);
        }
      }
      /* Raised Granite Planter & Trimmed Green Hedge along Jl. Asia Afrika Central Median (z = 4560..4925, skipping crosswalks!) */
      for (const [za, zb, mx] of [[4560, 4656, -3235.0], [4678, 4772, -3235.0], [4795, 4822, -3236.5], [4846, 4922, -3239.2]]) {
        const zm = (za + zb) * 0.5, zl = zb - za;
        LMK.put(matAndesite, box(frame(mx, zm, 0), 0, 0, 0.14, 2.1, 0.30, zl), -1);
        LMK.put(matGolfFair, box(frame(mx, zm, 0), 0, 0, 0.40, 1.5, 0.10, zl - 1.0), -1);
        for (let z = za + 2.5; z <= zb - 2.5; z += 4.2) {
          putBush(mx, z, 1.65, 0.92, 2.25, Math.round(z), 0.46, Math.round(z) % 25 === 0);
        }
      }
      /* Deretan pohon terproteksi, bangku, tempat sampah & bollard hangat sepanjang Jl. Asia Afrika (z = 4505..4955) */
      const blvdSpecies = [3, 11, 3, 0, 3, 11, 6, 3];
      let bi = 0;
      for (let z = 4508; z <= 4952; z += 15) {
        const sp = blvdSpecies[bi % blvdSpecies.length];
        const skipW = (z > 4808 && z < 4852) || (z > 4668 && z < 4694) || (z > 4736 && z < 4760);
        if (!skipW) {
          const wx = z > 4820 ? -3259.5 : -3256.5;
          pushProtTree(wx, z, sp, sp === 3 ? 1.12 : 1.02, 0.85);
          LMK.put(matAndesite, box(frame(wx, z, 0), 0, 0, 0.18, 2.2, 0.30, 2.2), -1);
          LMK.put(matArtCharc, cyl(wx + 2.1, z - 4.5, 0.18, 0.95, 0.10, 0.09, 6), -1);
          LMK.put(lbGlow,      cyl(wx + 2.1, z - 4.5, 1.08, 0.15, 0.11, 0.11, 6), -1);
          if (bi % 2 === 0 && z >= 4580 && Math.abs(z - 4878) > 10) putSeatBench(frame(wx + 1.0, z + 4.5, Math.PI * 0.5), 0, 0, 0.22, 2.2, 1);
          if (bi % 4 === 1 && z >= 4600) putSortBins(wx + 1.2, z - 2.0, Math.PI * 0.5, 0.22);
        }
        if (z >= 4778 && z <= 4950 && Math.abs(z - 4882) > 12) {
          pushProtTree(-3220.2, z, bi % 2 === 0 ? 3 : 11, 1.04, 0.85);
        }
        bi++;
      }

      /* C) JALAN SAMPING SENAYAN CITY (KORIDOR SELATAN DUAL-CARRIAGEWAY w116831390 [z=4934..4949] & w566697283 [z=4964..4968.5] — 1:1 JALAN KIRI PHOTO #2!):
            - Pulau Median Hijau Tengah lebar (z = 4951..4959, mengikuti sudut ruas jalan asli!) penuh Palem Raja tinggi, semak tropis, & lampu bulevar keemasan!
            - Trotoar & pohon rindang kedua sisi luar (utara z = 4931..4937 & selatan z = 4976 depan Binus/Moestopo), plus koridor Utara z=4743 & Barat x=-3456! */
      {
        /* 1) Pulau Median Tengah Hijau persis di antara jalur utara (w116831390) & jalur selatan (w566697283) — 1:1 Photo #2 kiri! */
        const mS0 = [-3468.0, 4951.5], mS1 = [-3286.0, 4958.2];
        const mDx = mS1[0] - mS0[0], mDz = mS1[1] - mS0[1];
        const mLen = Math.hypot(mDx, mDz), mAng = Math.atan2(mDz, mDx);
        const fMedS = frame((mS0[0] + mS1[0]) * 0.5, (mS0[1] + mS1[1]) * 0.5, mAng);
        LMK.put(matAndesite, box(fMedS, 0, 0, 0.06, mLen - 6.0, 0.24, 9.2), -1);
        LMK.put(matGolfFair, box(fMedS, 0, 0, 0.26, mLen - 7.4, 0.14, 7.8), -1);
        LMK.put(matAndesite, cyl(...fMedS.P(-(mLen * 0.5 - 3.0), 0), 0.06, 0.24, 4.6, 4.6, 12), -1);
        LMK.put(matAndesite, cyl(...fMedS.P( (mLen * 0.5 - 3.0), 0), 0.06, 0.24, 4.6, 4.6, 12), -1);
        /* Barisan Palem Raja tinggi, Ketapang Kencana, semak lebat, & lampu bulevar lengan ganda sepanjang median! */
        for (let k = 0; k <= 12; k++) {
          const du = -(mLen * 0.5 - 8.0) + (k / 12) * (mLen - 16.0);
          const [mx, mz] = fMedS.P(du, (k % 2 === 0 ? -1.4 : 1.4));
          pushProtTree(mx, mz, k % 3 === 1 ? 11 : 3, k % 3 === 1 ? 0.96 : 1.14, 0.65);
          const [sx1, sz1] = fMedS.P(du, -1.8), [sx2, sz2] = fMedS.P(du + 4.0, 1.8);
          window.__EXTRA_SHRUBS.push([sx1, 0.36, sz1, k * 1.1, 1.55, 0.98, 1.55, 0.17, 0.49, 0.18]);
          window.__EXTRA_SHRUBS.push([sx2, 0.36, sz2, k * 1.9, 1.45, 0.90, 1.45, 0.20, 0.52, 0.20]);
          if (k % 2 === 0) {
            const [lx, lz] = fMedS.P(du, 0);
            const fLs = frame(lx, lz, mAng);
            LMK.put(matArtCharc, cyl(lx, lz, 0.32, 8.2, 0.15, 0.11, 8), -1);
            LMK.put(matArtCharc, box(fLs, 0, 0, 8.42, 0.14, 0.14, 3.8), -1);
            LMK.put(lbGlow,      box(fLs, 0, -1.75, 8.32, 0.38, 0.12, 0.72), -1);
            LMK.put(lbGlow,      box(fLs, 0,  1.75, 8.32, 0.38, 0.12, 0.72), -1);
          }
        }
        /* 2) Trotoar Luar Selatan (z = 4976.5 depan Binus/Moestopo — 100% bebas w566697283 z=4968!) + Strip Utara (z = 4933) */
        LMK.put(stoneLM,     box(frame(-3368.0, 4976.5, 0), 0, 0, 0.08, 198.0, 0.16, 5.2), -1);
        LMK.put(matAndesite, box(frame(-3368.0, 4973.8, 0), 0, 0, 0.10, 198.0, 0.24, 0.65), -1);
        /* Zebra cross presisi di 2 ujung koridor selatan (hanya di badan aspal utara & selatan, tidak memotong median!) */
        for (const [xC, zNorth, zSouth] of [[-3272.0, 4949.0, 4968.2], [-3474.0, 4935.5, 4964.0]]) {
          for (const zLane of [zNorth, zSouth]) {
            for (let dz = -2.2; dz <= 2.2; dz += 1.1) {
              LMK.put(matWhiteClean, box(frame(xC, zLane + dz, 0), 0, 0, 0.155, 3.2, 0.03, 0.55), -1);
            }
          }
        }
        /* Deretan pohon rindang & palem di sisi luar Selatan (z = 4976.5) & tepi Utara (mengikuti celah aman utara w116831390) */
        for (let sx = -3460, k = 0; sx <= -3274; sx += 14.5, k++) {
          const tS = Math.max(0, Math.min(1, (sx + 3468) / 182));
          const zNorthSafe = 4928.5 + tS * 9.5; // selalu 6+ m di utara w116831390 & bebas South Valet!
          if (Math.abs(sx + 3340) > 12 && Math.abs(sx + 3396) > 16) {
            pushProtTree(sx, zNorthSafe, k % 2 === 0 ? 3 : 11, 1.02, 0.85);
            window.__EXTRA_SHRUBS.push([sx + 2.8, 0.26, zNorthSafe, k * 0.8, 1.30, 0.80, 1.30, 0.18, 0.50, 0.18]);
          }
          pushProtTree(sx - 3.5, 4976.5, k % 3 === 0 ? 3 : 11, k % 3 === 0 ? 1.10 : 0.96, 0.75);
          window.__EXTRA_SHRUBS.push([sx + 2.2, 0.34, 4976.5, k * 1.4, 1.45, 0.90, 1.40, 0.19, 0.52, 0.20]);
        }
        /* Sisi Utara jalan akses Senayan City (z = 4743.5, x = -3442..-3328) & Sisi Barat (x = -3456.5, z = 4764..4920) + dense bush hedge! */
        for (let sx = -3444, k = 0; sx <= -3328; sx += 14, k++) {
          pushProtTree(sx, 4743.5, k % 2 === 0 ? 11 : 3, 1.02, 0.75);
          putBush(sx + 3.2, 4743.2, 2.8, 1.75, 2.5, k, 0.22);
          putBush(sx - 3.2, 4743.2, 2.5, 1.55, 2.3, k + 2, 0.22);
        }
        for (let sz = 4764, k = 0; sz <= 4920; sz += 14, k++) {
          pushProtTree(-3456.5, sz, k % 2 === 0 ? 1 : 11, 1.04, 0.75);
          putBush(-3455.5, sz + 3.5, 2.8, 1.85, 2.9, k, 0.22);
          putBush(-3455.5, sz - 3.5, 2.6, 1.65, 2.7, k + 3, 0.22);
        }
      }

      /* Pohon aksen tambahan di sudut forecourt Senayan City, Plaza Senayan & Jl. Terusan Hang Lekir */
      for (const [tx, tz, sp] of [
        [-3272, 4768, 3], [-3270, 4786, 3], [-3264, 4896, 3], [-3264, 4912, 3],
        [-3278, 4908, 11], [-3286, 4922, 3], [-3302, 4922, 11],
        [-3196, 4858, 11], [-3196, 4912, 6], [-3298, 5028, 11], [-3342, 5034, 3], [-3392, 5034, 11], [-3436, 5034, 3],
      ]) pushProtTree(tx, tz, sp, 0.98, 0.75);

      /* ======================================================================
         2D) HUKUM KANOPI HIJAU REGIONAL SENAYAN (420+ POHON FISIK ANTI-TABRAKAN!)
             Persis citra satelit Image #2:
             1. Dinding pohon tropis rimbun memisahkan SEMUA 16 fairway Senayan Golf Club
             2. Barisan pohon ganda di KEDUA SISI Jl. Asia Afrika bagian utara (z=3895..4620)
             3. Hutan taman segitiga utara Fairmont / barat Baseball Stadium (w403720843/869)
             4. Rimbunan tropis membingkai Plaza Senayan, Terra Charge, Parkir Selatan,
                Sentral Senayan I/II/III & Apartemen Plaza Senayan!
         ====================================================================== */
      const golfSpecies = [0, 1, 6, 4, 11, 0, 6, 1, 4, 3];
      let gTreeCount = 0;
      const inAnyPond = (x, z) => {
        for (const [px, pz, rx, rz] of pondSpots) {
          const dx = (x - px) / (rx + 5.5), dz = (z - pz) / (rz + 5.5);
          if (dx * dx + dz * dz < 1.0) return true;
        }
        for (const wp of waterPolys) {
          if (pointInPoly(x, z, wp)) return true;
        }
        return false;
      };
      const nearAnyCart = (x, z) => {
        for (const cp of cartPolylines) {
          if (distToPolyline(x, z, cp) < 4.8) return true;
        }
        return false;
      };
      /* 1) Dinding pohon lebat pemisah antar-fairway Senayan Golf Club (Stage-1 protMode=2 -> 100% RENDERED!) */
      for (let gx = -3596; gx <= -3272; gx += 11.5) {
        for (let gz = 3896; gz <= 4878; gz += 11.5) {
          /* Hash deterministik agar organik & tidak berbaris kaku seperti grid */
          const h1 = Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453;
          const h2 = Math.sin(gx * 39.3467 + gz * 11.135) * 24634.6345;
          const f1 = h1 - Math.floor(h1), f2 = h2 - Math.floor(h2);
          const tx = gx + (f1 - 0.5) * 7.8;
          const tz = gz + (f2 - 0.5) * 7.8;
          /* Filter batas luar Senayan Golf (100% aman dari Jl. Patal Senayan / Simprug / Senayan City / Cork&Screw / Jl. Asia Afrika!) */
          if (tx > asiaAfrikaWestX(tz) - 4.5) continue;
          if (tz > 4740 && tx > -3456) continue;
          if (tz > 4700 && tx > -3328) continue;
          if (tz > 4380 && tx < -3584) continue;
          if (tz <= 4380 && tx < -3544 && tz < 3945) continue;
          if (isInsideDrvRange(tx, tz) || isInsideClubOrCork(tx, tz)) continue;
          if (tx > -3372 && tx < -3344 && tz > 4674 && tz < 4724) continue; /* Range House */
          if (distToPolyline(tx, tz, grogolPts) < 10.5) continue;
          if (inAnyPond(tx, tz) || nearAnyCart(tx, tz)) continue;
          let onFairway = false;
          for (const fp of fairwayPolys) {
            if (pointInPoly(tx, tz, fp)) { onFairway = true; break; }
          }
          if (onFairway) continue;
          const sp = golfSpecies[(gTreeCount + Math.floor(f1 * 7)) % golfSpecies.length];
          const sc = 1.04 + f2 * 0.32;
          pushProtTree(tx, tz, sp, sc, 0.70);
          if (gTreeCount % 2 === 0) {
            putBush(tx + (f1 - 0.5) * 4.2, tz + (f2 - 0.5) * 4.2, 2.5 + f1 * 1.4, 1.55 + f2 * 0.95, 2.4 + f2 * 1.3, gTreeCount, 0.20);
          }
          gTreeCount++;
        }
      }
      /* 2) Jalur kanopi Jl. Asia Afrika Utara (z=3895..4615, mengikuti kurva ruas jalan OSM asli — protMode=2 + lampu bulevar!) */
      for (let z = 3900; z <= 4612; z += 15) {
        const westX = asiaAfrikaWestX(z);
        const eastX = asiaAfrikaEastX(z);
        const spA = golfSpecies[Math.floor(z / 15) % golfSpecies.length];
        /* Sisi Barat (tepi dinding semak Senayan Golf) */
        if (Math.abs(z - 4549) > 18) {
          pushProtTree(westX - 3.6, z, spA, 1.08 + (z % 3) * 0.08, 0.75);
          LMK.put(matArtCharc, cyl(westX + 2.0, z - 4.0, 0.18, 0.92, 0.09, 0.08, 6), -1);
          LMK.put(lbGlow,      cyl(westX + 2.0, z - 4.0, 1.05, 0.14, 0.10, 0.10, 6), -1);
          if (Math.floor(z / 15) % 4 === 0 && Math.abs(z - 4385) > 12) {
            putSeatBench(frame(westX + 0.6, z + 3.5, Math.PI * 0.5), 0, 0, 0.22, 2.2, 1);
          }
        }
        /* Sisi Timur (tepi GBK / Fairmont / Sentral Senayan — skip mulut porte-cochère Fairmont & Pintu Satu!) */
        if (Math.abs(z - 4253) > 26 && Math.abs(z - 4148) > 28 && Math.abs(z - 4480) > 20) {
          pushProtTree(eastX + 1.8, z + 5, spA === 3 ? 11 : spA, 1.06, 0.75);
        }
        /* Median Palem Raja & Lampu Bulevar Lengan Ganda di tengah Jl. Asia Afrika Utara */
        const medMidX = (westX + eastX) * 0.5;
        if (z >= 3915 && z <= 4610 && Math.floor(z / 15) % 2 === 0 && Math.abs(z - 4148) > 24 && Math.abs(z - 4549) > 18) {
          pushProtTree(medMidX, z, 3, 1.12, 0.65);
        }
        if (z >= 3920 && z <= 4600 && Math.floor(z / 15) % 3 === 1 && Math.abs(z - 4148) > 24) {
          const fLm = frame(medMidX, z, 0);
          LMK.put(matArtCharc, cyl(medMidX, z, 0.18, 8.8, 0.14, 0.10, 8), -1);
          LMK.put(matArtCharc, box(fLm, 0, 0, 8.95, 3.6, 0.14, 0.14), -1);
          LMK.put(lbGlow,      box(fLm, -1.65, 0, 8.84, 0.72, 0.12, 0.36), -1);
          LMK.put(lbGlow,      box(fLm,  1.65, 0, 8.84, 0.72, 0.12, 0.36), -1);
        }
      }
      /* 3) Hutan taman segitiga utara Fairmont & barat Stadion Baseball (w403720843 + w403720869, protMode=2 + bush understory!) */
      for (let tx = -3220; tx <= -3156; tx += 12) {
        for (let tz = 3964; tz <= 4122; tz += 12) {
          if (tx > -3172 && tz > 4090) continue; /* hindari Jl. Pintu Satu Senayan */
          const jitter = ((tx * 7 + tz * 13) % 5) - 2;
          pushProtTree(tx + jitter, tz - jitter * 0.8, golfSpecies[Math.abs(tx + tz) % 6], 1.10, 0.70);
          if ((Math.abs(tx + tz) % 3) === 0) {
            putBush(tx + jitter + 2.2, tz - jitter * 0.8 + 1.8, 2.6, 1.65, 2.5, Math.abs(tx + tz), 0.22);
          }
        }
      }
      /* 4) Rimbunan hijau mengelilingi Fairmont, Plaza Senayan, Terra Charge, Parkir Selatan & Sentral Senayan I/II/III */
      const senayanGroves = [
        /* Sekitar Fairmont & Jl. Pintu Satu */
        [-3210, 4170, 1], [-3185, 4168, 6], [-3150, 4166, 11], [-3115, 4172, 4],
        [-3214, 4215, 3], [-3214, 4290, 3], [-3185, 4340, 11], [-3145, 4342, 6], [-3110, 4340, 1],
        /* Sekitar Sentral Senayan I/II & Timur Laut Terra Charge (persis top-right Image #1!) */
        [-3055, 4468, 1], [-3042, 4482, 6], [-3028, 4494, 4], [-3012, 4512, 6],
        [-3006, 4532, 1], [-3014, 4545, 11], [-3195, 4460, 6], [-3195, 4496, 11],
        /* Sekitar Parkir Selatan & Sentral Senayan III (persis bottom-right Image #1!) */
        [-3098, 4790, 6], [-3076, 4792, 1], [-3052, 4794, 4], [-3024, 4784, 6],
        [-3014, 4756, 11], [-3016, 4736, 4], [-3112, 4828, 6], [-3096, 4836, 1],
        [-3106, 4808, 11], [-3198, 4786, 3], [-3198, 4818, 3],
        /* Koridor Apartemen Plaza Senayan & Jl. Jakarta (persis kanan-tengah Image #2!) */
        [-3028, 4424, 1], [-3002, 4466, 6], [-2986, 4488, 11], [-2962, 4376, 4],
        [-2932, 4380, 6], [-2914, 4474, 1], [-2990, 4364, 11], [-3062, 4416, 6],
      ];
      for (let i = 0; i < senayanGroves.length; i++) {
        const [tx, tz, sp] = senayanGroves[i];
        pushProtTree(tx, tz, sp, 1.06, 0.70);
        putBush(tx + 1.6, tz + 1.6, 2.2, 1.35, 2.1, i, 0.22);
      }

      /* 5) GERBANG PENGECUALIAN POHON FINAL & STERILISASI KLUTER UNTUK trees-wind-bakes.js + street-furniture.js!
            Menghapus 100% pohon bawaan OSM/pekarangan yang nyasar ke dalam:
            - Driving Range Senayan (OBB miring 46 x 186 m!)
            - Semua 15 koridor rumput terbuka Golf Fairway (pohon hanya di dinding rough antar-fairway!)
            - Plaza Silang-X & Air Mancur Barat Laut Plaza Senayan (-3184..-3130, 4464..4505)
            - Lapangan Baseball GBK (w679209748) & Stadion Tenis Outdoor (r20307851)
            - Bundaran Senayan kolam & pulau taman tetes air (w119773144 + w367667398)
            - Terowongan & Kanopi Transisi MRT Sisingamangaraja (w1299042491, 326 m!)
            - Halte TransJakarta Bundaran Senayan (w1214084121) & Plaza Panin Bank / ATR-BPN! */
      const openFairways = fairwayPolys.filter((_, idx) => golfIds[idx] !== 'w475898696');
      const rBaseF = findRec('w679209748');
      const basePoly = (rBaseF && rBaseF.r) ? orient([pts2(rBaseF.r[0])])[0] : null;
      const drCos = Math.cos(0.075), drSin = Math.sin(0.075);
      const mrtTransSpine = [
        [-3158.3, 5139.8], [-3176.8, 5179.3], [-3185.8, 5204.0],
        [-3195.3, 5234.3], [-3203.8, 5269.5], [-3209.5, 5301.5],
        [-3214.3, 5337.8], [-3216.3, 5379.5], [-3216.5, 5463.0],
      ];
      /* Sterilisasi trotoar protokol Bundaran Senayan, Panin Bank Center, ATR/BPN & KemenPANRB dari motor/gerobak parkir acak! */
      (ctx.CUSTOM_STERILE_RECTS ||= []).push([-3190, -2940, 4885, 5140]);

      /* Penghijauan kurasi rapi mengelilingi trotoar luar Bundaran Senayan, Panin Bank, ATR/BPN, KemenPANRB & Jl. Sisingamangaraja! */
      const bundaranTrees = [
        /* Bingkai luar Bundaran Senayan & Jl. Jend. Sudirman (100% di trotoar terluar, bebas aspal & kanopi!) */
        [-3150, 5004, 3], [-3138, 4988, 11], [-3120, 4976, 3], [-3082, 4968, 3], [-3062, 4976, 11],
        [-3048, 4994, 3], [-3042, 5018, 11], [-3044, 5048, 6], [-3052, 5078, 11], [-3074, 5096, 3],
        [-3106, 5100, 11], [-3138, 5094, 3],
        /* Barisan palem & pohon rindang Panin Bank Center & Ratu Plaza (depan & samping) */
        [-3136, 4946, 3], [-3120, 4946, 3], [-3076, 4946, 3], [-3060, 4944, 3],
        [-3152, 4922, 11], [-3150, 4898, 6], [-3042, 4908, 11], [-3028, 4882, 6],
        /* Bingkai taman halaman depan Kementerian ATR/BPN (Jl. Sisingamangaraja No. 2) */
        [-3182, 5024, 3], [-3174, 5038, 3], [-3154, 5032, 11], [-3150, 5090, 3],
        [-3174, 5096, 3], [-3184, 5112, 11], [-3214, 5034, 6], [-3224, 5120, 1],
        /* Sudut timur KemenPANRB & Jl. Pattimura */
        [-3018, 4996, 11], [-3000, 4972, 6], [-2976, 4962, 11], [-2956, 5018, 6],
        [-2992, 5046, 11], [-3022, 5052, 3],
        /* Trotoar kiri-kanan Jl. Sisingamangaraja mengapit kanopi transisi MRT (20+ m dari sumbu kanopi -> NOL overlap!) */
        [-3136, 5152, 11], [-3152, 5192, 6], [-3164, 5232, 11], [-3176, 5274, 6], [-3186, 5318, 11], [-3192, 5368, 6],
        [-3188, 5148, 11], [-3204, 5186, 6], [-3216, 5228, 11], [-3226, 5272, 6], [-3236, 5318, 11], [-3242, 5368, 6],
      ];
      for (let i = 0; i < bundaranTrees.length; i++) {
        const [tx, tz, sp] = bundaranTrees[i];
        pushProtTree(tx, tz, sp, 1.02, 0.70);
        putBush(tx + 1.4, tz - 1.2, 1.85, 1.10, 1.80, i, 0.22);
      }

      ctx.state.SENAYAN_NO_TREE_FN = (x, z) => {
        /* Fast bbox reject untuk 97% peta Jakarta! */
        if (x < -3620 || x > -2915 || z < 3670 || z > 5478) return false;
        /* A) Bundaran Senayan kolam air mancur (w119773144) & pulau tetes air (w367667398) -> NOL pohon di air! */
        if (Math.hypot(x + 3103.5, z - 5046.0) < 22.5) return true;
        if (x > -3128 && x < -3077 && z > 5007 && z < 5070) return true;
        /* B) Kanopi & Terowongan Transisi MRT Sisingamangaraja (w1299042491) */
        if (z > 5120 && z < 5476 && x > -3240 && x < -3140 && distToPolyline(x, z, mrtTransSpine) < 11.5) return true;
        /* C) Halte TransJakarta Bundaran Senayan (w1214084121), MRT Senayan Portals & Plaza ATR/BPN / Panin Bank */
        if (x > -2996 && x < -2916 && z > 4872 && z < 4940 && Math.sqrt(distToSegSq(x, z, -2986, 4927, -2927, 4885)) < 12.5) return true;
        if (Math.hypot(x + 3044, z - 4950.5) < 10.5 || Math.hypot(x + 2976, z - 4944) < 10.5) return true;
        if (Math.hypot(x + 3162.5, z - 5062.0) < 15.5) return true;
        if (x > -3144 && x < -3048 && z > 4892 && z < 4943) return true;
        /* D) Driving Range OBB + Tee-Bay Pavilion + Range House */
        const dx = x - (-3398.0), dz = z - 4651.0;
        const lu = dx * drCos + dz * drSin, lv = -dx * drSin + dz * drCos;
        if (Math.abs(lu) < 25.5 && lv > -104.0 && lv < 94.0) return true;
        if (x > -3372 && x < -3344 && z > 4674 && z < 4724) return true;
        /* E) Plaza Silang-X & Air Mancur Terakota Barat Laut Plaza Senayan */
        if (x > -3184 && x < -3130 && z > 4464 && z < 4505) return true;
        /* F) Stadion Tenis Outdoor GBK (r20307851) & Lapangan Baseball (w679209748) */
        if (x > -3135 && x < -3060 && z > 3907 && z < 3982) return true;
        if (basePoly && x > -3098 && x < -2960 && z > 3998 && z < 4142 && pointInPoly(x, z, basePoly)) return true;
        /* G) Koridor rumput terbuka 15 Fairway Golf Senayan (pohon tetap rapat di dinding rough pemisah!) */
        if (x < -3252 && z > 3670 && z < 4868) {
          for (const fp of openFairways) {
            if (pointInPoly(x, z, fp)) return true;
          }
        }
        return false;
      };
    }
    venuesBuilt++;
  }

  /* ==========================================================================
     3) GRANDLUCKY SUPERSTORE SCBD (w122159954), SCBD FAIRGROUNDS (w123422055) & ÉLYSÉE (w498717449)
        -> Upgraded to full `own: true` photo-verified architecture & official logos inside
           `scbd-district-env.js` (skipped here to guarantee zero overlap/z-fighting!).
     ========================================================================== */
  venuesBuilt++;

  /* ==========================================================================
     4) DIREKTORAT JENDERAL PAJAK PUSAT / KEMENKEU (w122152308, w122152175, w498717447) & DJP PARK (w481974410)
     ========================================================================== */
  {
    const rDjp = findRec('w122152308');
    if (rDjp && rDjp.r) {
      const rg = orient([pts2(rDjp.r[0])])[0], ob = obbOf(rg), f = frame(ob.cx, ob.cz, ob.a);
      const H = rDjp.h || 94.5;
      /* Gedung Utama KPDJP (94.5 m): fasad batu travertine putih monumental + kaca biru kobalt + mahkota emas Kemenkeu! */
      LMK.put(matDjpStone,  ext([scaleRing(rg, 1.022)], 0.0, 12.0), -1);
      LMK.put(matDjpCobalt, ext([scaleRing(rg, 1.018)], 12.0, H - 3.0), -1);
      for (let y = 16.0; y < H - 4.0; y += 7.8) LMK.put(matDjpStone, ext([scaleRing(rg, 1.028)], y, y + 0.85), -1);
      for (const e of edges(rg, 12)) {
        const nP = Math.max(4, Math.floor(e.l / 6.5));
        for (let k = 0; k <= nP; k++) LMK.put(matDjpStone, box(e.fr, (k / nP) * e.l, -0.58, 12.0, 0.85, H - 14.0, 0.92), -1);
      }
      LMK.put(matDjpStone,  ext([scaleRing(rg, 1.036)], H - 3.2, H + 2.2), -1);
      LMK.put(w1Bronze,     ext([scaleRing(rg, 1.040)], H + 2.2, H + 3.0), -1);
      LMK.put(matDjpStone,  ext([scaleRing(rg, 1.030)], H + 2.4, H + 3.25), -1);
      LMK.put(matArtCharc,  ext([scaleRing(rg, 0.72)],  H + 3.2, H + 7.2), -1);
      const matDjpSign = makeSign('djpKemenkeuSign', 'DIREKTORAT JENDERAL PAJAK', 'KEMENTERIAN KEUANGAN REPUBLIK INDONESIA', '#14386e', '#ffffff', '#eab308');
      putArchSign(matDjpSign, 26.0, 3.6, f, 0,  ob.W * 0.5 + 1.45, H - 0.4, 0);
      putArchSign(matDjpSign, 26.0, 3.6, f, 0, -ob.W * 0.5 - 1.45, H - 0.4, Math.PI);
    }
    /* Sayap kantor DJP (w122152175) & menara sisi utara (w498717447) + DJP Park (w481974410) */
    for (const [id, defH] of [['w122152175', 21], ['w498717447', 105]]) {
      const r2 = findRec(id); if (!r2 || !r2.r) continue;
      const rg = orient([pts2(r2.r[0])])[0], H = r2.h || defH;
      LMK.put(matDjpStone,  ext([scaleRing(rg, 1.020)], 0.0, 8.0), -1);
      LMK.put(matDjpCobalt, ext([scaleRing(rg, 1.018)], 8.0, H - 2.0), -1);
      LMK.put(matDjpStone,  ext([scaleRing(rg, 1.032)], H - 2.2, H + 1.8), -1);
    }
    const rPark = findRec('w481974410');
    if (rPark && rPark.r) {
      const rgP = orient([pts2(rPark.r[0])])[0], obP = obbOf(rgP), fP = frame(obP.cx, obP.cz, obP.a);
      /* Plaza bundar & jalur taman di jantung DJP Park (bebas tabrakan gedung!) */
      const [px, pz] = [-1305.0, 4705.0];
      LMK.put(stoneLM,      cyl(px, pz, 0.16, 0.18, 16.5, 16.5, 24), -1);
      LMK.put(matGolfWater, cyl(px, pz, 0.30, 0.16, 8.5, 8.5, 24), -1);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const bx = px + Math.cos(a) * 13.5, bz = pz + Math.sin(a) * 13.5;
        putSeatBench(frame(bx, bz, a + Math.PI * 0.5), 0, 0, 0.34, 2.2, 1);
        window.__EXTRA_SHRUBS.push([px + Math.cos(a + 0.5) * 17.5, 0.20, pz + Math.sin(a + 0.5) * 17.5, a, 1.5, 0.95, 1.35, 0.20, 0.56, 0.22]);
      }
      void fP;
    }
    venuesBuilt++;
  }

  /* ==========================================================================
     5) APARTEMEN PLAZA SENAYAN QUARTET (TOWERS A, B, C, D!), ROOFTOP RED CLAY
        TENNIS COURTS (w1066747086 + w493611602/603), SENAYAN PARKING DECKS & OFFICES,
        ARTOTEL GELORA SENAYAN, PPK GBK & GBK ARENA
     ========================================================================== */
  {
    /* Quartet Menara Apartemen Plaza Senayan (Tower A w119773146, Tower B w228318462 104 m!, Tower C w228318461, Tower D w228318464) */
    for (const [id, defH] of [['w119773146', 91.5], ['w228318462', 104.0], ['w228318461', 92.8], ['w228318464', 70.4]]) {
      const rT = findRec(id); if (!rT || !rT.r) continue;
      const rg = orient([pts2(rT.r[0])])[0], H = rT.h || defH;
      LMK.put(w1Champ,      ext([scaleRing(rg, 1.005)], -0.15, 9.0), -1);
      LMK.put(w1SkyGlass,   ext([scaleRing(rg, 0.992)], 9.0, H - 2.0), -1);
      for (let y = 12.5; y < H - 2.0; y += 3.6) LMK.put(w1Champ, ext([scaleRing(rg, 1.012)], y, y + 0.82), -1);
      LMK.put(matArtTerra,  ext([scaleRing(rg, 1.022)], H - 2.2, H + 1.8), -1);
      LMK.put(matParterreSt, ext([scaleRing(rg, 0.94)], H + 1.5, H + 2.0), -1);
      LMK.put(w1Champ,      ext([scaleRing(rg, 0.68)],  H + 2.0, H + 5.4), -1);
    }
    /* Kolam renang & taman podium di antara menara Apartemen Plaza Senayan (-3012, 4445) */
    const fApPool = frame(-3012, 4445, 0.15);
    LMK.put(w1Champ, box(fApPool, 0, 0, 0.22, 24.0, 0.28, 15.0), -1);
    LMK.put(w1Pool,  box(fApPool, 0, 0, 0.44, 18.0, 0.14, 9.5), -1);

    /* PODIUM PARKIR & 2 LAPANGAN TENIS TANAH LIAT MERAH ATAP (w1066747086 + w493611602/603 — persis tepi Jl. Jakarta di Image #2!) */
    const rClayPod = findRec('w1066747086');
    if (rClayPod && rClayPod.r) {
      const rgC = orient([pts2(rClayPod.r[0])])[0], H = 11.5;
      LMK.put(matArtCharc, ext([safeInset(rgC, 0.45)], -0.15, H - 0.4), -1);
      for (let y = 0.0; y <= H - 1.5; y += 3.4) LMK.put(w1Champ, ext([rgC], y, y + 1.25), -1);
      LMK.put(matParterreSt, ext([safeInset(rgC, 0.35)], H - 0.5, H + 0.15), -1);
      /* 2 Lapangan Tenis Tanah Liat Terakota (w493611602 & w493611603) tepat di atas dek parkir y=11.65 m! */
      for (const tid of ['w493611602', 'w493611603']) {
        const rCt = findRec(tid); if (!rCt || !rCt.r) continue;
        const rgCt = orient([pts2(rCt.r[0])])[0], obCt = obbOf(rgCt), fCt = frame(obCt.cx, obCt.cz, obCt.a);
        LMK.put(matClayCourt, ext([rgCt], H + 0.14, H + 0.28), -1);
        /* Garis putih lapangan tenis (23.8 x 11 m), net tengah, & pagar kawat hijau keliling */
        const cL = Math.min(23.8, obCt.L - 6.0), cW = Math.min(11.0, obCt.W - 6.0);
        LMK.put(matWhiteClean, box(fCt, 0, -cW * 0.5, H + 0.31, cL, 0.03, 0.18), -1);
        LMK.put(matWhiteClean, box(fCt, 0,  cW * 0.5, H + 0.31, cL, 0.03, 0.18), -1);
        LMK.put(matWhiteClean, box(fCt, -cL * 0.5, 0, H + 0.31, 0.18, 0.03, cW), -1);
        LMK.put(matWhiteClean, box(fCt,  cL * 0.5, 0, H + 0.31, 0.18, 0.03, cW), -1);
        LMK.put(matWhiteClean, box(fCt, 0, 0, H + 0.32, 0.14, 0.96, cW + 1.4), -1);
        for (const sd of [-1, 1]) {
          LMK.put(matFenceMesh, box(fCt, 0, sd * (obCt.W * 0.46), H + 0.30, obCt.L * 0.92, 3.2, 0.12), -1);
          LMK.put(matFenceMesh, box(fCt, sd * (obCt.L * 0.46), 0, H + 0.30, 0.12, 3.2, obCt.W * 0.92), -1);
        }
      }
    }
    /* Paviliun Klub Apartemen Plaza Senayan (w1066747087, 11.5 m) dengan taman atap */
    const rClubAp = findRec('w1066747087');
    if (rClubAp && rClubAp.r) {
      const rgA = orient([pts2(rClubAp.r[0])])[0], obA = obbOf(rgA), fA = frame(obA.cx, obA.cz, obA.a);
      const H = 11.5;
      LMK.put(w1Champ,      ext([rgA], -0.15, H), -1);
      LMK.put(w1SkyGlass,   ext([scaleRing(rgA, 1.004)], 2.0, 9.2), -1);
      LMK.put(matGolfFair,  box(fA, 0, 0, H + 0.04, obA.L - 4.0, 0.22, obA.W - 4.0), -1);
      LMK.put(matTeakClub,  box(fA, 0, 0, H + 0.28, obA.L * 0.42, 0.24, obA.W * 0.55), -1);
    }

    /* GEDUNG PARKIR BERTINGKAT SENAYAN (w228318463 Senayan Square + 2 LAPANGAN TENIS TANAH LIAT ATAP persis tepi Jl. Jakarta di Image #2!,
       w1066747084 Fairmont Timur, w436509168 Pintu Satu) */
    for (const [pid, defH] of [['w228318463', 16.0], ['w1066747084', 16.0], ['w436509168', 11.5]]) {
      const rP = findRec(pid); if (!rP || !rP.r) continue;
      const rgP = orient([pts2(rP.r[0])])[0], obP = obbOf(rgP), fP = frame(obP.cx, obP.cz, obP.a);
      const H = rP.h || defH;
      LMK.put(matArtCharc,  ext([safeInset(rgP, 0.40)], -0.15, H - 0.5), -1);
      for (let y = 0.0; y <= H - 1.5; y += 3.5) {
        LMK.put(matDjpStone, ext([rgP], y, y + 1.35), -1);
      }
      if (pid === 'w228318463') {
        /* 2 LAPANGAN TENIS TANAH LIAT MERAH TERAKOTA ATAP (tepat di selatan Jl. Jakarta & tenggara Fairmont — 1:1 Image #2!) */
        LMK.put(matParterreSt, ext([safeInset(rgP, 0.60)], H - 0.5, H + 0.14), -1);
        const courtL = 32.0, courtW = 16.5;
        for (const dv of [-10.5, 10.5]) {
          LMK.put(matClayCourt,  box(fP, 0, dv, H + 0.14, courtL + 10.0, 0.18, courtW + 2.8), -1);
          /* Garis putih lapangan tenis standar (23.8 x 11 m) + net tengah */
          LMK.put(matWhiteClean, box(fP, 0, dv - 5.5, H + 0.34, 24.0, 0.03, 0.22), -1);
          LMK.put(matWhiteClean, box(fP, 0, dv + 5.5, H + 0.34, 24.0, 0.03, 0.22), -1);
          LMK.put(matWhiteClean, box(fP, -12.0, dv, H + 0.34, 0.22, 0.03, 11.2), -1);
          LMK.put(matWhiteClean, box(fP,  12.0, dv, H + 0.34, 0.22, 0.03, 11.2), -1);
          LMK.put(matWhiteClean, box(fP, 0, dv, H + 0.34, 0.16, 1.05, 12.6), -1);
        }
        /* Pagar jaring hijau keliling lapangan tenis atap + 4 tiang lampu sorot tenis */
        for (const sd of [-1, 1]) {
          LMK.put(matFenceMesh, box(fP, 0, sd * 21.8, H + 0.30, 44.0, 3.4, 0.14), -1);
          LMK.put(matFenceMesh, box(fP, sd * 22.0, 0, H + 0.30, 0.14, 3.4, 43.6), -1);
          for (const du of [-20.5, 20.5]) {
            const [lx, lz] = fP.P(du, sd * 21.5);
            LMK.put(matWhiteClean, cyl(lx, lz, H + 0.3, 8.2, 0.16, 0.12, 6), -1);
            LMK.put(matFloodLed,   box(frame(lx, lz, obP.a), 0, 0, H + 8.3, 1.6, 0.55, 0.28), -1);
          }
        }
      } else if (pid === 'w1066747084') {
        /* Gedung Parkir Timur Fairmont Jakarta: kisi horizontal travertin-kapur selaras Kajima + taman tepi atap & solar canopy! */
        LMK.put(matParterreSt, ext([safeInset(rgP, 0.85)], H - 0.6, H + 0.12), -1);
        LMK.put(matDjpStone,   box(fP, obP.L * 0.34, 0, H + 0.12, 7.6, 3.4, 7.6), -1);
        for (let u = -obP.L * 0.38; u <= obP.L * 0.24; u += 6.2) {
          LMK.put(matWhiteClean, box(fP, u, -obP.W * 0.24, H + 0.16, 0.22, 0.04, 4.6), -1);
          LMK.put(matWhiteClean, box(fP, u,  obP.W * 0.24, H + 0.16, 0.22, 0.04, 4.6), -1);
        }
        /* Strip hijau & lampu bollard di sepanjang parapet timur Fairmont East Parking */
        for (let u = -obP.L * 0.42; u <= obP.L * 0.42; u += 10.5) {
          const [sx, sz] = fP.P(u, -obP.W * 0.44);
          window.__EXTRA_SHRUBS.push([sx, H + 0.18, sz, obP.a, 1.3, 0.72, 1.2, 0.19, 0.52, 0.21]);
        }
      } else {
        /* Atap dek parkir rapi + garis parkir putih + rumah tangga/lift */
        LMK.put(matTvriSlate, ext([safeInset(rgP, 0.85)], H - 0.6, H + 0.10), -1);
        LMK.put(matDjpStone,  box(fP, obP.L * 0.34, 0, H + 0.10, 7.2, 3.2, 7.2), -1);
        for (let u = -obP.L * 0.38; u <= obP.L * 0.22; u += 6.5) {
          LMK.put(matWhiteClean, box(fP, u, -obP.W * 0.26, H + 0.14, 0.22, 0.04, 4.8), -1);
          LMK.put(matWhiteClean, box(fP, u,  obP.W * 0.26, H + 0.14, 0.22, 0.04, 4.8), -1);
        }
      }
    }

    /* GEDUNG PERKANTORAN KORIDOR JL. PINTU SATU SENAYAN (w119772913 42 m & w228318511 38.5 m — mengganti kotak generik!) */
    for (const [oid, defH] of [['w119772913', 42.0], ['w228318511', 38.5]]) {
      const rO = findRec(oid); if (!rO || !rO.r) continue;
      const rgO = orient([pts2(rO.r[0])])[0], obO = obbOf(rgO), fO = frame(obO.cx, obO.cz, obO.a);
      const H = rO.h || defH;
      LMK.put(matDjpStone, ext([rgO], -0.15, 7.5), -1);
      LMK.put(w1SkyGlass,  ext([safeInset(rgO, 0.45)], 7.5, H - 1.8), -1);
      for (let y = 10.5; y <= H - 3.0; y += 3.8) {
        LMK.put(matDjpStone, ext([rgO], y, y + 0.72), -1);
      }
      LMK.put(matDjpStone,  ext([rgO], H - 2.0, H + 1.2), -1);
      LMK.put(matArtCharc,  ext([safeInset(rgO, 1.6)], H + 0.4, H + 1.0), -1);
      LMK.put(matJccMetal,  box(fO, 0, 0, H + 1.0, obO.L * 0.36, 2.6, obO.W * 0.36), -1);
    }

    /* ARTOTEL GELORA SENAYAN (w119772921, 68 m): fasad bilah vertikal arang-terakota + portiko lengkung + logo menyala! */
    const rArt = findRec('w119772921');
    if (rArt && rArt.r) {
      const rg = orient([pts2(rArt.r[0])])[0], ob = obbOf(rg), f = frame(ob.cx, ob.cz, ob.a);
      const H = rArt.h || 68;
      LMK.put(matArtCharc, ext([scaleRing(rg, 1.022)], 0.0, 9.5), -1);
      LMK.put(w1SkyGlass,  ext([scaleRing(rg, 1.018)], 9.5, H - 2.0), -1);
      for (let y = 13.0; y < H - 2.5; y += 6.8) LMK.put(matArtTerra, ext([scaleRing(rg, 1.030)], y, y + 0.85), -1);
      for (const e of edges(rg, 10)) {
        const nF = Math.max(4, Math.floor(e.l / 5.5));
        for (let k = 0; k <= nF; k++) LMK.put(matArtCharc, box(e.fr, (k / nF) * e.l, -0.52, 9.5, 0.46, H - 11.5, 0.78), -1);
      }
      LMK.put(matArtCharc, ext([scaleRing(rg, 1.036)], H - 2.4, H + 2.6), -1);
      LMK.put(lbGlow,      ext([scaleRing(rg, 1.040)], H + 2.6, H + 3.0), -1);
      LMK.put(matArtCharc, ext([scaleRing(rg, 0.96)],  H + 2.6, H + 3.28), -1);
      const matArtSign = makeSign('artotelGbkSign', 'ARTOTEL GELORA SENAYAN', 'JAKARTA · SENAYAN', '#1f2329', '#ffffff', '#c95c3a');
      putArchSign(matArtSign, Math.min(28, ob.L * 0.45), 3.4, f, 0,  ob.W * 0.5 + 1.35, H + 0.4, 0);
      putArchSign(matArtSign, Math.min(28, ob.L * 0.45), 3.4, f, 0, -ob.W * 0.5 - 1.35, H + 0.4, Math.PI);
    }

    /* GBK ARENA (w155110240, 28 m) & PUSAT PENGELOLAAN GBK (w119772934, 42 m) */
    for (const [id, defH, title] of [['w155110240', 28, 'GBK ARENA'], ['w119772934', 42, 'PPK GELORA BUNG KARNO']]) {
      const rG = findRec(id); if (!rG || !rG.r) continue;
      const rg = orient([pts2(rG.r[0])])[0], ob = obbOf(rg), f = frame(ob.cx, ob.cz, ob.a);
      const H = rG.h || defH;
      LMK.put(matDjpStone, ext([scaleRing(rg, 1.022)], 0.0, 6.0), -1);
      LMK.put(w1SkyGlass,  ext([scaleRing(rg, 1.018)], 6.0, H - 1.8), -1);
      for (let y = 9.0; y < H - 1.5; y += 3.8) LMK.put(matJccMetal, ext([scaleRing(rg, 1.032)], y, y + 0.65), -1);
      LMK.put(matArtCharc, ext([scaleRing(rg, 1.038)], H - 1.8, H + 1.4), -1);
      const mS = makeSign('gbkBld_' + id, title, 'KOMPLEKS GELORA BUNG KARNO', '#182436', '#ffffff', '#d93829');
      putArchSign(mS, Math.min(18, ob.L * 0.48), 2.4, f, 0, ob.W * 0.5 + 1.15, H - 0.2, 0);
    }
    venuesBuilt++;
  }

  /* ==========================================================================
     6) GBK SPECIALIZED SPORTS FIELDS (BASEBALL/SOFTBALL DIAMONDS, OLYMPIC BLUE HOCKEY,
        FIFA PRACTICE PITCHES) + TOKO KOPI TUKU GBK SENAYAN!
     ========================================================================== */
  {
    /* A) 2 Lapangan Hoki Sintetis Biru Olimpiade (Lapangan Hoki A w403720905 & Hoki B w554816257) — sangat ikonik di Image 3! */
    for (const hid of ['w403720905', 'w554816257']) {
      const rH = findRec(hid); if (!rH || !rH.r) continue;
      const rg = orient([pts2(rH.r[0])])[0], ob = obbOf(rg), f = frame(ob.cx, ob.cz, ob.a);
      const pL = Math.min(92, ob.L - 6), pW = Math.min(55, ob.W - 5);
      LMK.put(matGolfFair,   box(f, 0, 0, 0.14, pL + 7.0, 0.06, pW + 7.0), -1);
      LMK.put(matHockeyBlue, box(f, 0, 0, 0.18, pL, 0.06, pW), -1);
      /* Garis lapangan hoki putih + 2 gawang + 4 menara lampu sorot LED! */
      LMK.put(matWhiteClean, box(f, 0, 0, 0.24, 0.35, 0.03, pW - 1.0), -1);
      for (const sd of [-1, 1]) {
        LMK.put(matWhiteClean, box(f, sd * (pL * 0.5 - 0.4), 0, 0.24, 0.35, 0.03, pW - 1.0), -1);
        LMK.put(matWhiteClean, box(f, sd * (pL * 0.25), 0, 0.24, 0.28, 0.03, pW - 1.0), -1);
        LMK.put(matWhiteClean, box(f, 0, sd * (pW * 0.5 - 0.4), 0.24, pL - 1.0, 0.03, 0.35), -1);
        LMK.put(matWhiteClean, box(f, sd * (pL * 0.5 - 1.2), 0, 0.24, 1.4, 2.2, 4.2), -1);
        putFloodMast(...f.P(sd * (pL * 0.5 + 3.8),  pW * 0.5 + 3.2), 20, ob.a);
        putFloodMast(...f.P(sd * (pL * 0.5 + 3.8), -pW * 0.5 - 3.2), 20, ob.a + Math.PI);
      }
    }

    /* B) 3 Lapangan Sepak Bola & Rugby FIFA Bergaris Rumput (Lapangan B w403720907, C w403720908, Rugby w502605659) */
    for (const fid2 of ['w403720907', 'w403720908', 'w502605659']) {
      const rF = findRec(fid2); if (!rF || !rF.r) continue;
      const rg = orient([pts2(rF.r[0])])[0], ob = obbOf(rg), f = frame(ob.cx, ob.cz, ob.a);
      const pL = Math.min(104, ob.L - 6), pW = Math.min(68, ob.W - 6);
      LMK.put(matPitchGrnA, box(f, 0, 0, 0.16, pL + 4, 0.06, pW + 4), -1);
      /* Pola rumput potong bergaris FIFA (striped turf!) */
      const nSt = 9, stW = pL / nSt;
      for (let s = 0; s < nSt; s += 2) {
        LMK.put(matPitchGrnB, box(f, -pL * 0.5 + (s + 0.5) * stW, 0, 0.20, stW, 0.04, pW), -1);
      }
      /* Garis tengah, lingkaran tengah, kotak penalti, & gawang putih + lampu sorot! */
      LMK.put(matWhiteClean, box(f, 0, 0, 0.24, 0.35, 0.03, pW), -1);
      LMK.put(matWhiteClean, new THREE.TorusGeometry(8.8, 0.20, 6, 24).rotateX(Math.PI * 0.5).translate(ob.cx, 0.25, ob.cz), -1);
      for (const sd of [-1, 1]) {
        LMK.put(matWhiteClean, box(f, sd * (pL * 0.5), 0, 0.24, 0.35, 0.03, pW), -1);
        LMK.put(matWhiteClean, box(f, 0, sd * (pW * 0.5), 0.24, pL, 0.03, 0.35), -1);
        LMK.put(matWhiteClean, box(f, sd * (pL * 0.5 - 14.5), 0, 0.24, 0.30, 0.03, 34.0), -1);
        LMK.put(matWhiteClean, box(f, sd * (pL * 0.5 + 1.0), 0, 0.24, 1.8, 2.5, 7.4), -1);
      }
      putFloodMast(...f.P(-pL * 0.42,  pW * 0.5 + 3.5), 22, ob.a);
      putFloodMast(...f.P( pL * 0.42, -pW * 0.5 - 3.5), 22, ob.a + Math.PI);
    }

    /* C) 4 Lapangan Baseball & Softball GBK (w679209748 utama akurat poligon 19-titik + Baseball A/B + Softball C!) */
    {
      /* Stadion Baseball Utama GBK (w679209748 — persis poligon sektor 19-titik Image #2! Tribun utama w679209750 di senayan-gbk-dpr.js!) */
      const rMain = findRec('w679209748');
      if (rMain && rMain.r) {
        const rgM = orient([pts2(rMain.r[0])])[0];
        /* Warning track tanah liat terakota mengelilingi seluruh sektor lapangan + outfield rumput hijau subur */
        LMK.put(matClayField, ext([rgM], 0.14, 0.21), -1);
        const outR = safeInset(rgM, 4.6);
        if (outR && outR.length >= 4) LMK.put(matPitchGrnB, ext([outR], 0.19, 0.25), -1);
        /* Infield skin kipas tanah liat terakota berpusat di Home Plate (-3075, 4096), menghadap ENE (-0.36 rad)! */
        const hx = -3075.0, hz = 4096.0, bAng = -0.36;
        const fBs = frame(hx, hz, bAng);
        const [ix, iz] = fBs.P(28.0, 0);
        const gInfFan = new THREE.CylinderGeometry(34.0, 34.0, 0.08, 28, 1, false, -Math.PI * 0.30, Math.PI * 0.60);
        gInfFan.rotateY(-bAng + Math.PI * 0.5);
        gInfFan.translate(hx, 0.26, hz);
        LMK.put(matClayField, gInfFan, -1);
        /* Berlian rumput dalam infield + gundukan pitcher + 4 base putih + 2 garis foul panjang ke pagar outfield! */
        const gDia = new THREE.BoxGeometry(25.0, 0.06, 25.0);
        gDia.rotateY(fBs.ry + Math.PI * 0.25);
        gDia.translate(ix, 0.295, iz);
        LMK.put(matPitchGrnA, gDia, -1);
        LMK.put(matClayField,  cyl(ix, iz, 0.31, 0.14, 2.8, 2.2, 12), -1);
        /* 4 Base putih (Home, 1B, 2B, 3B) */
        for (const [bu, bv] of [[2, 0], [27, 25], [52, 0], [27, -25]]) {
          LMK.put(matWhiteClean, box(fBs, bu, bv, 0.33, 1.35, 0.06, 1.35), -1);
        }
        /* 2 Garis foul putih (Left-Field line menuju -3048,4006 & Right-Field line menuju -2998,4135) */
        for (const [ex, ez] of [[-3052, 4005], [-2996, 4135]]) {
          const dx = ex - hx, dz = ez - hz, len = Math.hypot(dx, dz);
          LMK.put(matWhiteClean, box(frame((hx + ex) * 0.5, (hz + ez) * 0.5, Math.atan2(dz, dx)), 0, 0, 0.31, len, 0.04, 0.32), -1);
        }
        /* Menara lampu sorot sisi outfield (sisi tribun sudah dibangun di w679209750!) */
        putFloodMast(-2966, 4046, 26, 2.4);
        putFloodMast(-2976, 4118, 26, -2.5);
      }
    }
    for (const bid of ['w403720898', 'w403720899', 'w403720909']) {
      const rB = findRec(bid); if (!rB || !rB.r) continue;
      const rg = orient([pts2(rB.r[0])])[0], ob = obbOf(rg), f = frame(ob.cx, ob.cz, ob.a);
      const R = Math.min(ob.L, ob.W) * 0.40;
      const gOut = new THREE.CylinderGeometry(R, R, 0.08, 28);
      gOut.translate(ob.cx, 0.18, ob.cz);
      LMK.put(matPitchGrnB, gOut, -1);
      const infR = R * 0.44;
      const [ix, iz] = f.P(-R * 0.22, 0);
      const gInf = new THREE.CylinderGeometry(infR, infR, 0.09, 24);
      gInf.translate(ix, 0.21, iz);
      LMK.put(matClayField, gInf, -1);
      const gDia = new THREE.BoxGeometry(infR * 1.08, 0.06, infR * 1.08);
      gDia.rotateY(f.ry + Math.PI * 0.25);
      gDia.translate(ix, 0.25, iz);
      LMK.put(matPitchGrnA, gDia, -1);
      LMK.put(matClayField,  cyl(ix, iz, 0.26, 0.14, 2.6, 2.2, 12), -1);
      LMK.put(matWhiteClean, box(f, 0, -R * 0.35, 0.27, R * 1.2, 0.03, 0.30), -1);
      LMK.put(matWhiteClean, box(f, 0,  R * 0.35, 0.27, R * 1.2, 0.03, 0.30), -1);
    }

    /* D) TOKO KOPI TUKU - GBK SENAYAN (paviliun kopi kayu jati & krem ikonik dekat Pintu 5 / Hutan Kota, Image 2!) */
    {
      const fTuku = frame(-2568.0, 4052.0, 0.52);
      LMK.put(woodLM,        box(fTuku, 0, 0, 0.18, 16.5, 0.26, 12.5), -1);
      LMK.put(w1Champ,       box(fTuku, -2.2, 0, 0.44, 8.6, 3.65, 6.2), -1);
      LMK.put(w1SkyGlass,    box(fTuku,  2.15, 0, 0.95, 0.24, 2.45, 5.2), -1);
      LMK.put(matTeakClub,   box(fTuku, -2.2, 0, 4.10, 11.4, 0.34, 8.6), -1);
      LMK.put(lbGlow,        box(fTuku,  3.2, 0, 3.92, 0.22, 0.14, 7.4), -1);
      const matTukuSign = makeSign('tukuGbkSign', 'TOKO KOPI TUKU', 'GBK SENAYAN · ES KOPI SUSU TETANGGA', '#f3ede0', '#2b1e16', '#9b6b3e', 768, 224);
      putArchSign(matTukuSign, 5.8, 1.35, fTuku, 3.6, 0, 4.4, Math.PI * 0.5);
      for (const dv of [-3.2, 0, 3.2]) putSeatBench(fTuku, 4.8, dv, 0.44, 2.0, 1);
      for (const [du, dv] of [[-7.2, -5.2], [-7.2, 5.2], [7.2, -5.2], [7.2, 5.2]]) {
        const [sx, sz] = fTuku.P(du, dv);
        window.__EXTRA_SHRUBS.push([sx, 0.22, sz, 0.52, 1.25, 0.85, 1.15, 0.20, 0.55, 0.22]);
      }
    }
    venuesBuilt++;
  }

  /* ==========================================================================
     7) DPR/MPR SW TRIPLE-X GEOMETRIC PARTERRE GARDEN (X | X | X),
        TVRI BROADCAST PRODUCTION COMPLEX (w228377017), & LAPANGAN TEMBAK SENAYAN (w155110246)
     ========================================================================== */
  {
    /* A) Taman Parterre Geometris 3-Silang (X | X | X) & Lapangan Upacara SW Gedung Kura-Kura DPR RI
          Terkunci presisi pada poros belakang (-u = Barat Daya) dari sumbu seremonial sejati Gedung Nusantara (angFront = -0.7007)! */
    {
      const cxK = -3033.75, czK = 2966.75;
      const angFront = Math.atan2(-254.95, 302.25); // +u = NE (Tol Dalam Kota), -u = SW (Lapangan Upacara!)
      const fD = frame(cxK, czK, angFront);
      LMK.put(matParterreSt, box(fD, -82.0, 0, 0.14, 30.0, 0.08, 86.0), -1);
      /* 3 petak parterre diagonal X | X | X batu putih & hamparan rumput hijau rapi tepat di belakang Gedung Kura-Kura! */
      for (const dv of [-27.0, 0.0, 27.0]) {
        LMK.put(matGolfFair, box(fD, -82.0, dv, 0.22, 24.0, 0.08, 23.0), -1);
        for (const tilt of [0.78, -0.78]) {
          const gX = new THREE.BoxGeometry(28.5, 0.08, 2.2);
          gX.rotateY(fD.ry + tilt);
          const [px, pz] = fD.P(-82.0, dv);
          gX.translate(px, 0.34, pz);
          LMK.put(matParterreSt, gX, -1);
        }
        const [sx, sz] = fD.P(-82.0, dv);
        window.__EXTRA_SHRUBS.push([sx, 0.38, sz, angFront, 1.35, 0.72, 1.35, 0.22, 0.56, 0.20]);
      }
      /* Lapangan Sepak Bola & Upacara DPR RI SW (-u = -148 m) berbingkai batu putih + garis lapangan + gawang! */
      LMK.put(matParterreSt, box(fD, -148.0, 0, 0.14, 82.0, 0.08, 96.0), -1);
      LMK.put(matGolfFair,   box(fD, -148.0, 0, 0.23, 76.0, 0.08, 90.0), -1);
      for (let s = -3; s <= 3; s += 2) {
        LMK.put(matPitchGrnB, box(fD, -148.0, s * 11.2, 0.31, 75.2, 0.04, 9.8), -1);
      }
      /* Garis tengah & gawang putih Lapangan Sepak Bola DPR (persis foto udara belakang Gedung Kura-Kura!) */
      LMK.put(matWhiteClean, box(fD, -148.0, 0, 0.34, 70.0, 0.03, 0.35), -1);
      for (const sd of [-1, 1]) {
        LMK.put(matWhiteClean, box(fD, -148.0, sd * 41.5, 0.34, 70.0, 0.03, 0.35), -1);
        LMK.put(matWhiteClean, box(fD, -148.0, sd * 41.5, 0.35, 7.2, 2.4, 0.18), -1);
      }
      /* Bundaran Air Mancur Belakang DPR (-u = -212 m) */
      const [rx, rz] = fD.P(-212.0, 0);
      LMK.put(matParterreSt, cyl(rx, rz, 0.16, 0.22, 16.5, 16.5, 24), -1);
      LMK.put(matGolfFair,   cyl(rx, rz, 0.34, 0.16, 11.5, 11.5, 24), -1);
      LMK.put(matGolfWater,  cyl(rx, rz, 0.46, 0.14, 6.8,  6.8,  24), -1);
    }

    /* B) GEDUNG PUSAT PRODUKSI SIARAN TVRI (w228377017): kini dikurasi penuh `own:true` tanpa overlap di senayan-gbk-dpr.js! */

    /* C) LAPANGAN TEMBAK SENAYAN (w155110246): FIX OVERLAP JALAN!
          Dulu memakai box(fS) persegi panjang raksasa sehingga tanggul hijau menabrak & memotong Jl. Gelora!
          Kini rumput & jalur tembak diekstrusi ketat di dalam safeInset(rg, 3.2) mengikuti poligon asli OSM,
          sementara gedung paviliun w496025648 dibangun utuh di senayan-gbk-dpr.js! */
    const rTmb = findRec('w155110246');
    if (rTmb && rTmb.r) {
      const rg = orient([pts2(rTmb.r[0])])[0];
      const innerTmb = safeInset(rg, 3.2);
      LMK.put(matPitchGrnA, ext([innerTmb], 0.11, 0.16), -1);
      /* Jalur papan sasaran 25m & 50m rapi tepat di sisi utara paviliun w496025648 (100% di dalam tapak!) */
      for (const [tx, tz] of [[-3398, 3242], [-3382, 3242], [-3366, 3242], [-3350, 3242]]) {
        LMK.put(matWhiteClean, box(frame(tx, tz, 0), 0, 0, 0.18, 2.2, 1.85, 0.22), -1);
        LMK.put(matTeakClub,   box(frame(tx, tz - 1.2, 0), 0, 0, 0.16, 4.8, 2.2, 0.85), -1);
      }
    }

    /* D) LAPANGAN TENNIS MPR SENAYAN (w119772914, x:-3286..-3244, z:3251..3292):
          2 lapangan hard-court biru-hijau standar turnamen, net, bangku pemain & 4 tiang lampu! */
    const rTenM = findRec('w119772914');
    if (rTenM && rTenM.r) {
      const rgT = orient([pts2(rTenM.r[0])])[0], obT = obbOf(rgT), fTm = frame(obT.cx, obT.cz, obT.a);
      LMK.put(matPitchGrnA,  ext([safeInset(rgT, 0.8)], 0.12, 0.17), -1);
      for (const dv of [-8.8, 8.8]) {
        LMK.put(matHockeyBlue, box(fTm, 0, dv, 0.18, 23.8, 0.05, 11.2), -1);
        LMK.put(matWhiteClean, box(fTm, 0, dv, 0.24, 0.16, 0.95, 11.4), -1); /* net tengah */
        for (const sd of [-1, 1]) {
          LMK.put(matWhiteClean, box(fTm, sd * 11.8, dv, 0.23, 0.16, 0.03, 11.0), -1);
          LMK.put(matWhiteClean, box(fTm, 0, dv + sd * 5.4, 0.23, 23.6, 0.03, 0.16), -1);
        }
      }
      for (const du of [-15.5, 15.5]) {
        for (const dv of [-15.5, 15.5]) {
          const [lx, lz] = fTm.P(du, dv);
          LMK.put(matArtCharc, cyl(lx, lz, 0.16, 9.5, 0.14, 0.10, 6), -1);
          LMK.put(matFloodLed, box(frame(lx, lz, obT.a), 0, 0, 9.4, 1.2, 0.45, 0.35), -1);
        }
      }
      putSeatBench(fTm, 0, -16.8, 0.18, 3.2, 1);
      putSeatBench(fTm, 0,  16.8, 0.18, 3.2, -1);
    }
    venuesBuilt++;
  }

  window.__jakselVenuesAudit = { venuesBuilt };
}
