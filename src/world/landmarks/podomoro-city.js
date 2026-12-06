import * as THREE from 'three';
import { put3DText, put3DStandingSign, mk3DChannelMat } from './text-3d.js';
import { createGroundGrammar } from './ground-grammar.js';
import { buildBelvedereCupolaTurret, buildArticulatedFacadeBays, putTectonicGazebo } from './tectonic-grammar.js';
import { initSparmanTomangZone } from './sparman-tomang-zone.js';
import { initTolMerakArjunaCorridor } from './tol-merak-arjuna-corridor.js';

export function initPodomoroCity(ctx) {
  const { frame, hollowParapet, safeInset, polyLimasan } = ctx.LK;
  const {
    LMK, REC, addDet, archGlassPBR, archSolidPBR, box, centroid, cyl, edges, ext, lbGlow, matAndesite, matCyanGlass, matLeafD, matLeafL, matSolar, matTerra, matWhiteClean, mkCanvasPBR, orient, patch, rep, scene, slopedPrism, spbuBlu, spbuRed, spbuYel, stoneLM, w1Bronze, w1Champ, w1Green, w1PO, w1Pool, w1SkyGlass, woodLM
  } = ctx;
  const matPull3DWhite = mk3DChannelMat(patch, rep, 'pull3dWht', 0xfafcff, 'vec3(1.22, 1.24, 1.28)', { roughness: 0.18, metalness: 0.22, dayGlow: 0.18, nightGlow: 1.95 });

  /* Material 3D Channel Lettering & Site Detailing untuk Westmark, Hublife, TAR, & Orange Boxes #2-#3 */
  const matWm3DNavy   = mk3DChannelMat(patch, rep, 'wm3dNavy',    0x0c2142, 'vec3(0.85, 0.96, 1.25)', { roughness: 0.20, metalness: 0.38, dayGlow: 0.06, nightGlow: 1.50 });
  const matHub3DWhite = mk3DChannelMat(patch, rep, 'hub3dWhite',  0xfaf8f2, 'vec3(1.18, 1.16, 1.10)', { roughness: 0.18, metalness: 0.18, dayGlow: 0.16, nightGlow: 1.85 });
  const matHub3DBlue  = mk3DChannelMat(patch, rep, 'hub3dBlue',   0x1e74ea, 'vec3(0.32, 0.72, 1.35)', { roughness: 0.20, metalness: 0.22, dayGlow: 0.18, nightGlow: 1.65 });
  const matHubCobalt  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1c6be0, roughness: 0.34, metalness: 0.14 }), 'hubCobaltBand', { scale: 0.35, wetK: 0.20 });
  const matHubParasol = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe68496, roughness: 0.72, metalness: 0.02 }), 'hubPinkParasol', { scale: 0.35, wetK: 0.22 });
  const matPodRoofDeck = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xded5c5, roughness: 0.72, metalness: 0.02 }), 'podRoofDeck', { scale: 0.35, wetK: 0.22 });
  const matPodAsphalt = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.84, metalness: 0.03 }), 'podLotAsphalt', { scale: 0.45, wetK: 0.28 });
  const matPodCarSilv = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc2c8d0, roughness: 0.26, metalness: 0.55 }), 'podCarSilv', { scale: 0.30, wetK: 0.18 });
  const matPodCarBlk  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x22262c, roughness: 0.24, metalness: 0.48 }), 'podCarBlk', { scale: 0.30, wetK: 0.18 });
  const matPodCarBlue = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2868a8, roughness: 0.28, metalness: 0.42 }), 'podCarBlu', { scale: 0.30, wetK: 0.18 });
  const putPodCar = (wx, wz, yaw, bodyMat, yBase = 0.22, len = 4.35, wid = 1.84, h = 1.48) => {
    const fc = frame(wx, wz, yaw);
    LMK.put(bodyMat,      box(fc, 0, 0, yBase + 0.28, len, h * 0.44, wid), -1);
    LMK.put(matPodCarBlk, box(fc, -0.18, 0, yBase + 0.28 + h * 0.44, len * 0.54, h * 0.38, wid * 0.86), -1);
    LMK.put(bodyMat,      box(fc, -0.18, 0, yBase + 0.28 + h * 0.80, len * 0.48, 0.08, wid * 0.82), -1);
    for (const du of [-len * 0.31, len * 0.31]) for (const dv of [-wid * 0.46, wid * 0.46]) {
      LMK.put(matAndesite, box(fc, du, dv, yBase + 0.02, 0.58, 0.44, 0.24), -1);
    }
    LMK.put(lbGlow,  box(fc,  len * 0.50, 0, yBase + 0.52, 0.06, 0.16, wid * 0.72), -1);
    LMK.put(spbuRed, box(fc, -len * 0.50, 0, yBase + 0.52, 0.06, 0.16, wid * 0.72), -1);
  };
  const podCarPal = [matWhiteClean, matPodCarSilv, matPodCarBlk, w1Bronze, matPodCarBlue, spbuRed, matPodCarSilv, matWhiteClean];
