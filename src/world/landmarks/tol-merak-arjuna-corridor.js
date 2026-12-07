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
  const { frame, ext } = ctx.LK;
  const {
    LMK, ROADS, U, archSolidPBR, box, cyl, flatPoly, groundMat, lbGlow, matAndesite, matCoolGrey, matDarkCharc,
    matWhiteClean, mkGlowSignMat, patch, rep, scene, spbuRed, spbuYel,
  } = ctx;

  ctx.CUSTOM_STERILE_RECTS = ctx.CUSTOM_STERILE_RECTS || [];
  ctx.CUSTOM_STERILE_RECTS.push(
    [-3945, -3895, -32, 34], // Zona portal & kolong Terowongan Underpass Tanjung Duren Selatan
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

    /* Helper tempel panel mural flush di permukaan tembok penahan kiri/kanan portal utara & selatan */
    const mountWallMural = (rd, sStart, sEnd, matMural, panelH = 3.85) => {
      if (!rd) return;
      const p0 = rd.pl.at(Math.max(0, Math.min(rd.pl.L, sStart)));
      const p1 = rd.pl.at(Math.max(0, Math.min(rd.pl.L, sEnd)));
      const dx = p1[0] - p0[0], dz = p1[1] - p0[1], len = Math.hypot(dx, dz);
      if (len < 3) return;
      const mx = (p0[0] + p1[0]) * 0.5, mz = (p0[1] + p1[1]) * 0.5;
      const outOff = -5.18; // tepat 4 cm di depan permukaan tembok penahan beton!
      const tx = dx / len, tz = dz / len;
      const nx = -tz * -1, nz = tx * -1; // arah -v menghadap keluar ke Jl. Arjuna
      const px = mx + nx * Math.abs(outOff), pz = mz + nz * Math.abs(outOff);
      const gM = new THREE.PlaneGeometry(len, panelH);
      gM.rotateY(Math.atan2(nx, nz));
      gM.translate(px, 0.52 + panelH * 0.5, pz);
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
    /* Mural komunitas tambahan sepanjang tembok penahan Jl. Arjuna Utara & Selatan ke arah barat */
    const rdNWest = rdById.get('w509530222');
    const rdSWest = rdById.get('w509530221');
    if (rdNWest) {
      mountWallMural(rdNWest, 160, 192, matMuralEast, 3.80);
      mountWallMural(rdNWest, 330, 362, matMuralWest, 3.80);
    }
    if (rdSWest) {
      mountWallMural(rdSWest, 120, 152, matMuralEast, 3.80);
      mountWallMural(rdSWest, 280, 312, matMuralWest, 3.80);
    }

    /* 5B) APRON ASPAL SIMPANG Y TERBUKA (UTARA & SELATAN PORTAL UNDERPASS w406822994):
           - Memakai shader aspal jalan asli `groundMat(2)` (cls=0 -> 100% menyatu warna, retak, & genangan hujan; NOL kanstin silang internal!)
           - Poligon diikat langsung ke shared frame `fPorN`/`fPorS` (masuk +2.2 m ke mulut kolong) & tepi eksak w30177600/w509530226/w756608838
           - Kanstin hitam-putih 3D HANYA di tepi luar jalan sejati, inset 0.13 m ke dalam agar segaris 0.00 m dengan kanstin jalan eksisting
           - Marka garis pemisah 2-arah bersih tanpa panah */
    {
      const rdArjN = rdById.get('w30177600');
      const rdArjS = rdById.get('w509530226');
      const rdTmnS = rdById.get('w756608838');
      const rdUp   = rdById.get('w406822994');
      const yApronN = Math.max(rdArjN?.y0 ?? 0.490, rdUp?.y0 ?? 0.488) + 0.005;
      const yApronS = Math.max(rdArjS?.y0 ?? 0.500, rdUp?.y0 ?? 0.488, rdTmnS?.y0 ?? 0.480) + 0.005;

      /* Reuse exact road asphalt shader (`gnd2`, 0 extra programs!) with pure-units polygonOffset (-9 > road -6, < mark -12) */
      const matApronAsph = groundMat(2, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -9 });
      const addApronMesh = (ring, yPos) => {
        const g = flatPoly([ring], yPos, -1);
        const a = g.attributes.aRoad;
        for (let i = 0; i < a.count; i++) a.setXYZ(i, 20, 1, 0);
        const m = new THREE.Mesh(g, matApronAsph);
        m.receiveShadow = true; m.castShadow = false; m.userData.staticFreeze = true;
        scene.add(m);
      };

      const matRoadMark = archSolidPBR(new THREE.MeshStandardMaterial({
        color: 0xd6d4ca, roughness: 0.72, metalness: 0.0,
      }), 'tmUpMark', { scale: 0.12, wetK: 0.14 });

      /* Poligon eksak Simpang Y Utara (tepi tepat di tepi jalan w30177600 & masuk +2.2 m ke mulut portal hijau fPorN) */
      const nPorE = fPorN.P(4.85, 0.0),  nPorEIn = fPorN.P(4.85, 2.2);
      const nPorW = fPorN.P(-4.85, 0.0), nPorWIn = fPorN.P(-4.85, 2.2);
      const northApronRing = [
        [-3923.48, -33.91], // Tepi Timur eksak w30177600 (z=-34)
        [-3921.55, -28.40], // Menutup sudut Timur w406822994 (-3921.84, -28.66) tanpa menyisakan tonjolan
        [-3918.70, -16.50], // Sejajar tepi Timur mulut kolong
        nPorE,              // Tepi dalam pilar portal hijau Timur
        nPorEIn,            // +2.2 m masuk ke bayangan terowongan Timur (nol celah pintu!)
        nPorWIn,            // +2.2 m masuk ke bayangan terowongan Barat
        nPorW,              // Tepi dalam pilar portal hijau Barat
        [-3929.40,  -9.20], // Sudut V-apex tepi selatan Jl. Arjuna Utara Barat (bebas lajur!)
        [-3933.98,  -5.59], // Tepi Selatan eksak w30177600 seg 2
        [-3938.27,  -9.19], // Tepi Utara-Barat eksak w30177600 seg 2
        [-3935.25, -13.05], // Lengkungan luar Barat Laut
        [-3932.95, -18.20], // Lengkungan luar Barat Laut
        [-3931.35, -26.35], // Menutup penuh sudut Barat w406822994 (-3931.16, -26.34)
        [-3929.50, -30.20], // Transisi mulus ke tepi Barat w30177600
        [-3929.08, -34.09], // Tepi Barat eksak w30177600 (z=-34)
      ];
      addApronMesh(northApronRing, yApronN);

      /* Poligon eksak Simpang Selatan Portal Underpass (tepi tepat di w406822994 <-> w509530226 <-> w756608838, 100% bebas bangunan!) */
      const sPorE = fPorS.P(-4.85, 0.0), sPorEIn = fPorS.P(-4.85, 2.2);
      const sPorW = fPorS.P(4.85, 0.0),  sPorWIn = fPorS.P(4.85, 2.2);
      const southApronRing = [
        sPorWIn,            // +2.2 m masuk ke bayangan portal Selatan Barat
        sPorEIn,            // +2.2 m masuk ke bayangan portal Selatan Timur
        sPorE,              // Tepi dalam pilar portal Selatan Timur
        [-3908.05,  21.75], // Menutup penuh sudut Timur w406822994 (-3908.28, 21.64), 2.0 m bebas rumah Timur
        [-3909.66,  28.04], // Tepi Timur eksak w756608838 (z=28.5)
        [-3913.34,  28.96], // Tepi Barat eksak w756608838 (z=28.5)
        [-3917.34,  29.00], // Tepi Selatan eksak w509530226 (100% utara rumah sudut SW!)
        [-3920.66,  24.00], // Tepi Utara eksak w509530226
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
      emitCurbStrip([[-3923.48, -33.91], [-3921.55, -28.40], [-3918.70, -16.50], nPorE], yApronN, +1);
      emitCurbStrip([[-3929.08, -34.09], [-3929.50, -30.20], [-3931.35, -26.35], [-3932.95, -18.20], [-3935.25, -13.05], [-3938.27, -9.19]], yApronN, -1);
      emitCurbStrip([nPorW, [-3929.40, -9.20], [-3933.98, -5.59]], yApronN, +1);
      /* 3 Tepi Luar Simpang Selatan Portal */
      emitCurbStrip([sPorE, [-3908.05, 21.75], [-3909.66, 28.04]], yApronS, +1);
      emitCurbStrip([[-3913.34, 28.96], [-3917.34, 29.00]], yApronS, +1);
      emitCurbStrip([[-3920.66, 24.00], [-3918.60, 21.00], sPorW], yApronS, +1);

      /* Helper: Marka garis pemisah 2-arah bersih di atas apron aspal (tanpa panah!) */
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
        [-3926.28, -34.00], [-3926.05, -29.80], [-3925.45, -25.00],
        [-3924.45, -19.80], [-3923.10, -14.20], fPorN.P(0, 0.0), fPorN.P(0, 1.0),
      ], yMarkN, 0.16, false);
      /* Garis pemisah 2-arah cabang Jl. Arjuna Utara Barat (mulus tanpa patah) */
      emitLineStrip([
        [-3926.20, -27.20], [-3928.20, -21.80], [-3930.01, -17.04], [-3932.55, -11.65], [-3936.13, -7.39],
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

    /* Planter sudut rapi & kotak utilitas PPSU hijau — DIPINDAHKAN 100% BEBAS ASPAL & TROTOAR (>= 10 m dari seluruh lajur!) */
    for (const [px, pz, ang, withBox] of [
      [-3941.5, -24.5, -0.78, true],   // Verge rumput luar Barat Laut (13.3 m bebas Jl. Arjuna Utara!)
      [-3909.5, -23.5, -0.58, false],  // Verge rumput depan mural biru Timur (14+ m bebas mulut kolong!)
      [-3902.5,  24.5,  2.52, true],   // Verge rumput sisi Timur portal Selatan (10.6 m bebas aspal & tembok tol!)
    ]) {
      const fPl = frame(px, pz, ang);
      LMK.put(matAndesite, box(fPl, 0, 0, 0.28, 7.2, 0.38, 2.0), -1);
      LMK.put(gg.mats.matSoilMulch, box(fPl, 0, 0, 0.62, 6.6, 0.14, 1.5), -1);
      if (withBox) LMK.put(matPortalGreen, box(fPl, 2.6, 0.08, 0.66, 0.90, 1.30, 0.72), -1);
      for (const du of [-2.4, -0.8, 0.8]) {
        const [sx, sz] = fPl.P(du, 0);
        window.__EXTRA_SHRUBS.push([sx, 0.76, sz, ang + du, 0.92, 0.76, 0.92, 0.82, 0.24, 0.42, du < 0 ? 'shrubBloom' : 'shrubGrass']);
      }
    }
  }

  /* 6) STENSIL TEKS JALAN, BILLBOARD TEPI TOL, & GANTRY PENUNJUK ARAH TOL JAKARTA–MERAK */
  const putRoadText = (px, pz, ry, text, yPos, wP = 15.0, hP = 2.6) => {
    const matTxt = mkGlowSignMat(512, 96, 'tmTxt_' + text.replace(/\W/g, ''), (c, w, h) => {
      c.fillStyle = 'rgba(248, 249, 244, 0.92)';
      c.font = '800 38px "Helvetica Neue", Arial, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(text, w * 0.5, h * 0.5);
    }, 0.05);
    matTxt.transparent = true;
    matTxt.polygonOffset = true;
    matTxt.polygonOffsetFactor = -4;
    const g = new THREE.PlaneGeometry(wP, hP);
    g.rotateX(-Math.PI * 0.5);
    g.rotateY(ry);
    g.translate(px, yPos, pz);
    const m = new THREE.Mesh(g, matTxt);
    m.receiveShadow = true; m.renderOrder = 3; m.userData.staticFreeze = true;
    scene.add(m);
  };
  putRoadText(-3919.0, 2.0, -1.28, 'Jl. Arjuna Utara', 0.505, 11.5, 2.0);
  putRoadText(-4085.0, 64.5, 0.36, 'Jl. Arjuna Utara', 0.505, 12.5, 2.1);
  putRoadText(-4085.0, 97.5, 0.36, 'Jl. Arjuna Selatan', 0.505, 12.5, 2.1);
  putRoadText(-4115.0, 86.5, 0.36, 'Jakarta–Tangerang Toll Rd', 4.685, 18.0, 2.8);
  putRoadText(-4115.0, 100.8, 0.36, 'Jakarta–Tangerang Toll Rd', 4.685, 18.0, 2.8);

  /* Overhead Gantry Penunjuk Arah Tol Jakarta–Merak di (-4170, 112, y = 4.65 m) */
  {
    const fGan = frame(-4170.0, 114.5, -0.35);
    LMK.put(matGalvSteel, cyl(...fGan.P(0, -12.2), 4.60, 6.8, 0.24, 0.20, 8), -1);
    LMK.put(matGalvSteel, cyl(...fGan.P(0,  12.2), 4.60, 6.8, 0.24, 0.20, 8), -1);
    LMK.put(matGalvSteel, box(fGan, 0, 0, 10.95, 0.45, 0.58, 25.0), -1);
    const matTolGan = mkGlowSignMat(512, 128, 'tmGantryMerak', (c, w, h) => {
      c.fillStyle = '#0c5c36'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#ffffff'; c.lineWidth = 6; c.strokeRect(6, 6, w - 12, h - 12);
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '800 30px "Helvetica Neue", Arial, sans-serif';
      c.fillText('TOL JAKARTA - TANGERANG', w * 0.5, 42);
      c.fillStyle = '#ffd54f'; c.font = '800 32px "Helvetica Neue", Arial, sans-serif';
      c.fillText('KEBON JERUK / MERAK  \u2190', w * 0.5, 88);
    }, 0.20);
    const gG = new THREE.PlaneGeometry(9.6, 2.35);
    gG.rotateY(Math.atan2(0.94, -0.34));
    gG.translate(-4170.0, 11.15, 114.5);
    const mG = new THREE.Mesh(gG, matTolGan);
    mG.renderOrder = 2; mG.userData.staticFreeze = true; scene.add(mG);
  }

  /* Billboard Tepi Tanggul Tol Jakarta–Merak (1:1 foto Street View Alex!) */
  for (const [bx, bz, bang, title] of [
    [-3944.0, 6.8, -0.58, 'JAKARTA BARAT'],
    [-4058.0, 51.2, -0.36, 'SPACE AVAILABLE 0888-535'],
  ]) {
    const fBb = frame(bx, bz, bang);
    LMK.put(matGalvSteel, cyl(bx, bz, 0.0, 9.5, 0.34, 0.28, 10), -1);
    LMK.put(matDarkCharc, box(fBb, 0, 0, 9.2, 8.8, 4.4, 0.42), -1);
    const matBb = mkGlowSignMat(512, 256, 'tmBb_' + Math.abs(Math.round(bx)), (c, w, h) => {
      c.fillStyle = '#e8ecf0'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#1b3556'; c.fillRect(0, 0, w, 58);
      c.fillStyle = '#ffffff'; c.font = '800 28px "Helvetica Neue", Arial, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(title, w * 0.5, 30);
      c.fillStyle = '#2a3440'; c.font = '700 34px Georgia, serif';
      c.fillText('TOL JAKARTA - TANGERANG', w * 0.5, 148);
    }, 0.14);
    for (const sd of [-1, 1]) {
      const [px, pz] = fBb.P(0, sd * 0.25);
      const gB = new THREE.PlaneGeometry(8.4, 4.0);
      gB.rotateY(Math.atan2(fBb.v[0] * sd, fBb.v[1] * sd));
      gB.translate(px, 11.4, pz);
      const mB = new THREE.Mesh(gB, matBb);
      mB.renderOrder = 2; mB.userData.staticFreeze = true; scene.add(mB);
    }
  }
}
