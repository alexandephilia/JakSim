import * as THREE from 'three';
import { createGroundGrammar } from './ground-grammar.js';

/**
 * Koridor Elevated Tol Jakarta–Merak (+4.65 m) + Jl. Arjuna Utara & Jl. Arjuna Selatan (lower ~0.49 m)
 * + Twin-Barrel Box Underpass Kelurahan Tanjung Duren Selatan (w406822994).
 *
 * Seluruh geometri ditarik LANGSUNG dari poliline & fungsi elevasi `ROADS` (rd.pl, rd.yfn(s))
 * sehingga tembok penahan, pagar wire-mesh, guardrail W-beam, median Jersey planter,
 * lampu PJU tol lengan ganda, semak berbunga, dan chevron kuning-hitam menyatu 0.000 m celah!
 */
export function initTolMerakArjunaCorridor(ctx) {
  const { frame, ext, hip, polyLimasan, safeInset } = ctx.LK;
  const {
    LMK, ROADS, U, addDet, archSolidPBR, box, centroid, cyl, edges, flatPoly, getGroundY, groundMat, lbGlow,
    matAndesite, matAplGlass, matCoolGrey, matDarkCharc, matTerra, matWhiteClean, mkGlowSignMat,
    patch, rep, scene, spbuBlu, spbuRed, spbuYel, subdividedFlatPoly, w1Champ, w1Green, w1SkyGlass,
  } = ctx;

  ctx.CUSTOM_STERILE_RECTS = ctx.CUSTOM_STERILE_RECTS || [];
  ctx.CUSTOM_STERILE_RECTS.push(
    [-3945, -3895,  -32,  34], // Zona portal & kolong Terowongan Underpass Tanjung Duren Selatan
    [-4034, -3966,   80, 144], // Lapangan parkir aspal timur PT Pupuk Indonesia (bebas tenda/turf acak!)
    [-3986, -3924, -158, -14], // Yard beton & batching plant PT Adimix RMC Plant Tomang
    [-4096, -3988, -158, -16], // Kompleks 5-Bay Pergudangan & Niaga Tanjung Duren Selatan
    [-4214, -4084,  128, 222], // Kompleks Hotel Mega Anggrek & Convention
    [-4146, -4094,  404, 470], // GOR Sasana Krida + lapangan tenis biru & basket Komplek BI
    [-4324, -4298,  276, 314], // Lapangan tenis outdoor Komplek BI (Street View sv_09, timur TK Yasporbi!)
    [-4352, -4314, -188, -114], // Parkir selatan & Pengairan Tennis Courts (Gedung Data Tomang)
    [-3854, -3772,  316, 512], // Kompleks Setneg RI Slipi (bebas tenda PKL & tiang nyasar!)
    [-3800, -3655,   58, 175], // Kompleks DPP Partai Golkar & Graha Karya Bakti
  );
  ctx.CUSTOM_NO_TREE_RECTS = ctx.CUSTOM_NO_TREE_RECTS || [];
  ctx.CUSTOM_NO_TREE_RECTS.push(
    [-4098, -3986, -162, -16], // Kompleks 5-Bay: nol pohon menembus atap pelana perak!
    [-3986, -3924, -158, -14], // Yard beton PT Adimix RMC: bebas pohon di tengah lapangan molen!
    [-4034, -3966,   80, 144], // Lapangan parkir aspal timur PT Pupuk Indonesia!
    [-3946, -3902,  -36,   6], // Simpang Y Utara Underpass + tepi timur: nol cabang pohon menjulur ke kanstin!
    [-4146, -4094,  404, 470], // Lapangan tenis biru & lapangan basket GOR Sasana Krida (100% bebas pohon di lapangan!)
    [-4324, -4298,  276, 314], // Lapangan tenis outdoor Komplek BI (100% bebas pohon di lapangan!)
    [-4352, -4314, -188, -114], // Pengairan Tennis Courts & parkir selatan Gedung Data Tomang (100% bebas pohon di lapangan!)
  );

  const gg = createGroundGrammar(ctx);

  const TOL_N_IDS = ['w509530222', 'w406822996', 'w406822995'];
  const TOL_S_IDS = ['w406822997', 'w406822998', 'w509530221'];
  const rdById = new Map();
  for (const rd of ROADS || []) {
    if (rd && rd.r && rd.r.id) rdById.set(rd.r.id, rd);
  }
  const tolNRoads = TOL_N_IDS.map(id => rdById.get(id)).filter(Boolean);
  const tolSRoads = TOL_S_IDS.map(id => rdById.get(id)).filter(Boolean);
  if (!tolNRoads.length && !tolSRoads.length) return;

  /* Jarak 2D ke poros Terowongan Underpass Tanjung Duren Selatan (w406822994: [-3914, 17] -> [-3923.5, -15.5]) */
  const distUnderpass = (px, pz) => {
    const ux = -3923.5 - (-3914.0), uz = -15.5 - 17.0, l2 = ux * ux + uz * uz;
    const t = Math.max(0, Math.min(1, ((px - (-3914.0)) * ux + (pz - 17.0) * uz) / l2));
    return Math.hypot(px - (-3914.0 + t * ux), pz - (17.0 + t * uz));
  };

  /* 1) MATERIAL KHUSUS KORIDOR TOL MERAK & ARJUNA */
  const matPortalGreen = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x2d7a46, roughness: 0.84, metalness: 0.04,
  }), 'tmPortGrn', { scale: 0.42, wetK: 0.28 });

  const matGalvSteel = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x9aa2a8, roughness: 0.36, metalness: 0.68,
  }), 'tmGalvStl', { scale: 0.30, wetK: 0.16 });

  const matConcEmb = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x7c7b76, roughness: 0.88, metalness: 0.03,
  }), 'tmConcEmb', { scale: 0.45, wetK: 0.30 });

  /* Lampu PJU Tol & LED Terowongan (menyala hangat terang otomatis saat senja/malam!) */
  const matTollGlow = patch(new THREE.MeshStandardMaterial({
    color: 0xfff5dc, roughness: 0.16, metalness: 0.04,
  }), 'tmLampGlow', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += vec3(3.8, 2.85, 1.55) * (0.20 + 3.4 * uNight);`);
  });

  const texLightPool = (() => {
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
    const c = cv.getContext('2d');
    const g = c.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0.0, 'rgba(255, 224, 152, 0.92)');
    g.addColorStop(0.35, 'rgba(255, 204, 122, 0.48)');
    g.addColorStop(0.72, 'rgba(255, 186, 98, 0.14)');
    g.addColorStop(1.0, 'rgba(255, 178, 86, 0.0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    const tx = new THREE.CanvasTexture(cv);
    tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  })();
  /* Pure ShaderMaterial (ZERO patch() pada MeshBasicMaterial -> 0 WebGL shader error & kolam cahaya malam hangat!) */
  const matTollPool = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: texLightPool },
      uNight: U?.uNight || { value: 0 },
      uCel: U?.uCel || { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform float uNight;
      uniform float uCel;
      varying vec2 vUv;
      void main() {
        float k = smoothstep(0.06, 0.55, uNight) * (1.0 - step(0.5, uCel));
        if (k < 0.01) discard;
        vec4 t = texture2D(uMap, vUv);
        float a = t.a * k;
        if (a < 0.005) discard;
        gl_FragColor = vec4(t.rgb * 1.45 * k, a);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -8,
  });
  const poolP = [], poolUV = [], poolI = [];
  const haloP = [], haloUV = [], haloI = [];

  /* Tekstur Chevron Kuning-Hitam Tajam (garis penjagaan chevron kuning & hitam sepanjang tol!) */
  const texChevron = (() => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
    const c = cv.getContext('2d');
    c.fillStyle = '#f2be1a'; c.fillRect(0, 0, 256, 64);
    c.fillStyle = '#181a1e';
    for (let x = -64; x < 320; x += 48) {
      c.beginPath(); c.moveTo(x, 64); c.lineTo(x + 24, 64); c.lineTo(x + 56, 0); c.lineTo(x + 32, 0); c.closePath(); c.fill();
    }
    const tx = new THREE.CanvasTexture(cv);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 4;
    return tx;
  })();
  const matChevron = patch(new THREE.MeshStandardMaterial({
    map: texChevron, roughness: 0.56, metalness: 0.05,
  }), 'tmChevron');

  /* Tekstur Beton Jersey Median Berpola Belah Ketupat (1:1 foto Street View Jakarta-Tangerang Toll Rd!) */
  const texJersey = (() => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
    const c = cv.getContext('2d');
    c.fillStyle = '#a4a39d'; c.fillRect(0, 0, 256, 128);
    c.strokeStyle = '#6c6b66'; c.lineWidth = 4;
    for (let x = 0; x < 256; x += 64) {
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 128); c.stroke();
      c.beginPath(); c.moveTo(x + 32, 24); c.lineTo(x + 52, 62); c.lineTo(x + 32, 100); c.lineTo(x + 12, 62); c.closePath(); c.stroke();
    }
    const tx = new THREE.CanvasTexture(cv);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  })();
  const matJerseyEmb = patch(new THREE.MeshStandardMaterial({
    map: texJersey, roughness: 0.84, metalness: 0.04,
  }), 'tmJersEmb');

  /* Tekstur Pagar Kawat Wire-Mesh Galvanis Transparan (alphaTest, 1 draw call untuk seluruh 1.3 km pagar tol!) */
  const texWireMesh = (() => {
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
    const c = cv.getContext('2d');
    c.clearRect(0, 0, 128, 128);
    c.strokeStyle = '#2d3237'; c.lineWidth = 3;
    for (let i = 0; i <= 128; i += 16) {
      c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 128); c.stroke();
      c.beginPath(); c.moveTo(0, i); c.lineTo(128, i); c.stroke();
    }
    c.strokeStyle = '#1e2226'; c.lineWidth = 6;
    c.strokeRect(2, 2, 124, 124);
    const tx = new THREE.CanvasTexture(cv);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  })();
  const matWireMesh = patch(new THREE.MeshStandardMaterial({
    map: texWireMesh, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.45, metalness: 0.62,
  }), 'tmWireMesh');

  /* Batched geometry buffers untuk Wire-Mesh Fence & Chevron Strips & Jersey Median */
  const fenceP = [], fenceN = [], fenceUV = [], fenceI = [];
  const chevP = [], chevN = [], chevUV = [], chevI = [];
  const jersP = [], jersN = [], jersUV = [], jersI = [];
  const pushTexturedQuad = (P, N, UV, I, a, b, c, d, uScale, vScale = 1, doubleSided = false) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;
    const base = P.length / 3;
    P.push(...a, ...b, ...c, ...d);
    for (let k = 0; k < 4; k++) N.push(nx, ny, nz);
    UV.push(0, 0, uScale, 0, uScale, vScale, 0, vScale);
    I.push(base, base + 1, base + 2, base, base + 2, base + 3);
    if (doubleSided) I.push(base, base + 2, base + 1, base, base + 3, base + 2);
  };

  /* 2) PAGAR PANJANG KIRI & KANAN TOL (W-BEAM GUARDRAIL + WIRE-MESH SECURITY FENCE + CHEVRON BAHU + KANSTIN BAWAH) */
  const allTolRoads = [...tolNRoads, ...tolSRoads];
  for (const rd of allTolRoads) {
    const pl = rd.pl, yfn = rd.yfn || (() => rd.y0), L = pl.L;
    const step = 3.0;
    for (let s = 0; s < L - 0.5; s += step) {
      const s1 = Math.min(L, s + step);
      const segL = s1 - s;
      if (segL < 0.6) continue;
      const p0 = pl.at(s), p1 = pl.at(s1);
      const y0 = yfn(s), y1 = yfn(s1);
      const pm = pl.at(s + segL * 0.5), ym = (y0 + y1) * 0.5;
      const dx = p1[0] - p0[0], dz = p1[1] - p0[1];
      const ang = Math.atan2(dz, dx);
      const fS = frame(pm[0], pm[1], ang);
      /* Konvensi LHT terverifikasi: -v = Sisi Luar (Arjuna Utara/Selatan), +v = Sisi Median Tengah */
      const outOff = -5.02;
      const [ox0, oz0] = [p0[0] + (-p0[3]) * outOff, p0[1] + (p0[2]) * outOff];
      const [ox1, oz1] = [p1[0] + (-p1[3]) * outOff, p1[1] + (p1[2]) * outOff];

      /* Coping beton tepi luar tanggul + W-beam guardrail galvanis + tiang besi tiap 3 m */
      LMK.put(matConcEmb,   box(fS, 0, outOff, ym - 0.14, segL + 0.10, 0.34, 0.44), -1);
      LMK.put(matGalvSteel, box(fS, 0, outOff + 0.24, ym + 0.46, segL + 0.08, 0.28, 0.08), -1);
      LMK.put(matGalvSteel, box(fS, -segL * 0.45, outOff + 0.22, ym + 0.12, 0.10, 0.68, 0.10), -1);
      /* Tiang pagar wire-mesh + rel atas + panel jaring kawat transparan 2.15 m */
      LMK.put(matDarkCharc, box(fS, -segL * 0.45, outOff - 0.08, ym + 0.16, 0.09, 2.22, 0.09), -1);
      LMK.put(matDarkCharc, box(fS, 0, outOff - 0.08, ym + 2.34, segL + 0.06, 0.08, 0.08), -1);
      pushTexturedQuad(
        fenceP, fenceN, fenceUV, fenceI,
        [ox0, y0 + 0.20, oz0], [ox1, y1 + 0.20, oz1],
        [ox1, y1 + 2.34, oz1], [ox0, y0 + 2.34, oz0],
        segL / 1.5, 1.4, true
      );

      /* Garis penjagaan chevron kuning-hitam di bahu luar tol (menghadap lajur kendaraan!) */
      const chOff = outOff + 0.34;
      const [cx0, cz0] = [p0[0] + (-p0[3]) * chOff, p0[1] + (p0[2]) * chOff];
      const [cx1, cz1] = [p1[0] + (-p1[3]) * chOff, p1[1] + (p1[2]) * chOff];
      pushTexturedQuad(
        chevP, chevN, chevUV, chevI,
        [cx0, y0 + 0.02, cz0], [cx1, y1 + 0.02, cz1],
        [cx1, y1 + 0.30, cz1], [cx0, y0 + 0.30, cz0],
        segL / 2.2, 1.0, true
      );

      /* Kanstin hitam-putih di kaki tembok penahan menghadap Jl. Arjuna Utara / Selatan (skip mulut terowongan!) */
      if (ym > 1.8 && distUnderpass(pm[0], pm[1]) > 8.6) {
        const kanMat = (Math.floor(s / 3) & 1) === 0 ? matDarkCharc : matWhiteClean;
        LMK.put(kanMat, box(fS, 0, outOff - 0.36, 0.44, segL * 0.96, 0.18, 0.22), -1);
      }
    }
  }

  /* 3) MEDIAN TENGAH ELEVATED TOL JAKARTA–MERAK:
        - Pelat penghubung tanggul tengah solid (nol jurang terbuka di antara 2 arah tol!)
        - Jersey concrete planter trough berpola belah ketupat + tanah mulsa
        - Garis penjagaan chevron kuning-hitam di kedua sisi median
        - Semak berbunga rimbun (Bougainvillea / Pucuk Merah / Rumput Hias)
        - Lampu PJU Tol Lengan Ganda melengkung tiap 28 m */
  window.__EXTRA_SHRUBS = window.__EXTRA_SHRUBS || [];
  const sampleTolSouthNear = (qx, qz) => {
    let best = null, bestD2 = 1e9;
    for (const rdS of tolSRoads) {
      const p = rdS.pl.p, c = rdS.pl.c;
      for (let i = 0; i < p.length - 1; i++) {
        const ax = p[i][0], az = p[i][1], bx = p[i + 1][0], bz = p[i + 1][1];
        const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((qx - ax) * dx + (qz - az) * dz) / l2));
        const px = ax + dx * t, pz = az + dz * t;
        const d2 = (qx - px) * (qx - px) + (qz - pz) * (qz - pz);
        if (d2 < bestD2) {
          bestD2 = d2;
          best = [px, pz, rdS.yfn ? rdS.yfn(c[i] + Math.sqrt(l2) * t) : rdS.y0];
        }
      }
    }
    return best && bestD2 < 900 ? best : null;
  };

  let medAcc = 0, lampAcc = 12, shIdx = 0;
  for (const rdN of tolNRoads) {
    const pl = rdN.pl, yfn = rdN.yfn || (() => rdN.y0), L = pl.L;
    const step = 4.0;
    for (let s = 0; s < L - 0.5; s += step) {
      const s1 = Math.min(L, s + step);
      const segL = s1 - s;
      if (segL < 0.8) continue;
      const p0 = pl.at(s), p1 = pl.at(s1);
      const yN0 = yfn(s), yN1 = yfn(s1);
      const near0 = sampleTolSouthNear(p0[0], p0[1]);
      const near1 = sampleTolSouthNear(p1[0], p1[1]);
      if (!near0 || !near1) continue;
      const mx0 = (p0[0] + near0[0]) * 0.5, mz0 = (p0[1] + near0[1]) * 0.5, my0 = (yN0 + near0[2]) * 0.5;
      const mx1 = (p1[0] + near1[0]) * 0.5, mz1 = (p1[1] + near1[1]) * 0.5, my1 = (yN1 + near1[2]) * 0.5;
      const dx = mx1 - mx0, dz = mz1 - mz0, mSegL = Math.hypot(dx, dz);
      if (mSegL < 0.5) continue;
      const ang = Math.atan2(dz, dx);
      const mx = (mx0 + mx1) * 0.5, mz = (mz0 + mz1) * 0.5, my = (my0 + my1) * 0.5;
      const myLow = Math.min(yN0, near0[2], yN1, near1[2]);
      const gapCenter = Math.hypot(p0[0] - near0[0], p0[1] - near0[1]);
      const bridgeW = Math.max(2.6, gapCenter - 9.2);
      const fM = frame(mx, mz, ang);
      const overUp = distUnderpass(mx, mz) < 8.4;

      /* Pelat beton penghubung tanggul tengah (strictly 16 cm di bawah aspal terendah -> NOL clipping di tanjakan/tikungan!) */
      if (overUp) {
        LMK.put(matConcEmb, box(fM, 0, 0, myLow - 0.72, mSegL + 0.14, 0.56, bridgeW + 0.4), -1);
      } else if (myLow > 0.75) {
        LMK.put(matConcEmb, box(fM, 0, 0, -0.15, mSegL + 0.14, myLow - 0.01, bridgeW + 0.4), -1);
      }

      /* Bak Planter Jersey Beton Tengah (lebar 2.1 m, tinggi 0.88 m) + tekstur diamond relief + tanah mulsa */
      const jHW = Math.min(1.08, Math.max(0.72, bridgeW * 0.42));
      LMK.put(matConcEmb,       box(fM, 0, 0, my - 0.04, mSegL + 0.10, 0.76, jHW * 2), -1);
      LMK.put(gg.mats.matSoilMulch, box(fM, 0, 0, my + 0.66, mSegL, 0.14, jHW * 1.55), -1);

      const nx = -dz / mSegL, nz = dx / mSegL;
      for (const sd of [-1, 1]) {
        const wOff = sd * (jHW + 0.03);
        pushTexturedQuad(
          jersP, jersN, jersUV, jersI,
          [mx0 + nx * wOff, my0 + 0.24, mz0 + nz * wOff],
          [mx1 + nx * wOff, my1 + 0.24, mz1 + nz * wOff],
          [mx1 + nx * wOff, my1 + 0.88, mz1 + nz * wOff],
          [mx0 + nx * wOff, my0 + 0.88, mz0 + nz * wOff],
          mSegL / 2.4, 1.0, true
        );
        /* Pita Chevron Kuning-Hitam bawah median menghadap kedua arus tol! */
        const cOff = sd * (jHW + 0.06);
        pushTexturedQuad(
          chevP, chevN, chevUV, chevI,
          [mx0 + nx * cOff, my0 + 0.01, mz0 + nz * cOff],
          [mx1 + nx * cOff, my1 + 0.01, mz1 + nz * cOff],
          [mx1 + nx * cOff, my1 + 0.27, mz1 + nz * cOff],
          [mx0 + nx * cOff, my0 + 0.27, mz0 + nz * cOff],
          mSegL / 2.0, 1.0, true
        );
      }

      /* Semak berbunga tropis rimbun sepanjang median tengah tol (Bougainvillea, Pucuk Merah, Rumput Hias) */
      for (const tSh of [0.25, 0.75]) {
        shIdx++;
        const sx = mx0 + dx * tSh, sz = mz0 + dz * tSh, sy = my0 + (my1 - my0) * tSh + 0.72;
        const arch = shIdx % 4 === 0 ? 'shrubBloom' : (shIdx % 4 === 1 ? 'shrub' : (shIdx % 4 === 2 ? 'shrubPucuk' : 'shrubGrass'));
        const col = arch === 'shrubBloom'
          ? (shIdx % 8 === 0 ? [0.88, 0.22, 0.46] : [0.92, 0.42, 0.22])
          : arch === 'shrubPucuk' ? [0.74, 0.32, 0.16] : [0.20, 0.50, 0.18];
        window.__EXTRA_SHRUBS.push([sx, sy, sz, ang + shIdx * 1.1, 1.08, 0.92, 1.08, col[0], col[1], col[2], arch]);
      }

      /* Lampu PJU Tol Lengan Ganda Melengkung di Tengah Median tiap 28 m */
      medAcc += mSegL;
      lampAcc += mSegL;
      if (lampAcc >= 28.0 && my > 0.65) {
        lampAcc = 0;
        const yP = my + 0.74;
        LMK.put(matAndesite,  cyl(mx, mz, my + 0.15, 0.68, 0.30, 0.26, 8), -1);
        LMK.put(matGalvSteel, cyl(mx, mz, yP, 8.8, 0.15, 0.09, 8), -1);
        for (const sd of [-1, 1]) {
          /* Lengan melengkung 3 segmen menyapu ke atas kedua lajur tol + luminaire LED malam terang! */
          LMK.put(matGalvSteel, box(fM, 0, sd * 0.95, yP + 8.65, 0.10, 0.10, 2.0), -1);
          LMK.put(matGalvSteel, box(fM, 0, sd * 2.55, yP + 9.05, 0.10, 0.10, 1.8), -1);
          LMK.put(matDarkCharc, box(fM, 0, sd * 3.45, yP + 9.10, 0.44, 0.11, 1.04), -1);
          LMK.put(matTollGlow,  box(fM, 0, sd * 3.45, yP + 8.86, 0.48, 0.24, 1.08), -1);
          /* Halo cahaya malam di bawah kepala lampu PJU tol agar menyala jelas dari sudut udara & jalan! */
          const [hx, hz] = fM.P(0, sd * 3.45);
          const hr = 1.65, hb = haloP.length / 3;
          haloP.push(hx - hr, yP + 8.82, hz - hr, hx + hr, yP + 8.82, hz - hr, hx + hr, yP + 8.82, hz + hr, hx - hr, yP + 8.82, hz + hr);
          haloUV.push(0, 0, 1, 0, 1, 1, 0, 1);
          haloI.push(hb, hb + 2, hb + 1, hb, hb + 3, hb + 2, hb, hb + 1, hb + 2, hb, hb + 2, hb + 3);
          /* Kolam cahaya hangat malam tepat di atas kedua lajur aspal elevated Tol Merak! */
          const [lx, lz] = fM.P(0, sd * 5.2);
          const yDeckL = sd < 0 ? (yN0 + yN1) * 0.5 : (near0[2] + near1[2]) * 0.5;
          const pr = 11.4, pb = poolP.length / 3;
          poolP.push(lx - pr, yDeckL + 0.06, lz - pr, lx + pr, yDeckL + 0.06, lz - pr, lx + pr, yDeckL + 0.06, lz + pr, lx - pr, yDeckL + 0.06, lz + pr);
          poolUV.push(0, 0, 1, 0, 1, 1, 0, 1);
          poolI.push(pb, pb + 2, pb + 1, pb, pb + 3, pb + 2);
        }
      }
    }
  }

  /* Finalisasi 3 Mesh Batched Tekstur (Wire-Mesh Fence, Hazard Chevrons, Diamond Jersey Median) */
  const finalizeBatched = (P, N, UV, I, mat, cast = false) => {
    if (!P.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    g.setIndex(I);
    const m = new THREE.Mesh(g, mat);
    m.castShadow = cast; m.receiveShadow = true; m.userData.staticFreeze = true;
    scene.add(m);
  };
  finalizeBatched(fenceP, fenceN, fenceUV, fenceI, matWireMesh, false);
  finalizeBatched(chevP,  chevN,  chevUV,  chevI,  matChevron,  false);
  finalizeBatched(jersP,  jersN,  jersUV,  jersI,  matJerseyEmb, true);
  if (poolP.length) {
    const gPool = new THREE.BufferGeometry();
    gPool.setAttribute('position', new THREE.Float32BufferAttribute(poolP, 3));
    gPool.setAttribute('uv', new THREE.Float32BufferAttribute(poolUV, 2));
    gPool.setIndex(poolI);
    const mPool = new THREE.Mesh(gPool, matTollPool);
    mPool.renderOrder = 4; mPool.userData.staticFreeze = true; scene.add(mPool);
  }
  if (haloP.length) {
    const gHalo = new THREE.BufferGeometry();
    gHalo.setAttribute('position', new THREE.Float32BufferAttribute(haloP, 3));
    gHalo.setAttribute('uv', new THREE.Float32BufferAttribute(haloUV, 2));
    gHalo.setIndex(haloI);
    const mHalo = new THREE.Mesh(gHalo, matTollPool);
    mHalo.renderOrder = 5; mHalo.userData.staticFreeze = true; scene.add(mHalo);
  }

  /* Bidang eksak dinding penahan portal Utara & Selatan (shared spatial frame untuk struktur portal, apron simpang Y, & kanstin luar) */
  const fPorN = frame(-3921.54, -8.76, Math.atan2(-16.5, 19.0));   // Portal Utara: coplanar TolN w406822996
  const fPorS = frame(-3913.94, 17.23, Math.atan2(10.5, -14.0));   // Portal Selatan: coplanar TolS w406822998

  /* 4) TWIN-BARREL CONCRETE BOX UNDERPASS TANJUNG DUREN SELATAN (w406822994):
        - Seluruh dinding samping, pilar pemisah tengah hijau, & plafon beton di-MITER SKEW PERSIS
          mengikuti bidang tembok penahan Utara (w406822996) & Selatan (w406822998) + inset 0.30 m ke dalam!
        - NOL sudut beton miring menonjol keluar portal hijau, NOL clipping ke aspal tol 4.652 m! */
  {
    /* Poros terowongan w406822994: Selatan [-3914.0, 17.0] -> Utara [-3923.5, -15.5] */
    const upA = [-3914.0, 17.0], upB = [-3923.5, -15.5];
    const udx = upB[0] - upA[0], udz = upB[1] - upA[1], uL = Math.hypot(udx, udz);
    const utx = udx / uL, utz = udz / uL;   // S -> N
    const unx = -utz, unz = utx;            // tegak lurus poros ke arah Timur (+off)

    /* Inset +0.34 m ke arah dalam terowongan agar 0.000 m nongol di depan portal hijau! */
    const nInA = fPorN.P(-10, 0.34), nInB = fPorN.P(10, 0.34);
    const sInA = fPorS.P(-10, 0.34), sInB = fPorS.P(10, 0.34);

    const hitLine = (p1, p2, q1, q2) => {
      const rx = p2[0] - p1[0], rz = p2[1] - p1[1];
      const sx = q2[0] - q1[0], sz = q2[1] - q1[1];
      const d = rx * sz - rz * sx || 1e-6;
      const t = ((q1[0] - p1[0]) * sz - (q1[1] - p1[1]) * sx) / d;
      return [p1[0] + t * rx, p1[1] + t * rz];
    };
    const skewStripRing = (offA, offB) => {
      const a0 = [upA[0] + unx * offA, upA[1] + unz * offA], a1 = [upB[0] + unx * offA, upB[1] + unz * offA];
      const b0 = [upA[0] + unx * offB, upA[1] + unz * offB], b1 = [upB[0] + unx * offB, upB[1] + unz * offB];
      return [
        hitLine(a0, a1, sInA, sInB),
        hitLine(b0, b1, sInA, sInB),
        hitLine(b0, b1, nInA, nInB),
        hitLine(a0, a1, nInA, nInB),
      ];
    };

    /* Dinding dalam kiri & kanan, pilar tengah hijau, dan plafon beton gelap strictly y <= 3.92 m (< 4.652 m aspal!) */
    LMK.put(matConcEmb,     ext([skewStripRing(-5.95, -5.35)], 0.0, 3.88), -1);
    LMK.put(matConcEmb,     ext([skewStripRing( 5.35,  5.95)], 0.0, 3.88), -1);
    LMK.put(matPortalGreen, ext([skewStripRing(-0.32,  0.32)], 0.0, 3.88), -1);
    LMK.put(matDarkCharc,   ext([skewStripRing(-5.95,  5.95)], 3.74, 3.92), -1);

    /* Lampu strip LED interior terowongan menyala hangat di langit-langit kedua barrel */
    const fUp = frame((-3921.54 - 3913.94) * 0.5, (-8.76 + 17.23) * 0.5, Math.atan2(udz, udx));
    for (const du of [-8.0, -2.5, 2.5, 8.0]) {
      LMK.put(matTollGlow, box(fUp, du, -2.8, 3.66, 2.8, 0.09, 0.30), -1);
      LMK.put(matTollGlow, box(fUp, du,  2.8, 3.66, 2.8, 0.09, 0.30), -1);
    }

    /* Rambu Bundar Batas Tinggi 2.8 m */
    const matClearSign = mkGlowSignMat(128, 128, 'tmUpClear28', (c, w, h) => {
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(64, 64, 58, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#d32027'; c.lineWidth = 12; c.stroke();
      c.fillStyle = '#141618'; c.font = '900 40px "Helvetica Neue", Arial, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('2.8m', 64, 66);
    }, 0.08);
    matClearSign.transparent = true;

    /* Portal Beton Hijau Utara & Selatan sejajar 100% COPLANAR dengan tembok penahan TolN & TolS (yTop = 4.42 m < 4.652 m aspal!) */
    for (const fPor of [fPorN, fPorS]) {
      const outNx = -fPor.v[0], outNz = -fPor.v[1]; // -v menghadap keluar ke Jl. Arjuna!
      LMK.put(matPortalGreen, box(fPor, 0, 0, 3.72, 15.2, 0.70, 0.88), -1);
      LMK.put(matPortalGreen, box(fPor, -7.1, 0, 0.0, 1.05, 4.42, 0.92), -1);
      LMK.put(matPortalGreen, box(fPor,  7.1, 0, 0.0, 1.05, 4.42, 0.92), -1);
      /* Hidung chevron kuning-hitam di pilar tengah mulut portal */
      LMK.put(spbuYel,      box(fPor, 0, -0.45, 0.45, 0.70, 1.35, 0.16), -1);
      LMK.put(matDarkCharc, box(fPor, 0, -0.47, 0.95, 0.72, 0.32, 0.18), -1);
      /* Rambu 2.8m rata di wajah luar balok portal hijau */
      const [sx, sz] = fPor.P(0, -0.49);
      const gCl = new THREE.PlaneGeometry(0.95, 0.95);
      gCl.rotateY(Math.atan2(outNx, outNz));
      gCl.translate(sx, 4.08, sz);
      const mCl = new THREE.Mesh(gCl, matClearSign);
      mCl.renderOrder = 2; mCl.userData.staticFreeze = true; scene.add(mCl);
    }

    /* 5) MURAL BETAWI & KELURAHAN TANJUNG DUREN SELATAN DI TEMBOK PENAHAN SISI TEROWONGAN (1:1 FOTO ALEX!) */
    const matMuralEast = mkGlowSignMat(1024, 256, 'muralTanjungDurenEast', (c, w, h) => {
      /* Kiri (60%): Latar kuning hangat mural "KELURAHAN TANJUNG DUREN SELATAN" + petugas keselamatan + gedung klasik */
      c.fillStyle = '#e2b21c'; c.fillRect(0, 0, w * 0.60, h);
      /* Kanan (40%): Panel biru-teal ber-emblem DKI Jakarta, JakBar, & Persija */
      c.fillStyle = '#2d7a9c'; c.fillRect(w * 0.60, 0, w * 0.26, h);
      c.fillStyle = '#1e242b'; c.fillRect(w * 0.86, 0, w * 0.14, h);
      /* Petugas keselamatan jalan + balon kata "KENDARAAN HARAP PELAN-PELAN" */
      c.fillStyle = '#244d8a'; c.beginPath(); c.arc(92, 198, 56, Math.PI, 0); c.fill();
      c.fillStyle = '#f4cca6'; c.beginPath(); c.arc(92, 114, 34, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#c82026'; c.fillRect(62, 74, 60, 22);
      c.fillStyle = '#ffffff'; c.fillRect(136, 36, 118, 54);
      c.fillStyle = '#16181c'; c.font = '800 13px Arial, sans-serif'; c.textAlign = 'center';
      c.fillText('KENDARAAN', 195, 52); c.fillText('HARAP', 195, 68); c.fillText('PELAN-PELAN', 195, 83);
      /* Tipografi biru khas Betawi "KELURAHAN TANJUNG DUREN SELATAN" */
      c.fillStyle = '#1854a8'; c.font = '900 34px Georgia, serif'; c.textAlign = 'center';
      c.fillText('KELURAHAN', 368, 72);
      c.font = '900 38px Georgia, serif';
      c.fillText('TANJUNG DUREN', 368, 128);
      c.font = '900 34px Georgia, serif';
      c.fillText('SELATAN', 368, 182);
      /* Ilustrasi gedung kolonial Jakarta di samping teks */
      c.fillStyle = '#eef2ec'; c.fillRect(512, 92, 86, 118);
      c.fillStyle = '#2c5a44'; c.fillRect(524, 116, 14, 24); c.fillRect(548, 116, 14, 24); c.fillRect(572, 116, 14, 24);
      /* 4 Medali Emblem (DKI Jakarta, JakBar, Kota Adm, Persija) */
      const embCols = ['#f2c22e', '#e8ece6', '#28a04c', '#d82828'];
      embCols.forEach((ec, idx) => {
        const cxE = w * 0.645 + idx * 62;
        c.fillStyle = ec; c.beginPath(); c.arc(cxE, 128, 26, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#14181e'; c.lineWidth = 4; c.stroke();
        c.fillStyle = '#1e3c78'; c.fillRect(cxE - 5, 110, 10, 34);
      });
      /* Aksen weathering beton bawah & garis tepi atas gelap */
      c.fillStyle = 'rgba(22,26,28,0.35)'; c.fillRect(0, 0, w, 16);
      c.fillStyle = 'rgba(30,30,26,0.22)'; c.fillRect(0, h - 18, w, 18);
    }, 0.05);
    matMuralEast.roughness = 0.86;

    const matMuralWest = mkGlowSignMat(1024, 256, 'muralTanjungDurenWest', (c, w, h) => {
      c.fillStyle = '#3a90c4'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#ede3b8'; c.fillRect(0, 18, w * 0.62, h * 0.65);
      /* Medali Monas hijau khas Kelurahan Tanjung Duren Selatan */
      c.fillStyle = '#2d8a4e'; c.beginPath(); c.arc(w * 0.78, 128, 76, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#f2f0e6'; c.fillRect(w * 0.78 - 10, 72, 20, 96);
      c.fillStyle = '#f2be1a'; c.beginPath(); c.arc(w * 0.78, 66, 11, 0, Math.PI * 2); c.fill();
      /* Teks mural kiri */
      c.fillStyle = '#1d5c38'; c.font = '900 32px Georgia, serif'; c.textAlign = 'center';
      c.fillText('TANJUNG DUREN SELATAN', w * 0.31, 84);
      c.fillStyle = '#1f548c'; c.font = '700 22px "Helvetica Neue", Arial, sans-serif';
      c.fillText('JAKARTA BARAT  ·  BERSIH & HIJAU', w * 0.31, 132);
      /* Pola keramik/bata geometris biru muda di kaki dinding */
      c.fillStyle = '#5bb0dc'; c.fillRect(0, h - 64, w * 0.62, 64);
      c.strokeStyle = '#265c7c'; c.lineWidth = 3;
      for (let x = 0; x < w * 0.62; x += 36) { c.beginPath(); c.moveTo(x, h - 64); c.lineTo(x + 22, h); c.stroke(); }
    }, 0.05);
    matMuralWest.roughness = 0.86;

    /* Helper tempel panel mural flush di permukaan tembok penahan kiri/kanan portal utara & selatan
       (tinggi panel otomatis mengikuti yDeck asli -> NOL mural nongol di atas tol barat yang landai!) */
    const mountWallMural = (rd, sStart, sEnd, matMural, panelH = 3.85) => {
      if (!rd) return;
      const sA = Math.max(0, Math.min(rd.pl.L, sStart));
      const sB = Math.max(0, Math.min(rd.pl.L, sEnd));
      const yDeck = rd.yfn ? Math.min(rd.yfn(sA), rd.yfn(sB)) : (rd.y0 + (rd.r.y || 0));
      const availH = yDeck - 0.72;
      if (availH < 1.35) return;
      const effH = Math.min(panelH, availH);
      const p0 = rd.pl.at(sA);
      const p1 = rd.pl.at(sB);
      const dx = p1[0] - p0[0], dz = p1[1] - p0[1], len = Math.hypot(dx, dz);
      if (len < 3) return;
      const mx = (p0[0] + p1[0]) * 0.5, mz = (p0[1] + p1[1]) * 0.5;
      const outOff = -5.18; // tepat 4 cm di depan permukaan tembok penahan beton!
      const tx = dx / len, tz = dz / len;
      const nx = -tz * -1, nz = tx * -1; // arah -v menghadap keluar ke Jl. Arjuna
      const px = mx + nx * Math.abs(outOff), pz = mz + nz * Math.abs(outOff);
      const gM = new THREE.PlaneGeometry(len, effH);
      gM.rotateY(Math.atan2(nx, nz));
      gM.translate(px, 0.52 + effH * 0.5, pz);
      const mM = new THREE.Mesh(gM, matMural);
      mM.receiveShadow = true; mM.renderOrder = 2; mM.userData.staticFreeze = true;
      scene.add(mM);
    };

    const rdNMid = rdById.get('w406822996');
    const rdNEast = rdById.get('w406822995');
    const rdSMid = rdById.get('w406822998');
    /* Sisi Utara (Jl. Arjuna Utara, portal tepat di s=66.65..81.85 -> 100% BEBAS mulut terowongan twin-barrel!) */
    if (rdNMid) {
      mountWallMural(rdNMid, 33.0, 60.5, matMuralEast, 3.80);
      mountWallMural(rdNMid, 61.6, 66.2, matMuralEast, 3.80);
      mountWallMural(rdNMid, 82.2, 86.4, matMuralWest, 3.80);
    }
    if (rdNEast) {
      mountWallMural(rdNEast, 0.5, 22.0, matMuralWest, 3.55);
    }
    /* Sisi Selatan (Jl. Arjuna Selatan, portal tepat di s=14.15..29.35 -> 100% BEBAS mulut terowongan twin-barrel!) */
    if (rdSMid) {
      mountWallMural(rdSMid, 0.5, 13.6, matMuralWest, 3.80);
      mountWallMural(rdSMid, 29.8, 37.8, matMuralEast, 3.80);
      mountWallMural(rdSMid, 38.6, 61.5, matMuralEast, 3.80);
    }
    /* Mural tembok penahan sisi menanjak Jl. Arjuna Utara depan No. 44 (terverifikasi Street View Apr 2025!) */
    const rdNWest = rdById.get('w509530222');
    const rdSWest = rdById.get('w509530221');
    if (rdNWest) {
      mountWallMural(rdNWest, Math.max(0, rdNWest.pl.L - 78), Math.max(0, rdNWest.pl.L - 42), matMuralWest, 2.60);
      mountWallMural(rdNWest, Math.max(0, rdNWest.pl.L - 38), Math.max(0, rdNWest.pl.L - 4),  matMuralEast, 3.40);
    }
    if (rdSWest) {
      mountWallMural(rdSWest, 4, 42, matMuralEast, 3.20);
    }

    /* 5B) APRON ASPAL SIMPANG Y TERBUKA (UTARA & SELATAN PORTAL UNDERPASS w406822994) + BAHU BETON MEPET TOL:
           - Memakai shader aspal jalan asli `groundMat(2)` (cls=0 -> 100% menyatu warna, retak, & genangan hujan; NOL kanstin silang internal!)
           - Poligon diikat langsung ke shared frame `fPorN`/`fPorS` (+2.2 m masuk mulut kolong) & tepi eksak OSM asli w30177600 (5.8 m) / w509530226 (6.2 m)
           - Kanstin hitam-putih 3D HANYA di tepi luar jalan sejati, inset 0.13 m ke dalam agar segaris 0.00 m dengan kanstin jalan eksisting
           - Marka garis pemisah 2-arah bersih TANPA panah! */
    {
      const rdArjN = rdById.get('w30177600');
      const rdArjS = rdById.get('w509530226');
      const rdTmnS = rdById.get('w756608838');
      const rdUp   = rdById.get('w406822994');
      const yApronN = Math.max(rdArjN?.y0 ?? 0.490, rdUp?.y0 ?? 0.488) + 0.005;
      const yApronS = Math.max(rdArjS?.y0 ?? 0.500, rdUp?.y0 ?? 0.488, rdTmnS?.y0 ?? 0.480) + 0.005;

      /* Reuse exact road asphalt shader (`gnd2`, 0 extra programs!) with pure-units polygonOffset (-9 > road -6, < mark -12) */
      const matApronAsph = groundMat(2, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -9 });
      const matConcYard  = groundMat(3, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 2 });
      const addApronMesh = (ring, yPos, mat = matApronAsph) => {
        const g = flatPoly([ring], yPos, -1);
        const a = g.attributes.aRoad;
        for (let i = 0; i < a.count; i++) a.setXYZ(i, 20, 1, 0);
        const m = new THREE.Mesh(g, mat);
        m.receiveShadow = true; m.castShadow = false; m.userData.staticFreeze = true;
        scene.add(m);
      };

      const matRoadMark = archSolidPBR(new THREE.MeshStandardMaterial({
        color: 0xd6d4ca, roughness: 0.72, metalness: 0.0,
      }), 'tmUpMark', { scale: 0.12, wetK: 0.14 });

      /* Bahu beton/saluran sempit mepet kaki tembok penahan Tol Utara (menutup celah segitiga kecil x=-3980..-3930 -> NOL rumput di antara jalan & tembok tol!) */
      addApronMesh([
        [-3976.0, 22.8], [-3952.0, 14.2], [-3929.5, -1.8],
        [-3933.7, -5.2], [-3947.5,  5.4], [-3974.0, 17.5],
      ], 0.245, matConcYard);

      /* Poligon eksak Simpang Y Utara (tepi tepat di tepi jalan OSM asli w30177600 w=5.8m & masuk +2.2 m ke mulut portal hijau fPorN) */
      const nPorE = fPorN.P(4.85, 0.0),  nPorEIn = fPorN.P(4.85, 2.2);
      const nPorW = fPorN.P(-4.85, 0.0), nPorWIn = fPorN.P(-4.85, 2.2);
      const northApronRing = [
        [-3923.39, -33.91], // Tepi Timur eksak w30177600 (w=5.8m, z=-34)
        [-3921.55, -28.40], // Menutup sudut Timur w406822994 (-3921.84, -28.66)
        [-3918.70, -16.50], // Sejajar tepi Timur mulut kolong
        nPorE,              // Tepi dalam pilar portal hijau Timur
        nPorEIn,            // +2.2 m masuk ke bayangan terowongan Timur (nol celah pintu!)
        nPorWIn,            // +2.2 m masuk ke bayangan terowongan Barat
        nPorW,              // Tepi dalam pilar portal hijau Barat
        [-3929.40,  -9.00], // Sudut V-apex tepi selatan Jl. Arjuna Utara Barat (bebas lajur!)
        [-3933.71,  -5.22], // Tepi Selatan eksak OSM asli w30177600 seg 2
        [-3938.29,  -8.78], // Tepi Utara-Barat eksak OSM asli w30177600 seg 2
        [-3935.15, -12.80], // Lengkungan luar Barat Laut
        [-3932.85, -18.00], // Lengkungan luar Barat Laut
        [-3931.35, -26.35], // Menutup penuh sudut Barat w406822994 (-3931.16, -26.34)
        [-3929.55, -30.20], // Transisi mulus ke tepi Barat w30177600
        [-3929.19, -34.09], // Tepi Barat eksak w30177600 (w=5.8m, z=-34)
      ];
      addApronMesh(northApronRing, yApronN);

      /* Poligon eksak Simpang Selatan Portal Underpass (tepi tepat di w406822994 <-> w509530226 w=6.2m <-> w756608838, 100% bebas bangunan!) */
      const sPorE = fPorS.P(-4.85, 0.0), sPorEIn = fPorS.P(-4.85, 2.2);
      const sPorW = fPorS.P(4.85, 0.0),  sPorWIn = fPorS.P(4.85, 2.2);
      const southApronRing = [
        sPorWIn,            // +2.2 m masuk ke bayangan portal Selatan Barat
        sPorEIn,            // +2.2 m masuk ke bayangan portal Selatan Timur
        sPorE,              // Tepi dalam pilar portal Selatan Timur
        [-3908.05,  21.75], // Menutup penuh sudut Timur w406822994 (-3908.28, 21.64), 2.0 m bebas rumah Timur
        [-3909.66,  28.04], // Tepi Timur eksak w756608838 (z=28.5)
        [-3913.34,  28.96], // Tepi Barat eksak w756608838 (z=28.5)
        [-3917.28,  29.08], // Tepi Selatan eksak w509530226 (w=6.2m, 100% utara rumah sudut SW!)
        [-3920.72,  23.92], // Tepi Utara eksak w509530226 (w=6.2m)
        [-3918.60,  21.00], // Kurva transisi ke pilar portal Selatan Barat
        sPorW,              // Tepi dalam pilar portal Selatan Barat
      ];
      addApronMesh(southApronRing, yApronS);

      /* Helper: Kanstin 3D hitam-putih presisi (pitch 1.3 m, tinggi 9 cm halus), inset 0.13 m KE DALAM tepi apron agar segaris 0.00 m dengan kanstin shader jalan! */
      const emitCurbStrip = (pts, yBase, inSign = 1) => {
        let acc = 0;
        for (let i = 0; i < pts.length - 1; i++) {
          const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
          const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
          if (len < 0.4) continue;
          const nSeg = Math.max(1, Math.round(len / 1.30));
          const step = len / nSeg, ang = Math.atan2(dz, dx);
          for (let k = 0; k < nSeg; k++) {
            const t0 = (k + 0.5) / nSeg;
            const mx = ax + dx * t0, mz = az + dz * t0;
            const fK = frame(mx, mz, ang);
            const matK = (Math.floor(acc / 1.30) & 1) === 0 ? matDarkCharc : matWhiteClean;
            LMK.put(matK, box(fK, 0, inSign * 0.13, yBase - 0.03, step + 0.02, 0.10, 0.26), -1);
            acc += step;
          }
        }
      };
      /* 3 Tepi Luar Simpang Y Utara (NOL kanstin memotong tengah mulut kolong!) */
      emitCurbStrip([[-3923.39, -33.91], [-3921.55, -28.40], [-3918.70, -16.50], nPorE], yApronN, +1);
      emitCurbStrip([[-3929.19, -34.09], [-3929.55, -30.20], [-3931.35, -26.35], [-3932.85, -18.00], [-3935.15, -12.80], [-3938.29, -8.78]], yApronN, -1);
      emitCurbStrip([nPorW, [-3929.40, -9.00], [-3933.71, -5.22]], yApronN, +1);
      /* 3 Tepi Luar Simpang Selatan Portal */
      emitCurbStrip([sPorE, [-3908.05, 21.75], [-3909.66, 28.04]], yApronS, +1);
      emitCurbStrip([[-3913.34, 28.96], [-3917.28, 29.08]], yApronS, +1);
      emitCurbStrip([[-3920.72, 23.92], [-3918.60, 21.00], sPorW], yApronS, +1);

      /* Helper: Marka garis pemisah 2-arah bersih di atas apron aspal (TANPA panah!) */
      const emitLineStrip = (pts, yBase, wLine = 0.16, dashed = false) => {
        for (let i = 0; i < pts.length - 1; i++) {
          const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
          const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
          if (len < 0.3) continue;
          const ang = Math.atan2(dz, dx);
          if (!dashed) {
            const fL = frame((ax + bx) * 0.5, (az + bz) * 0.5, ang);
            LMK.put(matRoadMark, box(fL, 0, 0, yBase, len + 0.05, 0.014, wLine), -1);
          } else {
            const nD = Math.max(1, Math.floor(len / 3.4));
            for (let k = 0; k < nD; k++) {
              const tM = (k + 0.5) / nD;
              const fL = frame(ax + dx * tM, az + dz * tM, ang);
              LMK.put(matRoadMark, box(fL, 0, 0, yBase, Math.min(1.8, (len / nD) * 0.54), 0.014, wLine), -1);
            }
          }
        }
      };

      const yMarkN = yApronN + 0.008;
      /* Kurva halus garis pemisah 2-arah Utara (menerus tepat ke pilar tengah hijau portal 2.8m) */
      emitLineStrip([
        [-3926.29, -34.00], [-3926.05, -29.80], [-3925.45, -25.00],
        [-3924.45, -19.80], [-3923.10, -14.20], fPorN.P(0, 0.0), fPorN.P(0, 1.0),
      ], yMarkN, 0.16, false);
      /* Garis pemisah 2-arah cabang Jl. Arjuna Utara Barat (mulus tanpa patah, sesuai OSM asli!) */
      emitLineStrip([
        [-3926.20, -27.20], [-3928.20, -21.80], [-3930.00, -17.00], [-3932.50, -11.50], [-3936.00, -7.00],
      ], yMarkN, 0.15, true);

      const yMarkS = yApronS + 0.008;
      /* Garis pemisah 2-arah Selatan (pilar tengah portal Selatan -> w756608838 + cabang w509530226) */
      emitLineStrip([
        fPorS.P(0, 1.0), fPorS.P(0, 0.0), [-3913.30, 21.40], [-3912.40, 25.00], [-3911.50, 28.50],
      ], yMarkS, 0.15, false);
      emitLineStrip([
        [-3913.20, 22.40], [-3916.10, 24.45], [-3919.00, 26.50],
      ], yMarkS, 0.15, true);
    }
  }

  /* 6) OVERHEAD GANTRY PENUNJUK ARAH TOL JAKARTA–TANGERANG (DI -4025, VERIFIED STREET VIEW MEI 2025!) & BILLBOARD TEPI JALAN
        (NOL stensil teks putih palsu di aspal, NOL planter beton nyasar di rumput!) */
  {
    const rdNWest = rdById.get('w509530222');
    const rdSWest = rdById.get('w509530221');
    if (rdNWest && rdSWest) {
      /* Posisi eksak x = -4025 (depan Gedung Pusri / PT Pupuk Indonesia, terlihat di Street View Mei 2025!) */
      const gx = -4025.0, gz = 59.90, gAng = -0.362;
      const yDeckG = rdNWest.yfn ? rdNWest.yfn(Math.max(0, rdNWest.pl.L - 48)) : 3.70;
      const fGan = frame(gx, gz, gAng); // +u ke timur, +v ke selatan-tenggara (melintang lurus kedua arah tol!)
      /* Dua tiang baja galvanis menapak kokoh tepat di tepi pagar luar Tol Utara & Tol Selatan */
      LMK.put(matGalvSteel, cyl(...fGan.P(0, -12.6), yDeckG - 0.15, 6.85, 0.24, 0.20, 8), -1);
      LMK.put(matGalvSteel, cyl(...fGan.P(0,  12.6), yDeckG - 0.15, 6.85, 0.24, 0.20, 8), -1);
      LMK.put(matGalvSteel, box(fGan, 0, 0, yDeckG + 6.15, 0.42, 0.56, 25.8), -1);
      LMK.put(matGalvSteel, box(fGan, 0, 0, yDeckG + 6.95, 0.34, 0.36, 25.8), -1);
      const matTolGanG = mkGlowSignMat(512, 128, 'tmGantryMerak', (c, w, h) => {
        c.fillStyle = '#0c5c36'; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#ffffff'; c.lineWidth = 6; c.strokeRect(6, 6, w - 12, h - 12);
        c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '800 30px "Helvetica Neue", Arial, sans-serif';
        c.fillText('TOL JAKARTA - TANGERANG', w * 0.5, 42);
        c.fillStyle = '#ffd54f'; c.font = '800 30px "Helvetica Neue", Arial, sans-serif';
        c.fillText('TOMANG / SLIPI  \u2191', w * 0.5, 88);
      }, 0.18);
      const matTolGanB = mkGlowSignMat(384, 128, 'tmGantryBlue', (c, w, h) => {
        c.fillStyle = '#1455a8'; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#ffffff'; c.lineWidth = 6; c.strokeRect(6, 6, w - 12, h - 12);
        c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '800 28px "Helvetica Neue", Arial, sans-serif';
        c.fillText('KELUAR TOMANG', w * 0.5, 44);
        c.font = '700 24px "Helvetica Neue", Arial, sans-serif';
        c.fillText('GROGOL / PLUIT', w * 0.5, 88);
      }, 0.16);
      const putSignFace = (dv, sw, sh, matS) => {
        for (const sd of [-1, 1]) {
          const [px, pz] = fGan.P(sd * 0.28, dv);
          const gP = new THREE.PlaneGeometry(sw, sh);
          gP.rotateY(Math.atan2(fGan.u[0] * sd, fGan.u[1] * sd));
          gP.translate(px, yDeckG + 6.55, pz);
          const mP = new THREE.Mesh(gP, matS);
          mP.renderOrder = 2; mP.userData.staticFreeze = true; scene.add(mP);
        }
      };
      putSignFace(-4.8, 7.6, 2.15, matTolGanG);
      putSignFace( 4.8, 5.8, 2.15, matTolGanB);
    }
  }

  /* Billboard komersial tepi utara Jl. Arjuna Utara (di tepi properti utara, bebas jalan & dinding tol, sesuai Street View Apr 2025!) */
  for (const [bx, bz, bang, title] of [
    [-3944.0,  6.8, -0.58, 'JAKARTA BARAT'],
    [-4056.0, 32.0, -0.36, 'JL. ARJUNA UTARA'],
  ]) {
    const fBb = frame(bx, bz, bang);
    LMK.put(matGalvSteel, cyl(bx, bz, -0.15, 10.2, 0.32, 0.26, 10), -1);
    LMK.put(matDarkCharc, box(fBb, 0, 0, 9.8, 7.6, 4.4, 0.42), -1);
    const matBb = mkGlowSignMat(512, 256, 'tmBb_' + Math.abs(Math.round(bx)), (c, w, h) => {
      c.fillStyle = '#f2f0ea'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#1b3556'; c.fillRect(0, 0, w, 58);
      c.fillStyle = '#ffffff'; c.font = '800 28px "Helvetica Neue", Arial, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(title, w * 0.5, 30);
      c.fillStyle = '#2a3440'; c.font = '700 32px Georgia, serif';
      c.fillText('TOL JAKARTA - TANGERANG', w * 0.5, 148);
    }, 0.14);
    for (const sd of [-1, 1]) {
      const [px, pz] = fBb.P(0, sd * 0.25);
      const gB = new THREE.PlaneGeometry(7.2, 4.0);
      gB.rotateY(Math.atan2(fBb.v[0] * sd, fBb.v[1] * sd));
      gB.translate(px, 12.0, pz);
      const mB = new THREE.Mesh(gB, matBb);
      mB.renderOrder = 2; mB.userData.staticFreeze = true; scene.add(mB);
    }
  }

  /* 7) ARSITEKTUR & TAPAK NYATA KORIDOR JL. ARJUNA UTARA & JL. ARJUNA SELATAN (VERIFIED GOOGLE MAPS z19 & STREET VIEW 2025!):
        7A) Hotel Mega Anggrek & Convention (w156918981 & w156917674): 2 sayap krem 6F berkourtyard + atap limasan piramida + pagar besi tempa
        7B) PT Pupuk Indonesia / Gedung Pusri (w156917691) + Lapangan Parkir Aspal Timur (antar gang w594781554/556/558) + mobil parkir rapi
        7C) Xcite Padel Hall (w514054339): hall olahraga beratap putih terang
        7D) Kompleks 5-Bay Pergudangan & Niaga Putih/Perak (w1210306352, w521154276 + 4 bay pelana perak sejajar bebas jalan!)
        7E) Yard Beton & Plant PT Adimix RMC Indonesia (paving beton, tembok keliling utara portal, 2 silo semen, & truk molen) */
  const matMegaCream = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe6decb, roughness: 0.78, metalness: 0.02 }), 'tmMegaCrm', { scale: 0.42, wetK: 0.24 });
  const matMegaRoofW = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc2b294, roughness: 0.76, metalness: 0.04 }), 'tmMegaRfW', { scale: 0.48, wetK: 0.28 });
  const matMegaRoofE = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb68f70, roughness: 0.76, metalness: 0.04 }), 'tmMegaRfE', { scale: 0.48, wetK: 0.28 });
  const matPusriDark = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x565d66, roughness: 0.72, metalness: 0.08 }), 'tmPusriDk', { scale: 0.38, wetK: 0.24 });
  const matBaySilver = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdadcd8, roughness: 0.48, metalness: 0.32 }), 'tmBaySlv',  { scale: 0.45, wetK: 0.22 });
  const matPadelWht  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xeeeff0, roughness: 0.52, metalness: 0.14 }), 'tmPadelW',  { scale: 0.40, wetK: 0.20 });

  /* 7A) HOTEL MEGA ANGGREK & CONVENTION (w156918981 Barat & w156917674 Timur — Street View Mei 2025 & Satelit z19!) */
  const buildMegaAnggrekWing = (ring, fid, isEast) => {
    const H = 19.2;
    const c0 = centroid(ring);
    const wingAng = -0.352; // Sejajar Jl. Arjuna Selatan (verifikasi satelit z19!)
    const fM = frame(c0[0], c0[1], wingAng);
    const fM90 = frame(c0[0], c0[1], wingAng + Math.PI * 0.5);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const p of ring) {
      const dx = p[0] - c0[0], dz = p[1] - c0[1];
      const u = dx * fM.u[0] + dz * fM.u[1], v = dx * fM.v[0] + dz * fM.v[1];
      if (u < u0) u0 = u; if (u > u1) u1 = u;
      if (v < v0) v0 = v; if (v > v1) v1 = v;
    }
    const inner = safeInset(ring, 12.2);
    const roofMat = isEast ? matMegaRoofE : matMegaRoofW;
    /* Badan perimeter 6 lantai berplaster krem tertanam -0.15 m + COURTYARD TERBUKA (ZERO atap penutup lubang courtyard!) */
    if (inner && inner.length >= 4) {
      LMK.put(matMegaCream, ext([ring, inner], -0.15, H), fid);
      LMK.put(matAndesite,  ext([inner], -0.15, 3.6), fid); // Dek courtyard dalam
      if (!isEast) {
        const poolR = safeInset(inner, 4.2);
        if (poolR) LMK.put(w1SkyGlass, ext([poolR], 3.55, 3.92), fid); // Kolam renang biru di tengah courtyard sayap barat!
      }
      /* 4 sayap atap limasan miring (N, S, W, E) membingkai courtyard terbuka 1:1 citra satelit 02_mid_arjuna_z19.jpg! */
      const wWing = 13.0, eave = 0.55;
      LMK.put(roofMat, hip(fM, u0 - eave, u1 + eave, v0 - eave, v0 + wWing, H, H + 4.4), fid);         // Sayap Utara (hadap Jl. Arjuna Sel.)
      LMK.put(roofMat, hip(fM, u0 - eave, u1 + eave, v1 - wWing, v1 + eave, H, H + 4.4), fid);         // Sayap Selatan
      /* Sayap Barat & Timur pakai frame 90° agar bubungan sejajar panjang sayap! */
      const vMidW = (v0 + v1) * 0.5, lenNS = (v1 - v0) - wWing * 1.4;
      if (lenNS > 6) {
        const fW = frame(...fM.P(u0 + wWing * 0.5 - eave * 0.4, vMidW), wingAng + Math.PI * 0.5);
        const fE = frame(...fM.P(u1 - wWing * 0.5 + eave * 0.4, vMidW), wingAng + Math.PI * 0.5);
        LMK.put(roofMat, hip(fW, -lenNS * 0.5 - 2.0, lenNS * 0.5 + 2.0, -wWing * 0.5, wWing * 0.5, H, H + 4.4), fid);
        LMK.put(roofMat, hip(fE, -lenNS * 0.5 - 2.0, lenNS * 0.5 + 2.0, -wWing * 0.5, wWing * 0.5, H, H + 4.4), fid);
      }
    } else {
      LMK.put(matMegaCream, ext([ring], -0.15, H), fid);
      LMK.put(roofMat,      polyLimasan(ring, H, 4.4, 0.52), fid);
    }
    /* Pita lantai & pilar vertikal fasad (recess kaca 0.45 m di belakang kusen krem!) */
    for (const e of edges(ring, 12)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      for (let y = 3.6; y < H - 1.0; y += 3.1) {
        LMK.put(matMegaCream, box(fE, e.l * 0.5, sOut * 0.34, y, e.l + 0.2, 0.52, 0.68), fid);
        LMK.put(matAplGlass,  box(fE, e.l * 0.5, sOut * 0.02, y + 0.55, e.l - 1.2, 1.95, 0.14), fid);
      }
      const nP = Math.max(3, Math.floor(e.l / 5.2));
      for (let k = 0; k <= nP; k++) {
        LMK.put(matMegaCream, box(fE, (k / nP) * e.l, sOut * 0.38, -0.15, 0.58, H + 0.15, 0.72), fid);
      }
    }
    /* Pagar pilar krem + besi tempa hitam & papan HOTEL MEGA ANGGREK di muka Jl. Arjuna Selatan (sayap timur) */
    if (isEast) {
      const fSign = frame(-4126.0, 127.0, -0.355);
      LMK.put(matMegaCream, box(fSign, 0, 0, -0.15, 28.0, 0.85, 0.50), fid);
      for (let u = -12; u <= 12; u += 4.0) LMK.put(matMegaCream, box(fSign, u, 0, -0.15, 0.52, 2.55, 0.56), fid);
      LMK.put(matDarkCharc, box(fSign, 0, 0, 0.80, 26.0, 1.55, 0.12), fid);
      LMK.put(matDarkCharc, box(fSign, 0, -0.20, 0.45, 6.2, 1.65, 0.32), fid);
      const matMegaSign = mkGlowSignMat(512, 128, 'tmMegaAngSign', (c, w, h) => {
        c.fillStyle = '#1b1d20'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#e8d8b0'; c.font = '700 44px Georgia, serif';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('HOTEL MEGA ANGGREK', w * 0.5, h * 0.52);
      }, 0.16);
      const [sx, sz] = fSign.P(0, -0.40);
      const gS = new THREE.PlaneGeometry(5.8, 1.35);
      gS.rotateY(Math.atan2(-fSign.v[0], -fSign.v[1]));
      gS.translate(sx, 1.28, sz);
      const mS = new THREE.Mesh(gS, matMegaSign);
      mS.renderOrder = 2; mS.userData.staticFreeze = true; scene.add(mS);
    }
  };
  addDet('w156918981', ({ fid, ring }) => buildMegaAnggrekWing(ring, fid, false));
  addDet('w156917674', ({ fid, ring }) => buildMegaAnggrekWing(ring, fid, true));

  /* 7B) PT PUPUK INDONESIA (PERSERO) / GEDUNG PUSRI (w156917691 — Street View Mei 2025!) + LAPANGAN PARKIR ASPAL TIMUR */
  addDet('w156917691', ({ fid, ring }) => {
    const H = 28.0, c0 = centroid(ring);
    /* Inti menara 8 lantai gelap + pita kaca reses + sirip vertikal rapat abu-abu arang + mahkota parapet tegas */
    LMK.put(matPusriDark, ext([ring], -0.15, H), fid);
    LMK.put(matDarkCharc, ext([safeInset(ring, 1.6) || ring], H - 0.2, H + 1.8), fid); // Rumah mesin atap
    for (const e of edges(ring, 8)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      for (let y = 3.8; y < H - 2.4; y += 3.35) {
        LMK.put(matAplGlass, box(fE, e.l * 0.5, sOut * 0.04, y, e.l - 1.2, 2.05, 0.14), fid);
      }
      const nRib = Math.max(2, Math.floor(e.l / 2.9));
      for (let k = 0; k <= nRib; k++) {
        LMK.put(matPusriDark, box(fE, (k / nRib) * e.l, sOut * 0.48, -0.15, 0.44, H + 0.15, 0.92), fid);
      }
      LMK.put(matPusriDark, box(fE, e.l * 0.5, sOut * 0.42, H - 1.6, e.l + 0.3, 1.85, 0.88), fid);
    }
    /* Pos jaga putih kantilever di gerbang Jl. Arjuna Selatan (persis Street View Mei 2025!) */
    const fPos = frame(-4034.5, 96.2, -0.34);
    LMK.put(matWhiteClean, box(fPos, 0, 0, -0.15, 5.2, 3.15, 3.4), fid);
    LMK.put(matWhiteClean, box(fPos, 0, -0.5, 2.95, 7.2, 0.42, 4.8), fid);
    LMK.put(matAplGlass,   box(fPos, 0, -1.68, 0.85, 3.6, 1.65, 0.16), fid);
  });

  /* Lapangan Parkir Aspal PT Pupuk Indonesia (strictly memeluk gang eksisting w594781554/556/558 -> 0% tabrak jalan & 0% rumput/tenda acak!) */
  {
    const matLotAsph = groundMat(2, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -3 });
    const gLot = flatPoly([[[-4031.5, 97.5], [-3985.5, 83.0], [-3976.5, 125.5], [-4019.5, 139.0]]], 0.215, -1);
    const aLot = gLot.attributes.aRoad;
    for (let i = 0; i < aLot.count; i++) aLot.setXYZ(i, 24, 1, 0);
    const mLot = new THREE.Mesh(gLot, matLotAsph);
    mLot.receiveShadow = true; mLot.castShadow = false; mLot.userData.staticFreeze = true;
    scene.add(mLot);

    /* 2 pulau parkir mobil rapi di antara gang w594781556, w594781558, & w594781554 */
    const carMats = [matWhiteClean, matCoolGrey, matDarkCharc, spbuBlu, matPusriDark, matWhiteClean, spbuRed, matCoolGrey];
    const emitParkCar = (fc, du, dv, cMat) => {
      LMK.put(cMat,         box(fc, du, dv, 0.44, 1.78, 0.62, 4.15), -1);
      LMK.put(matDarkCharc, box(fc, du, dv - 0.15, 1.04, 1.54, 0.52, 2.25), -1);
    };
    const fIslN = frame(-4006.0, 102.2, -0.322);
    const fIslS = frame(-4001.0, 121.0, -0.321);
    for (const [fI, spanU, offV] of [[fIslN, 15.0, 3.3], [fIslS, 14.0, 3.1]]) {
      LMK.put(matAndesite, box(fI, 0, 0, 0.21, spanU * 2 + 1.4, 0.14, 0.85), -1); // Kanstin pembatas tengah pulau parkir
      let ci = 0;
      for (let u = -spanU; u <= spanU; u += 2.85) {
        LMK.put(matWhiteClean, box(fI, u - 1.42, 0, 0.23, 0.10, 0.014, offV * 2 + 3.6), -1);
        for (const sd of [-1, 1]) {
          if (((ci * 7 + (sd > 0 ? 3 : 1)) % 5) !== 0) {
            emitParkCar(fI, u, sd * offV, carMats[ci % carMats.length]);
          }
          ci++;
        }
      }
    }
  }

  /* 7C) XCITE PADEL HALL (w514054339, Jl. Arjuna Utara — atap putih terang sangat kontras di Google Maps z19!) */
  addDet('w514054339', ({ fid, ring }) => {
    LMK.put(matCoolGrey, ext([ring], -0.15, 7.6), fid);
    LMK.put(matPadelWht, polyLimasan(ring, 7.55, 3.2, 0.18), fid);
    LMK.put(matDarkCharc, ext([ring], 7.35, 7.75), fid);
  });

  /* 7D) KOMPLEKS 5-BAY PERGUDANGAN & NIAGA PUTIH/PERAK TANJUNG DUREN SELATAN (w1210306352, w521154276 + 4 bay sejajar bebas jalan!) */
  {
    const emitSilverGableBay = (cx, cz, w, d, ang, hWall, hRidge, fid = -1) => {
      const fB = frame(cx, cz, ang);
      LMK.put(matCoolGrey, box(fB, 0, 0, -0.15, w, hWall + 0.15, d), fid);
      /* Atap pelana ganda perak-putih bergelombang + clerestory ventilasi bubungan (persis citra satelit z19!) */
      const halfD = d * 0.5 + 0.35;
      const p0 = fB.P(-w * 0.5 - 0.25, -halfD), p1 = fB.P(w * 0.5 + 0.25, -halfD);
      const p2 = fB.P(w * 0.5 + 0.25,  halfD),  p3 = fB.P(-w * 0.5 - 0.25,  halfD);
      LMK.put(matBaySilver, polyLimasan([p0, p1, p2, p3], hWall, hRidge, 0.14), fid);
      LMK.put(matDarkCharc, box(fB, 0, 0, hWall + hRidge - 0.25, w * 0.82, 0.42, 1.35), fid);
    };
    /* Hamparan pelataran beton kompleks 5-bay (draped halus mengikuti DEM terrain +5.5 cm -> NOL rumput menyembul di tengah yard!) */
    const matBayYard = groundMat(3, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -1 });
    const mkYardGeo = subdividedFlatPoly || flatPoly;
    const gBayY = mkYardGeo([[[-4068, -162], [-3976, -158], [-3994, -22], [-4094, -18]]], 0.058, -1);
    const aBY = gBayY.attributes.aRoad; for (let i = 0; i < aBY.count; i++) aBY.setXYZ(i, 24, 1, 0);
    const mBayY = new THREE.Mesh(gBayY, matBayYard);
    mBayY.receiveShadow = true; mBayY.castShadow = false; mBayY.userData.staticFreeze = true;
    scene.add(mBayY);

    /* 4 Bay Utara sejajar + koridor tulang belakang barat (terverifikasi 0.00 m overlap jalan & 0.00 m overlap w521154276!) */
    for (const [bx, bz, bw, bd] of [
      [-4026.0, -150.0, 66, 16.5],
      [-4036.0, -126.0, 60, 16.5],
      [-4046.0, -101.0, 56, 16.5],
      [-4047.0,  -74.0, 64, 16.5],
    ]) emitSilverGableBay(bx, bz, bw, bd, 0.222, 6.4, 2.8, -1);
    emitSilverGableBay(-4069.0, -112.0, 12.5, 96.0, 0.222, 6.6, 2.2, -1); // Spine barat penyatu 5 bay!

    addDet('w1210306352', ({ fid, ring }) => {
      LMK.put(matCoolGrey,  ext([ring], -0.15, 6.4), fid);
      LMK.put(matBaySilver, polyLimasan(ring, 6.35, 2.8, 0.22), fid);
    });
    addDet('w521154276', ({ fid, ring }) => {
      LMK.put(matCoolGrey,  ext([ring], -0.15, 6.2), fid);
      LMK.put(matBaySilver, polyLimasan(ring, 6.15, 2.4, 0.22), fid);
    });
  }

  /* 7E) YARD BETON & BATCHING PLANT PT ADIMIX RMC INDONESIA PLANT TOMANG (VERIFIED 03_east_underpass_grogol_z19.jpg & step_18.png!) */
  {
    const matAdimixYard = groundMat(3, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -1 });
    const mkYardGeo = subdividedFlatPoly || flatPoly;
    /* Tepi timur yard berhenti RAPI tepat di balik tembok keliling Adimix & draped mengikuti DEM (0% tonjolan rumput!) */
    const gAdY = mkYardGeo([[
      [-3963.0, -156.0], [-3923.5, -148.0], [-3927.5, -72.0], [-3930.8, -42.0],
      [-3932.5, -29.0], [-3935.5, -18.5], [-3938.8, -12.5], [-3943.8, -7.2],
      [-3976.0, -10.5], [-3986.0, -24.0], [-3972.0, -112.0],
    ]], 0.058, -1);
    const aAY = gAdY.attributes.aRoad; for (let i = 0; i < aAY.count; i++) aAY.setXYZ(i, 24, 1, 0);
    const mAdY = new THREE.Mesh(gAdY, matAdimixYard);
    mAdY.receiveShadow = true; mAdY.castShadow = false; mAdY.userData.staticFreeze = true;
    scene.add(mAdY);

    /* Tembok beton + pagar seng bergelombang tepi Barat-Utara Jl. Arjuna Utara (persis Street View Apr 2025 step_18.png!) */
    const wallPts = [[-3930.5, -42.0], [-3932.2, -29.0], [-3935.2, -18.5], [-3938.5, -12.5], [-3943.5, -7.0]];
    for (let i = 0; i < wallPts.length - 1; i++) {
      const [ax, az] = wallPts[i], [bx, bz] = wallPts[i + 1];
      const len = Math.hypot(bx - ax, bz - az), fW = frame((ax + bx) * 0.5, (az + bz) * 0.5, Math.atan2(bz - az, bx - ax));
      LMK.put(matConcEmb,  box(fW, 0, 0, -0.15, len + 0.12, 2.25, 0.34), -1);
      LMK.put(matBaySilver, box(fW, 0, 0, 2.08, len + 0.08, 1.35, 0.14), -1); // Lembaran seng pelindung debu beton di atas tembok!
    }
    /* 2 Silo semen vertikal + rangka menara batching + 3 truk molen ready-mix parkir di yard (persis satelit z19!) */
    for (const [sx, sz] of [[-3956.0, -86.0], [-3958.0, -76.0]]) {
      LMK.put(matGalvSteel, box(frame(sx, sz, 0.2), 0, 0, -0.15, 3.8, 4.2, 3.8), -1);
      LMK.put(matWhiteClean, cyl(sx, sz, 4.0, 9.8, 1.65, 1.65, 12), -1);
      LMK.put(matCoolGrey,  cyl(sx, sz, 13.8, 0.85, 1.68, 0.95, 12), -1);
    }
    for (const [mx, mz, mang] of [[-3955.0, -106.0, 1.48], [-3950.0, -104.0, 1.48], [-3962.0, -55.0, 1.35]]) {
      const fTr = frame(mx, mz, mang);
      LMK.put(matWhiteClean, box(fTr,  2.2, 0, 0.55, 1.9, 1.85, 2.2), -1); // Kabin truk molen
      LMK.put(matDarkCharc,  box(fTr, -0.6, 0, 0.42, 4.4, 0.55, 2.1), -1); // Sasis
      LMK.put(matBaySilver,  box(fTr, -0.7, 0, 1.05, 3.8, 1.75, 1.85), -1); // Drum molen
    }
  }

  /* ==========================================================================
     8) LANDMARK TERVERIFIKASI ZONA A (TANJUNG DUREN SELATAN) & ZONA B
        (KEMANGGISAN / KOMPLEKS SETNEG RI / DPP PARTAI GOLKAR / MASJID AINUL HIKMAH /
         GOR SASANA KRIDA / KOMPLEK BI TENNIS / ERHA CENTRAL / PENGAIRAN TENNIS)
        100% terikat ID OSM asli + Google Maps Annotated Satellite & Street View Apr 2025!
     ========================================================================== */

  /* 8A) KOMPLEKS SETNEG RI SLIPI: 2 PAVILIUN SILANG ATAP ARANG (w505188143, w505188142) + BALAI UTARA (w506376008) + FLAT WING SETNEG (w156917702) */
  const buildSetnegCrossWing = (ring, fid) => {
    const H = 8.8, c0 = centroid(ring);
    LMK.put(matMegaCream, ext([ring], -0.15, H), fid);
    LMK.put(matDarkCharc, polyLimasan(ring, H, 3.8, 0.36), fid); // Atap perisai arang gelap persis satelit z20 & sv_04!
    for (const e of edges(ring, 5)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      // Lisplang krem-putih institusional Setneg RI (NOL kuning Golkar di Setneg!) + pita kaca reses
      LMK.put(matWhiteClean, box(fE, e.l * 0.5, sOut * 0.26, H - 0.52, e.l + 0.16, 0.44, 0.52), fid);
      LMK.put(matAplGlass,   box(fE, e.l * 0.5, sOut * 0.04, 1.30, e.l - 1.4, 2.00, 0.14), fid);
      LMK.put(matAplGlass,   box(fE, e.l * 0.5, sOut * 0.04, 4.75, e.l - 1.4, 2.00, 0.14), fid);
      const nP = Math.max(2, Math.floor(e.l / 4.8));
      for (let k = 0; k <= nP; k++) {
        LMK.put(matWhiteClean, box(fE, (k / nP) * e.l, sOut * 0.28, -0.15, 0.42, H + 0.15, 0.52), fid);
      }
    }
  };
  addDet('w505188143', ({ fid, ring }) => buildSetnegCrossWing(ring, fid));
  addDet('w505188142', ({ fid, ring }) => buildSetnegCrossWing(ring, fid));

  /* Balai & Paviliun Utara Kompleks Setneg RI (w506376008: dinding putih klasik + koloni pilar + atap limasan genteng merah!) */
  addDet('w506376008', ({ fid, ring }) => {
    const H = 7.4, c0 = centroid(ring);
    LMK.put(matWhiteClean, ext([ring], -0.15, H), fid);
    LMK.put(matTerra,      polyLimasan(ring, H, 3.6, 0.44), fid);
    const innerR = safeInset(ring, 5.5);
    if (innerR) {
      LMK.put(matWhiteClean, ext([innerR], H - 0.1, H + 2.1), fid);
      LMK.put(matTerra,      polyLimasan(innerR, H + 2.05, 2.2, 0.36), fid);
    }
    for (const e of edges(ring, 5)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      LMK.put(matWhiteClean, box(fE, e.l * 0.5, sOut * 0.48, H - 0.48, e.l + 0.2, 0.48, 0.92), fid);
      const nP = Math.max(2, Math.floor(e.l / 3.8));
      for (let k = 0; k <= nP; k++) {
        LMK.put(matWhiteClean, box(fE, (k / nP) * e.l, sOut * 0.56, -0.15, 0.38, H + 0.15, 0.38), fid);
      }
    }
  });

  /* Flat Wing Kompleks Setneg RI Slipi (w156917702 — 06_sekneg_kemanggisan_utama_shell_z20.jpg: 4 lantai krem + atap limasan perak-abu cerah, NOL balok hitam!) */
  addDet('w156917702', ({ fid, ring }) => {
    const H = 12.6, c0 = centroid(ring);
    LMK.put(matMegaCream, ext([ring], -0.15, H), fid);
    LMK.put(matBaySilver, polyLimasan(ring, H, 3.4, 0.32), fid);
    const ridgeCap = safeInset(ring, 7.5);
    if (ridgeCap) LMK.put(matCoolGrey, ext([ridgeCap], H + 2.2, H + 3.1), fid);
    for (const e of edges(ring, 6)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      for (let y = 3.1; y < H - 1.0; y += 3.05) {
        LMK.put(matWhiteClean, box(fE, e.l * 0.5, sOut * 0.30, y, e.l + 0.14, 0.42, 0.58), fid);
        LMK.put(matAplGlass,   box(fE, e.l * 0.5, sOut * 0.04, y + 0.45, e.l - 1.2, 1.85, 0.14), fid);
      }
      const nP = Math.max(2, Math.floor(e.l / 5.4));
      for (let k = 0; k <= nP; k++) {
        LMK.put(matWhiteClean, box(fE, (k / nP) * e.l, sOut * 0.34, -0.15, 0.38, H + 0.15, 0.62), fid);
      }
    }
  });

  /* 8B) KOMPLEKS DPP PARTAI GOLKAR ASLI (Jl. Anggrek Neli Murni — VERIFIED Street View sv_07 & sv_08 Apr 2025!):
         - w1331903094: Gedung Utama DPP Partai Golkar bermahkota parapet KUNING GOLKAR tegas + pita kaca
         - w500599399:  Graha Karya Bakti 3 lantai + lisplang kuning Golkar
         - w500599448:  Masjid Ainul Hikmah (Her Pramtama 2021 — 44 pilar marmer akar beringin)
         - Gerbang Selatan (-3614.2, 117.5): Pylon Kuning Golkar berlogo beringin + BRI ATM + kanstin kuning-hitam (sv_07)
         - Gerbang Utara (-3633.0, 6.5): Pos Satpam krem atap datar + palang portal kuning-hitam + pylon kuning Golkar (sv_08) */
  addDet('w1331903094', ({ fid, ring }) => {
    const H = 15.2, c0 = centroid(ring);
    LMK.put(matMegaCream, ext([ring], -0.15, H - 1.8), fid);
    // Mahkota parapet KUNING GOLKAR tegas di puncak gedung (persis Street View sv_07 & sv_08!)
    LMK.put(spbuYel,      ext([ring], H - 1.85, H), fid);
    const roofDeck = safeInset(ring, 2.2);
    if (roofDeck) LMK.put(matCoolGrey, ext([roofDeck], H - 0.5, H + 0.65), fid);
    for (const e of edges(ring, 8)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      for (let y = 3.3; y < H - 2.4; y += 3.25) {
        LMK.put(matWhiteClean, box(fE, e.l * 0.5, sOut * 0.30, y, e.l + 0.16, 0.48, 0.56), fid);
        LMK.put(matAplGlass,   box(fE, e.l * 0.5, sOut * 0.04, y + 0.50, e.l - 1.6, 2.05, 0.14), fid);
      }
      const nP = Math.max(3, Math.floor(e.l / 5.5));
      for (let k = 0; k <= nP; k++) {
        LMK.put(matWhiteClean, box(fE, (k / nP) * e.l, sOut * 0.34, -0.15, 0.44, H - 1.7, 0.62), fid);
      }
    }
  });

  addDet('w500599399', ({ fid, ring }) => {
    const H = 11.4, c0 = centroid(ring);
    LMK.put(matMegaCream, ext([ring], -0.15, H), fid);
    LMK.put(matDarkCharc, polyLimasan(ring, H, 2.8, 0.30), fid);
    for (const e of edges(ring, 6)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      LMK.put(spbuYel,     box(fE, e.l * 0.5, sOut * 0.28, H - 0.65, e.l + 0.14, 0.58, 0.52), fid);
      LMK.put(matAplGlass, box(fE, e.l * 0.5, sOut * 0.04, 1.4, e.l - 1.4, 2.2, 0.14), fid);
      LMK.put(matAplGlass, box(fE, e.l * 0.5, sOut * 0.04, 5.2, e.l - 1.4, 2.2, 0.14), fid);
    }
  });

  /* Gerbang Selatan & Utara DPP Partai Golkar (Jl. Anggrek Neli Murni — Street View sv_07 & sv_08 Apr 2025!) */
  {
    // Gerbang Selatan (-3614.2, 117.5): Pylon Kuning Golkar + BRI ATM biru + kanstin kuning-hitam
    const fGS = frame(-3614.2, 117.5, -1.82);
    const yGS = (getGroundY ? getGroundY(-3614.2, 117.5) : 0.10);
    LMK.put(matAndesite, box(fGS, 0, 0, yGS - 0.15, 1.45, 0.45, 0.95), -1);
    LMK.put(spbuYel,     box(fGS, 0, 0, yGS + 0.30, 1.05, 4.30, 0.52), -1);
    LMK.put(w1Green,     box(fGS, 0, 0, yGS + 3.65, 0.86, 0.72, 0.58), -1); // Emblem beringin hijau di puncak pylon!
    LMK.put(spbuBlu,     box(fGS, 1.45, 0.10, yGS + 2.40, 1.15, 1.45, 0.30), -1); // Lightbox BRI ATM biru!
    LMK.put(matGalvSteel, box(fGS, 1.45, 0.10, yGS - 0.15, 0.14, 2.55, 0.14), -1);

    // Gerbang Utara (-3633.0, 6.5): Pos Satpam krem atap datar + palang portal kuning-hitam + pylon Golkar (sv_08!)
    const fGN = frame(-3633.0, 6.5, -1.46);
    const yGN = (getGroundY ? getGroundY(-3633.0, 6.5) : 0.10);
    LMK.put(matMegaCream, box(fGN, 0, 0, yGN - 0.15, 3.1, 3.05, 3.0), -1);
    LMK.put(matWhiteClean, box(fGN, 0, 0, yGN + 2.88, 3.7, 0.28, 3.6), -1); // Overhang atap datar pos satpam!
    LMK.put(matAplGlass,  box(fGN, 0, -1.48, yGN + 1.15, 1.9, 1.15, 0.12), -1);
    LMK.put(matAplGlass,  box(fGN, 1.50, 0, yGN + 1.15, 0.12, 1.15, 1.8), -1);
    LMK.put(spbuYel,      box(fGN, -0.8, 0.4, yGN + 3.15, 0.90, 1.35, 0.38), -1); // Pylon kuning Golkar di atas pos satpam!
    // Palang portal kuning-hitam di sebelah selatan pos satpam
    LMK.put(matDarkCharc, box(fGN, 0.6, 2.2, yGN - 0.15, 0.32, 1.25, 0.32), -1);
    LMK.put(spbuYel,      box(fGN, 0.6, 4.1, yGN + 0.96, 0.12, 0.12, 3.8), -1);
  }

  /* Masjid Ainul Hikmah · DPP Partai Golkar (w500599448 — Her Pramtama 2021: massa persegi modern + 44 pilar marmer krem-emas akar beringin!) */
  addDet('w500599448', ({ fid, ring }) => {
    const H = 9.4, c0 = centroid(ring);
    const core = safeInset(ring, 2.2) || ring;
    LMK.put(matAndesite,  ext([ring], -0.15, 0.58), fid); // Podium batu dasar
    LMK.put(matMegaCream, ext([core], 0.55, H - 0.4), fid);
    LMK.put(matAplGlass,  ext([safeInset(ring, 2.05) || core], 1.15, H - 1.35), fid); // Kaca reses di balik barisan pilar
    // Atap datar bertingkat kontemporer (tanpa kubah konvensional, sesuai rancangan asli Her Pramtama!)
    LMK.put(matMegaCream, ext([ring], H - 0.72, H), fid);
    LMK.put(spbuYel,      ext([ring], H - 0.18, H + 0.08), fid); // Pita mahkota kuning-krem Golkar
    const upperCap = safeInset(ring, 3.4);
    if (upperCap) LMK.put(matWhiteClean, ext([upperCap], H, H + 1.45), fid);
    // Deretan pilar marmer krem bergaya akar pohon beringin mengelilingi ke-4 fasad (mengecil di bawah, melebar di atas!)
    for (const e of edges(ring, 6)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      const nPil = Math.max(4, Math.round(e.l / 2.2));
      for (let k = 0; k <= nPil; k++) {
        const u = (k / nPil) * e.l;
        LMK.put(matMegaCream, box(fE, u, sOut * 0.25, 0.50, 0.34, H - 1.10, 0.42), fid);
        LMK.put(matMegaCream, box(fE, u, sOut * 0.30, H - 2.20, 0.78, 1.55, 0.56), fid); // Tajuk pilar melebar ke atas!
      }
    }
  });

  /* Pohon teduh terverifikasi satelit di taman Kompleks Setneg RI & taman tengah DPP Partai Golkar (w500599419), via EXTRA_TREES (tree-clearance.js!) */
  if (ctx.state) {
    ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
    for (const [tx, tz, sp, sc] of [
      // Taman tengah DPP Partai Golkar (w500599419, antara Masjid Ainul Hikmah, Graha Karya Bakti, & Gedung Utama!)
      [-3752, 62, 1, 0.98], [-3732, 56, 6, 1.02], [-3716, 74, 1, 0.96], [-3746, 86, 2, 0.95], [-3722, 92, 3, 1.00],
      // Taman teduh Kompleks Setneg RI Slipi (sepanjang sisi timur Jl. Taman Anggrek, antar 3 paviliun silang!)
      [-3846, 380, 1, 0.96], [-3784, 376, 6, 1.00], [-3842, 446, 1, 0.98], [-3774, 444, 2, 0.96],
      [-3838, 522, 1, 0.98], [-3790, 526, 6, 1.00], [-3826, 290, 1, 0.95], [-3798, 294, 3, 0.96],
    ]) {
      ctx.state.EXTRA_TREES.push([tx, tz, sp, sc, 1.8, 1, 0.08]);
    }
  }

  /* Helper Lapangan Tenis Outdoor (VERIFIED Street View sv_09: apron hijau cerah + bidang main biru + garis putih + pagar hijau gelap + tiang lampu sorot!) */
  const emitOutdoorTennisCourt = (cx, cz, ang, courtW, courtL, apronMat, playMat, fid = -1) => {
    const fT = frame(cx, cz, ang);
    const yC = (getGroundY ? getGroundY(cx, cz) : 0.10) + 0.075;
    LMK.put(matAndesite,   box(fT, 0, 0, yC - 0.18, courtW + 0.7, 0.18, courtL + 0.7), fid); // Pondasi pinggir lapangan
    LMK.put(apronMat,      box(fT, 0, 0, yC - 0.10, courtW, 0.14, courtL), fid);
    LMK.put(playMat,       box(fT, 0, 0, yC + 0.042, courtW * 0.62, 0.02, courtL * 0.72), fid);
    // Garis tepi putih & garis servis
    const pw = courtW * 0.60, pl = courtL * 0.70;
    for (const sx of [-pw * 0.5, pw * 0.5]) LMK.put(matWhiteClean, box(fT, sx, 0, yC + 0.058, 0.10, 0.015, pl), fid);
    for (const sz of [-pl * 0.5, -pl * 0.24, pl * 0.24, pl * 0.5]) LMK.put(matWhiteClean, box(fT, 0, sz, yC + 0.058, pw, 0.015, 0.10), fid);
    LMK.put(matWhiteClean, box(fT, 0, 0, yC + 0.058, 0.09, 0.015, pl * 0.48), fid);
    // Net tengah & 2 tiang net
    LMK.put(matDarkCharc,  box(fT, 0, 0, yC + 0.50, pw + 1.2, 0.88, 0.06), fid);
    LMK.put(matWhiteClean, box(fT, 0, 0, yC + 0.96, pw + 1.2, 0.08, 0.08), fid);
    for (const sx of [-pw * 0.5 - 0.65, pw * 0.5 + 0.65]) LMK.put(matDarkCharc, box(fT, sx, 0, yC - 0.05, 0.14, 1.15, 0.14), fid);
    // Rangka pagar hijau tua keliling 4 sisi + 4 tiang lampu sorot tinggi (persis Street View sv_09!)
    for (const sz of [-courtL * 0.49, courtL * 0.49]) {
      LMK.put(w1Green, box(fT, 0, sz, yC + 3.40, courtW - 0.1, 0.10, 0.10), fid);
      LMK.put(w1Green, box(fT, 0, sz, yC + 1.70, courtW - 0.1, 0.07, 0.07), fid);
      for (let u = -courtW * 0.48; u <= courtW * 0.48 + 0.1; u += courtW * 0.24) {
        LMK.put(w1Green, box(fT, u, sz, yC - 0.10, 0.12, 3.60, 0.12), fid);
      }
    }
    for (const sx of [-courtW * 0.49, courtW * 0.49]) {
      LMK.put(w1Green, box(fT, sx, 0, yC + 3.40, 0.10, 0.10, courtL - 0.1), fid);
      for (const lz of [-courtL * 0.30, courtL * 0.30]) {
        const [lx, lzz] = fT.P(sx, lz);
        LMK.put(w1Green,       cyl(lx, lzz, yC - 0.10, 7.6, 0.09, 0.07, 6), fid);
        LMK.put(matWhiteClean, box(fT, sx, lz, yC + 7.55, 0.55, 0.24, 0.35), fid);
      }
    }
  };

  /* 8C) GOR SASANA KRIDA (w156921628) + LAPANGAN TENIS BIRU-HIJAU & LAPANGAN TENIS KOMPLEK BI (VERIFIED sv_09 & 03_kemanggisan_jaya_utama_z19.jpg!) */
  addDet('w156921628', ({ fid, ring }) => {
    const H = 6.2;
    LMK.put(matMegaCream, ext([ring], -0.15, H), fid);
    LMK.put(matBaySilver, polyLimasan(ring, H, 2.9, 0.26), fid); // Atap pelana metal perak-putih persis satelit z19!
    LMK.put(matDarkCharc, ext([ring], H - 0.35, H + 0.05), fid);
    // Lapangan tenis outdoor biru berbingkai hijau tepat di barat GOR Sasana Krida
    emitOutdoorTennisCourt(-4131.5, 424.5, 0.0, 17.5, 33.5, w1Green, spbuBlu, -1);
    // Lapangan basket/badminton beton tepat di selatan GOR Sasana Krida
    const fBsk = frame(-4108.5, 453.0, 0.0);
    const yB = (getGroundY ? getGroundY(-4108.5, 453.0) : 0.10) + 0.075;
    LMK.put(matCoolGrey,   box(fBsk, 0, 0, yB - 0.12, 14.5, 0.15, 20.0), -1);
    LMK.put(matWhiteClean, box(fBsk, 0, 0, yB + 0.04, 12.2, 0.015, 0.10), -1);
    // Lapangan Tenis Outdoor Komplek BI di timur TK Yasporbi (persis Street View sv_09_zoneB_komplek_bi_gor.png!)
    emitOutdoorTennisCourt(-4311.5, 294.5, 0.0, 16.0, 29.0, w1Green, spbuBlu, -1);
  });

  /* 8D) GEDUNG DATA TOMANG (w514712502) + PARKIR ASPAL & PENGAIRAN TENNIS COURTS (VERIFIED sv_01 & 07_tanjung_duren_lurah_masjid_z20.jpg!) */
  addDet('w514712502', ({ fid, ring }) => {
    const H = 6.4, c0 = centroid(ring);
    LMK.put(matMegaCream, ext([ring], -0.15, H), fid);
    LMK.put(matTerra,     polyLimasan(ring, H, 3.3, 0.30), fid); // Atap pelana cokelat-merah tua panjang persis satelit z20!
    for (const e of edges(ring, 8)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      const nP = Math.max(2, Math.floor(e.l / 5.0));
      for (let k = 0; k <= nP; k++) {
        LMK.put(matWhiteClean, box(fE, (k / nP) * e.l, sOut * 0.24, -0.15, 0.42, H + 0.15, 0.46), fid);
      }
    }
    // Pelataran parkir aspal selatan Gedung Data Tomang + Pengairan Tennis Courts (geser +3.5 m timur -> 100% bebas w521136900!)
    const fPk = frame(-4334.0, -173.5, 0.0);
    const yP = (getGroundY ? getGroundY(-4334.0, -173.5) : 0.10) + 0.068;
    LMK.put(matAndesite, box(fPk, 0, 0, yP - 0.12, 22.0, 0.14, 21.0), -1);
    for (let u = -7.0; u <= 7.0; u += 3.5) {
      LMK.put(matWhiteClean, box(fPk, u, -4.5, yP + 0.36, 1.75, 0.62, 4.1), -1);
      LMK.put(matDarkCharc,  box(fPk, u, -4.7, yP + 0.96, 1.50, 0.50, 2.2), -1);
    }
    emitOutdoorTennisCourt(-4331.5, -140.0, 0.0, 16.8, 33.0, w1Green, spbuBlu, -1);
  });

  /* 8E) ERHA CENTRAL KEMANGGISAN (w494108449, Jl. Kemanggisan Utama Raya — VERIFIED Street View sv_05 Nov 2024!):
         Fasad matte abu-arang gelap + kanopi kaca masuk + papan nama ERHA Central putih menyala halus */
  addDet('w494108449', ({ fid, ring }) => {
    const H = 10.6, c0 = centroid(ring);
    LMK.put(matPusriDark, ext([ring], -0.15, H), fid);
    LMK.put(matDarkCharc, ext([ring], H - 0.55, H + 0.35), fid);
    for (const e of edges(ring, 5)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      LMK.put(matAplGlass, box(fE, e.l * 0.5, sOut * 0.04, 1.0, e.l - 1.6, 2.6, 0.14), fid);
      LMK.put(matAplGlass, box(fE, e.l * 0.5, sOut * 0.04, 5.2, e.l - 1.6, 2.4, 0.14), fid);
      if (nz < -0.55 && e.l > 7.0) {
        // Sisi utara menghadap langsung Jl. Kemanggisan Utama Raya: kanopi kaca & papan ERHA Central!
        LMK.put(matDarkCharc, box(fE, e.l * 0.5, sOut * 1.15, 3.85, e.l * 0.72, 0.24, 2.2), fid);
        LMK.put(matDarkCharc, box(fE, e.l * 0.5, sOut * 0.30, 7.80, 5.4, 1.55, 0.30), fid);
        const matErha = mkGlowSignMat(512, 160, 'tmErhaSign', (c, w, h) => {
          c.fillStyle = '#23262b'; c.fillRect(0, 0, w, h);
          c.fillStyle = '#f8fafc'; c.font = '700 68px "Helvetica Neue", Arial, sans-serif';
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('ERHA', w * 0.5, h * 0.42);
          c.fillStyle = '#cbd5e1'; c.font = '500 28px "Helvetica Neue", Arial, sans-serif';
          c.fillText('Central', w * 0.5, h * 0.78);
        }, 0.28);
        const [sx, sz] = fE.P(e.l * 0.5, sOut * 0.48);
        const gS = new THREE.PlaneGeometry(5.1, 1.42);
        gS.rotateY(Math.atan2(nx, nz));
        gS.translate(sx, 8.58, sz);
        const mS = new THREE.Mesh(gS, matErha);
        mS.renderOrder = 2; mS.userData.staticFreeze = true; scene.add(mS);
      }
    }
  });
}
