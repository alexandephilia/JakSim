import * as THREE from 'three';
import { createGroundGrammar } from './ground-grammar.js';
import { measure3DText, put3DText } from './text-3d.js';
import { initArjunaCorridorDetails } from './arjuna-corridor-details.js';
import { initKemanggisanJayaOverhaul } from './kemanggisan-jaya-overhaul.js';
import { initArjunaResidentialOverhaul } from './arjuna-residential-overhaul.js';
import { initArjunaMegaRearOverhaul } from './arjuna-mega-rear-overhaul.js';
import { initKemanggisanCivicLandmarks } from './kemanggisan-civic-landmarks.js';
import { parkVehicle } from '../../sim/parked-cars.js';

/**
 * Koridor Elevated Tol Jakarta–Merak (+4.65 m) + Jl. Arjuna Utara & Jl. Arjuna Selatan (lower ~0.49 m)
 * + Twin-Barrel Box Underpass Kelurahan Tanjung Duren Selatan (w406822994).
 *
 * Seluruh geometri ditarik LANGSUNG dari poliline & fungsi elevasi `ROADS` (rd.pl, rd.yfn(s))
 * sehingga tembok penahan, pagar wire-mesh, guardrail W-beam, median Jersey planter,
 * lampu PJU tol lengan ganda, semak berbunga, dan chevron kuning-hitam menyatu 0.000 m celah!
 */