const mkGlowSignMat = (w, h, key, drawFn, emitInt = 0.55, double = true) => {
        const m = mkCanvasPBR(w, h, key, drawFn, {
          alphaTest: 0.18, double, roughness: 0.26, metalness: 0.08,
          emissive: 0xffffff, emissiveIntensity: emitInt,
          polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6
        });
        return m;
      };
      const placeSignOnEdge = (e, cx, cz, yCenter, w, h, mat, off = 0.85) => {
        const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
        let nx = e.n[0], nz = e.n[1];
        if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
        const g = new THREE.PlaneGeometry(w, h);
        g.rotateY(Math.atan2(nx, nz));
        g.translate(mx + nx * off, yCenter, mz + nz * off);
        const mesh = new THREE.Mesh(g, mat);
        mesh.receiveShadow = true; mesh.renderOrder = 2; mesh.userData.staticFreeze = true; scene.add(mesh); return mesh;
      };
      const matMandiriGold = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc2a366, roughness: 0.30, metalness: 0.68 }), 'mandiriGold', { scale: 0.35, wetK: 0.18 });
      const matMandiriGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x16445e, roughness: 0.06, metalness: 0.14, ...w1PO }), 'mandiriGlass', { floorH: 4.2, bayW: 2.1, envBoost: 1.75, nightLit: 1.15 });
      const matAplGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x136a8a, roughness: 0.06, metalness: 0.12, ...w1PO }), 'aplGlass', { floorH: 3.8, bayW: 2.4, envBoost: 1.80, nightLit: 1.05 });
      const matSohoBladeGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x165285, roughness: 0.06, metalness: 0.14, ...w1PO }), 'sohoBladeG', { floorH: 3.5, bayW: 2.2, envBoost: 1.85, nightLit: 1.15 });
      const matPullmanTeal = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x3ea6ae, roughness: 0.06, metalness: 0.14, ...w1PO }), 'pullmanTeal', { floorH: 3.4, bayW: 2.2, envBoost: 1.95, nightLit: 1.50 });
      const matSohoVioletLed = patch(new THREE.MeshStandardMaterial({ color: 0x4c5eff, emissive: 0x3b4eff, emissiveIntensity: 1.35, roughness: 0.25, metalness: 0.15 }), 'sohoViolLed');
      const matSohoRedLed = patch(new THREE.MeshStandardMaterial({ color: 0xe63b42, emissive: 0xd92632, emissiveIntensity: 0.85, roughness: 0.30, metalness: 0.10 }), 'sohoRedLed');
      const matCourtBlue = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2c6ca8, roughness: 0.72, metalness: 0.02 }), 'courtBlu', { scale: 0.45, wetK: 0.28 });
      const matCourtGreen = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2e6d4b, roughness: 0.74, metalness: 0.02 }), 'courtGrn', { scale: 0.45, wetK: 0.28 });
      const matCoolGrey = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8b929a, roughness: 0.56, metalness: 0.06 }), 'coolGry', { scale: 0.38, wetK: 0.22 });
      const matDarkCharc = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x383a3e, roughness: 0.60, metalness: 0.08 }), 'darkCharc', { scale: 0.38, wetK: 0.24 });
      ctx.matCoolGrey = matCoolGrey;
      ctx.matDarkCharc = matDarkCharc;
      const gg = createGroundGrammar(ctx);

      /* 1) APL TOWER (w277665612, 42F 188 m — REDESIGN 1:1 FOTO ALEX #2, #3, #4!):
            - Badan menara prisma kristal kaca cyan-biru MERUNCING HALUS ke atas (1.00 -> 0.84, NOL kotak tangga menempel aneh!)
            - Garis mullion horizontal perak-biru super halus (NOL stiker gelap di tengah dinding kaca!)
            - Mahkota KISI PERFORASI GELAP RATA mengikuti kontur prisma dengan puncak ridge miring simetris mulus + emblem resmi APL (kotak biru + garis miring merah + 2 titik biru!) di mahkota
            - Kanopi putih menyapu lebar + huruf 3D biru berdiri bebas "[APL] APL TOWER" persis foto #4! */
      addDet('w277665612', ({ r, fid, ring, scaleR, cx, cz }) => {
        const H = 176;
        const c0 = centroid(ring);
        /* Hitung orientasi polygon (signed area di XZ) agar taperedExt SELALU 100% outward normal! */
        let area2 = 0;
        for (let i = 0; i < ring.length; i++) {
          const p = ring[i], q = ring[(i + 1) % ring.length];
          area2 += p[0] * q[1] - q[0] * p[1];
        }
        const flipW = area2 > 0; // area2 > 0 di XZ -> (q-p) x +Y mengarah ke DALAM, harus dibalik!
        /* Helper prisma poligonal meruncing mulus dengan normal 100% keluar */
        const taperedExt = (rg, y0, y1, s0, s1, peakAng = null, peakDelta = 0) => {
          const n = rg.length, pos = [], idx = [];
          const topY = i => {
            if (peakAng === null) return y1;
            const a = Math.atan2(rg[i][1] - c0[1], rg[i][0] - c0[0]);
            return y1 + peakDelta * (0.5 + 0.5 * Math.cos(a - peakAng));
          };
          for (let i = 0; i < n; i++) {
            const p = rg[i], q = rg[(i + 1) % n];
            const ax0 = c0[0] + (p[0] - c0[0]) * s0, az0 = c0[1] + (p[1] - c0[1]) * s0;
            const bx0 = c0[0] + (q[0] - c0[0]) * s0, bz0 = c0[1] + (q[1] - c0[1]) * s0;
            const ax1 = c0[0] + (p[0] - c0[0]) * s1, az1 = c0[1] + (p[1] - c0[1]) * s1;
            const bx1 = c0[0] + (q[0] - c0[0]) * s1, bz1 = c0[1] + (q[1] - c0[1]) * s1;
            const b = pos.length / 3;
            pos.push(ax0, y0, az0, bx0, y0, bz0, bx1, topY((i + 1) % n), bz1, ax1, topY(i), az1);
            if (flipW) idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
            else       idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
          }
          /* Tutup atap menghadap +Y bersih mengikuti kemiringan puncak */
          const cIdx = pos.length / 3;
          pos.push(c0[0], y1 + (peakAng !== null ? peakDelta * 0.65 : 0), c0[1]);
          for (let i = 0; i < n; i++) {
            const p = rg[i], q = rg[(i + 1) % n];
            const b = pos.length / 3;
            pos.push(c0[0] + (p[0] - c0[0]) * s1, topY(i), c0[1] + (p[1] - c0[1]) * s1);
            pos.push(c0[0] + (q[0] - c0[0]) * s1, topY((i + 1) % n), c0[1] + (q[1] - c0[1]) * s1);
            if (flipW) idx.push(cIdx, b + 1, b);
            else       idx.push(cIdx, b, b + 1);
          }
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          g.setIndex(idx); const gn = g.toNonIndexed(); gn.computeVertexNormals(); return gn;
        };
        /* Badan utama kristal kaca cyan-biru tertanam kokoh dari y = -0.6 m -> 176 m (NOL melayang, 100% solid menapak terrain!) */
        LMK.put(matAndesite, taperedExt(ring, -0.6, 8.8, 1.012, 1.002), fid);
        LMK.put(matAplGlass, taperedExt(ring, 8.8, H, 1.000, 0.850), fid);
        /* Pita horizontal mullion perak halus + garis lantai dasar lobi */
        LMK.put(matCoolGrey, ext([scaleR(ring, 1.016)], 8.4, 9.0), fid);
        for (let y = 12.6; y < H - 1; y += 4.0) {
          const t = (y - 8.8) / (H - 8.8), sc = 1.000 - t * 0.150;
          LMK.put(matCoolGrey, ext([scaleR(ring, sc + 0.008)], y, y + 0.24), fid);
        }
        /* Mahkota Kisi Gelap Rata Miring Simetris (y = 176 -> 192 m, 100% outward normal!) */
        const crownPeakA = -0.75;
        LMK.put(matDarkCharc, taperedExt(ring, H, H + 11.2, 0.852, 0.825, crownPeakA, 6.2), fid);
        for (let dy = 2.0; dy <= 10.0; dy += 2.1) {
          LMK.put(matCoolGrey, ext([scaleR(ring, 0.858 - dy * 0.002)], H + dy, H + dy + 0.18), fid);
        }
        /* Helper ikon resmi Agung Podomoro Land (kotak biru membulat + pita miring koral-merah + 2 titik biru!) */
        const drawAplIcon = (c, x, y, sz) => {
          c.save(); c.translate(x, y);
          c.fillStyle = '#3668db'; c.beginPath(); c.roundRect(0, 0, sz, sz, sz * 0.22); c.fill();
          c.fillStyle = '#edf3fc'; c.beginPath(); c.roundRect(sz * 0.13, sz * 0.13, sz * 0.74, sz * 0.74, sz * 0.14); c.fill();
          c.fillStyle = '#224db3';
          c.beginPath(); c.arc(sz * 0.68, sz * 0.34, sz * 0.11, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.arc(sz * 0.32, sz * 0.66, sz * 0.11, 0, Math.PI * 2); c.fill();
          c.strokeStyle = '#e04e38'; c.lineWidth = sz * 0.17; c.lineCap = 'round';
          c.beginPath(); c.moveTo(sz * 0.28, sz * 0.28); c.lineTo(sz * 0.72, sz * 0.72); c.stroke();
          c.restore();
        };
        /* Emblem mahkota gelap APL (persis puncak foto menara APL!) */
        const matAplCrownEmblem = mkGlowSignMat(256, 256, 'aplCrownEmb', (c, w, h) => {
          c.clearRect(0, 0, w, h);
          drawAplIcon(c, w * 0.22, h * 0.08, w * 0.56);
          c.fillStyle = '#e4eefc'; c.font = '800 54px "Helvetica Neue", Arial, sans-serif';
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('APL', w * 0.5, h * 0.80);
          c.font = '700 26px "Helvetica Neue", Arial, sans-serif';
          c.fillText('TOWER', w * 0.5, h * 0.94);
        }, 0.68);
        /* Logo 3D huruf biru berdiri bebas di atas kanopi putih (1:1 foto close-up lobi APL!) */
        const matAplCanopySign = mkGlowSignMat(1024, 192, 'aplCanopyTxt', (c, w, h) => {
          c.clearRect(0, 0, w, h);
          drawAplIcon(c, 18, 22, 146);
          c.font = '900 118px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle';
          for (let d = 7; d >= 2; d--) {
            c.fillStyle = d > 4 ? '#152d6b' : '#244ba8';
            c.fillText('APL TOWER', 186 + d, h * 0.54 + d * 0.7);
          }
          c.fillStyle = '#4f7ef0'; c.fillText('APL TOWER', 186, h * 0.54);
          c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.strokeText('APL TOWER', 186, h * 0.54);
        }, 0.66);
        const matAplCanopyBack = mkGlowSignMat(1024, 192, 'aplCanopyBack', (c, w, h) => {
          c.clearRect(0, 0, w, h);
          drawAplIcon(c, 18, 22, 146);
          c.font = '900 118px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle';
          c.fillStyle = '#1b3882'; c.fillText('APL TOWER', 186, h * 0.54);
        }, 0.22);
        /* Tempel emblem APL di mahkota gelap (menghadap NE Jl. S. Parman & SE!) */
        const crownRing = scaleR(ring, 0.845);
        for (const e of edges(crownRing, 18)) {
          const mx0 = (e.a[0] + e.b[0]) * 0.5, mz0 = (e.a[1] + e.b[1]) * 0.5;
          let nx = e.n[0], nz = e.n[1]; if ((mx0 - cx) * nx + (mz0 - cz) * nz < 0) { nx = -nx; nz = -nz; }
          if (nx > 0.25) placeSignOnEdge(e, cx, cz, H + 7.2, 14.0, 14.0, matAplCrownEmblem, 0.75);
        }

        /* FASAD DEPAN UTAMA APL TOWER (edge 0: ring[0]->ring[1], 50.7 m menghadap NE Jl. S. Parman — 1:1 foto close-up pintu lobi APL!):
           Pilih sisi dengan normal paling mengarah ke NE (+0.66, -0.75), BUKAN sisi gang SE! */
        const frontE = edges(ring, 20).sort((a, b) => {
          const score = e => {
            const mx0 = (e.a[0] + e.b[0]) * 0.5, mz0 = (e.a[1] + e.b[1]) * 0.5;
            let nx = e.n[0], nz = e.n[1]; if ((mx0 - cx) * nx + (mz0 - cz) * nz < 0) { nx = -nx; nz = -nz; }
            return nx * 0.66 + nz * -0.75;
          };
          return score(b) - score(a);
        })[0];
        if (frontE) {
          const mx = (frontE.a[0] + frontE.b[0]) * 0.5, mz = (frontE.a[1] + frontE.b[1]) * 0.5;
          let nx = frontE.n[0], nz = frontE.n[1]; if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
          const ryFront = Math.atan2(nx, nz); // normal persis keluar ke NE Jl. S. Parman!
          /* fFront: +u sejajar fasad ke arah Laguna, +v mengarah 100% KELUAR ke Jl. S. Parman! */
          const fFront = frame(mx, mz, Math.atan2(nz, nx) - Math.PI * 0.5);

          /* 1) Lantai Trotoar Granit + Driveway Drop-Off menapak solid ke terrain (y = -0.4 -> 0.35 m) */
          LMK.put(stoneLM,       box(fFront, 0, 5.5, -0.4, 52.0, 0.78, 12.0), fid);
          LMK.put(matAndesite,   box(fFront, 0, 11.5, -0.4, 54.0, 0.58, 12.0), fid);

          /* 2) Dinding Lobi Kaca Tinggi + 3 Pintu Masuk Kaca Geser Otomatis berbingkai Stainless + Interior Hangat! */
          const matAplLobby = mkGlowSignMat(512, 160, 'aplLobbyGlass', (c, w, h) => {
            const g = c.createLinearGradient(0, 0, 0, h);
            g.addColorStop(0, '#2a4554'); g.addColorStop(0.55, '#496e7d'); g.addColorStop(1, '#31444e');
            c.fillStyle = g; c.fillRect(0, 0, w, h);
            /* Cahaya lobi interior hangat & tiang resepsionis di balik kaca */
            c.fillStyle = 'rgba(255, 226, 172, 0.34)'; c.fillRect(140, 26, 232, 124);
            c.fillStyle = 'rgba(255, 240, 200, 0.55)'; c.fillRect(195, 42, 122, 18);
            /* Mullion kaca vertikal & bingkai 3 pintu geser otomatis tengah */
            c.strokeStyle = '#c8d4dc'; c.lineWidth = 4;
            for (let x = 32; x < w; x += 48) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
            c.beginPath(); c.moveTo(0, 52); c.lineTo(w, 52); c.stroke();
            /* Bingkai portal pintu utama */
            c.fillStyle = '#18242c'; c.fillRect(184, 58, 144, 102);
            c.fillStyle = 'rgba(130, 195, 220, 0.35)';
            c.fillRect(192, 64, 40, 94); c.fillRect(236, 64, 40, 94); c.fillRect(280, 64, 40, 94);
            c.strokeStyle = '#e8eef2'; c.lineWidth = 5;
            c.strokeRect(188, 62, 136, 98);
            c.beginPath(); c.moveTo(234, 62); c.lineTo(234, 160); c.moveTo(278, 62); c.lineTo(278, 160); c.stroke();
          }, 0.42);
          const gLob = new THREE.PlaneGeometry(46.0, 8.2);
          gLob.rotateY(ryFront); const [lx, lz] = fFront.P(0, 0.55);
          gLob.translate(lx, 4.35, lz); const mLob = new THREE.Mesh(gLob, matAplLobby); mLob.receiveShadow = true; scene.add(mLob);
          /* Portal bingkai 3D pintu masuk lobi + bollard bola marmer putih (persis foto close-up APL!) */
          LMK.put(matDarkCharc,  box(fFront, 0, 0.85, 0.2, 13.4, 5.4, 1.1), fid);
          LMK.put(matWhiteClean, box(fFront, 0, 1.35, 5.4, 13.8, 0.42, 1.6), fid);
          for (const du of [-6.4, -2.2, 2.2, 6.4]) LMK.put(matCoolGrey, box(fFront, du, 1.45, 0.2, 0.28, 5.2, 0.32), fid);
          for (const du of [-14, -9, -4.5, 4.5, 9, 14]) {
            const [bx, bz] = fFront.P(du, 2.8);
            const gBol = new THREE.SphereGeometry(0.42, 8, 6); gBol.translate(bx, 0.65, bz);
            LMK.put(matWhiteClean, gBol, fid);
          }

          /* 3) Kanopi Putih Menyapu Lebar (50 m x 12.6 m, bergaris louver soffit bawah + 5 kolom bundar putih menapak tanah!) */
          LMK.put(matWhiteClean, box(fFront, 1.5, 6.2, 6.15, 51.0, 0.92, 12.6), fid);
          LMK.put(matAplGlass,   box(fFront, 1.5, 5.2, 6.42, 46.0, 0.38, 7.6), fid); // skylight kaca tipis di atap kanopi
          LMK.put(matWhiteClean, box(fFront, 0, 12.3, 6.95, 44.0, 0.85, 0.55), fid); // lis parapet tempat duduk tulisan APL TOWER
          /* Louver soffit bawah kanopi + lampu downlight hangat */
          for (let du = -22; du <= 24; du += 3.2) LMK.put(matCoolGrey, box(fFront, du, 6.2, 6.02, 0.16, 0.14, 12.2), fid);
          for (const du of [-18, -9, 0, 9, 18]) LMK.put(lbGlow, box(fFront, du, 6.4, 6.05, 1.4, 0.08, 0.5), fid);
          for (const du of [-20, -10, 0, 10, 20]) LMK.put(matWhiteClean, cyl(...fFront.P(du, 10.8), -0.4, 6.65, 0.54, 0.52, 12), fid);

          /* 4) TULISAN 3D BIRU BESAR "[APL] APL TOWER" BERDIRI BEBAS DI ATAS KANOPI PUTIH (persis foto close-up Alex!) */
          const gAplF = new THREE.PlaneGeometry(31.0, 5.8);
          gAplF.rotateY(ryFront); const [axf, azf] = fFront.P(0, 12.55);
          gAplF.translate(axf, 10.35, azf);
          const mAplF = new THREE.Mesh(gAplF, matAplCanopySign); mAplF.receiveShadow = true; mAplF.renderOrder = 3; scene.add(mAplF);
          const gAplB = new THREE.PlaneGeometry(31.0, 5.8);
          gAplB.rotateY(ryFront); const [axb, azb] = fFront.P(0, 12.12);
          gAplB.translate(axb, 10.35, azb);
          const mAplB = new THREE.Mesh(gAplB, matAplCanopyBack); mAplB.receiveShadow = true; mAplB.renderOrder = 2; scene.add(mAplB);

          /* 5) Kolam Air Mancur Oval Reflektif berpagar Perdu Rapi + Kanstin Kuning-Hitam & Tanaman Tropis Kiri (1:1 foto close-up!) */
          const [px, pz] = fFront.P(2.0, 16.4);
          const gHdg = new THREE.CylinderGeometry(8.8, 9.2, 0.85, 24); gHdg.scale(1.38, 1, 0.68); gHdg.rotateY(ryFront); gHdg.translate(px, 0.35, pz);
          LMK.put(matLeafL, gHdg, fid);
          const gRim = new THREE.CylinderGeometry(7.3, 7.6, 0.92, 24); gRim.scale(1.36, 1, 0.64); gRim.rotateY(ryFront); gRim.translate(px, 0.42, pz);
          LMK.put(stoneLM, gRim, fid);
          const gWtr = new THREE.CylinderGeometry(6.7, 6.7, 0.88, 24); gWtr.scale(1.34, 1, 0.60); gWtr.rotateY(ryFront); gWtr.translate(px, 0.48, pz);
          LMK.put(matAplGlass, gWtr, fid);
          /* Kanstin kuning-hitam & taman perdu di sisi kiri driveway drop-off (du = -22..-14) */
          for (let k = 0; k < 8; k++) {
            LMK.put(k % 2 === 0 ? spbuYel : matDarkCharc, box(fFront, -22.5, 4.5 + k * 1.9, 0.05, 0.55, 0.32, 1.85), fid);
          }
          LMK.put(matLeafD, box(fFront, -24.5, 11.5, 0.1, 3.6, 1.4, 14.5), fid);
        }
      });

      /* 2) 3 KOMPLEKS APARTEMEN PODOMORO CITY (100% BERBEDA & AKURAT 1:1 FOTO SATELIT GOOGLE MAPS ALEX, NOL WEDDING CAKE GENERIK!):
            A) ROYAL MEDITERANIA GARDEN RESIDENCES (w521136334 Tower L Lavender & w521136335 Tower M Marigold, 122.5 m):
               Menara modern batu gading-krem & kaca champagne, atap datar mekanikal bertingkat rapi + kolam renang laguna resor tengah!
            B) MEDITERANIA GARDEN RESIDENCES 1 (w521136336..339 Towers A-D Azalea/Bougenville/Catelya/Dahlia, 105-108.5 m):
               Kuadran klasik Mediterania beratap limasan terakota merah & kubah sudut mengelilingi kolam renang resor biru raksasa di tengah!
            C) MEDITERANIA GARDEN RESIDENCES 2 (w463398985..987 & w463400995..997 Towers E-K, 112 m):
               6 menara slab modern beratap lengkung metalik gelap bergaris rusuk (standing-seam) + pita balkon krem-terakota + kolam renang resor tengah! */
      {
        const matRoyalIvory = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe4dfd4, roughness: 0.56, metalness: 0.05 }), 'royIvory', { scale: 0.36, wetK: 0.20 });
        const matRoyalRecess = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb6b0a4, roughness: 0.68, metalness: 0.04 }), 'royRecess', { scale: 0.40, wetK: 0.22 });
        const matRoyalRoof  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x999892, roughness: 0.80, metalness: 0.04 }), 'royRoof',  { scale: 0.40, wetK: 0.22 });
        const matRoyalGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x2a4d66, roughness: 0.07, metalness: 0.14, ...w1PO }), 'royGlass', { floorH: 3.4, bayW: 2.3, envBoost: 1.65, nightLit: 1.35 });
        const matMgr1Cream  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe6e4de, roughness: 0.58, metalness: 0.03 }), 'mgr1Crm',  { scale: 0.38, wetK: 0.22 });
        const matMgr1Recess = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9da5ac, roughness: 0.68, metalness: 0.05 }), 'mgr1Rec',  { scale: 0.40, wetK: 0.24 });
        const matMgr1Red    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb64a36, roughness: 0.64, metalness: 0.06 }), 'mgr1Red',  { scale: 0.42, wetK: 0.22 });
        const matMgr1Ridge  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xebe6dc, roughness: 0.56, metalness: 0.04 }), 'mgr1Rdg',  { scale: 0.34, wetK: 0.20 });
        const matMgrTurretGlow = mk3DChannelMat(patch, rep, 'mgrTurretGlw', 0x3b352e, 'vec3(1.45, 0.92, 0.38)', { roughness: 0.32, metalness: 0.12, dayGlow: 0.02, nightGlow: 1.65 });
        const matMgr2Cream  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe2d5c3, roughness: 0.60, metalness: 0.04 }), 'mgr2Crm',  { scale: 0.38, wetK: 0.20 });
        const matMgr2Recess = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xa69d90, roughness: 0.70, metalness: 0.04 }), 'mgr2Rec',  { scale: 0.42, wetK: 0.22 });
        const matMgr2Coral  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc27a5e, roughness: 0.62, metalness: 0.05 }), 'mgr2Cor',  { scale: 0.38, wetK: 0.22 });
        const matMgr2Metal  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.48, metalness: 0.44 }), 'mgr2Met',  { scale: 0.36, wetK: 0.24 });
        const matMgr2Seam   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x6f7680, roughness: 0.42, metalness: 0.52 }), 'mgr2Seam', { scale: 0.30, wetK: 0.20 });
        const matResortPool = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3ab8d9, roughness: 0.12, metalness: 0.16 }), 'medPoolB', { scale: 0.35, wetK: 0.10 });

        /* Helper 1: Atap Limasan (Hipped Roof 4-sisi) 100% outward-verified normals untuk setiap sayap Mediterania Garden 1! */
        const addHippedWing = (x0, z0, x1, z1, width, yBase, rise, matTile, matRidge, fid) => {
          const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1;
          const ang = Math.atan2(dz, dx);
          const fW = frame((x0 + x1) * 0.5, (z0 + z1) * 0.5, ang);
          const hl = L * 0.5, hw = width * 0.5;
          const rl = Math.max(1.2, hl - hw * 0.72);
          const P = (u, v, y) => { const [px, pz] = fW.P(u, v); return [px, y, pz]; };
          const bFL = P(-hl, -hw, yBase), bFR = P(hl, -hw, yBase), bBR = P(hl, hw, yBase), bBL = P(-hl, hw, yBase);
          const rL = P(-rl, 0, yBase + rise), rR = P(rl, 0, yBase + rise);
          const pos = [], idx = [];
          const tri = (a, b, c) => {
            const ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2];
            const bx = c[0] - a[0], by = c[1] - a[1], bz = c[2] - a[2];
            const ny = az * bx - ax * bz;
            const i = pos.length / 3;
            pos.push(...a, ...b, ...c);
            if (ny >= 0) idx.push(i, i + 1, i + 2);
            else         idx.push(i, i + 2, i + 1);
          };
          const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
          quad(bFL, bFR, rR, rL);
          quad(bBR, bBL, rL, rR);
          tri(bBL, bFL, rL);
          tri(bFR, bBR, rR);
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          g.setIndex(idx); const gn = g.toNonIndexed(); gn.computeVertexNormals();
          LMK.put(matTile, gn, fid);
          /* Bubungan atap krem tegas di puncak limasan */
          LMK.put(matRidge, box(fW, 0, 0, yBase + rise - 0.15, rl * 2 + 0.6, 0.42, 0.65), fid);
        };
        /* Helper 2: Atap Metalik Lengkung Bergaris Rusuk (Standing-Seam Barrel Vault — 1:1 foto satelit MGR 2!) */
        const addRibbedBarrelWing = (x0, z0, x1, z1, width, yBase, rise, fid) => {
          const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1;
          const ang = Math.atan2(dz, dx);
          const fW = frame((x0 + x1) * 0.5, (z0 + z1) * 0.5, ang);
          const hl = L * 0.5, hw = width * 0.5, segs = 10;
          const P = (u, v, y) => { const [px, pz] = fW.P(u, v); return [px, y, pz]; };
          const pos = [], idx = [];
          const triUp = (a, b, c) => {
            const ax = b[0] - a[0], az = b[2] - a[2], bx = c[0] - a[0], bz = c[2] - a[2];
            const ny = az * bx - ax * bz;
            const i = pos.length / 3; pos.push(...a, ...b, ...c);
            if (ny >= 0) idx.push(i, i + 1, i + 2); else idx.push(i, i + 2, i + 1);
          };
          for (let s = 0; s < segs; s++) {
            const t0 = s / segs, t1 = (s + 1) / segs;
            const v0 = (t0 - 0.5) * width, v1 = (t1 - 0.5) * width;
            const y0 = yBase + Math.sin(t0 * Math.PI) * rise;
            const y1 = yBase + Math.sin(t1 * Math.PI) * rise;
            const a0 = P(-hl, v0, y0), a1 = P(hl, v0, y0), b1 = P(hl, v1, y1), b0 = P(-hl, v1, y1);
            triUp(a0, a1, b1); triUp(a0, b1, b0);
          }
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          g.setIndex(idx); const gn = g.toNonIndexed(); gn.computeVertexNormals();
          LMK.put(matMgr2Metal, gn, fid);
          /* Penutup dinding ujung lengkung (gable end-cap) + garis rusuk baja melintang rapat (tampak persis bergaris di satelit!) */
          LMK.put(matMgr2Metal, box(fW, -hl + 0.35, 0, yBase, 0.7, rise * 0.72, width * 0.84), fid);
          LMK.put(matMgr2Metal, box(fW,  hl - 0.35, 0, yBase, 0.7, rise * 0.72, width * 0.84), fid);
          const nRib = Math.max(4, Math.floor(L / 4.2));
          for (let k = 0; k <= nRib; k++) {
            const u = -hl + (k / nRib) * L;
            for (let s = 1; s < 5; s++) {
              const t = s / 5, v = (t - 0.5) * width, y = yBase + Math.sin(t * Math.PI) * rise;
              LMK.put(matMgr2Seam, box(fW, u, v, y - 0.05, 0.32, 0.24, width * 0.22), fid);
            }
          }
          /* Garis bubungan perak memanjang di puncak kubah metalik */
          LMK.put(matMgr2Seam, box(fW, 0, 0, yBase + rise - 0.06, L + 0.2, 0.28, 0.55), fid);
        };

        /* --- A) ROYAL MEDITERANIA GARDEN RESIDENCES (Tower L Lavender w521136334 & Tower M Marigold w521136335) --- */
        for (const rid of ['w521136334', 'w521136335']) {
          addDet(rid, ({ r, fid, ring, cx, cz }) => {
            const H = r.h;
            const inRoof = safeInset(ring, 1.45) || ring;
            buildArticulatedFacadeBays(LMK, ctx.LK, ring, cx, cz, 10.6, H, {
              baySpan: 9.8, pierW: 2.5, floorH: 3.6, beltEvery: 8, withPodium: true,
            }, {
              plinth: matAndesite, glass: matRoyalGlass, wall: matRoyalIvory,
              recess: matRoyalRecess, accent: w1Bronze, dark: matDarkCharc,
            }, fid);
            /* Mahkota Atap Datar Mekanikal Bertingkat Modern */
            LMK.put(matRoyalIvory, hollowParapet(ring, H - 1.0, H + 2.8, 0.0, 1.45), fid);
            LMK.put(matRoyalRoof,  ext([inRoof], H - 0.2, H + 0.65), fid);
            LMK.put(lbGlow,        hollowParapet(ring, H + 2.75, H + 3.05, 0.04, 0.28), fid);
            const pentSpecs = rid === 'w521136334'
              ? [[-4195, -806, -0.84, 38, 9.2], [-4206, -862, 0.72, 32, 8.8]]
              : [[-4264.4, -854.3, 1.33, 44, 8.6]];
            for (const [px, pz, ang, len, wid] of pentSpecs) {
              const fP = frame(px, pz, ang);
              LMK.put(matRoyalIvory, box(fP, 0, 0, H + 0.65, len, 3.6, wid), fid);
              LMK.put(matDarkCharc,  box(fP, 0, 0, H + 4.25, len * 0.78, 0.45, wid * 0.74), fid);
              for (const du of [-len * 0.28, len * 0.28]) {
                LMK.put(matCoolGrey, box(fP, du, 0, H + 4.4, 5.2, 1.85, 3.6), fid);
              }
            }
          });
        }
        /* Kolam Renang Laguna Resor Tengah Royal Mediterania (di antara Tower Lavender & Tower Marigold!) */
        {
          const bRoy = REC.b.find(b => b.id === 'w521136334');
          if (bRoy) {
            const fRp = frame(-4227.0, -844.0, -0.82);
            LMK.put(matAndesite,   box(fRp, 0, 0, -0.3, 30.0, 4.4, 24.0), bRoy.fid);
            LMK.put(matRoyalIvory, box(fRp, 0, 0, 4.1, 30.4, 0.42, 24.4), bRoy.fid);
            LMK.put(matWhiteClean, box(fRp, 0, 0, 4.52, 18.6, 0.16, 11.8), bRoy.fid);
            LMK.put(matResortPool, box(fRp, 0, 0, 4.62, 16.8, 0.14, 10.0), bRoy.fid);
            LMK.put(matResortPool, cyl(...fRp.P(10.5, 5.2), 4.58, 0.14, 3.4, 3.4, 16), bRoy.fid);
            LMK.put(matRoyalIvory, box(fRp, -11.5, 0, 4.52, 4.2, 2.8, 9.5), bRoy.fid);
            gg.emitFramedPlanter(fRp, 0, -10.2, 4.52, 18.0, 2.0, { wallH: 0.32, flowers: true, fid: bRoy.fid });
            for (const [pu, pv] of [[-12, -8.5], [-12, 8.5], [11.5, -8.0], [3, -9.2], [-3, 9.2], [12, 9.0]]) {
              gg.emitRooftopPalm(...fRp.P(pu, pv), 4.50, 4.8, bRoy.fid);
            }
          }
        }

        /* --- B) MEDITERANIA GARDEN RESIDENCES 1 (MGR 1: Towers A/B/C/D — Articulated Ivory & Slate Loggias + Belvedere Cupola Turrets!) --- */
        const MGR1_ROOFS = {
          w521136336: {
            wings: [[-4378.2, -990.5, -4378.2, -1039.5, 16.4], [-4386.0, -1031.5, -4343.0, -1031.5, 16.6]],
            turrets: [[-4378.2, -1031.5, 7.9], [-4349.0, -1031.5, 6.2], [-4378.2, -996.5, 6.2]],
          },
          w521136337: {
            wings: [[-4281.2, -996.0, -4281.2, -1041.5, 16.4], [-4317.5, -1032.2, -4274.0, -1032.2, 17.6]],
            turrets: [[-4281.2, -1032.2, 8.1], [-4311.0, -1032.2, 6.2], [-4281.2, -1001.5, 6.2]],
          },
          w521136338: {
            wings: [[-4279.6, -978.0, -4279.6, -944.0, 16.0], [-4314.5, -944.0, -4240.0, -944.0, 15.2]],
            turrets: [[-4279.6, -944.0, 7.8], [-4308.5, -944.0, 6.0], [-4246.0, -944.5, 6.0]],
          },
          w521136339: {
            wings: [[-4377.5, -979.5, -4377.5, -943.5, 16.4], [-4414.5, -943.5, -4338.0, -943.5, 15.2]],
            turrets: [[-4377.5, -943.5, 7.8], [-4408.0, -943.5, 6.0], [-4344.5, -943.5, 6.0]],
          },
        };
        for (const mid1 of ['w521136336', 'w521136337', 'w521136338', 'w521136339']) {
          addDet(mid1, ({ r, fid, ring, cx, cz }) => {
            const H = r.h;
            buildArticulatedFacadeBays(LMK, ctx.LK, ring, cx, cz, 9.2, H, {
              baySpan: 9.2, pierW: 2.8, floorH: 3.5, beltEvery: 12,
              eaveY: 8.8, withEave: true, withPodium: true,
            }, {
              plinth: matAndesite, glass: w1SkyGlass, wall: matMgr1Cream,
              recess: matMgr1Recess, accent: matMgr1Red, eave: matMgr1Red, dark: matDarkCharc,
            }, fid);
            /* Kornis atap klasik & atap limasan terakota + multi-turret Belvedere Cupola berkubah kolonade nyala malam! */
            LMK.put(matMgr1Cream, ext([ring], H - 1.4, H + 0.65), fid);
            LMK.put(matMgr1Red,   ext([ring], H + 0.65, H + 1.45), fid);
            const cfg1 = MGR1_ROOFS[mid1];
            for (const [xa, za, xb, zb, wid] of cfg1.wings) {
              addHippedWing(xa, za, xb, zb, wid + 1.2, H + 1.35, 6.0, matMgr1Red, matMgr1Ridge, fid);
            }
            for (const [tx, tz, tr] of cfg1.turrets) {
              buildBelvedereCupolaTurret(LMK, box, cyl, tx, tz, H + 1.35, {
                radius: tr, drumH: tr > 7 ? 5.2 : 4.2, roofRise: tr > 7 ? 5.8 : 4.6, lanternH: tr > 7 ? 2.5 : 2.0, sides: 12,
              }, {
                ivory: matMgr1Cream, galleryGlow: matMgrTurretGlow, tile: matMgr1Red, ridge: matMgr1Ridge, bronze: w1Bronze,
              }, fid);
            }
          });
        }
        /* GRAND COURTYARD RESORT DECK + GATEHOUSE KLASIK + KANOPI MEMBRAN LENGKUNG TANJUNG DUREN (1:1 FOTO 7!) */
        {
          const bMgr1 = REC.b.find(b => b.id === 'w521136339');
          if (bMgr1) {
            const fC1 = frame(-4329.0, -988.0, 0);
            LMK.put(matAndesite,   box(fC1, 0, 0, -0.3, 66.0, 4.6, 56.0), bMgr1.fid);
            LMK.put(matMgr1Cream,  box(fC1, 0, 0, 4.3, 66.6, 0.45, 56.6), bMgr1.fid);
            for (const [lu, lv] of [[-24, -19], [24, -19], [-24, 19], [24, 19]]) {
              LMK.put(gg.mats.matLawnTurf, box(fC1, lu, lv, 4.72, 13.5, 0.16, 12.0), bMgr1.fid);
            }
            LMK.put(matWhiteClean, box(fC1, 0, -5.0, 4.72, 38.5, 0.16, 21.5), bMgr1.fid);
            LMK.put(matResortPool, box(fC1, 0, -5.0, 4.82, 36.2, 0.14, 19.2), bMgr1.fid);
            LMK.put(matWhiteClean, cyl(-4329.0, -971.5, 4.72, 0.16, 6.8, 6.8, 22), bMgr1.fid);
            LMK.put(matResortPool, cyl(-4329.0, -971.5, 4.82, 0.14, 5.9, 5.9, 22), bMgr1.fid);
            /* Dua gazebo klasik heksagonal ber-atap terakota di tepi kolam */
            for (const du of [-24.5, 24.5]) {
              const [gx, gz] = fC1.P(du, -5.0);
              putTectonicGazebo(LMK, ctx.LK, {
                granite: matAndesite, col: matMgr1Cream, roof: matMgr1Red, trim: matWhiteClean,
              }, gx, gz, 4.75, 4.2, bMgr1.fid, { cols: 6, colH: 2.9, roofH: 1.8 });
            }
            gg.emitFramedPlanter(fC1, 0, -18.5, 4.75, 24.0, 2.4, { wallH: 0.34, flowers: true, fid: bMgr1.fid });
            gg.emitFramedPlanter(fC1, 0,  18.5, 4.75, 24.0, 2.4, { wallH: 0.34, flowers: true, fid: bMgr1.fid });
            for (const [pu, pv] of [
              [-24, -20], [-12, -21], [0, -21], [12, -21], [24, -20],
              [-24, 18], [-14, 19], [14, 19], [24, 18], [-22, 6], [22, 6], [-22, -13], [22, -13]
            ]) gg.emitRooftopPalm(...fC1.P(pu, pv), 4.78, 5.2, bMgr1.fid);

            /* Gerbang Masuk Klasik Eropa + Kanopi Membran Lengkung Putih di atas Bundaran Kedatangan MGR 1 (Foto 7!) */
            const fGate = frame(-4330.0, -1039.5, 0.02);
            LMK.put(matAndesite,  box(fGate, -6.4, 0, -0.3, 4.2, 6.2, 3.6), bMgr1.fid);
            LMK.put(matAndesite,  box(fGate,  6.4, 0, -0.3, 4.2, 6.2, 3.6), bMgr1.fid);
            LMK.put(matMgr1Cream, box(fGate,  0.0, 0,  5.8, 17.6, 2.2, 4.0), bMgr1.fid);
            LMK.put(matMgr1Red,   box(fGate,  0.0, 0,  8.0, 18.2, 0.95, 4.4), bMgr1.fid);
            /* Kanopi membran lengkung putih di atas drop-off (-4326.5, -1046.5, bebas aspal bundaran w557951639!) */
            const fCan = frame(-4326.5, -1046.5, 0.02);
            for (let s = -4; s <= 4; s++) {
              const archY = 5.45 - (s * s) * 0.065;
              LMK.put(matWhiteClean, box(fCan, s * 1.95, 0, archY, 2.05, 0.24, 9.6), bMgr1.fid);
            }
            for (const [mu, mv] of [[-8.6, -4.4], [8.6, -4.4], [-8.6, 4.4], [8.6, 4.4]]) {
              LMK.put(matDarkCharc, cyl(...fCan.P(mu, mv), -0.3, 5.2, 0.24, 0.18, 8), bMgr1.fid);
            }
            gg.composeResidentialFrontage(frame(-4330.0, -1057.0, Math.PI), {
              len: 54.0, depth: 8.5, gateU: -3.0, gateW: 11.0,
            });
          }
        }

        /* --- C) MEDITERANIA GARDEN RESIDENCES 2 (MGR 2: 6 Menara E/F/G/H/J/K — Articulated Bay Recesses + Ribbed Barrel Vaults!) --- */
        const MGR2_ROOFS = {
          w463398985: [[-4404.5, -852.0, -4347.0, -863.5, 20.5]],
          w463398986: [[-4408.0, -794.5, -4347.5, -803.5, 19.0]],
          w463398987: [[-4394.5, -737.2, -4335.5, -748.8, 16.0]],
          w463400997: [[-4375.5, -681.0, -4313.0, -688.0, 15.8]],
          w463400995: [[-4294.5, -798.0, -4305.0, -848.0, 17.8], [-4329.0, -836.0, -4304.0, -840.5, 14.5]],
          w463400996: [[-4279.0, -734.0, -4288.0, -777.0, 16.8], [-4313.5, -734.0, -4282.0, -738.5, 14.5]],
        };
        for (const mid2 of ['w463398985', 'w463398986', 'w463398987', 'w463400995', 'w463400996', 'w463400997']) {
          addDet(mid2, ({ r, fid, ring, cx, cz }) => {
            const H = r.h;
            buildArticulatedFacadeBays(LMK, ctx.LK, ring, cx, cz, 9.6, H, {
              baySpan: 10.4, pierW: 2.7, floorH: 3.5, beltEvery: 4, withPodium: true,
            }, {
              plinth: matAndesite, glass: w1SkyGlass, wall: matMgr2Cream,
              recess: matMgr2Recess, accent: matMgr2Coral, dark: matDarkCharc,
            }, fid);
            LMK.put(matMgr2Cream, ext([ring], H - 1.2, H + 0.6), fid);
            LMK.put(matDarkCharc, hollowParapet(ring, H + 0.4, H + 1.35, 0.0, 0.85), fid);
            for (const [xa, za, xb, zb, wid] of MGR2_ROOFS[mid2]) {
              addRibbedBarrelWing(xa, za, xb, zb, wid + 0.8, H + 0.95, 4.8, fid);
            }
          });
        }
        /* KOLAM RENANG RESOR TENGAH MEDITERANIA GARDEN 2 (-4325, -788) */
        {
          const bMgr2 = REC.b.find(b => b.id === 'w463398986');
          if (bMgr2) {
            const fC2 = frame(-4324.5, -788.0, -0.16);
            LMK.put(matAndesite,         box(fC2, 0, 0, -0.3, 28.0, 4.4, 52.0), bMgr2.fid);
            LMK.put(matMgr2Cream,        box(fC2, 0, 0, 4.1, 28.6, 0.42, 52.6), bMgr2.fid);
            LMK.put(gg.mats.matLawnTurf, box(fC2, 0, -21.0, 4.50, 23.0, 0.14, 7.5), bMgr2.fid);
            LMK.put(gg.mats.matLawnTurf, box(fC2, 0,  21.0, 4.50, 23.0, 0.14, 7.5), bMgr2.fid);
            LMK.put(matWhiteClean, box(fC2, 0, 0, 4.50, 15.6, 0.16, 33.4), bMgr2.fid);
            LMK.put(matResortPool, box(fC2, 0, 0, 4.60, 13.6, 0.14, 31.2), bMgr2.fid);
            LMK.put(woodLM,        box(fC2, 0, 2.0, 4.82, 15.8, 0.24, 2.8), bMgr2.fid);
            LMK.put(matMgr2Coral,  box(fC2, -9.8, -6.0, 4.52, 4.0, 2.7, 10.5), bMgr2.fid);
            gg.emitFramedPlanter(fC2, 0, -18.5, 4.55, 16.0, 2.2, { wallH: 0.30, flowers: true, fid: bMgr2.fid });
            gg.emitFramedPlanter(fC2, 0,  18.5, 4.55, 16.0, 2.2, { wallH: 0.30, flowers: true, fid: bMgr2.fid });
            for (const [pu, pv] of [
              [-9.5, -18], [9.5, -18], [-9.5, 8], [9.5, 8], [-9.5, 18], [9.5, 18], [9.5, -6], [-9.5, -12], [0, -21], [0, 21]
            ]) gg.emitRooftopPalm(...fC2.P(pu, pv), 4.55, 4.9, bMgr2.fid);
          }
        }
      }

      /* 3) MANDIRI DIGITAL TOWER (w521474163) & podium/parkir/lapangan tenis kini dikelola penuh di sparman-tomang-zone.js */

      /* 4) SOHO CAPITAL PODOMORO CITY (w662240402, 43F 192 m — REDESAIN PENUH 4-PILAR 1:1 FOTO SIANG & MALAM ALEX!):
            - HAPUS TOTAL logo palsu "SOHO CAPITAL" & kotak ungu norak!
            - GEOMETRY: Menapak solid ke terrain (y = -0.6 m), menara prisma biru-kobalt ramping dengan MAHKOTA MIRING WEDGE TAJAM (170 m barat -> puncak tajam 192 m di pojok NE!),
              plus ROK KURVA CEKUNG MELEBAR KE TIMUR (y = -0.6 -> 60 m, flare +22 m masuk mulus ke bahu NW Neo Soho!) berisi 6 teras sky-garden hijau bertingkat!
            - TEXTURE: Curtain-wall kaca kobalt-biru bawah (0..60 m) berpola PIXEL VERTIKAL PUTIH ACAK khas SOHO Capital (1:1 foto siang!) +
              kisi louver horizontal perak-biru super rapat di atas (60..192 m) + aksen garis LED tipis merah-magenta & lis atap ramping di malam hari!
            - COMPLIMENTARY: Lobi kaca granit gelap + kanopi masuk horizontal putih di dasar Utara/Timur + bollard & deretan palem tepi jalan! */
      addDet('w662240402', ({ r, fid, ring, scaleR, cx, cz }) => {
        const xW = -4214.5, xE = -4164.0, zN = -1027.2, zS = -994.2;
        const hBase = 60.0, hTopW = 170.0, hTopE = 192.0;
        /* Helper prisma kotak miring atap wedge (100% outward-verified normals untuk 6 sisi!) */
        const mkSlantedBox = (xa, xb, za, zb, y0, yNW, yNE, ySE, ySW) => {
          const pos = [], idx = [];
          const q = (a, b, c, d) => { const i = pos.length / 3; pos.push(...a, ...b, ...c, ...d); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
          const bNW = [xa, y0, za], bNE = [xb, y0, za], bSE = [xb, y0, zb], bSW = [xa, y0, zb];
          const tNW = [xa, yNW, za], tNE = [xb, yNE, za], tSE = [xb, ySE, zb], tSW = [xa, ySW, zb];
          q(bNE, bNW, tNW, tNE); // North (-Z)
          q(bSW, bSE, tSE, tSW); // South (+Z)
          q(bSE, bNE, tNE, tSE); // East (+X)
          q(bNW, bSW, tSW, tNW); // West (-X)
          q(tNW, tSW, tSE, tNE); // Top (+Y)
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          g.setIndex(idx); const gn = g.toNonIndexed(); gn.computeVertexNormals(); return gn;
        };

        /* 1) Tekstur Fasad Bawah (0..60 m): Kaca biru-kobalt gelap + POLA PIXEL PANEL PUTIH VERTIKAL ACAK (1:1 foto siang Alex!) */
        const matSohoLowTex = mkCanvasPBR(512, 512, 'sohoCapLowTex', (c, w, h) => {
          const g = c.createLinearGradient(0, 0, w, h);
          g.addColorStop(0, '#1c4476'); g.addColorStop(0.5, '#275994'); g.addColorStop(1, '#193b68');
          c.fillStyle = g; c.fillRect(0, 0, w, h);
          c.strokeStyle = 'rgba(175,205,235,0.34)'; c.lineWidth = 2;
          for (let y = 0; y < h; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
          for (let x = 0; x < w; x += 18) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
          /* Pola panel vertikal putih-perak acak (signature arsitektur kaki SOHO Capital!) */
          let seed = 4219;
          const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
          for (let row = 0; row < 20; row++) {
            for (let col = 0; col < 28; col++) {
              const prob = row > 12 ? 0.36 : 0.22;
              if (rnd() < prob) {
                const span = rnd() < 0.35 ? 2 : 1;
                c.fillStyle = rnd() < 0.5 ? '#dce6f2' : '#c6d6e8';
                c.fillRect(col * 18 + 3, row * 24 + 2, 12, span * 24 - 4);
              }
            }
          }
        }, { roughness: 0.24, metalness: 0.42 });

        /* 2) Badan Utama Menara Kaca Biru-Kobalt + Mahkota Miring Wedge Tajam (y = -0.6 -> 170..192 m, NOL kotak ungu!) */
        /* Sayap utama (barat -> timur miring naik tajam ke pojok NE = 192 m, persis siluet foto siang Alex!) */
        LMK.put(matSohoBladeGlass, mkSlantedBox(xW + 2, xE, zN, zS, -0.6, hTopW, hTopE, hTopE - 4.5, hTopW - 4.0), fid);
        /* Bilah bayangan chamfer tipis di sisi barat-selatan agar profil bertingkat persis foto siang */
        LMK.put(matSohoBladeGlass, mkSlantedBox(xW, xW + 8, zN + 4.5, zS - 2.0, -0.6, hTopW - 8, hTopW - 5, hTopW - 7, hTopW - 10), fid);
        /* Panel tekstur pixel putih acak di fasad Utara (zN) & Timur bawah (0..60 m, 1:1 foto siang Alex!) */
        {
          const gNLow = new THREE.PlaneGeometry(xE - (xW + 2), hBase);
          gNLow.rotateY(Math.PI); // menghadap tepat ke Utara (-Z)!
          gNLow.translate((xW + 2 + xE) * 0.5, hBase * 0.5, zN - 0.18);
          const mNLow = new THREE.Mesh(gNLow, matSohoLowTex); mNLow.receiveShadow = true; scene.add(mNLow);
        }

        /* 3) ROK KURVA CEKUNG MONOLITIK DP ARCHITECTS (y = 33.8 -> 84.0 m — MENYATU MULUS KE BAHU ATAP NEO SOHO!):
              - HAPUS TOTAL 16 stik putih miring (gRib) yang dulu menembus perisai kaca Neo Soho & menusuk aspal jalan!
              - Menggunakan custom BufferGeometry cangkang kaca biru cekung menerus (20 segmen mulus) dengan CLAMP GEOMETRIS
                zNorth(t) = -1025.8 + 8.6 * pow(1 - t, 1.55) sehingga 100% DI DALAM batas lengkung atap Neo Soho (0% tabrakan fasad & 0% intrusi jalan!)
              - Dilengkapi 11 pita spandrel aluminium perak melengkung presisi & 5 teras sky-garden hijau bertingkat! */
        {
          const yBot = 33.8, yTop = 84.0, nSeg = 20;
          const flareAt = t => 20.5 * Math.pow(1 - t, 2.05);
          const zNorthAt = t => (zN + 1.4) + 8.6 * Math.pow(1 - t, 1.55); // melengkung rapi ke dalam mengikuti arc Neo Soho!
          const zSouthAt = t => (zS - 0.6) - 1.2 * Math.pow(1 - t, 1.4);

          /* Cangkang utama kaca biru-kobalt cekung (monolitik 4 sisi tertutup, normal 100% keluar!) */
          const pos = [], idx = [];
          const q = (a, b, c, d) => { const i = pos.length / 3; pos.push(...a, ...b, ...c, ...d); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
          for (let i = 0; i < nSeg; i++) {
            const t0 = i / nSeg, t1 = (i + 1) / nSeg;
            const y0 = yBot + t0 * (yTop - yBot), y1 = yBot + t1 * (yTop - yBot);
            const x0 = xE + flareAt(t0), x1 = xE + flareAt(t1);
            const zn0 = zNorthAt(t0), zn1 = zNorthAt(t1);
            const zs0 = zSouthAt(t0), zs1 = zSouthAt(t1);
            const wN0 = [xE - 0.5, y0, zn0], wN1 = [xE - 0.5, y1, zn1];
            const eN0 = [x0,       y0, zn0], eN1 = [x1,       y1, zn1];
            const eS0 = [x0,       y0, zs0], eS1 = [x1,       y1, zs1];
            const wS0 = [xE - 0.5, y0, zs0], wS1 = [xE - 0.5, y1, zs1];
            q(eN0, wN0, wN1, eN1); // North (-Z)
            q(wS0, eS0, eS1, wS1); // South (+Z)
            q(eS0, eN0, eN1, eS1); // East curved concave face (+X)
            if (i === 0) q(wN0, eN0, eS0, wS0);
            if (i === nSeg - 1) q(wN1, wS1, eS1, eN1);
          }
          const gSkirt = new THREE.BufferGeometry();
          gSkirt.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          gSkirt.setIndex(idx);
          const gnSkirt = gSkirt.toNonIndexed(); gnSkirt.computeVertexNormals();
          LMK.put(matSohoBladeGlass, gnSkirt, fid);

          /* Pita spandrel horizontal perak-aluminium, celah sky-loggia cekung ber-recess (Negative Space), & 5 teras sky-garden! */
          const nTerr = 11;
          for (let k = 0; k < nTerr; k++) {
            const t = (k + 0.45) / nTerr;
            const yT = yBot + t * (yTop - yBot);
            const fl = flareAt(t);
            if (fl < 1.2) continue;
            const zn = zNorthAt(t), zs = zSouthAt(t);
            const fSk = frame(xE + fl * 0.5, (zn + zs) * 0.5, 0);
            const spanZ = Math.max(2.0, zs - zn + 0.45);
            /* Slab spandrel aluminium menonjol halus + ceruk gelap di bawah tiap overhang slab untuk efek recessed loggia */
            LMK.put(matCoolGrey,  box(fSk, 0, 0, yT - 0.18, fl + 0.72, 0.38, spanZ), fid);
            LMK.put(matDarkCharc, box(fSk, -0.35, 0, yT - 1.35, fl + 0.15, 1.15, Math.max(1.6, spanZ - 1.2)), fid);
            if (k % 2 === 0 && fl >= 3.2) {
              LMK.put(gg.mats.matLawnTurf, box(fSk, fl * 0.36, 0.4, yT + 0.16, Math.min(fl * 0.42, 3.8), 0.52, Math.max(2.0, (zs - zn) - 5.2)), fid);
              LMK.put(matWhiteClean,       box(fSk, fl * 0.50, 0.4, yT + 0.16, 0.24, 0.85, Math.max(2.0, (zs - zn) - 4.8)), fid);
            }
          }
        }

        /* 4) Louver Horizontal Perak-Biru Rapat di Badan Atas (60 -> 186 m) + Aksen LED Tipis Malam (bukan kotak ungu!) */
        const fMain = frame((xW + 2 + xE) * 0.5, (zN + zS) * 0.5, 0);
        const wMain = xE - (xW + 2), dMain = zS - zN;
        for (let y = 62.0; y < hTopW - 2.0; y += 3.2) {
          LMK.put(matCoolGrey, box(fMain, 0, 0, y, wMain + 0.55, 0.22, dMain + 0.55), fid);
        }
        /* Garis LED tipis aksen malam (crimson halus di 3 sabuk + garis rim mahkota tipis, persis foto malam Alex!) */
        for (const yRed of [108, 134, 158]) {
          LMK.put(spbuRed, box(fMain, 0, 0, yRed, wMain + 0.68, 0.28, dMain + 0.68), fid);
        }
        /* Parapet mekanikal tipis di tepi miring puncak (mengikuti sudut wedge, NOL kotak ungu raksasa & NOL teks logo!) */
        LMK.put(matDarkCharc, mkSlantedBox(xW + 2.4, xE - 0.4, zN + 0.4, zS - 0.4, hTopW - 1.0, hTopW + 1.8, hTopE + 1.8, hTopE - 2.8, hTopW - 2.2), fid);
        LMK.put(matSohoVioletLed, mkSlantedBox(xE - 14.0, xE - 0.6, zN + 0.6, zN + 3.2, hTopE - 4.0, hTopE - 1.0, hTopE + 2.2, hTopE + 2.0, hTopE - 1.2), fid);

        /* 5) Complimentary Elements Lobi Bawah Utara (-Z) + Articulated Commercial Forecourt (Ground Grammar!):
              Pintu kaca lobi, kanopi arsitektural tertanam pada kolom granit, & pelataran drop-off multi-material! */
        LMK.put(matDarkCharc,  box(fMain, 0, -(dMain * 0.5 + 0.2), -0.3, 18.4, 5.5, 0.8), fid);
        LMK.put(matAplGlass,   box(fMain, 0, -(dMain * 0.5 + 0.5),  0.1, 16.8, 4.9, 0.5), fid);
        LMK.put(matWhiteClean, box(fMain, 0, -(dMain * 0.5 + 3.5),  5.2, 24.6, 0.68, 6.8), fid);
        LMK.put(lbGlow,        box(fMain, 0, -(dMain * 0.5 + 6.7),  5.35, 22.0, 0.14, 0.16), fid);
        for (const du of [-9.5, 0, 9.5]) {
          LMK.put(matAndesite,   cyl((xW + 2 + xE) * 0.5 + du, zN - 6.0, -0.3, 0.55, 0.44, 0.42, 10), fid);
          LMK.put(matWhiteClean, cyl((xW + 2 + xE) * 0.5 + du, zN - 6.0,  0.25, 5.05, 0.28, 0.26, 10), fid);
        }
        /* Articulated Arrival Forecourt di Utara Soho Capital (z = -1027 -> -1042, 100% bebas jalan!) */
        gg.composeCommercialForecourt(frame((xW + 2 + xE) * 0.5, zN, Math.PI), {
          len: wMain + 6.0,
          depth: 13.5,
          pedDepth: 5.8,
          entryW: 11.0,
          curbStyle: 'bw',
          bollards: true,
          planters: true,
          totem: true,
          totemU: -18.5,
          fid,
        });
      });

      /* 5) GRAND SLIPI TOWER (w120908548, 37F 145 m, own:true — nol duplikasi shell GB!) */
      addDet('w120908548', ({ r, fid, ring, scaleR }) => {
        const H = r.h, yStart = 12;
        LMK.put(matAndesite, ext([ring], -0.5, 2.2), fid);
        LMK.put(w1Champ, ext([ring], 2.2, yStart), fid);
        LMK.put(w1SkyGlass, ext([scaleR(ring, 0.985)], yStart, H), fid);
        for (const e of edges(ring, 6)) {
          const nF = Math.max(3, Math.floor(e.l / 5.2));
          for (let k = 0; k <= nF; k++) LMK.put(w1Champ, box(e.fr, (k / nF) * e.l, -0.25, yStart, 0.35, H - yStart + 2, 0.42), fid);
        }
        for (const y of [yStart + (H - yStart) * 0.28, yStart + (H - yStart) * 0.55, yStart + (H - yStart) * 0.80]) {
          LMK.put(w1Champ, ext([scaleR(ring, 1.032)], y, y + 1.4), fid);
        }
        const cr = scaleR(ring, 0.90), cap = scaleR(ring, 0.94);
        LMK.put(w1SkyGlass, ext([cr], H, H + 8.5), fid);
        LMK.put(w1Champ, ext([cap], H + 8.5, H + 9.8), fid);
        for (const e of edges(cap, 5)) LMK.put(lbGlow, box(e.fr, e.l * 0.5, -0.18, H + 8.6, e.l, 0.45, 0.35), fid);
      });

      /* 6) PULLMAN JAKARTA CENTRAL PARK (w277662900, 25F 95 m — FULL GROUND-TO-CROWN TECTONIC REDESIGN 1:1 FOTO ALEX!):
            - ROOT CAUSE FIX: OSM memotong footprint w277662900 keluar dari w277664694 & memberi mh=35 -> dulu badan hotel 60 m MELAYANG di udara di atas tanah kosong!
            - SEKARANG:
              1) Podium bawah menerus (-0.6 -> 35.0 m) menyatu 100% dengan lengkung sirip putih Central Park Mall + Grand Lobby kaca & kanopi drop-off porte-cochère ke bundaran air mancur!
              2) Badan lengkung kaca SEAFOAM-TURQUOISE CERAH (y = 35 -> 95 m) ber-mullion perak-putih ramping & kornis parapet putih bersih (1:1 foto udara & jalan Alex!)
              3) Mahkota RANGKA LOUVER BAJA VERTIKAL TERBUKA + HURUF 3D BEVELED PUTIH "pullman" (put3DStandingSign) tertanam baut struktural (NOL papan flat & NOL melayang!)
              4) Atap zen-terrace lengkap dengan palem atap sculpted & penthouse chiller mekanikal */
      addDet('w277662900', ({ r, fid, ring, cx, cz }) => {
        const H = r.h, y0 = r.mh || 35;
        const inCore = safeInset(ring, 0.45) || ring;
        const inLobby = safeInset(ring, 0.90) || inCore;
        const inRoof = safeInset(ring, 1.65) || inCore;
        const matPullAlum   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xcfd6dc, roughness: 0.34, metalness: 0.42 }), 'pullAlum', { scale: 0.32, wetK: 0.16 });
        const matPullPewter = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4b545c, roughness: 0.44, metalness: 0.34 }), 'pullPewt', { scale: 0.34, wetK: 0.20 });
        const matPullRoofDk = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x747a80, roughness: 0.78, metalness: 0.06 }), 'pullRfDk', { scale: 0.40, wetK: 0.24 });

        /* 1) PODIUM LENGKUNG MENERUS TERTANAM KE TERRAIN (y = -0.6 -> 35.0 m — MENYAMBUNG 100% MULUS KE SIRIP PUTIH CENTRAL PARK MALL!) */
        LMK.put(matAndesite,   ext([ring], -0.6, 4.8), fid);
        LMK.put(matAplGlass,   ext([inLobby], 4.8, 15.8), fid); // lobi megah kaca Pullman & koridor ritel lengkung!
        LMK.put(matWhiteClean, ext([ring],  9.8, 11.0), fid);
        LMK.put(matWhiteClean, ext([ring], 15.2, 16.5), fid);
        LMK.put(w1SkyGlass,    ext([inCore], 16.5, y0 - 0.6), fid);
        for (let y = 20.8; y < y0 - 1.0; y += 4.6) LMK.put(matWhiteClean, ext([ring], y, y + 0.52), fid);
        /* Pita putih transisi podium -> menara hotel + lis kaca toska halus */
        LMK.put(matWhiteClean, ext([ring], y0 - 0.8, y0 + 0.9), fid);

        /* Sirip vertikal batu putih rapat di podium bawah (y = 16.2..35.0 m, persis kelanjutan lengkung Central Park Mall di bawah Pullman!) */
        for (const e of edges(ring, 4)) {
          const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
          let nx = e.n[0], nz = e.n[1];
          if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
          const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
          const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
          /* Sirip putih podium bawah (hanya sisi terbuka Utara/Barat menghadap Tribeca & Bundaran!) */
          if (nz < 0.25) {
            const nPodF = Math.max(2, Math.floor(e.l / 2.6));
            for (let k = 0; k <= nPodF; k++) {
              LMK.put(matWhiteClean, box(fE, (k / nPodF) * e.l, sOut * 0.24, 16.2, 0.36, y0 - 16.6, 0.66), fid);
            }
          }
          /* Mullion aluminium perak ramping di badan kaca hotel seafoam-turquoise (y = 39.2 -> 93.4 m) */
          const nFin = Math.max(2, Math.floor(e.l / 3.4));
          for (let k = 0; k <= nFin; k++) {
            LMK.put(matPullAlum, box(fE, (k / nFin) * e.l, sOut * 0.12, y0 + 4.2, 0.20, H - y0 - 5.8, 0.34), fid);
          }
        }

        /* Kanopi Grand Porte-Cochère Pullman (menempel padat di lobi Utara-Barat (-4181,-611), menyapu rapi menuju Bundaran Air Mancur (-4184.5,-628.8)!) */
        {
          const fPorte = frame(-4179.0, -611.5, 0.14); // -v mengarah Utara (-Z) ke Bundaran Pullman!
          LMK.put(matWhiteClean, box(fPorte, 0, -4.2, 5.45, 28.0, 0.68, 8.6), fid);
          LMK.put(w1SkyGlass,    box(fPorte, 0, -4.2, 5.72, 22.0, 0.24, 5.4), fid);
          LMK.put(lbGlow,        box(fPorte, 0, -8.4, 5.56, 26.0, 0.12, 0.16), fid);
          for (const du of [-11.5, -4.0, 4.0, 11.5]) {
            const [px, pz] = fPorte.P(du, -7.6);
            LMK.put(matAndesite,   cyl(px, pz, -0.4, 0.62, 0.46, 0.42, 10), fid);
            LMK.put(matWhiteClean, cyl(px, pz,  0.22, 5.28, 0.30, 0.28, 10), fid);
          }
        }

        /* 2) TRANSISI SKY-LOBBY & BADAN LENGKUNG KACA SEAFOAM-TURQUOISE CERAH (y = 35.8 -> 93.4 m) */
        LMK.put(matPullPewter,  ext([inLobby], y0 + 0.8, y0 + 4.0), fid);
        LMK.put(matPullAlum,    ext([ring],    y0 + 3.8, y0 + 4.45), fid);
        LMK.put(matPullmanTeal, ext([inCore],  y0 + 4.2, H - 1.6), fid);
        for (let y = y0 + 7.8, fl = 1; y < H - 1.6; y += 3.5, fl++) {
          const isAccent = fl % 5 === 0;
          LMK.put(isAccent ? matWhiteClean : matPullAlum, ext([ring], y, y + (isAccent ? 0.46 : 0.24)), fid);
        }

        /* 3) MAHKOTA PARAPET PUTIH BERSIH + 3 RECESSED HVAC CHILLER WELLS + PENTHOUSE TENGAH-TIMUR + PITA HIJAU PODIUM (1:1 FOTO UDARA & GOOGLE MAPS!) */
        LMK.put(matWhiteClean, hollowParapet(ring, H - 1.6, H + 1.95, 0.0, 1.55), fid);
        LMK.put(matPullAlum,   hollowParapet(ring, H + 1.95, H + 2.32, 0.05, 1.65), fid);
        LMK.put(matPullRoofDk, ext([inRoof], H - 0.8, H - 0.05), fid);
        LMK.put(lbGlow,        hollowParapet(ring, H + 2.28, H + 2.48, 0.06, 0.22), fid);
        {
          /* Center-east stepped mechanical penthouse */
          const fRoof = frame(-4146.0, -586.0, 0.04);
          LMK.put(matPullAlum,   box(fRoof, 0, 0, H - 0.05, 24.0, 3.6, 11.4), fid);
          LMK.put(matWhiteClean, box(fRoof, 0, 0, H + 3.55, 25.0, 0.44, 12.2), fid);
          for (const du of [-7.5, 0, 7.5]) LMK.put(matDarkCharc, box(fRoof, du, 0, H + 3.98, 4.6, 1.15, 3.8), fid);

          /* 3 aligned west-wing recessed HVAC chiller wells following Pullman's curve */
          for (const [wx, wz, wa] of [[-4189.0, -595.2, 0.28], [-4177.2, -591.4, 0.24], [-4165.4, -588.0, 0.20]]) {
            const fWell = frame(wx, wz, wa);
            LMK.put(matWhiteClean, box(fWell, 0, -4.6, H - 0.05, 9.6, 1.85, 0.55), fid);
            LMK.put(matWhiteClean, box(fWell, 0,  4.6, H - 0.05, 9.6, 1.85, 0.55), fid);
            LMK.put(matWhiteClean, box(fWell, -4.6, 0, H - 0.05, 0.55, 1.85, 9.2), fid);
            LMK.put(matWhiteClean, box(fWell,  4.6, 0, H - 0.05, 0.55, 1.85, 9.2), fid);
            LMK.put(matPullAlum,   box(fWell, 0, 0, H - 0.04, 8.6, 0.22, 8.2), fid);
            for (const dzC of [-2.0, 2.0]) {
              LMK.put(matDarkCharc, box(fWell, 0, dzC, H + 0.16, 6.8, 1.25, 2.5), fid);
              LMK.put(matPullAlum,  box(fWell, 0, dzC, H + 1.40, 6.4, 0.14, 2.2), fid);
            }
          }

          /* 35m green planter ribbon on top of Pullman's North podium ledge (y = y0 + 0.15) tracing OSM chord 8->10 */
          window.__EXTRA_SHRUBS = window.__EXTRA_SHRUBS || [];
          for (const [x0, z0, x1, z1] of [[-4197.0, -616.5, -4181.0, -610.5], [-4181.0, -610.5, -4163.0, -607.0]]) {
            const dx = x1 - x0, dz = z1 - z0, segL = Math.hypot(dx, dz);
            const fPodG = frame((x0 + x1) * 0.5, (z0 + z1) * 0.5, Math.atan2(dz, dx));
            LMK.put(matWhiteClean, box(fPodG, 0, -0.85, y0 + 0.15, segL + 0.3, 0.55, 2.8), fid);
            LMK.put(gg.mats.matLawnTurf, box(fPodG, 0, -0.85, y0 + 0.70, segL - 0.3, 0.18, 2.0), fid);
            const nSh = Math.floor(segL / 2.4);
            for (let k = 0; k < nSh; k++) {
              const pu = -segL * 0.42 + (k / Math.max(1, nSh - 1)) * (segL * 0.84);
              const [sx, sz] = fPodG.P(pu, -0.85);
              const arch = k % 2 === 0 ? 'shrub' : 'shrubGrass';
              window.__EXTRA_SHRUBS.push([sx, y0 + 0.72, sz, fPodG.a + k * 0.4, 0.92, 0.72, 0.92, 0.20, 0.52, 0.18, arch]);
            }
          }
        }

        /* 4) RANGKA LOUVER BAJA VERTIKAL TERBUKA + HURUF 3D BEVELED PUTIH "pullman HOTELS" DI PARAPET TENGAH-BARAT (1:1 FOTO JALAN & UDARA ALEX!) */
        const mountPullCrown3D = (px, pz, nx, nz) => {
          const angF = Math.atan2(-nx, nz);
          const rx = px - nx * 0.35, rz = pz - nz * 0.35;
          const fS = frame(rx, rz, angF);
          const frameW = 24.0, frameH = 5.2, yBase = H + 2.20;
          /* Bingkai atas & bawah baja aluminium + 21 kisi vertikal ramping terbuka (tertanam kokoh pada parapet!) */
          LMK.put(matPullAlum, box(fS, 0, 0, yBase, frameW, 0.28, 0.42), fid);
          LMK.put(matPullAlum, box(fS, 0, 0, yBase + frameH, frameW, 0.28, 0.42), fid);
          for (let k = -10; k <= 10; k++) {
            LMK.put(matPullAlum, box(fS, k * (frameW / 20), 0, yBase - 0.25, 0.14, frameH + 0.35, 0.22), fid);
          }
          /* Huruf 3D beveled putih "pullman" + "HOTELS" tertanam baut pada balok struktur mahkota */
          put3DStandingSign(LMK, matPull3DWhite, matPullPewter, 'pullman', rx + nx * 0.28, yBase + 1.35, rz + nz * 0.28, nx, nz, 3.10, 0.42, fid, { track: 0.12, railH: 0.20 });
          put3DText(LMK, matPull3DWhite, 'HOTELS', rx + nx * 0.28, yBase + 0.35, rz + nz * 0.28, nx, nz, 0.78, 0.24, fid, 0.38, 0.12);
        };
        /* Sisi Utara Tengah-Barat (-Z, menghadap Tribeca Park & Jl. S. Parman) tepat di puncak parapet lengkung! */
        mountPullCrown3D(-4181.0, -610.5, 0.265, -0.964);
        /* Sisi Selatan Tengah-Barat (+Z, menghadap Central Park Residences) tepat di puncak parapet lengkung! */
        mountPullCrown3D(-4180.0, -570.5, -0.261, 0.965);
        /* 3 Menara Central Park Residences (Adaline w654690185, Amandine w654690186, Alaina w654690187 — tepat di tapak GPS asli mereka, 0% dobel!) */
        const matCpResWhite = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe6ece9, roughness: 0.52, metalness: 0.04 }), 'cpResW', { scale: 0.36, wetK: 0.20 });
        for (const [rx, rz, rAng] of [[-4216.4, -561.2, 0.45], [-4155.6, -540.3, 0.14], [-4087.3, -548.6, -0.32]]) {
          const fR = frame(rx, rz, rAng), hR = 176;
          /* Grid jendela & balkon putih-mint rapat 1:1 (kaca menara terlihat penuh, nol dinding putih polos menutupi fasad!) */
          LMK.put(w1SkyGlass,    box(fR, 0, 0, 35, 34.4, hR - 35, 16.8), fid);
          LMK.put(matCpResWhite, box(fR, 0, 0, 35, 35.6, 3.4, 18.0), fid);
          for (let y = 39; y < hR; y += 3.6) LMK.put(matCpResWhite, box(fR, 0, 0, y, 35.4, 0.78, 17.8), fid);
          for (const du of [-17.0, -11.4, -5.7, 0, 5.7, 11.4, 17.0]) {
            LMK.put(matCpResWhite, box(fR, du,  8.6, 35, 1.05, hR - 35, 0.95), fid);
            LMK.put(matCpResWhite, box(fR, du, -8.6, 35, 1.05, hR - 35, 0.95), fid);
          }
          for (const dv of [-5.2, 0, 5.2]) {
            LMK.put(matCpResWhite, box(fR, -17.3, dv, 35, 0.95, hR - 35, 1.05), fid);
            LMK.put(matCpResWhite, box(fR,  17.3, dv, 35, 0.95, hR - 35, 1.05), fid);
          }
          /* Mahkota Bingkai Portal Terbuka Ikonik (2 pilar ujung tebal + 2 tiang ramping dalam + balok jembatan atas — tembus langit!) */
          LMK.put(matCpResWhite, box(fR, 0, 0, hR, 35.8, 2.2, 18.2), fid);
          LMK.put(matCpResWhite, box(fR, -15.8, 0, hR + 2.2, 4.2, 12.8, 17.8), fid);
          LMK.put(matCpResWhite, box(fR,  15.8, 0, hR + 2.2, 4.2, 12.8, 17.8), fid);
          LMK.put(matCpResWhite, box(fR,  -5.5, 0, hR + 2.2, 1.2, 12.8, 1.5), fid);
          LMK.put(matCpResWhite, box(fR,   5.5, 0, hR + 2.2, 1.2, 12.8, 1.5), fid);
          LMK.put(matCpResWhite, box(fR, 0, 0, hR + 15.0, 35.8, 3.2, 17.8), fid);
          LMK.put(lbGlow,        box(fR, -17.9, 0, hR + 2.0, 0.35, 15.0, 0.45), fid);
          LMK.put(lbGlow,        box(fR,  17.9, 0, hR + 2.0, 0.35, 15.0, 0.45), fid);
        }
      });

      /* 7) WESTMARK APARTMENT (w156924639, 30F 105 m — 1:1 foto westmark.jpg!):
            Menara kembar bertingkat putih-abu sejuk + pita kaca fasilitas lantai tengah + pergola baja putih terbuka di atap! */
      addDet('w156924639', ({ r, fid, ring, scaleR, cx, cz }) => {
        const H = r.h, fW = frame(cx, cz, 0.048);
        /* Sayap barat lebih tinggi (105 m) & sayap timur sedikit lebih rendah (96 m), persis siluet westmark.jpg */
        LMK.put(w1SkyGlass,    box(fW, -9.5,  0, 0, 38.0, H, 23.5), fid);
        LMK.put(w1SkyGlass,    box(fW,  19.0, 0, 0, 19.5, H - 9.0, 22.0), fid);
        /* Grid balkon putih & kolom vertikal abu-abu sejuk */
        for (let y = 4.0; y < H; y += 3.3) {
          if (y >= 38 && y <= 43.5) continue; // pita kaca fasilitas lantai tengah terbuka penuh!
          LMK.put(matWhiteClean, box(fW, -9.5, 0, y, 39.2, 0.72, 24.6), fid);
          if (y < H - 9.0) LMK.put(matWhiteClean, box(fW, 19.0, 0, y, 20.6, 0.72, 23.0), fid);
        }
        for (const du of [-28.5, -22, -15.5, -9.5, -3.5, 3, 9.2]) {
          const isG = (du === -15.5 || du === -3.5 || du === 9.2);
          LMK.put(isG ? matCoolGrey : matWhiteClean, box(fW, du, 0, 0, 1.35, H, 24.9), fid);
        }
        for (const du of [14, 19, 24, 28.8]) LMK.put(du === 28.8 ? matCoolGrey : matWhiteClean, box(fW, du, 0, 0, 1.25, H - 9.0, 23.3), fid);
        /* Pita kaca fasilitas lantai tengah (y = 38 -> 44 m) */
        LMK.put(matCyanGlass,  box(fW, 0.5, 0, 38.0, 58.6, 5.8, 25.0), fid);
        LMK.put(matWhiteClean, box(fW, 0.5, 0, 37.6, 59.2, 0.65, 25.4), fid);
        LMK.put(matWhiteClean, box(fW, 0.5, 0, 43.8, 59.2, 0.65, 25.4), fid);
        /* Mahkota pergola rangka baja putih terbuka di puncak sayap utama (y = 105 -> 113.5 m, persis westmark.jpg!) */
        LMK.put(matWhiteClean, box(fW, -9.5, 0, H, 39.4, 1.4, 24.8), fid);
        for (const du of [-27.5, -18.5, -9.5, -0.5, 8.2]) LMK.put(matWhiteClean, box(fW, du, 0, H + 1.4, 0.95, 7.6, 1.2), fid);
        for (const dy of [H + 4.8, H + 6.8, H + 8.8]) LMK.put(matCoolGrey, box(fW, -9.5, 0, dy, 37.0, 0.45, 16.0), fid);
        LMK.put(matWhiteClean, box(fW, 19.0, 0, H - 9.0, 20.6, 1.4, 23.2), fid);
        /* TRUE 3D EXTRUDED ARCHITECTURAL CHANNEL LETTERING "WESTMARK" di mahkota (tertanam rapat pada parapet beton putih N/S/W -> NOL stiker datar & NOL melayang!) */
        const putWm3D = (du, dv, nx, nz, isSide) => {
          const wB = 22.4, hB = 3.4, dB = 0.62;
          LMK.put(matWhiteClean, box(fW, du, dv, H - 0.55, isSide ? dB : wB, hB, isSide ? wB : dB), fid);
          const [px, pz] = fW.P(du, dv);
          put3DText(LMK, matWm3DNavy, 'WESTMARK', px + nx * (dB * 0.5), H - 0.02, pz + nz * (dB * 0.5), nx, nz, 2.28, 0.48, fid, 0.14, 0.14);
        };
        putWm3D(-9.5,  12.42,  fW.v[0],  fW.v[1], false);
        putWm3D(-9.5, -12.42, -fW.v[0], -fW.v[1], false);
        putWm3D(-29.22, 0.0,  -fW.u[0], -fW.u[1], true);

        /* Podium resor, dek kolam renang dengan lounger/payung/cabana, & arrival court drop-off + parkir mobil + pos satpam Jl. Tanjung Duren Timur! */
        LMK.put(matPodRoofDeck, box(fW, 4.0,  22.0, 0.14, 66.0, 0.24, 24.0), fid);
        LMK.put(woodLM,         box(fW, 11.5, 22.5, 0.36, 25.5, 0.22, 14.5), fid);
        LMK.put(w1Pool,         box(fW, 11.5, 22.5, 0.54, 18.2, 0.10,  8.4), fid);
        /* Kursi berjemur + payung resor putih + cabana tepi kolam Westmark */
        for (const du of [5.5, 11.5, 17.5]) {
          LMK.put(matWhiteClean, box(fW, du, 28.0, 0.58, 1.1, 0.28, 2.0), -1);
          const [ux, uz] = fW.P(du, 28.4);
          LMK.put(w1Bronze,      cyl(ux, uz, 0.58, 2.2, 0.05, 0.06, 6), -1);
          LMK.put(matWhiteClean, cyl(ux, uz, 2.75, 0.22, 1.35, 0.15, 8), -1);
        }
        LMK.put(w1Bronze,      box(fW, -7.5, 22.5, 0.38, 8.2, 3.1, 6.2), -1);
        LMK.put(matWhiteClean, box(fW, -7.5, 22.5, 3.48, 8.8, 0.24, 6.8), -1);
        /* Halaman arrival motor court & kanopi drop-off sisi utara (-16.8) + 6 mobil parkir + pos sekuriti & palang */
        LMK.put(matPodAsphalt, box(fW, -4.0, -17.8, 0.165, 58.0, 0.08, 13.5), -1);
        LMK.put(matWhiteClean, box(fW, -10.0, -16.8, 5.2, 18.0, 0.55, 8.8), fid);
        LMK.put(lbGlow,        box(fW, -10.0, -21.1, 5.1, 16.5, 0.16, 0.14), fid);
        for (const pu of [-17.5, -2.5]) LMK.put(matCoolGrey, cyl(...fW.P(pu, -20.2), 0.15, 5.05, 0.28, 0.24, 8), fid);
        for (let ci = 0; ci < 6; ci++) {
          const [px, pz] = fW.P(4.0 + ci * 3.4, -19.5);
          putPodCar(px, pz, fW.a + Math.PI * 0.5, podCarPal[ci % podCarPal.length], 0.24);
        }
        /* Pos sekuriti gerbang masuk Westmark & bollard perimeter */
        LMK.put(matWhiteClean, box(fW, -30.5, -17.5, 0.22, 2.8, 2.6, 2.4), -1);
        LMK.put(matCoolGrey,   box(fW, -30.5, -17.5, 2.82, 3.4, 0.28, 3.0), -1);
        LMK.put(spbuYel,       box(fW, -28.5, -16.0, 0.22, 0.32, 1.0, 0.32), -1);
        LMK.put(spbuRed,       box(fW, -27.2, -16.0, 1.02, 2.6, 0.08, 0.08), -1);
      });

      /* 7B) ORANGE BOX #3 (w521154254, Jl. Tanjung Duren Timur I — Photo #1 Alex!):
             Redesain total menjadi Kompleks Komersial & Lifestyle Courtyard Persegi (13.5 m) dengan halaman tengah terbuka,
             louver fasad champagne-perunggu, porte-cochère utara, parkiran 10 mobil, pos sekuriti, & sabuk pohon rimbun sekeliling! */
      addDet('w521154254', ({ fid, ring, f, o, scaleR, cx, cz }) => {
        const H = 13.5;
        /* Alas halaman aspal & trotoar travertine sekeliling kavling Orange Box #3 */
        LMK.put(w1Green,       box(f, 0, 0, 0.145, o.L + 22.0, 0.06, o.W + 22.0), -1);
        LMK.put(matPodAsphalt, box(f, 0, -(o.W * 0.5 + 6.5), 0.165, o.L + 8.0, 0.08, 12.5), -1);
        /* Badan gedung utama ber-podium batu, galeri kaca 2 lantai, louver vertikal champagne, & atap travertine ber-courtyard! */
        LMK.put(matAndesite,    ext([scaleR(ring, 1.012)], 0.0, 1.1), fid);
        LMK.put(w1SkyGlass,     ext([scaleR(ring, 0.992)], 1.1, 5.2), fid);
        LMK.put(w1Bronze,       ext([scaleR(ring, 1.024)], 5.0, 5.75), fid);
        LMK.put(w1Champ,        ext([scaleR(ring, 0.995)], 5.75, H - 0.6), fid);
        for (let y = 6.4; y < H - 1.2; y += 3.4) LMK.put(w1SkyGlass, ext([scaleR(ring, 1.004)], y, y + 1.85), fid);
        for (const e of edges(ring, 8)) {
          const nC = Math.max(4, Math.floor(e.l / 5.2));
          for (let k = 0; k <= nC; k++) LMK.put(w1Champ, box(e.fr, (k / nC) * e.l, -0.26, 1.1, 0.55, H - 1.7, 0.62), fid);
        }
        /* Dek atap sunlit travertine + parapet berongga + Courtyard Taman Tengah Ber-Air Mancur & 4 Palem (persis Photo #1!) */
        LMK.put(matPodRoofDeck, ext([safeInset(ring, 0.85)], H - 0.6, H + 0.14), fid);
        LMK.put(w1Bronze,       hollowParapet(scaleR(ring, 1.018), H - 0.6, H + 0.95, 0.25, 1.15), fid);
        LMK.put(w1Champ,        box(f, 0, 0, H + 0.14, Math.min(31, o.L * 0.52), 0.22, Math.min(22, o.W * 0.52)), fid);
        LMK.put(w1Green,        box(f, 0, 0, H + 0.34, Math.min(25, o.L * 0.43), 0.28, Math.min(16.5, o.W * 0.42)), fid);
        LMK.put(matWhiteClean,  cyl(cx, cz, H + 0.62, 0.36, 4.0, 4.2, 16), fid);
        LMK.put(w1Pool,         cyl(cx, cz, H + 0.96, 0.12, 3.4, 3.4, 16), fid);
        for (const [du, dv] of [[-9.5, -5.8], [9.5, -5.8], [-9.5, 5.8], [9.5, 5.8]]) {
          const [tx, tz] = f.P(du, dv);
          LMK.put(matAndesite, cyl(tx, tz, H + 0.55, 3.3, 0.14, 0.18, 6), fid);
          const gCr = new THREE.IcosahedronGeometry(1.85, 1); gCr.scale(1.15, 0.62, 1.15); gCr.translate(tx, H + 3.9, tz);
          LMK.put(du > 0 ? matLeafL : matLeafD, gCr, fid);
        }
        /* Kanopi Porte-Cochère menghadap Jl. Tanjung Duren Timur I + 10 mobil terparkir + pos sekuriti! */
        LMK.put(w1Bronze,      box(f, 0, -(o.W * 0.5 + 3.2), 4.9, 17.5, 0.56, 6.4), fid);
        LMK.put(lbGlow,        box(f, 0, -(o.W * 0.5 + 6.3), 4.8, 15.8, 0.14, 0.14), fid);
        for (const du of [-7.2, 7.2]) LMK.put(matAndesite, cyl(...f.P(du, -(o.W * 0.5 + 5.6)), 0.2, 4.7, 0.26, 0.26, 8), fid);
        for (let ci = 0; ci < 9; ci++) {
          const du = -22 + ci * 5.4;
          if (Math.abs(du) < 4.5) continue;
          const [px, pz] = f.P(du, -(o.W * 0.5 + 9.4));
          putPodCar(px, pz, f.a + Math.PI * 0.5, podCarPal[ci % podCarPal.length], 0.24);
        }
        LMK.put(matWhiteClean, box(f, -(o.L * 0.5 + 2.0), -(o.W * 0.5 + 6.5), 0.22, 2.6, 2.5, 2.4), -1);
        LMK.put(w1Bronze,      box(f, -(o.L * 0.5 + 2.0), -(o.W * 0.5 + 6.5), 2.72, 3.2, 0.26, 3.0), -1);
        /* Pohon rindang & semak tropis memeluk 3 sisi kavling Orange Box #3 (Timur, Selatan, Barat — persis Photo #1!) */
        ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
        if (!window.__EXTRA_SHRUBS) window.__EXTRA_SHRUBS = [];
        const bx3Sp = [11, 1, 13, 7, 6, 14];
        for (let k = 0; k < 5; k++) {
          const [lx, lz] = f.P(-(o.L * 0.5 + 7.5), -o.W * 0.4 + k * (o.W * 0.22));
          ctx.state.EXTRA_TREES.push([lx, lz, bx3Sp[k % bx3Sp.length], 0.96, 1.10, 2]);
          window.__EXTRA_SHRUBS.push([lx + 1.8, 0.22, lz, 0.3, 1.45, 0.90, 1.30, 0.19, 0.54, 0.21]);
        }
        for (let k = 0; k < 6; k++) {
          const [sx, sz] = f.P(-o.L * 0.45 + k * (o.L * 0.18), o.W * 0.5 + 7.5);
          ctx.state.EXTRA_TREES.push([sx, sz, bx3Sp[(k + 2) % bx3Sp.length], 0.96, 1.10, 2]);
          window.__EXTRA_SHRUBS.push([sx, 0.22, sz - 1.8, 0.6, 1.45, 0.90, 1.30, 0.20, 0.55, 0.22]);
        }
      });

      /* 7C) ORANGE BOX #2 COMMERCIAL ROW (w500590681..685 & w1453115266 di Selatan Westmark menuju GT Tomang — Photo #1 Alex!):
             Variasi tipologi nyata: Ruko/Kantor 3 lantai, 3 deret hall beratap pelana/limasan sejajar persis Photo #1, & halaman parkir mobil! */
      for (const [rid, awnM, roofMode] of [
        ['w500590681', spbuBlu, 'flat'],
        ['w500590682', spbuRed, 'terra'],
        ['w500590683', w1Bronze, 'slate'],
        ['w500590684', spbuBlu, 'slate'],
        ['w500590685', matTerra, 'slate'],
        ['w1453115266', w1Bronze, 'flat'],
      ]) {
        addDet(rid, ({ r, fid, ring, f, o, scaleR, cx, cz }) => {
          const H = roofMode === 'slate' ? 8.6 : (rid === 'w500590681' ? 12.5 : 10.8);
          /* Alas aspal parkir halaman depan untuk tiap kavling komersial Orange Box #2 */
          LMK.put(matPodAsphalt, box(f, 0, 0, 0.162, o.L + 7.5, 0.06, o.W + 7.5), -1);
          LMK.put(matAndesite,   ext([scaleR(ring, 1.01)], 0.0, 0.8), fid);
          LMK.put(roofMode === 'slate' ? stoneLM : w1Champ, ext([scaleR(ring, 1.00)], 0.8, H - 0.5), fid);
          LMK.put(w1SkyGlass,    ext([scaleR(ring, 1.012)], 1.0, 3.8), fid);
          LMK.put(awnM,          ext([scaleR(ring, 1.038)], 3.8, 4.45), fid);
          if (H > 9.5) LMK.put(w1SkyGlass, ext([scaleR(ring, 1.010)], 5.6, H - 1.6), fid);
          if (roofMode === 'terra') {
            LMK.put(matTerra, polyLimasan(scaleR(ring, 1.03), H - 0.4, 3.2, 0.25, 3.8, 5), fid);
          } else if (roofMode === 'slate') {
            /* 3 deret hall paralel khas Photo #1: atap pelana/limasan seng krem-terang berjarak tegas dengan talang gelap di antara ketiganya! */
            LMK.put(matAndesite,    ext([scaleR(ring, 0.96)], H - 0.6, H - 0.2), fid);
            LMK.put(matPodRoofDeck, polyLimasan(scaleR(ring, 0.93), H - 0.2, 2.25, 0.08, 2.4, 4), fid);
          } else {
            LMK.put(matPodRoofDeck, ext([safeInset(ring, 0.70)], H - 0.5, H + 0.12), fid);
            LMK.put(matAndesite,    hollowParapet(scaleR(ring, 1.018), H - 0.5, H + 0.85, 0.25, 0.80), fid);
            LMK.put(matWhiteClean,  box(f, 0, 0, H + 0.12, Math.min(8, o.L * 0.35), 1.4, Math.min(6, o.W * 0.35)), fid);
          }
          /* Parkiran 3 mobil/van di sisi terbuka kavling (bebas badan gedung!) */
          if (rid === 'w500590681' || rid === 'w1453115266' || rid === 'w500590682') {
            for (let ci = 0; ci < 3; ci++) {
              const [px, pz] = f.P(-4.5 + ci * 4.5, o.W * 0.5 + 2.5);
              putPodCar(px, pz, f.a + Math.PI * 0.5, podCarPal[(ci + rid.charCodeAt(8)) % podCarPal.length], 0.23);
            }
          }
        });
      }
      /* 6 Blok Ruko & Kantor Rendah Jl. Arjuna Utara (di kavling kosong lingkaran kiri, terverifikasi bebas jalan & tol!) */
      {
        const arjSlots = [
          [-4134, -124, 21, 11.5, 11.5, 0],
          [-4108, -124, 21, 11.5, 13.0, 1],
          [-4056, -124, 21, 11.5, 12.0, 2],
          [-4056,  -80, 21, 11.5, 10.5, 0],
          [-4030, -146, 20, 11.0, 11.8, 1],
          [-4030, -168, 20, 11.0, 12.5, 2],
        ];
        const rCols = [w1Champ, matWhiteClean, stoneLM];
        const aCols = [w1Bronze, spbuBlu, matTerra];
        for (let i = 0; i < arjSlots.length; i++) {
          const [rx, rz, rL, rW, rH, ci] = arjSlots[i];
          const frA = frame(rx, rz, 0.05);
          LMK.put(rCols[ci],    box(frA, 0, 0, 0.14, rL, rH, rW), -1);
          LMK.put(matAndesite,  box(frA, 0, 0, rH + 0.14, rL + 0.3, 0.32, rW + 0.3), -1);
          LMK.put(w1SkyGlass,   box(frA, 0,  rW * 0.5 + 0.06, 0.6, rL * 0.86, 3.0, 0.22), -1);
          LMK.put(aCols[i % 3], box(frA, 0,  rW * 0.5 + 1.10, 3.6, rL * 0.92, 0.50, 2.0), -1);
          LMK.put(w1SkyGlass,   box(frA, 0,  rW * 0.5 + 0.06, 6.2, rL * 0.82, 2.2, 0.20), -1);
          if (REC.p && ctx.LMSKIP) {
            const pid = '__arjuna_infill_' + i;
            ctx.LMSKIP.add(pid);
            const c0 = frA.P(-rL * 0.52, -rW * 0.52), c1 = frA.P(rL * 0.52, -rW * 0.52), c2 = frA.P(rL * 0.52, rW * 0.52), c3 = frA.P(-rL * 0.52, rW * 0.52);
            REC.p.push({ id: pid, h: rH, mh: 0, lm: true, r: [[c0[0]*2, c0[1]*2, c1[0]*2, c1[1]*2, c2[0]*2, c2[1]*2, c3[0]*2, c3[1]*2]] });
          }
        }
        /* Penghijauan 95+ Pohon Fisik Berangin Multi-Spesies (Stage 1 EXTRA_TREES -> flushStage1Trees!) + Semak di Kedua Lingkaran Taman Anggrek / Westmark / Jl. Arjuna Utara! */
        ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
        const pushTaTree = (x, z, sp) => {
          ctx.state.EXTRA_TREES.push([x, z, sp, 0.94, 1.10, 2]);
        };
        const pushTaBush = (x, z, yaw = 0, col = [0.19, 0.53, 0.21]) => {
          if (!window.__EXTRA_SHRUBS) window.__EXTRA_SHRUBS = [];
          window.__EXTRA_SHRUBS.push([x, 0.20, z, yaw, 1.38, 0.86, 1.28, col[0], col[1], col[2]]);
        };
        const taSp = [11, 1, 13, 7, 6, 3, 14, 11, 4, 0, 15, 12];
        /* 1) Sabuk hijau Simpang Susun Tomang, tepian Cattleya City Park (Orange Box #2), & zona Westmark (100% BEBAS gedung Orange Box #1 & #2!) */
        const tomangGreenTurf = [
          [-3710, -425], [-3565, -425], [-3535, -345], [-3540, -245],
          [-3685, -185], [-3730, -265], [-3705, -340]
        ];
        LMK.put(w1Green, ext([tomangGreenTurf], 0.140, 0.160), -1);
        /* Hamparan rumput & taman hijau menyeluruh di celah selatan-barat Westmark, koridor Orange Box #2, & sisi barat/selatan Orange Box #3 (NOL terrain botak!) */
        const westmarkGapTurf = [[-3844, -365], [-3756, -342], [-3746, -274], [-3834, -242], [-3848, -305]];
        LMK.put(w1Green, ext([westmarkGapTurf], 0.140, 0.160), -1);
        const box3WestTurf = [[-4018, -236], [-3886, -236], [-3882, -162], [-4018, -162]];
        LMK.put(w1Green, ext([box3WestTurf], 0.138, 0.156), -1);
        /* Dinding semak tropis rapat + tiang PJU jalan + hidran sepanjang koridor Westmark, Orange Box #2 & #3 */
        for (const [gx, gz, sp] of [
          [-3784, -316, 11], [-3768, -306, 1], [-3798, -308, 13], [-3780, -292, 7],
          [-3768, -288, 6], [-3976, -214, 11], [-3978, -194, 1], [-3974, -176, 13],
          [-3992, -212, 7], [-3994, -188, 11], [-3962, -168, 1], [-3932, -168, 13],
          [-3902, -168, 7], [-3846, -384, 11], [-3834, -378, 6], [-3842, -366, 13], [-3830, -362, 1],
        ]) {
          pushTaTree(gx, gz, sp);
          pushTaBush(gx + 2.2, gz + 1.8, gx * 0.2, [0.19, 0.54, 0.21]);
        }
        /* Dinding semak warna-warni (hijau, bougainvillea magenta, pucuk merah) sepanjang tepi Jl. Tj. Duren Timur I & II serta tepi Taman Cattleya */
        for (let bx = -4012; bx <= -3894; bx += 7.5) {
          pushTaBush(bx, -168.5, bx * 0.1, (Math.abs(Math.round(bx)) % 3 === 0) ? [0.68, 0.24, 0.42] : [0.19, 0.54, 0.21]);
        }
        for (let bz = -230; bz <= -172; bz += 7.5) {
          pushTaBush(-3976, bz, bz * 0.12, (Math.abs(Math.round(bz)) % 3 === 1) ? [0.76, 0.58, 0.18] : [0.19, 0.54, 0.21]);
        }
        /* Barisan Tiang PJU Cobra Jalan Raya sepanjang Jl. Tanjung Duren Timur I & II (Westmark -> Hublife -> Orange Box #3) */
        for (const [lx, lz, lang] of [
          [-3826, -372, -1.30], [-3835, -342, -1.22], [-3846, -314, -1.05], [-3864, -292, -0.78],
          [-3876, -262, -1.48], [-3886, -234,  0.02], [-3912, -234,  0.02], [-3938, -234,  0.02],
          [-3964, -234,  0.02], [-3788, -320, -1.10], [-3764, -316, -0.05],
        ]) {
          const fLj = frame(lx, lz, lang);
          LMK.put(matAndesite, cyl(lx, lz, 0.20, 8.2, 0.10, 0.16, 7), -1);
          LMK.put(matAndesite, box(fLj, 0, 1.25, 8.15, 0.14, 0.15, 2.6), -1);
          LMK.put(lbGlow,      box(fLj, 0, 2.35, 8.02, 0.40, 0.14, 0.88), -1);
        }
        const isInsideBlockedFootprint = (x, z) => (
          (x > -3752 && x < -3694 && z > -616 && z < -498) || // w500590663
          (x > -3690 && x < -3645 && z > -562 && z < -478) || // w521160138
          (x > -3760 && x < -3730 && z > -530 && z < -472) || // w521160139
          (x > -3776 && x < -3752 && z > -506 && z < -460) || // w521160140
          (x > -3776 && x < -3698 && z > -382 && z < -316) || // Westmark + kolam + arrival
          (x > -3762 && x < -3730 && z > -320 && z < -280) || // w500590681
          (x > -3774 && x < -3740 && z > -282 && z < -244) || // w1453115266
          (x > -3782 && x < -3740 && z > -250 && z < -198) || // Tomang Toll Plaza
          (x > -3825 && x < -3782 && z > -300 && z < -250) || // w500590682..685
          (x > -3970 && x < -3894 && z > -226 && z < -172)    // w521154254 (Orange Box #3)
        );
        for (let xi = 0, x = -3705; x <= -3545; x += 17, xi++) {
          for (let zi = 0, z = -430; z <= -225; z += 19, zi++) {
            const tx = x + (zi % 2) * 5, tz = z + (xi % 2) * 4;
            if (isInsideBlockedFootprint(tx, tz)) continue;
            const sp = taSp[(xi * 3 + zi * 5) % taSp.length];
            pushTaTree(tx, tz, sp);
            pushTaBush(tx + 2.8, tz + 2.2, xi * 0.5, sp === 13 ? [0.76, 0.60, 0.18] : [0.19, 0.53, 0.21]);
          }
        }
        /* 2) Perimeter Westmark, Orange Box #3, & Sabuk Hijau Utara Tol Jakarta-Tangerang / Jl. Arjuna Utara (terfilter bebas gedung!) */
        for (let i = 0, x = -4155; x <= -3765; x += 20, i++) {
          for (const zOff of [-218, -172, -102, -56]) {
            const tx = x + (zOff % 7), tz = zOff;
            if (isInsideBlockedFootprint(tx, tz)) continue;
            const sp = taSp[(i * 7 + Math.abs(zOff)) % taSp.length];
            pushTaTree(tx, tz, sp);
            if (i % 2 === 0) pushTaBush(tx + 3.0, tz + 2.5, i * 0.4, i % 6 === 0 ? [0.68, 0.25, 0.32] : [0.20, 0.54, 0.22]);
          }
        }
      }

      /* 8) MADISON PARK APARTMENT (w521149960, 35F 112 m — REDESAIN 4-PILAR 1:1 madison.jpg!) +
            MADISON WEST COMMERCIAL (w521422984) + GRAND MADISON 41F (tapak OSM asli w1072937932 (-4444.5, -728.7) — 1:1 grand_madison.jpg!):
            - Madison Park: tertanam solid ke -0.5 m, podium ritel perunggu 3 lantai beretalase kaca hangat & dual kanopi lobi Magnolia/Mahogany,
              kolam renang podium di halaman L-wing, grid balkon putih-grafit, jalur inti charcoal, 2 kotak sky-garden kantilever berkolom putih & pohon hijau 3D!
            - Grand Madison (41F, 138 m): podium louver perunggu 4 lantai + volume ganda putih-perunggu bertingkat khas Megatika International + sky-garden + infinity pool atap! */
      addDet('w521149960', ({ r, fid, ring, scaleR, cx, cz }) => {
        const H = r.h;
        /* 1) Podium ritel perunggu 3 lantai menapak solid ke terrain (y = -0.5 -> 12.2 m) + etalase kaca kios hangat */
        LMK.put(w1Bronze,      ext([scaleR(ring, 1.022)], -0.5, 12.0), fid);
        LMK.put(matAplGlass,   ext([scaleR(ring, 1.028)],  0.2,  4.2), fid);
        LMK.put(matAplGlass,   ext([scaleR(ring, 1.026)],  5.2,  8.8), fid);
        LMK.put(matWhiteClean, ext([scaleR(ring, 1.034)], 11.6, 12.5), fid);
        /* 2) Menara hunian monokrom putih-grafit rapat persis madison.jpg */
        LMK.put(w1SkyGlass,    ext([scaleR(ring, 0.96)], 12.5, H - 2.0), fid);
        for (let y = 15.5; y < H - 2.0; y += 3.3) LMK.put(matWhiteClean, ext([scaleR(ring, 0.996)], y, y + 0.65), fid);
        for (const e of edges(ring, 14)) {
          const nC = Math.max(4, Math.floor(e.l / 4.0));
          const mx0 = (e.a[0] + e.b[0]) * 0.5, mz0 = (e.a[1] + e.b[1]) * 0.5;
          let nx = e.n[0], nz = e.n[1]; if ((mx0 - cx) * nx + (mz0 - cz) * nz < 0) { nx = -nx; nz = -nz; }
          const fOut = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
          const sOut = (fOut.v[0] * nx + fOut.v[1] * nz) >= 0 ? 1 : -1;
          for (let k = 0; k <= nC; k++) LMK.put(matWhiteClean, box(fOut, (k / nC) * e.l, sOut * 0.25, 12.5, 0.46, H - 14.5, 0.65), fid);
          /* Kanopi drop-off lobi Magnolia & Mahogany + pintu masuk kaca + lampu soffit di muka panjang! */
          if (e.l >= 30) {
            LMK.put(matWhiteClean, box(fOut, e.l * 0.5, sOut * 3.2, 4.6, 16.0, 0.52, 5.4), fid);
            LMK.put(lbGlow,        box(fOut, e.l * 0.5, sOut * 3.0, 4.5, 12.0, 0.08, 0.4), fid);
            for (const du of [-6.5, 6.5]) LMK.put(matCoolGrey, cyl(...fOut.P(e.l * 0.5 + du, sOut * 5.2), -0.3, 4.9, 0.28, 0.24, 8), fid);
            /* Jalur inti grafit-charcoal vertikal di tengah fasad + 2 kotak sky-garden hijau kantilever berkolom putih & pohon 3D (1:1 madison.jpg!) */
            LMK.put(matDarkCharc, box(fOut, e.l * 0.5, sOut * 0.48, 12.5, 5.4, H - 14.5, 0.90), fid);
            for (const yG of [48, 84]) {
              const gW = Math.min(e.l * 0.50, 23.0);
              LMK.put(matWhiteClean, box(fOut, e.l * 0.5, sOut * 1.5, yG, gW, 0.72, 3.2), fid);
              LMK.put(matWhiteClean, box(fOut, e.l * 0.5, sOut * 1.5, yG + 7.2, gW, 0.72, 3.2), fid);
              LMK.put(matWhiteClean, box(fOut, e.l * 0.5 - gW * 0.48, sOut * 1.5, yG, 0.85, 7.9, 3.2), fid);
              LMK.put(matWhiteClean, box(fOut, e.l * 0.5 + gW * 0.48, sOut * 1.5, yG, 0.85, 7.9, 3.2), fid);
              for (const duC of [-gW * 0.28, gW * 0.28]) {
                LMK.put(matWhiteClean, cyl(...fOut.P(e.l * 0.5 + duC, sOut * 2.3), yG + 0.7, 6.5, 0.34, 0.34, 8), fid);
              }
              LMK.put(matLeafL, box(fOut, e.l * 0.5, sOut * 1.4, yG + 0.72, gW - 2.4, 1.4, 2.2), fid);
              for (const duT of [-gW * 0.32, -gW * 0.14, gW * 0.14, gW * 0.32]) {
                const [tx, tz] = fOut.P(e.l * 0.5 + duT, sOut * 1.6);
                const gCr = new THREE.IcosahedronGeometry(1.35, 1); gCr.scale(1.1, 1.0, 0.9); gCr.translate(tx, yG + 3.0, tz);
                LMK.put(duT < 0 ? matLeafL : matLeafD, gCr, fid);
              }
            }
          }
        }
        /* Kolam renang & sky-deck podium di lekukan halaman Utara-Barat Madison Park (-4276, -545) */
        {
          const fPool = frame(-4276.0, -546.0, 0.44);
          LMK.put(stoneLM,       box(fPool, 0, 0, -0.4, 26.0, 12.6, 18.0), fid);
          LMK.put(matWhiteClean, box(fPool, 0, 0, 12.2, 26.6, 0.55, 18.6), fid);
          LMK.put(matCyanGlass,  box(fPool, 0, 0, 12.5, 18.0, 0.35, 8.5), fid);
          LMK.put(matLeafL,      box(fPool, 0, -7.2, 12.5, 22.0, 1.2, 2.4), fid);
        }
        LMK.put(matDarkCharc,  ext([scaleR(ring, 1.01)], H - 2.0, H + 1.8), fid);
        LMK.put(matWhiteClean, ext([scaleR(ring, 1.02)], H + 1.8, H + 2.8), fid);
        const matMadLogo = mkGlowSignMat(512, 112, 'madisonLogoSign', (c, w, h) => {
          c.clearRect(0, 0, w, h);
          c.fillStyle = 'rgba(32,34,38,0.88)'; c.fillRect(6, 10, w - 12, h - 20);
          c.fillStyle = '#f6f5f0'; c.font = '900 50px "Helvetica Neue", Arial, sans-serif';
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('MADISON PARK', w * 0.5, h * 0.54);
        }, 0.62);
        const mEs = edges(ring, 25).sort((a, b) => b.l - a.l);
        if (mEs[0]) placeSignOnEdge(mEs[0], cx, cz, H - 0.1, 20.0, 4.2, matMadLogo, 1.15);
        if (mEs[1]) placeSignOnEdge(mEs[1], cx, cz, H - 0.1, 20.0, 4.2, matMadLogo, 1.15);

        /* GRAND MADISON APARTMENT (41F, 138 m — digeser aman ke x=-4423.5 agar 100% di dalam batas meja diorama SX0=-4450, nol overhang melayang!) */
        {
          const fGm = frame(-4423.5, -728.7, 0.08), Hgm = 138;
          /* 1) Podium louver perunggu-krem 4 lantai menapak solid ke terrain (y = -0.5 -> 14.5 m) + kanopi lobi + pohon palem */
          LMK.put(w1Bronze,      box(fGm, 0, 0, -0.5, 48.0, 15.0, 26.0), fid);
          LMK.put(matAplGlass,   box(fGm, 0, 13.1, 0.0, 38.0, 4.8, 0.5), fid);
          LMK.put(matWhiteClean, box(fGm, 0, 0, 14.2, 49.0, 0.95, 27.0), fid);
          for (let du = -22; du <= 22; du += 2.2) LMK.put(w1Champ, box(fGm, du, 13.1, 4.8, 0.32, 9.2, 0.5), fid);
          LMK.put(matLeafL,      box(fGm, 0, 0, 15.1, 44.0, 1.1, 22.0), fid); // taman podium hijau!
          /* 2) Volume Bawah-Kiri Perunggu-Charcoal (y = 14.5 -> 98 m, kiri -20..+2 m) */
          LMK.put(w1SkyGlass,    box(fGm, -9.5, 0, 14.5, 22.0, 83.5, 19.5), fid);
          LMK.put(w1Bronze,      box(fGm, -9.5, 0, 14.5, 23.0, 2.0, 20.6), fid);
          for (let y = 18; y < 98; y += 3.4) LMK.put(w1Bronze, box(fGm, -9.5, 0, y, 23.0, 0.65, 20.6), fid);
          for (const du of [-20.5, -15, -9.5, -4, 1.5]) LMK.put(w1Bronze, box(fGm, du, 0, 14.5, 0.72, 83.5, 20.8), fid);
          /* Sky-garden sela lantai 28 di atas volume perunggu (y = 98 -> 103 m) */
          LMK.put(matLeafL,      box(fGm, -9.5, 0, 98.0, 20.0, 2.2, 17.0), fid);
          /* 3) Volume Kanan & Kantilever Atas Bingkai Putih Tebal (kaki kanan y = 18 -> 136 m + kepala lebar kantilever y = 103 -> 136 m, 1:1 grand_madison.jpg!) */
          LMK.put(w1SkyGlass,    box(fGm,  11.5, 0, 18.0, 21.0, 118.0, 20.0), fid);
          LMK.put(w1SkyGlass,    box(fGm,  -9.75, 0, 103.0, 21.5, 33.0, 20.0), fid);
          for (let y = 21.4; y < 136; y += 3.4) {
            LMK.put(matWhiteClean, box(fGm, 11.5, 0, y, 22.2, 0.62, 21.0), fid);
            if (y >= 103) LMK.put(matWhiteClean, box(fGm, -9.5, 0, y, 23.0, 0.62, 21.0), fid);
          }
          for (const du of [1.5, 6.5, 11.5, 16.5, 21.5]) LMK.put(matWhiteClean, box(fGm, du, 0, 18.0, 0.68, 118.0, 21.2), fid);
          for (const du of [-20.5, -15, -9.5, -4]) LMK.put(matWhiteClean, box(fGm, du, 0, 103.0, 0.68, 33.0, 21.2), fid);
          /* Bingkai pita putih tebal L-terbalik khas Grand Madison (puncak + sisi kanan + kantilever y=103 + sisi kiri atas!) */
          LMK.put(matWhiteClean, box(fGm,  0.5, 0, 136.0, 44.6, 2.2, 22.0), fid);
          LMK.put(matWhiteClean, box(fGm,  22.2, 0, 18.0, 1.4, 118.0, 22.0), fid);
          LMK.put(matWhiteClean, box(fGm, -21.2, 0, 103.6, 1.4, 32.4, 22.0), fid);
          LMK.put(matWhiteClean, box(fGm, -10.45, 0, 102.2, 22.9, 1.4, 22.0), fid);
          LMK.put(matCyanGlass,  box(fGm,  0.5, 0, 138.2, 26.0, 0.45, 11.0), fid); // rooftop infinity pool!
          /* Logo "GRAND MADISON" */
          const matGmLogo = mkGlowSignMat(512, 112, 'grandMadisonSign', (c, w, h) => {
            c.clearRect(0, 0, w, h);
            c.fillStyle = 'rgba(28,32,38,0.86)'; c.fillRect(6, 10, w - 12, h - 20);
            c.fillStyle = '#f8f6f0'; c.font = '800 46px Georgia, serif';
            c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillText('GRAND MADISON', w * 0.5, h * 0.54);
          }, 0.62);
          const gGmS = new THREE.PlaneGeometry(22.0, 4.6);
          gGmS.rotateY(-0.08); const [gx, gz] = fGm.P(0.5, 11.4);
          gGmS.translate(gx, 134.0, gz); scene.add(new THREE.Mesh(gGmS, matGmLogo));
        }
      });

      /* 8b) MADISON PARK WEST COMMERCIAL / RUKO PODIUM (w521422984, [-4325, -584] — sebelumnya blok raw abu-abu polos!) */
      addDet('w521422984', ({ r, fid, ring, scaleR }) => {
        const H = 14.0;
        LMK.put(w1Bronze,      ext([scaleR(ring, 1.008)], -0.4, 4.6), fid);
        LMK.put(matAplGlass,   ext([scaleR(ring, 1.014)],  0.2, 4.0), fid);
        LMK.put(matWhiteClean, ext([scaleR(ring, 1.022)],  4.4, 5.0), fid);
        LMK.put(w1Champ,       ext([scaleR(ring, 1.004)],  5.0, H - 0.6), fid);
        for (let y = 8.0; y < H - 1; y += 3.0) LMK.put(matCoolGrey, ext([scaleR(ring, 1.012)], y, y + 0.55), fid);
        LMK.put(matWhiteClean, ext([scaleR(ring, 1.022)], H - 0.6, H + 0.6), fid);
        LMK.put(matDarkCharc,  ext([scaleR(ring, 0.92)],  H + 0.6, H + 1.0), fid);
        LMK.put(matLeafL,      ext([scaleR(ring, 0.65)],  H + 1.0, H + 1.6), fid);
      });

      /* 9) PT TELKOM INDONESIA S. PARMAN (w156926468) & SUCOFINDO (w156926497) kini dikelola penuh di sparman-tomang-zone.js */
      /* SELURUH 8 Menara Kondominium Mall Taman Anggrek (own:true -> 100% BEBAS prosedur generik tembus!):
         Arsitektur batu kapur krem-champagne berpilaster vertikal + kaca hunian gelap hangat + mahkota mekanikal 2 tingkat + atap travertine + twin spires! */
      const matMtaTowerGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1e252e, roughness: 0.14, metalness: 0.20, ...w1PO }), 'mtaTowGlass', { floorH: 3.2, bayW: 2.4, envBoost: 1.45, nightLit: 1.38 });
      for (const tid of ['w368051202','w368051203','w368051204','w368051205','w368051206','w368051207','w368051210','w368051215']) addDet(tid, ({ r, fid, ring, scaleR, cx, cz }) => {
        const H = r.h, y0 = 28.0;
        /* Badan inti solid kaca + pita lantai batu krem + pilaster vertikal struktural perimeter */
        LMK.put(matMtaTowerGlass, ext([scaleR(ring, 1.00)], y0, H - 1.5), fid);
        for (let y = y0 + 3.2; y < H - 2.0; y += 6.4) LMK.put(w1Champ, ext([scaleR(ring, 1.018)], y, y + 0.92), fid);
        for (const e of edges(ring, 5)) {
          const nR = Math.max(2, Math.floor(e.l / 5.4));
          for (let k = 0; k <= nR; k++) LMK.put(w1Champ, box(e.fr, (k / nR) * e.l, -0.30, y0, 0.58, H - y0 + 0.8, 0.54), fid);
        }
        /* Mahkota klasik 2 tingkat + dek atap travertine + 2 jarum penangkal petir */
        LMK.put(w1Champ,        ext([scaleR(ring, 1.032)], H - 1.5, H + 1.8), fid);
        LMK.put(matAndesite,    ext([scaleR(ring, 0.86)],  H + 1.8, H + 5.8), fid);
        LMK.put(w1Champ,        ext([scaleR(ring, 0.90)],  H + 5.8, H + 7.4), fid);
        LMK.put(matPodRoofDeck, ext([scaleR(ring, 0.82)],  H + 7.4, H + 7.65), fid);
        LMK.put(matWhiteClean,  ext([scaleR(ring, 0.56)],  H + 7.6, H + 9.4), fid);
        LMK.put(matCoolGrey,    cyl(cx - 4.5, cz, H + 9.4, 7.6, 0.08, 0.14, 6), fid);
        LMK.put(matCoolGrey,    cyl(cx + 4.5, cz, H + 9.4, 6.2, 0.08, 0.14, 6), fid);
      });

      /* 6 Menara Taman Anggrek Residences (own:true -> 1:1 Photo #2 Alex!):
         Grid struktural putih-champagne tajam (sirip vertikal rapat + tepian lantai bersih) di atas kaca reflektif perak-biru + mahkota portal atas bercahaya! */
      const matTarGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x3b678a, roughness: 0.10, metalness: 0.24, ...w1PO }), 'tarTowerGlass', { floorH: 3.3, bayW: 2.2, envBoost: 1.65, nightLit: 1.32 });
      for (const tid of ['w521157070','w521157071','w521157072','w521157073','w521157074','w785807799']) addDet(tid, ({ r, fid, ring, scaleR }) => {
        const H = r.h, y0 = r.mh || 14;
        LMK.put(matTarGlass,    ext([scaleR(ring, 0.99)], y0, H - 1.0), fid);
        /* Tepian pelat balkon putih-champagne tiap 2 lantai + sabuk mekanikal tengah */
        for (let y = y0 + 3.4; y < H - 1.5; y += 6.8) LMK.put(matWhiteClean, ext([scaleR(ring, 1.018)], y, y + 0.68), fid);
        /* Sirip grid vertikal tajam khas Photo #2 (hanya di tepi perimeter!) */
        for (const e of edges(ring, 5)) {
          const nF = Math.max(3, Math.floor(e.l / 3.9));
          for (let k = 0; k <= nF; k++) {
            const isEnd = (k === 0 || k === nF);
            LMK.put(isEnd ? w1Champ : matWhiteClean, box(e.fr, (k / nF) * e.l, -0.32, y0, isEnd ? 0.85 : 0.36, H - y0 + 2.2, isEnd ? 0.72 : 0.56), fid);
          }
        }
        LMK.put(matWhiteClean,  ext([scaleR(ring, 1.032)], H - 1.0, H + 2.4), fid);
        LMK.put(matPodRoofDeck, ext([safeInset(ring, 1.2)], H + 2.4, H + 2.65), fid);
        LMK.put(matTarGlass,    ext([scaleR(ring, 0.84)],  H + 2.4, H + 6.4), fid);
        LMK.put(w1Champ,        ext([scaleR(ring, 0.88)],  H + 6.4, H + 7.2), fid);
        for (const e of edges(scaleR(ring, 0.88), 5)) LMK.put(lbGlow, box(e.fr, e.l * 0.5, -0.22, H + 6.0, e.l * 0.85, 0.36, 0.28), fid);
      });

      /* HUBLIFE TAMAN ANGGREK (w1098147938, own:true) + PODIUM RESOR TAR + ROTUNDA KACA BERATAP HIJAU + SWEEPING CURVED SKYBRIDGE BERATAP HIJAU (1:1 PHOTO #2 ALEX!):
         - Podium resor travertine hangat + kolam mozaik bunga + clubhouse kaca heksagonal + 2 lapangan tenis utara
         - Galeri ritel bertingkat 2 lantai berjendela butik tinggi + teras bukit rumput hijau + payung kafe pink-koral + palem persis Photo #2
         - Rotunda Kaca Bundar Beratap Taman Hijau + Trellis Pergola + Oculus Skylight Kaca + Air Mancur Kembar + TRUE 3D "HUBLIFE"
         - Sweeping 10-Segmen Curved Glass & Champagne Skybridge beratap taman hijau melintas Jl. antara Hublife & Mall Taman Anggrek! */
      addDet('w1098147938', ({ r, fid, ring, scaleR }) => {
        const H = 14.2;
        /* Badan utama podium Hublife: kaca etalase ritel + bingkai champagne + atap travertine hangat + lis atap hijau */
        LMK.put(w1Champ,        ext([scaleR(ring, 1.00)], 0.0, 1.2), fid);
        LMK.put(w1SkyGlass,     ext([scaleR(ring, 0.996)], 1.2, H - 0.8), fid);
        for (let y = 4.8; y < H - 0.5; y += 4.5) LMK.put(matWhiteClean, ext([scaleR(ring, 1.018)], y, y + 0.65), fid);
        LMK.put(matPodRoofDeck, ext([safeInset(ring, 0.85)], H - 0.8, H + 0.16), fid);
        LMK.put(w1Champ,        hollowParapet(scaleR(ring, 1.022), H - 0.8, H + 0.85, 0.25, 1.25), fid);
        LMK.put(w1Green,        ext([safeInset(ring, 2.2)], H + 0.16, H + 0.42), fid);

        /* 1) Podium Resor Penuh di Tengah 6 Menara TAR (y = 0 -> 14.2m) ber-dek travertine hangat (menggantikan dek andesite hitam!) */
        const podRing = orient([[
          [-4046, -396], [-3968, -406], [-3920, -352],
          [-3932, -280], [-4008, -265], [-4056, -298],
        ]])[0];
        LMK.put(w1Champ,        ext([podRing], 0, H - 0.4), fid);
        LMK.put(matPodRoofDeck, ext([podRing], H - 0.4, H + 0.28), fid);
        const fPod = frame(-3988, -335, -0.22);
        /* Pelataran batu travertine + petak taman rumput geometris & jalur setapak */
        LMK.put(matPodRoofDeck, box(fPod, 0, 0, H + 0.26, 86, 0.14, 80), fid);
        for (const [lu, lv, lw, ld] of [[-22, 18, 20, 15], [20, 18, 18, 16], [22, -14, 20, 16], [-20, -22, 16, 14], [0, 26, 18, 12]]) {
          LMK.put(w1Green, box(fPod, lu, lv, H + 0.38, lw, 0.16, ld), fid);
        }

        /* 2) Kolam Renang Resor Mozaik Bunga Biru-Toska Besar + Kids Pool + Cabana + Pergola + Palem Resor */
        const matTarPool = mkCanvasPBR(256, 512, 'tarPoolMosaic', (c, w, h) => {
          const grd = c.createLinearGradient(0, 0, w, h);
          grd.addColorStop(0, '#38c8e2'); grd.addColorStop(0.5, '#1ea8cc'); grd.addColorStop(1, '#2cc0dc');
          c.fillStyle = grd; c.fillRect(0, 0, w, h);
          for (let py = 56; py < h - 30; py += 92) {
            const px = w * (0.46 + Math.sin(py * 0.03) * 0.12);
            c.fillStyle = 'rgba(200,248,255,0.44)';
            for (let k = 0; k < 5; k++) {
              const a = (k / 5) * Math.PI * 2;
              c.beginPath(); c.ellipse(px + Math.cos(a) * 26, py + Math.sin(a) * 26, 20, 14, a, 0, Math.PI * 2); c.fill();
            }
            c.fillStyle = 'rgba(20,130,175,0.48)';
            c.beginPath(); c.arc(px, py, 10, 0, Math.PI * 2); c.fill();
          }
        }, { roughness: 0.14, metalness: 0.18 });
        const [poolX, poolZ] = fPod.P(-4, -2);
        const gPool = new THREE.PlaneGeometry(16.5, 44.0).rotateX(-Math.PI * 0.5).rotateY(fPod.ry);
        gPool.translate(poolX, H + 0.46, poolZ);
        const mPool = new THREE.Mesh(gPool, matTarPool); mPool.receiveShadow = true; scene.add(mPool);
        LMK.put(matWhiteClean, box(fPod, -4, -2, H + 0.36, 18.8, 0.08, 46.2), fid);
        LMK.put(w1Pool,        box(fPod, 9.5, 12, H + 0.40, 8.5, 0.08, 12.5), fid);
        LMK.put(w1Bronze,      box(fPod, -13.5, -2, H + 0.40, 4.2, 3.2, 14.5), fid);
        for (const [pu, pv] of [[14, -4], [14, -18], [16, 14], [-18, 14], [-18, -16], [4, 24]]) {
          LMK.put(w1Champ, box(fPod, pu, pv, H + 0.40, 6.2, 0.18, 4.8), fid);
          LMK.put(w1Bronze, box(fPod, pu, pv, H + 3.05, 6.4, 0.24, 5.0), fid);
          for (const sx of [-2.8, 2.8]) for (const sz of [-2.1, 2.1]) LMK.put(matAndesite, box(fPod, pu + sx, pv + sz, H + 0.46, 0.24, 2.6, 0.24), fid);
        }
        for (const [tu, tv, th, tr] of [
          [-14, -18, 4.8, 2.5], [-14, 16, 4.4, 2.3], [7, -20, 5.0, 2.6], [8, -8, 4.2, 2.2],
          [8, 4, 4.6, 2.4], [12, 22, 4.8, 2.6], [-8, 26, 4.5, 2.4], [22, -2, 5.2, 2.8],
          [22, 10, 4.6, 2.5], [20, -22, 5.0, 2.6], [-24, 24, 4.8, 2.5], [-26, -20, 4.6, 2.4],
          [-2, -26, 4.4, 2.3], [16, -26, 4.2, 2.2],
        ]) {
          const [tx, tz] = fPod.P(tu, tv);
          LMK.put(matAndesite, cyl(tx, tz, H + 0.42, th, 0.18, 0.26, 6), fid);
          const gCr = new THREE.IcosahedronGeometry(tr, 1); gCr.scale(1.18, 0.62, 1.12); gCr.translate(tx, H + 0.42 + th, tz);
          LMK.put((Math.round(tu + tv) & 1) ? matLeafL : matLeafD, gCr, fid);
        }

        /* 3) Iconic Curved Hexagonal Glass Clubhouse di Sisi Barat Kolam */
        {
          const [chX, chZ] = fPod.P(-26, -4), yCH = H + 0.40;
          LMK.put(w1Champ,       cyl(chX, chZ, yCH, 7.8, 12.5, 13.2, 16), fid);
          LMK.put(w1SkyGlass,    cyl(chX, chZ, yCH + 1.2, 5.8, 13.38, 13.38, 16), fid);
          LMK.put(matWhiteClean, cyl(chX, chZ, yCH + 7.8, 0.68, 13.8, 13.8, 16), fid);
          LMK.put(w1SkyGlass,    box(fPod, -24, 9, yCH + 0.5, 11.5, 6.2, 8.2), fid);
          LMK.put(w1Champ,       box(fPod, -24, 9, yCH + 6.7, 12.2, 0.7, 8.8), fid);
          LMK.put(matCyanGlass,  cyl(chX, chZ, yCH + 8.48, 1.4, 6.8, 7.6, 6), fid);
          LMK.put(matWhiteClean, cyl(chX, chZ, yCH + 8.48, 0.38, 7.9, 7.9, 6), fid);
        }

        /* 4) 2 Lapangan Tenis Kembar Utara TAR (digeser aman ke z=-432 agar bebas 100% dari Tower NW w785807799!) */
        {
          const fTen = frame(-4006, -432, 0.12);
          LMK.put(matCourtGreen, box(fTen, 0, 0, 0.22, 34, 0.16, 26), -1);
          for (const du of [-8.2, 8.2]) {
            LMK.put(matCourtBlue,  box(fTen, du, 0, 0.38, 12.2, 0.05, 22.0), -1);
            LMK.put(matWhiteClean, box(fTen, du, 0, 0.44, 11.4, 0.92, 0.14), -1);
          }
          for (const du of [-16.6, 0, 16.6]) for (const dv of [-12.6, 12.6]) {
            LMK.put(matAndesite, cyl(...fTen.P(du, dv), 0.36, 3.6, 0.08, 0.08, 6), -1);
          }
        }

        /* 5) HUBLIFE CIRCULAR GREEN-ROOFED GLASS ROTUNDA + STEPPED BOUTIQUE EXTENSION + TERRACED LAWN + TWIN FOUNTAINS + TRUE 3D "HUBLIFE" (1:1 PHOTO #2!) */
        {
          const [hx, hz] = [-3874.5, -355.0], angH = -1.08;
          const fHub = frame(hx, hz, angH);
          const rotR = 16.0, rotH = 15.2;

          /* a) Drum Kaca Panoramik Melengkung Rotunda + Mullion Champagne Vertikal + Kanopi Melengkung + Crown + Pergola Trellis + Taman Atap Hijau + Oculus Skylight! */
          LMK.put(matAndesite,   cyl(hx, hz, 0.0, 0.9, rotR + 0.4, rotR + 0.4, 32), fid);
          LMK.put(w1SkyGlass,    cyl(hx, hz, 0.9, rotH - 1.5, rotR - 0.35, rotR - 0.35, 32), fid);
          /* 24 Mullion champagne vertikal sekeliling drum kaca rotunda */
          for (let mi = 0; mi < 24; mi++) {
            const a = (mi / 24) * Math.PI * 2;
            const mx = hx + Math.cos(a) * (rotR - 0.15), mz = hz + Math.sin(a) * (rotR - 0.15);
            LMK.put(w1Champ, cyl(mx, mz, 0.9, rotH - 1.2, 0.22, 0.22, 6), fid);
          }
          /* Kanopi melengkung lebar lantai dasar + soffit glowing */
          LMK.put(matWhiteClean, cyl(hx, hz, 4.6, 0.62, rotR + 2.6, rotR + 2.2, 32), fid);
          LMK.put(lbGlow,        cyl(hx, hz, 4.52, 0.12, rotR + 2.0, rotR + 2.0, 32), fid);
          /* Mahkota drum champagne + cincin pergola trellis atap + taman atap hijau melingkar + Oculus Skylight Kaca persis Photo #2! */
          LMK.put(w1Champ,       cyl(hx, hz, rotH - 0.6, 1.55, rotR + 0.55, rotR + 0.55, 32), fid);
          LMK.put(w1Green,       cyl(hx, hz, rotH + 0.45, 0.62, rotR - 0.9, rotR - 0.9, 28), fid);
          /* Cincin pergola rusuk champagne mengelilingi taman atap rotunda */
          for (let ri = 0; ri < 20; ri++) {
            const a = (ri / 20) * Math.PI * 2;
            const frRib = frame(hx + Math.cos(a) * (rotR - 2.4), hz + Math.sin(a) * (rotR - 2.4), a);
            LMK.put(w1Champ, box(frRib, 0, 0, rotH + 0.95, 4.6, 0.24, 0.34), fid);
          }
          /* Oculus Skylight Bundar Tinggi di puncak taman atap rotunda (persis bulatan putih kaca di Photo #2!) */
          LMK.put(matWhiteClean, cyl(hx, hz, rotH + 0.85, 2.2, 5.8, 6.2, 24), fid);
          LMK.put(matCyanGlass,  cyl(hx, hz, rotH + 2.95, 0.35, 5.1, 5.1, 24), fid);
          LMK.put(matWhiteClean, cyl(hx, hz, rotH + 3.05, 0.28, 5.9, 5.9, 24), fid);
          /* Semak rooftop hijau di cincin taman atap rotunda */
          for (let si = 0; si < 8; si++) {
            const a = (si / 8) * Math.PI * 2;
            const gSh = new THREE.IcosahedronGeometry(1.45, 1); gSh.scale(1.2, 0.55, 1.1);
            gSh.translate(hx + Math.cos(a) * 10.6, rotH + 1.35, hz + Math.sin(a) * 10.6);
            LMK.put(si % 2 ? matLeafL : matLeafD, gSh, fid);
          }

          /* b) TRUE 3D EXTRUDED "HUBLIFE" CHANNEL LETTERING (menggantikan papan PlaneGeometry "hub" lama — nol melayang!) */
          /* 1) Mahkota atas Rotunda: papan fascia biru cobalt melengkung-tegak tertanam rapat ke drum rotunda + huruf 3D putih "HUBLIFE" */
          LMK.put(matHubCobalt, box(fHub, 0, rotR + 0.35, rotH - 0.55, 15.6, 2.85, 0.95), fid);
          LMK.put(matWhiteClean, box(fHub, 0, rotR + 0.82, rotH - 0.50, 15.8, 0.14, 0.12), fid);
          LMK.put(matWhiteClean, box(fHub, 0, rotR + 0.82, rotH + 2.20, 15.8, 0.14, 0.12), fid);
          const [hlx, hlz] = fHub.P(0, rotR + 0.83);
          put3DText(LMK, matHub3DWhite, 'HUBLIFE', hlx, rotH - 0.05, hlz, fHub.v[0], fHub.v[1], 1.88, 0.42, fid, 0.14, 0.12);
          /* 2) Kanopi pintu masuk lantai dasar: huruf 3D biru cobalt "HUBLIFE" di bibir kanopi */
          const [hcx, hcz] = fHub.P(0, rotR + 2.55);
          put3DText(LMK, matHub3DBlue, 'HUBLIFE', hcx, 4.62, hcz, fHub.v[0], fHub.v[1], 0.82, 0.24, fid, 0.14, 0.08);

          /* c) STEPPED DOUBLE-HEIGHT BOUTIQUE EXTENSION WING + TERRACED GREEN LAWN + PINK CAFE PARASOLS + TWIN CORNER FOUNTAINS (1:1 PHOTO #2!) */
          /* 5 teluk etalase kaca double-height berundak menonjol jelas sepanjang fasad selatan-barat Extension Mall */
          for (let bi = 0; bi < 5; bi++) {
            const du = -18.5 - bi * 9.8;
            const dv = 6.2 - bi * 0.95;
            LMK.put(w1Champ,      box(fHub, du, dv, 0.15, 9.2, 12.2, 9.2), fid);
            LMK.put(matAplGlass,  box(fHub, du, dv + 4.65, 0.6, 7.6, 10.4, 0.42), fid);
            LMK.put(w1Bronze,     box(fHub, du - 4.4, dv + 4.75, 0.2, 0.72, 12.2, 0.95), fid);
            LMK.put(w1Green,      box(fHub, du, dv, 12.35, 8.2, 0.45, 7.6), fid);
            /* Payung kafe pink-koral & meja teras di depan setiap butik (persis deretan payung pink di Photo #2!) */
            const [px, pz] = fHub.P(du, dv + 8.6);
            LMK.put(w1Bronze,      cyl(px, pz, 0.22, 2.55, 0.06, 0.07, 6), -1);
            LMK.put(matHubParasol, cyl(px, pz, 2.72, 0.30, 1.85, 0.18, 8), -1);
          }
          /* Taman hijau segitiga di bawah & timur Curved Skybridge + semak berlapis + Zebra Cross tepat di jalan bawah Skybridge (persis Photo #2 kanan bawah!) */
          const skyGarden = [[-3866, -372], [-3822, -360], [-3826, -402], [-3872, -404]];
          LMK.put(w1Green, ext([skyGarden], 0.145, 0.168), -1);
          if (!window.__EXTRA_SHRUBS) window.__EXTRA_SHRUBS = [];
          for (const [sx, sz, col] of [
            [-3854, -384, [0.19, 0.54, 0.21]], [-3844, -388, [0.22, 0.58, 0.24]], [-3836, -376, [0.76, 0.58, 0.18]],
            [-3848, -374, [0.68, 0.24, 0.42]], [-3858, -396, [0.18, 0.52, 0.20]], [-3834, -392, [0.20, 0.55, 0.22]],
            [-3890, -398, [0.19, 0.54, 0.21]], [-3898, -406, [0.22, 0.56, 0.22]], [-3848, -424, [0.19, 0.54, 0.21]],
          ]) {
            window.__EXTRA_SHRUBS.push([sx, 0.22, sz, sx * 0.2, 1.75, 1.05, 1.55, col[0], col[1], col[2]]);
          }
          /* Zebra Cross putih tegas di jalan bawah Curved Skybridge (persis kanan bawah Photo #2!) */
          const fZc = frame(-3872, -412, -1.16);
          for (let zi = -4; zi <= 4; zi++) {
            LMK.put(matWhiteClean, box(fZc, zi * 1.15, 0, 0.255, 0.56, 0.03, 4.4), -1);
          }
          /* Teras bukit rumput hijau berundak 2 tingkat di depan Extension Mall (bebas jalan w785810163!) */
          LMK.put(w1Green, box(fHub, -34, 15.5, 0.16, 48.0, 0.92, 9.5), -1);
          LMK.put(w1Green, box(fHub, -34, 19.2, 0.16, 48.0, 0.44, 5.2), -1);
          /* Twin Circular Illuminated Corner Fountains di plaza batu depan Rotunda (persis kanan-bawah Photo #2!) */
          LMK.put(matPodRoofDeck, box(fHub, 2.0, 21.5, 0.165, 22.0, 0.14, 12.5), -1);
          for (const fu of [-3.6, 4.2]) {
            const [fx, fz] = fHub.P(fu, 21.5);
            LMK.put(matWhiteClean, cyl(fx, fz, 0.30, 0.42, 3.3, 3.5, 18), -1);
            LMK.put(w1Pool,        cyl(fx, fz, 0.64, 0.10, 2.85, 2.85, 18), -1);
            LMK.put(lbGlow,        cyl(fx, fz, 0.72, 1.85, 0.12, 0.36, 10), -1);
          }
          /* Palem tropis fisik berangin (EXTRA_TREES protMode=2) berjajar sepanjang teras hijau Hublife */
          ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
          for (const du of [-52, -40, -28, -16, -6]) {
            const [px, pz] = fHub.P(du, 18.2);
            ctx.state.EXTRA_TREES.push([px, pz, 6, 0.94, 1.05, 2]);
          }
        }

        /* 6) ICONIC SWEEPING 10-SEGMENT CURVED GLASS-AND-CHAMPAGNE SKYBRIDGE WITH GREEN PLANTED ROOF (1:1 PHOTO #2 ALEX!)
              Melengkung mulus dari sisi utara Rotunda Hublife (-3878, -366) melintasi 4 lajur jalan (w842908050/w1091398748)
              langsung menancap rapi ke Podium Selatan Mall Taman Anggrek (-3866, -440) pada elevasi bersih y = 14.6..21.2m! */
        {
          const P0 = [-3878.0, -366.0], P1 = [-3889.0, -391.0], P2 = [-3884.0, -419.0], P3 = [-3866.0, -440.0];
          const bez = (t) => {
            const m = 1 - t;
            return [
              m*m*m*P0[0] + 3*m*m*t*P1[0] + 3*m*t*t*P2[0] + t*t*t*P3[0],
              m*m*m*P0[1] + 3*m*m*t*P1[1] + 3*m*t*t*P2[1] + t*t*t*P3[1],
            ];
          };
          const nSeg = 10, yBot = 14.6, bW = 9.4;
          const pts = [];
          for (let i = 0; i <= nSeg; i++) pts.push(bez(i / nSeg));
          for (let i = 0; i < nSeg; i++) {
            const a = pts[i], b = pts[i + 1];
            const dx = b[0] - a[0], dz = b[1] - a[1], segL = Math.hypot(dx, dz) || 1;
            const ang = Math.atan2(dz, dx);
            const fSeg = frame((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, ang);
            /* Dek lantai bawah champagne tebal + soffit terang + dinding kaca panoramik kanan-kiri + mullion vertikal rapat! */
            LMK.put(w1Champ,       box(fSeg, 0, 0, yBot, segL + 0.95, 0.85, bW), fid);
            LMK.put(lbGlow,        box(fSeg, 0, 0, yBot - 0.08, segL + 0.4, 0.10, bW * 0.62), fid);
            LMK.put(w1SkyGlass,    box(fSeg, 0, 0, yBot + 0.85, segL + 0.85, 4.35, bW - 0.65), fid);
            /* Mullion vertikal champagne sisi timur & barat tiap segmen (irama kaca lengkung Photo #2!) */
            for (const du of [-segL * 0.35, 0, segL * 0.35]) {
              LMK.put(w1Champ, box(fSeg, du,  (bW - 0.4) * 0.5, yBot + 0.85, 0.24, 4.35, 0.32), fid);
              LMK.put(w1Champ, box(fSeg, du, -(bW - 0.4) * 0.5, yBot + 0.85, 0.24, 4.35, 0.32), fid);
            }
            /* Balok fascia atas champagne + ATAP TAMAN HIJAU BERPERGOLA di puncak skybridge (persis Photo #2!) */
            LMK.put(w1Champ,       box(fSeg, 0, 0, yBot + 5.20, segL + 1.05, 0.95, bW + 0.35), fid);
            LMK.put(w1Green,       box(fSeg, 0, 0, yBot + 6.12, segL + 0.70, 0.48, bW - 1.15), fid);
            LMK.put(matWhiteClean, box(fSeg, 0, 0, yBot + 6.38, 0.26, 0.24, bW - 0.3), fid);
          }
          /* 2 Pilar penyangga arsitektural di sisi trotoar/taman ujung Utara & Selatan (100% BEBAS badan jalan aspal!) */
          for (const idxP of [1, nSeg - 1]) {
            const p = pts[idxP];
            LMK.put(w1Champ, cyl(p[0], p[1], 0.15, yBot + 0.2, 0.85, 1.05, 12), fid);
          }
        }
      });
      /* ===== CENTRAL PARK MALL (w277664694) + CENTRAL PARK 2 (w463407970) + LAGUNA ROTUNDA + ECO SKYWALK + TRIBECA PARK (1:1 FOTO ASLI!) ===== */
      window.__WEST_VTRONS = [];

  initSparmanTomangZone(ctx);
  Object.assign(ctx, {
    matAplGlass, matCoolGrey, matCourtBlue, matCourtGreen, matDarkCharc, matPullmanTeal, matSohoBladeGlass, matSohoVioletLed, mkGlowSignMat, placeSignOnEdge
  });
  initTolMerakArjunaCorridor(ctx);
}
