import * as THREE from 'three';

export function initPodomoroCity(ctx) {
  const { frame, hollowParapet, safeInset } = ctx.LK;
  const {
    LMK, REC, addDet, archGlassPBR, archSolidPBR, box, centroid, cyl, edges, ext, lbGlow, matAndesite, matCyanGlass, matLeafD, matLeafL, matSolar, matTerra, matWhiteClean, mkCanvasPBR, orient, patch, scene, spbuBlu, spbuRed, spbuYel, stoneLM, w1Bronze, w1Champ, w1Green, w1PO, w1Pool, w1SkyGlass, woodLM
  } = ctx;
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
      const matPullmanTeal = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x2692a6, roughness: 0.06, metalness: 0.14, ...w1PO }), 'pullmanTeal', { floorH: 3.4, bayW: 2.2, envBoost: 1.85, nightLit: 1.45 });
      const matSohoVioletLed = patch(new THREE.MeshStandardMaterial({ color: 0x4c5eff, emissive: 0x3b4eff, emissiveIntensity: 1.35, roughness: 0.25, metalness: 0.15 }), 'sohoViolLed');
      const matSohoRedLed = patch(new THREE.MeshStandardMaterial({ color: 0xe63b42, emissive: 0xd92632, emissiveIntensity: 0.85, roughness: 0.30, metalness: 0.10 }), 'sohoRedLed');
      const matCourtBlue = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2c6ca8, roughness: 0.72, metalness: 0.02 }), 'courtBlu', { scale: 0.45, wetK: 0.28 });
      const matCourtGreen = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2e6d4b, roughness: 0.74, metalness: 0.02 }), 'courtGrn', { scale: 0.45, wetK: 0.28 });
      const matCoolGrey = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8b929a, roughness: 0.56, metalness: 0.06 }), 'coolGry', { scale: 0.38, wetK: 0.22 });
      const matDarkCharc = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x383a3e, roughness: 0.60, metalness: 0.08 }), 'darkCharc', { scale: 0.38, wetK: 0.24 });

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
        const matRoyalRoof  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x999892, roughness: 0.80, metalness: 0.04 }), 'royRoof',  { scale: 0.40, wetK: 0.22 });
        const matRoyalGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x2a4d66, roughness: 0.07, metalness: 0.14, ...w1PO }), 'royGlass', { floorH: 3.4, bayW: 2.3, envBoost: 1.65, nightLit: 1.35 });
        const matMgr1Cream  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe6d6bc, roughness: 0.62, metalness: 0.03 }), 'mgr1Crm',  { scale: 0.38, wetK: 0.22 });
        const matMgr1Red    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb64a36, roughness: 0.64, metalness: 0.06 }), 'mgr1Red',  { scale: 0.42, wetK: 0.22 });
        const matMgr1Ridge  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd9c7ad, roughness: 0.58, metalness: 0.04 }), 'mgr1Rdg',  { scale: 0.34, wetK: 0.20 });
        const matMgr2Cream  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe2d5c3, roughness: 0.60, metalness: 0.04 }), 'mgr2Crm',  { scale: 0.38, wetK: 0.20 });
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
        /* Helper 2: Menara Kubah Piramida Sudut Terakota Mediterania Garden 1 */
        const addCornerTurret = (cx, cz, sz, yBase, rise, matTile, matRidge, fid) => {
          addHippedWing(cx - sz * 0.5, cz, cx + sz * 0.5, cz, sz, yBase, rise, matTile, matRidge, fid);
          LMK.put(matRidge, cyl(cx, cz, yBase + rise, 1.4, 0.32, 0.10, 6), fid);
        };
        /* Helper 3: Atap Metalik Lengkung Bergaris Rusuk (Standing-Seam Barrel Vault — 1:1 foto satelit MGR 2!) */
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
        /* Helper 4: Pohon Palem Resor di atas dek kolam renang podium (elevated deck palms!) */
        const addDeckPalm = (px, pz, y0, h, fid) => {
          LMK.put(matCoolGrey, cyl(px, pz, y0, h, 0.22, 0.14, 7), fid);
          for (let f = 0; f < 6; f++) {
            const fa = (f / 6) * Math.PI * 2 + px * 0.2;
            const gF = new THREE.BoxGeometry(0.45, 0.10, 2.2);
            gF.translate(0, 0, 1.05); gF.rotateX(0.28); gF.rotateY(fa); gF.translate(px, y0 + h + 0.1, pz);
            LMK.put(f % 2 === 0 ? matLeafL : matLeafD, gF, fid);
          }
        };

        /* --- A) ROYAL MEDITERANIA GARDEN RESIDENCES (Tower L Lavender w521136334 & Tower M Marigold w521136335) --- */
        for (const rid of ['w521136334', 'w521136335']) {
          addDet(rid, ({ r, fid, ring, cx, cz }) => {
            const H = r.h;
            const inCore = safeInset(ring, 0.65) || ring;
            const inRoof = safeInset(ring, 1.45) || inCore;
            /* 1) Podium lobi batu gading & kaca lobi ganda (0..10.5 m) */
            LMK.put(matAndesite,   ext([ring], -0.4, 2.2), fid);
            LMK.put(matRoyalGlass, ext([inCore], 2.0, 10.2), fid);
            LMK.put(matRoyalIvory, ext([ring], 9.8, 11.4), fid);
            /* 2) Badan menara mewah batu gading-krem & kaca champagne reflektif (11.4..H m) */
            LMK.put(matRoyalGlass, ext([inCore], 11.2, H - 1.0), fid);
            for (let y = 14.5; y < H - 1.5; y += 3.6) {
              const isBelt = Math.abs((y - 14.5) % 28.8) < 1.0;
              LMK.put(isBelt ? w1Bronze : matRoyalIvory, ext([ring], y, y + (isBelt ? 0.95 : 0.68)), fid);
            }
            for (const e of edges(ring, 6)) {
              const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
              let nx = e.n[0], nz = e.n[1];
              if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
              const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
              const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
              const nP = Math.max(2, Math.floor(e.l / 7.2));
              for (let k = 0; k <= nP; k++) {
                LMK.put(matRoyalIvory, box(fE, (k / nP) * e.l, sOut * 0.16, 10.5, 0.78, H - 10.0, 0.72), fid);
              }
            }
            /* 3) Mahkota Atap Datar Mekanikal Bertingkat Modern (1:1 foto satelit #2 — NOL atap merah palsu!) */
            LMK.put(matRoyalIvory, hollowParapet(ring, H - 1.0, H + 2.8, 0.0, 1.45), fid);
            LMK.put(matRoyalRoof,  ext([inRoof], H - 0.2, H + 0.65), fid);
            LMK.put(lbGlow,        hollowParapet(ring, H + 2.75, H + 3.05, 0.04, 0.28), fid);
            /* Penthouse chiller & rumah mesin lift bertingkat di atap masing-masing sayap */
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
            LMK.put(matRoyalIvory, box(fRp, -11.5, 0, 4.52, 4.2, 2.8, 9.5), bRoy.fid); // cabana resor
            for (const [pu, pv] of [[-12, -8.5], [-12, 8.5], [11.5, -8.0], [3, -9.2], [-3, 9.2], [12, 9.0]]) {
              addDeckPalm(...fRp.P(pu, pv), 4.50, 4.8, bRoy.fid);
            }
          }
        }

        /* --- B) MEDITERANIA GARDEN RESIDENCES 1 (MGR 1: Towers A/B/C/D — Kuadran Atap Limasan Terakota Merah + Kolam Resor Besar!) --- */
        const MGR1_ROOFS = {
          w521136336: { wings: [[-4378.2, -990.5, -4378.2, -1039.5, 16.4], [-4386.0, -1031.5, -4343.0, -1031.5, 16.6]], turret: [-4378.2, -1031.5, 17.5] },
          w521136337: { wings: [[-4281.2, -996.0, -4281.2, -1041.5, 16.4], [-4317.5, -1032.2, -4274.0, -1032.2, 17.6]], turret: [-4281.2, -1032.2, 18.0] },
          w521136338: { wings: [[-4279.6, -978.0, -4279.6, -944.0, 16.0], [-4314.5, -944.0, -4240.0, -944.0, 15.2]], turret: [-4279.6, -944.0, 17.2] },
          w521136339: { wings: [[-4377.5, -979.5, -4377.5, -943.5, 16.4], [-4414.5, -943.5, -4338.0, -943.5, 15.2]], turret: [-4377.5, -943.5, 17.2] },
        };
        for (const mid1 of ['w521136336', 'w521136337', 'w521136338', 'w521136339']) {
          addDet(mid1, ({ r, fid, ring, cx, cz }) => {
            const H = r.h;
            const inCore = safeInset(ring, 0.55) || ring;
            /* 1) Podium arkade ritel & hunian klasik Mediterania (0..8.5 m) */
            LMK.put(matAndesite,   ext([ring], -0.4, 1.8), fid);
            LMK.put(matRoyalGlass, ext([inCore], 1.6, 8.2), fid);
            LMK.put(matMgr1Cream,  ext([ring], 7.8, 9.2), fid);
            /* 2) Badan menara krem-pasir klasik berirama balkon + pilaster vertikal */
            LMK.put(w1SkyGlass,    ext([inCore], 9.0, H - 1.2), fid);
            for (let y = 12.2; y < H - 1.5; y += 3.5) {
              LMK.put(matMgr1Cream, ext([ring], y, y + 0.72), fid);
            }
            for (const e of edges(ring, 6)) {
              const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
              let nx = e.n[0], nz = e.n[1];
              if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
              const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
              const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
              const nP = Math.max(2, Math.floor(e.l / 7.5));
              for (let k = 0; k <= nP; k++) {
                LMK.put(k === 0 || k === nP ? matMgr1Red : matMgr1Cream, box(fE, (k / nP) * e.l, sOut * 0.16, 8.8, 0.74, H - 8.8, 0.65), fid);
              }
            }
            /* 3) Kornis atap & ATAP LIMASAN TERAKOTA MERAH 4-SISI + MENARA SUDUT PIRAMIDA (1:1 KIRI ATAS FOTO SATELIT #2!) */
            LMK.put(matMgr1Cream, ext([ring], H - 1.4, H + 0.65), fid);
            LMK.put(matMgr1Red,   ext([ring], H + 0.65, H + 1.45), fid);
            const cfg1 = MGR1_ROOFS[mid1];
            for (const [xa, za, xb, zb, wid] of cfg1.wings) {
              addHippedWing(xa, za, xb, zb, wid + 1.2, H + 1.35, 6.2, matMgr1Red, matMgr1Ridge, fid);
            }
            addCornerTurret(cfg1.turret[0], cfg1.turret[1], cfg1.turret[2], H + 1.55, 8.6, matMgr1Red, matMgr1Ridge, fid);
          });
        }
        /* GRAND COURTYARD RESORT SWIMMING POOL MEDITERANIA GARDEN 1 (-4329, -988 — 1:1 KOLAM BIRU BESAR TENGAH KUADRAN!) */
        {
          const bMgr1 = REC.b.find(b => b.id === 'w521136339');
          if (bMgr1) {
            const fC1 = frame(-4329.0, -988.0, 0);
            LMK.put(matAndesite,   box(fC1, 0, 0, -0.3, 66.0, 4.6, 56.0), bMgr1.fid);
            LMK.put(matMgr1Cream,  box(fC1, 0, 0, 4.3, 66.6, 0.45, 56.6), bMgr1.fid);
            /* Petak rumput tropis di keempat sudut dek podium */
            for (const [lu, lv] of [[-24, -19], [24, -19], [-24, 19], [24, 19]]) {
              LMK.put(w1Green, box(fC1, lu, lv, 4.72, 13.5, 0.16, 12.0), bMgr1.fid);
            }
            /* Kolam renang resor biru cerah raksasa (36 m x 19 m) + kolam anak bundar + 2 gazebo pergola putih */
            LMK.put(matWhiteClean, box(fC1, 0, -5.0, 4.72, 38.5, 0.16, 21.5), bMgr1.fid);
            LMK.put(matResortPool, box(fC1, 0, -5.0, 4.82, 36.2, 0.14, 19.2), bMgr1.fid);
            LMK.put(matWhiteClean, cyl(-4329.0, -971.5, 4.72, 0.16, 6.8, 6.8, 22), bMgr1.fid);
            LMK.put(matResortPool, cyl(-4329.0, -971.5, 4.82, 0.14, 5.9, 5.9, 22), bMgr1.fid);
            for (const du of [-24.5, 24.5]) {
              LMK.put(matWhiteClean, box(fC1, du, -5.0, 4.76, 5.2, 0.18, 12.0), bMgr1.fid);
              LMK.put(matMgr1Red,    box(fC1, du, -5.0, 7.65, 5.6, 0.45, 12.6), bMgr1.fid);
              for (const dv of [-5.4, 0, 5.4]) LMK.put(matWhiteClean, cyl(...fC1.P(du, -5.0 + dv), 4.8, 2.9, 0.22, 0.20, 8), bMgr1.fid);
            }
            for (const [pu, pv] of [
              [-24, -20], [-12, -21], [0, -21], [12, -21], [24, -20],
              [-24, 18], [-14, 19], [14, 19], [24, 18], [-22, 6], [22, 6], [-22, -13], [22, -13]
            ]) addDeckPalm(...fC1.P(pu, pv), 4.78, 5.2, bMgr1.fid);
          }
        }

        /* --- C) MEDITERANIA GARDEN RESIDENCES 2 (MGR 2: 6 Menara E/F/G/H/J/K — Atap Metalik Lengkung Bergaris Gelap + Kolam Resor!) --- */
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
            const inCore = safeInset(ring, 0.55) || ring;
            /* 1) Podium komersial & lobi dasar (0..9.2 m) */
            LMK.put(matAndesite,   ext([ring], -0.4, 2.0), fid);
            LMK.put(matRoyalGlass, ext([inCore], 1.8, 8.8), fid);
            LMK.put(matMgr2Cream,  ext([ring], 8.6, 9.8), fid);
            /* 2) Badan menara slab krem & garis balkon terakota-koral khas MGR 2! */
            LMK.put(w1SkyGlass,    ext([inCore], 9.6, H - 1.2), fid);
            for (let y = 13.0, row = 0; y < H - 1.5; y += 3.5, row++) {
              LMK.put(row % 4 === 2 ? matMgr2Coral : matMgr2Cream, ext([ring], y, y + 0.74), fid);
            }
            for (const e of edges(ring, 6)) {
              const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
              let nx = e.n[0], nz = e.n[1];
              if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
              const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
              const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
              const nP = Math.max(2, Math.floor(e.l / 7.8));
              for (let k = 0; k <= nP; k++) {
                LMK.put(matMgr2Cream, box(fE, (k / nP) * e.l, sOut * 0.16, 9.4, 0.72, H - 9.4, 0.62), fid);
              }
            }
            /* 3) Parapet & ATAP METALIK LENGKUNG BERGARIS RUSUK GELAP (1:1 KIRI TENGAH FOTO SATELIT #2!) */
            LMK.put(matMgr2Cream, ext([ring], H - 1.2, H + 0.6), fid);
            LMK.put(matDarkCharc, hollowParapet(ring, H + 0.4, H + 1.35, 0.0, 0.85), fid);
            for (const [xa, za, xb, zb, wid] of MGR2_ROOFS[mid2]) {
              addRibbedBarrelWing(xa, za, xb, zb, wid + 0.8, H + 0.95, 4.8, fid);
            }
          });
        }
        /* KOLAM RENANG RESOR TENGAH MEDITERANIA GARDEN 2 (-4325, -788 — 1:1 FOTO SATELIT #2 DI ANTARA E/F/G & K/J!) */
        {
          const bMgr2 = REC.b.find(b => b.id === 'w463398986');
          if (bMgr2) {
            const fC2 = frame(-4324.5, -788.0, -0.16);
            LMK.put(matAndesite,   box(fC2, 0, 0, -0.3, 28.0, 4.4, 52.0), bMgr2.fid);
            LMK.put(matMgr2Cream,  box(fC2, 0, 0, 4.1, 28.6, 0.42, 52.6), bMgr2.fid);
            LMK.put(w1Green,       box(fC2, 0, -21.0, 4.50, 23.0, 0.14, 7.5), bMgr2.fid);
            LMK.put(w1Green,       box(fC2, 0,  21.0, 4.50, 23.0, 0.14, 7.5), bMgr2.fid);
            /* Kolam renang biru-langit resor (13.5 m x 31 m) + jembatan lengkung kolam + cabana! */
            LMK.put(matWhiteClean, box(fC2, 0, 0, 4.50, 15.6, 0.16, 33.4), bMgr2.fid);
            LMK.put(matResortPool, box(fC2, 0, 0, 4.60, 13.6, 0.14, 31.2), bMgr2.fid);
            LMK.put(woodLM,        box(fC2, 0, 2.0, 4.82, 15.8, 0.24, 2.8), bMgr2.fid); // jembatan penyeberangan kolam!
            LMK.put(matMgr2Coral,  box(fC2, -9.8, -6.0, 4.52, 4.0, 2.7, 10.5), bMgr2.fid);
            for (const [pu, pv] of [
              [-9.5, -18], [9.5, -18], [-9.5, 8], [9.5, 8], [-9.5, 18], [9.5, 18], [9.5, -6], [-9.5, -12], [0, -21], [0, 21]
            ]) addDeckPalm(...fC2.P(pu, pv), 4.55, 4.9, bMgr2.fid);
          }
        }
      }

      /* 3) MANDIRI DIGITAL TOWER (w521474163, 32F 150 m — 1:1 foto mandiri_midea.png & mandiri_ss1.jpg!):
            - Konsep "Urban Tree" Alien DC: pinggang bawah ramping melengkung halus -> ceruk sabuk tengah y=65m -> menara kaca biru-teal lebar
            - Sirip vertikal aluminium emas-champagne rapat sekeliling fasad
            - Mahkota parapet kaca zig-zag berlis emas + penthouse putih + array Panel Surya PV + 2 chiller biru Midea
            - Logo RAKSASA menyala "livin' by mandiri" & "kopra by mandiri" tepat di sisi atas fasad!
            - Terintegrasi podium selatan (w1396568457), sayap barat (w1396568460), gedung parkir (w1396568459), & 2 lapangan tenis biru! */
      addDet('w521474163', ({ r, fid, ring, scaleR, cx, cz }) => {
        const H = r.h;
        /* Pinggang bawah "Urban Tree" bertingkat melengkung halus (0 -> 64 m) */
        const waist = [[0, 12, 0.85], [12, 24, 0.88], [24, 38, 0.92], [38, 52, 0.96], [52, 64, 1.00]];
        for (const [ya, yb, sc] of waist) {
          LMK.put(matMandiriGlass, ext([scaleR(ring, sc)], ya, yb), fid);
          LMK.put(matMandiriGold,  ext([scaleR(ring, sc + 0.012)], yb - 0.35, yb + 0.12), fid);
        }
        /* Ceruk horizontal sabuk tengah (y = 64 -> 69 m) */
        LMK.put(matAndesite,    ext([scaleR(ring, 0.94)], 64.0, 69.0), fid);
        LMK.put(matMandiriGold, ext([scaleR(ring, 1.016)], 63.6, 64.4), fid);
        LMK.put(matMandiriGold, ext([scaleR(ring, 1.016)], 68.6, 69.5), fid);
        /* Badan utama atas (y = 69 -> 146 m) kaca biru-teal + sirip aluminium emas vertikal rapat! */
        LMK.put(matMandiriGlass, ext([scaleR(ring, 1.00)], 69.0, H - 4.0), fid);
        for (const e of edges(ring, 10)) {
          const nF = Math.max(8, Math.floor(e.l / 2.2));
          let nx = e.n[0], nz = e.n[1];
          const mx0 = (e.a[0] + e.b[0]) * 0.5, mz0 = (e.a[1] + e.b[1]) * 0.5;
          if ((mx0 - cx) * nx + (mz0 - cz) * nz < 0) { nx = -nx; nz = -nz; }
          const fOut = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
          const sOut = (fOut.v[0] * nx + fOut.v[1] * nz) >= 0 ? 1 : -1;
          for (let k = 0; k <= nF; k++) {
            const u = (k / nF) * e.l;
            LMK.put(matMandiriGold, box(fOut, u, sOut * 0.34, 69.0, 0.24, H - 69.0, 0.55), fid);
            /* Mahkota zig-zag bergerigi khas Mandiri Digital Tower di parapet atas (y = 146 -> 152 m)! */
            if (k < nF) {
              const zig = (k % 2 === 0) ? 0.58 : -0.18;
              LMK.put(matMandiriGlass, box(fOut, u + (e.l / nF) * 0.5, sOut * zig, H - 4.0, (e.l / nF) * 0.96, 6.2, 0.32), fid);
              LMK.put(matMandiriGold,  box(fOut, u + (e.l / nF) * 0.5, sOut * zig, H + 2.1, (e.l / nF) * 1.02, 0.42, 0.46), fid);
            }
          }
        }
        /* Atap: dek gelap + penthouse mekanikal putih L-shape + array Panel Surya PV + 2 chiller biru Midea (persis foto drone mandiri_midea.png!) */
        const fM = frame(cx, cz, -0.811);
        LMK.put(matAndesite,   ext([scaleR(ring, 0.95)], H - 4.2, H - 3.6), fid);
        LMK.put(matWhiteClean, box(fM, -2.5, -2.0, H - 3.6, 18.0, 5.2, 13.5), fid);
        LMK.put(matSolar,      box(fM, -2.5, -2.0, H + 1.65, 16.5, 0.28, 12.0), fid);
        LMK.put(spbuBlu,       box(fM, 9.5, -2.5, H - 3.6, 5.2, 3.2, 3.6), fid);
        LMK.put(spbuBlu,       box(fM, 9.5,  2.2, H - 3.6, 5.2, 3.2, 3.6), fid);
        /* Logo RAKSASA resmi "livin' by mandiri" & "kopra by mandiri" (1:1 foto mandiri_midea.png!) */
        const matLivin = mkGlowSignMat(512, 256, 'mandiriLivinSign', (c, w, h) => {
          c.clearRect(0, 0, w, h);
          c.save(); c.translate(w * 0.46, h * 0.45); c.rotate(-0.08);
          c.font = 'italic 900 132px "Helvetica Neue", Arial, sans-serif';
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillStyle = 'rgba(10,20,35,0.42)'; c.fillText("livin'", 5, 6);
          c.fillStyle = '#ffffff'; c.fillText("livin'", 0, 0);
          /* Titik emas kuning ikonik livin' */
          c.fillStyle = '#f8c316'; c.beginPath(); c.arc(146, -26, 20, 0, Math.PI * 2); c.fill();
          c.restore();
          c.font = '700 42px "Helvetica Neue", Arial, sans-serif';
          c.textAlign = 'center'; c.fillStyle = '#eef5ff';
          c.fillText('by mandiri', w * 0.54, h * 0.80);
          c.fillStyle = '#f8c316'; c.fillRect(w * 0.34, h * 0.68, w * 0.38, 5);
        }, 0.72);
        const matKopra = mkGlowSignMat(512, 256, 'mandiriKopraSign', (c, w, h) => {
          c.clearRect(0, 0, w, h);
          c.save(); c.translate(w * 0.48, h * 0.45); c.rotate(-0.07);
          c.font = 'italic 900 124px "Helvetica Neue", Arial, sans-serif';
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillStyle = 'rgba(10,20,35,0.42)'; c.fillText('kopra', 5, 6);
          c.fillStyle = '#ffffff'; c.fillText('kopra', 0, 0);
          /* Aksen daun emas-oranye di atas huruf o */
          c.fillStyle = '#f5a618'; c.beginPath(); c.ellipse(-36, -54, 14, 24, 0.35, 0, Math.PI * 2); c.fill();
          c.restore();
          c.font = '700 42px "Helvetica Neue", Arial, sans-serif';
          c.textAlign = 'center'; c.fillStyle = '#eef5ff';
          c.fillText('by mandiri', w * 0.52, h * 0.80);
        }, 0.72);
        const mEdges = edges(ring, 20);
        for (const e of mEdges) {
          const mx0 = (e.a[0] + e.b[0]) * 0.5, mz0 = (e.a[1] + e.b[1]) * 0.5;
          let nx = e.n[0], nz = e.n[1]; if ((mx0 - cx) * nx + (mz0 - cz) * nz < 0) { nx = -nx; nz = -nz; }
          /* Sisi menghadap timur-selatan / selatan-barat pakai livin', sisi timur-utara / barat-utara pakai kopra (skala 1:1 foto mandiri_midea.png: 85% lebar fasad!) */
          const isLivin = (nz > 0.15);
          placeSignOnEdge(e, cx, cz, H - 22, Math.min(e.l * 0.88, 34.0), 17.0, isLivin ? matLivin : matKopra, 1.05);
        }
        /* 2 Lapangan Tenis Biru + Paviliun Putih persis di samping Jl. S. Parman (terlihat di kanan bawah mandiri_midea.png!) */
        const fTn = frame(-3913.0, -1026.0, -0.811);
        LMK.put(matCourtGreen, box(fTn, 0, 0, 0.18, 38.0, 0.22, 26.0), fid);
        for (const du of [-9.2, 9.2]) {
          LMK.put(matCourtBlue,  box(fTn, du, 0, 0.38, 12.2, 0.08, 21.5), fid);
          LMK.put(matWhiteClean, box(fTn, du, 0, 0.45, 12.4, 0.06, 0.25), fid);
        }
        LMK.put(matWhiteClean, box(fTn, 0, -16.5, 0.2, 24.0, 4.6, 7.5), fid);
      });
      /* Podium kaca lengkung & gedung parkir terintegrasi Mandiri Digital Tower (NOL kotak prosedural nyasar menabrak dasar menara!) */
      addDet('w1396568457', ({ r, fid, ring, scaleR }) => {
        const H = r.h;
        LMK.put(matMandiriGlass, ext([scaleR(ring, 1.0)], 0, H - 1.0), fid);
        for (let y = 4.2; y < H - 1; y += 4.2) LMK.put(matMandiriGold, ext([scaleR(ring, 1.018)], y, y + 0.45), fid);
        LMK.put(matMandiriGold,  ext([scaleR(ring, 1.022)], H - 1.0, H), fid);
        LMK.put(w1Green,         ext([scaleR(ring, 0.82)], H, H + 0.65), fid);
      });
      addDet('w1396568460', ({ r, fid, ring, scaleR }) => {
        const H = r.h;
        LMK.put(matMandiriGlass, ext([scaleR(ring, 1.0)], 0, H - 0.8), fid);
        LMK.put(matMandiriGold,  ext([scaleR(ring, 1.02)], H - 0.8, H), fid);
        LMK.put(w1Green,         ext([scaleR(ring, 0.84)], H, H + 0.65), fid);
      });
      addDet('w1396568459', ({ r, fid, ring, scaleR }) => {
        const H = r.h;
        LMK.put(matAndesite,     ext([scaleR(ring, 1.0)], 0, H - 1.0), fid);
        for (let y = 3.2; y < H - 1; y += 3.2) LMK.put(matWhiteClean, ext([scaleR(ring, 1.018)], y, y + 0.95), fid);
        LMK.put(matMandiriGold,  ext([scaleR(ring, 1.022)], H - 1.0, H + 0.4), fid);
        LMK.put(w1Green,         ext([scaleR(ring, 0.78)], H + 0.4, H + 1.0), fid);
      });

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

        /* 3) ROK KURVA CEKUNG MELEBAR KE TIMUR (y = -0.6 -> 60 m, flare +22 m ke Neo Soho!) + 6 TERAS SKY-GARDEN HIJAU BERTINGKAT! */
        const nSteps = 12;
        for (let k = 0; k < nSteps; k++) {
          const y0 = -0.6 + (k / nSteps) * (hBase + 0.6);
          const y1 = -0.6 + ((k + 1) / nSteps) * (hBase + 0.6);
          const t = (k + 0.5) / nSteps;
          const flare = 22.5 * Math.pow(1 - t, 1.95);
          if (flare < 0.8) continue;
          const fSk = frame(xE + flare * 0.5, (zN + zS) * 0.5, 0);
          /* Kulit kaca biru di sisi Utara (-Z) meneruskan pola pixel, dan teras sky-garden cekung di sisi Timur (+X) & Selatan! */
          LMK.put(matSohoBladeGlass, box(fSk, 0, 0, y0, flare, y1 - y0 + 0.15, (zS - zN) - 0.8), fid);
          LMK.put(matCoolGrey,       box(fSk, 0, 0, y1 - 0.25, flare + 0.6, 0.35, (zS - zN) - 0.4), fid);
          if (k >= 1 && k % 2 === 1) {
            /* Teras taman hijau bertingkat di lekukan kurva menuju Neo Soho (persis foto siang!) */
            LMK.put(matLeafL, box(fSk, flare * 0.38, 1.5, y1 + 0.10, Math.min(flare * 0.48, 4.5), 0.95, (zS - zN) - 6.5), fid);
          }
        }
        /* Garis pita miring perak halus membingkai lengkung ski-slope di muka Utara (-Z, persis garis diagonal putih di foto siang Alex!) */
        for (let k = 0; k < 16; k++) {
          const t0 = k / 16, t1 = (k + 1) / 16;
          const y0 = t0 * hBase, y1 = t1 * hBase;
          const x0 = xE + 22.5 * Math.pow(1 - t0, 1.95), x1 = xE + 22.5 * Math.pow(1 - t1, 1.95);
          const segL = Math.hypot(x1 - x0, y1 - y0);
          const gRib = new THREE.BoxGeometry(segL + 0.35, 0.55, 1.2);
          gRib.rotateZ(Math.atan2(y1 - y0, x1 - x0));
          gRib.translate((x0 + x1) * 0.5, (y0 + y1) * 0.5, zN - 0.22);
          LMK.put(matWhiteClean, gRib, fid);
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

        /* 5) Complimentary Elements Lobi Bawah Utara (-Z): Pintu Kaca Lobi + Kanopi Putih + Apron Granit + Bollard */
        LMK.put(stoneLM,       box(fMain, 2.0, -(dMain * 0.5 + 3.5), -0.4, wMain + 10.0, 0.65, 7.5), fid);
        LMK.put(matDarkCharc,  box(fMain, 0,   -(dMain * 0.5 + 0.2), -0.3, 18.0, 5.4, 0.8), fid);
        LMK.put(matAplGlass,   box(fMain, 0,   -(dMain * 0.5 + 0.5),  0.1, 16.5, 4.8, 0.5), fid);
        LMK.put(matWhiteClean, box(fMain, 0,   -(dMain * 0.5 + 3.4),  5.2, 24.0, 0.65, 6.8), fid);
        for (const du of [-9, 0, 9]) LMK.put(matWhiteClean, cyl((xW + 2 + xE) * 0.5 + du, zN - 6.0, -0.3, 5.6, 0.30, 0.28, 8), fid);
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

      /* 6) PULLMAN JAKARTA CENTRAL PARK (w277662900, 25F 95 m — REDESIGN ARSITEKTUR KONTEMPORER, NOL FLOATING LOGO!):
            - Badan lengkung kaca slate-teal ber-mullion vertikal perunggu-grafit gelap & pita spandrel berirama + sky-lobby bawah
            - Parapet mahkota aman-cekung (hollowParapet) + dek atap zen-terrace, skylight, & penthouse chiller mekanikal (NOL atap polos kosong!)
            - Papan fascia "pullman" bertatakan plat logam gelap MENYATU RAPAT di parapet atas (y = 95.1 m, NOL melayang di atas atap!)
            + 3 MENARA CENTRAL PARK RESIDENCES (Amandine, Alaina, Adaline — putih-mint cerah dengan mahkota bingkai portal berlubang terbuka!) */
      addDet('w277662900', ({ r, fid, ring, cx, cz }) => {
        const H = r.h, y0 = r.mh || 35;
        const inCore = safeInset(ring, 0.55) || ring;
        const inLobby = safeInset(ring, 0.95) || inCore;
        const inRoof = safeInset(ring, 1.75) || inCore;
        const matPullPewter = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b3d42, roughness: 0.46, metalness: 0.38 }), 'pullPewt', { scale: 0.34, wetK: 0.20 });
        const matPullRoofDk = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x62666d, roughness: 0.78, metalness: 0.06 }), 'pullRfDk', { scale: 0.40, wetK: 0.24 });

        /* 1) Transisi Sky-Lobby di atas podium Central Park (y = 35 -> 42 m) */
        LMK.put(matPullPewter,  ext([ring], y0 - 0.2, y0 + 1.4), fid);
        LMK.put(matPullmanTeal, ext([inLobby], y0 + 1.2, y0 + 6.4), fid);
        LMK.put(w1Bronze,       ext([ring], y0 + 6.2, y0 + 7.3), fid);

        /* 2) Fasad Lengkung Utama Kaca Slate-Teal + Mullion Vertikal Perunggu-Grafit & Sabuk Lantai Berirama (y = 42 -> 92.8 m) */
        LMK.put(matPullmanTeal, ext([inCore], y0 + 7.0, H - 2.2), fid);
        for (let y = y0 + 10.6, fl = 1; y < H - 2.2; y += 3.6, fl++) {
          const isAccent = fl % 4 === 0;
          LMK.put(isAccent ? w1Bronze : matPullPewter, ext([ring], y, y + (isAccent ? 0.68 : 0.34)), fid);
        }
        /* Sirip vertikal perunggu-grafit halus mengikuti seluruh lengkung bumerang Pullman */
        for (const e of edges(ring, 4)) {
          const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
          let nx = e.n[0], nz = e.n[1];
          if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
          const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
          const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
          const nFin = Math.max(2, Math.floor(e.l / 3.8));
          for (let k = 0; k <= nFin; k++) {
            LMK.put(matPullPewter, box(fE, (k / nFin) * e.l, sOut * 0.14, y0 + 7.0, 0.28, H - y0 - 9.0, 0.42), fid);
          }
        }

        /* 3) Mahkota Parapet Aman-Cekung + Dek Atap Arsitektural Lengkap (Penthouse Chiller, Skylight, & Zen Sky-Terrace!) */
        LMK.put(matPullPewter, hollowParapet(ring, H - 2.4, H + 2.4, 0.0, 1.85), fid);
        LMK.put(w1Bronze,      hollowParapet(ring, H + 2.35, H + 2.95, 0.06, 1.95), fid);
        LMK.put(matPullRoofDk, ext([inRoof], H - 0.8, H - 0.1), fid);
        LMK.put(lbGlow,        hollowParapet(ring, H + 2.90, H + 3.12, 0.08, 0.24), fid);
        /* Penthouse mekanikal berlouver + 2 teras zen kayu & kebun atap sepanjang kurva bumerang */
        {
          const fRoof = frame(-4154.0, -586.5, 0.04);
          LMK.put(matPullPewter, box(fRoof, 0, 0, H - 0.1, 30.0, 3.8, 12.5), fid);
          LMK.put(matCoolGrey,   box(fRoof, 0, 0, H + 3.7, 28.0, 0.45, 10.8), fid);
          for (const du of [-9.0, 0, 9.0]) LMK.put(matDarkCharc, box(fRoof, du, 0, H + 4.05, 5.2, 1.25, 4.2), fid);
          /* Teras kayu Zen & skylight di sayap timur (-4118, -590) dan barat (-4190, -595) */
          const fE = frame(-4120.0, -589.5, -0.22), fW = frame(-4190.0, -596.0, 0.30);
          for (const fT of [fE, fW]) {
            LMK.put(woodLM,      box(fT, 0, 0, H - 0.08, 20.0, 0.26, 11.5), fid);
            LMK.put(w1SkyGlass,  box(fT, 0, 0, H + 0.18, 11.5, 0.95, 5.2), fid);
            LMK.put(matLeafL,    box(fT, 0, -4.6, H + 0.18, 17.5, 0.78, 1.6), fid);
            LMK.put(matLeafD,    box(fT, 0,  4.6, H + 0.18, 17.5, 0.78, 1.6), fid);
          }
        }

        /* 4) HURUF TERBUKA PUTIH "pullman / HOTELS" DI ATAS REL KACA-BAJA PARAPET ATAP (1:1 foto pullman_ext.jpg & pullman_drop.jpg — NOL kotak billboard gelap & NOL melayang!) */
        const matPullFascia = mkGlowSignMat(512, 128, 'pullmanOpenWordSign', (c, w, h) => {
          c.clearRect(0, 0, w, h);
          c.font = '700 76px "Helvetica Neue", Arial, sans-serif';
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillStyle = 'rgba(18,26,32,0.42)'; c.fillText('pullman', w * 0.5 + 3, h * 0.44 + 3);
          c.fillStyle = '#ffffff'; c.fillText('pullman', w * 0.5, h * 0.44);
          c.font = '600 22px "Helvetica Neue", Arial, sans-serif';
          c.fillStyle = '#dce6ec'; c.fillText('H O T E L S', w * 0.5, h * 0.84);
        }, 0.72, false);
        const mountPullSign = (px, pz, nx, nz) => {
          const angF = Math.atan2(-nx, nz);
          const fS = frame(px + nx * 0.22, pz + nz * 0.22, angF);
          /* Rel baja ramping & 4 tiang penopang menancap padat tepat di puncak parapet perunggu (y = H + 2.95 m -> nol melayang!) */
          LMK.put(matPullPewter, box(fS, 0, 0, H + 2.95, 14.8, 0.24, 0.26), fid);
          for (const du of [-5.8, -1.9, 1.9, 5.8]) LMK.put(matPullPewter, box(fS, du, 0, H + 2.95, 0.16, 2.05, 0.20), fid);
          const gP = new THREE.PlaneGeometry(15.2, 3.2);
          gP.rotateY(Math.atan2(nx, nz));
          gP.translate(px + nx * 0.44, H + 4.65, pz + nz * 0.44);
          const mP = new THREE.Mesh(gP, matPullFascia);
          mP.receiveShadow = true; mP.renderOrder = 2; mP.userData.staticFreeze = true; scene.add(mP);
        };
        /* Sisi Utara (-Z, menghadap Tribeca Park & GSA!) menempel persis di segmen rata [-4149.5,-605] -> [-4133,-605.5]! */
        mountPullSign(-4141.2, -605.35, -0.030, -0.9995);
        /* Sisi Selatan (+Z, menghadap Central Park Residences!) menempel persis di segmen rata [-4148,-566.5] -> [-4129.5,-568]! */
        mountPullSign(-4138.8, -567.15, 0.081, 0.9967);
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
        /* Logo "WESTMARK" di mahkota (FrontSide-only + papan backing solid rapat ke parapet menara utama -> nol melayang & nol mirror KRAMTSEW!) */
        const matWmLogo = mkGlowSignMat(512, 112, 'westmarkLogoSign', (c, w, h) => {
          c.clearRect(0, 0, w, h);
          c.fillStyle = 'rgba(255,255,255,0.92)'; c.fillRect(6, 10, w - 12, h - 20);
          c.fillStyle = '#1d324a'; c.font = '900 58px "Helvetica Neue", Arial, sans-serif';
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('WESTMARK', w * 0.5, h * 0.54);
        }, 0.52, false);
        const putWmSign = (du, dv, yMid, rotYExtra) => {
          const wS = 18.0, hS = 3.8, dS = 0.36;
          const isSide = Math.abs(Math.sin(rotYExtra)) > 0.5;
          LMK.put(matWhiteClean, box(fW, du, dv, yMid - hS * 0.5, isSide ? dS : wS, hS, isSide ? wS : dS), fid);
          const g = new THREE.PlaneGeometry(wS, hS);
          const rot = rotYExtra + fW.ry;
          g.rotateY(rot);
          const nx = Math.sin(rot), nz = Math.cos(rot);
          const [px, pz] = fW.P(du, dv);
          g.translate(px + nx * (dS * 0.5 + 0.04), yMid, pz + nz * (dS * 0.5 + 0.04));
          const mesh = new THREE.Mesh(g, matWmLogo);
          mesh.receiveShadow = true; mesh.renderOrder = 2; scene.add(mesh);
        };
        putWmSign(-9.5,  12.60, H + 0.7, 0);
        putWmSign(-9.5, -12.60, H + 0.7, Math.PI);
        putWmSign(-29.38, 0.0,  H + 0.7, -Math.PI * 0.5);
        /* Podium resor, dek kolam renang, & kanopi drop-off Jl. Tanjung Duren Timur di kaki Westmark Apartment */
        LMK.put(stoneLM,       box(fW, 4.0,  22.0, 0.08, 66.0, 0.24, 24.0), fid);
        LMK.put(woodLM,        box(fW, 12.0, 22.5, 0.30, 24.0, 0.22, 13.5), fid);
        LMK.put(w1Pool,        box(fW, 12.0, 22.5, 0.50, 17.5, 0.12,  8.0), fid);
        LMK.put(matWhiteClean, box(fW, -10.0, -16.8, 5.2, 18.0, 0.55, 8.8), fid);
        LMK.put(lbGlow,        box(fW, -10.0, -21.1, 5.1, 16.5, 0.16, 0.14), fid);
        for (const pu of [-17.5, -2.5]) LMK.put(matCoolGrey, cyl(...fW.P(pu, -20.2), 0.15, 5.05, 0.28, 0.24, 8), fid);
      });

      /* 7B) FIX GEDUNG PROSEDURAL NYASAR SELATAN TAMAN ANGGREK (w521154254) + PENGHIJAUAN & RUKO TANJUNG DUREN TIMUR / JL. ARJUNA UTARA! */
      addDet('w521154254', ({ fid, ring, f, o, scaleR }) => {
        /* Ganti kotak putih bertingkat 35 m ngaco di OSM dengan Paviliun Marketing Gallery & Komersial TAR rendah 11.5 m modern! */
        const H = 11.5;
        LMK.put(stoneLM,       ext([scaleR(ring, 1.01)], 0.0, 1.0), fid);
        LMK.put(w1SkyGlass,    ext([scaleR(ring, 0.96)], 1.0, H - 1.2), fid);
        LMK.put(w1Bronze,      ext([scaleR(ring, 0.99)], 5.2, 6.0), fid);
        LMK.put(w1Bronze,      ext([scaleR(ring, 1.02)], H - 1.2, H + 0.5), fid);
        LMK.put(matAndesite,   ext([scaleR(ring, 0.93)], H - 0.1, H + 0.62), fid);
        for (const e of edges(scaleR(ring, 0.98), 10)) {
          const nC = Math.max(3, Math.floor(e.l / 7.5));
          for (let k = 0; k <= nC; k++) LMK.put(w1Champ, box(e.fr, (k / nC) * e.l, -0.25, 1.0, 0.65, H - 2.0, 0.72), fid);
        }
        LMK.put(w1Bronze,      box(f, 0, -(o.W * 0.5 + 3.2), 4.8, 16.0, 0.50, 6.2), fid);
        LMK.put(lbGlow,        box(f, 0, -(o.W * 0.5 + 6.2), 4.7, 14.5, 0.14, 0.14), fid);
      });
      /* Kurasi deretan ruko komersial Tanjung Duren Timur sekitar Westmark & Gerbang Tol Tomang */
      for (const [rid, awnM] of [
        ['w500590681', spbuBlu], ['w500590682', spbuRed], ['w500590683', w1Bronze],
        ['w500590684', spbuBlu], ['w500590685', matTerra], ['w1453115266', w1Bronze], ['w521160140', spbuBlu],
      ]) {
        addDet(rid, ({ r, fid, ring, scaleR }) => {
          const H = Math.min(13.5, Math.max(9.5, r.h || 10.5));
          LMK.put(w1Champ,     ext([scaleR(ring, 1.015)], 0.0, H - 1.0), fid);
          LMK.put(w1SkyGlass,  ext([scaleR(ring, 1.022)], 0.8, 3.8), fid);
          LMK.put(awnM,        ext([scaleR(ring, 1.045)], 3.8, 4.45), fid);
          LMK.put(w1SkyGlass,  ext([scaleR(ring, 1.020)], 5.6, H - 2.0), fid);
          LMK.put(matAndesite, ext([scaleR(ring, 1.025)], H - 1.0, H + 0.45), fid);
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
        /* 1) Sabuk hijau & taman sekitar Westmark + bekas kavling kosong timur Mall Taman Anggrek (-3720..-3590, -520..-300) */
        for (let xi = 0, x = -3720; x <= -3595; x += 18, xi++) {
          for (let zi = 0, z = -515; z <= -325; z += 22, zi++) {
            if (x > -3775 && x < -3698 && z > -375 && z < -315) continue; // hindari badan & kolam Westmark
            const sp = taSp[(xi * 3 + zi * 5) % taSp.length];
            pushTaTree(x + (zi % 2) * 6, z + (xi % 2) * 5, sp);
            pushTaBush(x + 3.2, z + 2.4, xi * 0.5, sp === 13 ? [0.76, 0.60, 0.18] : [0.19, 0.53, 0.21]);
          }
        }
        /* 2) Perimeter Westmark, Marketing Gallery TAR, & Sabuk Hijau Utara Tol Jakarta-Tangerang / Jl. Arjuna Utara (-4160..-3760, -230..-30) */
        for (let i = 0, x = -4155; x <= -3765; x += 20, i++) {
          for (const zOff of [-218, -172, -102, -56]) {
            const sp = taSp[(i * 7 + Math.abs(zOff)) % taSp.length];
            pushTaTree(x + (zOff % 7), zOff, sp);
            if (i % 2 === 0) pushTaBush(x + 3.0, zOff + 2.5, i * 0.4, i % 6 === 0 ? [0.68, 0.25, 0.32] : [0.20, 0.54, 0.22]);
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

      /* 9) PT TELKOM INDONESIA S. PARMAN (w156926468) + MENARA TELEKOMUNIKASI MERAH-PUTIH 68 m (terlihat di kanan atas mandiri_midea.png!)
            & GEDUNG SUCOFINDO / KPP PRATAMA GROGOL (w156926497) */
      addDet('w156926468', ({ r, fid, ring, scaleR, cx, cz }) => {
        const H = r.h;
        LMK.put(matWhiteClean, ext([scaleR(ring, 1.0)], 0, H - 1.2), fid);
        for (let y = 3.6; y < H - 1.2; y += 3.8) LMK.put(w1SkyGlass, ext([scaleR(ring, 1.012)], y, y + 1.8), fid);
        LMK.put(spbuRed,       hollowParapet(ring, H - 1.4, H + 0.55, 0.20, 1.25), fid);
        LMK.put(matAndesite,   ext([safeInset(ring, 1.05)], H - 1.2, H - 0.35), fid);
        /* Menara telekomunikasi kisi merah-putih Telkom S. Parman (tinggi 68 m, tepat di sisi NW pekarangan Telkom!) */
        const tx0 = cx - 22, tz0 = cz - 14;
        for (let seg = 0; seg < 8; seg++) {
          const yA = seg * 8.2, rB = 3.6 - seg * 0.36, rT = 3.6 - (seg + 1) * 0.36;
          const mSeg = (seg % 2 === 0) ? spbuRed : matWhiteClean;
          for (const [dx, dz] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
            LMK.put(mSeg, cyl(tx0 + dx * rB * 0.6, tz0 + dz * rB * 0.6, yA, 8.3, 0.24, 0.28, 6), fid);
          }
          LMK.put(mSeg, box(frame(tx0, tz0, 0), 0, 0, yA + 4.0, rB * 1.4, 0.35, rB * 1.4), fid);
        }
        LMK.put(matWhiteClean, cyl(tx0, tz0, 65.6, 6.5, 0.12, 0.25, 6), fid);
        const matTelLogo = mkGlowSignMat(512, 128, 'telkomSparmanSign', (c, w, h) => {
          c.clearRect(0, 0, w, h);
          c.fillStyle = '#d92228'; c.fillRect(0, 12, w, h - 24);
          c.fillStyle = '#ffffff'; c.font = '800 54px "Helvetica Neue", Arial, sans-serif';
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('Telkom Indonesia', w * 0.5, h * 0.52);
        }, 0.55);
        const tEs = edges(ring, 20).sort((a, b) => b.l - a.l);
        if (tEs[0]) placeSignOnEdge(tEs[0], cx, cz, H - 0.4, 18.0, 4.2, matTelLogo, 0.9);
      });
      addDet('w156926497', ({ r, fid, ring, scaleR, cx, cz }) => {
        const H = r.h;
        LMK.put(matWhiteClean, ext([scaleR(ring, 1.0)], 0, H - 1.0), fid);
        for (let y = 3.4; y < H - 1.5; y += 3.6) LMK.put(matCyanGlass, ext([scaleR(ring, 1.012)], y, y + 1.8), fid);
        LMK.put(spbuBlu,       hollowParapet(ring, H - 1.4, H + 0.65, 0.20, 1.25), fid);
        LMK.put(matAndesite,   ext([safeInset(ring, 1.05)], H - 1.2, H - 0.30), fid);
        const matSucLogo = mkGlowSignMat(512, 112, 'sucofindoSign', (c, w, h) => {
          c.clearRect(0, 0, w, h);
          c.fillStyle = '#10499c'; c.fillRect(0, 8, w, h - 16);
          c.fillStyle = '#ffffff'; c.font = '800 54px "Helvetica Neue", Arial, sans-serif';
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('SUCOFINDO', w * 0.5, h * 0.54);
        }, 0.55);
        const sEs = edges(ring, 20).sort((a, b) => b.l - a.l);
        if (sEs[0]) placeSignOnEdge(sEs[0], cx, cz, H - 0.3, 18.0, 4.0, matSucLogo, 0.9);
      });
      /* SELURUH 8 Menara Kondominium Mall Taman Anggrek (Vanda, Kirchara, Miltonia, Potinara, Laelia, Disa, Anselia, Cattleya — naik dari podium y=28m):
         Arsitektur khas batu kapur krem-champagne berpilaster vertikal + kaca hunian gelap menyala hangat malam + mahkota mekanikal bertingkat 2 + penangkal petir (1:1 foto senja MTA!) */
      const matMtaTowerGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1d232b, roughness: 0.14, metalness: 0.18, ...w1PO }), 'mtaTowGlass', { floorH: 3.2, bayW: 2.4, envBoost: 1.35, nightLit: 1.35 });
      for (const tid of ['w368051202','w368051203','w368051204','w368051205','w368051206','w368051207','w368051210','w368051215']) addDet(tid, ({ r, fid, ring, scaleR, cx, cz }) => {
        const H = r.h, y0 = 28.0;
        LMK.put(matMtaTowerGlass, ext([scaleR(ring, 1.008)], y0, H - 1.5), fid);
        /* Pita lantai batu krem rapat tiap 2 lantai + pilaster vertikal struktural tegas (persis karakter fasad bergrid batu krem-kaca gelap MTA!) */
        for (let y = y0 + 3.2; y < H - 2.0; y += 6.4) LMK.put(w1Champ, ext([scaleR(ring, 1.022)], y, y + 0.92), fid);
        for (const e of edges(ring, 5)) {
          const nR = Math.max(2, Math.floor(e.l / 5.4));
          for (let k = 0; k <= nR; k++) LMK.put(w1Champ, box(e.fr, (k / nR) * e.l, -0.34, y0, 0.56, H - y0 + 1.0, 0.52), fid);
        }
        /* Mahkota klasik 2 tingkat: kornis krem lebar -> sabuk kisi gelap mekanikal -> topi atas krem -> 2 jarum penangkal petir */
        LMK.put(w1Champ,       ext([scaleR(ring, 1.036)], H - 1.5, H + 1.8), fid);
        LMK.put(matAndesite,   ext([scaleR(ring, 0.86)],  H + 1.8, H + 5.8), fid);
        LMK.put(w1Champ,       ext([scaleR(ring, 0.90)],  H + 5.8, H + 7.4), fid);
        LMK.put(matWhiteClean, ext([scaleR(ring, 0.62)],  H + 7.4, H + 9.2), fid);
        LMK.put(matAndesite,   cyl(cx - 4.5, cz, H + 9.2, 7.5, 0.08, 0.14, 6), fid);
        LMK.put(matAndesite,   cyl(cx + 4.5, cz, H + 9.2, 6.2, 0.08, 0.14, 6), fid);
      });
      /* 6 Menara Taman Anggrek Residences (Fragrant, Azalea, Calypso, Beech, Daffodil, Espiritu — naik dari podium resor y=14m):
         fasad kaca reflektif + sirip vertikal krem-putih ramping + mahkota bingkai atas persis foto asli! */
      for (const tid of ['w521157070','w521157071','w521157072','w521157073','w521157074','w785807799']) addDet(tid, ({ r, fid, ring, scaleR }) => {
        const H = r.h, y0 = r.mh || 14;
        LMK.put(matCyanGlass, ext([scaleR(ring, 1.012)], y0, H - 1.0), fid);
        for (let y = y0 + 12; y < H - 8; y += 18) LMK.put(matWhiteClean, ext([scaleR(ring, 1.028)], y, y + 0.85), fid);
        for (const e of edges(ring, 5)) {
          const nF = Math.max(3, Math.floor(e.l / 4.6));
          for (let k = 0; k <= nF; k++) LMK.put(matWhiteClean, box(e.fr, (k / nF) * e.l, -0.32, y0, 0.30, H - y0 + 2.0, 0.44), fid);
        }
        LMK.put(matWhiteClean, ext([scaleR(ring, 1.036)], H - 1.0, H + 2.4), fid);
        LMK.put(matCyanGlass, ext([scaleR(ring, 0.86)], H + 2.4, H + 6.2), fid);
        for (const e of edges(scaleR(ring, 0.88), 5)) LMK.put(lbGlow, box(e.fr, e.l * 0.5, -0.22, H + 5.8, e.l * 0.85, 0.38, 0.3), fid);
      });
      /* Hublife Taman Anggrek (w1098147938) + PODIUM RESOR TENGAH TAMAN ANGGREK RESIDENCES (1:1 foto satelit & foto kolam/clubhouse/Hublife!):
         - Podium penuh y=14m di tengah 6 menara (bukan lapangan parkir kosong!)
         - Kolam renang resor biru-toska mozaik bunga besar + pergola kayu + taman petak rumput
         - Clubhouse kaca heksagonal melengkung di tepi barat kolam
         - 2 lapangan tenis di sisi utara podium + skybridge tabung ke Mall Taman Anggrek
         - Fasad kaca melengkung depan Hublife + logo biru ikonik "hub" + kanopi putih & bukit rumput depan! */
      addDet('w1098147938', ({ r, fid, ring, scaleR }) => {
        const H = 14.0;
        LMK.put(w1SkyGlass, ext([scaleR(ring, 1.012)], 1.2, H - 0.8), fid);
        for (let y = 4.6; y < H; y += 4.5) LMK.put(matWhiteClean, ext([scaleR(ring, 1.026)], y, y + 0.65), fid);
        LMK.put(w1Champ, ext([scaleR(ring, 1.034)], H - 0.8, H + 0.6), fid);

        /* 1) Podium Resor Penuh di Tengah 6 Menara TAR (y = 0 -> 14.0m) + parapet krem sekeliling */
        const podRing = orient([[
          [-4046, -396], [-3968, -406], [-3920, -352],
          [-3932, -280], [-4008, -265], [-4056, -298],
        ]])[0];
        LMK.put(w1Champ, ext([podRing], 0, H - 0.4), fid);
        LMK.put(matWhiteClean, ext([podRing], H - 0.4, H + 0.28), fid);
        const fPod = frame(-3988, -335, -0.22);
        /* Pelataran batu travertine + petak taman rumput geometris & jalur setapak (persis foto atas kolam!) */
        LMK.put(matAndesite, box(fPod, 0, 0, H + 0.26, 88, 0.14, 82), fid);
        for (const [lu, lv, lw, ld] of [[-22, 18, 20, 15], [20, 18, 18, 16], [22, -14, 20, 16], [-20, -22, 16, 14], [0, 26, 18, 12]]) {
          LMK.put(w1Green, box(fPod, lu, lv, H + 0.38, lw, 0.16, ld), fid);
        }

        /* 2) Kolam Renang Resor Mozaik Bunga Biru-Toska Besar (persis foto top-down kolam renang TAR!) + Kids Pool + Cabana + Pergola + Palem Resor */
        const matTarPool = mkCanvasPBR(256, 512, 'tarPoolMosaic', (c, w, h) => {
          const grd = c.createLinearGradient(0, 0, w, h);
          grd.addColorStop(0, '#38c8e2'); grd.addColorStop(0.5, '#1ea8cc'); grd.addColorStop(1, '#2cc0dc');
          c.fillStyle = grd; c.fillRect(0, 0, w, h);
          /* Pola mozaik kelopak bunga biru-putih ikonik kolam Taman Anggrek Residences */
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
        /* Bibir dek kolam putih + kids pool sebelah selatan + paviliun cabana gelap tepi kolam + 6 pergola taman */
        LMK.put(matWhiteClean, box(fPod, -4, -2, H + 0.36, 18.8, 0.08, 46.2), fid);
        LMK.put(matCyanGlass,  box(fPod, 9.5, 12, H + 0.40, 8.5, 0.08, 12.5), fid);
        LMK.put(matAndesite,   box(fPod, -13.5, -2, H + 0.40, 4.2, 3.2, 14.5), fid); // cabana tepi kolam
        for (const [pu, pv] of [[14, -4], [14, -18], [16, 14], [-18, 14], [-18, -16], [4, 24]]) {
          LMK.put(w1Champ, box(fPod, pu, pv, H + 0.40, 6.2, 0.18, 4.8), fid);
          LMK.put(matAndesite, box(fPod, pu, pv, H + 3.05, 6.4, 0.24, 5.0), fid);
          for (const sx of [-2.8, 2.8]) for (const sz of [-2.1, 2.1]) LMK.put(matAndesite, box(fPod, pu + sx, pv + sz, H + 0.46, 0.24, 2.6, 0.24), fid);
        }
        /* Rimbunan pohon palem & taman tropis di atas dek kolam y=14.4m (persis foto atas kolam renang TAR!) */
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

        /* 3) Iconic Curved Hexagonal Glass Clubhouse di Sisi Barat Kolam (persis foto satelit & foto clubhouse!) */
        {
          const [chX, chZ] = fPod.P(-26, -4), yCH = H + 0.40;
          LMK.put(w1Champ,      cyl(chX, chZ, yCH, 7.8, 12.5, 13.2, 16), fid);
          LMK.put(w1SkyGlass,   cyl(chX, chZ, yCH + 1.2, 5.8, 13.38, 13.38, 16), fid);
          LMK.put(matWhiteClean,cyl(chX, chZ, yCH + 7.8, 0.68, 13.8, 13.8, 16), fid);
          /* Sayap galeri kaca melengkung + skylight heksagonal ikonik di atap clubhouse */
          LMK.put(w1SkyGlass,   box(fPod, -24, 9, yCH + 0.5, 11.5, 6.2, 8.2), fid);
          LMK.put(w1Champ,      box(fPod, -24, 9, yCH + 6.7, 12.2, 0.7, 8.8), fid);
          LMK.put(matCyanGlass, cyl(chX, chZ, yCH + 8.48, 1.4, 6.8, 7.6, 6), fid);
          LMK.put(matWhiteClean,cyl(chX, chZ, yCH + 8.48, 0.38, 7.9, 7.9, 6), fid);
        }

        /* 4) 2 Lapangan Tenis Kembar di Sisi Utara Podium (persis puncak foto satelit Google Maps!) */
        {
          const fTen = frame(-4006, -422, 0.12);
          LMK.put(w1Green, box(fTen, 0, 0, 0.22, 34, 0.16, 26), -1);
          for (const du of [-8.2, 8.2]) {
            LMK.put(spbuBlu, box(fTen, du, 0, 0.38, 12.2, 0.05, 22.0), -1);
            LMK.put(matWhiteClean, box(fTen, du, 0, 0.44, 11.4, 0.03, 0.18), -1);
          }
        }

        /* 5) Fasad Kaca Melengkung Depan Hublife + Kanopi Putih + LOGO BIRU IKONIK "hub" + Bukit Rumput Depan (1:1 foto Street View Hublife!) */
        {
          /* Tepat di tonjolan lengkung timur Hublife menghadap Jl. Tanjung Duren Timur 2 (angH=-1.08 -> +v ke ESE!) */
          const [hx, hz] = [-3874.0, -348.0], angH = -1.08;
          const fHub = frame(hx, hz, angH);
          /* Bukit rumput hijau landai di depan pintu masuk utama Hublife + 5 palem hias berjajar */
          LMK.put(w1Green, box(fHub, 0, 20.5, 0.18, 44, 1.55, 11.5), fid);
          for (const du of [-14, -7, 0, 7, 14]) {
            const [px, pz] = fHub.P(du, 21.0);
            LMK.put(matAndesite, cyl(px, pz, 1.65, 5.4, 0.16, 0.24, 6), fid);
            const gPm = new THREE.IcosahedronGeometry(2.1, 1); gPm.scale(1.2, 0.55, 1.2); gPm.translate(px, 7.1, pz);
            LMK.put(matLeafL, gPm, fid);
          }
          /* Drum kaca curtain-wall melengkung Hublife + kisi louver putih sisi kiri + kanopi pintu masuk putih melengkung */
          LMK.put(w1SkyGlass,    cyl(hx, hz, 0.2, 16.0, 15.4, 15.6, 28), fid);
          LMK.put(matWhiteClean, cyl(hx, hz, 4.6, 0.62, 18.2, 17.8, 28), fid); // kanopi putih lebar
          LMK.put(w1Champ,       cyl(hx, hz, 16.0, 1.25, 16.0, 16.0, 28), fid);
          LMK.put(matWhiteClean, box(fHub, -16.2, 4.5, 0.2, 14.5, 12.8, 7.2), fid); // sayap kiri ber-louver vertikal
          for (let lu = -22; lu <= -10; lu += 1.6) {
            LMK.put(matAndesite, box(fHub, lu, 8.2, 2.2, 0.26, 10.6, 0.65), fid);
          }
          /* Papan Logo Ikonik Biru Cobalt "hub" (6.8m x 6.8m, menyala halus malam, menghadap langsung ke jalan Jl. Tanjung Duren Timur 2!) */
          const matHubLogo = mkCanvasPBR(256, 256, 'hublifeLogoSign', (c, w, h) => {
            c.clearRect(0, 0, w, h);
            c.fillStyle = '#2678e8';
            c.beginPath();
            c.roundRect(14, 20, w - 28, h - 56, 44);
            c.fill();
            c.beginPath(); c.moveTo(w * 0.35, h - 38); c.lineTo(w * 0.50, h - 8); c.lineTo(w * 0.65, h - 38); c.closePath(); c.fill();
            c.fillStyle = '#ffffff';
            c.font = '800 98px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillText('hub', w * 0.5, h * 0.45);
          }, { alphaTest: 0.35, double: true, roughness: 0.26, metalness: 0.08, emissive: 0x3b86f2, emissiveIntensity: 0.38 });
          const gLogo = new THREE.PlaneGeometry(6.8, 6.8);
          gLogo.rotateY(fHub.ry);
          const [lx, lz] = fHub.P(0, 15.95);
          gLogo.translate(lx, 11.4, lz);
          const mLogo = new THREE.Mesh(gLogo, matHubLogo);
          mLogo.castShadow = false; mLogo.receiveShadow = false;
          scene.add(mLogo);
        }

        /* 6) Skybridge Tabung Kaca-Aluminium dari TAR ke Mall Taman Anggrek (persis kanan atas foto satelit!) */
        {
          const fSky = frame(-3922, -424, Math.atan2(-62, 18));
          LMK.put(matWhiteClean, box(fSky, 0, 0, 16.5, 64, 4.2, 6.4), fid);
          LMK.put(w1SkyGlass,    box(fSky, 0, 0, 17.1, 63, 2.8, 6.7), fid);
        }
      });
      /* ===== CENTRAL PARK MALL (w277664694) + CENTRAL PARK 2 (w463407970) + LAGUNA ROTUNDA + ECO SKYWALK + TRIBECA PARK (1:1 FOTO ASLI!) ===== */
      window.__WEST_VTRONS = [];

  Object.assign(ctx, {
    matAplGlass, matCoolGrey, matCourtBlue, matCourtGreen, matDarkCharc, matPullmanTeal, matSohoBladeGlass, matSohoVioletLed, mkGlowSignMat, placeSignOnEdge
  });
}