export function* initTolMerakArjunaCorridor(ctx) {
  const { frame, ext, hip, polyLimasan, safeInset, hollowParapet } = ctx.LK;
  const {
    LMK, ROADS, U, addDet, archSolidPBR, box, centroid, cyl, edges, flatPoly, getGroundY, groundMat, lbGlow,
    matAndesite, matAplGlass, matCoolGrey, matDarkCharc, matTerra, matWhiteClean, mkGlowSignMat,
    patch, rep, scene, spbuBlu, spbuRed, spbuYel, subdividedFlatPoly, tileM, w1Champ, w1Green, w1Pool, w1SkyGlass, woodLM,
  } = ctx;

  ctx.CUSTOM_STERILE_RECTS = ctx.CUSTOM_STERILE_RECTS || [];
  ctx.CUSTOM_STERILE_RECTS.push(
    [-3945, -3895,  -32,  34], // Zona portal & kolong Terowongan Underpass Tanjung Duren Selatan
    [-4034, -3966,   80, 144], // Lapangan parkir aspal timur PT Pupuk Indonesia (bebas tenda/turf acak!)
    [-3986, -3924, -158, -14], // Yard beton & batching plant PT Adimix RMC Plant Tomang
    [-4096, -3970, -186, -16], // Kompleks 5-Bay Paviliun Jl. Tanjung Duren Timur I No. 1 (termasuk Bay 1 & sayap timur!)
    [-4235, -4065,  115, 226], // Kompleks Hotel Mega Anggrek & Convention (full lot + east parking + front median)
    [-4146, -4094,  404, 470], // GOR Sasana Krida + lapangan tenis biru & basket Komplek BI
    [-4324, -4298,  276, 314], // Lapangan tenis outdoor Komplek BI (Street View sv_09, timur TK Yasporbi!)
    [-4352, -4314, -188, -114], // Parkir selatan & Pengairan Tennis Courts (Gedung Data Tomang)
    [-3854, -3772,  316, 512], // Kompleks Setneg RI Slipi (bebas tenda PKL & tiang nyasar!)
    [-3800, -3655,   58, 175], // Kompleks DPP Partai Golkar & Graha Karya Bakti
  );
  ctx.CUSTOM_NO_TREE_RECTS = ctx.CUSTOM_NO_TREE_RECTS || [];
  ctx.CUSTOM_NO_TREE_RECTS.push(
    [-4096, -3970, -154, -16], // Kompleks 5-Bay (Bays 2–5 + sayap timur): nol pohon liar menembus atap pelana!
    [-4070, -3996, -188, -168], // Bay 1 Utara: nol pohon liar di atas atap (celah courtyard -167..-154 terbuka untuk 5 pohon terverifikasi satelit!)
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
    polygonOffsetFactor: 0,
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
    yield;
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
    yield;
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
  yield;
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

    /* Dinding dalam kiri & kanan, pilar tengah hijau, dan plafon beton gelap strictly disjoint y <= 3.92 m (< 4.652 m aspal!) */
    LMK.put(matConcEmb,     ext([skewStripRing(-5.95, -5.35)], 0.0, 3.74), -1);
    LMK.put(matConcEmb,     ext([skewStripRing( 5.35,  5.95)], 0.0, 3.74), -1);
    LMK.put(matPortalGreen, ext([skewStripRing(-0.32,  0.32)], 0.0, 3.74), -1);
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

    /* 5) MURAL PENUH SEPANJANG TEMBOK PENAHAN TOL JAKARTA-TANGERANG (UTARA & SELATAN):
          Mengikuti poliline lengkung & profil elevasi `yfn(s)` 0.000 m celah di KE-6 ruas tol
          (w509530222, w406822996, w406822995 di Jl. Arjuna Utara; w509530221, w406822998, w406822997 di Jl. Arjuna Selatan),
          otomatis melewati mulut terowongan twin-barrel (distUnderpass < 8.6 m) & menyesuaikan tinggi tembok landai barat! */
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
      c.fillStyle = 'rgba(22,26,28,0.34)'; c.fillRect(0, 0, w, 14);
      c.fillStyle = 'rgba(30,30,26,0.24)'; c.fillRect(0, h - 18, w, 18);
    }, 0.045);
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
      c.fillStyle = 'rgba(22,26,28,0.32)'; c.fillRect(0, 0, w, 12);
      c.fillStyle = 'rgba(30,30,26,0.22)'; c.fillRect(0, h - 16, w, 16);
    }, 0.045);
    matMuralWest.roughness = 0.86;

    /* Mural Betawi Ondel-Ondel, Bajaj Oranye, & Gigi Balang untuk bentang panjang tengah-barat Jl. Arjuna Utara & Selatan */
    const matMuralBetawi = mkGlowSignMat(1024, 256, 'muralArjunaBetawiOndel', (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, '#f0d890'); grad.addColorStop(0.5, '#e8ece2'); grad.addColorStop(1, '#bfe0e8');
      c.fillStyle = grad; c.fillRect(0, 0, w, h);
      /* Pita Gigi Balang hijau-kuning khas Betawi di tepi atas */
      c.fillStyle = '#1f7a44'; c.fillRect(0, 0, w, 28);
      c.fillStyle = '#f2c21a';
      for (let x = 0; x < w; x += 32) {
        c.beginPath(); c.moveTo(x, 28); c.lineTo(x + 16, 48); c.lineTo(x + 32, 28); c.closePath(); c.fill();
      }
      /* Pasangan Ondel-Ondel (merah & putih) dengan mahkota kembang kelapa warna-warni */
      const drawOndel = (cx, faceCol, robeCol) => {
        c.fillStyle = robeCol; c.fillRect(cx - 38, 138, 76, 100);
        c.fillStyle = '#f2be1a'; c.fillRect(cx - 38, 152, 76, 14);
        c.fillStyle = faceCol; c.beginPath(); c.arc(cx, 108, 30, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#14161a'; c.beginPath(); c.arc(cx - 10, 104, 4, 0, Math.PI * 2); c.arc(cx + 10, 104, 4, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#e02828'; c.lineWidth = 3;
        for (let k = -3; k <= 3; k++) {
          c.strokeStyle = ['#e83030', '#f2be1a', '#24a04e', '#1c7cd6'][Math.abs(k) % 4];
          c.beginPath(); c.moveTo(cx + k * 6, 82); c.lineTo(cx + k * 14, 52 + Math.abs(k) * 3); c.stroke();
        }
      };
      drawOndel(118, '#d42c24', '#1d4d8f');
      drawOndel(224, '#f5ece0', '#c82c58');
      /* Teks jalan & kelurahan di tengah */
      c.fillStyle = '#14385c'; c.font = '900 36px Georgia, serif'; c.textAlign = 'center';
      c.fillText('KEMANGGISAN · ARJUNA', 515, 104);
      c.fillStyle = '#c83424'; c.font = '800 24px "Helvetica Neue", Arial, sans-serif';
      c.fillText('BUDAYA BETAWI · JAKARTA BARAT', 515, 146);
      /* Ilustrasi Bajaj Oranye Jakarta + Monas siluet di kanan */
      c.fillStyle = '#f2781c'; c.fillRect(730, 144, 118, 66);
      c.fillStyle = '#1c242c'; c.fillRect(746, 154, 44, 28); c.fillRect(800, 154, 34, 28);
      c.beginPath(); c.arc(756, 214, 18, 0, Math.PI * 2); c.arc(824, 214, 18, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#1e5c42'; c.fillRect(910, 82, 22, 134);
      c.fillStyle = '#f2be1a'; c.beginPath(); c.arc(921, 74, 12, 0, Math.PI * 2); c.fill();
      /* Pita bata & pelapukan bawah */
      c.fillStyle = '#204a6c'; c.fillRect(0, h - 28, w, 28);
      c.fillStyle = 'rgba(20,22,26,0.22)'; c.fillRect(0, h - 14, w, 14);
    }, 0.045);
    matMuralBetawi.roughness = 0.86;

    /* Mural Tropis Hijau & Geometris Kontemporer (variasi modern street-art Jakarta Barat!) */
    const matMuralHijau = mkGlowSignMat(1024, 256, 'muralArjunaHijau', (c, w, h) => {
      c.fillStyle = '#1d6c52'; c.fillRect(0, 0, w, h);
      /* Pita geometris koral, kuning, & biru langit menyilang modern */
      c.fillStyle = '#e85d3f';
      c.beginPath(); c.moveTo(0, 175); c.lineTo(310, 40); c.lineTo(420, 40); c.lineTo(140, 256); c.lineTo(0, 256); c.closePath(); c.fill();
      c.fillStyle = '#f2be22';
      c.beginPath(); c.moveTo(260, 256); c.lineTo(540, 34); c.lineTo(640, 34); c.lineTo(390, 256); c.closePath(); c.fill();
      c.fillStyle = '#2c9cc4';
      c.beginPath(); c.moveTo(640, 256); c.lineTo(860, 20); c.lineTo(1024, 20); c.lineTo(1024, 256); c.closePath(); c.fill();
      /* Siluet dedaunan palem/monstera tropis */
      c.fillStyle = '#144432';
      for (let i = 0; i < 6; i++) {
        const lx = 80 + i * 170;
        c.beginPath(); c.ellipse(lx, 185, 42, 74, (i % 2 ? 0.35 : -0.35), 0, Math.PI * 2); c.fill();
      }
      /* Tipografi bersih */
      c.fillStyle = '#f8f9f4'; c.font = '900 38px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center';
      c.fillText('HIJAUKAN JAKARTA', 512, 114);
      c.fillStyle = '#fef0a8'; c.font = '700 22px "Helvetica Neue", Arial, sans-serif';
      c.fillText('KORIDOR ARJUNA  ·  JAGA KEBERSIHAN & KETERTIBAN', 512, 162);
      c.fillStyle = 'rgba(18,22,24,0.30)'; c.fillRect(0, 0, w, 12);
      c.fillStyle = 'rgba(20,24,22,0.26)'; c.fillRect(0, h - 18, w, 18);
    }, 0.045);
    matMuralHijau.roughness = 0.86;

    /* Pita mural barrier beton rendah untuk bentang barat landai (x = -4449..-4140, tinggi 0.50..1.55 m — NOL gambar tergepeng!) */
    const matMuralLowBand = mkGlowSignMat(1024, 128, 'muralArjunaLowBand', (c, w, h) => {
      c.fillStyle = '#ece8da'; c.fillRect(0, 0, w, h);
      /* Pita Gigi Balang Betawi hijau-kuning-oranye + pola ombak biru Jakarta */
      c.fillStyle = '#1e7844'; c.fillRect(0, 0, w, 26);
      c.fillStyle = '#f2be1a';
      for (let x = 0; x < w; x += 32) {
        c.beginPath(); c.moveTo(x, 26); c.lineTo(x + 16, 46); c.lineTo(x + 32, 26); c.closePath(); c.fill();
      }
      c.fillStyle = '#287ea8'; c.fillRect(0, 88, w, 40);
      c.fillStyle = '#e85a38';
      for (let x = 16; x < w; x += 128) {
        c.beginPath(); c.arc(x + 32, 66, 16, 0, Math.PI * 2); c.fill();
      }
      c.fillStyle = '#163858'; c.font = '900 26px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center';
      c.fillText('JAKARTA BARAT  ·  TANJUNG DUREN  ·  KEMANGGISAN  ·  BERSIH & HIJAU', w * 0.5, 74);
      c.fillStyle = 'rgba(20,22,26,0.22)'; c.fillRect(0, h - 12, w, 12);
    }, 0.045);
    matMuralLowBand.roughness = 0.86;

    /* Bangun 5 mesh mural batched melengkung mengikuti poliline & yfn(s) persis di KE-6 ruas Tol Utara & Selatan! */
    const muralBuckets = [
      { mat: matMuralEast,    P: [], N: [], UV: [], I: [], tileL: 24.0 },
      { mat: matMuralWest,    P: [], N: [], UV: [], I: [], tileL: 24.0 },
      { mat: matMuralBetawi,  P: [], N: [], UV: [], I: [], tileL: 26.0 },
      { mat: matMuralHijau,   P: [], N: [], UV: [], I: [], tileL: 26.0 },
      { mat: matMuralLowBand, P: [], N: [], UV: [], I: [], tileL: 18.0 },
    ];
    const pushRibbonQuad = (bk, a, b, c, d, u0, u1) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      const base = bk.P.length / 3;
      bk.P.push(...a, ...b, ...c, ...d);
      for (let k = 0; k < 4; k++) bk.N.push(nx, ny, nz);
      bk.UV.push(u0, 0, u1, 0, u1, 1, u0, 1);
      bk.I.push(base, base + 1, base + 2, base, base + 2, base + 3);
      bk.I.push(base, base + 2, base + 1, base, base + 3, base + 2);
    };

    const emitCurvedWallMurals = (roadList, sideSeed) => {
      let accS = 0;
      const outOff = -5.18; // tepat 4 cm di depan permukaan tembok penahan beton!
      const step = 3.0;
      for (const rd of roadList) {
        if (!rd) continue;
        const pl = rd.pl, yfn = rd.yfn || (() => rd.y0), L = pl.L;
        for (let s = 0; s < L - 0.5; s += step) {
          const s1 = Math.min(L, s + step);
          const segL = s1 - s;
          if (segL < 0.6) continue;
          const p0 = pl.at(s), p1 = pl.at(s1);
          const pm = pl.at(s + segL * 0.5);
          /* Skip bersih mulut terowongan twin-barrel Underpass Tanjung Duren Selatan! */
          if (distUnderpass(pm[0], pm[1]) < 8.6) { accS += segL; continue; }
          const yBot = 0.48;
          const yTop0 = Math.max(yBot, yfn(s) - 0.16);
          const yTop1 = Math.max(yBot, yfn(s1) - 0.16);
          const avgH = ((yTop0 - yBot) + (yTop1 - yBot)) * 0.5;
          if (avgH < 0.36) { accS += segL; continue; }

          const [ox0, oz0] = [p0[0] + (-p0[3]) * outOff, p0[1] + (p0[2]) * outOff];
          const [ox1, oz1] = [p1[0] + (-p1[3]) * outOff, p1[1] + (p1[2]) * outOff];
          /* Pilih mural tinggi (4 motif Betawi/Kelurahan/Hijau bergantian tiap 26 m) atau pita rendah barat! */
          let bkIdx = 4;
          if (avgH >= 1.45) {
            const nearPortal = distUnderpass(pm[0], pm[1]) < 46;
            if (nearPortal) {
              bkIdx = (Math.floor(accS / 24.0) & 1) === 0 ? 0 : 1;
            } else {
              bkIdx = (Math.floor(accS / 26.0) + sideSeed) % 4;
            }
          }
          const bk = muralBuckets[bkIdx];
          const local0 = accS % bk.tileL;
          const rem = bk.tileL - local0;
          if (segL <= rem + 1e-4) {
            pushRibbonQuad(
              bk,
              [ox0, yBot, oz0], [ox1, yBot, oz1],
              [ox1, yTop1, oz1], [ox0, yTop0, oz0],
              local0 / bk.tileL, Math.min(1.0, (local0 + segL) / bk.tileL)
            );
          } else {
            const frac = rem / segL;
            const oxm = ox0 + (ox1 - ox0) * frac, ozm = oz0 + (oz1 - oz0) * frac;
            const ytm = yTop0 + (yTop1 - yTop0) * frac;
            pushRibbonQuad(
              bk,
              [ox0, yBot, oz0], [oxm, yBot, ozm],
              [oxm, ytm, ozm], [ox0, yTop0, oz0],
              local0 / bk.tileL, 1.0
            );
            pushRibbonQuad(
              bk,
              [oxm, yBot, ozm], [ox1, yBot, oz1],
              [ox1, yTop1, oz1], [oxm, ytm, ozm],
              0.0, Math.min(1.0, (segL - rem) / bk.tileL)
            );
          }
          accS += segL;
        }
      }
    };
    emitCurvedWallMurals(tolNRoads, 0);
    emitCurvedWallMurals(tolSRoads, 2);
    for (const bk of muralBuckets) {
      if (!bk.P.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(bk.P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(bk.N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(bk.UV, 2));
      g.setIndex(bk.I);
      const m = new THREE.Mesh(g, bk.mat);
      m.receiveShadow = true; m.castShadow = false; m.renderOrder = 2; m.userData.staticFreeze = true;
      scene.add(m);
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
  yield;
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
  /* Shared matte clay-tile helper: clones ctx.tileM (uTilePBR, dry roughness 0.64..0.88, ZERO _spAddAS plastic sheen).
     Three.js r180 Material.clone() drops onBeforeCompile/customProgramCacheKey, so copy both explicitly to keep 0 new shader keys. */
  const mkMatteTile = (hex, keyTag) => {
    const m = tileM.clone();
    m.color.setHex(hex);
    m.roughness = 0.88;
    m.metalness = 0.0;
    m.onBeforeCompile = tileM.onBeforeCompile;
    m.customProgramCacheKey = tileM.customProgramCacheKey;
    m.userData = { ...tileM.userData, origKey: keyTag };
    m.needsUpdate = true;
    return m;
  };
  const matMegaCream  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.88, metalness: 0.0 }), 'tmMegaCrm', { scale: 0.42, wetK: 0.24 });
  const matMegaStone  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4e4840, roughness: 0.88, metalness: 0.02 }), 'tmMegaStn', { scale: 0.46, wetK: 0.26 });
  const matMegaTaupe  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8c6d56, roughness: 0.86, metalness: 0.0 }), 'tmMegaTpe', { scale: 0.40, wetK: 0.24 });
  const matMegaFin    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc98350, roughness: 0.82, metalness: 0.0 }), 'tmMegaFin', { scale: 0.40, wetK: 0.22 });
  const matMegaRidge  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc6bfb4, roughness: 0.86, metalness: 0.0 }), 'tmMegaRdgRoof', { scale: 0.42, wetK: 0.20 });
  const matMegaBronze = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4a2721, roughness: 0.52, metalness: 0.28 }), 'tmMegaBrz', { scale: 0.36, wetK: 0.18 });
  const matMegaRoofW  = mkMatteTile(0x6f5d51, 'tmMegaRoofW');   // Weathered taupe-brown matte U-hip (West wing)
  const matMegaRoofE  = mkMatteTile(0x8d5043, 'tmMegaRoofE');   // Dusty rose-terracotta matte H-hip (East wing)
  const matMegaRoofCr = mkMatteTile(0x8d4638, 'tmMegaRoofCr');  // Raised south-spine stair-core crown tile
  const matMegaRoofPv = mkMatteTile(0x4b3328, 'tmMegaRoofPv');  // Courtyard podium pavilion dark-brown pyramid roof
  const matPusriDark  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x565d66, roughness: 0.72, metalness: 0.08 }), 'tmPusriDk', { scale: 0.38, wetK: 0.24 });
  const matBaySilver  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdadcd8, roughness: 0.48, metalness: 0.32 }), 'tmBaySlv',  { scale: 0.45, wetK: 0.22 });
  const matPadelWht   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xeeeff0, roughness: 0.52, metalness: 0.14 }), 'tmPadelW',  { scale: 0.40, wetK: 0.20 });

  /* Build disjoint upward-oriented triangulated faces (guarantees ny >= 0 -> 0% inverted shading or slope overlap). */
  const buildRoofFacesGeo = (faces) => {
    const pos = [];
    const pushTri = (a, b, c) => {
      const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2];
      const acx = c[0] - a[0], acy = c[1] - a[1], acz = c[2] - a[2];
      const ny = abz * acx - abx * acz;
      if (ny < 0) { const t = b; b = c; c = t; }
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    };
    for (const f of faces) {
      for (let i = 1; i < f.length - 1; i++) pushTri(f[0], f[i], f[i + 1]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  };
  const emitRidgeSeg = (a, b, mat, fid, w = 0.28, h = 0.18) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.2) return;
    const g = new THREE.BoxGeometry(w, h, len);
    const dir = new THREE.Vector3(dx, dy, dz).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    g.applyQuaternion(q);
    g.translate((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5 + h * 0.35, (a[2] + b[2]) * 0.5);
    LMK.put(mat, g, fid);
  };
  /* Exact straight-skeleton U-shaped hip roof (equal wing width 2*hw -> 8 planar disjoint faces, 0.000 m overlap). */
  const emitUHipRoof = (fr, uL0, uL1, uR0, uR1, vN, vC, vS, ye, yr, roofMat, ridgeMat, fid) => {
    const hw = (uL1 - uL0) * 0.5;
    const A = fr.P3(uL0, vN, ye), B = fr.P3(uL1, vN, ye), C = fr.P3(uL1, vC, ye), D = fr.P3(uR0, vC, ye);
    const E = fr.P3(uR0, vN, ye), F = fr.P3(uR1, vN, ye), G = fr.P3(uR1, vS, ye), H = fr.P3(uL0, vS, ye);
    const RLN = fr.P3(uL0 + hw, vN + hw, yr), RLS = fr.P3(uL0 + hw, vS - hw, yr);
    const RRS = fr.P3(uR0 + hw, vS - hw, yr), RRN = fr.P3(uR0 + hw, vN + hw, yr);
    LMK.put(roofMat, buildRoofFacesGeo([
      [A, B, RLN], [B, C, RLS, RLN], [C, D, RRS, RLS], [D, E, RRN, RRS],
      [E, F, RRN], [F, G, RRS, RRN], [G, H, RLS, RRS], [H, A, RLN, RLS],
    ]), fid);
    for (const [p0, p1] of [
      [RLN, RLS], [RLS, RRS], [RRS, RRN],
      [A, RLN], [B, RLN], [E, RRN], [F, RRN], [G, RRS], [H, RLS],
    ]) emitRidgeSeg(p0, p1, ridgeMat, fid);
  };
  /* Exact straight-skeleton H-shaped hip roof (equal bar width 2*hw -> 12 planar disjoint faces, 0.000 m overlap). */
  const emitHHipRoof = (fr, uL0, uL1, uR0, uR1, vN, vCN, vCS, vS, ye, yr, roofMat, ridgeMat, fid) => {
    const hw = (uL1 - uL0) * 0.5, vMid = (vCN + vCS) * 0.5;
    const A = fr.P3(uL0, vN, ye),  B = fr.P3(uL1, vN, ye),  C = fr.P3(uL1, vCN, ye), D = fr.P3(uR0, vCN, ye);
    const E = fr.P3(uR0, vN, ye),  F = fr.P3(uR1, vN, ye),  G = fr.P3(uR1, vS, ye),  H = fr.P3(uR0, vS, ye);
    const I = fr.P3(uR0, vCS, ye), J = fr.P3(uL1, vCS, ye), K = fr.P3(uL1, vS, ye),  L = fr.P3(uL0, vS, ye);
    const RLN = fr.P3(uL0 + hw, vN + hw, yr), RLM = fr.P3(uL0 + hw, vMid, yr), RLS = fr.P3(uL0 + hw, vS - hw, yr);
    const RRN = fr.P3(uR0 + hw, vN + hw, yr), RRM = fr.P3(uR0 + hw, vMid, yr), RRS = fr.P3(uR0 + hw, vS - hw, yr);
    LMK.put(roofMat, buildRoofFacesGeo([
      [A, B, RLN], [B, C, RLM, RLN], [C, D, RRM, RLM], [D, E, RRN, RRM],
      [E, F, RRN], [F, G, RRS, RRN], [G, H, RRS], [H, I, RRM, RRS],
      [I, J, RLM, RRM], [J, K, RLS, RLM], [K, L, RLS], [L, A, RLN, RLS],
    ]), fid);
    for (const [p0, p1] of [
      [RLN, RLS], [RRN, RRS], [RLM, RRM],
      [A, RLN], [B, RLN], [E, RRN], [F, RRN], [G, RRS], [H, RRS], [K, RLS], [L, RLS],
    ]) emitRidgeSeg(p0, p1, ridgeMat, fid);
  };
  /* Punched rectangular window + cantilevered taupe Juliette balcony strip on an arbitrary wall segment. */
  const emitMegaBayWall = (fr, u0, v0, u1, v1, outU, outV, yStart, nFloors, flH, nCols, fid, opts = {}) => {
    const { winW = 1.65, winH = 1.72, balcW = 2.05, balcD = 0.58, withRail = true, skipEdge = 0.9 } = opts;
    const dx = u1 - u0, dz = v1 - v0, len = Math.hypot(dx, dz);
    if (len < 2.2 || nCols < 1) return;
    const tx = dx / len, tz = dz / len;
    const [ax, az] = fr.P(u0, v0);
    const fW = frame(ax, az, Math.atan2(fr.u[1] * tx + fr.v[1] * tz, fr.u[0] * tx + fr.v[0] * tz));
    const wnX = fr.u[0] * outU + fr.v[0] * outV, wnZ = fr.u[1] * outU + fr.v[1] * outV;
    const sOut = (fW.v[0] * wnX + fW.v[1] * wnZ) >= 0 ? 1 : -1;
    const usable = Math.max(0.5, len - skipEdge * 2);
    for (let c = 0; c < nCols; c++) {
      const cu = skipEdge + (nCols === 1 ? usable * 0.5 : (c + 0.5) / nCols * usable);
      for (let fl = 0; fl < nFloors; fl++) {
        const yF = yStart + fl * flH;
        /* Dark surround frame + glass pane strictly proud by 0.015 m (zero coplanar glass-vs-frame z-fighting). */
        LMK.put(matDarkCharc, box(fW, cu, sOut * 0.04, yF + 0.55, winW + 0.16, winH + 0.14, 0.10), fid);
        LMK.put(matAplGlass,  box(fW, cu, sOut * 0.09, yF + 0.62, winW, winH, 0.04), fid);
        if (balcD > 0.05) {
          LMK.put(matMegaTaupe, box(fW, cu, sOut * (balcD * 0.5 + 0.04), yF + 0.22, balcW, 0.42, balcD), fid);
          if (withRail) {
            LMK.put(matDarkCharc, box(fW, cu, sOut * (balcD - 0.02), yF + 0.64, balcW - 0.12, 0.68, 0.06), fid);
          }
        }
      }
    }
  };
  /* Signature north-arm elevation from official photo: outer Juliette window + wide center taupe balcony box + tiny inner square window. */
  const emitMegaNorthArmFront = (fr, uArm0, uArm1, vFace, isEastArm, yStart, nFloors, flH, fid) => {
    const fW = frame(...fr.P(uArm0, vFace), fr.a); // -v is North (outward)
    const span = uArm1 - uArm0;
    const uOuter = isEastArm ? span - 2.3 : 2.3;
    const uMid   = span * 0.50;
    const uInner = isEastArm ? 1.8 : span - 1.8;
    for (let fl = 0; fl < nFloors; fl++) {
      const yF = yStart + fl * flH;
      /* Outer tall window + rounded-feel curved taupe sill + black iron rail */
      LMK.put(matDarkCharc, box(fW, uOuter, -0.04, yF + 0.48, 2.05, 1.88, 0.10), fid);
      LMK.put(matAplGlass,  box(fW, uOuter, -0.09, yF + 0.55, 1.88, 1.74, 0.04), fid);
      LMK.put(matMegaTaupe, box(fW, uOuter, -0.34, yF + 0.18, 2.25, 0.36, 0.62), fid);
      LMK.put(matDarkCharc, box(fW, uOuter, -0.60, yF + 0.54, 2.12, 0.72, 0.06), fid);
      /* Center paired window + wide projecting warm-taupe planter box with dark shadow drip band */
      LMK.put(matDarkCharc, box(fW, uMid, -0.04, yF + 0.92, 1.48, 1.32, 0.10), fid);
      LMK.put(matAplGlass,  box(fW, uMid, -0.09, yF + 0.99, 1.32, 1.18, 0.04), fid);
      LMK.put(matMegaTaupe, box(fW, uMid, -0.42, yF + 0.24, 5.45, 0.68, 0.78), fid);
      LMK.put(matMegaStone, box(fW, uMid, -0.44, yF + 0.12, 5.54, 0.12, 0.84), fid);
      /* Inner tiny square service window */
      LMK.put(matDarkCharc, box(fW, uInner, -0.04, yF + 1.38, 0.78, 0.78, 0.10), fid);
      LMK.put(matAplGlass,  box(fW, uInner, -0.09, yF + 1.44, 0.64, 0.64, 0.04), fid);
    }
  };

  /* 7A) HOTEL MEGA ANGGREK & CONVENTION (w156918981 West U-wing & w156917674 East H-wing)
         Verified against Esri World Imagery z19 + official megaanggrek.com exterior photos.
         Strict elevation ladder: landuse <= 0.15 < median lawn 0.188 < lot asphalt 0.195 < sidewalk 0.222 < service 0.302. */
  const buildMegaAnggrekWing = (_ring, fid, isEast) => {
    const wingAng = -0.352;
    const fM = frame(-4150, 175, wingAng);
    const yLot = 0.195;

    if (!isEast) {
      /* === WEST MAIN WING (w156918981): U-SHAPED OPENING NORTH === */
      const uL0 = -56.4, uL1 = -40.4, uR0 = -16.6, uR1 = -0.6;
      const vN = -23.8, vC = 9.8, vS = 25.8;
      const yPod = 6.0, H = 24.4;
      const rectP = (a0, a1, b0, b1) => [fM.P(a0, b0), fM.P(a1, b0), fM.P(a1, b1), fM.P(a0, b1)];
      /* Dark stone ground/mezzanine podium under full U-footprint + open North courtyard + stepped white fascia */
      LMK.put(matMegaStone,  ext([rectP(uL0 + 0.6, uR1 - 0.6, vN + 0.8, vS - 0.2)], -0.15, yPod - 1.15), fid);
      LMK.put(matAplGlass,   ext([rectP(uL0 + 0.45, uR1 - 0.45, vN + 0.55, vN + 1.2)], 0.35, yPod - 1.35), fid);
      for (let pu = uL0 + 1.8; pu <= uR1 - 1.5; pu += 6.2) {
        LMK.put(matMegaStone, box(fM, pu, vN + 0.3, -0.15, 0.72, yPod - 1.1, 0.72), fid);
      }
      LMK.put(matMegaCream,  ext([rectP(uL0 - 0.45, uR1 + 0.45, vN - 0.55, vS + 0.45)], yPod - 1.15, yPod), fid);
      LMK.put(matWhiteClean, ext([rectP(uL0 - 0.60, uR1 + 0.60, vN - 0.70, vS + 0.60)], yPod - 0.42, yPod + 0.14), fid);
      /* Porte-cochere drop-off projection strictly south of w556968502 (v >= -29.2, road starts at v = -30.2) */
      LMK.put(matMegaCream,  box(fM, -28.5, -26.4, 4.75, 14.4, 1.32, 5.4), fid);
      LMK.put(matWhiteClean, box(fM, -28.5, -26.4, 5.38, 14.7, 0.28, 5.6), fid);
      for (const du of [-34.6, -22.4]) {
        LMK.put(matMegaStone, cyl(...fM.P(du, -28.2), -0.15, 4.95, 0.34, 0.32, 8), fid);
      }
      /* 6 upper guestroom stories (3 disjoint cream wings forming the open-north U) */
      const uOuter = [
        fM.P(uL0, vN), fM.P(uL1, vN), fM.P(uL1, vC), fM.P(uR0, vC),
        fM.P(uR0, vN), fM.P(uR1, vN), fM.P(uR1, vS), fM.P(uL0, vS),
      ];
      LMK.put(matMegaCream, ext([uOuter], yPod, H - 1.55), fid);
      /* Stepped overhanging cream crown cornice */
      const cOff = 0.85;
      const uCrownSoff = [
        fM.P(uL0 - 0.4, vN - 0.4), fM.P(uL1 + 0.4, vN - 0.4), fM.P(uL1 + 0.4, vC - 0.4), fM.P(uR0 - 0.4, vC - 0.4),
        fM.P(uR0 - 0.4, vN - 0.4), fM.P(uR1 + 0.4, vN - 0.4), fM.P(uR1 + 0.4, vS + 0.4), fM.P(uL0 - 0.4, vS + 0.4),
      ];
      const uCrown = [
        fM.P(uL0 - cOff, vN - cOff), fM.P(uL1 + cOff, vN - cOff), fM.P(uL1 + cOff, vC - cOff), fM.P(uR0 - cOff, vC - cOff),
        fM.P(uR0 - cOff, vN - cOff), fM.P(uR1 + cOff, vN - cOff), fM.P(uR1 + cOff, vS + cOff), fM.P(uL0 - cOff, vS + cOff),
      ];
      LMK.put(matMegaCream,  ext([uCrownSoff], H - 1.55, H - 1.15), fid);
      LMK.put(matWhiteClean, ext([uCrown], H - 1.15, H), fid);
      /* Punched windows & cantilevered taupe balconies matching official photos */
      const flH = 2.72, yF0 = yPod + 0.25;
      emitMegaNorthArmFront(fM, uL0, uL1, vN, false, yF0, 6, flH, fid); // West arm north face
      emitMegaNorthArmFront(fM, uR0, uR1, vN, true,  yF0, 6, flH, fid); // East arm north face
      emitMegaBayWall(fM, uL1, vN, uL1, vC,  1,  0, yF0, 6, flH, 7, fid); // Inner West arm
      emitMegaBayWall(fM, uL1, vC, uR0, vC,  0, -1, yF0, 6, flH, 6, fid); // Inner South spine
      emitMegaBayWall(fM, uR0, vC, uR0, vN, -1,  0, yF0, 6, flH, 7, fid); // Inner East arm
      emitMegaBayWall(fM, uL0, vN, uL0, vS, -1,  0, yF0, 6, flH, 9, fid); // Outer West flank
      emitMegaBayWall(fM, uR1, vN, uR1, vS,  1,  0, yF0, 6, flH, 9, fid); // Outer East flank
      emitMegaBayWall(fM, uL0, vS, uR1, vS,  0,  1, yF0, 6, flH, 11, fid, { balcD: 0.36 }); // South rear facade
      /* Landscaped open-north U-courtyard podium terrace (y = 6.0 m) + centered dark-brown pyramid-roofed pavilion */
      LMK.put(matCoolGrey, box(fM, -28.5, -7.2, yPod, 23.0, 0.16, 33.2), fid);
      for (const du of [-39.0, -18.0]) {
        LMK.put(matAndesite, box(fM, du, -6.5, yPod + 0.14, 1.8, 0.44, 28.0), fid);
        LMK.put(w1Green,     box(fM, du, -6.5, yPod + 0.54, 1.3, 0.52, 27.2), fid);
      }
      LMK.put(matAndesite, box(fM, -28.5, -22.8, yPod + 0.14, 19.6, 0.44, 1.6), fid);
      LMK.put(w1Green,     box(fM, -28.5, -22.8, yPod + 0.54, 18.8, 0.58, 1.1), fid);
      /* Centered pavilion/gazebo (exact match to hma_front.jpg) */
      const pvU = -28.5, pvV = -6.5;
      for (const du of [-4.1, 4.1]) for (const dv of [-4.1, 4.1]) {
        LMK.put(matMegaCream, cyl(...fM.P(pvU + du, pvV + dv), yPod + 0.12, 2.85, 0.24, 0.22, 8), fid);
      }
      LMK.put(matMegaStone,  box(fM, pvU, pvV, yPod + 0.14, 9.2, 0.24, 9.2), fid);
      LMK.put(matWhiteClean, box(fM, pvU, pvV, yPod + 2.88, 10.6, 0.72, 10.6), fid);
      LMK.put(matMegaRoofPv, hip(fM, pvU - 5.4, pvU + 5.4, pvV - 5.4, pvV + 5.4, yPod + 3.60, yPod + 6.95), fid);
      if (ctx.state?.EXTRA_TREES) {
        for (const [tu, tv] of [[-37.5, -18.5], [-19.5, -18.5], [-37.5, 4.5], [-19.5, 4.5]]) {
          ctx.state.EXTRA_TREES.push([...fM.P(tu, tv), 'palem', 0.64, 0.5, 3, yPod + 0.48]);
        }
      }
      /* 3D channel letters "HOTEL MEGA ANGGREK" directly on north-facing crown fascia of the EAST arm (hma_front.jpg) */
      const label = 'HOTEL MEGA ANGGREK';
      const maxLabelW = (uR1 - uR0 + cOff * 2) - 2.4;
      const baseW = measure3DText(label, 1.0, 0.10) || 16;
      const charH = Math.min(0.88, maxLabelW / baseW);
      const [lx, lz] = fM.P((uR0 + uR1) * 0.5, vN - cOff - 0.04);
      put3DText(LMK, matMegaBronze, label, lx, H - 0.96, lz, -fM.v[0], -fM.v[1], charH, 0.14, fid, 0.10, 0.05);
      /* Exact disjoint matte U-hip roof + raised terracotta-red square south-spine crown */
      emitUHipRoof(fM, uL0 - 0.9, uL1 + 0.9, uR0 - 0.9, uR1 + 0.9, vN - 0.9, vC - 0.9, vS + 0.9, H, H + 4.6, matMegaRoofW, matMegaRidge, fid);
      LMK.put(matMegaCream,  box(fM, -28.5, 16.4, H + 0.2, 8.6, 4.2, 7.6), fid);
      LMK.put(matWhiteClean, box(fM, -28.5, 16.4, H + 4.1, 9.4, 0.62, 8.4), fid);
      LMK.put(matMegaRoofCr, hip(fM, -33.3, -23.7, 12.1, 20.7, H + 4.72, H + 7.55), fid);
      /* Crisp pale lower service terrace strip along south rear spine (visible on Esri z19) */
      LMK.put(matWhiteClean, box(fM, -28.5, vS + 1.8, -0.15, 52.0, 2.8, 3.2), fid);
      return;
    }

    /* === EAST ORIGINAL / CONVENTION WING (w156917674): H-SHAPED === */
    const uL0 = 11.0, uL1 = 26.0, uR0 = 44.0, uR1 = 59.0;
    const vN = -21.8, vCN = -9.2, vCS = 5.8, vS = 18.0;
    const yPodE = 4.6, He = 20.6;
    const rectP = (a0, a1, b0, b1) => [fM.P(a0, b0), fM.P(a1, b0), fM.P(a1, b1), fM.P(a0, b1)];
    LMK.put(matMegaStone,  ext([rectP(uL0 + 0.4, uR1 - 0.4, vN + 0.4, vS - 0.4)], -0.15, yPodE - 0.6), fid);
    LMK.put(matMegaCream,  ext([rectP(uL0 - 0.3, uR1 + 0.3, vN - 0.3, vS + 0.3)], yPodE - 0.6, yPodE), fid);
    /* Compact 1-story front entrance portico strictly south of w1057556416 (v >= -29.2, road at v = -30.2) */
    LMK.put(matMegaCream,  box(fM, 35.0, -25.4, -0.15, 14.8, 4.9, 6.8), fid);
    LMK.put(matAplGlass,   box(fM, 35.0, -28.82, 0.45, 10.6, 3.6, 0.12), fid);
    LMK.put(matWhiteClean, box(fM, 35.0, -27.2, 4.55, 15.4, 0.42, 4.0), fid);
    for (const du of [29.2, 40.8]) LMK.put(matMegaStone, cyl(...fM.P(du, -28.7), -0.15, 4.7, 0.28, 0.26, 8), fid);
    /* Lower glass atrium/terrace roofs filling North & South H-notches (visible on Esri z19) */
    LMK.put(w1SkyGlass,  box(fM, 35.0, -15.5, yPodE, 17.2, 0.48, 12.0), fid);
    LMK.put(matCoolGrey, box(fM, 35.0,  11.9, yPodE, 17.4, 0.32, 11.8), fid);
    LMK.put(w1SkyGlass,  box(fM, 35.0,  11.9, yPodE + 0.32, 11.0, 0.95, 7.2), fid);
    /* H-shaped upper guestroom body + stepped classical parapet */
    const hOuter = [
      fM.P(uL0, vN), fM.P(uL1, vN), fM.P(uL1, vCN), fM.P(uR0, vCN),
      fM.P(uR0, vN), fM.P(uR1, vN), fM.P(uR1, vS),  fM.P(uR0, vS),
      fM.P(uR0, vCS), fM.P(uL1, vCS), fM.P(uL1, vS), fM.P(uL0, vS),
    ];
    const hCrown = [
      fM.P(uL0 - 0.55, vN - 0.55), fM.P(uL1 + 0.55, vN - 0.55), fM.P(uL1 + 0.55, vCN - 0.55), fM.P(uR0 - 0.55, vCN - 0.55),
      fM.P(uR0 - 0.55, vN - 0.55), fM.P(uR1 + 0.55, vN - 0.55), fM.P(uR1 + 0.55, vS + 0.55),  fM.P(uR0 - 0.55, vS + 0.55),
      fM.P(uR0 - 0.55, vCS + 0.55), fM.P(uL1 + 0.55, vCS + 0.55), fM.P(uL1 + 0.55, vS + 0.55), fM.P(uL0 - 0.55, vS + 0.55),
    ];
    LMK.put(matMegaCream,  ext([hOuter], yPodE, He - 0.95), fid);
    LMK.put(matWhiteClean, ext([hCrown], He - 0.95, He + 0.02), fid);
    /* Signature terracotta-orange vertical corner pilaster fins at East H-wing top corners (hma_p1.jpg left) */
    for (const [fu, fv] of [[uL0, vN], [uL1, vN], [uR0, vN], [uR1, vN], [uL0, vS], [uL1, vS], [uR0, vS], [uR1, vS]]) {
      LMK.put(matMegaFin, box(fM, fu, fv, He - 2.6, 0.68, 3.05, 0.68), fid);
    }
    const flHE = 2.52, yF0E = yPodE + 0.28;
    emitMegaBayWall(fM, uL0, vN, uL1, vN,  0, -1, yF0E, 6, flHE, 3, fid, { balcD: 0.44 });
    emitMegaBayWall(fM, uR0, vN, uR1, vN,  0, -1, yF0E, 6, flHE, 3, fid, { balcD: 0.44 });
    emitMegaBayWall(fM, uL1, vCN, uR0, vCN, 0, -1, yF0E, 6, flHE, 4, fid, { balcD: 0.44 });
    emitMegaBayWall(fM, uL0, vS, uL1, vS,  0,  1, yF0E, 6, flHE, 3, fid, { balcD: 0.36 });
    emitMegaBayWall(fM, uR0, vS, uR1, vS,  0,  1, yF0E, 6, flHE, 3, fid, { balcD: 0.36 });
    emitMegaBayWall(fM, uL1, vCS, uR0, vCS, 0,  1, yF0E, 6, flHE, 4, fid, { balcD: 0.36 });
    emitMegaBayWall(fM, uL0, vN, uL0, vS, -1,  0, yF0E, 6, flHE, 7, fid, { balcD: 0.42 });
    emitMegaBayWall(fM, uR1, vN, uR1, vS,  1,  0, yF0E, 6, flHE, 7, fid, { balcD: 0.42 });
    /* Exact disjoint matte H-hip roof */
    emitHHipRoof(fM, uL0 - 0.6, uL1 + 0.6, uR0 - 0.6, uR1 + 0.6, vN - 0.6, vCN - 0.6, vCS + 0.6, vS + 0.6, He, He + 4.2, matMegaRoofE, matMegaRidge, fid);

    /* === 2-STORY PODIUM LINK BETWEEN WEST U-WING & EAST H-WING (u: -0.6..11.0) === */
    LMK.put(matMegaStone,  box(fM, 5.2, -1.5, -0.15, 11.4, 3.2, 15.2), fid);
    LMK.put(matAplGlass,   box(fM, 5.2, -1.5,  3.05, 11.2, 2.7, 14.6), fid);
    LMK.put(matWhiteClean, box(fM, 5.2, -1.5,  5.75, 11.6, 0.65, 15.4), fid);
    LMK.put(matCoolGrey,   box(fM, 5.2, -1.5,  6.40, 10.6, 0.18, 14.4), fid);

    /* === SINGLE UNIFIED NON-OVERLAPPING ASPHALT PARCEL (y = 0.195 < sidewalk 0.222 < service 0.302!) === */
    const matMegaAsph = groundMat(2, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -3 });
    const lotPoly = [fM.P(-64.2, -29.8), fM.P(77.8, -29.8), fM.P(77.8, 29.2), fM.P(-64.2, 29.2)];
    const gLotM = (subdividedFlatPoly || flatPoly)([lotPoly], yLot, -1);
    if (gLotM.attributes.aRoad) {
      for (let i = 0; i < gLotM.attributes.aRoad.count; i++) gLotM.attributes.aRoad.setXYZ(i, 24, 1, 0);
    }
    const mLotM = new THREE.Mesh(gLotM, matMegaAsph);
    mLotM.receiveShadow = true; mLotM.castShadow = false; mLotM.userData.staticFreeze = true;
    scene.add(mLotM);

    /* East-side striped guest parking lane facing PT Pupuk Indonesia (13 bays, verified Esri z19) */
    for (let k = 0; k < 13; k++) {
      const pv = -24.0 + k * 3.85;
      LMK.put(matWhiteClean, box(fM, 71.2, pv - 1.92, yLot + 0.012, 4.8, 0.012, 0.10), -1);
      LMK.put(matConcEmb,    box(fM, 73.2, pv, yLot + 0.015, 0.18, 0.11, 1.7), -1);
      if (k % 4 !== 2) {
        parkVehicle(ctx, ...fM.P(71.0, pv), -wingAng, yLot);
      }
    }
    /* West-side driveway guest parking (5 bays, clear of w675177630 at u = -66) */
    for (let k = 0; k < 5; k++) {
      const pv = -14.0 + k * 7.8;
      parkVehicle(ctx, ...fM.P(-60.4, pv), -(wingAng + Math.PI * 0.5), yLot);
    }
    /* 1 hotel shuttle/coach + parking LED poles along south-east lot edge */
    {
      const fBus = frame(...fM.P(54.0, 22.8), wingAng);
      LMK.put(matWhiteClean, box(fBus, 0, 0, yLot + 0.44, 9.6, 2.35, 2.45), -1);
      LMK.put(spbuBlu,       box(fBus, 0, 0, yLot + 0.88, 9.64, 0.48, 2.48), -1);
      LMK.put(matAplGlass,   box(fBus, 0, 0, yLot + 1.52, 8.8, 0.92, 2.50), -1);
    }
    for (const [lu, lv] of [[75.5, -18], [75.5, 0], [75.5, 18], [-62.5, -12], [-62.5, 12], [20, 26], [42, 26]]) {
      const [lx, lz] = fM.P(lu, lv);
      LMK.put(matGalvSteel, cyl(lx, lz, yLot, 6.0, 0.08, 0.06, 6), -1);
      LMK.put(matTollGlow,  box(frame(lx, lz, wingAng), 0, -0.35, yLot + 5.92, 0.34, 0.14, 0.64), -1);
    }

    /* Perimeter walls (West, South, East — leaving north service frontage & east/west gates open) */
    const emitHotelFence = (uA, vA, uB, vB) => {
      const [ax, az] = fM.P(uA, vA), [bx, bz] = fM.P(uB, vB);
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 2) return;
      const fFn = frame((ax + bx) * 0.5, (az + bz) * 0.5, Math.atan2(bz - az, bx - ax));
      LMK.put(matMegaCream, box(fFn, 0, 0, yLot - 0.15, len, 0.85, 0.32), -1);
      LMK.put(matDarkCharc, box(fFn, 0, 0, yLot + 0.68, len - 0.2, 1.32, 0.08), -1);
      const nP = Math.max(2, Math.floor(len / 7.5));
      for (let k = 0; k <= nP; k++) {
        LMK.put(matMegaCream, box(fFn, -len * 0.5 + (k / nP) * len, 0, yLot - 0.15, 0.44, 2.28, 0.44), -1);
      }
    };
    emitHotelFence(-63.8, -24.0, -63.8, 33.4);
    emitHotelFence(-63.8,  33.4,  77.2, 33.4);
    emitHotelFence( 77.2, -24.0,  77.2, 33.4);

    /* Guard booths + yellow barrier arms at west & east entry corners */
    for (const [pu, pv] of [[63.5, -24.5], [-60.5, -24.5]]) {
      const [psx, psz] = fM.P(pu, pv);
      if (!ctx.roadNear?.(psx, psz, -1, 0.8)) {
        const fPs = frame(psx, psz, wingAng);
        LMK.put(matMegaCream, box(fPs, 0, 0, yLot - 0.12, 2.5, 2.65, 2.2), -1);
        LMK.put(matDarkCharc, box(fPs, 0, 0, yLot + 2.52, 2.9, 0.22, 2.6), -1);
        LMK.put(matAplGlass,  box(fPs, 0, -1.12, yLot + 1.05, 1.65, 0.92, 0.10), -1);
        LMK.put(spbuYel,      box(fPs, 0, -2.3, yLot + 0.98, 0.10, 0.10, 3.0), -1);
      }
    }

    /* === FRONT GREEN MEDIAN STRIPS (y = 0.188, split cleanly around OSM connectors w1049860867 & w749524589!) === */
    const matMedLawn = groundMat(1, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -3 });
    const yMed = 0.188;
    for (const [mu0, mu1] of [[-63.5, 6.8], [12.0, 48.2], [53.8, 66.2]]) {
      const mPoly = [fM.P(mu0, -43.4), fM.P(mu1, -43.4), fM.P(mu1, -34.6), fM.P(mu0, -34.6)];
      const gM = (subdividedFlatPoly || flatPoly)([mPoly], yMed, -1);
      if (gM.attributes.aRoad) {
        for (let i = 0; i < gM.attributes.aRoad.count; i++) gM.attributes.aRoad.setXYZ(i, 24, 1, 0);
      }
      const mM = new THREE.Mesh(gM, matMedLawn);
      mM.receiveShadow = true; mM.castShadow = false; mM.userData.staticFreeze = true;
      scene.add(mM);
      emitHotelFence(mu0 + 0.6, -42.6, mu1 - 0.6, -42.6);
      const uMid = (mu0 + mu1) * 0.5, span = mu1 - mu0 - 1.6;
      if (span > 4) {
        LMK.put(matAndesite, box(fM, uMid, -38.8, yMed, span, 0.22, 1.4), -1);
        LMK.put(w1Green,     box(fM, uMid, -38.8, yMed + 0.20, span - 0.8, 0.46, 1.0), -1);
      }
    }
    /* Low ground-level monument sign "HOTEL MEGA ANGGREK" + flagpole on Mid median (NO black roof billboard!) */
    const fSign = frame(...fM.P(30.0, -39.5), wingAng);
    LMK.put(matMegaStone, box(fSign, 0, 0, yMed - 0.12, 6.6, 1.85, 0.42), fid);
    const matMegaSign = mkGlowSignMat(512, 128, 'tmMegaAngSign', (c, w, h) => {
      c.fillStyle = '#241c19'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#d4b46c'; c.lineWidth = 5; c.strokeRect(6, 6, w - 12, h - 12);
      c.fillStyle = '#f5e4b4'; c.font = '800 34px Georgia, serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('HOTEL MEGA ANGGREK', w * 0.5, h * 0.52, w - 34);
    }, 0.28);
    const [sx, sz] = fSign.P(0, -0.24);
    const gS = new THREE.PlaneGeometry(5.9, 1.32);
    gS.rotateY(Math.atan2(-fSign.v[0], -fSign.v[1]));
    gS.translate(sx, yMed + 1.02, sz);
    const mS = new THREE.Mesh(gS, matMegaSign);
    mS.renderOrder = 2; mS.userData.staticFreeze = true; scene.add(mS);

    const [flx, flz] = fSign.P(-10.0, 0.6);
    LMK.put(matGalvSteel, cyl(flx, flz, yMed - 0.12, 11.2, 0.08, 0.05, 8), -1);
    const fHFlg = frame(flx, flz, wingAng);
    LMK.put(spbuRed,       box(fHFlg, 0.9, 0, yMed + 10.35, 1.8, 0.54, 0.06), -1);
    LMK.put(matWhiteClean, box(fHFlg, 0.9, 0, yMed + 9.81, 1.8, 0.54, 0.06), -1);

    /* === DENSE FRONT MEDIAN & REAR/SOUTH GREEN TREE BELT (tree-clearance.js compliant, compact/medium species only!) === */
    if (ctx.state?.EXTRA_TREES) {
      const medianTrees = [
        [-56, -39.0, 'ketapang_tier', 0.72], [-44, -39.0, 'palem', 0.76], [-32, -39.0, 'tabebuya', 0.74],
        [-20, -39.0, 'glodokan', 0.78], [-8, -39.0, 'ketapang_tier', 0.72], [2, -39.0, 'palem', 0.74],
        [16, -39.0, 'ketapang_tier', 0.72], [24, -39.0, 'palem', 0.76], [38, -39.0, 'tabebuya', 0.74],
        [44, -39.0, 'glodokan', 0.78], [60, -39.0, 'palem', 0.76],
      ];
      for (const [tu, tv, sp, sc] of medianTrees) {
        const [tx, tz] = fM.P(tu, tv);
        if (!ctx.roadNear?.(tx, tz, -1, 0.8)) ctx.state.EXTRA_TREES.push([tx, tz, sp, sc, 0.7, 3, yMed + 0.04]);
      }
      /* Continuous lush dark-green tree belt along south rear lot edge (verified Esri z19) */
      for (let tu = -54; tu <= 72; tu += 9.5) {
        const sp = Math.abs(Math.round(tu)) % 3 === 0 ? 'ketapang_tier' : Math.abs(Math.round(tu)) % 3 === 1 ? 'tabebuya' : 'glodokan';
        const tv = tu < 2 ? 31.2 : 29.8;
        const [tx, tz] = fM.P(tu, tv);
        if (!ctx.roadNear?.(tx, tz, -1, 0.9) && !ctx.inBld?.(tx, tz, 1.8)) {
          ctx.state.EXTRA_TREES.push([tx, tz, sp, 0.82, 0.85, 3, yLot + 0.04]);
        }
      }
    }
    /* Disjoint rear planting strip beneath the south tree belt (v: 29.2..34.0, 0.000 m overlap with lotPoly) */
    const matRearBelt = groundMat(1, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -3 });
    const beltPoly = [fM.P(-64.2, 29.2), fM.P(77.8, 29.2), fM.P(77.8, 34.0), fM.P(-64.2, 34.0)];
    const gBelt = (subdividedFlatPoly || flatPoly)([beltPoly], yMed, -1);
    if (gBelt.attributes.aRoad) {
      for (let i = 0; i < gBelt.attributes.aRoad.count; i++) gBelt.attributes.aRoad.setXYZ(i, 24, 1, 0);
    }
    const mBelt = new THREE.Mesh(gBelt, matRearBelt);
    mBelt.receiveShadow = true; mBelt.castShadow = false; mBelt.userData.staticFreeze = true;
    scene.add(mBelt);
  };
  yield;
  addDet('w156918981', ({ fid, ring }) => buildMegaAnggrekWing(ring, fid, false));
  yield;
  addDet('w156917674', ({ fid, ring }) => buildMegaAnggrekWing(ring, fid, true));

  /* 7B) PT PUPUK INDONESIA (PERSERO) / GEDUNG PUSRI (w156917691 — ZERO z-fighting recessed glass core!) + LAPANGAN PARKIR */
  addDet('w156917691', ({ fid, ring }) => {
    const H = 28.0, c0 = centroid(ring);
    const core = safeInset(ring, 0.48) || ring;
    LMK.put(matAndesite,  ext([ring], -0.15, 0.70), fid);
    LMK.put(matAplGlass,  ext([core],  0.70, H - 1.65), fid); // Kaca reses 0.48 m -> NOL z-fighting!
    LMK.put(matPusriDark, ext([ring],  0.70, 3.60), fid);
    for (let y = 3.60; y < H - 1.8; y += 3.35) {
      LMK.put(matPusriDark, ext([ring], y, Math.min(H - 1.65, y + 1.25)), fid);
    }
    LMK.put(matPusriDark, ext([ring], H - 1.65, H), fid);
    LMK.put(matCoolGrey,  ext([safeInset(ring, 1.2) || core], H - 0.25, H + 0.14), fid);
    LMK.put(matPusriDark, hollowParapet(ring, H - 0.15, H + 1.05, 0.16, 0.85), fid);
    LMK.put(matDarkCharc, ext([safeInset(ring, 3.2) || core], H + 0.14, H + 2.2), fid); // Rumah mesin atap
    for (const e of edges(ring, 8)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      const nRib = Math.max(2, Math.floor(e.l / 2.9));
      for (let k = 0; k <= nRib; k++) {
        LMK.put(matPusriDark, box(fE, (k / nRib) * e.l, sOut * 0.36, 0.70, 0.42, H - 0.70, 0.78), fid);
      }
    }
    /* Pos jaga putih kantilever di gerbang PT Pupuk Indonesia (bebas w594781556/w974611471 +4.67 m & bebas bodi tower!) */
    const fPos = frame(-4035.0, 104.0, -0.34);
    LMK.put(matWhiteClean, box(fPos, 0, 0, -0.15, 5.0, 3.15, 3.2), fid);
    LMK.put(matWhiteClean, box(fPos, 0, -0.45, 2.95, 6.8, 0.42, 4.4), fid);
    LMK.put(matAplGlass,   box(fPos, 0, -1.62, 0.85, 3.4, 1.65, 0.14), fid);
    LMK.put(spbuYel,       box(fPos, 2.9, -0.6, 1.05, 3.4, 0.12, 0.12), -1); // Palang portal masuk
    /* Rooftop MEP, cooling towers, & stair bulkhead duduk DI ATAS dek rumah mesin (H + 2.20 m -> tidak tenggelam!) */
    const fTopMec = frame(c0[0], c0[1], -0.348);
    LMK.put(matWhiteClean, cyl(...fTopMec.P(8.5, 3.0), H + 2.20, 2.4, 1.35, 1.35, 10), fid);
    LMK.put(matWhiteClean, cyl(...fTopMec.P(12.2, 3.0), H + 2.20, 2.4, 1.35, 1.35, 10), fid);
    LMK.put(matGalvSteel,  box(fTopMec, -9.5, 3.5, H + 2.20, 6.8, 1.45, 3.2), fid);
    /* Papan mahkota atap "PT PUPUK INDONESIA (Persero)" menghadap utara ke Tol Jakarta-Tangerang + tiang bendera Merah-Putih (VERIFIED Apr 2025 Street View!) */
    const fTopS = frame(c0[0] + 1.5, c0[1] - 11.2, -0.348);
    LMK.put(matDarkCharc, box(fTopS, 0, 0, H + 0.05, 29.0, 2.75, 0.45), fid);
    const matPupukSign = mkGlowSignMat(1024, 128, 'tmPupukTopSign', (c, w, h) => {
      c.fillStyle = '#e8ecf0'; c.fillRect(0, 0, w, h);
      // Multi-color Pupuk Indonesia emblem dots (blue, green, orange)
      const cols = ['#1464b8', '#22a048', '#f08c18'];
      for (let i = 0; i < 3; i++) {
        c.fillStyle = cols[i];
        c.beginPath(); c.arc(54 + i * 24, h * 0.5 + (i === 1 ? -14 : 8), 11, 0, Math.PI * 2); c.fill();
      }
      c.fillStyle = '#14385c'; c.font = '800 50px "Helvetica Neue", Arial, sans-serif';
      c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText('PT PUPUK INDONESIA (Persero)', 132, h * 0.52);
    }, 0.24);
    const [psx, psz] = fTopS.P(0, -0.28);
    const gPs = new THREE.PlaneGeometry(28.2, 2.45);
    gPs.rotateY(Math.atan2(-fTopS.v[0], -fTopS.v[1]));
    gPs.translate(psx, H + 1.45, psz);
    const mPs = new THREE.Mesh(gPs, matPupukSign);
    mPs.renderOrder = 2; mPs.userData.staticFreeze = true; scene.add(mPs);
    /* Tiang bendera Merah-Putih di halaman depan utara Gedung Pusri (bebas w594781556!) */
    const fxF = -4046.5, fzF = 102.5;
    LMK.put(matGalvSteel, cyl(fxF, fzF, -0.15, 13.5, 0.09, 0.05, 8), -1);
    const fFlg = frame(fxF, fzF, -0.35);
    LMK.put(spbuRed,       box(fFlg, 1.05, 0, 12.65, 2.05, 0.62, 0.06), -1);
    LMK.put(matWhiteClean, box(fFlg, 1.05, 0, 12.03, 2.05, 0.62, 0.06), -1);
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
      parkVehicle(ctx, ...fc.P(du, dv), fc.ry + (dv < 0 ? Math.PI * 0.5 : -Math.PI * 0.5), 0.215);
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

  /* 7C) XCITE PADEL HALL (w514054339), GWM TOMANG JAKARTA BARAT (w514054332) & 44 JL. ARJUNA UTARA (w521154263)
         VERIFIED 2026 Google Maps Satellite (`step_54`) & Apr 2025 Street View (`step_60`)! */
  const matArjCoral = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc9494c, roughness: 0.66, metalness: 0.04 }), 'tmArjCoral', { scale: 0.36, wetK: 0.22 });
  const matRoofWeath = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc5c8c1, roughness: 0.56, metalness: 0.26 }), 'tmRfWeath', { scale: 0.48, wetK: 0.24 });
  const matShopRust  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x7e3d31, roughness: 0.74, metalness: 0.12 }), 'tmShpRust', { scale: 0.44, wetK: 0.28 });
  const matForestTarp = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2f5434, roughness: 0.86, metalness: 0.02 }), 'tmForTarp', { scale: 0.46, wetK: 0.28 });
  const matParanet    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x26292d, roughness: 0.90, metalness: 0.06 }), 'tmParanet', { scale: 0.36, wetK: 0.22 });
  const matDustYard   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8f8a7f, roughness: 0.92, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -1 }), 'tmDustYrd', { scale: 0.52, wetK: 0.32 });

  yield;
  addDet('w514054339', ({ fid, ring }) => {
    const c0 = centroid(ring), H = 8.4;
    const core = safeInset(ring, 0.46) || ring;
    /* Zero coplanar Y-overlap: plinth (-0.15..1.4), wall (1.4..H-2.2), recessed clerestory glass (H-2.2..H-0.5), crown (H-0.5..H) */
    LMK.put(matDarkCharc, ext([ring], -0.15, 1.40), fid);
    LMK.put(matPusriDark, ext([ring],  1.40, H - 2.20), fid);
    LMK.put(matAplGlass,  ext([core],  H - 2.20, H - 0.50), fid);
    LMK.put(matDarkCharc, ext([ring],  H - 0.50, H), fid);
    LMK.put(matPadelWht,  polyLimasan(ring, H - 0.02, 3.0, 0.22), fid);
    for (const e of edges(ring, 8)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      const nRib = Math.max(3, Math.floor(e.l / 5.5));
      for (let k = 0; k <= nRib; k++) {
        LMK.put(matGalvSteel, box(fE, (k / nRib) * e.l, sOut * 0.22, -0.15, 0.34, H + 0.15, 0.42), fid);
      }
      if (nz > 0.65 && e.l > 12) {
        LMK.put(matDarkCharc, box(fE, e.l * 0.5, sOut * 1.65, 3.85, e.l * 0.65, 0.36, 3.2), fid);
        const [tx, tz] = fE.P(e.l * 0.5, sOut * 0.38);
        put3DText(LMK, matWhiteClean, 'XCITE PADEL', tx, 5.2, tz, nx, nz, 0.85, 0.14, fid, 0.14, 0.06);
        /* Parsel depan lengkap Xcite Padel: conblock rapi, garis parkir, pos satpam, pagar beton-besi & pot bunga! */
        LMK.put(gg.mats.matPedGranite, box(fE, e.l * 0.5, sOut * 4.6, -0.14, e.l - 0.8, 0.22, 8.6), -1, { keepMacro: true });
        LMK.put(matConcEmb,   box(fE, e.l * 0.5, sOut * 9.0, -0.15, e.l - 0.6, 1.35, 0.28), -1);
        LMK.put(matWhiteClean, box(fE, e.l * 0.5, sOut * 9.0,  1.20, e.l - 0.6, 1.15, 0.08), -1);
        LMK.put(matWhiteClean, box(fE, 2.2, sOut * 7.6, -0.15, 2.4, 2.75, 2.2), -1); // Pos satpam Xcite Padel
        for (let k = 0; k < 3; k++) {
          parkVehicle(ctx, ...fE.P(5.5 + k * 4.8, sOut * 5.2), -(Math.atan2(e.t[1], e.t[0]) + Math.PI * 0.5), 0.08);
        }
      }
    }
  });

  /* TAKARI / FORD TOMANG & GWM SHOWROOM (w514054332, 10 Jl. Arjuna Utara — ZERO z-fighting recessed glass core!) */
  addDet('w514054332', ({ fid, ring }) => {
    const c0 = centroid(ring), H = 17.5;
    const core = safeInset(ring, 0.48) || ring;
    LMK.put(matAndesite,   ext([ring], -0.15, 0.60), fid);
    LMK.put(w1SkyGlass,    ext([core],  0.60, H - 0.90), fid); // Kaca reses 0.48 m -> NOL z-fighting!
    LMK.put(matDarkCharc,  ext([ring],  0.60, 0.95), fid);
    LMK.put(spbuBlu,       ext([ring],  3.85, 5.15), fid); // Lisplang biru showroom
    for (let y = 7.45; y < H - 1.0; y += 3.15) {
      LMK.put(matWhiteClean, ext([ring], y, Math.min(H - 0.90, y + 1.25)), fid);
    }
    LMK.put(matWhiteClean, ext([ring], H - 0.90, H), fid);
    /* Atap pelana rendah biru-dongker arsitektural (BUKAN tenda biru terang!) + HVAC atap */
    LMK.put(matDarkCharc, polyLimasan(ring, H - 0.02, 1.65, 0.24), fid);
    const fRfFord = frame(c0[0], c0[1], -0.34);
    LMK.put(matCoolGrey, box(fRfFord, -4.5, 0, H + 1.05, 3.6, 1.15, 2.4), fid);
    LMK.put(matCoolGrey, box(fRfFord,  4.5, 0, H + 1.05, 3.6, 1.15, 2.4), fid);
    for (const e of edges(ring, 8)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      const nM = Math.max(3, Math.floor(e.l / 4.8));
      for (let k = 0; k <= nM; k++) {
        LMK.put(matWhiteClean, box(fE, (k / nM) * e.l, sOut * 0.14, 5.15, 0.42, H - 5.15, 0.42), fid);
      }
      if (nz > 0.55) {
        LMK.put(matGalvSteel,  box(fE, e.l * 0.5, sOut * 1.65, 3.75, e.l * 0.46, 0.26, 2.8), fid);
        const [gx, gz] = fE.P(e.l * 0.5, sOut * 0.34);
        put3DText(LMK, matWhiteClean, 'FORD TOMANG', gx, 4.42, gz, nx, nz, 0.78, 0.14, fid, 0.12, 0.06);
        /* Pelataran display depan conblock (strictly e.l - 0.8 -> NOL tabrak tetangga!) + pos satpam + planter + 4 mobil + pylon FORD! */
        LMK.put(gg.mats.matPedGranite, box(fE, e.l * 0.5, sOut * 5.4, -0.14, e.l - 0.8, 0.22, 10.2), -1, { keepMacro: true });
        LMK.put(matWhiteClean, box(fE, e.l * 0.5, sOut * 10.6, -0.15, e.l - 0.8, 0.62, 0.32), -1);
        LMK.put(matDarkCharc,  box(fE, e.l * 0.5, sOut * 10.6,  0.48, e.l - 0.8, 1.55, 0.08), -1);
        for (let k = 0; k <= 5; k++) {
          LMK.put(matWhiteClean, box(fE, 0.5 + (k / 5) * (e.l - 1.0), sOut * 10.6, -0.15, 0.42, 2.25, 0.42), -1);
        }
        LMK.put(matAndesite, box(fE, e.l * 0.26, sOut * 9.6, 0.06, e.l * 0.38, 0.38, 0.92), -1);
        LMK.put(w1Green,     box(fE, e.l * 0.26, sOut * 9.6, 0.42, e.l * 0.36, 0.52, 0.72), -1);
        LMK.put(matWhiteClean, box(fE, 2.4, sOut * 8.6, -0.15, 2.4, 2.75, 2.2), -1); // Pos satpam Ford
        const [pxF, pzF] = fE.P(e.l - 2.2, sOut * 9.8);
        const fPyF = frame(pxF, pzF, Math.atan2(e.t[1], e.t[0]));
        LMK.put(matGalvSteel, box(fPyF, 0, 0, -0.15, 1.35, 8.8, 0.42), -1);
        LMK.put(spbuBlu,      box(fPyF, 0, 0,  4.4,  1.58, 4.2, 0.54), -1);
        const matFordPy = mkGlowSignMat(256, 256, 'tmFordPylon', (c, w, h) => {
          c.fillStyle = '#0e3c78'; c.fillRect(0, 0, w, h);
          c.strokeStyle = '#e8eef4'; c.lineWidth = 8;
          c.beginPath(); c.ellipse(w * 0.5, h * 0.44, 96, 46, 0, 0, Math.PI * 2); c.stroke();
          c.fillStyle = '#ffffff'; c.font = 'italic 900 54px Georgia, serif';
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('Ford', w * 0.5, h * 0.45);
          c.font = '700 26px "Helvetica Neue", Arial, sans-serif';
          c.fillText('TOMANG', w * 0.5, h * 0.80);
        }, 0.34);
        for (const sd of [-1, 1]) {
          const [sfx, sfz] = fPyF.P(0, sd * 0.30);
          const gF = new THREE.PlaneGeometry(1.48, 2.2);
          gF.rotateY(Math.atan2(fPyF.v[0] * sd, fPyF.v[1] * sd));
          gF.translate(sfx, 7.1, sfz);
          const mF = new THREE.Mesh(gF, matFordPy);
          mF.renderOrder = 2; mF.userData.staticFreeze = true; scene.add(mF);
        }
        for (let k = 0; k < 4; k++) {
          const uC = ((k + 0.5) / 4) * (e.l - 4.0) + 2.0;
          LMK.put(matWhiteClean, box(fE, uC - 2.2, sOut * 5.8, 0.085, 0.10, 0.015, 4.4), -1);
          parkVehicle(ctx, ...fE.P(uC, sOut * 5.8), -(Math.atan2(e.t[1], e.t[0]) + Math.PI * 0.5), 0.08);
        }
      }
    }
  });

  /* 44 JL. ARJUNA UTARA (w521154263 — ZERO z-fighting recessed glass core + detailed motorbike/car parcel!) */
  yield;
  addDet('w521154263', ({ fid, ring }) => {
    const c0 = centroid(ring), H = 13.8;
    const core = safeInset(ring, 0.52) || ring;
    LMK.put(matAndesite,   ext([ring], -0.15, 0.55), fid);
    LMK.put(matAplGlass,   ext([core],  0.55, H - 0.55), fid);
    LMK.put(matWhiteClean, ext([ring],  0.55, 3.20), fid);
    for (let y = 3.20; y < H - 0.6; y += 3.35) {
      LMK.put(matWhiteClean, ext([ring], y, Math.min(H - 0.55, y + 0.85)), fid);
    }
    LMK.put(matCoolGrey,   ext([ring], H - 0.55, H + 0.35), fid);
    LMK.put(matCoolGrey,   ext([safeInset(ring, 1.4) || core], H - 0.10, H + 0.14), fid);
    LMK.put(matDarkCharc,  ext([safeInset(ring, 2.4) || core], H + 0.14, H + 1.45), fid);
    for (const e of edges(ring, 6)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      const nBay = Math.max(3, Math.floor(e.l / 4.8));
      for (let y = 3.2; y < H - 1.2; y += 3.35) {
        LMK.put(matDarkCharc, box(fE, e.l * 0.5, sOut * 0.24, y + 0.85, e.l - 0.8, 0.88, 0.08), fid);
      }
      for (let k = 0; k <= nBay; k++) {
        const u = (k / nBay) * e.l;
        const isCoralFin = (k % 2 === 1);
        LMK.put(isCoralFin ? matArjCoral : matCoolGrey, box(fE, u, sOut * 0.28, 3.2, isCoralFin ? 0.54 : 0.44, H - 3.2, 0.72), fid);
      }
      if (nz > 0.55 && e.l > 16) {
        LMK.put(gg.mats.matPedGranite, box(fE, e.l * 0.5, sOut * 4.1, -0.14, e.l - 0.8, 0.22, 7.8), -1, { keepMacro: true });
        LMK.put(matConcEmb,   box(fE, e.l * 0.5, sOut * 8.1, -0.15, e.l - 0.8, 0.58, 0.28), -1);
        LMK.put(matDarkCharc, box(fE, e.l * 0.5, sOut * 8.1,  0.43, e.l - 0.8, 1.55, 0.08), -1);
        LMK.put(matAndesite,  box(fE, e.l * 0.5, sOut * 7.2,  0.06, e.l * 0.45, 0.36, 0.85), -1);
        LMK.put(w1Green,      box(fE, e.l * 0.5, sOut * 7.2,  0.40, e.l * 0.42, 0.48, 0.65), -1);
        for (let k = 0; k < 4; k++) {
          parkVehicle(ctx, ...fE.P(4.5 + k * 7.2, sOut * 4.2), -Math.atan2(e.t[1], e.t[0]), 0.08);
        }
      }
    }
  });

  /* 7D) KOMPLEKS PAVILIUN 5-BAY JL. TANJUNG DUREN TIMUR I NO. 1 (VERIFIED 2026 Google Maps Satellite step_16 & Apr 2025 Street View step_70!):
         - 5 bay paralel beratap pelana metal perak-abu bergelombang + celah taman courtyard hijau antar-bay + 5 pohon rimbun di courtyard Bay 1–2
         - Koridor tulang belakang beratap pelana di sisi barat (bebas w969956642) + selasar penghubung melintang di tengah
         - Sayap depan timur (r13049282 east hall) + annex w521154276 + kanopi porte-cochère w1210306346 di atas loop w1210306345
         - Sabuk hutan hijau lebat di sisi selatan & barat/timur + tembok precast beton & pagar spandek perak sepanjang Jl. Arjuna Utara! */
  {
    const emitPavilionBay = (cx, cz, w, d, ang, hWall, hRidge, fid = -1, withWindows = true) => {
      const fB = frame(cx, cz, ang);
      /* Pondasi batu andesit tertanam -0.15 m + inti kaca reses 0.42 m -> 0.000 m z-fighting! */
      LMK.put(matAndesite, box(fB, 0, 0, -0.15, w + 0.45, 0.52, d + 0.45), fid);
      if (withWindows && w >= 24) {
        LMK.put(matAplGlass,  box(fB, 0, 0, 0.37, w - 0.84, hWall - 0.72, d - 0.84), fid);
        LMK.put(matMegaCream, box(fB, 0, 0, 0.37, w, 0.85, d), fid);
        LMK.put(matMegaCream, box(fB, 0, 0, 2.75, w, 0.72, d), fid);
        LMK.put(matMegaCream, box(fB, 0, 0, hWall - 0.55, w, 0.55, d), fid);
        const nCol = Math.max(5, Math.floor(w / 6.0));
        for (const sd of [-1, 1]) {
          LMK.put(matDarkCharc, box(fB, 0, sd * (d * 0.5 + 0.24), hWall - 0.26, w + 0.8, 0.28, 0.38), fid);
          LMK.put(matGalvSteel, box(fB, 0, sd * (d * 0.5 + 0.65), 2.85, w - 1.2, 0.14, 1.15), fid); // Kanopi peneduh jendela
          for (let k = 0; k <= nCol; k++) {
            const du = -w * 0.5 + (k / nCol) * w;
            LMK.put(matWhiteClean, box(fB, du, sd * (d * 0.5 + 0.10), 0.37, 0.42, hWall - 0.37, 0.40), fid);
          }
        }
      } else {
        LMK.put(matMegaCream, box(fB, 0, 0, 0.37, w, hWall - 0.37, d), fid);
      }
      /* Atap pelana metal perak-abu lapuk (overhang 0.65 m) + monitor ventilasi bubungan + HVAC & panel surya (fifth-facade!) */
      const halfD = d * 0.5 + 0.65;
      const p0 = fB.P(-w * 0.5 - 0.45, -halfD), p1 = fB.P(w * 0.5 + 0.45, -halfD);
      const p2 = fB.P(w * 0.5 + 0.45,  halfD),  p3 = fB.P(-w * 0.5 - 0.45,  halfD);
      LMK.put(matRoofWeath, polyLimasan([p0, p1, p2, p3], hWall, hRidge, 0.16), fid);
      if (w >= 24) {
        LMK.put(matDarkCharc, box(fB, 0, 0, hWall + hRidge - 0.18, w * 0.86, 0.34, 0.85), fid);
        LMK.put(matRoofWeath, box(fB, 0, 0, hWall + hRidge + 0.14, w * 0.88, 0.14, 1.15), fid);
        /* Turbin ventilator perak di bubungan & bank kondensor AC di sisi sayap atap */
        for (let tu = -w * 0.34; tu <= w * 0.34; tu += w * 0.17) {
          LMK.put(matGalvSteel, cyl(...fB.P(tu, 0), hWall + hRidge + 0.28, 0.55, 0.34, 0.24, 8), fid);
        }
        for (const tu of [-w * 0.28, w * 0.28]) {
          LMK.put(matCoolGrey, box(fB, tu, -d * 0.24, hWall + hRidge * 0.48, 2.8, 0.95, 1.4), fid);
        }
      } else {
        LMK.put(matCoolGrey,  box(fB, 0, 0, hWall + hRidge - 0.10, w * 0.90, 0.22, 0.48), fid);
      }
    };

    /* Hamparan hijau halaman kompleks (BUKAN beton abu polos raksasa!) + jalur jalan masuk conblock rapi hanya di sisi timur/utara */
    const matBayTurf = groundMat(1, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 1 });
    const mkYardGeo = subdividedFlatPoly || flatPoly;
    /* Lapisan taman rumput & courtyard di bawah 5-Bay (sehingga celah antar-bay tampil sebagai courtyard gelap-hijau persis step_16!) */
    const gBayGreen = mkYardGeo([[[-4088, -192], [-3976, -172], [-3996, -24], [-4100, -32]]], 0.045, -1);
    const aBG = gBayGreen.attributes.aRoad; for (let i = 0; i < aBG.count; i++) aBG.setXYZ(i, 24, 1, 0);
    const mBayG = new THREE.Mesh(gBayGreen, matBayTurf);
    mBayG.receiveShadow = true; mBayG.castShadow = false; mBayG.userData.staticFreeze = true;
    scene.add(mBayG);

    /* Pelataran akses conblock/beton rapi hanya di sisi timur depan sayap resepsionis & loop gerbang (bebas rumput selatan!) */
    const matBayDrive = groundMat(3, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -1 });
    const gBayDrv = mkYardGeo([[[-3998, -172], [-3962, -166], [-3976, -86], [-4006, -92]]], 0.068, -1);
    const aBD = gBayDrv.attributes.aRoad; for (let i = 0; i < aBD.count; i++) aBD.setXYZ(i, 24, 1, 0);
    const mBayD = new THREE.Mesh(gBayDrv, matBayDrive);
    mBayD.receiveShadow = true; mBayD.castShadow = false; mBayD.userData.staticFreeze = true;
    scene.add(mBayD);

    /* 5 Bay Paralel persis satelit 2026 step_16 — Bay 3 dipendekkan & digeser -6.8 m barat sehingga 7.5 m BEBAS dari w521154276! */
    for (const [bx, bz, bw, bd] of [
      [-4029.5, -176.5, 62.0, 14.2], // Bay 1 (Utara — dipisahkan courtyard ber-pohon dari Bay 2!)
      [-4037.5, -143.5, 68.0, 15.2], // Bay 2
      [-4045.1, -116.0, 64.0, 15.2], // Bay 3 (bebas w521154276!)
      [-4040.5,  -83.5, 84.0, 15.2], // Bay 4
      [-4044.5,  -51.5, 88.0, 15.6], // Bay 5 (Selatan — penuh hingga koridor pohon timur!)
    ]) emitPavilionBay(bx, bz, bw, bd, 0.230, 5.8, 2.45, -1, true);

    /* Taman courtyard berkanstin, bangku, & jalur batu antar-bay + pelataran parkir timur lengkap (lenyapkan hamparan abu-abu botak!) */
    for (const [cxC, czC, cwC] of [[-4029, -160, 44], [-4038, -129, 44], [-4041, -99, 48], [-4042, -67, 54]]) {
      const fC = frame(cxC, czC, 0.230);
      LMK.put(matAndesite, box(fC, 0, 0, 0.04, cwC, 0.22, 3.8), -1);
      LMK.put(w1Green,     box(fC, 0, 0, 0.24, cwC - 1.2, 0.34, 2.8), -1);
      LMK.put(matWhiteClean, box(fC, -cwC * 0.25, 2.4, 0.22, 2.2, 0.42, 0.56), -1);
      LMK.put(matWhiteClean, box(fC,  cwC * 0.25, 2.4, 0.22, 2.2, 0.42, 0.56), -1);
    }
    {
      const fLot = frame(-3985.0, -112.0, 0.222);
      for (let k = 0; k < 6; k++) {
        const dv = -24.0 + k * 6.2;
        if (Math.abs(dv - 6.0) < 4.8) continue; // Sisakan jalur masuk porte-cochere
        const [cxP, czP] = fLot.P(8.5, dv);
        if (!ctx.roadNear?.(cxP, czP, -1, 1.0) && !ctx.inBld?.(cxP, czP, 0.8)) {
          LMK.put(matWhiteClean, box(fLot, 8.5, dv - 2.1, 0.075, 4.4, 0.014, 0.10), -1);
          parkVehicle(ctx, cxP, czP, -0.222, 0.07);
        }
      }
      /* Pos satpam gerbang timur + lampu halaman */
      const [psx, psz] = fLot.P(14.5, -36.0);
      if (!ctx.roadNear?.(psx, psz, -1, 0.8)) {
        const fPs = frame(psx, psz, 0.222);
        LMK.put(matWhiteClean, box(fPs, 0, 0, -0.14, 2.8, 2.75, 2.4), -1);
        LMK.put(matDarkCharc,  box(fPs, 0, 0,  2.60, 3.2, 0.22, 2.8), -1);
        LMK.put(matAplGlass,   box(fPs, 1.42, 0, 1.08, 0.10, 0.95, 1.5), -1);
      }
      for (const dv of [-34, -14, 18]) {
        const [lx, lz] = fLot.P(12.0, dv);
        if (!ctx.roadNear?.(lx, lz, -1, 0.6)) {
          LMK.put(matGalvSteel, cyl(lx, lz, 0.04, 6.2, 0.08, 0.06, 6), -1);
          LMK.put(matTollGlow,  box(frame(lx, lz, 0.222), 0, 0, 6.18, 0.62, 0.16, 0.34), -1);
        }
      }
    }

    /* Koridor tulang belakang barat penyatu 5 bay (+2.1 m bebas w969956642!) + selasar penghubung tengah + sayap timur r13049282! */
    emitPavilionBay(-4073.0, -113.5, 11.2, 134.0, 0.230, 6.0, 2.05, -1, false);
    emitPavilionBay(-4038.0, -114.0,  4.6, 122.0, 0.230, 4.2, 0.75, -1, false); // Selasar penghubung tengah rendah antar-5-bay (step_16!)
    emitPavilionBay(-3983.5, -140.5, 48.0,  15.6, 0.230 + Math.PI * 0.5, 6.0, 2.35, -1, true); // Sayap timur memanjang NNE-SSW (step_16!)

    /* Kanopi Porte-Cochère timur (w1210306346) menaungi loop jalan masuk w1210306345 */
    {
      const fCan = frame(-3984.5, -104.0, 0.222);
      LMK.put(matDarkCharc, box(fCan, 0, 0, 4.15, 10.6, 0.36, 6.4), -1);
      LMK.put(matRoofWeath, box(fCan, 0, 0, 4.50, 10.9, 0.16, 6.7), -1);
      for (const du of [-4.4, 4.4]) for (const dv of [-2.4, 2.4]) {
        LMK.put(matWhiteClean, cyl(...fCan.P(du, dv), -0.15, 4.3, 0.18, 0.18, 8), -1);
      }
    }

    const emitRecessedPolyHip = (ring, fid, H, wallMat, roofMat, rise = 2.2) => {
      const c0 = centroid(ring);
      const core = safeInset(ring, 0.42) || ring;
      LMK.put(matAndesite, ext([ring], -0.15, 0.48), fid);
      LMK.put(matAplGlass, ext([core],  0.48, H - 0.58), fid);
      LMK.put(wallMat,     ext([ring],  0.48, 1.30), fid);
      if (H > 5.0) LMK.put(wallMat, ext([ring], 3.15, Math.min(H - 0.58, 3.85)), fid);
      LMK.put(wallMat,     ext([ring],  H - 0.58, H), fid);
      LMK.put(roofMat,     polyLimasan(ring, H - 0.02, rise, 0.22), fid);
      for (const e of edges(ring, 5)) {
        const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
        let nx = e.n[0], nz = e.n[1];
        if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
        const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
        const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
        const nP = Math.max(2, Math.floor(e.l / 5.2));
        for (let k = 0; k <= nP; k++) {
          LMK.put(matWhiteClean, box(fE, (k / nP) * e.l, sOut * 0.12, 0.48, 0.36, H - 0.48, 0.38), fid);
        }
      }
    };
    addDet('w1210306352', ({ fid, ring }) => emitRecessedPolyHip(ring, fid, 5.8, matMegaCream, matRoofWeath, 2.45));
    addDet('w521154276',  ({ fid, ring }) => emitRecessedPolyHip(ring, fid, 5.6, matMegaCream, matRoofWeath, 2.15));

    /* Tembok beton precast + pagar spandek perak tinggi + kanstin pot biru sepanjang utara Jl. Arjuna Utara (VERIFIED Street View step_70!) */
    const arjWallPts = [
      [-4044.0, 44.2], [-4008.5, 31.2], [-3978.0, 16.5],
      [-3963.5, 8.2],  [-3950.0, -1.2], [-3943.5, -7.0],
    ];
    for (let i = 0; i < arjWallPts.length - 1; i++) {
      const [ax, az] = arjWallPts[i], [bx, bz] = arjWallPts[i + 1];
      const len = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bz - az, bx - ax);
      const fW = frame((ax + bx) * 0.5, (az + bz) * 0.5, ang);
      LMK.put(matConcEmb,   box(fW, 0, 0, -0.15, len + 0.14, 2.45, 0.34), -1);
      LMK.put(matRoofWeath, box(fW, 0, 0,  2.28, len + 0.10, 1.55, 0.14), -1);
      /* Deretan pot silinder biru khas tepi Jl. Arjuna Utara (step_70!) */
      const nPot = Math.max(2, Math.floor(len / 3.4));
      for (let k = 0; k < nPot; k++) {
        const [px, pz] = fW.P(-len * 0.46 + (k + 0.5) * (len * 0.92 / nPot), 0.72);
        LMK.put(spbuBlu, cyl(px, pz, 0.05, 0.48, 0.24, 0.24, 8), -1);
      }
    }

    /* Pohon rindang terverifikasi satelit step_16: 5 pohon di courtyard Bay 1–2 + sabuk hijau barat/timur + hutan penyangga selatan! */
    if (ctx.state) {
      ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
      for (const [tx, tz, sp, sc] of [
        // 5 pohon rimbun tepat di taman courtyard terbuka antara Bay 1 & Bay 2 (persis satelit step_16!)
        [-4048, -162.5, 11, 0.92], [-4038, -160.0, 1, 0.96], [-4028, -157.8, 11, 0.94],
        [-4016, -155.0, 1, 0.92],  [-4006, -152.8, 11, 0.88],
        // Barisan pohon peneduh tepi timur sepanjang Tanjung Duren Timur III (antara 5-Bay & Adhimix)
        [-3976, -118, 11, 0.92], [-3986, -82, 1, 0.96], [-3991, -60, 11, 0.94],
        [-3996, -38, 1, 0.98],   [-4001, -18, 11, 0.95], [-4004, 4, 1, 0.96],
        // Sabuk pohon barat di antara Spine 5-Bay & Gg. H. Soleh Pedo (w969956642)
        [-4084, -148, 11, 0.86], [-4090, -118, 11, 0.86], [-4096, -86, 11, 0.88], [-4102, -52, 11, 0.90],
        // Sabuk hutan hijau lebat selatan Bay 5 (persis satelit step_16 & step_56 — bebas w1031141278 & w30177600!)
        [-4092, -6, 1, 1.04],  [-4074, -4, 6, 1.02],  [-4054, -2, 1, 1.05],  [-4032, 0, 11, 1.00],
        [-4014, 6, 1, 1.02],   [-4088, 12, 6, 1.04],  [-4066, 14, 1, 1.05],  [-4044, 14, 11, 1.02],
        [-4022, 16, 1, 0.98],  [-4132, 16, 1, 1.06],  [-4154, 18, 6, 1.04],  [-4176, 22, 1, 1.06],
        [-4144, 34, 11, 1.02], [-4168, 38, 1, 1.04],  [-4192, 42, 6, 1.02],
      ]) {
        ctx.state.EXTRA_TREES.push([tx, tz, sp, sc, 1.35, 2, 0.08]);
      }
    }
  }

  /* 7E) YARD BETON & BATCHING PLANT PT ADHIMIX RMC INDONESIA · PLANT TAMAN ANGGREK
         (VERIFIED 2026 Satellite step_16 & Apr 2025 Street View step_39, step_41, step_68!) */
  {
    const matAdimixYard = groundMat(3, { color: 0xd8d2c6, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -1 });
    const mkYardGeo = subdividedFlatPoly || flatPoly;
    /* Hamparan yard beton berdebu lapuk (0% rumput menyembul & bebas 0.00 m dari Jl. Aranda / w30177600!) */
    const gAdY = mkYardGeo([[
      [-3961.0, -162.0], [-3916.0, -155.0], [-3920.5, -126.0], [-3926.5, -88.0],
      [-3930.5, -42.0],  [-3932.5, -29.0],  [-3935.5, -18.5],  [-3938.8, -12.5],
      [-3943.8, -7.2],   [-3976.0, -10.5],  [-3986.0, -24.0],  [-3970.0, -112.0],
    ]], 0.058, -1);
    const aAY = gAdY.attributes.aRoad; for (let i = 0; i < aAY.count; i++) aAY.setXYZ(i, 24, 1, 0);
    const mAdY = new THREE.Mesh(gAdY, matAdimixYard);
    mAdY.receiveShadow = true; mAdY.castShadow = false; mAdY.userData.staticFreeze = true;
    scene.add(mAdY);

    /* Bespoke gedung operasional PT Adhimix: kaca reses 0.42 m, kanopi, roll-up workshop bay, & ventilasi atap! */
    const emitAdhimixBld = (ring, fid, H, wallMat, roofMat, rise, signLabel) => {
      const c0 = centroid(ring);
      const core = safeInset(ring, 0.42) || ring;
      LMK.put(matAndesite, ext([ring], -0.15, 0.46), fid);
      LMK.put(matAplGlass, ext([core],  0.46, H - 0.56), fid);
      LMK.put(wallMat,     ext([ring],  0.46, 1.35), fid);
      if (H > 5.0) LMK.put(wallMat, ext([ring], 3.15, Math.min(H - 0.56, 3.85)), fid);
      LMK.put(wallMat,     ext([ring],  H - 0.56, H), fid);
      LMK.put(roofMat,     polyLimasan(ring, H - 0.02, rise, 0.22), fid);
      for (const e of edges(ring, 5)) {
        const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
        let nx = e.n[0], nz = e.n[1];
        if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
        const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
        const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
        const nP = Math.max(2, Math.floor(e.l / 5.0));
        for (let k = 0; k <= nP; k++) LMK.put(matWhiteClean, box(fE, (k / nP) * e.l, sOut * 0.12, 0.46, 0.34, H - 0.46, 0.38), fid);
        if (e.l > 9 && signLabel) {
          LMK.put(spbuBlu, box(fE, e.l * 0.5, sOut * 0.30, H - 0.52, e.l * 0.72, 0.52, 0.28), fid);
          put3DText(LMK, matWhiteClean, signLabel, ...fE.P(e.l * 0.5, sOut * 0.48), H - 0.26, nx, nz, 0.34, 0.07, fid, 0.07, 0.03);
          signLabel = '';
        }
      }
    };
    addDet('w521154252', ({ fid, ring }) => emitAdhimixBld(ring, fid, 6.2, matMegaCream, matRoofWeath, 2.35, 'PT ADHIMIX RMC'));
    addDet('w521154253', ({ fid, ring }) => emitAdhimixBld(ring, fid, 5.2, matConcEmb,   matShopRust,  1.95, 'BENGKEL ARMADA'));
    addDet('w521154248', ({ fid, ring }) => emitAdhimixBld(ring, fid, 5.4, matWhiteClean, matRoofWeath, 1.85, 'DISPATCH'));
    addDet('w521154249', ({ fid, ring }) => emitAdhimixBld(ring, fid, 4.2, matWhiteClean, matRoofWeath, 1.35, ''));
    addDet('w521154250', ({ fid, ring }) => emitAdhimixBld(ring, fid, 5.6, matConcEmb,    matShopRust,  1.55, ''));

    /* Gerbang Utama NE PT Adhimix (123 Jl. Aranda — VERIFIED Apr 2025 Street View step_39!):
       Pos jaga putih berjendela gelap + anak tangga kuning-hijau + tiang gerbang baja merah! */
    {
      const fGateAd = frame(-3919.5, -153.5, 1.38);
      LMK.put(matWhiteClean, box(fGateAd, 0, -2.6, -0.15, 4.4, 3.15, 3.6), -1);
      LMK.put(matCoolGrey,   box(fGateAd, 0, -2.6,  2.98, 4.9, 0.26, 4.1), -1);
      LMK.put(matDarkCharc,  box(fGateAd, 0.2, -0.78, 1.35, 1.85, 1.15, 0.14), -1);
      LMK.put(spbuYel,       box(fGateAd, -1.4, -0.60, 0.08, 1.35, 0.24, 0.72), -1); // Tangga pintu kuning-hijau!
      for (const dv of [0.6, 8.2]) LMK.put(spbuRed, box(fGateAd, 1.6, dv, -0.15, 0.28, 2.75, 0.28), -1);
    }

    /* Tembok timur PT Adhimix sepanjang Jl. Aranda: berbalut spanduk hutan hijau + jaring paranet hitam + bollard merah-putih (persis step_41!) */
    const adEastWall = [
      [-3929.5, -44.0], [-3927.5, -88.0], [-3923.2, -112.0], [-3919.2, -130.0], [-3916.5, -143.0],
    ];
    for (let i = 0; i < adEastWall.length - 1; i++) {
      const [ax, az] = adEastWall[i], [bx, bz] = adEastWall[i + 1];
      const len = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bz - az, bx - ax);
      const fW = frame((ax + bx) * 0.5, (az + bz) * 0.5, ang);
      LMK.put(matForestTarp, box(fW, 0, 0, -0.15, len + 0.12, 2.35, 0.34), -1); // Tembok berbalut spanduk hutan hijau!
      LMK.put(matParanet,    box(fW, 0, 0,  2.20, len + 0.08, 1.65, 0.10), -1); // Jaring paranet penahan debu di atas tembok!
      /* Bollard pipa merah-putih portabel di pinggir trotoar Jl. Aranda (step_41!) */
      const nBol = Math.max(2, Math.floor(len / 8.5));
      for (let k = 0; k < nBol; k++) {
        const [px, pz] = fW.P(-len * 0.42 + (k + 0.5) * (len * 0.84 / nBol), -1.15);
        LMK.put(matConcEmb,    cyl(px, pz, 0.04, 0.22, 0.18, 0.16, 8), -1);
        LMK.put(matWhiteClean, cyl(px, pz, 0.26, 0.85, 0.04, 0.04, 6), -1);
        LMK.put(spbuRed,       cyl(px, pz, 0.88, 0.26, 0.045, 0.045, 6), -1);
      }
    }

    /* Tembok beton + pagar seng bergelombang tepi selatan-tenggara Jl. Arjuna Utara (persis step_28 & step_68!) */
    const wallPts = [[-3930.5, -42.0], [-3932.2, -29.0], [-3935.2, -18.5], [-3938.5, -12.5], [-3943.5, -7.0]];
    for (let i = 0; i < wallPts.length - 1; i++) {
      const [ax, az] = wallPts[i], [bx, bz] = wallPts[i + 1];
      const len = Math.hypot(bx - ax, bz - az), fW = frame((ax + bx) * 0.5, (az + bz) * 0.5, Math.atan2(bz - az, bx - ax));
      LMK.put(matConcEmb,   box(fW, 0, 0, -0.15, len + 0.12, 2.35, 0.34), -1);
      LMK.put(matRoofWeath, box(fW, 0, 0,  2.18, len + 0.08, 1.45, 0.14), -1);
    }

    /* 3 Silo semen vertikal + menara batching baja + conveyor agregat miring + bak pasir/split beton (persis satelit step_16!) */
    for (const [sx, sz] of [[-3955.0, -92.0], [-3957.0, -82.0], [-3959.0, -72.0]]) {
      LMK.put(matGalvSteel,  box(frame(sx, sz, 0.2), 0, 0, -0.15, 3.8, 4.4, 3.8), -1);
      LMK.put(matWhiteClean, cyl(sx, sz, 4.2, 10.6, 1.72, 1.72, 12), -1);
      LMK.put(matCoolGrey,   cyl(sx, sz, 14.8, 0.95, 1.74, 0.92, 12), -1);
      LMK.put(spbuBlu,       cyl(sx, sz, 11.4, 1.15, 1.75, 1.75, 12), -1); // Pita biru khas PT Adhimix!
    }
    /* Menara batching & conveyor agregat + 3 bak bunker material pasir/batu pecah */
    const fConv = frame(-3950.5, -62.0, 1.44);
    LMK.put(matGalvSteel, box(fConv, 0, 0, -0.15, 6.2, 10.4, 5.4), -1);
    LMK.put(matCoolGrey,  box(fConv, 0, 0,  6.20, 6.6,  3.6, 5.8), -1);
    for (let b = 0; b < 3; b++) {
      const fBin = frame(-3962.0 - b * 2.2, -46.0 + b * 7.8, 0.22);
      LMK.put(matConcEmb,   box(fBin, 0, -3.2, -0.15, 7.6, 2.4, 0.42), -1);
      LMK.put(matConcEmb,   box(fBin, 0,  3.2, -0.15, 7.6, 2.4, 0.42), -1);
      LMK.put(matDustYard,  box(fBin, 0,  0.0,  0.10, 6.8, 1.55, 5.6), -1);
    }

    /* 6 Truk molen ready-mix putih-biru parkir rapi dalam 2 baris di yard Adhimix (persis satelit step_16!) */
    for (const [mx, mz, mang] of [
      [-3955.0, -114.0, 1.48], [-3948.5, -112.5, 1.48], [-3942.0, -111.0, 1.48],
      [-3954.0, -101.0, 1.48], [-3947.5,  -99.5, 1.48], [-3962.5,  -58.0, 1.38],
    ]) {
      const fTr = frame(mx, mz, mang);
      LMK.put(matWhiteClean, box(fTr,  2.4, 0, 0.55, 2.0, 1.95, 2.25), -1); // Kabin truk molen
      LMK.put(matAplGlass,   box(fTr,  3.4, 0, 1.45, 0.14, 0.78, 1.95), -1);
      LMK.put(matDarkCharc,  box(fTr, -0.6, 0, 0.42, 4.8, 0.58, 2.15), -1); // Sasis
      LMK.put(matWhiteClean, box(fTr, -0.7, 0, 1.05, 4.0, 1.85, 1.95), -1); // Drum molen putih
      LMK.put(spbuBlu,       box(fTr, -0.7, 0, 1.68, 3.4, 0.42, 2.00), -1); // Strip biru Adhimix!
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
    const core = safeInset(ring, 0.44) || ring;
    LMK.put(matAplGlass,  ext([core],  1.20, H - 0.55), fid); // Kaca reses 0.44 m -> NOL z-fighting!
    LMK.put(matMegaCream, ext([ring], -0.15, 1.25), fid);
    LMK.put(matMegaCream, ext([ring],  3.30, 4.70), fid);
    LMK.put(matMegaCream, ext([ring],  6.75, H), fid);
    LMK.put(matDarkCharc, polyLimasan(ring, H, 3.8, 0.36), fid); // Atap perisai arang gelap persis satelit z20 & sv_04!
    for (const e of edges(ring, 5)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      // Lisplang krem-putih institusional Setneg RI (NOL kuning Golkar di Setneg!)
      LMK.put(matWhiteClean, box(fE, e.l * 0.5, sOut * 0.26, H - 0.52, e.l + 0.16, 0.44, 0.52), fid);
      const nP = Math.max(2, Math.floor(e.l / 4.8));
      for (let k = 0; k <= nP; k++) {
        LMK.put(matWhiteClean, box(fE, (k / nP) * e.l, sOut * 0.28, -0.15, 0.42, H + 0.15, 0.52), fid);
      }
    }
  };
  yield;
  addDet('w505188143', ({ fid, ring }) => buildSetnegCrossWing(ring, fid));
  addDet('w505188142', ({ fid, ring }) => buildSetnegCrossWing(ring, fid));

  /* Balai & Paviliun Utara Kompleks Setneg RI (w506376008: dinding putih klasik + kaca reses + koloni pilar + atap limasan genteng merah!) */
  addDet('w506376008', ({ fid, ring }) => {
    const H = 7.4, c0 = centroid(ring);
    const core = safeInset(ring, 0.44) || ring;
    LMK.put(matAplGlass,   ext([core],  1.15, H - 0.55), fid);
    LMK.put(matWhiteClean, ext([ring], -0.15, 1.15), fid);
    LMK.put(matWhiteClean, ext([ring],  3.55, 4.35), fid);
    LMK.put(matWhiteClean, ext([ring],  H - 0.55, H), fid);
    LMK.put(matTerra,      polyLimasan(ring, H - 0.02, 3.6, 0.44), fid);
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
    const core = safeInset(ring, 0.44) || ring;
    LMK.put(matAplGlass,  ext([core],  0.80, H - 0.80), fid);
    LMK.put(matMegaCream, ext([ring], -0.15, 3.55), fid);
    for (let y = 5.45; y < H - 0.80; y += 3.05) {
      LMK.put(matMegaCream, ext([ring], y, Math.min(H - 0.80, y + 1.15)), fid);
    }
    LMK.put(matMegaCream, ext([ring], H - 0.80, H), fid);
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
  yield;
  addDet('w1331903094', ({ fid, ring }) => {
    const H = 15.2, c0 = centroid(ring);
    const core = safeInset(ring, 0.46) || ring;
    LMK.put(matAplGlass,  ext([core],  0.60, H - 1.80), fid);
    LMK.put(matMegaCream, ext([ring], -0.15, 3.80), fid);
    for (let y = 5.85; y < H - 1.80; y += 3.25) {
      LMK.put(matMegaCream, ext([ring], y, Math.min(H - 1.80, y + 1.20)), fid);
    }
    // Mahkota parapet KUNING GOLKAR tegas di puncak gedung (strictly disjoint di atas H-1.80 -> NOL z-fighting!)
    LMK.put(spbuYel,      ext([ring], H - 1.80, H), fid);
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
      }
      const nP = Math.max(3, Math.floor(e.l / 5.5));
      for (let k = 0; k <= nP; k++) {
        LMK.put(matWhiteClean, box(fE, (k / nP) * e.l, sOut * 0.34, -0.15, 0.44, H - 1.80, 0.62), fid);
      }
    }
  });

  addDet('w500599399', ({ fid, ring }) => {
    const H = 11.4, c0 = centroid(ring);
    const core = safeInset(ring, 0.44) || ring;
    LMK.put(matAplGlass,  ext([core],  1.30, H - 0.65), fid);
    LMK.put(matMegaCream, ext([ring], -0.15, 1.35), fid);
    LMK.put(matMegaCream, ext([ring],  3.60, 5.15), fid);
    LMK.put(matMegaCream, ext([ring],  7.40, H), fid);
    LMK.put(matDarkCharc, polyLimasan(ring, H, 2.8, 0.30), fid);
    for (const e of edges(ring, 6)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      LMK.put(spbuYel, box(fE, e.l * 0.5, sOut * 0.28, H - 0.65, e.l + 0.14, 0.58, 0.52), fid);
    }
  });

  /* Gerbang Selatan & Utara DPP Partai Golkar (Jl. Anggrek Neli Murni — Street View sv_07 & sv_08 Apr 2025!) */
  {
    // Gerbang Selatan (-3616.5, 117.5): digeser ke dalam properti (> 3.2 m bebas Jl. Anggrek Neli Murni!)
    const fGS = frame(-3616.5, 117.5, -1.82);
    const yGS = (getGroundY ? getGroundY(-3616.5, 117.5) : 0.10);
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
    // Atap datar bertingkat kontemporer (strictly disjoint -> NOL z-fighting!)
    LMK.put(matMegaCream, ext([ring], H - 0.72, H - 0.18), fid);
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
  yield;
  addDet('w156921628', ({ fid, ring }) => {
    const H = 6.2;
    const core = safeInset(ring, 0.44) || ring;
    LMK.put(matAndesite,  ext([ring], -0.15, 0.55), fid);
    LMK.put(matAplGlass,  ext([core],  3.20, H - 0.55), fid); // Clerestory reses olahraga!
    LMK.put(matMegaCream, ext([ring],  0.55, 3.20), fid);
    LMK.put(matDarkCharc, ext([ring],  H - 0.55, H + 0.05), fid);
    LMK.put(matBaySilver, polyLimasan(ring, H + 0.05, 2.9, 0.26), fid); // Atap pelana metal perak-putih persis satelit z19!
    // Lapangan tenis outdoor biru berbingkai hijau tepat di barat GOR Sasana Krida (step_12_shot_1.png!)
    emitOutdoorTennisCourt(-4131.5, 424.5, 0.0, 17.5, 33.5, w1Green, spbuBlu, -1);
    // Lapangan Bola Voli Sasana Krida Handayani (tepat selatan GOR, paved court + garis putih + tiang net!)
    const fBsk = frame(-4108.5, 453.0, 0.0);
    const yB = (getGroundY ? getGroundY(-4108.5, 453.0) : 0.10) + 0.075;
    LMK.put(matAndesite,   box(fBsk, 0, 0, yB - 0.14, 18.0, 0.16, 24.0), -1);
    LMK.put(w1Green,       box(fBsk, 0, 0, yB + 0.01, 14.5, 0.04, 20.0), -1);
    LMK.put(spbuBlu,       box(fBsk, 0, 0, yB + 0.03, 11.0, 0.04, 17.2), -1);
    LMK.put(matWhiteClean, box(fBsk, 0, 0, yB + 0.055, 11.0, 0.015, 0.12), -1);
    LMK.put(matWhiteClean, box(fBsk, 0, -8.55, yB + 0.055, 11.0, 0.015, 0.12), -1);
    LMK.put(matWhiteClean, box(fBsk, 0,  8.55, yB + 0.055, 11.0, 0.015, 0.12), -1);
    LMK.put(matGalvSteel,  box(fBsk, -5.8, 0, yB + 0.04, 0.10, 2.45, 0.10), -1);
    LMK.put(matGalvSteel,  box(fBsk,  5.8, 0, yB + 0.04, 0.10, 2.45, 0.10), -1);
    LMK.put(matWhiteClean, box(fBsk,  0,   0, yB + 2.25, 11.6, 0.12, 0.05), -1);
    // Twin dense tall tree alleys flanking east & west sides of GOR Sasana Krida (1:1 Google Maps step_12_shot_1.png!)
    const extraT = (ctx.state.EXTRA_TREES ||= []);
    for (let tz = 398; tz <= 466; tz += 9.5) {
      extraT.push([-4144.5, tz, tz % 2 ? 0 : 7, 1.05, 0.85, 2]);
      extraT.push([-4091.5, tz, tz % 2 ? 7 : 11, 1.02, 0.85, 2]);
    }
    // Lapangan Tenis Outdoor Komplek BI di timur TK Yasporbi (persis Street View sv_09_zoneB_komplek_bi_gor.png!)
    emitOutdoorTennisCourt(-4311.5, 294.5, 0.0, 16.0, 29.0, w1Green, spbuBlu, -1);
  });

  /* 8D) GEDUNG DATA TOMANG (w514712502) + PARKIR ASPAL & PENGAIRAN TENNIS COURTS (VERIFIED sv_01 & 07_tanjung_duren_lurah_masjid_z20.jpg!) */
  addDet('w514712502', ({ fid, ring }) => {
    const H = 6.4, c0 = centroid(ring);
    const core = safeInset(ring, 0.44) || ring;
    LMK.put(matAplGlass,  ext([core],  1.15, H - 0.55), fid);
    LMK.put(matMegaCream, ext([ring], -0.15, 1.15), fid);
    LMK.put(matMegaCream, ext([ring],  3.25, 4.05), fid);
    LMK.put(matMegaCream, ext([ring],  H - 0.55, H), fid);
    LMK.put(matTerra,     polyLimasan(ring, H - 0.02, 3.3, 0.30), fid); // Atap pelana cokelat-merah tua panjang persis satelit z20!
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
      parkVehicle(ctx, ...fPk.P(u, -4.5), fPk.ry - Math.PI * 0.5, yP + 0.02);
    }
    emitOutdoorTennisCourt(-4331.5, -140.0, 0.0, 16.8, 33.0, w1Green, spbuBlu, -1);
  });

  /* 8E) ERHA CENTRAL KEMANGGISAN (w494108449, Jl. Kemanggisan Utama Raya — VERIFIED Street View sv_05 Nov 2024!):
         Fasad matte abu-arang gelap + kaca reses 0.46 m (NOL z-fighting) + kanopi kaca masuk + papan nama ERHA Central */
  addDet('w494108449', ({ fid, ring }) => {
    const H = 10.6, c0 = centroid(ring);
    const core = safeInset(ring, 0.46) || ring;
    LMK.put(matAplGlass,  ext([core],  0.95, H - 0.55), fid);
    LMK.put(matPusriDark, ext([ring], -0.15, 1.00), fid);
    LMK.put(matPusriDark, ext([ring],  3.60, 5.15), fid);
    LMK.put(matPusriDark, ext([ring],  7.55, H - 0.55), fid);
    LMK.put(matDarkCharc, ext([ring], H - 0.55, H + 0.35), fid);
    for (const e of edges(ring, 5)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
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

  /* 9) DETAIL PENUH SELURUH GEDUNG, PARSEL, LOGO RESMI, BILLBOARD IKLAN, & PROPS TEPI JL. ARJUNA UTARA & SELATAN */
  const arjShared = {
    gg, rdById, matConcEmb, matGalvSteel, matMegaCream, matMegaStone, matMegaRidge, matPusriDark,
    matRoofWeath, matShopRust, matArjCoral, matTollGlow, mkMatteTile,
  };
  yield;
  initArjunaCorridorDetails(ctx, arjShared);
  yield;
  /* 10) OVERHAUL MENYELURUH GANG & KAWASAN JL. KEMANGGISAN JAYA – JL. ARJUNA I A – JL. TAMAN ANGGREK */
  initKemanggisanJayaOverhaul(ctx, arjShared);
  yield;
  /* 11) OVERHAUL KAWASAN PERUMAHAN SEKITAR JL. ARJUNA (TANJUNG DUREN SELATAN & KOMPLEK BI KEMANGGISAN) */
  initArjunaResidentialOverhaul(ctx, arjShared);
  yield;
  /* 12) OVERHAUL BLOK BELAKANG HOTEL MEGA ANGGREK (VILA/ESTATE, KOLAM RENANG, MASJID AL-AMIN, TAMAN SAKU) */
  initArjunaMegaRearOverhaul(ctx, arjShared);
  yield;
  /* 13) BESPOKE CIVIC LANDMARKS KEMANGGISAN ILIR & KOMPLEK BI (Masjid Al-Hidayah, Aula BI, TK Yasporbi III, GBI, RW 08) */
  initKemanggisanCivicLandmarks(ctx, arjShared);
}
