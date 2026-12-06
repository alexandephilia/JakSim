import * as THREE from 'three';
import { createGroundGrammar } from './ground-grammar.js';

/**
 * Koridor Jl. Letjen S. Parman, Tol Dalam Kota (Jl. Nasional 1),
 * & JPO Halte Transjakarta Tanjung Duren (w436537361).
 *
 * Seluruh koordinat diselaraskan 1:1 dengan poliline OSM aktual:
 *   dx > 0, dz > 0, slope dz/dx ~ +0.92, ang = Math.atan2(dz, dx) ~ +0.745 rad
 *   +v = (-0.678, +0.735) = sisi SW (Podomoro), -v = (+0.678, -0.735) = sisi NE (Telkom)
 *   trunk = 0.532 m, motorway = 0.572 m, busway = 0.592 m
 *   bike lane = 0.546 m, busway strip = 0.602 m, gore chevron = 0.584 m
 */
export function initSparmanCentralParkCorridor(ctx) {
  const { frame } = ctx.LK;
  const {
    LMK, archSolidPBR, box, cyl, matAndesite, matCoolGrey, matDarkCharc, matWhiteClean,
    mkGlowSignMat, scene, spbuRed, spbuYel,
  } = ctx;

  const gg = createGroundGrammar(ctx);

  const matBikeGreen = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x1e8c45, roughness: 0.72, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: -2,
  }), 'spBikeGrn', { scale: 0.35, wetK: 0.25 });

  const matBuswayRed = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xa82e28, roughness: 0.70, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: -2,
  }), 'spBusRed', { scale: 0.35, wetK: 0.25 });

  const matRoadMark = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xf4f5f0, roughness: 0.58, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: -3,
  }), 'spMarkWht', { scale: 0.25, wetK: 0.15 });

  const matTaludStone = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x5c5b57, roughness: 0.88, metalness: 0.02,
  }), 'spTalud', { scale: 0.48, wetK: 0.30 });

  const matKioskTile = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xb84634, roughness: 0.66, metalness: 0.04,
  }), 'spKioskRf', { scale: 0.32, wetK: 0.24 });

  /* Mask penghindar platform Halte Tanjung Duren (w732045051..54), bentang JPO (w436537361), & ramp crossing */
  const skipCorridorObstacle = (x, z) => {
    if (x > -3924 && x < -3898 && z > -910 && z < -886) return true; // w732045051
    if (x > -3878 && x < -3851 && z > -843 && z < -818) return true; // w732045052
    if (x > -3824 && x < -3799 && z > -872 && z < -849) return true; // w732045053
    if (x > -3818 && x < -3791 && z > -888 && z < -863) return true; // w732045054
    if (Math.hypot(x - (-3928), z - (-924)) < 11.0) return true; // w521203384 ramp crossing
    if (Math.hypot(x - (-3890), z - (-927)) < 11.0) return true; // w164123495 ramp crossing
    /* Koridor bentang JPO Tanjung Duren aktual: [-3918, -828.5] -> [-3842.5, -905.5] */
    const jx = -3842.5 - (-3918), jz = -905.5 - (-828.5), jL2 = jx * jx + jz * jz;
    const tJ = Math.max(0, Math.min(1, ((x - (-3918)) * jx + (z - (-828.5)) * jz) / jL2));
    const px = -3918 + tJ * jx, pz = -828.5 + tJ * jz;
    if (Math.hypot(x - px, z - pz) < 4.8) return true;
    return false;
  };

  /* 1) 3 Median Tol Dalam Kota Ber-Lanskap sejajar OSM (West Berm, Center Double-Rail, East Jersey) */
  const westBermPts = [
    [-4008, -996], [-3955, -948], [-3916, -912.5], [-3898, -895.5],
    [-3866, -866.5], [-3844, -844.5], [-3816, -818.5], [-3790, -794],
  ];
  const centerBermPts = [
    [-4014, -1024], [-3980, -993], [-3932, -943], [-3893, -906.5],
    [-3860, -875], [-3831, -850], [-3808, -829.5], [-3774, -798],
  ];
  const eastBermPts = [
    [-3992, -1034], [-3955, -998], [-3920, -962], [-3886, -930],
    [-3844, -890], [-3814, -862], [-3782, -832],
  ];

  gg.emitHighwayMedianBerm(westBermPts, {
    width: 2.6, yBase: 0.54, bermH: 0.26, guardrail: 'wbeam', railSide: -1,
    guild: 'toll_spire', seed: 101, skipFn: skipCorridorObstacle,
  });
  gg.emitHighwayMedianBerm(centerBermPts, {
    width: 2.0, yBase: 0.56, bermH: 0.24, guardrail: 'doubleRail',
    guild: 'toll_spire', seed: 202, skipFn: skipCorridorObstacle,
  });
  gg.emitHighwayMedianBerm(eastBermPts, {
    width: 2.6, yBase: 0.54, bermH: 0.26, guardrail: 'jersey', railSide: 1,
    guild: 'toll_spire', seed: 303, skipFn: skipCorridorObstacle,
  });

  /* 2) Jalur Sepeda Hijau (y = 0.546 m) + Garis Putus-Putus + Stensil Sepeda di Sisi Barat S. Parman */
  const bikePts = [
    [-4006.3, -960.9], [-3959.8, -920.4], [-3912.3, -878.4],
    [-3863.3, -834.4], [-3832.3, -805.9], [-3803.3, -779.4],
  ];
  for (let i = 0; i < bikePts.length - 1; i++) {
    const [x0, z0] = bikePts[i], [x1, z1] = bikePts[i + 1];
    const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz);
    const fB = frame((x0 + x1) * 0.5, (z0 + z1) * 0.5, Math.atan2(dz, dx));
    LMK.put(matBikeGreen, box(fB, 0, 0, 0.546, L + 0.2, 0.016, 1.85), -1);
    const nDash = Math.floor(L / 4.2);
    for (let k = 0; k < nDash; k++) {
      const u = -L * 0.5 + 2.0 + k * 4.2;
      LMK.put(matRoadMark, box(fB, u, -0.92, 0.549, 2.0, 0.012, 0.14), -1);
      if (k % 4 === 1) {
        LMK.put(matRoadMark, box(fB, u - 0.35, 0, 0.551, 0.42, 0.010, 0.42), -1);
        LMK.put(matRoadMark, box(fB, u + 0.35, 0, 0.551, 0.42, 0.010, 0.42), -1);
        LMK.put(matRoadMark, box(fB, u, 0, 0.551, 0.72, 0.010, 0.14), -1);
      }
    }
  }

  /* 3) Lajur Busway Merah Transjakarta (y = 0.602 m) + Separator Beton MCB di Barat (w514166622) & Timur (w1265757790) */
  const emitBuswayLane = (pts, mcbSide) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
      const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz);
      const ang = Math.atan2(dz, dx);
      const nSub = Math.max(2, Math.ceil(L / 6.0));
      for (let s = 0; s < nSub; s++) {
        const mx = x0 + dx * ((s + 0.5) / nSub), mz = z0 + dz * ((s + 0.5) / nSub);
        if (skipCorridorObstacle(mx, mz)) continue;
        const fBus = frame(mx, mz, ang);
        const sl = L / nSub + 0.12;
        LMK.put(matBuswayRed, box(fBus, 0, 0, 0.602, sl, 0.014, 3.2), -1);
        if (s % 2 === 0) {
          LMK.put(matCoolGrey, box(fBus, 0, mcbSide * 1.78, 0.60, sl * 0.85, 0.32, 0.34), -1);
          LMK.put(spbuYel,     box(fBus, 0, mcbSide * 1.78, 0.92, 0.24, 0.08, 0.36), -1);
        }
      }
    }
  };
  emitBuswayLane([[-4007.5, -981], [-3993.5, -969], [-3923, -905], [-3912.5, -895.5], [-3903.5, -887], [-3875.5, -864], [-3854, -847], [-3812.5, -808]], 1);
  emitBuswayLane([[-3934.5, -977], [-3906, -950], [-3820.5, -872.5], [-3810, -863.5]], -1);

  /* 4) Wedge Chevron Gore Off-Ramp / On-Ramp Tol Dalam Kota (y = 0.584 m) */
  for (const [gx, gz, ga] of [[-3926, -922, 0.745], [-3865, -900, 0.745]]) {
    const fG = frame(gx, gz, ga);
    for (let k = -3; k <= 3; k++) {
      const wBar = 3.2 - Math.abs(k) * 0.35;
      LMK.put(matRoadMark, box(fG, k * 2.1, 0, 0.584, 0.42, 0.012, wBar), -1);
    }
  }

  /* 5) Stensil Teks Jalan ("Jl. Letjen S. Parman" & "Jl. Nasional 1") */
  const putRoadDecal = (px, pz, ry, text, yPos) => {
    const matTxt = mkGlowSignMat(512, 96, 'rdDecal_' + text.replace(/\W/g, ''), (c, w, h) => {
      c.fillStyle = 'rgba(248, 249, 244, 0.92)';
      c.font = '800 42px "Helvetica Neue", Arial, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(text, w * 0.5, h * 0.5);
    }, 0.05);
    matTxt.transparent = true;
    matTxt.polygonOffset = true;
    matTxt.polygonOffsetFactor = -4;
    const g = new THREE.PlaneGeometry(14.0, 2.6);
    g.rotateX(-Math.PI * 0.5);
    g.rotateY(ry);
    g.translate(px, yPos, pz);
    const m = new THREE.Mesh(g, matTxt);
    m.receiveShadow = true; m.renderOrder = 3; m.userData.staticFreeze = true;
    scene.add(m);
  };
  putRoadDecal(-3932.0, -903.5, -0.745, 'Jl. Letjen S. Parman', 0.549);
  putRoadDecal(-3878.0, -855.0, -0.745, 'Jl. Letjen S. Parman', 0.549);
  putRoadDecal(-3874.0, -878.0, -0.745, 'Jl. Nasional 1', 0.586);
  putRoadDecal(-3842.0, -871.0, -0.745, 'Jl. Nasional 1', 0.586);

  /* 6) JPO Tanjung Duren (w436537361): Talud Batu Kali Sloped Ramps, Hammerhead Piers, & Papan Rambu Resmi */
  {
    const emitTaludRamp = (pts) => {
      let acc = 0, totalL = 0;
      for (let i = 0; i < pts.length - 1; i++) totalL += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      for (let i = 0; i < pts.length - 1; i++) {
        const [rx0, rz0] = pts[i], [rx1, rz1] = pts[i + 1];
        const dx = rx1 - rx0, dz = rz1 - rz0, L = Math.hypot(dx, dz);
        const ang = Math.atan2(dz, dx);
        const nSub = Math.max(3, Math.ceil(L / 4.0));
        for (let s = 0; s < nSub; s++) {
          const tMid = (acc + (s + 0.5) * (L / nSub)) / (totalL || 1);
          const px = rx0 + dx * ((s + 0.5) / nSub), pz = rz0 + dz * ((s + 0.5) / nSub);
          const yRamp = 0.55 + tMid * 4.55;
          const fR = frame(px, pz, ang);
          LMK.put(matTaludStone, box(fR, 0, 0, 0.4, L / nSub + 0.15, yRamp - 0.35, 3.4), -1);
          LMK.put(matWhiteClean, box(fR, 0, 0, yRamp, L / nSub + 0.15, 0.28, 3.5), -1);
          LMK.put(matCoolGrey,   box(fR, 0, -1.65, yRamp + 0.28, L / nSub + 0.1, 0.98, 0.10), -1);
          LMK.put(matCoolGrey,   box(fR, 0,  1.65, yRamp + 0.28, L / nSub + 0.1, 0.98, 0.10), -1);
        }
        acc += L;
      }
    };
    emitTaludRamp([[-3923.5, -791], [-3911, -808], [-3918, -828.5]]);
    emitTaludRamp([[-3855.5, -921], [-3842.5, -905.5]]);

    const jpoSpanAng = Math.atan2(-905.5 - (-828.5), -3842.5 - (-3918));
    for (const [px, pz] of [[-3906, -842], [-3887, -860], [-3865, -881], [-3846, -901]]) {
      LMK.put(matAndesite, cyl(px, pz, -0.2, 0.55, 0.72, 0.72, 12), -1);
      LMK.put(matCoolGrey, cyl(px, pz, 0.35, 5.15, 0.52, 0.48, 12), -1);
      const fCap = frame(px, pz, jpoSpanAng);
      LMK.put(matCoolGrey, box(fCap, 0, 0, 5.25, 1.35, 0.72, 4.1), -1);
    }

    const matJpoSignTJ = mkGlowSignMat(512, 128, 'jpoSignTanjungDuren', (c, w, h) => {
      c.fillStyle = '#0c5c36'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#ffffff'; c.lineWidth = 6; c.strokeRect(6, 6, w - 12, h - 12);
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '800 32px "Helvetica Neue", Arial, sans-serif';
      c.fillText('HALTE TRANSJAKARTA', w * 0.5, 42);
      c.font = '900 38px "Helvetica Neue", Arial, sans-serif';
      c.fillStyle = '#ffd54f';
      c.fillText('TANJUNG DUREN  \u2192', w * 0.5, 88);
    }, 0.24);
    const matJpoWarn = mkGlowSignMat(512, 128, 'jpoWarnBusway', (c, w, h) => {
      c.fillStyle = '#e8b923'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#181818'; c.lineWidth = 7; c.strokeRect(6, 6, w - 12, h - 12);
      c.fillStyle = '#181818'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '900 30px "Helvetica Neue", Arial, sans-serif';
      c.fillText('HATI-HATI LINTASAN', w * 0.5, 42);
      c.font = '900 36px "Helvetica Neue", Arial, sans-serif';
      c.fillText('BUS TRANSJAKARTA   4.8 m', w * 0.5, 88);
    }, 0.18);

    const mountJpoPlate = (px, pz, ry, matPlate, wP, hP, yP) => {
      const gP = new THREE.PlaneGeometry(wP, hP);
      gP.rotateY(ry);
      gP.translate(px, yP, pz);
      const mP = new THREE.Mesh(gP, matPlate);
      mP.receiveShadow = true; mP.renderOrder = 2; mP.userData.staticFreeze = true;
      scene.add(mP);
    };
    mountJpoPlate(-3904.0, -844.0, Math.atan2(-0.735, -0.678), matJpoSignTJ, 7.2, 1.8, 6.25);
    mountJpoPlate(-3902.2, -842.2, Math.atan2(0.735, 0.678),   matJpoWarn,   7.2, 1.8, 6.25);
  }

  /* 7) KM 13 / +200 Patok Tol & Overhead Exit Gantry (kaki kanan-kiri menapak di West Berm & Center Berm!) */
  {
    const fKm = frame(-3896.0, -894.0, 0.745);
    LMK.put(matAndesite,   box(fKm, 0, 0, 0.52, 0.9, 0.35, 0.5), -1);
    LMK.put(matWhiteClean, box(fKm, 0, 0, 0.85, 0.72, 1.15, 0.22), -1);
    LMK.put(spbuRed,       box(fKm, 0, 0, 1.75, 0.72, 0.32, 0.24), -1);

    const fGan = frame(-3942.0, -940.0, 0.745);
    LMK.put(matCoolGrey, cyl(...fGan.P(0, -10.5), 0.52, 6.4, 0.22, 0.18, 8), -1);
    LMK.put(matCoolGrey, cyl(...fGan.P(0,  10.5), 0.52, 6.4, 0.22, 0.18, 8), -1);
    LMK.put(matCoolGrey, box(fGan, 0, 0, 6.45, 0.42, 0.55, 21.6), -1);
    const matTollExit = mkGlowSignMat(512, 128, 'tolExitGantryCP', (c, w, h) => {
      c.fillStyle = '#0c5c36'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#ffffff'; c.lineWidth = 6; c.strokeRect(6, 6, w - 12, h - 12);
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '800 32px "Helvetica Neue", Arial, sans-serif';
      c.fillText('KELUAR / EXIT  KM 13 +200', w * 0.5, 42);
      c.font = '700 30px "Helvetica Neue", Arial, sans-serif';
      c.fillText('TANJUNG DUREN / GROGOL  \u2198', w * 0.5, 88);
    }, 0.22);
    const gEx = new THREE.PlaneGeometry(8.6, 2.15);
    gEx.rotateY(Math.atan2(-0.735, -0.678));
    gEx.translate(-3942.0, 6.55, -940.0);
    const mEx = new THREE.Mesh(gEx, matTollExit);
    mEx.receiveShadow = true; mEx.renderOrder = 2; mEx.userData.staticFreeze = true;
    scene.add(mEx);
  }

  /* 8) Kios Atap Merah Sudut Podomoro City (-3966, -914) + Lampu PJU S. Parman + Guild Tepi Ramp */
  {
    const fK = frame(-3966.0, -914.0, 0.745);
    LMK.put(matAndesite,   box(fK, 0, 0, 0.15, 4.4, 0.35, 3.8), -1);
    LMK.put(matWhiteClean, box(fK, 0, 0, 0.50, 3.6, 2.55, 3.0), -1);
    LMK.put(matDarkCharc,  box(fK, 0, -1.52, 1.35, 2.4, 1.15, 0.14), -1);
    LMK.put(matKioskTile,  box(fK, 0, 0, 3.05, 4.3, 0.45, 3.7), -1);
    LMK.put(matKioskTile,  box(fK, 0, 0, 3.50, 2.8, 0.45, 2.4), -1);
  }
  const westVergePts = [[-4009, -957], [-3963, -917], [-3916, -875], [-3867, -831], [-3836, -803]];
  gg.plantEcologicalGuild(westVergePts, {
    guild: 'ramp_shade', yTree: 0.45, yShrub: 0.48, width: 2.2, seed: 404,
    skipFn: skipCorridorObstacle, denseShrubs: true,
  });
  for (let i = 0; i < westVergePts.length; i++) {
    const [lx, lz] = westVergePts[i];
    if (skipCorridorObstacle(lx, lz)) continue;
    const fL = frame(lx, lz, 0.745);
    LMK.put(matCoolGrey, cyl(lx, lz, 0.25, 7.6, 0.14, 0.10, 8), -1);
    LMK.put(matCoolGrey, box(fL, 0, -1.1, 7.75, 0.14, 0.14, 2.2), -1);
    LMK.put(matWhiteClean, box(fL, 0, -2.0, 7.68, 0.45, 0.14, 0.85), -1);
  }
}
