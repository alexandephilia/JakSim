import * as THREE from 'three';

export function initCentralPark(ctx) {
  const { frame, hollowParapet, offR, safeInset } = ctx.LK;
  const {
    LMK, WORLD_ANCHORS, addDet, archGlassPBR, archSolidPBR, areaR, box, centroid, cyl, edges, ext, getB, lbGlow, matAndesite, matAplGlass, matCoolGrey, matCyanGlass, matDarkCharc, matLeafD, matLeafL, matPullmanTeal, matSohoBladeGlass, matSohoVioletLed, matTerra, matWhiteClean, mkCanvasPBR, mkGlowSignMat, patch, rep, scene, spbuBlu, spbuRed, spbuYel, stoneLM, toXZ, w1Bronze, w1Champ, w1Green, w1PO, w1Pool, w1SkyGlass, woodLM
  } = ctx;
{ const cp = getB('w277664694'), ns = getB('w463407970');
        /* Material khas Central Park & Central Park 2 (terkupling penuh Matahari/Bulan/Malam!) */
        const matCpEmerald = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x168a48, roughness: 0.34, metalness: 0.14 }), 'cpEmer', { scale: 0.42, wetK: 0.18 });
        const matEcoTerra  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb96c5e, roughness: 0.56, metalness: 0.24 }), 'ecoTer', { scale: 0.36, wetK: 0.22 });
        const matCp2Slate  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4b4f56, roughness: 0.72, metalness: 0.08 }), 'cp2Slt', { scale: 0.32, wetK: 0.24 });
        const matCp2Silver = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xbec4ca, roughness: 0.46, metalness: 0.14 }), 'cp2Slv', { scale: 0.34, wetK: 0.22 });

        /* Helper papan tulisan 3D "Central Park" & "Central Park 2" hijau zamrud (pakai mkGlowSignMat — NOL bug shader ANGLE Metal, siang tegas & malam berpendar lembut!) */
        const mkCpSignMat = (txt, key) => mkGlowSignMat(1024, 224, key, (c, w, h) => {
          c.clearRect(0, 0, w, h);
          c.font = '700 122px Georgia, "Times New Roman", serif';
          c.textAlign = 'center'; c.textBaseline = 'middle';
          /* Ekstrusi bayangan 3D huruf berdiri bebas */
          for (let d = 7; d >= 2; d--) {
            c.fillStyle = d > 4 ? '#082c17' : '#0f542c';
            c.fillText(txt, w * 0.5 + d, h * 0.54 + d * 0.85);
          }
          c.fillStyle = '#1b9c52';
          c.fillText(txt, w * 0.5, h * 0.54);
          c.strokeStyle = '#dff9ea'; c.lineWidth = 3.2;
          c.strokeText(txt, w * 0.5, h * 0.54);
        }, 0.62);
        const mkCpSignBackMat = (txt, key) => mkGlowSignMat(1024, 224, key, (c, w, h) => {
          c.clearRect(0, 0, w, h);
          c.font = '700 122px Georgia, "Times New Roman", serif';
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillStyle = '#0d4d28';
          c.fillText(txt, w * 0.5, h * 0.54);
        }, 0.20);
        const matCp1Sign     = mkCpSignMat('Central Park', 'cp1SignTxt');
        const matCp1SignBack = mkCpSignBackMat('Central Park', 'cp1SignBackTxt');
        const matCp2Sign     = mkCpSignMat('Central Park 2', 'cp2SignTxt');

        /* 1) CENTRAL PARK MALL (w277664694) — REDESIGN ARSITEKTURAL 1:1 FOTO JALAN & UDARA ALEX!
              - Potong tonjolan Laguna Rotunda (ring[55..67], z < -801) keluar dari ekstrusi mal 35 m agar Rotunda 100% BEBAS (tidak terkubur!)
              - Sayap utama melengkung berteras 3 tingkat + dinding sirip vertikal putih rapat + dinding billboard perak cekung SOGO / ACE / informa / H&M menghadap Tribeca Park
              - Sayap SE samping APL Tower (menghadap NE Jl. S. Parman): PODOMORO UNIVERSITY + Menara Tenant TRANSMART / CGV / GRAMEDIA / ACE
              - LAGUNA CONICAL ROTUNDA (-4006, -823) menghadap NE (Jl. S. Parman): dinding sirip setengah-kerucut batu miring tajam (puncak 50.5 m) memeluk mangkuk atap gelap bundar (26 m) + drum kaca atrium miring + emblem bunga CP + huruf 3D hijau zamrud "Central Park" + kanopi cincin drop-off kaca-putih + pohon palem raja + pylon tenant + Art-Totem + pagar bougainvillea! */
        if (cp) {
          const { r, fid, ring } = cp, H = r.h;
          /* Potong semenanjung Laguna Rotunda (z < -801, x in [-4045..-3960]) supaya ekstrusi 35 m badan mal TIDAK mengubur Rotunda! */
          const mainRing = ring.filter(p => !(p[0] > -4045 && p[0] < -3960 && p[1] < -801));
          const mc = centroid(mainRing);
          const scaleM = (rg, s) => {
            if (Math.abs(s - 1) <= 0.075) {
              const avgR = Math.min(26, Math.max(10, Math.sqrt(Math.abs(areaR(rg))) * 0.52));
              return offR(rg, (s - 1) * avgR);
            }
            return rg.map(p => [mc[0] + (p[0] - mc[0]) * s, mc[1] + (p[1] - mc[1]) * s]);
          };
          const addCpSign3D = (x, y, z, w, h, ry, addStruts = true) => {
            const nx = Math.sin(ry), nz = Math.cos(ry);
            const gF = new THREE.PlaneGeometry(w, h);
            gF.rotateY(ry); gF.translate(x, y, z);
            const mF = new THREE.Mesh(gF, matCp1Sign); mF.receiveShadow = true; mF.renderOrder = 3; scene.add(mF);
            const gB = new THREE.PlaneGeometry(w, h);
            gB.rotateY(ry); gB.translate(x - nx * 0.42, y, z - nz * 0.42);
            const mB = new THREE.Mesh(gB, matCp1SignBack); mB.receiveShadow = true; mB.renderOrder = 2; scene.add(mB);
            if (addStruts) {
              const fSt = frame(x - nx * 0.22, z - nz * 0.22, -ry);
              for (const du of [-w * 0.36, -w * 0.12, w * 0.12, w * 0.36]) {
                LMK.put(matDarkCharc, box(fSt, du, 0, y - h * 0.56, 0.24, h * 0.32, 0.28), fid);
              }
            }
          };

          /* Badan utama mal (mainRing bersih tanpa Laguna): tertanam solid ke -0.5 m -> kaca ritel -> 3 teras putih bertingkat -> dinding sirip vertikal putih rapat! */
          LMK.put(matAndesite,    ext([scaleM(mainRing, 1.005)], -0.5, 4.8), fid);
          LMK.put(matAplGlass,    ext([scaleM(mainRing, 0.998)],  4.8, 15.8), fid);
          LMK.put(matWhiteClean,  ext([scaleM(mainRing, 1.012)],  9.8, 11.0), fid);
          LMK.put(matWhiteClean,  ext([scaleM(mainRing, 1.016)], 15.2, 16.5), fid);
          LMK.put(w1SkyGlass,     ext([scaleM(mainRing, 0.994)], 16.5, H - 1.2), fid);
          for (let y = 21.0; y < H - 1.5; y += 4.6) LMK.put(matWhiteClean, ext([scaleM(mainRing, 1.006)], y, y + 0.55), fid);
          LMK.put(matWhiteClean,  ext([scaleM(mainRing, 1.014)], H - 1.2, H + 1.2), fid);
          LMK.put(matPullmanTeal, ext([scaleM(mainRing, 1.016)], H + 1.2, H + 2.4), fid); // pita atap biru-teal khas Central Park!
          /* Sirip vertikal putih rapat tiap 2.6 m di badan mal atas (skip sisi sambungan Laguna agar mulus!) */
          for (const e of edges(mainRing, 7)) {
            const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
            if (mx > -4042 && mx < -3990 && mz < -788) continue;
            const nF = Math.max(4, Math.floor(e.l / 2.6));
            for (let k = 0; k <= nF; k++) LMK.put(matWhiteClean, box(e.fr, (k / nF) * e.l, -0.32, 16.2, 0.36, H - 16.0, 0.68), fid);
          }
          /* Dek atap arsitektural rapi 1:1 foto satelit Google Maps Alex:
             1) 3 blok atap krem-beige bertingkat Ballroom / CGV / Skylight sepanjang Jl. Podomoro Avenue
             2) 2 kolam renang resort biru-toska Central Park Residences + sundeck + pohon di antara Adaline, Amandine, & Alaina! */
          LMK.put(matDarkCharc,  ext([scaleM(mainRing, 0.96)], H + 1.2, H + 1.6), fid);
          LMK.put(matWhiteClean, ext([scaleM(mainRing, 0.56)], H + 1.6, H + 2.3), fid);
          LMK.put(matAplGlass,   ext([scaleM(mainRing, 0.32)], H + 2.3, H + 5.2), fid);
          /* 3 volume atap krem-beige bertingkat CGV / Ballroom sejajar Jl. Podomoro Avenue (persis sisi kanan foto satelit Alex!) */
          {
            const fAve = frame(-3992, -622, -0.92);
            LMK.put(w1Champ,       box(fAve, -42, 0, H + 1.6, 46, 5.8, 30), fid);
            LMK.put(matWhiteClean, box(fAve, -42, 0, H + 7.4, 47, 0.7, 31), fid);
            LMK.put(w1Champ,       box(fAve,   8, 0, H + 1.6, 48, 7.6, 32), fid);
            LMK.put(matWhiteClean, box(fAve,   8, 0, H + 9.2, 49, 0.75, 33), fid);
            LMK.put(w1Champ,       box(fAve,  54, 0, H + 1.6, 36, 5.4, 28), fid);
            LMK.put(matWhiteClean, box(fAve,  54, 0, H + 7.0, 37, 0.65, 29), fid);
            /* Deretan pohon & lampu jalan di koridor Jl. Podomoro Avenue (antara Central Park & Mall Taman Anggrek) */
            for (let k = -5; k <= 5; k++) {
              const [ax, az] = fAve.P(k * 16.5, 24.5);
              LMK.put(matAndesite, cyl(ax, az, -0.2, 4.4, 0.24, 0.18, 6), -1);
              const gTr = new THREE.IcosahedronGeometry(2.6, 1); gTr.scale(1.15, 0.72, 1.15); gTr.translate(ax, 5.2, az);
              LMK.put((k & 1) ? matLeafL : matLeafD, gTr, -1);
            }
          }
          /* 2 Kolam Renang Resort Biru-Toska Central Park Residences + Sundeck & Pohon Tropis di atas podium belakang (y = 36.6 m, persis foto satelit!) */
          for (const [px, pz, pang] of [[-4186.0, -549.0, 0.28], [-4122.0, -544.0, -0.10]]) {
            const fCpP = frame(px, pz, pang);
            LMK.put(stoneLM,       box(fCpP, 0, 0, H + 1.5, 28.0, 0.45, 16.0), fid);
            LMK.put(matWhiteClean, box(fCpP, 0, 0, H + 1.8, 22.0, 0.32, 11.0), fid);
            LMK.put(matCyanGlass,  box(fCpP, 0, 0, H + 1.9, 20.4, 0.28,  9.4), fid);
            for (const du of [-12, 12]) {
              const [tx, tz] = fCpP.P(du, 5.5);
              const gPt = new THREE.IcosahedronGeometry(2.2, 1); gPt.scale(1.2, 0.65, 1.1); gPt.translate(tx, H + 3.4, tz);
              LMK.put(matLeafL, gPt, fid);
            }
          }

          /* SAYAP BELAKANG CENTRAL PARK SEBELAH MADISON PARK: PODOMORO UNIVERSITY CAMPUS WING + DROP-OFF + RUKO SELATAN (1:1 PIN MERAH GOOGLE MAPS ALEX!):
             - Fasad kampus batu krem & kaca tirai + kanopi masuk melengkung + pintu kaca + logo resmi "P PODOMORO UNIVERSITY" menghadap Selatan (+Z) tepat di pin merah!
             - Deretan Ruko / Annex Modern 4 lantai beratap gelap di seberang jalan akses selatan (-4204, -502, persis bangunan memanjang tepat di bawah pin merah satelit!) */
          {
            const fPuRear = frame(-4192.0, -531.0, 0.06);
            /* Fasad sayap akademik Podomoro University menghadap Selatan (+Z, ry = 0) tepat di belakang Adaline/Amandine & sebelah Madison Park! */
            LMK.put(matAndesite,   box(fPuRear, 0,  1.2, -0.5, 58.0, 5.4, 6.2), fid);
            LMK.put(matAplGlass,   box(fPuRear, 0,  4.4,  0.2, 46.0, 4.6, 0.6), fid); // lobi kaca kampus + pintu masuk!
            LMK.put(w1Champ,       box(fPuRear, 0,  1.2,  4.8, 56.0, 22.0, 5.8), fid);
            LMK.put(matWhiteClean, box(fPuRear, 0,  1.2, 26.8, 57.0, 1.1, 6.4), fid);
            for (let k = -10; k <= 10; k++) LMK.put(matDarkCharc, box(fPuRear, k * 2.5, 4.3, 17.5, 0.34, 9.2, 0.55), fid);
            /* Kanopi drop-off masuk Podomoro University + GC Outlet Mall */
            LMK.put(matWhiteClean, box(fPuRear, 0, 7.2, 5.0, 26.0, 0.62, 6.4), fid);
            LMK.put(lbGlow,        box(fPuRear, 0, 7.0, 4.9, 20.0, 0.10, 0.4), fid);
            for (const du of [-11, 0, 11]) LMK.put(matWhiteClean, cyl(...fPuRear.P(du, 9.6), -0.3, 5.3, 0.32, 0.28, 8), fid);
            const matPuRearLogo = mkGlowSignMat(512, 160, 'podomoroUnivRear', (c, w, h) => {
              c.clearRect(0, 0, w, h);
              c.fillStyle = '#25324a'; c.beginPath(); c.roundRect(14, 24, 78, 104, 12); c.fill();
              c.fillStyle = '#e8e2d2'; c.font = '700 72px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
              c.fillText('P', 53, 78);
              c.fillStyle = '#1f2d47'; c.font = '800 50px Georgia, serif'; c.textAlign = 'left';
              c.fillText('PODOMORO', 108, 62);
              c.font = '600 34px Georgia, serif'; c.fillText('U N I V E R S I T Y', 110, 110);
            }, 0.52);
            const gPuR = new THREE.PlaneGeometry(26.0, 8.0);
            gPuR.rotateY(-0.06); const [prx, prz] = fPuRear.P(0, 4.7);
            gPuR.translate(prx, 12.2, prz); scene.add(new THREE.Mesh(gPuR, matPuRearLogo));
            /* Bangunan Ruko / Annex Komersial Memanjang beratap gelap tepat di bawah pin merah Podomoro University (-4204, -502, 80m x 14m, bebas dari rumah z > -484!) */
            const fRukoS = frame(-4204.0, -502.5, 0.24);
            LMK.put(matAndesite,   box(fRukoS, 0, 0, -0.4, 78.0, 4.6, 13.5), -1);
            LMK.put(matAplGlass,   box(fRukoS, 0, -6.9, 0.1, 72.0, 3.8, 0.5), -1); // etalase kaca menghadap utara ke jalan Podomoro!
            LMK.put(matWhiteClean, box(fRukoS, 0, -7.8, 4.1, 76.0, 0.45, 2.4), -1); // kanopi trotoar menerus
            LMK.put(w1Champ,       box(fRukoS, 0, 0,  4.2, 77.6, 9.6, 13.2), -1);
            for (let y = 7.2; y <= 10.6; y += 3.2) LMK.put(w1SkyGlass, box(fRukoS, 0, 0, y, 78.2, 1.5, 13.6), -1);
            for (let k = -8; k <= 8; k++) LMK.put(matWhiteClean, box(fRukoS, k * 4.5, 0, 4.2, 0.42, 9.6, 13.8), -1);
            LMK.put(matDarkCharc,  box(fRukoS, 0, 0, 13.8, 78.6, 1.2, 14.0), -1); // atap mansard gelap persis foto satelit!
            for (let k = -6; k <= 6; k++) LMK.put(matCp2Silver, box(fRukoS, k * 5.6, 0, 15.0, 3.2, 0.9, 5.2), -1); // 13 bay skylight/AC atap rapi!
          }

          /* Sayap Lengkung Dalam Menghadap Tribeca Park (persis tampak udara foto Alex!):
             - Dinding billboard matte-perak cekung raksasa SOGO / ACE / informa / H&M (y = 17.5 -> 34.5 m)
             - 3 teras promenade putih bertingkat menjorok ke Tribeca + tulisan hijau "Central Park" di bibir kanopi bawah! */
          {
            const fTrib = frame(-4076, -626, 0.36);
            const ryTrib = Math.atan2(-0.36, -0.93); // menghadap NNW langsung ke Tribeca Park & Jl. S. Parman!
            LMK.put(matCp2Silver,  box(fTrib, 0, -2.5, 16.8, 52.0, 18.2, 6.0), fid);
            LMK.put(matWhiteClean, box(fTrib, 0, -3.5, 16.5, 53.5, 0.85, 7.6), fid);
            LMK.put(matWhiteClean, box(fTrib, 0, -4.5, 11.2, 58.0, 0.95, 10.5), fid);
            LMK.put(matWhiteClean, box(fTrib, 0, -6.0, 5.8,  62.0, 0.90, 12.5), fid);
            LMK.put(matAplGlass,   box(fTrib, 0, -3.8, 6.2,  56.0, 10.2, 8.2), fid);
            const matTribTen = mkGlowSignMat(512, 256, 'cpTribecaTenants', (c, w, h) => {
              c.fillStyle = '#adb2b8'; c.fillRect(0, 0, w, h);
              c.strokeStyle = 'rgba(70,74,80,0.35)'; c.lineWidth = 2;
              for (let x = 32; x < w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
              for (let y = 32; y < h; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
              c.textAlign = 'left'; c.textBaseline = 'middle';
              c.fillStyle = '#b91c22'; c.font = '900 54px Georgia, serif'; c.fillText('SOGO', 48, 72);
              c.fillStyle = '#d42027'; c.font = '900 46px "Helvetica Neue", Arial, sans-serif'; c.fillText('ACE', 248, 72);
              c.fillStyle = '#1b5da8'; c.font = '800 44px "Helvetica Neue", Arial, sans-serif'; c.fillText('informa', 248, 134);
              c.fillStyle = '#ffffff'; c.fillRect(248, 168, 74, 52);
              c.fillStyle = '#d42027'; c.font = 'italic 900 36px "Helvetica Neue", Arial, sans-serif'; c.fillText('H&M', 253, 195);
            }, 0.35);
            const gTb = new THREE.PlaneGeometry(46.0, 15.8);
            gTb.rotateY(ryTrib);
            gTb.translate(-4078.5, 25.8, -633.0);
            const mTb = new THREE.Mesh(gTb, matTribTen); mTb.receiveShadow = true; mTb.renderOrder = 2; scene.add(mTb);
            /* Tulisan "Central Park" di bibir kanopi lengkung bawah menghadap Tribeca Park */
            addCpSign3D(-4072, 13.4, -640.0, 22.0, 4.4, ryTrib, false);
          }

          /* Sayap Selatan-Timur Central Park di sebelah APL Tower (menghadap NE Jl. S. Parman, ry = +2.356 rad!):
             PODOMORO UNIVERSITY + Menara Tenant TRANSMART / CGV / GRAMEDIA / ACE (tertanam solid ke y = -0.5 m + lobi kaca bawah!) */
          {
            const ryNE = Math.atan2(0.71, -0.71); // +2.356 rad: normal persis keluar ke NE (Jl. S. Parman!)
            const fPu = frame(-3962.0, -736.0, 0.785);
            LMK.put(matAndesite,   box(fPu, 0, 0, -0.5, 34.4, 5.2, 20.4), fid);
            LMK.put(w1Champ,       box(fPu, 0, 0,  4.6, 34.0, 23.6, 20.0), fid);
            LMK.put(matWhiteClean, box(fPu, 0, 0, 28.0, 34.8, 1.2, 20.8), fid);
            /* Lobi kaca pintu masuk Podomoro University + kanopi putih kecil di lantai dasar */
            LMK.put(matAplGlass,   box(fPu, 0, -10.3, 0.0, 26.0, 4.6, 0.6), fid);
            LMK.put(matWhiteClean, box(fPu, 0, -11.4, 4.6, 18.0, 0.45, 2.8), fid);
            for (let k = -7; k <= 7; k++) LMK.put(matDarkCharc, box(fPu, k * 2.1, -10.2, 18.5, 0.35, 9.2, 0.65), fid);
            const matPuLogo = mkGlowSignMat(512, 160, 'podomoroUnivSign', (c, w, h) => {
              c.clearRect(0, 0, w, h);
              c.fillStyle = '#25324a'; c.beginPath(); c.roundRect(14, 24, 78, 104, 12); c.fill();
              c.fillStyle = '#e8e2d2'; c.font = '700 72px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
              c.fillText('P', 53, 78);
              c.fillStyle = '#1f2d47'; c.font = '800 50px Georgia, serif'; c.textAlign = 'left';
              c.fillText('PODOMORO', 108, 62);
              c.font = '600 34px Georgia, serif'; c.fillText('U N I V E R S I T Y', 110, 110);
            }, 0.45);
            const gPu = new THREE.PlaneGeometry(22.0, 6.8);
            gPu.rotateY(ryNE); const [pux, puz] = fPu.P(0, -10.7);
            gPu.translate(pux, 12.6, puz); scene.add(new THREE.Mesh(gPu, matPuLogo));
            /* Menara papan tenant putih TRANSMART / CGV / GRAMEDIA / ACE tepat di SE Podomoro Univ (menapak solid ke terrain!) */
            LMK.put(matWhiteClean, box(fPu, 24.5, -2.5, -0.5, 14.5, 34.7, 14.5), fid);
            const matTenWall = mkGlowSignMat(256, 384, 'cpTenantWall', (c, w, h) => {
              c.fillStyle = '#f4f3ee'; c.fillRect(0, 0, w, h);
              c.fillStyle = '#d9322c'; c.fillRect(14, 18, w - 28, 62);
              c.fillStyle = '#ffffff'; c.font = '900 30px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
              c.fillText('TRANSMART', w * 0.5, 50);
              c.fillStyle = '#d9322c'; c.font = '900 44px sans-serif'; c.fillText('CGV', w * 0.34, 132);
              c.fillStyle = '#2452a8'; c.font = '800 30px sans-serif'; c.fillText('GRAMEDIA', w * 0.5, 198);
              c.fillStyle = '#d9322c'; c.font = '900 34px sans-serif'; c.fillText('ACE', w * 0.5, 268);
            }, 0.42);
            const gTw = new THREE.PlaneGeometry(13.6, 22.0);
            gTw.rotateY(ryNE); const [twx, twz] = fPu.P(24.5, -10.3);
            gTw.translate(twx, 22.0, twz); scene.add(new THREE.Mesh(gTw, matTenWall));
          }

          /* a) ICONIC CENTRAL PARK 1 LAGUNA CURVED HALF-CONE ROTUNDA (-4006, -823) — 1:1 FOTO JALAN & UDARA ALEX!
                - Drum kaca atrium meruncing KE ATAS (rBot=22.8 -> rTop=17.5, NOL terbalik memotong sirip batu!)
                - Sirip setengah-kerucut batu krem-perak miring tajam (puncak 50.5 m) + 11 rusuk batu + 5 celah kaca + emblem bunga CP
                - Podium kaca 2 lantai + SATU tulisan raksasa 3D hijau zamrud "Central Park" (tanpa duplikasi kanan!) + kanopi cincin annular drop-off
                - Complimentary elements: Pylon Tenant, 10 Palem Raja berpelepah melengkung 2 tingkat, 10 Art-Totem, lampu jalan, & pagar bougainvillea! */
          {
            const [rx, rz] = [-4006.0, -823.0];
            /* Helper cangkang kerucut tebal melengkung (curved tapered fin shell, auto-winding Y-up untuk aSpan +/- agar 100% outward normal!) */
            const mkFinShell = (rOutB, rOutT, rInB, rInT, y0, a0, aSpan, hFn, segs = 28) => {
              const pos = [], idx = [], rev = aSpan >= 0;
              const addQuad = (a, b, c, d) => {
                const i0 = pos.length / 3;
                pos.push(...a, ...b, ...c, ...d);
                if (rev) idx.push(i0, i0 + 2, i0 + 1, i0, i0 + 3, i0 + 2);
                else     idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
              };
              for (let i = 0; i < segs; i++) {
                const t0 = i / segs, t1 = (i + 1) / segs;
                const ang0 = a0 + t0 * aSpan, ang1 = a0 + t1 * aSpan;
                const c0a = Math.cos(ang0), s0a = Math.sin(ang0), c1a = Math.cos(ang1), s1a = Math.sin(ang1);
                const h0 = hFn(t0), h1 = hFn(t1);
                const ob0 = [rx + c0a * rOutB, y0, rz + s0a * rOutB], ob1 = [rx + c1a * rOutB, y0, rz + s1a * rOutB];
                const ot0 = [rx + c0a * rOutT, h0, rz + s0a * rOutT], ot1 = [rx + c1a * rOutT, h1, rz + s1a * rOutT];
                const ib0 = [rx + c0a * rInB,  y0, rz + s0a * rInB],  ib1 = [rx + c1a * rInB,  y0, rz + s1a * rInB];
                const it0 = [rx + c0a * rInT,  h0, rz + s0a * rInT],  it1 = [rx + c1a * rInT,  h1, rz + s1a * rInT];
                addQuad(ob0, ob1, ot1, ot0);
                addQuad(ib1, ib0, it0, it1);
                addQuad(ot0, ot1, it1, it0);
                addQuad(ob1, ob0, ib0, ib1);
                if (i === 0) addQuad(ib0, ob0, ot0, it0);
                if (i === segs - 1) addQuad(ob1, ib1, it1, ot1);
              }
              const g = new THREE.BufferGeometry();
              g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
              g.setIndex(idx); const gn = g.toNonIndexed(); gn.computeVertexNormals(); return gn;
            };
            /* Helper cincin kanopi lengkung berlubang (true annular ring canopy!) */
            const mkRingArc = (rIn, rOut, y0, y1, a0, aSpan, segs = 32) =>
              mkFinShell(rOut, rOut, rIn, rIn, y0, a0, aSpan, () => y1, segs);

            /* 1) Drum kaca atrium miring KE DALAM KE ATAS (rBot=22.8 -> rTop=17.5!) + mangkuk atap gelap cekung (26.2 m) + parapet putih melengkung belakang! */
            LMK.put(matAplGlass,   cyl(rx, rz, -0.3, 26.7, 22.8, 17.5, 36), fid);
            LMK.put(matDarkCharc,  cyl(rx, rz, 25.9, 0.55, 17.3, 17.1, 36), fid); // mangkuk atap gelap bundar 100% TERBUKA!
            LMK.put(matWhiteClean, mkRingArc(17.1, 18.2, 26.2, 27.3, 0, Math.PI * 2, 36), fid);
            /* Parapet lengkung putih tinggi di tepi barat-utara mangkuk atap (menyapu naik ke punggung sirip batu, persis foto udara Alex!) */
            LMK.put(matWhiteClean, mkFinShell(19.0, 17.8, 17.2, 16.4, 25.8, -2.72, 1.38, t => 27.4 + 8.8 * Math.pow(t, 1.25), 20), fid);
            /* Cincin mullion horizontal putih rapat di drum kaca miring */
            for (let y = 6.6; y < 25.6; y += 2.2) {
              const ry = 22.8 - (y / 26.4) * 5.3;
              LMK.put(matWhiteClean, mkRingArc(ry - 0.15, ry + 0.34, y, y + 0.24, -2.85, 1.55, 22), fid);
            }
            /* Mullion vertikal miring di sisi kaca atrium NW (persis foto jalan Alex!) */
            for (let k = 0; k <= 8; k++) {
              const a = -2.55 + (k / 8) * 1.18;
              LMK.put(matCoolGrey, mkFinShell(23.1, 17.8, 22.6, 17.3, 6.2, a - 0.012, 0.024, () => 26.2, 1), fid);
            }

            /* 2) Dinding Sirip Setengah-Kerucut Batu Krem-Perak Miring Tajam (menghadap NE Jl. S. Parman!
                  Mulai a0 = +0.28 di samping APL Tower (y = 33 m) -> menyapu naik mulus -> PUNCAK TAJAM 50.5 m di a1 = -1.36!) */
            const finA0 = 0.28, finSpan = -1.64;
            const finH = t => 32.5 + 18.0 * Math.pow(t, 0.72);
            LMK.put(matCp2Silver, mkFinShell(24.0, 17.6, 20.6, 15.2, 5.5, finA0, finSpan, finH, 28), fid);
            /* 11 rusuk batu krem-putih miring MENGIKUTI KEMIRINGAN KERUCUT + 5 celah kaca vertikal miring di setengah bawah (persis kedua foto!) */
            for (let k = 0; k <= 11; k++) {
              const t = k / 11, a = finA0 + t * finSpan, hTop = finH(t);
              LMK.put(k % 2 === 0 ? matWhiteClean : w1Champ, mkFinShell(24.55, 18.15, 23.7, 17.4, 5.5, a - 0.018, 0.036, () => hTop + 0.25, 1), fid);
              if (k >= 2 && k <= 9 && k !== 6) {
                const tm = (k + 0.5) / 11, am = finA0 + tm * finSpan;
                LMK.put(matAplGlass, mkFinShell(24.45, 21.0, 23.2, 19.9, 10.6, am - 0.042, 0.084, () => 24.4, 1), fid);
              }
            }
            /* Lis batu horizontal halus + coping tipis atas sepanjang lengkung sirip kerucut */
            for (let y = 14.0; y <= 44.0; y += 4.5) {
              const rAt = 24.1 - ((y - 5.5) / 45.0) * 6.4;
              const tMin = Math.max(0, Math.pow(Math.max(0, (y - 32.5) / 18.0), 1 / 0.72));
              if (tMin < 0.96) LMK.put(matCoolGrey, mkRingArc(rAt - 0.05, rAt + 0.22, y, y + 0.16, finA0 + tMin * finSpan, (1 - tMin) * finSpan, 18), fid);
            }
            LMK.put(matDarkCharc, mkFinShell(18.0, 17.7, 15.2, 15.0, 32.0, finA0, finSpan, t => finH(t) + 0.45, 24), fid);

            /* 3) Podium kaca ritel lengkung 2 lantai tertanam ke terrain (y = -0.4..11.2 m, menjorok di depan sirip batu sebelah APL Tower!) */
            LMK.put(matAplGlass,   mkFinShell(28.6, 28.6, 21.5, 21.5, -0.4, 0.26, -1.68, () => 11.2, 22), fid);
            LMK.put(matWhiteClean, mkRingArc(21.5, 29.3, 10.9, 11.8, 0.28, -1.72, 24), fid);
            LMK.put(matWhiteClean, mkRingArc(28.4, 29.1, 5.8,  6.2,  0.26, -1.68, 22), fid);
            /* Plang ritel kecil "SUSHI TEI" di lantai 2 podium kaca kiri (detail mikro persis foto jalan Alex!) */
            const matSushi = mkGlowSignMat(256, 64, 'cpSushiTei', (c, w, h) => {
              c.fillStyle = 'rgba(24,28,26,0.78)'; c.fillRect(0, 0, w, h);
              c.fillStyle = '#f5d78e'; c.font = '700 32px Georgia, serif';
              c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SUSHI TEI', w * 0.5, h * 0.54);
            }, 0.55);
            const gSu = new THREE.PlaneGeometry(7.6, 1.9);
            gSu.rotateY(Math.atan2(0.84, -0.54));
            gSu.translate(rx + 25.0, 8.8, rz - 15.2);
            scene.add(new THREE.Mesh(gSu, matSushi));

            /* 4) Kanopi Cincin Annular Drop-Off Lebar Putih-Kaca Teal (r = 28..38.8 m, menyapu dari APL Tower -> NE -> N -> NW, ujung NW rapi ketemu portal Eco Skywalk!) */
            LMK.put(matWhiteClean, mkRingArc(35.6, 38.8, 5.65, 6.45, 0.35, -2.75, 36), fid); // bibir luar putih lebar!
            LMK.put(matAplGlass,   mkRingArc(28.6, 35.8, 5.85, 6.22, 0.32, -2.72, 36), fid); // skylight kaca biru-teal melingkar!
            LMK.put(matWhiteClean, mkRingArc(27.5, 28.8, 5.65, 6.38, 0.32, -2.72, 36), fid);
            for (let k = 0; k <= 12; k++) {
              const a = 0.28 - (k / 12) * 2.65;
              LMK.put(matWhiteClean, cyl(rx + Math.cos(a) * 36.6, rz + Math.sin(a) * 36.6, -0.3, 6.05, 0.40, 0.36, 10), fid);
            }

            /* 5) Emblem 3D Bunga Daun "CP" tepat di puncak sirip batu miring (menghadap NE Jl. S. Parman!) */
            const matCpFloral = mkGlowSignMat(256, 256, 'cpFloralLogo', (c, w, h) => {
              c.clearRect(0, 0, w, h);
              c.strokeStyle = '#1e7e44'; c.lineWidth = 22;
              c.beginPath(); c.arc(w * 0.44, h * 0.44, 68, Math.PI * 0.52, Math.PI * 1.78); c.stroke();
              for (const [fx, fy, col] of [[96, 56, '#e86f51'], [66, 92, '#f4c542'], [70, 138, '#4ea8de'], [122, 48, '#52b788'], [104, 152, '#ec7fa9']]) {
                c.fillStyle = col; c.beginPath(); c.arc(fx, fy, 15, 0, Math.PI * 2); c.fill();
              }
              c.fillStyle = '#232b32'; c.font = '900 138px Georgia, serif';
              c.textAlign = 'center'; c.textBaseline = 'middle';
              c.fillText('P', w * 0.56, h * 0.56);
              c.strokeStyle = '#ffffff'; c.lineWidth = 5; c.strokeText('P', w * 0.56, h * 0.56);
            }, 0.52);
            {
              const aFl = -1.04, rFl = 19.3;
              const nx = Math.cos(aFl), nz = Math.sin(aFl);
              const gFl = new THREE.PlaneGeometry(11.8, 11.8);
              gFl.rotateX(-0.14);
              gFl.rotateY(Math.atan2(nx, nz));
              gFl.translate(rx + nx * rFl, 41.2, rz + nz * rFl);
              const mFl = new THREE.Mesh(gFl, matCpFloral); mFl.renderOrder = 3; scene.add(mFl);
            }

            /* 6) SATU TULISAN RAKSASA 3D HIJAU ZAMRUD "Central Park" BERDIRI BEBAS DI ATAS PODIUM KACA (bersih, NOL duplikasi kanan!) */
            {
              const aS1 = -0.74, rS1 = 29.0;
              const ryS1 = Math.atan2(Math.cos(aS1), Math.sin(aS1));
              addCpSign3D(rx + Math.cos(aS1) * rS1, 14.7, rz + Math.sin(aS1) * rS1, 31.0, 6.2, ryS1, true);
            }

            /* 7) COMPLIMENTARY ELEMENTS & BOULEVARD STREETSCAPE (1:1 FOTO JALAN & UDARA ALEX!):
                  a) Pylon Monument Tenant Vertikal (TRANSMART / CGV / SOGO / GRAMEDIA) tepat di depan entrance Laguna!
                  b) 10 Pohon Palem Raja 3D berpelepah melengkung 2 tingkat botanis di pulau drop-off Laguna & akses Eco Skywalk!
                  c) 10 Art-Totem Flag Pylon + 4 Tiang Lampu Jalan Lengkung putih + Pagar Semak Hijau & Bunga Bougainvillea merah-oranye-pink! */
            {
              /* a) Pylon Monument Tenant Vertikal dipindah ke sebelah KIRI elemen kaca biru (a = -0.56, r = 42.4 m -> (-3970.0, -845.5), 100% DI LUAR kanopi r = 38.8 m — NOL nembus/overlap!) */
              {
                const aPyl = -0.56, rPyl = 42.4;
                const pxP = rx + Math.cos(aPyl) * rPyl, pzP = rz + Math.sin(aPyl) * rPyl;
                const ryPyl = Math.atan2(Math.cos(aPyl), Math.sin(aPyl));
                const fPyl = frame(pxP, pzP, Math.atan2(Math.sin(aPyl), Math.cos(aPyl)) - Math.PI * 0.5);
                LMK.put(matAndesite,   box(fPyl, 0, 0, -0.3, 3.2, 1.8, 1.2), -1);
                LMK.put(matWhiteClean, box(fPyl, 0, 0, 1.5, 2.8, 14.0, 0.92), -1);
                LMK.put(matCpEmerald,  box(fPyl, 0, 0, 15.5, 2.85, 0.55, 0.96), -1);
                const matPylFace = mkGlowSignMat(128, 512, 'cpLagunaPylon', (c, w, h) => {
                  c.fillStyle = '#edf1ee'; c.fillRect(0, 0, w, h);
                  c.fillStyle = '#168a48'; c.fillRect(0, 0, w, 58);
                  c.fillStyle = '#ffffff'; c.font = '700 22px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
                  c.fillText('CP', w * 0.5, 30);
                  c.fillStyle = '#d9322c'; c.font = '900 18px sans-serif'; c.fillText('TRANSMART', w * 0.5, 118);
                  c.fillStyle = '#d9322c'; c.font = '900 32px sans-serif'; c.fillText('CGV', w * 0.5, 198);
                  c.fillStyle = '#b91c22'; c.font = '900 24px Georgia, serif'; c.fillText('SOGO', w * 0.5, 282);
                  c.fillStyle = '#1b5da8'; c.font = '800 19px sans-serif'; c.fillText('GRAMEDIA', w * 0.5, 360);
                  c.fillStyle = '#168a48'; c.fillRect(10, 425, w - 20, 62);
                }, 0.50);
                const gPf = new THREE.PlaneGeometry(2.65, 13.6);
                gPf.rotateY(ryPyl); const [pfx, pfz] = fPyl.P(0, 0.52);
                gPf.translate(pfx, 8.5, pfz);
                scene.add(new THREE.Mesh(gPf, matPylFace));
              }

              /* b) Helper Pohon Palem Raja 3D Botanis dengan shader GOYANG ANGIN GPU (uWind + uTime!) */
              const mkSwayLeaf = (colHex, _key, amp = 0.065, yBase = 4.5) => {
                const m = new THREE.MeshStandardMaterial({ color: colHex, roughness: 0.72, metalness: 0.02 });
                m.userData.uni = { uSwayP: { value: new THREE.Vector3(yBase, yBase > 1 ? 0.14 : 0.65, amp) } };
                return patch(m, 'swayLeaf_shared', sh => {
                  sh.vertexShader = rep(sh.vertexShader, '#include <common>', '#include <common>\nuniform vec3 uSwayP;');
                  sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
                    {
                      float _pH = max(0.0, position.y - uSwayP.x);
                      float _pPh = dot(position.xz, vec2(0.41, 0.57));
                      float _pSw = clamp(_pH * uSwayP.y, 0.0, 1.0) * (uSwayP.z + 0.085 * uWind.z);
                      transformed.x += sin(uTime * 2.1 + _pPh) * _pSw * uWind.x;
                      transformed.z += cos(uTime * 1.9 + _pPh * 1.25) * _pSw * uWind.y;
                      transformed.y += sin(uTime * 2.8 + _pPh * 0.8) * _pSw * 0.22;
                    }`);
                });
              };
              const matPalmL = mkSwayLeaf(0x4a872e, 'cpPalmLeafL', 0.075);
              const matPalmD = mkSwayLeaf(0x316622, 'cpPalmLeafD', 0.075);
              const addPalm = (px, pz, h = 9.5) => {
                LMK.put(matCoolGrey, cyl(px, pz, -0.3, h + 0.3, 0.34, 0.18, 8), -1);
                LMK.put(matLeafD,    cyl(px, pz, h - 1.3, 1.5, 0.24, 0.22, 8), -1);
                /* 2 tingkat pelepah melengkung (pangkal naik + ujung melengkung turun + goyang angin halus!) */
                for (let tier = 0; tier < 2; tier++) {
                  const nF = tier === 0 ? 8 : 6, baseTilt = tier === 0 ? -0.35 : 0.18;
                  for (let f = 0; f < nF; f++) {
                    const fa = (f / nF) * Math.PI * 2 + tier * 0.42 + (px * 0.29);
                    const g1 = new THREE.BoxGeometry(0.68, 0.12, 2.2);
                    g1.translate(0, 0, 1.1); g1.rotateX(baseTilt); g1.rotateY(fa); g1.translate(px, h + 0.25, pz);
                    LMK.put(tier === 0 ? matPalmL : matPalmD, g1, -1);
                    const g2 = new THREE.BoxGeometry(0.52, 0.10, 2.1);
                    g2.translate(0, 0, 1.05); g2.rotateX(baseTilt + 0.62);
                    g2.translate(0, -Math.sin(baseTilt) * 2.05, Math.cos(baseTilt) * 2.05);
                    g2.rotateY(fa); g2.translate(px, h + 0.25, pz);
                    LMK.put((f + tier) % 2 === 0 ? matPalmL : matPalmD, g2, -1);
                  }
                }
              };
              /* Palem Raja melengkung rapi mengelilingi tepi luar drop-off Laguna & plaza Eco Skywalk (bebas dari pylon & jalan!) */
              for (const [aP, rP, hP] of [
                [-0.72, 41.4, 9.8], [-0.92, 42.0, 10.6], [-1.12, 41.8, 9.4], [-1.32, 42.2, 10.2],
                [-1.52, 41.4, 9.6], [-1.74, 41.6, 10.8], [-2.05, 42.5, 10.0], [-2.28, 43.0, 9.5],
              ]) addPalm(rx + Math.cos(aP) * rP, rz + Math.sin(aP) * rP, hP);
              addPalm(-4044, -866, 9.8);

              /* c) SEMAK BOTANIS MELENGKUNG MENGIKUTI PINGGIRAN KURVA JALAN S. PARMAN + EFEK GOYANG ANGIN GPU (shrubMat leafAtlas!)
                    + ART-TOTEM FLAG PYLON SEJAJAR KURVA TEPI JALAN (100% BEBAS JALAN ASPAL & BEBAS KOLAM APL!) */
              window.__EXTRA_SHRUBS = window.__EXTRA_SHRUBS || [];
              const vergeCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(-3944, 0, -851),
                new THREE.Vector3(-3954, 0, -862),
                new THREE.Vector3(-3971, 0, -877),
                new THREE.Vector3(-3987, 0, -889),
                new THREE.Vector3(-4004, 0, -894),
                new THREE.Vector3(-4021, 0, -893),
                new THREE.Vector3(-4036, 0, -886),
                new THREE.Vector3(-4048, 0, -875),
                new THREE.Vector3(-4057, 0, -862),
              ]);
              /* 1) Deretan Semak Botanis Rimbun Ber-Efek Angin (I.shrub leafAtlas + uWind!) mengikuti lengkung luar verge S. Parman */
              const nBush = 56;
              for (let k = 0; k <= nBush; k++) {
                const t = k / nBush;
                const pt = vergeCurve.getPoint(t), tan = vergeCurve.getTangent(t);
                const nx = -tan.z, nz = tan.x;
                const jOff = Math.sin(k * 2.3) * 0.75;
                const bx = pt.x + nx * jOff, bz = pt.z + nz * jOff;
                const sc = 0.95 + (Math.sin(k * 3.7) * 0.5 + 0.5) * 0.65;
                const sy = 0.85 + (Math.cos(k * 2.9) * 0.5 + 0.5) * 0.65;
                const col = (k % 3 === 0) ? [0.22, 0.46, 0.14] : (k % 3 === 1 ? [0.30, 0.56, 0.18] : [0.18, 0.40, 0.13]);
                window.__EXTRA_SHRUBS.push([bx, 0.06, bz, k * 1.13, sc * 1.35, sy * 1.25, sc * 1.35, col[0], col[1], col[2]]);
                /* Lapisan semak kedua sedikit melebar organik + kelopak bunga bougainvillea mikro goyang angin */
                if (k % 2 === 0) {
                  const bx2 = pt.x - nx * 1.15, bz2 = pt.z - nz * 1.15;
                  window.__EXTRA_SHRUBS.push([bx2, 0.05, bz2, k * 1.91, sc * 1.10, sy * 0.95, sc * 1.10, 0.28, 0.52, 0.16]);
                }
              }
              /* 2) Rumpun Semak Botanis Goyang Angin di Pulau Sabit Depan Drop-Off Laguna (-3995,-870 -> -4018,-866, 100% bebas jalan!) */
              for (const [ix, iz, isc] of [
                [-3995, -870, 1.35], [-3999, -872, 1.55], [-4004, -874, 1.65], [-4009, -873, 1.50], [-4014, -870, 1.40], [-4018, -866, 1.25],
                [-4001, -869, 1.25], [-4007, -870, 1.35], [-4012, -867, 1.20],
              ]) {
                window.__EXTRA_SHRUBS.push([ix, 0.06, iz, ix * 0.7, isc * 1.3, isc * 1.1, isc * 1.3, 0.25, 0.52, 0.16]);
              }
              /* 3) Kelopak Bougainvillea Mikro Goyang Angin halus menempel di puncak semak kurva (bukan kotak/batu kaku!) */
              const matBougRed = mkSwayLeaf(0xd6365c, 'cpBougR', 0.048, 0.0);
              const matBougOrg = mkSwayLeaf(0xe87b35, 'cpBougO', 0.048, 0.0);
              for (let k = 2; k <= nBush - 2; k += 2) {
                const pt = vergeCurve.getPoint(k / nBush);
                const gBl = new THREE.IcosahedronGeometry(0.20 + (k % 3) * 0.05, 0);
                gBl.scale(1.3, 0.65, 1.1); gBl.translate(pt.x + Math.sin(k * 4.1) * 0.5, 1.12 + (k % 2) * 0.18, pt.z + Math.cos(k * 3.3) * 0.5);
                LMK.put((k % 4 === 0) ? matBougRed : matBougOrg, gBl, -1);
              }
              /* 4) 8 Art-Totem Flag Pylon + 3 Tiang Lampu Jalan mengikuti KURVA luar verge S. Parman (0% di kolam APL, 0% di badan jalan!) */
              const totCols = [matCpEmerald, spbuBlu, matWhiteClean, matCpEmerald, spbuYel, matCpEmerald, spbuBlu, matWhiteClean];
              for (let k = 0; k < 8; k++) {
                const t = 0.08 + (k / 7) * 0.86;
                const pt = vergeCurve.getPoint(t), tan = vergeCurve.getTangent(t);
                const angT = Math.atan2(tan.z, tan.x);
                const fT = frame(pt.x, pt.z, angT);
                LMK.put(matAndesite, box(fT, 0, 0, -0.3, 0.90, 1.6, 0.40), -1);
                LMK.put(totCols[k],  box(fT, 0, 0, 1.3, 0.82, 4.2, 0.30), -1);
                LMK.put(lbGlow,      box(fT, 0, 0, 5.5, 0.84, 0.22, 0.34), -1);
                if (k === 1 || k === 4 || k === 6) {
                  const [lx, lz] = fT.P(2.4, -0.8);
                  LMK.put(matWhiteClean, cyl(lx, lz, -0.3, 9.0, 0.16, 0.11, 6), -1);
                  LMK.put(lbGlow,        box(fT, 2.4, -0.8, 8.7, 1.7, 0.20, 0.28), -1);
                }
              }
            }
          }
        }

        /* 2) NEO SOHO (w463407970) + SOHO RESIDENCE (w662240401) — REDESAIN PENUH 4-PILAR 1:1 FOTO SIANG & MALAM ALEX!
              - GEOMETRY PODIUM: Tertanam solid ke terrain (-0.5 m), 3 teras kaca melengkung hangat di sayap SE (tempat Eco Skywalk menempel!),
                dinding alur horizontal grafit berbingkai pita putih organik memeluk jendela atrium kaca biru lebar & tumpukan logo resmi (APL | neo SOHO / ACE / informa / Ashley / Jakarta Aquarium!),
                plus PERISAI KACA FROSTED-PERAK / LED LENGKUNG BERBINGKAI PUTIH 3D membungkus penuh kurva NE-Utara (ring[13..21]) + kanopi drop-off lengkung putih + logo "neo SOHO" atas & bawah!
              - COMPLIMENTARY: Lobi kaca pintu masuk + 8 Pylon Totem putih bertopi merah-koral + Palem Raja & perdu tropis sepanjang boulevard!
              - SOHO RESIDENCE (170 m, proporsional lebih pendek dari puncak 192 m SOHO Capital — persis foto siang!):
                kerah gelap -> WAFFLE-GRID SELULER PERAK-PUTIH 3D MENDALAM -> MAHKOTA KACA BIRU BERTINGKAT + 15 SIRIP JARUM PUTIH TIPIS menjulang ke langit! */
        if (ns) {
          const { r, fid, ring, scaleR } = ns, H = 34.0;
          /* 1) Badan podium gelap beralur horizontal menapak solid ke terrain (y = -0.5 -> 34 m) */
          LMK.put(matDarkCharc,  ext([scaleR(ring, 1.00)], -0.5, H - 0.8), fid);
          for (let y = 5.5; y < H - 1.2; y += 2.2) LMK.put(matAndesite, ext([scaleR(ring, 1.007)], y, y + 0.34), fid);
          LMK.put(matCp2Silver,  ext([scaleR(ring, 1.014)], H - 0.8, H + 0.5), fid);
          /* Sky-Terrace Taman Atap terbuka di bahu NE podium (100% bebas dari SOHO Residence!) */
          LMK.put(matLeafL,      ext([scaleR(ring, 0.88)], H + 0.5, H + 1.15), fid);
          LMK.put(stoneLM,       ext([scaleR(ring, 0.70)], H + 1.15, H + 1.50), fid);
          LMK.put(matAplGlass,   cyl(-4126.0, -966.0, H + 1.45, 2.8, 13.8, 11.8, 28), fid);
          LMK.put(matWhiteClean, cyl(-4126.0, -966.0, H + 1.50, 0.35, 14.6, 14.4, 28), fid);

          /* 2) Sayap Teras Ritel Lengkung Selatan-Timur (kiri foto malam Alex: 3 pita balkon kaca hangat menyambung ke Eco Skywalk!) */
          {
            const fSe = frame(-4111.0, -922.0, -1.12); // +v mengarah keluar ESE (+0.90, +0.43) ke Central Park!
            for (const [ya, yb, dvOut, matG] of [[0.0, 5.2, 2.8, matAplGlass], [5.4, 10.6, 1.8, matAplGlass], [10.8, 16.0, 0.9, w1SkyGlass]]) {
              LMK.put(matG,          box(fSe, 0, dvOut, ya, 32.0, yb - ya, 3.6), fid);
              LMK.put(matCp2Silver,  box(fSe, 0, dvOut + 0.3, yb - 0.4, 33.4, 0.65, 4.4), fid);
              if (ya < 6) LMK.put(lbGlow, box(fSe, 0, dvOut + 1.7, ya + 2.2, 26.0, 1.4, 0.15), fid); // pendar restoran hangat lantai bawah!
            }
          }

          /* 3) FASAD HERO TENGAH TIMUR-SELATAN (ring[8..13], menghadap Jl. S. Parman — 1:1 TENGAH FOTO MALAM ALEX!):
                Bingkai pita putih-perak tebal memeluk jendela atrium kaca biru lengkung bawah + tumpukan logo APL | neo SOHO / ACE / informa / Ashley / Jakarta Aquarium! */
          {
            const fHero = frame(-4096.2, -947.5, -1.52); // normal keluar ke +X (Timur langsung ke Jl. S. Parman!)
            const ryHero = Math.PI * 0.5 + 0.05;
            /* Bingkai pita metalik perak-putih tebal melengkung memeluk seluruh dinding hero (y = 0 -> 34.5 m) */
            LMK.put(matCp2Silver,  box(fHero, 0, 0.65, 0.0, 29.5, 34.2, 1.2), fid);
            LMK.put(matDarkCharc,  box(fHero, 0, 1.05, 1.0, 27.6, 32.2, 1.0), fid);
            /* Jendela Atrium Kaca Biru Lebar Bawah (y = 2.0 -> 16.8 m) + mullion horizontal perak rapat */
            LMK.put(matAplGlass,   box(fHero, 0, 1.35, 2.2, 24.8, 14.4, 0.85), fid);
            for (let y = 5.2; y <= 15.2; y += 2.5) LMK.put(matCoolGrey, box(fHero, 0, 1.78, y, 25.0, 0.22, 0.35), fid);
            LMK.put(matCp2Silver,  box(fHero, 0, 1.65, 16.6, 26.2, 0.62, 0.95), fid);
            /* Papan Logo Lengkap 1:1 Foto Malam: [APL] | neo SOHO + ACE + informa + Ashley + Toys Kingdom + Jakarta Aquarium! */
            const matNeoHeroLogo = mkGlowSignMat(512, 384, 'neoSohoHeroStack', (c, w, h) => {
              c.clearRect(0, 0, w, h);
              /* Baris 1: Ikon resmi APL (kotak biru + garis diagonal koral + 2 titik) | garis merah | neo SOHO */
              c.fillStyle = '#2d7ae8'; c.beginPath(); c.roundRect(42, 16, 86, 86, 18); c.fill();
              c.fillStyle = '#eaf2ff'; c.beginPath(); c.roundRect(53, 27, 64, 64, 11); c.fill();
              c.fillStyle = '#1e50b8'; c.beginPath(); c.arc(98, 45, 9, 0, Math.PI * 2); c.arc(70, 73, 9, 0, Math.PI * 2); c.fill();
              c.strokeStyle = '#e54d38'; c.lineWidth = 14; c.lineCap = 'round';
              c.beginPath(); c.moveTo(64, 38); c.lineTo(104, 78); c.stroke();
              c.fillStyle = '#ffffff'; c.font = '800 22px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
              c.fillText('APL', 85, 116);
              c.fillStyle = '#ef3c3c'; c.fillRect(150, 14, 5, 110);
              c.textAlign = 'left';
              c.fillStyle = '#ff6d50'; c.font = '800 58px "Helvetica Neue", Arial, sans-serif'; c.fillText('neo', 176, 46);
              c.fillStyle = '#ff7e56'; c.font = '900 62px "Helvetica Neue", Arial, sans-serif'; c.fillText('SOHO', 174, 102);
              c.strokeStyle = '#ffffff'; c.lineWidth = 2.2; c.strokeText('SOHO', 174, 102);
              /* Baris 2: ACE merah + 2 kotak merah putih */
              c.fillStyle = '#e01e26'; c.fillRect(166, 140, 118, 42);
              c.fillStyle = '#ffffff'; c.font = '900 32px sans-serif'; c.textAlign = 'center'; c.fillText('ACE', 225, 163);
              c.fillStyle = '#ffffff'; c.fillRect(292, 144, 34, 34); c.fillRect(334, 144, 34, 34);
              /* Baris 3: informa */
              c.fillStyle = '#1864c9'; c.fillRect(166, 194, 164, 42);
              c.fillStyle = '#ffffff'; c.font = '800 30px sans-serif'; c.fillText('informa', 248, 217);
              /* Baris 4: Ashley + Toys Kingdom */
              c.fillStyle = '#f2ede6'; c.font = '700 24px Georgia, serif'; c.fillText('Ashley', 208, 266);
              c.fillStyle = '#ffffff'; c.fillRect(262, 248, 86, 36);
              c.fillStyle = '#1b5da8'; c.font = '800 16px sans-serif'; c.fillText('TOYS', 305, 266);
              /* Baris 5: Ikon hiu biru menyala Jakarta Aquarium */
              c.fillStyle = '#38d2ff';
              c.beginPath(); c.ellipse(320, 326, 46, 16, -0.15, 0, Math.PI * 2); c.fill();
              c.beginPath(); c.moveTo(315, 312); c.lineTo(328, 292); c.lineTo(340, 314); c.closePath(); c.fill();
              c.beginPath(); c.moveTo(276, 328); c.lineTo(254, 310); c.lineTo(260, 342); c.closePath(); c.fill();
            }, 0.78);
            const gNeoL = new THREE.PlaneGeometry(25.6, 16.0);
            gNeoL.rotateY(ryHero);
            gNeoL.translate(-4094.2, 25.4, -947.5);
            const mNeoL = new THREE.Mesh(gNeoL, matNeoHeroLogo); mNeoL.renderOrder = 3; scene.add(mNeoL);
          }

          /* 4) PERISAI KURVA KACA FROSTED-PERAK / LED MEDIA BERBINGKAI PUTIH 3D (ring[13..21], membungkus penuh kurva NE-Utara — 1:1 FOTO SIANG & MALAM ALEX!) */
          {
            const arcPts = [[-4096.5,-957.0],[-4099.0,-965.5],[-4102.5,-974.0],[-4108.0,-982.5],[-4116.5,-995.5],[-4123.5,-1003.0],[-4136.0,-1017.0],[-4149.5,-1025.5],[-4163.5,-1030.5]];
            /* Helper strip melengkung 3D (auto-outward normal ke NE/Utara +X,-Z!) */
            const mkArcRibbon = (pts, offIn, offOut, y0, y1, withUV = false) => {
              const pos = [], uvs = [], idx = [];
              const norms = pts.map((p, i) => {
                const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(pts.length - 1, i + 1)];
                const dx = p1[0] - p0[0], dz = p1[1] - p0[1], l = Math.hypot(dx, dz) || 1;
                let nx = -dz / l, nz = dx / l;
                if (nx - nz < 0) { nx = -nx; nz = -nz; } // arah +X dan/atau -Z = KELUAR ke S. Parman!
                return [nx, nz];
              });
              const addQuad = (a, b, c, d, u0 = 0, u1 = 1) => {
                const i0 = pos.length / 3;
                pos.push(...a, ...b, ...c, ...d);
                if (withUV) uvs.push(u0, 0, u1, 0, u1, 1, u0, 1);
                idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
              };
              for (let i = 0; i < pts.length - 1; i++) {
                const [nx0, nz0] = norms[i], [nx1, nz1] = norms[i + 1];
                const u0 = i / (pts.length - 1), u1 = (i + 1) / (pts.length - 1);
                const ob0 = [pts[i][0] + nx0 * offOut, y0, pts[i][1] + nz0 * offOut];
                const ob1 = [pts[i+1][0] + nx1 * offOut, y0, pts[i+1][1] + nz1 * offOut];
                const ot0 = [pts[i][0] + nx0 * offOut, y1, pts[i][1] + nz0 * offOut];
                const ot1 = [pts[i+1][0] + nx1 * offOut, y1, pts[i+1][1] + nz1 * offOut];
                const ib0 = [pts[i][0] + nx0 * offIn,  y0, pts[i][1] + nz0 * offIn];
                const ib1 = [pts[i+1][0] + nx1 * offIn,  y0, pts[i+1][1] + nz1 * offIn];
                const it0 = [pts[i][0] + nx0 * offIn,  y1, pts[i][1] + nz0 * offIn];
                const it1 = [pts[i+1][0] + nx1 * offIn,  y1, pts[i+1][1] + nz1 * offIn];
                /* Cek arah normal luar: (ob1 - ob0) x (ot0 - ob0) harus searah (nx0, 0, nz0) */
                const tx = ob1[0] - ob0[0], tz = ob1[2] - ob0[2];
                const cxN = -tz, czN = tx; // (tx,0,tz) x (0,1,0) = (-tz, 0, tx)
                if (cxN * nx0 + czN * nz0 >= 0) {
                  addQuad(ob0, ob1, ot1, ot0, u0, u1);
                  if (!withUV) { addQuad(ot0, ot1, it1, it0); addQuad(ob1, ob0, ib0, ib1); }
                } else {
                  addQuad(ob1, ob0, ot0, ot1, u1, u0);
                  if (!withUV) { addQuad(ot1, ot0, it0, it1); addQuad(ob0, ob1, ib1, ib0); }
                }
              }
              const g = new THREE.BufferGeometry();
              g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
              if (withUV) g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
              g.setIndex(idx); const gn = g.toNonIndexed(); gn.computeVertexNormals(); return gn;
            };
            /* Tekstur Perisai Kaca Frosted-Perak Grid Rapat (1:1 foto siang Alex!) + pendar halus media LED */
            const matNeoShield = mkGlowSignMat(1024, 384, 'neoSohoShieldMat', (c, w, h) => {
              const g = c.createLinearGradient(0, 0, w, h);
              g.addColorStop(0.0, '#cfd8e0'); g.addColorStop(0.45, '#e2e8ee'); g.addColorStop(1.0, '#c0ccd6');
              c.fillStyle = g; c.fillRect(0, 0, w, h);
              /* Grid panel kaca frosted-perak rapat khas perisai Neo Soho */
              c.strokeStyle = 'rgba(105,120,136,0.34)'; c.lineWidth = 2;
              for (let x = 0; x < w; x += 24) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
              for (let y = 0; y < h; y += 20) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
              /* Kilau spekular kaca halus di tepi atas-bawah */
              const hg = c.createLinearGradient(0, 0, 0, h);
              hg.addColorStop(0, 'rgba(255,255,255,0.28)'); hg.addColorStop(0.5, 'rgba(255,255,255,0)'); hg.addColorStop(1, 'rgba(30,50,70,0.18)');
              c.fillStyle = hg; c.fillRect(0, 0, w, h);
            }, 0.28);
            /* Kulit kaca perisai (+1.95 m keluar) + BINGKAI BEZEL PUTIH 3D TEBAL sekeliling perisai (atas, bawah, kiri, kanan!) */
            const gSh = mkArcRibbon(arcPts, 1.4, 2.05, 6.2, 26.2, true);
            const mSh = new THREE.Mesh(gSh, matNeoShield); mSh.receiveShadow = true; scene.add(mSh);
            LMK.put(matWhiteClean, mkArcRibbon(arcPts, 0.8, 2.45, 25.8, 27.1, false), fid); // bezel putih atas
            LMK.put(matWhiteClean, mkArcRibbon(arcPts, 0.8, 2.45, 5.2,  6.4,  false), fid); // bezel putih bawah
            LMK.put(matWhiteClean, cyl(-4095.0, -957.0, 5.2, 21.9, 0.75, 0.75, 8), fid);    // tiang bezel ujung selatan
            LMK.put(matWhiteClean, cyl(-4163.0, -1032.2, 5.2, 21.9, 0.75, 0.75, 8), fid);   // tiang bezel ujung utara

            /* Kanopi Drop-Off Putih Lengkung Bawah + Lobi Kaca Masuk + Logo Coral-Red "neo SOHO" atas & bawah (1:1 foto siang Alex!) */
            LMK.put(matWhiteClean, mkArcRibbon(arcPts.slice(0, 7), 0.2, 6.8, 5.1, 5.85, false), fid);
            for (let i = 0; i < 7; i++) {
              LMK.put(matWhiteClean, cyl(arcPts[i][0] + 4.2, arcPts[i][1] - 3.6, -0.4, 5.6, 0.34, 0.32, 8), fid);
            }
            const matNeoRedWord = mkGlowSignMat(512, 128, 'neoSohoRedWord', (c, w, h) => {
              c.clearRect(0, 0, w, h);
              c.font = '900 84px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
              c.fillStyle = 'rgba(40,12,12,0.4)'; c.fillText('neo SOHO', w * 0.5 + 3, h * 0.54 + 3);
              c.fillStyle = '#e8413a'; c.fillText('neo SOHO', w * 0.5, h * 0.54);
              c.strokeStyle = '#ffffff'; c.lineWidth = 2.5; c.strokeText('neo SOHO', w * 0.5, h * 0.54);
            }, 0.65);
            /* "neo SOHO" merah di parapet atas bahu NE & tepat di atas kanopi drop-off bawah (persis kiri foto siang Alex!) */
            const ryNEns = Math.atan2(0.76, -0.65);
            const gNsTop = new THREE.PlaneGeometry(18.0, 4.4);
            gNsTop.rotateY(ryNEns); gNsTop.translate(-4103.5, 30.6, -982.0);
            scene.add(new THREE.Mesh(gNsTop, matNeoRedWord));
            const gNsBot = new THREE.PlaneGeometry(16.0, 3.8);
            gNsBot.rotateY(ryNEns); gNsBot.translate(-4102.0, 7.6, -984.5);
            scene.add(new THREE.Mesh(gNsBot, matNeoRedWord));

            /* 5) Complimentary Elements Boulevard Neo Soho (1:1 bawah foto malam Alex!): 8 Pylon Totem Putih bertopi merah + Palem & Perdu! */
            for (let i = 0; i < 8; i++) {
              const p = arcPts[i];
              const tx = p[0] + 9.5, tz = p[1] - 8.5;
              const fNt = frame(tx, tz, 0.72);
              LMK.put(matAndesite,   box(fNt, 0, 0, -0.3, 0.95, 1.4, 0.45), -1);
              LMK.put(matWhiteClean, box(fNt, 0, 0, 1.1, 0.84, 5.2, 0.34), -1);
              LMK.put(spbuRed,       box(fNt, 0, 0, 6.3, 0.88, 0.32, 0.38), -1);
              LMK.put(lbGlow,        box(fNt, 0, 0.18, 1.6, 0.52, 4.2, 0.08), -1);
              /* Perdu tropis rimbun di kaki totem */
              const gShr = new THREE.IcosahedronGeometry(1.45, 1); gShr.scale(1.4, 0.75, 1.2); gShr.translate(tx - 1.5, 0.85, tz + 1.5);
              LMK.put((i & 1) ? matLeafL : matLeafD, gShr, -1);
            }
          }

          /* 6) SOHO RESIDENCE (40F, y = 33 -> 170 m — proporsional lebih pendek dari puncak 192 m SOHO Capital, 1:1 FOTO SIANG ALEX!)
                Berdiri persis di tapak asli w662240401 ((-4154.0, -940.6), 76.5m x 18.6m, ang = +0.755 rad):
                - Kerah gelap podium -> WAFFLE-GRID SELULER PERAK-PUTIH 3D MENDALAM (15 kolom x 29 lantai!)
                - MAHKOTA KACA BIRU-KOBALT BERTINGKAT (kiri lebih rendah 166 m, kanan 171 m — persis foto siang!)
                - 15 SIRIP JARUM PUTIH TIPIS menjulang bersih 5 m di atas mahkota biru (berujung LED tipis di malam hari!) */
          {
            const fSr = frame(-4154.0, -940.6, 0.755), hSr = 170;
            const Lsr = 76.5, Wsr = 18.6;
            /* Kerah dasar podium abu-gelap (y = 33 -> 41 m) */
            LMK.put(matDarkCharc,  box(fSr, 0, 0, 33, Lsr + 1.2, 8.2, Wsr + 1.2), fid);
            LMK.put(matWhiteClean, box(fSr, 0, 0, 41.0, Lsr + 1.6, 0.85, Wsr + 1.6), fid);
            /* Badan menara kaca gelap recessed + WAFFLE-GRID KOTAK PERAK-PUTIH 3D MENDALAM (y = 41.5 -> 158 m) */
            LMK.put(w1SkyGlass,    box(fSr, 0, 0, 41.5, Lsr - 1.4, 117.0, Wsr - 1.4), fid);
            for (let y = 45.2; y < 158; y += 3.9) LMK.put(matCp2Silver, box(fSr, 0, 0, y, Lsr + 1.5, 0.76, Wsr + 1.5), fid);
            for (let k = -8; k <= 8; k++) LMK.put(matWhiteClean, box(fSr, k * 4.6, 0, 41.5, 0.82, 117.0, Wsr + 2.0), fid);
            for (const dv of [-5.8, 0, 5.8]) LMK.put(matCoolGrey, box(fSr, 0, dv, 41.5, Lsr + 1.6, 117.0, 0.88), fid);
            /* Mahkota Kaca Biru-Kobalt Bertingkat (persis foto siang Alex: 25% sayap kiri 165.5 m, 75% sayap kanan 171 m!) */
            LMK.put(matSohoBladeGlass, box(fSr, -28.0, 0, 158.0, 20.5, 7.5, Wsr - 0.4), fid);
            LMK.put(matSohoBladeGlass, box(fSr,  10.0, 0, 158.0, 56.5, 13.0, Wsr - 0.4), fid);
            LMK.put(matCoolGrey,       box(fSr, -28.0, 0, 165.5, 21.0, 0.55, Wsr + 0.4), fid);
            LMK.put(matCoolGrey,       box(fSr,  10.0, 0, 171.0, 57.0, 0.55, Wsr + 0.4), fid);
            /* 15 SIRIP JARUM PUTIH TIPIS MENJULANG TAJAM KE LANGIT (persis garis-garis jarum putih di puncak foto siang Alex!) */
            const ledCols = [spbuBlu, matCpEmerald, matSohoVioletLed, spbuBlu, matCpEmerald];
            for (let k = -5; k <= 8; k++) {
              LMK.put(matWhiteClean, box(fSr, k * 4.6, 0, 158.0, 0.34, 17.5, Wsr + 1.2), fid);
              LMK.put(ledCols[Math.abs(k) % ledCols.length], box(fSr, k * 4.6, 0, 175.4, 0.36, 0.65, Wsr + 1.2), fid);
            }
          }
        }

        /* 3) 6-LAYER PLACE RECONSTRUCTION: GARDEN SHOPPING ARCADE (7 BLOK OSM), RUKO TANJUNG DUREN SQUARE (w521136331),
              & MADISON PARK WEST RUKO (w521422985) — BERBASIS BUKTI OSM + FOTO JALAN NYATA (gsa_prop2go, gsa_gandeng, gsa_tu, royal_medit_1):
              - Layer 1: Massa 4 lantai neoklasik Eropa-tropis (H = 14.2 m) + menara KUPOLA SUDUT OKTAGONAL berkubah lonceng terakota-mawar berusuk krem!
              - Layer 2: Plinth kolom granit coklat tua (#5a4a3f), pilar batu kapur krem (#dfd5c2), etalase kaca arkade mundur 1.15 m, rolling door,
                         box meteran PLN, kornis bertumpu konsol ukir, balkon besi tempa hitam Lt. 2, baluster batu Lt. 3, & unit AC outdoor di ceruk balkon!
              - Layer 3: SATU Atlas Papan Nama Komersial 2048x1024 (1 draw call, staticFreeze) berisi 32 merek asli OSM/Google Maps terpasang flush di fascia arkade!
              - Layer 4-6: Promenad paving bata merah herringbone, dinding planter batu slate + palem + pagar perdu, marka parkir + stop roda + noda oli aspal,
                         80+ mobil parkir & 72+ motor parkir, 10 palang boom gate OSM + pos satpam, 3 bilik ATM bercahaya, & halte shuttle! */
        const matGsaLimestone   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdfd5c2, roughness: 0.60, metalness: 0.04 }), 'gsaLime', { scale: 0.36, wetK: 0.20 });
        const matGsaGranite     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x5a4a3f, roughness: 0.36, metalness: 0.14 }), 'gsaGran', { scale: 0.30, wetK: 0.14 });
        const matGsaCupolaDome  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb84d46, roughness: 0.52, metalness: 0.12 }), 'gsaDome', { scale: 0.34, wetK: 0.18 });
        const matGsaRoofGravel  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8a857d, roughness: 0.84, metalness: 0.03 }), 'gsaRoofG', { scale: 0.42, wetK: 0.24 });
        const matGsaEaveClay    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9b5a44, roughness: 0.66, metalness: 0.05 }), 'gsaEave', { scale: 0.38, wetK: 0.22 });
        const matGsaShopGlass   = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x223440, roughness: 0.08, metalness: 0.12, ...w1PO }), 'gsaShopG', { floorH: 3.6, bayW: 2.6, envBoost: 1.55, nightLit: 1.95 });
        const matGsaBrickPaver  = patch(new THREE.MeshStandardMaterial({ color: 0x8d5243, roughness: 0.78, metalness: 0.03 }), 'gsaBrickPv', sh => {
          sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
            vec2 bUv = vWPos.xz * 2.4;
            vec2 bId = floor(bUv), bFr = fract(bUv);
            float bChk = mod(bId.x + bId.y, 2.0);
            float bSeam = step(0.90, bFr.x) + step(0.90, bFr.y);
            float bVar = 0.88 + 0.18 * hash12(bId) + 0.05 * bChk;
            diffuseColor.rgb *= bVar * (1.0 - 0.18 * clamp(bSeam, 0.0, 1.0)) * (1.0 - 0.22 * wetAt(vWPos.xz));`);
        });
        const matGsaSlateWall   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4b4d52, roughness: 0.72, metalness: 0.06 }), 'gsaSlateW', { scale: 0.40, wetK: 0.22 });
        const matCobbleStripe   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x5d6065, roughness: 0.76, metalness: 0.04 }), 'gsaCobbl', { scale: 0.65, wetK: 0.22 });
        const matPodomoroNavy   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1a3052, roughness: 0.38, metalness: 0.26 }), 'podNavy', { scale: 0.28, wetK: 0.16 });
        const matOilStain       = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2c2e31, roughness: 0.88, metalness: 0.02 }), 'gsaOilSt', { scale: 0.50, wetK: 0.12 });
        const matKoiMossStone   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b4239, roughness: 0.84, metalness: 0.04 }), 'koiMossS', { scale: 0.55, wetK: 0.28 });
        const matTribecaCream   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.56, metalness: 0.04 }), 'tribCream', { scale: 0.34, wetK: 0.18 });
        const matTribecaCanopy  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd6dce0, roughness: 0.30, metalness: 0.26 }), 'tribCanp', { scale: 0.30, wetK: 0.16 });
        const matTribecaStageRoof = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x7b5d4e, roughness: 0.62, metalness: 0.10 }), 'tribStgRf', { scale: 0.38, wetK: 0.20 });
        const matTribecaWater   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x134e59, roughness: 0.08, metalness: 0.24 }), 'tribKoiW', { scale: 0.40, wetK: 0.08 });
        const matTribecaGoldKoi = patch(new THREE.MeshStandardMaterial({ color: 0xf47b2a, emissive: 0xd95f18, emissiveIntensity: 0.45, roughness: 0.30, metalness: 0.10 }), 'tribKoi');
        const matFountainGlow   = patch(new THREE.MeshStandardMaterial({ color: 0xf7b6d2, emissive: 0xe85a9c, emissiveIntensity: 0.82, roughness: 0.18, metalness: 0.10 }), 'tribFntG');
        const matTribecaFlower  = patch(new THREE.MeshStandardMaterial({ color: 0xe87ea8, emissive: 0xd65b8c, emissiveIntensity: 0.42, roughness: 0.48, metalness: 0.04 }), 'tribFlw');
        const matTribecaLawn    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b7236, roughness: 0.86, metalness: 0.01 }), 'tribLawn', { scale: 0.45, wetK: 0.24 });
        const matCourtBlue      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2c5c8a, roughness: 0.72, metalness: 0.02 }), 'podCrtBl', { scale: 0.45, wetK: 0.20 });
        const matCourtGreen     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2e6645, roughness: 0.76, metalness: 0.02 }), 'podCrtGr', { scale: 0.45, wetK: 0.20 });
        /* 4 material kendaraan parkir bersih di-batch ke LMK (0 draw call tambahan per mobil/motor!) */
        const matCarWhite       = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe9ecef, roughness: 0.24, metalness: 0.35 }), 'pkCarW', { scale: 0.20, wetK: 0.10 });
        const matCarSilver      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9aa4ae, roughness: 0.22, metalness: 0.55 }), 'pkCarS', { scale: 0.20, wetK: 0.10 });
        const matCarDark        = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.26, metalness: 0.48 }), 'pkCarD', { scale: 0.20, wetK: 0.10 });
        const matCarAccent      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8f292e, roughness: 0.26, metalness: 0.42 }), 'pkCarR', { scale: 0.20, wetK: 0.10 });
        const CAR_MATS = [matCarWhite, matCarSilver, matCarDark, matCarWhite, matCarSilver, matCarAccent];

        /* === LAYER 3: SATU ATLAS PAPAN NAMA KOMERSIAL TERVERIFIKASI OSM/GOOGLE MAPS (32 SLOT, 1 DRAW CALL TOTAL!) === */
        const SIGN_SLOTS = [
          /* 0 */  { id: 'indomaret',   kind: 'indomaret', label: 'Indomaret' },
          /* 1 */  { id: 'alfamart',    kind: 'alfamart',  label: 'Alfamart' },
          /* 2 */  { id: 'familymart',  kind: 'familymart',label: 'FamilyMart' },
          /* 3 */  { id: 'dailymart',   bg: '#1c5c3a', fg: '#ffffff', acc: '#f2c12e', label: 'Daily Mart' },
          /* 4 */  { id: 'bca',         bg: '#004b93', fg: '#ffffff', acc: '#1a85d6', label: 'BCA' },
          /* 5 */  { id: 'mandiri',     bg: '#003a70', fg: '#ffffff', acc: '#f5b31a', label: 'mandiri' },
          /* 6 */  { id: 'bni',         bg: '#006677', fg: '#ffffff', acc: '#f26522', label: 'BNI 46' },
          /* 7 */  { id: 'cimb',        bg: '#7d0f18', fg: '#ffffff', acc: '#d41b2c', label: 'CIMB NIAGA' },
          /* 8 */  { id: 'panin',       bg: '#113b72', fg: '#ffffff', acc: '#4998d6', label: 'PaninBank' },
          /* 9 */  { id: 'danamon',     bg: '#ef7d00', fg: '#ffffff', acc: '#ffd200', label: 'Danamon' },
          /* 10 */ { id: 'maybank',     bg: '#ffc800', fg: '#141414', acc: '#141414', label: 'Maybank' },
          /* 11 */ { id: 'btpn',        bg: '#f26522', fg: '#ffffff', acc: '#004c97', label: 'BTPN' },
          /* 12 */ { id: 'kebhana',     bg: '#00857c', fg: '#ffffff', acc: '#e63946', label: 'KEB Hana Bank' },
          /* 13 */ { id: 'woori',       bg: '#0067b1', fg: '#ffffff', acc: '#5bc2e7', label: 'Woori Saudara' },
          /* 14 */ { id: 'victoria',    bg: '#8a1b26', fg: '#f6d887', acc: '#f6d887', label: 'Bank Victoria' },
          /* 15 */ { id: 'nobu',        bg: '#0d2b5c', fg: '#ffffff', acc: '#1aa6b7', label: 'NOBU BANK' },
          /* 16 */ { id: 'bankdki',     bg: '#c82027', fg: '#ffffff', acc: '#f7941d', label: 'Bank DKI' },
          /* 17 */ { id: 'pointcafe',   bg: '#1b5e3c', fg: '#f7efe0', acc: '#d99b26', label: 'Point Coffee' },
          /* 18 */ { id: 'dominos',     bg: '#005596', fg: '#ffffff', acc: '#e31837', label: "Domino's" },
          /* 19 */ { id: 'phd',         bg: '#c8102e', fg: '#ffffff', acc: '#f5c518', label: 'PHD Pizza' },
          /* 20 */ { id: 'chuanxiang',  bg: '#7d161b', fg: '#f4d27a', acc: '#d9a441', label: 'Chuan Xiang' },
          /* 21 */ { id: 'beardpapa',   bg: '#f3c11a', fg: '#2b1e10', acc: '#2b1e10', label: "Beard Papa's" },
          /* 22 */ { id: 'starbucks',   bg: '#006241', fg: '#ffffff', acc: '#d4e9e2', label: 'STARBUCKS' },
          /* 23 */ { id: 'fore',        bg: '#1c4f38', fg: '#f6f3eb', acc: '#8dc2a0', label: 'fore coffee' },
          /* 24 */ { id: 'chatime',     bg: '#68217a', fg: '#ffffff', acc: '#f082ac', label: 'Chatime' },
          /* 25 */ { id: 'richeese',    bg: '#c81d25', fg: '#ffdf38', acc: '#ffdf38', label: 'Richeese' },
          /* 26 */ { id: 'holland',     bg: '#0f3d7a', fg: '#ffffff', acc: '#f37021', label: 'Holland Bakery' },
          /* 27 */ { id: 'mayapada',    bg: '#143461', fg: '#ffffff', acc: '#e23a3a', label: 'Mayapada Clinic' },
          /* 28 */ { id: 'melange',     bg: '#32292a', fg: '#f2dac8', acc: '#d9a88f', label: 'MELANGE KOREA' },
          /* 29 */ { id: 'vitplus',     bg: '#a81c24', fg: '#ffffff', acc: '#f6d155', label: 'Vit +' },
          /* 30 */ { id: 'cititrans',   bg: '#132f58', fg: '#f4c44e', acc: '#f4c44e', label: 'CITITRANS' },
          /* 31 */ { id: 'pizzabirra',  bg: '#1b1d20', fg: '#f8f6f0', acc: '#d98a36', label: 'pizza e birra' },
        ];
        const SIGN_IDX = Object.fromEntries(SIGN_SLOTS.map((s, i) => [s.id, i]));
        const SIGN_COLS = 4, SIGN_ROWS = 8;
        const matGsaAtlas = mkGlowSignMat(2048, 1024, 'podomoroSignAtlas32', (c, W, H) => {
          const cw = W / SIGN_COLS, ch = H / SIGN_ROWS;
          c.clearRect(0, 0, W, H);
          SIGN_SLOTS.forEach((s, i) => {
            const col = i % SIGN_COLS, row = Math.floor(i / SIGN_COLS);
            const x0 = col * cw, y0 = row * ch;
            c.save(); c.translate(x0, y0);
            if (s.kind === 'indomaret') {
              /* Tri-band ikonik merah-biru-kuning Indomaret (1:1 foto gsa_prop2go.webp!) */
              c.fillStyle = '#0056a3'; c.fillRect(4, 4, cw - 8, ch - 8);
              c.fillStyle = '#d92128'; c.fillRect(4, 4, cw - 8, 22);
              c.fillStyle = '#ffd000'; c.fillRect(4, ch - 24, cw - 8, 20);
              c.fillStyle = '#ffffff'; c.font = '900 54px "Helvetica Neue", Arial, sans-serif';
              c.textAlign = 'center'; c.textBaseline = 'middle';
              c.fillText('Indomaret', cw * 0.5, ch * 0.52);
            } else if (s.kind === 'alfamart') {
              c.fillStyle = '#d61c22'; c.fillRect(4, 4, cw - 8, ch - 8);
              c.fillStyle = '#0b4ea2'; c.fillRect(4, ch - 28, cw - 8, 24);
              c.fillStyle = '#ffd100'; c.fillRect(4, ch - 36, cw - 8, 9);
              c.fillStyle = '#ffffff'; c.font = 'italic 900 52px "Helvetica Neue", Arial, sans-serif';
              c.textAlign = 'center'; c.textBaseline = 'middle';
              c.fillText('Alfamart', cw * 0.5, ch * 0.42);
            } else if (s.kind === 'familymart') {
              c.fillStyle = '#ffffff'; c.fillRect(4, 4, cw - 8, ch - 8);
              c.fillStyle = '#009f4d'; c.fillRect(4, 4, cw - 8, 20);
              c.fillStyle = '#0072bc'; c.fillRect(4, ch - 24, cw - 8, 20);
              c.fillStyle = '#0072bc'; c.font = '900 48px "Helvetica Neue", Arial, sans-serif';
              c.textAlign = 'center'; c.textBaseline = 'middle';
              c.fillText('FamilyMart', cw * 0.5, ch * 0.51);
            } else {
              c.fillStyle = s.bg; c.beginPath(); c.roundRect(4, 5, cw - 8, ch - 10, 8); c.fill();
              c.fillStyle = s.acc; c.fillRect(4, ch - 18, cw - 8, 9);
              c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 3; c.strokeRect(6, 7, cw - 12, ch - 14);
              c.fillStyle = s.fg;
              const fSz = s.label.length > 12 ? 36 : s.label.length > 9 ? 42 : 50;
              c.font = `800 ${fSz}px "Helvetica Neue", Arial, sans-serif`;
              c.textAlign = 'center'; c.textBaseline = 'middle';
              c.fillText(s.label, cw * 0.5, ch * 0.48);
            }
            c.restore();
          });
        }, 0.84, false);

        /* Akumulator 1-draw-call untuk seluruh 36+ papan nama tenant flush di arkade */
        const signPos = [], signNorm = [], signUv = [], signIdx = [];
        const pushAtlasSign = (slotKey, cxS, cyS, czS, nx, nz, wS, hS) => {
          const si = SIGN_IDX[slotKey]; if (si === undefined) return;
          const col = si % SIGN_COLS, row = Math.floor(si / SIGN_COLS);
          const u0 = (col + 0.014) / SIGN_COLS, u1 = (col + 0.986) / SIGN_COLS;
          const vTop = 1 - (row + 0.045) / SIGN_ROWS, vBot = 1 - (row + 0.955) / SIGN_ROWS;
          const rx = nz, rz = -nx; // kanan pengamat dari luar (CCW normal = +N, nol cermin!)
          const hw = wS * 0.5, hh = hS * 0.5;
          const base = signPos.length / 3;
          const pts = [
            [cxS - rx * hw, cyS - hh, czS - rz * hw, u0, vBot],
            [cxS + rx * hw, cyS - hh, czS + rz * hw, u1, vBot],
            [cxS + rx * hw, cyS + hh, czS + rz * hw, u1, vTop],
            [cxS - rx * hw, cyS + hh, czS - rz * hw, u0, vTop],
          ];
          for (const [px, py, pz, pu, pv] of pts) {
            signPos.push(px, py, pz);
            signNorm.push(nx, 0, nz);
            signUv.push(pu, pv);
          }
          signIdx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        };

        /* Helper Menara Kupola Sudut Neoklasik GSA (1:1 foto gsa_tu.jpg, royal_medit_1.jpg, pullman_ext.jpg — kubah lonceng terakota-mawar berusuk krem!) */
        const addGsaCupola = (cxT, czT, yBase, fid, sc = 1.0) => {
          /* Pedestal & tambur oktagonal batu kapur berjendela kaca gelap + pilaster sudut + kornis */
          LMK.put(matGsaLimestone, cyl(cxT, czT, yBase, 0.75, 3.0 * sc, 3.15 * sc, 8), fid);
          LMK.put(matGsaShopGlass, cyl(cxT, czT, yBase + 0.75, 2.55, 2.42 * sc, 2.42 * sc, 8), fid);
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
            const px = cxT + Math.cos(a) * 2.52 * sc, pz = czT + Math.sin(a) * 2.52 * sc;
            LMK.put(matGsaLimestone, box(frame(px, pz, a), 0, 0, yBase + 0.70, 0.44 * sc, 2.75, 0.44 * sc), fid);
          }
          LMK.put(matGsaLimestone, cyl(cxT, czT, yBase + 3.30, 0.52, 2.95 * sc, 2.82 * sc, 12), fid);
          /* Kubah lonceng bertingkat (bell-ogee) warna terakota-mawar + 8 rusuk meridian krem + lentera puncak & finial */
          LMK.put(matGsaCupolaDome, cyl(cxT, czT, yBase + 3.82, 0.95, 2.40 * sc, 2.74 * sc, 14), fid);
          LMK.put(matGsaCupolaDome, cyl(cxT, czT, yBase + 4.77, 0.95, 1.72 * sc, 2.40 * sc, 14), fid);
          LMK.put(matGsaCupolaDome, cyl(cxT, czT, yBase + 5.72, 0.85, 0.92 * sc, 1.72 * sc, 14), fid);
          LMK.put(matGsaCupolaDome, cyl(cxT, czT, yBase + 6.57, 0.55, 0.34 * sc, 0.92 * sc, 12), fid);
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2;
            const fRib = frame(cxT, czT, a);
            LMK.put(matGsaLimestone, box(fRib, 2.50 * sc, 0, yBase + 3.85, 0.20 * sc, 1.05, 0.16 * sc), fid);
            LMK.put(matGsaLimestone, box(fRib, 2.02 * sc, 0, yBase + 4.80, 0.18 * sc, 1.00, 0.14 * sc), fid);
            LMK.put(matGsaLimestone, box(fRib, 1.32 * sc, 0, yBase + 5.72, 0.16 * sc, 0.88, 0.13 * sc), fid);
          }
          LMK.put(matGsaLimestone, cyl(cxT, czT, yBase + 7.12, 0.65, 0.42 * sc, 0.46 * sc, 8), fid);
          LMK.put(w1Bronze,        cyl(cxT, czT, yBase + 7.77, 1.15, 0.06 * sc, 0.18 * sc, 6), fid);
        };

        /* Daftar tenant terverifikasi OSM/Google Maps per blok GSA (fraksi t di sepanjang mainStreetEdge!) */
        const GSA_VERIFIED_SIGNS = {
          w328302953: [
            { t: 0.055, s: 'panin', w: 5.0 },      // n5853348585 Panin Bank
            { t: 0.125, s: 'melange', w: 5.2 },    // n14104829662 MELANGE KOREA
            { t: 0.180, s: 'pointcafe', w: 4.8 },  // n5986028185 Point Cafe
            { t: 0.220, s: 'indomaret', w: 5.2 },  // n5969154849 Indomaret
            { t: 0.275, s: 'vitplus', w: 4.6 },    // Google Maps Vit+
            { t: 0.395, s: 'danamon', w: 5.0 },    // n5899193423 Danamon
            { t: 0.455, s: 'chuanxiang', w: 5.0 }, // n9684379884 Chuan Xiang Pavilion
            { t: 0.505, s: 'btpn', w: 4.6 },       // n6210485398 BTPN
            { t: 0.545, s: 'bni', w: 4.8 },        // Google Maps BNI 46
            { t: 0.595, s: 'kebhana', w: 5.0 },    // n6210485592 KEB Hana
            { t: 0.655, s: 'dominos', w: 5.0 },    // n6210484299 Domino's
            { t: 0.745, s: 'bca', w: 5.0 },        // n5977862786 BCA
            { t: 0.875, s: 'beardpapa', w: 5.2 },  // Google Maps Beard Papa's
          ],
          w521975218: [
            { t: 0.12, s: 'indomaret', w: 5.2 },   // n5380016111 Indomaret (verifikasi foto gsa_prop2go.webp!)
            { t: 0.28, s: 'alfamart', w: 5.0 },    // n5899193422 Alfamart
            /* t = 0.42..0.58: Gerbang Porte-Cochère Lengkung Royal Mediterania (royal_medit_1.jpg!) */
            { t: 0.72, s: 'mandiri', w: 5.0 },     // n6210484300 Bank Mandiri
            { t: 0.82, s: 'mayapada', w: 5.0 },    // n6210485400 Mayapada Clinic
            { t: 0.92, s: 'alfamart', w: 4.8 },    // n6210485397 Alfamart
          ],
          w521136332: [
            { t: 0.28, s: 'maybank', w: 5.0 },     // n5380021883 Maybank
            { t: 0.58, s: 'victoria', w: 5.0 },    // n6210534093 Bank Victoria
          ],
          w521975219: [
            { t: 0.18, s: 'woori', w: 4.8 },       // n6210486393 Woori Saudara
            { t: 0.48, s: 'cititrans', w: 5.2 },   // Google Maps Cititrans Ruko CP
            { t: 0.80, s: 'cimb', w: 5.2 },        // n6210485399 CIMB Niaga
          ],
          w521975220: [
            { t: 0.35, s: 'phd', w: 4.8 },         // n5972645786 PHD
            { t: 0.72, s: 'bca', w: 4.6 },
          ],
          w521422986: [
            { t: 0.35, s: 'melange', w: 4.8 },
            { t: 0.72, s: 'pointcafe', w: 4.6 },
          ],
        };

        for (const gid of ['w328302953', 'w521975218', 'w521136332', 'w521975219', 'w521975220', 'w521422986', 'w521422987']) addDet(gid, ({ r, fid, ring, cx, cz }) => {
          const H = gid === 'w521136332' ? 11.2 : 14.2;
          const inCore = safeInset(ring, 1.15) || safeInset(ring, 0.55) || ring;
          const inUpper = safeInset(ring, 0.48) || ring;
          const inRoof = safeInset(ring, 1.05) || inUpper;

          /* LAYER 1 & 2: Arkade Lantai Dasar Mundur + Fasad Neoklasik 4 Lantai + Pita Jendela 3-Panel + Parapet Klasik */
          LMK.put(matGsaGranite,   ext([ring], -0.4, 0.35), fid);
          LMK.put(matGsaShopGlass, ext([inCore], 0.30, 4.25), fid); // etalase kaca mundur 1.15 m membentuk koridor arkade teduh!
          LMK.put(matGsaLimestone, ext([ring], 3.45, 4.55), fid);   // balok entablatur & fascia tempat papan nama flush!
          /* Lantai 2, 3, 4: jendela kaca gelap mundur + sabuk batu kapur klasik & kornis */
          LMK.put(matGsaShopGlass, ext([inUpper], 4.55, H - 0.55), fid);
          for (const [ya, yb] of [[4.55, 5.10], [7.55, 8.35], [10.85, 11.60], [H - 0.85, H]]) {
            if (yb <= H + 0.05) LMK.put(matGsaLimestone, ext([ring], ya, yb), fid);
          }

          /* Iterasi sisi luar dengan FIX sOut = dot(fE.v, n) >= 0 ? 1 : -1 (NOL lagi sirip putih tembus ke jalan!!) */
          const bEdges = edges(ring, 8);
          let mainStreetEdge = null, bestStreetScore = -1e9;
          for (const e of bEdges) {
            const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
            let nx = e.n[0], nz = e.n[1];
            if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
            const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
            const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
            const nBay = Math.max(2, Math.floor(e.l / 5.4));
            const bayW = e.l / nBay;
            for (let k = 0; k <= nBay; k++) {
              const u = k * bayW;
              /* Plinth kolom granit coklat tua (#5a4a3f, 1:1 gsa_prop2go.webp!) + pilaster batu kapur menerus Lt. 1–4 */
              LMK.put(matGsaGranite,   box(fE, u, sOut * 0.16, -0.35, 0.72, 1.72, 0.74), fid);
              LMK.put(matGsaLimestone, box(fE, u, sOut * 0.14,  1.35, 0.58, H - 1.0, 0.62), fid);
              /* Konsol ukir (scroll corbel) penyangga balkon Lt. 2 di tiap pilaster! */
              LMK.put(matGsaLimestone, box(fE, u, sOut * 0.42,  4.18, 0.34, 0.44, 0.58), fid);
              /* Detail mikro Lt. 1 di dalam arkade: rolling-door hood & box meteran listrik PLN di pilar dalam */
              if (k < nBay && e.l > 18) {
                const um = u + bayW * 0.5;
                if (k % 3 === 1) LMK.put(matCoolGrey, box(fE, um, -sOut * 0.92, 3.15, bayW * 0.72, 0.42, 0.28), fid); // boks rolling door
                if (k % 4 === 0) LMK.put(matCoolGrey, box(fE, u + 0.38, -sOut * 0.18, 1.45, 0.26, 0.42, 0.18), fid); // meteran PLN
                /* Balkon Lt. 2 (pagar besi tempa hitam — 1:1 foto gsa_gandeng.jpg!) & baluster batu Lt. 3 + AC outdoor di ceruk balkon! */
                if (H >= 12.5) {
                  LMK.put(matDarkCharc,    box(fE, um, sOut * 0.52, 5.48, bayW - 0.62, 0.08, 0.08), fid); // rel atas besi tempa Lt. 2
                  LMK.put(matDarkCharc,    box(fE, um, sOut * 0.52, 4.65, bayW - 0.62, 0.08, 0.08), fid); // rel bawah besi tempa Lt. 2
                  LMK.put(matGsaLimestone, box(fE, um, sOut * 0.36, 8.35, bayW - 0.58, 0.88, 0.18), fid); // baluster batu Lt. 3
                  if (k % 2 === 0) {
                    /* Unit kompresor AC outdoor tertata rapi di dalam ceruk balkon (1:1 gsa_prop2go.webp!) */
                    LMK.put(matWhiteClean, box(fE, u + 0.82, -sOut * 0.12, 8.42, 0.78, 0.58, 0.36), fid);
                    LMK.put(matDarkCharc,  box(fE, u + 0.82,  sOut * 0.07, 8.50, 0.40, 0.40, 0.06), fid);
                  }
                }
              }
            }
            /* Kornis balkon proyeksi Lt. 2 + lis genteng terakota miring di puncak fasad */
            if (e.l > 14) {
              LMK.put(matGsaLimestone, box(fE, e.l * 0.5, sOut * 0.48, 4.46, e.l + 0.18, 0.24, 0.92), fid);
              LMK.put(matGsaEaveClay,  box(fE, e.l * 0.5, sOut * 0.24, H + 0.12, e.l + 0.25, 0.68, 1.15), fid);
            }
            const toBlvd = ((-4175 - mx) * nx + (-755 - mz) * nz) / Math.max(1, Math.hypot(-4175 - mx, -755 - mz));
            const sc = toBlvd * e.l;
            if (e.l > 22 && sc > bestStreetScore) { bestStreetScore = sc; mainStreetEdge = { e, nx, nz, fE, sOut }; }
          }

          /* Parapet atap aman-cekung + dek gravel + dinding pemisah unit & chiller AC 100% DI DALAM ATAP (sOut sudah diperbaiki!) */
          LMK.put(matGsaLimestone, hollowParapet(ring, H - 0.50, H + 0.88, 0.0, 0.72), fid);
          LMK.put(matGsaRoofGravel, ext([inRoof], H - 0.12, H + 0.22), fid);

          if (mainStreetEdge) {
            const { e, nx, nz, fE, sOut } = mainStreetEdge;
            const nUnits = Math.max(2, Math.floor(e.l / 11.5));
            const roofDepth = gid === 'w328302953' ? 7.2 : 5.4;
            for (let k = 0; k < nUnits; k++) {
              const u = ((k + 0.5) / nUnits) * e.l;
              const insetV = -sOut * roofDepth; // 100% KE DALAM ATAP!
              LMK.put(matGsaLimestone, box(fE, (k / nUnits) * e.l, insetV, H + 0.22, 0.30, 0.58, roofDepth * 1.45), fid);
              if (k % 2 === 0) {
                LMK.put(matCoolGrey,  box(fE, u, insetV, H + 0.22, 3.8, 0.98, 2.6), fid);
                LMK.put(matDarkCharc, box(fE, u, insetV, H + 1.20, 3.2, 0.14, 2.1), fid);
              } else {
                LMK.put(w1SkyGlass,   box(fE, u, insetV, H + 0.24, 4.6, 0.38, 3.0), fid);
              }
            }
            /* MENARA KUPOLA SUDUT NEOKLASIK (1:1 foto gsa_tu.jpg, royal_medit_1.jpg, pullman_ext.jpg — 100% di dalam sudut atap!) */
            const cupolaFracs = gid === 'w328302953' ? [0.025, 0.34, 0.66, 0.975]
              : gid === 'w521975218' ? [0.045, 0.38, 0.62, 0.955]
              : gid === 'w521975219' ? [0.065, 0.935]
              : gid === 'w521975220' || gid === 'w521422986' ? [0.10, 0.90] : [];
            for (const cf of cupolaFracs) {
              const [cxT, czT] = fE.P(cf * e.l, -sOut * 3.6);
              addGsaCupola(cxT, czT, H + 0.15, fid, gid === 'w521975218' && (cf === 0.38 || cf === 0.62) ? 1.12 : 0.96);
            }
            /* LAYER 3: Papan nama brand terverifikasi OSM/Google Maps terpasang FLUSH di fascia lantai dasar (y = 3.92 m!) */
            const signs = GSA_VERIFIED_SIGNS[gid] || [];
            for (const br of signs) {
              const sx = e.a[0] + (e.b[0] - e.a[0]) * br.t + nx * 0.20;
              const sz = e.a[1] + (e.b[1] - e.a[1]) * br.t + nz * 0.20;
              pushAtlasSign(br.s, sx, 3.84, sz, nx, nz, br.w, 1.06);
            }
            /* GERBANG PORTE-COCHÈRE LENGKUNG PERAK-KACA ROYAL MEDITERANIA + TUNNEL ROYAL (1:1 foto royal_medit_1.jpg!) */
            if (gid === 'w521975218') {
              const uMid = e.l * 0.50;
              /* Apron batu granit terakota melengkung di bawah porte-cochère (bebas jalur lalu lintas!) */
              LMK.put(matGsaBrickPaver, box(fE, uMid, sOut * 4.8, 0.04, 21.0, 0.12, 9.6), fid);
              /* Kanopi perak lengkung ber-louver kaca melengkung lembut keluar 6.2 m (y = 5.4..6.6 m) */
              for (let s = -4; s <= 4; s++) {
                const du = s * 1.9;
                const archH = 6.35 - (s * s) * 0.055;
                LMK.put(matCoolGrey, box(fE, uMid + du, sOut * 3.1, archH, 1.95, 0.18, 6.4), fid);
                LMK.put(w1SkyGlass,  box(fE, uMid + du, sOut * 3.1, archH + 0.16, 1.55, 0.08, 5.6), fid);
              }
              LMK.put(matWhiteClean, box(fE, uMid, sOut * 6.25, 5.45, 17.5, 0.45, 0.42), fid);
              LMK.put(lbGlow,        box(fE, uMid, sOut * 6.0,  5.35, 14.0, 0.12, 0.24), fid);
              /* 4 Kolom ganda klasik penyangga kanopi di atas plinth granit */
              for (const duC of [-7.6, -5.8, 5.8, 7.6]) {
                const [px, pz] = fE.P(uMid + duC, sOut * 5.6);
                LMK.put(matGsaGranite,   cyl(px, pz, 0.08, 1.35, 0.42, 0.46, 10), fid);
                LMK.put(matGsaLimestone, cyl(px, pz, 1.43, 4.10, 0.30, 0.34, 10), fid);
              }
              /* Skylight kaca Tunnel Royal di belakang kanopi & pulau planter bundar + palem di tengah drop-off */
              LMK.put(w1SkyGlass,      box(fE, uMid, -sOut * 1.2, 5.8, 12.0, 1.35, 4.6), fid);
              const [ix, iz] = fE.P(uMid, sOut * 7.1);
              LMK.put(matGsaSlateWall, cyl(ix, iz, 0.04, 0.48, 2.35, 2.50, 16), fid);
              LMK.put(matTribecaLawn,  cyl(ix, iz, 0.50, 0.16, 2.05, 2.05, 16), fid);
              /* Pylon penunjuk arah biru navy Podomoro City + 2 totem kuning-hitam dilarang parkir + pot topiary hitam + cone oranye (royal_medit_1.jpg!) */
              const [pyX, pyZ] = fE.P(uMid - 10.2, sOut * 6.4);
              LMK.put(matPodomoroNavy, box(frame(pyX, pyZ, fE.a), 0, 0, 0.06, 1.15, 3.6, 0.28), fid);
              LMK.put(lbGlow,          box(frame(pyX, pyZ, fE.a), 0, 0, 3.15, 0.92, 0.35, 0.32), fid);
              for (const duT of [-9.4, 9.4]) {
                const [tx, tz] = fE.P(uMid + duT, sOut * 8.4);
                LMK.put(matDarkCharc, cyl(tx, tz, 0.05, 0.55, 0.38, 0.30, 8), fid);
                LMK.put(matLeafD,     cyl(tx, tz, 0.60, 1.35, 0.14, 0.46, 8), fid); // topiary kerucut dalam pot hitam
              }
              for (const duC of [-4.2, -1.8, 1.8, 4.2]) {
                const [cxO, czO] = fE.P(uMid + duC, sOut * 9.5);
                LMK.put(spbuRed,       cyl(cxO, czO, 0.05, 0.62, 0.08, 0.24, 6), fid); // traffic cone oranye
                LMK.put(matWhiteClean, cyl(cxO, czO, 0.32, 0.14, 0.15, 0.18, 6), fid);
              }
            }
          }
        });

        /* 3A) RUKO TANJUNG DUREN SQUARE (w521136331 — FamilyMart, Chatime, NOBU, Fore, Bank DKI, Richeese, Bakso Samanhudi!)
               & MADISON WEST COMMERCIAL #2 (w521422985) — 4-LANTAI RUKO JAKARTA BARAT OTENTIK! */
        for (const rukoId of ['w521136331', 'w521422985']) addDet(rukoId, ({ r, fid, ring, cx, cz }) => {
          const H = rukoId === 'w521136331' ? 14.5 : 14.0;
          const inCore = safeInset(ring, 0.85) || ring;
          const inRoof = safeInset(ring, 1.0) || inCore;
          LMK.put(matAndesite,     ext([ring], -0.4, 0.45), fid);
          LMK.put(matGsaShopGlass, ext([inCore], 0.40, 4.10), fid);
          LMK.put(matGsaLimestone, ext([ring], 3.70, 4.45), fid);
          LMK.put(matGsaShopGlass, ext([inCore], 4.45, H - 0.55), fid);
          for (const [ya, yb] of [[4.45, 5.00], [7.70, 8.35], [11.00, 11.65], [H - 0.65, H + 0.55]]) {
            if (yb <= H + 0.6) LMK.put(matGsaLimestone, ext([ring], ya, yb), fid);
          }
          LMK.put(matGsaRoofGravel, ext([inRoof], H - 0.10, H + 0.22), fid);
          /* Toren air stainless & chiller AC khas ruko Jakarta di atas dak atap */
          const fRk = frame(cx, cz, 0.01);
          for (let k = -3; k <= 3; k++) {
            LMK.put(matCoolGrey, cyl(...fRk.P(k * 6.0, 2.6), H + 0.22, 1.45, 0.62, 0.64, 10), fid);
            LMK.put(matWhiteClean, box(fRk, k * 6.0, -2.0, H + 0.22, 1.4, 0.85, 0.8), fid);
          }
          /* Pilaster ruko 4.8 m + kanopi beton + papan nama tenant terverifikasi OSM di sisi jalan utama */
          let bestE = null, bestL = 0;
          for (const e of edges(ring, 8)) {
            const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
            let nx = e.n[0], nz = e.n[1];
            if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
            const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
            const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
            const nB = Math.max(2, Math.floor(e.l / 4.8));
            for (let k = 0; k <= nB; k++) {
              LMK.put(matGsaLimestone, box(fE, (k / nB) * e.l, sOut * 0.12, -0.3, 0.48, H + 0.5, 0.52), fid);
            }
            if (e.l > 25) {
              LMK.put(matDarkCharc, box(fE, e.l * 0.5, sOut * 0.85, 4.58, e.l, 0.22, 1.70), fid);
              /* Pilih sisi menghadap Jl. Tanjung Duren Raya (utara, nz < -0.5) untuk w521136331, atau selatan (nz > 0.5) untuk w521422985 */
              const dirOk = rukoId === 'w521136331' ? (nz < -0.5) : (nz > 0.5);
              if (dirOk && e.l > bestL) { bestL = e.l; bestE = { e, nx, nz }; }
            }
          }
          if (bestE && rukoId === 'w521136331') {
            const { e, nx, nz } = bestE;
            const tdSigns = [
              { t: 0.08, s: 'richeese' }, { t: 0.24, s: 'bankdki' }, { t: 0.42, s: 'fore' },
              { t: 0.56, s: 'nobu' }, { t: 0.72, s: 'chatime' }, { t: 0.90, s: 'familymart' },
            ];
            for (const br of tdSigns) {
              const sx = e.a[0] + (e.b[0] - e.a[0]) * br.t + nx * 0.20;
              const sz = e.a[1] + (e.b[1] - e.a[1]) * br.t + nz * 0.20;
              pushAtlasSign(br.s, sx, 3.96, sz, nx, nz, 4.4, 1.04);
            }
          }
        });

        /* Papan nama ritel terverifikasi OSM di arkade lantai dasar MGR 1 (Starbucks, Alfamart, Indomaret, Daily Mart, Panin, Holland Bakery) & Madison West */
        pushAtlasSign('starbucks',  -4323.1, 3.85, -1040.2,  0, -1, 4.6, 1.05); // n5380389141 MGR 1 Utara
        pushAtlasSign('alfamart',   -4362.2, 3.85, -1040.2,  0, -1, 4.8, 1.05); // n5830902685 MGR 1 Utara
        pushAtlasSign('alfamart',   -4344.1, 3.85,  -935.2,  0,  1, 4.8, 1.05); // n5407234844 MGR 1 Selatan
        pushAtlasSign('indomaret',  -4301.1, 3.85,  -935.2,  0,  1, 4.8, 1.05); // n5899193420 MGR 1 Selatan
        pushAtlasSign('dailymart',  -4284.8, 3.85,  -935.2,  0,  1, 4.4, 1.05); // n5899193421 MGR 1 Selatan
        pushAtlasSign('panin',      -4271.2, 3.85,  -960.4,  1,  0, 4.6, 1.05); // n5863065327 MGR 1 Timur
        pushAtlasSign('holland',    -4386.6, 3.85,  -977.1, -1,  0, 4.8, 1.05); // n6210484492 MGR 1 Barat
        pushAtlasSign('familymart', -4354.8, 3.85,  -814.5,  0,  1, 4.6, 1.05); // n11347576231 MGR 2 Tengah
        pushAtlasSign('indomaret',  -4312.0, 3.85,  -574.8,  0,  1, 4.6, 1.05); // Madison Park West

        /* 3B) TRIBECA TERRACE PROMENADE DECK (w563917064, own:true — 1:1 DEK KREM PANJANG PEMISAH GSA & TRIBECA PARK!):
               - Galeri ritel hangat + cove LED soffit bawah + dek travertine (y = 10.2 m) ber-garis dilatasi, skylight ber-mullion putih,
                 bak tanaman kayu-batu panjang dengan kursi, & tangga lengkung megah turun ke Tribeca Park! */
        addDet('w563917064', ({ r, fid, ring }) => {
          const H = 10.2;
          const inCore = safeInset(ring, 0.65) || ring;
          LMK.put(matAndesite,    ext([ring], -0.4, 0.7), fid);
          LMK.put(matGsaShopGlass,ext([inCore], 0.6, H - 0.8), fid);
          LMK.put(matTribecaCream,ext([ring], 4.6, 5.25), fid);
          LMK.put(matTribecaCream,ext([ring], H - 0.75, H + 0.15), fid);
          LMK.put(w1SkyGlass,     hollowParapet(ring, H + 0.15, H + 1.25, 0.0, 0.24), fid);
          LMK.put(w1Bronze,       hollowParapet(ring, H + 1.22, H + 1.38, 0.02, 0.28), fid);
          const fDeck = frame(-4140.0, -718.0, -0.835);
          for (let du = -62; du <= 62; du += 7.5) {
            LMK.put(matTribecaCream, box(fDeck, du, 6.4, -0.2, 0.62, H - 0.4, 0.62), fid);
            LMK.put(matTribecaCream, box(fDeck, du, 0.0, H + 0.16, 0.18, 0.04, 13.4), fid);
          }
          /* Pita LED soffit hangat di bawah bibir dek menghadap Tribeca Park */
          LMK.put(lbGlow, box(fDeck, 0, 6.55, H - 0.78, 126.0, 0.10, 0.18), fid);
          for (const du of [-42, -16, 12, 38]) {
            LMK.put(w1SkyGlass,    box(fDeck, du, -0.8, H + 0.18, 14.0, 0.42, 3.8), fid);
            LMK.put(matWhiteClean, box(fDeck, du, -0.8, H + 0.60, 14.2, 0.12, 4.0), fid);
            for (const dm of [-4.5, 0, 4.5]) LMK.put(matWhiteClean, box(fDeck, du + dm, -0.8, H + 0.56, 0.16, 0.14, 3.9), fid);
            /* Bak tanaman kayu-batu panjang dengan bangku di sisi taman dek atas */
            LMK.put(woodLM,   box(fDeck, du, 4.4, H + 0.16, 9.5, 0.52, 1.35), fid);
            LMK.put(matLeafL, box(fDeck, du, 4.4, H + 0.66, 8.8, 0.56, 0.95), fid);
          }
          /* Haluan lengkung krem-travertine & tangga undak megah turun ke Tribeca Park (-4187, -666.5) */
          LMK.put(matTribecaCream, cyl(-4187.0, -666.5, -0.3, H + 0.45, 9.8, 9.8, 22), fid);
          LMK.put(w1SkyGlass,      cyl(-4187.0, -666.5, H + 0.15, 1.15, 9.6, 9.6, 22), fid);
          const fStair = frame(-4175.5, -666.0, -0.82);
          for (let s = 0; s < 12; s++) {
            LMK.put(matTribecaCream, box(fStair, s * 0.72, 0, 0.28 + s * 0.78, 0.80, 0.78, 5.2), fid);
          }
        });

        /* 3C) 3 PAVILIUN ALFRESCO RESMI DI DALAM TRIBECA PARK (own:true — 1:1 foto tribeca_1.jpg & tribeca_2.jpg!):
               - w328302951: Paviliun Panggung Oval Amfiteater & Dragon & Cow (-4132.4, -686.7)
               - w328302952: Paviliun Kuliner 2 Lantai Kitchenette & Pizza E Birra (-4054.7, -754.6) + papan 3D "pizza e birra" + atap batu sirap!
               - w565846191: Paviliun Kafe Kaca-Perunggu Union & Steak 21 (-4138.0, -641.3) */
        addDet('w328302951', ({ fid, ring }) => {
          const H = 6.2;
          const inCore = safeInset(ring, 0.45) || ring;
          LMK.put(matAndesite,        ext([ring], -0.3, 0.55), fid);
          LMK.put(matGsaShopGlass,    ext([inCore], 0.50, H - 0.55), fid);
          LMK.put(woodLM,             ext([ring], H - 0.65, H - 0.10), fid);
          LMK.put(matTribecaStageRoof,ext([ring], H - 0.10, H + 0.55), fid);
          LMK.put(matTribecaStageRoof,ext([safeInset(ring, 1.4) || inCore], H + 0.55, H + 1.15), fid);
          LMK.put(w1Bronze,           hollowParapet(ring, H + 0.35, H + 0.72, 0.0, 0.35), fid);
          for (const e of edges(ring, 2.5)) {
            LMK.put(woodLM, box(e.fr, e.l * 0.5, -0.18, 0.55, 0.24, H - 1.1, 0.32), fid);
          }
        });
        addDet('w328302952', ({ fid, ring, cx, cz }) => {
          const H = 9.0;
          const inCore = safeInset(ring, 0.85) || ring;
          const inTop = safeInset(ring, 1.7) || inCore;
          /* Lantai 1: teras dek kayu & kolom batu alam rustic + kaca kuliner hangat (1:1 foto tribeca_1.jpg!) */
          LMK.put(woodLM,          ext([ring], -0.2, 0.52), fid);
          LMK.put(matGsaShopGlass, ext([inCore], 0.52, 4.35), fid);
          LMK.put(matKoiMossStone, ext([ring], 4.25, 4.75), fid);
          LMK.put(woodLM,          ext([ring], 4.75, 4.98), fid);
          /* Lantai 2: teras alfresco berpagar kaca + atap sirap batu bertingkat overhang lebar */
          LMK.put(w1SkyGlass,         hollowParapet(ring, 4.98, 6.05, 0.0, 0.22), fid);
          LMK.put(matGsaShopGlass,    ext([inTop], 4.98, H - 0.45), fid);
          LMK.put(matTribecaStageRoof,ext([inCore], H - 0.45, H + 0.55), fid);
          LMK.put(matTribecaStageRoof,ext([inTop], H + 0.55, H + 1.35), fid);
          LMK.put(w1SkyGlass,         cyl(cx, cz, H + 1.25, 0.55, 4.5, 3.8, 16), fid);
          for (const e of edges(ring, 4)) {
            const nP = Math.max(2, Math.floor(e.l / 4.0));
            for (let k = 0; k <= nP; k++) LMK.put(matKoiMossStone, box(e.fr, (k / nP) * e.l, -0.22, 0.50, 0.42, 4.25, 0.46), fid);
          }
          /* Papan 3D "pizza e birra" putih terang menghadap air terjun batu & kolam koi (1:1 tribeca_1.jpg!) */
          pushAtlasSign('pizzabirra', cx - 10.6, 5.45, cz + 7.2, -0.78, 0.62, 5.4, 1.15);
        });
        addDet('w565846191', ({ fid, ring, cx, cz }) => {
          const H = 7.2;
          const inCore = safeInset(ring, 0.40) || ring;
          LMK.put(woodLM,          ext([ring], -0.2, 0.45), fid);
          LMK.put(matGsaShopGlass, ext([inCore], 0.45, H - 0.55), fid);
          LMK.put(matGsaLimestone, ext([ring], 3.8, 4.22), fid);
          LMK.put(w1Bronze,        ext([ring], H - 0.55, H + 0.15), fid);
          LMK.put(matDarkCharc,    ext([inCore], H + 0.15, H + 0.65), fid);
          for (const e of edges(ring, 3.5)) {
            const nP = Math.max(2, Math.floor(e.l / 3.6));
            for (let k = 0; k <= nP; k++) LMK.put(matGsaLimestone, box(e.fr, (k / nP) * e.l, -0.15, 0.45, 0.36, H - 0.9, 0.42), fid);
          }
          const fU = frame(cx + 4.8, cz - 2.4, 0.36);
          LMK.put(woodLM, box(fU, 0, 0, 0.22, 6.4, 0.16, 12.5), fid);
          for (let k = -5; k <= 5; k++) LMK.put(w1Bronze, box(fU, 0, k * 1.15, 3.25, 6.2, 0.12, 0.16), fid);
          for (const dv of [-5.8, 0, 5.8]) LMK.put(w1Bronze, cyl(...fU.P(2.9, dv), 0.25, 3.05, 0.12, 0.12, 6), fid);
        });

        /* Finalisasi SATU Mesh Atlas Papan Nama Komersial (1 draw call untuk seluruh 32+ ruko & kafe, staticFreeze!) */
        if (signPos.length > 0) {
          const gAtlas = new THREE.BufferGeometry();
          gAtlas.setAttribute('position', new THREE.Float32BufferAttribute(signPos, 3));
          gAtlas.setAttribute('normal', new THREE.Float32BufferAttribute(signNorm, 3));
          gAtlas.setAttribute('uv', new THREE.Float32BufferAttribute(signUv, 2));
          gAtlas.setIndex(signIdx);
          const mAtlas = new THREE.Mesh(gAtlas, matGsaAtlas);
          mAtlas.receiveShadow = true; mAtlas.renderOrder = 2; mAtlas.userData.staticFreeze = true;
          scene.add(mAtlas);
        }

        /* 4) TRIBECA PARK OASIS + PULLMAN FORECOURT + GSA BOULEVARD + APARTMENT STREETSCAPE (LAYERS 4, 5 & 6!): */
        ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
        window.__EXTRA_SHRUBS = window.__EXTRA_SHRUBS || [];
        const addParkTree = (px, pz, sp, sc, rPad = 1.15, protMode = 2) => {
          ctx.state.EXTRA_TREES.push([px, pz, sp, sc, rPad, protMode]);
        };
        const addParkSeat = (sx, sy, sz, yaw, kind = 'bench') => {
          if (WORLD_ANCHORS && WORLD_ANCHORS.seats) {
            WORLD_ANCHORS.seats.push({ x: sx, y: sy, z: sz, yaw, kind, occ: -1 });
          }
        };
        const addTeakBench = (bx, bz, ang, y0 = 0.28, seatsKind = 'bench') => {
          const fB = frame(bx, bz, ang);
          LMK.put(matAndesite, box(fB, -0.82, 0, y0, 0.16, 0.42, 0.56), -1);
          LMK.put(matAndesite, box(fB,  0.82, 0, y0, 0.16, 0.42, 0.56), -1);
          LMK.put(woodLM,      box(fB,  0,    0, y0 + 0.42, 2.2, 0.09, 0.56), -1);
          LMK.put(woodLM,      box(fB,  0, -0.24, y0 + 0.66, 2.2, 0.26, 0.08), -1);
          const faceYaw = Math.atan2(-fB.v[1], fB.v[0]);
          for (const du of [-0.52, 0.52]) {
            const [sx, sz] = fB.P(du, 0.12);
            addParkSeat(sx, y0 + 0.04, sz, faceYaw, seatsKind);
          }
        };
        const addCafeUmbrella = (ux, uz, y0 = 0.28, colMat = matTribecaCream) => {
          LMK.put(matDarkCharc, cyl(ux, uz, y0, 0.08, 0.35, 0.38, 8), -1);
          LMK.put(w1Bronze,     cyl(ux, uz, y0 + 0.08, 2.45, 0.05, 0.05, 6), -1);
          LMK.put(woodLM,       cyl(ux, uz, y0 + 0.72, 0.06, 0.58, 0.58, 10), -1);
          const gU = new THREE.ConeGeometry(1.75, 0.48, 8);
          gU.translate(ux, y0 + 2.55, uz);
          LMK.put(colMat, gU, -1);
        };
        const addGardenBollard = (lx, lz, y0 = 0.28) => {
          LMK.put(matDarkCharc, cyl(lx, lz, y0, 0.88, 0.11, 0.11, 8), -1);
          LMK.put(lbGlow,       cyl(lx, lz, y0 + 0.88, 0.22, 0.10, 0.10, 8), -1);
          LMK.put(matDarkCharc, cyl(lx, lz, y0 + 1.10, 0.06, 0.12, 0.12, 8), -1);
        };
        /* Lampu jalan antik besi cor hitam lengan ganda khas GSA (verifikasi foto gsa_prop2go.webp & gsa_gandeng.jpg!) */
        const addGsaVintageLamp = (lx, lz, ang, y0 = 0.16) => {
          const fL = frame(lx, lz, ang);
          LMK.put(matDarkCharc, cyl(lx, lz, y0, 0.85, 0.16, 0.22, 8), -1);
          LMK.put(matDarkCharc, cyl(lx, lz, y0 + 0.85, 4.15, 0.075, 0.11, 8), -1);
          LMK.put(matDarkCharc, box(fL, 0, 0, y0 + 4.88, 1.45, 0.08, 0.08), -1);
          for (const du of [-0.66, 0.66]) {
            const [gx, gz] = fL.P(du, 0);
            LMK.put(lbGlow,       cyl(gx, gz, y0 + 4.94, 0.34, 0.18, 0.13, 8), -1);
            LMK.put(matDarkCharc, cyl(gx, gz, y0 + 5.28, 0.14, 0.04, 0.22, 8), -1);
          }
        };
        /* Mobil parkir realistis multi-bagian (bodi MPV/SUV + kabin kaca + 4 roda + lampu — di-batch 100% ke LMK!) */
        const addParkedCar = (px, pz, ang, colorIdx = 0, y0 = 0.05) => {
          const fC = frame(px, pz, ang);
          const bodyM = CAR_MATS[Math.abs(colorIdx) % CAR_MATS.length];
          const isSuv = (colorIdx % 3 === 1);
          const L = isSuv ? 4.45 : 4.15, W = isSuv ? 1.82 : 1.72, hB = isSuv ? 0.84 : 0.72, hCab = isSuv ? 0.64 : 0.56;
          LMK.put(bodyM,        box(fC, 0, 0, y0 + 0.28, L, hB, W), -1);
          LMK.put(bodyM,        box(fC, -0.22, 0, y0 + 0.28 + hB, L * 0.58, hCab, W * 0.86), -1);
          LMK.put(matDarkCharc, box(fC, -0.20, 0, y0 + 0.30 + hB, L * 0.54, hCab * 0.74, W * 0.89), -1);
          for (const [wu, wv] of [[-1.32, -0.82], [-1.32, 0.82], [1.32, -0.82], [1.32, 0.82]]) {
            LMK.put(matDarkCharc, box(fC, wu, wv, y0 + 0.02, 0.64, 0.56, 0.22), -1);
          }
          LMK.put(lbGlow,  box(fC,  L * 0.50, 0, y0 + 0.62, 0.06, 0.18, W * 0.76), -1);
          LMK.put(spbuRed, box(fC, -L * 0.50, 0, y0 + 0.64, 0.06, 0.18, W * 0.74), -1);
        };
        /* Motor parkir kompak khas Jakarta (bodi + jok + stang + 2 roda) */
        const addParkedMoto = (px, pz, ang, colorIdx = 0, y0 = 0.05) => {
          const fM = frame(px, pz, ang);
          const bodyM = colorIdx % 3 === 0 ? matCarDark : colorIdx % 3 === 1 ? matCarWhite : spbuRed;
          LMK.put(matDarkCharc, box(fM, -0.58, 0, y0 + 0.02, 0.44, 0.44, 0.14), -1);
          LMK.put(matDarkCharc, box(fM,  0.58, 0, y0 + 0.02, 0.44, 0.44, 0.14), -1);
          LMK.put(bodyM,        box(fM,  0.04, 0, y0 + 0.34, 1.38, 0.44, 0.38), -1);
          LMK.put(matDarkCharc, box(fM, -0.18, 0, y0 + 0.76, 0.68, 0.14, 0.32), -1);
          LMK.put(matCoolGrey,  box(fM,  0.52, 0, y0 + 0.92, 0.12, 0.14, 0.66), -1);
        };
        /* Palang parkir otomatis (boom gate) + pos satpam + bollard kuning-hitam di koordinat lift_gate OSM! */
        const addBoomGate = (gx, gz, ang, y0 = 0.04) => {
          const fG = frame(gx, gz, ang);
          /* Pos satpam modern kaca gelap + atap overhang */
          LMK.put(matDarkCharc,  box(fG, -2.55, 0, y0, 1.75, 2.45, 1.55), -1);
          LMK.put(w1SkyGlass,    box(fG, -2.55, 0, y0 + 1.05, 1.82, 1.05, 1.62), -1);
          LMK.put(matWhiteClean, box(fG, -2.55, 0, y0 + 2.45, 2.45, 0.22, 2.25), -1);
          /* Box motor palang oranye-kuning + lengan palang garis merah-putih */
          LMK.put(spbuYel,       box(fG, -1.25, 0, y0, 0.40, 1.08, 0.36), -1);
          LMK.put(matWhiteClean, box(fG,  0.65, 0, y0 + 0.88, 3.60, 0.10, 0.08), -1);
          for (const du of [-0.55, 0.45, 1.45, 2.25]) {
            LMK.put(spbuRed, box(fG, du, 0, y0 + 0.87, 0.42, 0.12, 0.10), -1);
          }
          /* Speed bump kuning-hitam */
          LMK.put(spbuYel, box(fG, 0.65, 0.85, y0, 3.8, 0.08, 0.36), -1);
        };
        /* Bilik ATM Center bercahaya (BCA / Mandiri / Permata / CIMB di koordinat ATM OSM!) */
        const addAtmBooth = (ax, az, ang, nMachines = 2, y0 = 0.06) => {
          const fA = frame(ax, az, ang), W = 1.6 + nMachines * 1.15;
          LMK.put(matAndesite,  box(fA, 0, 0, y0, W + 0.4, 0.16, 2.6), -1);
          LMK.put(w1SkyGlass,   box(fA, 0, 0, y0 + 0.16, W, 2.55, 2.2), -1);
          LMK.put(matPodomoroNavy, box(fA, 0, 0, y0 + 2.70, W + 0.3, 0.62, 2.45), -1);
          LMK.put(lbGlow,       box(fA, 0, 1.24, y0 + 2.86, W - 0.1, 0.24, 0.08), -1);
          for (let k = 0; k < nMachines; k++) {
            const du = -((nMachines - 1) * 0.5) * 1.05 + k * 1.05;
            LMK.put(k === 0 ? spbuBlu : k === 1 ? spbuYel : matCpEmerald, box(fA, du, -0.45, y0 + 0.22, 0.62, 1.68, 0.65), -1);
            LMK.put(lbGlow, box(fA, du, -0.10, y0 + 1.18, 0.42, 0.34, 0.06), -1);
          }
        };
        /* Tumpukan galon air 19L biru + krat minuman & tempat sampah abu di dekat minimarket / loading dock */
        const addServiceProps = (px, pz, ang, y0 = 0.14) => {
          const fS = frame(px, pz, ang);
          for (let g = 0; g < 3; g++) {
            const [gx, gz] = fS.P(-0.55 + g * 0.38, 0);
            LMK.put(matCyanGlass, cyl(gx, gz, y0, 0.48, 0.14, 0.14, 8), -1); // galon air biru
          }
          LMK.put(spbuRed,      box(fS, 0.85, 0, y0, 0.58, 0.42, 0.42), -1); // krat minuman merah
          LMK.put(spbuBlu,      box(fS, 0.85, 0, y0 + 0.42, 0.58, 0.40, 0.42), -1); // krat biru bertumpuk
          LMK.put(matDarkCharc, box(fS, 1.65, 0, y0, 0.52, 0.86, 0.46), -1); // tong sampah persegi GSA
        };

        if (cp) {
          const addOrganicPad = (ptsXZ, y0, h, mat, fidId = cp.fid) => {
            const sh = new THREE.Shape();
            const n = ptsXZ.length;
            for (let i = 0; i < n; i++) {
              const p0 = ptsXZ[(i - 1 + n) % n], p1 = ptsXZ[i], p2 = ptsXZ[(i + 1) % n];
              const ax = p1[0] + (p0[0] - p1[0]) * 0.28, az = p1[1] + (p0[1] - p1[1]) * 0.28;
              const bx = p1[0] + (p2[0] - p1[0]) * 0.28, bz = p1[1] + (p2[1] - p1[1]) * 0.28;
              if (i === 0) sh.moveTo(ax, -az); else sh.lineTo(ax, -az);
              sh.quadraticCurveTo(p1[0], -p1[1], bx, -bz);
            }
            sh.closePath();
            const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 8 });
            g.rotateX(-Math.PI * 0.5);
            g.translate(0, y0, 0);
            LMK.put(mat, g, fidId);
          };

          /* 1) Pelataran dasar travertine Tribeca Park mengikuti poligon asli w277749225 */
          const tribBasePts = [
            [-4178, -658], [-4148, -622], [-4112, -622], [-4072, -640], [-4046, -670],
            [-4035, -708], [-4036, -752], [-4052, -786], [-4084, -772], [-4124, -726], [-4168, -678]
          ];
          addOrganicPad(tribBasePts, 0.14, 0.14, matTribecaCream);

          /* 2) Teras Rumput Organik Berundak ber-LED bawah (1:1 foto pullman_tribeca.jpg!) */
          const lawnPatches = [
            [[-4166, -654], [-4154, -636], [-4134, -660], [-4148, -674]],
            [[-4126, -652], [-4108, -636], [-4094, -646], [-4108, -662]],
            [[-4062, -666], [-4046, -664], [-4038, -692], [-4058, -696]],
            [[-4118, -714], [-4102, -698], [-4084, -706], [-4104, -726]],
            [[-4066, -712], [-4042, -706], [-4040, -728], [-4064, -728]],
            [[-4156, -688], [-4144, -700], [-4128, -692], [-4146, -678]],
            [[-4108, -746], [-4090, -766], [-4076, -756], [-4094, -738]],
          ];
          for (const lp of lawnPatches) {
            addOrganicPad(lp, 0.28, 0.18, matTribecaCream);
            const cL = centroid(lp);
            const lpLed = lp.map(p => [cL[0] + (p[0] - cL[0]) * 0.96, cL[1] + (p[1] - cL[1]) * 0.96]);
            addOrganicPad(lpLed, 0.44, 0.05, lbGlow); // garis lampu LED tepi teras rumput!
            const lpIn = lp.map(p => [cL[0] + (p[0] - cL[0]) * 0.87, cL[1] + (p[1] - cL[1]) * 0.87]);
            addOrganicPad(lpIn, 0.46, 0.22, matTribecaLawn);
          }

          /* 3) ICONIC HALF-MOON TRIBECA AMPHITHEATER (-4122.5, -685.5, R = 14.8 m) */
          {
            const [ax, az] = [-4122.5, -685.5];
            const ampAng = 0.08;
            LMK.put(matTribecaCream, cyl(ax, az, 0.26, 0.16, 15.6, 15.8, 32), cp.fid);
            LMK.put(matAndesite,     cyl(ax, az, 0.34, 0.12, 14.8, 15.0, 32), cp.fid);
            LMK.put(woodLM,          cyl(ax - 4.2, az, 0.44, 0.42, 5.8, 6.1, 24), cp.fid);
            LMK.put(lbGlow,          cyl(ax - 4.2, az, 0.84, 0.06, 5.9, 5.9, 24), cp.fid);
            const mkAmpTier = (rIn, rOut, y0, h, a0, a1, segs = 20) => {
              const pos = [], idx = [];
              const q = (a, b, c, d) => { const i = pos.length / 3; pos.push(...a, ...b, ...c, ...d); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
              for (let i = 0; i < segs; i++) {
                const ta = a0 + (i / segs) * (a1 - a0), tb = a0 + ((i + 1) / segs) * (a1 - a0);
                const ca = Math.cos(ta), sa = Math.sin(ta), cb = Math.cos(tb), sb = Math.sin(tb);
                const ob0 = [ax + ca * rOut, y0, az + sa * rOut], ob1 = [ax + cb * rOut, y0, az + sb * rOut];
                const ot0 = [ax + ca * rOut, y0 + h, az + sa * rOut], ot1 = [ax + cb * rOut, y0 + h, az + sb * rOut];
                const ib0 = [ax + ca * rIn, y0, az + sa * rIn], ib1 = [ax + cb * rIn, y0, az + sb * rIn];
                const it0 = [ax + ca * rIn, y0 + h, az + sa * rIn], it1 = [ax + cb * rIn, y0 + h, az + sb * rIn];
                q(ob0, ot0, ot1, ob1); q(ib1, it1, it0, ib0); q(it0, it1, ot1, ot0);
              }
              const g = new THREE.BufferGeometry();
              g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
              g.setIndex(idx); const gn = g.toNonIndexed(); gn.computeVertexNormals(); return gn;
            };
            for (let t = 0; t < 4; t++) {
              const rIn = 8.4 + t * 1.45, rOut = rIn + 1.38, yT = 0.46 + t * 0.34;
              LMK.put(matTribecaCream, mkAmpTier(rIn, rOut, 0.42, yT - 0.42 + 0.24, -1.28 + ampAng, 1.28 + ampAng, 18), cp.fid);
              LMK.put(woodLM,          mkAmpTier(rIn + 0.08, rOut - 0.12, yT + 0.24, 0.08, -1.26 + ampAng, 1.26 + ampAng, 18), cp.fid);
              for (let k = 0; k < 5; k++) {
                const aS = -1.05 + ampAng + (k / 4) * 2.10;
                const rS = (rIn + rOut) * 0.5;
                const sx = ax + Math.cos(aS) * rS, sz = az + Math.sin(aS) * rS;
                addParkSeat(sx, yT - 0.10, sz, Math.atan2(-(az - sz), (ax - 4.2) - sx), 'amphi');
              }
            }
            {
              const rCan = 14.9, aMin = -1.52 + ampAng, aMax = 1.52 + ampAng, segs = 22;
              const pos = [], idx = [];
              const q = (a, b, c, d) => { const i = pos.length / 3; pos.push(...a, ...b, ...c, ...d); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
              for (let i = 0; i < segs; i++) {
                const ta = aMin + (i / segs) * (aMax - aMin), tb = aMin + ((i + 1) / segs) * (aMax - aMin);
                const ca = Math.cos(ta), sa = Math.sin(ta), cb = Math.cos(tb), sb = Math.sin(tb);
                const cTop = [ax - 1.5, 7.65, az], cBot = [ax - 1.5, 7.30, az];
                const ma = [ax + ca * rCan * 0.55, 7.15, az + sa * rCan * 0.55];
                const mb = [ax + cb * rCan * 0.55, 7.15, az + sb * rCan * 0.55];
                const oa = [ax + ca * rCan, 6.10, az + sa * rCan];
                const ob = [ax + cb * rCan, 6.10, az + sb * rCan];
                const oab = [ax + ca * rCan, 5.78, az + sa * rCan];
                const obb = [ax + cb * rCan, 5.78, az + sb * rCan];
                q(cTop, mb, ma, cTop); q(ma, mb, ob, oa); q(oa, ob, obb, oab); q(oab, obb, cBot, cBot);
              }
              const gCan = new THREE.BufferGeometry();
              gCan.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
              gCan.setIndex(idx); const gnC = gCan.toNonIndexed(); gnC.computeVertexNormals();
              LMK.put(matTribecaCanopy, gnC, cp.fid);
              for (let k = 0; k <= 10; k++) {
                const a = aMin + (k / 10) * (aMax - aMin);
                const fRib = frame(ax + Math.cos(a) * 7.2, az + Math.sin(a) * 7.2, a);
                LMK.put(matWhiteClean, box(fRib, 0, 0, 6.72, 14.5, 0.24, 0.26), cp.fid);
                if (k % 2 === 0) LMK.put(matWhiteClean, cyl(ax + Math.cos(a) * 14.4, az + Math.sin(a) * 14.4, 0.35, 5.65, 0.20, 0.24, 8), cp.fid);
              }
              LMK.put(lbGlow, cyl(ax - 1.5, az, 6.95, 0.14, 3.8, 3.8, 16), cp.fid);
            }
          }

          /* 4) CENTRAL PARK MUSICAL FOUNTAIN DI KOORDINAT ASLI OSM w563917063 (-4075.0, -680.0 — 1:1 foto pullman_tribeca.jpg!):
                Panggung batu bundar + parit air sabit gelap + 14 pancuran air menyala merah-muda & putih hangat + kios pop-up kayu! */
          {
            const [fx, fz] = [-4075.0, -680.0];
            LMK.put(matKoiMossStone, cyl(fx, fz, 0.26, 0.36, 11.4, 11.7, 32), cp.fid);
            LMK.put(matTribecaWater, cyl(fx, fz, 0.56, 0.12, 10.6, 10.6, 32), cp.fid); // parit kolam gelap melingkar
            LMK.put(matTribecaCream, cyl(fx, fz, 0.42, 0.58, 7.2, 7.5, 28), cp.fid);   // panggung bundar utama
            LMK.put(matGsaLimestone, cyl(fx, fz, 0.98, 0.12, 6.4, 6.6, 28), cp.fid);
            LMK.put(lbGlow,          cyl(fx, fz, 0.96, 0.08, 7.28, 7.28, 28), cp.fid); // cincin lampu tepi panggung
            /* 14 pancuran air mancur bernyanyi merah-muda/magenta & putih hangat (1:1 pullman_tribeca.jpg!) */
            for (let k = 0; k < 14; k++) {
              const a = (k / 14) * Math.PI * 2;
              const jx = fx + Math.cos(a) * 8.85, jz = fz + Math.sin(a) * 8.85;
              const jH = 2.6 + (k % 3) * 1.15;
              LMK.put(k % 2 === 0 ? matFountainGlow : lbGlow, cyl(jx, jz, 0.66, jH, 0.12, 0.26, 8), cp.fid);
              LMK.put(matWhiteClean, cyl(jx, jz, 0.66 + jH, 0.35, 0.38, 0.14, 8), cp.fid); // semburan puncak
            }
            /* 4 bangku jati & 4 payung kafe Bermvda Cafe mengelilingi plaza Musical Fountain */
            for (let k = 0; k < 4; k++) {
              const a = k * (Math.PI * 0.5) + 0.55;
              addTeakBench(fx + Math.cos(a) * 12.8, fz + Math.sin(a) * 12.8, a + Math.PI * 0.5, 0.32, 'bench');
            }
            for (const [ux, uz] of [[-4063, -666], [-4059, -674], [-4068, -660], [-4083, -655]]) {
              addCafeUmbrella(ux, uz, 0.30, matTribecaCream);
            }
            /* 3 Kios Pop-Up Kayu Pasar Akhir Pekan khas Tribeca Park (verifikasi foto tribeca_2.jpg!) */
            for (const [kx, kz, kang] of [[-4094, -688, 0.65], [-4090, -695, 0.65], [-4086, -702, 0.65]]) {
              const fKb = frame(kx, kz, kang);
              LMK.put(woodLM,        box(fKb, 0, 0, 0.28, 2.4, 0.95, 1.4), cp.fid);
              LMK.put(matWhiteClean, box(fKb, 0, 0, 2.35, 2.7, 0.16, 1.8), cp.fid);
              for (const [du, dv] of [[-1.1, -0.6], [1.1, -0.6], [-1.1, 0.6], [1.1, 0.6]]) {
                LMK.put(woodLM, cyl(...fKb.P(du, dv), 0.28, 2.1, 0.05, 0.05, 6), cp.fid);
              }
            }
          }

          /* 5) 4 KOLAM KOI ASLI OSM (w563917072, w565848052, w563933394, w563917076) + AIR TERJUN BATU VULKANIK DI BAWAH PIZZA E BIRRA (1:1 tribeca_1.jpg!) */
          {
            /* Kolam Koi Utama Utara (w563917072 + koridor kolam koi hingga Kitchenette) */
            const koiOuter = [
              [-4102, -720], [-4092, -714], [-4078, -722], [-4064, -734], [-4046, -736],
              [-4038, -746], [-4052, -756], [-4072, -760], [-4088, -754], [-4098, -738]
            ];
            addOrganicPad(koiOuter, 0.24, 0.34, matKoiMossStone);
            const cK = centroid(koiOuter);
            const koiWater = koiOuter.map(p => [cK[0] + (p[0] - cK[0]) * 0.86, cK[1] + (p[1] - cK[1]) * 0.86]);
            addOrganicPad(koiWater, 0.54, 0.08, matTribecaWater);

            /* 3 Kolam Koi Tambahan Resmi OSM: w565848052 (-4087.8,-664.5), w563933394 (-4139.6,-701.0), w563917076 (-4103.4,-639.9) */
            for (const [px, pz, rx, rz] of [[-4087.8, -664.5, 5.2, 4.0], [-4139.6, -701.0, 5.5, 3.6], [-4103.4, -639.9, 4.6, 3.4]]) {
              const ptsP = [];
              for (let k = 0; k < 8; k++) {
                const a = (k / 8) * Math.PI * 2;
                ptsP.push([px + Math.cos(a) * rx, pz + Math.sin(a) * rz]);
              }
              addOrganicPad(ptsP, 0.24, 0.30, matKoiMossStone);
              addOrganicPad(ptsP.map(p => [px + (p[0] - px) * 0.82, pz + (p[1] - pz) * 0.82]), 0.50, 0.08, matTribecaWater);
              /* Daun teratai hijau mengapung & ikan koi jingga */
              LMK.put(matLeafL,          cyl(px + 1.1, pz - 0.6, 0.58, 0.04, 0.55, 0.55, 8), cp.fid);
              LMK.put(matLeafD,          cyl(px - 1.3, pz + 0.8, 0.58, 0.04, 0.48, 0.48, 8), cp.fid);
              LMK.put(matTribecaGoldKoi, box(frame(px, pz, px * 0.3), 0, 0, 0.59, 0.58, 0.04, 0.20), cp.fid);
            }

            /* AIR TERJUN BATU VULKANIK BERLUMUT DI BAWAH PIZZA E BIRRA (-4061, -745, 1:1 foto tribeca_1.jpg!) */
            for (const [bx, bz, y0, rB, hB] of [
              [-4062.0, -747.5, 0.52, 2.2, 1.9], [-4059.4, -746.2, 0.52, 1.8, 1.5],
              [-4064.2, -745.4, 0.52, 1.7, 1.4], [-4061.5, -744.5, 0.52, 1.5, 0.95],
            ]) {
              const gRk = new THREE.DodecahedronGeometry(rB, 0);
              gRk.scale(1.2, hB / rB, 1.0); gRk.translate(bx, y0 + hB * 0.45, bz);
              LMK.put(matKoiMossStone, gRk, cp.fid);
            }
            /* Curahan air terjun berkilau putih-biru jatuh ke kolam koi */
            LMK.put(matTribecaCanopy, box(frame(-4061.5, -744.8, 0.65), 0, 0, 0.58, 2.8, 1.65, 0.28), cp.fid);
            LMK.put(matWhiteClean,    cyl(-4061.8, -743.6, 0.58, 0.06, 1.8, 1.8, 12), cp.fid); // buih air terjun

            /* 14 Ikan Koi Jingga-Emas + Daun Teratai di Kolam Utama */
            for (const [kx, kz, ka] of [
              [-4092, -722, 0.4], [-4086, -728, -0.8], [-4081, -735, 1.1], [-4072, -744, 0.2],
              [-4064, -740, -1.2], [-4054, -744, 0.7], [-4094, -733, -0.3], [-4085, -740, 1.5],
              [-4076, -752, -0.6], [-4048, -744, 2.1],
            ]) {
              LMK.put(matTribecaGoldKoi, box(frame(kx, kz, ka), 0, 0, 0.62, 0.62, 0.04, 0.22), cp.fid);
              LMK.put(matLeafL, cyl(kx + 1.2, kz - 0.8, 0.61, 0.04, 0.45, 0.45, 8), cp.fid);
            }
            /* 2 Jembatan Kayu Jati Lengkung berpagar kaca menyeberangi kolam koi! */
            for (const [bx, bz, bang, bLen] of [[-4086.5, -732.0, -0.62, 14.5], [-4074.0, -748.5, -0.50, 13.0]]) {
              const fBr = frame(bx, bz, bang);
              const segs = 7;
              for (let s = 0; s < segs; s++) {
                const t0 = (s + 0.5) / segs - 0.5;
                const archY = 0.62 + (1 - 4 * t0 * t0) * 0.65;
                const u = t0 * bLen;
                LMK.put(woodLM,     box(fBr, u, 0, archY, bLen / segs + 0.14, 0.16, 3.2), cp.fid);
                LMK.put(w1SkyGlass, box(fBr, u,  1.52, archY + 0.16, bLen / segs + 0.05, 0.92, 0.08), cp.fid);
                LMK.put(w1SkyGlass, box(fBr, u, -1.52, archY + 0.16, bLen / segs + 0.05, 0.92, 0.08), cp.fid);
                LMK.put(w1Bronze,   box(fBr, u,  1.52, archY + 1.06, bLen / segs + 0.08, 0.08, 0.12), cp.fid);
                LMK.put(w1Bronze,   box(fBr, u, -1.52, archY + 1.06, bLen / segs + 0.08, 0.08, 0.12), cp.fid);
              }
            }
          }

          /* 6) 8 Bangku Taman Jati + 16 Lampu Bollard + 55 Pohon Tropis Goyang Angin di Tribeca Park! */
          for (const [bx, bz, bang] of [
            [-4150, -666, -0.82], [-4138, -680, -0.82], [-4118, -708, -0.82], [-4104, -724, -0.82],
            [-4062, -704, 1.45], [-4052, -724, 1.60], [-4072, -650, 0.58], [-4118, -652, -0.45],
          ]) addTeakBench(bx, bz, bang, 0.28, 'bench');
          for (const [lx, lz] of [
            [-4162, -668], [-4148, -684], [-4132, -700], [-4114, -718], [-4098, -736], [-4084, -752],
            [-4108, -666], [-4096, -692], [-4078, -696], [-4068, -714], [-4058, -726], [-4052, -684],
            [-4084, -650], [-4114, -644], [-4134, -664], [-4152, -648],
          ]) addGardenBollard(lx, lz, 0.28);

          const TRIBECA_TREES = [
            [-4168, -666, 11, 0.92], [-4158, -678, 1, 0.96], [-4148, -690, 11, 0.90], [-4132, -708, 3, 1.02],
            [-4124, -716, 1, 0.94], [-4114, -728, 11, 0.92], [-4104, -740, 0, 0.95], [-4094, -752, 3, 1.00],
            [-4084, -764, 11, 0.92], [-4112, -704, 1, 0.98], [-4102, -708, 11, 0.94], [-4094, -702, 4, 0.88],
            [-4106, -720, 6, 0.92], [-4098, -714, 3, 0.96], [-4088, -710, 11, 0.92], [-4078, -714, 1, 0.96],
            [-4066, -724, 11, 0.94], [-4056, -720, 1, 0.96], [-4048, -712, 3, 1.02], [-4044, -698, 11, 0.92],
            [-4046, -684, 1, 0.95], [-4054, -672, 4, 0.90], [-4060, -664, 11, 0.94], [-4062, -694, 0, 0.92],
            [-4058, -708, 3, 0.98], [-4046, -726, 13, 0.88], [-4074, -650, 11, 0.94], [-4086, -646, 1, 0.96],
            [-4096, -640, 3, 1.00], [-4112, -642, 11, 0.92], [-4122, -648, 0, 0.94], [-4130, -656, 4, 0.88],
            [-4148, -658, 11, 0.92], [-4158, -648, 1, 0.96], [-4166, -644, 3, 0.98], [-4154, -634, 11, 0.90],
            [-4142, -626, 0, 0.92], [-4076, -772, 11, 0.92], [-4066, -778, 1, 0.95], [-4056, -782, 3, 0.98],
            [-4044, -774, 11, 0.90], [-4038, -760, 3, 0.96], [-4042, -732, 11, 0.92], [-4106, -664, 15, 0.84],
            [-4152, -672, 3, 0.94], [-4118, -734, 11, 0.90], [-4090, -762, 1, 0.94], [-4052, -658, 11, 0.92],
            [-4040, -674, 3, 0.96], [-4136, -630, 1, 0.92], [-4164, -658, 4, 0.86],
            [-4108, -692, 11, 0.96], [-4096, -688, 1, 0.94], [-4084, -696, 3, 1.00], [-4068, -660, 11, 0.96],
            [-4054, -686, 1, 0.98], [-4050, -704, 11, 0.94], [-4064, -718, 3, 0.98], [-4116, -666, 11, 0.94],
            [-4128, -640, 1, 0.96], [-4144, -644, 3, 0.96], [-4156, -668, 11, 0.94], [-4100, -734, 1, 0.96],
          ];
          /* Taman Podium Sky-Garden & Kolam Resor di Dek Atap Bawah Pullman (y = 36.6 m — menghilangkan dek atap kosong di bawah lengkung Pullman!) */
          {
            const fPDeck = frame(-4168.0, -624.0, 0.14);
            LMK.put(matTribecaCream, box(fPDeck, 0, 0, 36.5, 48.0, 0.28, 22.0), cp.fid);
            LMK.put(matTribecaLawn,  box(fPDeck, -13.5, 0, 36.75, 16.0, 0.22, 16.0), cp.fid);
            LMK.put(matTribecaLawn,  box(fPDeck,  13.5, 0, 36.75, 16.0, 0.22, 16.0), cp.fid);
            LMK.put(woodLM,          box(fPDeck,  0,    0, 36.76, 13.5, 0.20, 17.5), cp.fid);
            LMK.put(w1Pool,          box(fPDeck,  0,    0, 36.90,  9.2, 0.14, 13.0), cp.fid);
            for (const [pu, pv] of [[-16, -5], [-10, 5], [10, -5], [16, 5], [-15, 4], [15, -4]]) {
              const [px, pz] = fPDeck.P(pu, pv);
              LMK.put(woodLM, cyl(px, pz, 36.9, 3.8, 0.18, 0.12, 6), cp.fid);
              const gCr = new THREE.IcosahedronGeometry(2.1, 1); gCr.scale(1.15, 0.72, 1.15); gCr.translate(px, 41.2, pz);
              LMK.put(pu < 0 ? matLeafL : matLeafD, gCr, cp.fid);
            }
          }
          for (const [px, pz, sp, sc] of TRIBECA_TREES) {
            addParkTree(px, pz, sp, sc, 0.65, 2);
            window.__EXTRA_SHRUBS.push([px + 1.4, 0.34, pz - 1.1, (px + pz) * 0.2, 1.35, 0.88, 1.30, 0.19, 0.50, 0.20]);
            window.__EXTRA_SHRUBS.push([px - 1.3, 0.34, pz + 1.2, (px - pz) * 0.3, 1.20, 0.76, 1.22, 0.24, 0.54, 0.18]);
          }
        }

        /* 4B) PULLMAN ARRIVAL ROUNDABOUT (w515231838 / w563917078) & SW FORECOURT + SECURE PARKING + LOADING DOCK A! */
        {
          const [pxR, pzR] = [-4184.5, -628.8];
          /* Pulau Bundaran Air Mancur Pullman (w563917078 — menggantikan lingkaran aspal kosong di kotak kiri foto Alex!) */
          LMK.put(matGsaSlateWall, cyl(pxR, pzR, 0.04, 0.42, 4.9, 5.1, 24), -1);
          LMK.put(matTribecaWater, cyl(pxR, pzR, 0.42, 0.12, 4.25, 4.25, 24), -1);
          LMK.put(matGsaLimestone, cyl(pxR, pzR, 0.46, 0.65, 2.0, 2.3, 18), -1);
          LMK.put(matTribecaCanopy,cyl(pxR, pzR, 1.10, 1.65, 0.18, 0.42, 10), -1); // pancuran air tengah
          LMK.put(lbGlow,          cyl(pxR, pzR, 1.12, 0.18, 2.08, 2.08, 18), -1);
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            LMK.put(matTribecaCanopy, cyl(pxR + Math.cos(a) * 2.9, pzR + Math.sin(a) * 2.9, 0.52, 1.05, 0.08, 0.18, 6), -1);
            window.__EXTRA_SHRUBS.push([pxR + Math.cos(a) * 4.1, 0.44, pzR + Math.sin(a) * 4.1, a, 1.10, 0.72, 1.10, 0.20, 0.52, 0.20]);
          }
          /* Apron drop-off terakota-granit Pullman + kanopi kaca kedatangan + antrean 3 taksi Silver Bird (n2822092552) */
          const fPull = frame(-4177.0, -616.5, 0.12);
          LMK.put(matGsaBrickPaver, box(fPull, 0, 0, 0.04, 24.0, 0.10, 7.5), -1);
          LMK.put(matPodomoroNavy,  box(fPull, -10.5, 3.2, 0.08, 1.1, 3.2, 0.26), -1); // pylon Pullman Arrival
          addParkedCar(-4166.5, -617.0, 0.12, 2, 0.06); // Silver Bird #1
          addParkedCar(-4172.2, -616.3, 0.12, 2, 0.06); // Silver Bird #2
          addParkedCar(-4177.9, -615.6, 0.12, 2, 0.06); // Silver Bird #3
          /* Gerbang Masuk Parkir Gedung / Basement Central Park Mall (OSM n6134744431, -4243.7, -607.3!) */
          const fPk = frame(-4243.7, -607.3, -0.52);
          LMK.put(matDarkCharc,  box(fPk, -3.4, 0, 0.04, 0.45, 3.6, 0.45), -1);
          LMK.put(matDarkCharc,  box(fPk,  3.4, 0, 0.04, 0.45, 3.6, 0.45), -1);
          LMK.put(spbuYel,       box(fPk,  0,   0, 3.25, 7.4,  0.48, 0.55), -1); // palang batas tinggi MAX 2.2M
          LMK.put(matCpEmerald,  box(fPk,  0,   0, 3.73, 4.2,  0.75, 0.42), -1); // papan hijau PARKIR
          LMK.put(lbGlow,        box(fPk,  0,  0.24, 3.92, 3.6, 0.36, 0.08), -1);
          addBoomGate(-4241.5, -609.0, -0.52, 0.04);
          /* Loading Dock A & Area Servis Barat Daya (-4220, -630): bollard kuning-hitam + krat + galon */
          addServiceProps(-4218.5, -632.0, 0.42, 0.08);
          for (let b = 0; b < 4; b++) {
            LMK.put(spbuYel,      cyl(-4224.0 + b * 2.2, -629.5 + b * 0.9, 0.05, 0.85, 0.11, 0.11, 6), -1);
            LMK.put(matDarkCharc, cyl(-4224.0 + b * 2.2, -629.5 + b * 0.9, 0.50, 0.18, 0.12, 0.12, 6), -1);
          }
        }

        /* 4C) PENAMPANG MELINTANG PRESISI BULEVAR GARDEN SHOPPING ARCADE (JALAN PODOMORO AVENUE — KOTAK ORANYE KANAN ALEX!):
               Sumbu tepat mengikuti w531602610: [-4232.0, -684.5] -> [-4101.0, -833.0] (L = 198.0 m, ang = -0.8479, v_SE positif ke GSA Timur!)
               Penampang terverifikasi bebas tabrakan jalur jalan:
                 v = -34.1..-30.5 : Promenad paving bata merah GSA Barat + lampu antik hitam + tong sampah + grill drainase
                 v = -30.5..-28.7 : Dinding planter batu slate + pagar perdu + palem + tangga akses
                 v = -28.4..-23.2 : Slot parkir mobil tegak lurus GSA Barat + stop roda + noda oli aspal + mobil & motor parkir!
                 v = -21.6..-13.2 : JALUR BARAT w277748326 (100% BEBAS LALU LINTAS!)
                 v = -12.7.. -4.7 : Pulau Median Hijau Tengah (4 segmen, 56+ pohon hidup, 3 strip penyeberangan batu kobel!)
                 v =  -4.2.. +4.2 : JALUR TIMUR w531602610 (100% BEBAS LALU LINTAS!)
                 v =  +4.6.. +9.0 : Slot parkir serong 45° GSA Timur + marka putih + mobil parkir!
                 v =  +9.0..+10.0 : Kanstin planter batu slate + perdu + palem + lampu antik hitam
                 v = +10.0..+12.4 : Promenad paving bata merah GSA Timur (tepat menempel fasad w328302953 di v=+12.4!) */
        {
          const fBlvd = frame(-4232.0, -684.5, -0.8479);

          /* 1) LAYER 6: Promenad Paving Bata Merah Herringbone di KEDUA sisi GSA + Grill Drainase Besi Cor! */
          LMK.put(matGsaBrickPaver, box(fBlvd, 99.0,  11.2, 0.04, 178.0, 0.14, 2.5), -1); // Promenad Timur (w328302953)
          LMK.put(matGsaBrickPaver, box(fBlvd, 122.5, -32.3, 0.04, 80.0, 0.14, 3.6), -1); // Promenad Barat Utara (w521975218)
          LMK.put(matGsaBrickPaver, box(fBlvd,  40.0, -33.2, 0.04, 52.0, 0.14, 4.2), -1); // Promenad Barat Tengah (w521975219)
          LMK.put(matGsaBrickPaver, box(fBlvd,  -4.2, -32.8, 0.04, 33.0, 0.14, 3.8), -1); // Promenad Barat Selatan (w521975220)
          /* Grill besi saluran drainase & manhole sepanjang pinggiran promenad (1:1 gsa_prop2go.webp!) */
          for (let u = 18; u <= 182; u += 14) {
            LMK.put(matDarkCharc, box(fBlvd, u,  9.9, 0.18, 0.85, 0.04, 0.45), -1);
            LMK.put(matDarkCharc, box(fBlvd, u, -30.6, 0.18, 0.85, 0.04, 0.45), -1);
          }

          /* 2) LAYER 4: Dinding Planter Batu Slate + Pagar Perdu + Palem + Lampu Antik Besi Cor Hitam (gsa_gandeng.jpg & gsa_tu.jpg!) */
          for (const [u0, u1] of [[14, 50], [58, 106], [114, 152], [160, 186]]) {
            const um = (u0 + u1) * 0.5, uL = u1 - u0;
            /* Planter sisi Timur (v = +9.5) */
            LMK.put(matGsaSlateWall, box(fBlvd, um, 9.50, 0.04, uL, 0.42, 1.05), -1);
            LMK.put(matLeafD,        box(fBlvd, um, 9.50, 0.44, uL - 0.5, 0.52, 0.72), -1);
            /* Planter sisi Barat (v = -29.6) — melompati mulut Porte-Cochère Royal Mediterania (u = 112..134)! */
            if (!(u0 >= 110 && u1 <= 154)) {
              LMK.put(matGsaSlateWall, box(fBlvd, um, -29.6, 0.04, uL, 0.52, 1.75), -1);
              LMK.put(matLeafD,        box(fBlvd, um, -29.6, 0.52, uL - 0.6, 0.58, 1.25), -1);
            } else {
              LMK.put(matGsaSlateWall, box(fBlvd, 144.0, -29.6, 0.04, 17.0, 0.52, 1.75), -1);
              LMK.put(matLeafD,        box(fBlvd, 144.0, -29.6, 0.52, 16.4, 0.58, 1.25), -1);
            }
          }
          /* Lampu jalan antik hitam GSA, tong sampah persegi, palem trotoar, & payung kafe di sepanjang kedua promenad */
          for (let k = 0, u = 18; u <= 182; u += 13.5, k++) {
            const [lxE, lzE] = fBlvd.P(u, 10.35);
            addGsaVintageLamp(lxE, lzE, -0.8479, 0.16);
            if (k % 2 === 0) addParkTree(...fBlvd.P(u + 4.5, 9.55), k % 4 === 0 ? 11 : 3, 0.78, 0.40, 2);
            else addCafeUmbrella(...fBlvd.P(u + 3.2, 11.15), 0.18, k % 4 === 1 ? matTribecaCream : matCpEmerald);
            if (k % 3 === 0) LMK.put(matDarkCharc, box(fBlvd, u + 1.8, 11.8, 0.18, 0.48, 0.84, 0.46), -1); // tong sampah GSA

            if (u < 110 || u > 136) {
              const [lxW, lzW] = fBlvd.P(u, -30.7);
              addGsaVintageLamp(lxW, lzW, -0.8479, 0.16);
              if (k % 2 === 1) addParkTree(...fBlvd.P(u + 3.5, -29.6), k % 4 === 1 ? 11 : 3, 0.80, 0.40, 2);
            }
          }
          /* Tumpukan galon & krat servis rapi di samping Indomaret GSA Timur & Barat */
          addServiceProps(...fBlvd.P(52.0, 11.6), -0.8479, 0.18);
          addServiceProps(...fBlvd.P(150.0, -33.2), -0.8479, 0.18);

          /* 3) LAYER 4 & 5: Marka Slot Parkir + Stop Roda Beton + Noda Oli Aspal + 52 Mobil Parkir & 36 Motor Parkir! */
          let carSeq = 0;
          /* Sisi Timur: slot serong 45° (v = +4.6..+9.0, 100% bebas jalur timur v = -4.2..+4.2!) */
          for (let u = 16; u <= 182; u += 4.35) {
            if ((u > 49 && u < 59) || (u > 105 && u < 115) || (u > 151 && u < 161)) continue; // bukaan penyeberangan!
            LMK.put(matWhiteClean, box(fBlvd, u, 6.8, 0.052, 0.12, 0.02, 4.1), -1);
            LMK.put(matCoolGrey,   box(fBlvd, u + 2.1, 8.55, 0.05, 1.85, 0.13, 0.22), -1); // stop roda beton
            if (carSeq % 5 !== 2) {
              const [cxP, czP] = fBlvd.P(u + 2.15, 6.75);
              LMK.put(matOilStain, box(fBlvd, u + 2.15, 6.75, 0.048, 2.2, 0.012, 3.2), -1);
              addParkedCar(cxP, czP, -0.8479 + Math.PI * 0.32, carSeq, 0.05);
            }
            carSeq++;
          }
          /* Sisi Barat: slot tegak lurus (v = -28.4..-23.2, 100% bebas jalur barat v = -21.6..-13.2!) */
          for (let u = -12; u <= 160; u += 3.55) {
            if ((u > 11 && u < 17) || (u > 64 && u < 84) || (u > 110 && u < 136)) continue; // gang masuk / gerbang Royal Mediterania!
            LMK.put(matWhiteClean, box(fBlvd, u, -25.8, 0.052, 0.12, 0.02, 4.8), -1);
            LMK.put(matCoolGrey,   box(fBlvd, u + 1.75, -28.05, 0.05, 1.85, 0.13, 0.22), -1);
            if (carSeq % 4 !== 3) {
              const [cxP, czP] = fBlvd.P(u + 1.75, -25.85);
              LMK.put(matOilStain, box(fBlvd, u + 1.75, -25.85, 0.048, 2.0, 0.012, 3.6), -1);
              addParkedCar(cxP, czP, -0.8479 + Math.PI * 0.5, carSeq, 0.05);
            } else {
              /* Klaster 3 motor ojol / kurir di slot kosong depan ruko! */
              for (let m = 0; m < 3; m++) addParkedMoto(...fBlvd.P(u + 0.8 + m * 0.95, -26.5), -0.8479 + Math.PI * 0.5, carSeq + m, 0.05);
            }
            carSeq++;
          }

          /* 4) PULAU MEDIAN HIJAU TENGAH (4 segmen tepat di v = -8.7, lebar 7.8 m -> bebas penuh kedua jalur!) + 56 POHON HIDUP! */
          const medSegs = [[4, 50], [58, 106], [114, 152], [160, 192]];
          for (const [u0, u1] of medSegs) {
            const um = (u0 + u1) * 0.5, segL = u1 - u0, medW = 7.8;
            const [mx, mz] = fBlvd.P(um, -8.7);
            const fMed = frame(mx, mz, -0.8479);
            LMK.put(matGsaSlateWall, box(fMed, 0, 0, 0.02, segL - 3.6, 0.28, medW), -1);
            LMK.put(matTribecaLawn,  box(fMed, 0, 0, 0.28, segL - 4.4, 0.14, medW - 1.0), -1);
            LMK.put(matGsaSlateWall, cyl(...fMed.P(-(segL * 0.5 - 1.8), 0), 0.02, 0.28, medW * 0.5, medW * 0.5, 14), -1);
            LMK.put(matGsaSlateWall, cyl(...fMed.P( (segL * 0.5 - 1.8), 0), 0.02, 0.28, medW * 0.5, medW * 0.5, 14), -1);
            LMK.put(matTribecaLawn,  cyl(...fMed.P(-(segL * 0.5 - 1.8), 0), 0.28, 0.14, medW * 0.43, medW * 0.43, 14), -1);
            LMK.put(matTribecaLawn,  cyl(...fMed.P( (segL * 0.5 - 1.8), 0), 0.28, 0.14, medW * 0.43, medW * 0.43, 14), -1);
            const nSteps = Math.max(3, Math.floor((segL - 5) / 5.8));
            for (let k = 0; k <= nSteps; k++) {
              const du = -((segL - 6.2) * 0.5) + (k / Math.max(1, nSteps)) * (segL - 6.2);
              const dv = (k % 2 === 0 ? -1.75 : 1.75);
              const [tx, tz] = fMed.P(du, dv);
              const sp = (k % 4 === 0) ? 1 : (k % 4 === 1) ? 11 : (k % 4 === 2) ? 0 : 7;
              addParkTree(tx, tz, sp, 0.94 + (k % 3) * 0.07, 0.45, 2);
              const [sx1, sz1] = fMed.P(du, -dv * 0.88);
              const [sx2, sz2] = fMed.P(du + 1.6, 0);
              window.__EXTRA_SHRUBS.push([sx1, 0.36, sz1, k * 1.3, 1.55, 1.05, 1.55, 0.16, 0.46, 0.18]);
              window.__EXTRA_SHRUBS.push([sx2, 0.36, sz2, k * 2.1, 1.45, 0.92, 1.40, 0.21, 0.52, 0.19]);
            }
            for (const dL of [-segL * 0.26, segL * 0.26]) {
              const [lx, lz] = fMed.P(dL, 0);
              const fL = frame(lx, lz, -0.8479);
              LMK.put(matDarkCharc, cyl(lx, lz, 0.34, 7.6, 0.16, 0.11, 8), -1);
              LMK.put(matDarkCharc, box(fL, 0, 0, 7.86, 0.14, 0.14, 3.6), -1);
              LMK.put(lbGlow,       box(fL, 0, -1.65, 7.76, 0.38, 0.12, 0.72), -1);
              LMK.put(lbGlow,       box(fL, 0,  1.65, 7.76, 0.38, 0.12, 0.72), -1);
            }
          }
          /* 3 Jalur Penyeberangan Batu Kobel Granit + Zebra Cross di Bukaan Median (1:1 foto royal_medit_1.jpg!) */
          for (const uCut of [54, 110, 156]) {
            LMK.put(matCobbleStripe, box(fBlvd, uCut, -8.7, 0.048, 4.6, 0.024, 28.0), -1);
            for (const laneV of [-17.4, 0.0]) {
              for (let s = -2; s <= 2; s++) {
                LMK.put(matWhiteClean, box(fBlvd, uCut + s * 0.82, laneV, 0.068, 0.42, 0.018, 3.6), -1);
              }
            }
          }

          /* Pulau Bundaran Barat Daya Jl. Podomoro Avenue (w277748346, [-4258.1, -667.2], R = 5.4 m) */
          {
            const [rxR, rzR] = [-4258.1, -667.2];
            LMK.put(matGsaSlateWall, cyl(rxR, rzR, 0.02, 0.32, 5.4, 5.6, 22), -1);
            LMK.put(matTribecaLawn,  cyl(rxR, rzR, 0.32, 0.22, 4.6, 4.8, 22), -1);
            LMK.put(matGsaLimestone, cyl(rxR, rzR, 0.52, 0.35, 1.8, 2.0, 14), -1);
            addParkTree(rxR, rzR, 3, 1.05, 0.0, 2);
            for (let k = 0; k < 6; k++) {
              const a = (k / 6) * Math.PI * 2;
              window.__EXTRA_SHRUBS.push([rxR + Math.cos(a) * 3.1, 0.48, rzR + Math.sin(a) * 3.1, a, 1.25, 0.85, 1.25, 0.22, 0.54, 0.20]);
            }
          }

          /* 2 Halte Shuttle Podomoro City rapi di atas bahu promenad (bebas penuh jalur lalu lintas!) */
          for (const [uH, vH, flip] of [[54, 10.6, 1], [104, -30.2, -1]]) {
            const [hx, hz] = fBlvd.P(uH, vH);
            const fH = frame(hx, hz, -0.8479);
            LMK.put(matAndesite,  box(fH, 0, 0, 0.08, 6.8, 0.22, 2.0), -1);
            LMK.put(matDarkCharc, box(fH, 0, flip * 0.78, 0.30, 6.2, 2.45, 0.14), -1);
            LMK.put(w1SkyGlass,   box(fH, 0, flip * 0.70, 0.55, 5.4, 1.90, 0.08), -1);
            LMK.put(matWhiteClean,box(fH, 0, 0, 2.74, 6.8, 0.16, 2.2), -1);
            LMK.put(woodLM,       box(fH, 0, flip * 0.38, 0.68, 4.4, 0.10, 0.45), -1);
            LMK.put(lbGlow,       box(fH, 0, -flip * 0.82, 2.66, 5.2, 0.08, 0.18), -1);
            const [s1x, s1z] = fH.P(-1.0, flip * 0.18), [s2x, s2z] = fH.P(1.0, flip * 0.18);
            const sYaw = Math.atan2(-(fH.v[1] * (-flip)), fH.v[0] * (-flip));
            addParkSeat(s1x, 0.30, s1z, sYaw, 'shelter');
            addParkSeat(s2x, 0.30, s2z, sYaw, 'shelter');
          }

          /* 5) 10 GERBANG PALANG KEAMANAN (OSM lift_gate) + 3 BILIK ATM CENTER + 2 LAHAN PARKIR PERMUKAAN + 4 LAPANGAN OLAHRAGA APARTEMEN + HALTE TRANSJAKARTA 8K! */
          for (const [gx, gz, ga] of [
            [-4216.9, -771.5, -0.85], [-4223.4, -765.7, -0.85], // GSA Barat <-> Royal Medit
            [-4283.1, -689.8,  0.15], [-4279.1, -695.5,  0.15], // Gerbang Utama MGR 2
            [-4267.8, -910.1,  1.50], [-4241.2, -994.0,  0.05], // Royal Medit / MGR 1 Timur
            [-4327.8, -1086.5, 0.02], [-4356.9, -1084.5, 0.02], [-4394.8, -1082.6, 0.02], // MGR 1 & Ruko Tj Duren Utara
            [-4305.7, -572.9,  1.55], // Gerbang Madison Park Barat
          ]) addBoomGate(gx, gz, ga, 0.04);

          /* 3 Bilik ATM Center Terverifikasi OSM */
          addAtmBooth(-4276.4, -731.5, 1.48, 2, 0.06);  // n5430906721/n5507713743 BCA + Mandiri (MGR 2 Timur)
          addAtmBooth(-4304.2, -838.7, 0.08, 3, 0.06);  // n5430906722/741/742 BCA + Mandiri + Permata (MGR 2 Utara)
          addAtmBooth(-4349.5, -1059.8, 0.02, 2, 0.06); // n6210486395 BCA + CIMB (Ruko Tanjung Duren Square)

          /* Halte TransJakarta 8K / JAK.30 Mediterania Garden Residences (OSM n12031848750, -4351.8, -1083.8) + Parkir Depan Ruko Tanjung Duren Square! */
          {
            const fTj = frame(-4351.8, -1083.8, 0.01);
            LMK.put(matAndesite,    box(fTj, 0, 0, 0.05, 8.2, 0.24, 2.2), -1);
            LMK.put(matPodomoroNavy,box(fTj, 0, 0.92, 0.28, 7.6, 2.45, 0.14), -1);
            LMK.put(w1SkyGlass,     box(fTj, 0, 0.84, 0.56, 6.8, 1.85, 0.08), -1);
            LMK.put(spbuBlu,        box(fTj, 0, 0, 2.74, 8.2, 0.22, 2.4), -1);
            LMK.put(lbGlow,         box(fTj, 0, -0.95, 2.66, 6.2, 0.10, 0.16), -1);
            /* Parkir depan Ruko Tanjung Duren Square (z = -1076.5, mobil & klaster motor ojol FamilyMart/Richeese!) */
            for (let k = 0; k < 8; k++) {
              addParkedCar(-4392.0 + k * 4.5, -1076.0, Math.PI * 0.5, k + 2, 0.05);
            }
            for (let m = 0; m < 10; m++) {
              addParkedMoto(-4355.0 + m * 1.15, -1074.8, Math.PI * 0.5, m, 0.05);
            }
          }

          /* 2 Lahan Parkir Permukaan Resmi OSM (w380942618 Utara Royal Medit & w463398984 Utara MGR 2) */
          for (const [px, pz, ang, cols] of [[-4182.7, -897.0, -0.82, 5], [-4320.1, -869.0, -0.14, 7]]) {
            const fLot = frame(px, pz, ang);
            LMK.put(matOilStain, box(fLot, 0, 0, 0.04, cols * 3.4 + 2.0, 0.04, 11.5), -1);
            for (let k = 0; k < cols; k++) {
              const du = -((cols - 1) * 0.5) * 3.2 + k * 3.2;
              LMK.put(matWhiteClean, box(fLot, du - 1.5, -2.8, 0.07, 0.10, 0.02, 4.6), -1);
              LMK.put(matWhiteClean, box(fLot, du - 1.5,  2.8, 0.07, 0.10, 0.02, 4.6), -1);
              if (k % 4 !== 2) addParkedCar(...fLot.P(du, -2.8), ang + Math.PI * 0.5, k, 0.05);
              if (k % 3 !== 1) addParkedCar(...fLot.P(du,  2.8), ang - Math.PI * 0.5, k + 3, 0.05);
            }
          }
          /* Klaster parkir motor di gerbang MGR 2 (-4285, -698) & MGR 1 Selatan (-4324, -933) */
          for (let m = 0; m < 8; m++) addParkedMoto(-4287.5 + m * 1.05, -699.2, 0.12, m, 0.05);
          for (let m = 0; m < 8; m++) addParkedMoto(-4334.0 + m * 1.15, -932.5, Math.PI * 0.5, m + 1, 0.05);

          /* 4 Lapangan Olahraga Apartemen Resmi OSM: MGR 2 Twin Tennis (w463400998/999) + MGR 1 Basket & Tennis (w515229944/945) */
          for (const [cxC, czC, angC, isBasket] of [
            [-4405.1, -687.5, -0.15, false], [-4387.1, -658.1, -0.15, false],
            [-4413.3, -974.6,  0.00, true],  [-4412.8, -996.2,  0.00, false],
          ]) {
            const fCt = frame(cxC, czC, angC);
            LMK.put(matCourtGreen, box(fCt, 0, 0, 0.06, 26.0, 0.12, 15.0), -1);
            LMK.put(isBasket ? matGsaEaveClay : matCourtBlue, box(fCt, 0, 0, 0.18, 22.0, 0.06, 11.2), -1);
            LMK.put(matWhiteClean, box(fCt, 0, 0, 0.24, 0.16, 0.06, 11.2), -1); // garis tengah / net
          }

          /* 6) Streetscape & Pohon Rimbun Jalan Apartemen (Jl. Mediterania Garden, 4 Bundaran MGR 1, perimeter MGR 2, & koridor Pullman / Madison Park!) */
          const APT_STREET_TREES = [
            [-4436, -894, 11, 0.92], [-4420, -896, 1, 0.96], [-4404, -898, 11, 0.92], [-4388, -900, 3, 0.98],
            [-4372, -902, 0, 0.94], [-4356, -904, 11, 0.92], [-4340, -908, 1, 0.95], [-4308, -906, 11, 0.92],
            [-4292, -908, 3, 0.96], [-4276, -912, 11, 0.90], [-4254, -916, 1, 0.94], [-4236, -920, 11, 0.92],
            [-4222, -924, 3, 0.98], [-4434, -876, 11, 0.88], [-4416, -874, 0, 0.90], [-4362, -888, 11, 0.90],
            [-4226, -942, 11, 0.92], [-4224, -962, 1, 0.95], [-4226, -982, 3, 0.98], [-4228, -1004, 11, 0.92],
            [-4232, -1026, 0, 0.94], [-4238, -1048, 11, 0.92], [-4244, -1068, 3, 0.96],
            [-4394, -1080, 11, 0.92], [-4372, -1080, 1, 0.95], [-4348, -1082, 11, 0.92], [-4310, -1082, 3, 0.96],
            [-4286, -1082, 11, 0.92], [-4266, -1080, 0, 0.94],
            [-4286, -866, 11, 0.90], [-4284, -844, 3, 0.96], [-4282, -822, 11, 0.90], [-4278, -796, 1, 0.94],
            [-4274, -772, 11, 0.90], [-4270, -748, 3, 0.96], [-4266, -724, 11, 0.90],
            [-4368, -654, 11, 0.92], [-4346, -650, 1, 0.95], [-4324, -654, 3, 0.96], [-4296, -636, 11, 0.90],
            [-4274, -646, 1, 0.94], [-4254, -642, 11, 0.92], [-4234, -642, 3, 0.98], [-4216, -642, 11, 0.92],
            [-4250, -616, 1, 0.94], [-4264, -604, 3, 0.98], [-4280, -592, 11, 0.92], [-4296, -596, 0, 0.92],
            [-4162, -894, 11, 0.94], [-4148, -882, 3, 0.98], [-4134, -868, 1, 0.95], [-4118, -858, 11, 0.92],
          ];
          for (const [px, pz, sp, sc] of APT_STREET_TREES) addParkTree(px, pz, sp, sc, 1.05, 2);

          /* 4 Bundaran Mini Kompleks MGR 1 (w557951635..639) */
          for (const [rxM, rzM] of [[-4328.3, -926.1], [-4263.3, -991.3], [-4326.8, -1052.8], [-4392.5, -984.0]]) {
            LMK.put(matGsaSlateWall, cyl(rxM, rzM, 0.02, 0.24, 3.6, 3.8, 16), -1);
            LMK.put(matTribecaLawn,  cyl(rxM, rzM, 0.24, 0.18, 3.0, 3.2, 16), -1);
            addParkTree(rxM, rzM, 3, 0.88, 0.0, 2);
            window.__EXTRA_SHRUBS.push([rxM + 1.5, 0.36, rzM, 0.5, 1.15, 0.72, 1.15, 0.20, 0.54, 0.20]);
            window.__EXTRA_SHRUBS.push([rxM - 1.5, 0.36, rzM, 2.4, 1.15, 0.72, 1.15, 0.22, 0.50, 0.18]);
          }
        }

        /* Zona larangan pohon liar OSM (mencegah pohon acak Stage 0 menembus amfiteater, Musical Fountain, kolam koi, bundaran Pullman, atau 3 kolam renang Mediterania!) */
        ctx.state.PODOMORO_NO_TREE_FN = (x, z) => {
          if (x < -4430 || x > -4020 || z < -1050 || z > -600) return false;
          if (Math.hypot(x - (-4122.5), z - (-685.5)) < 15.2) return true; // Amfiteater Tribeca
          if (Math.hypot(x - (-4075.0), z - (-680.0)) < 11.8) return true; // Musical Fountain w563917063
          if (Math.hypot(x - (-4184.5), z - (-628.8)) <  5.5) return true; // Bundaran Air Mancur Pullman
          if (x > -4100 && x < -4040 && z > -760 && z < -716) return true; // Kolam Koi Utama Tribeca
          if (x > -4362 && x < -4296 && z > -1018 && z < -958) return true; // Kolam Renang MGR 1
          if (x > -4340 && x < -4308 && z > -816 && z < -760) return true; // Kolam Renang MGR 2
          if (x > -4246 && x < -4212 && z > -866 && z < -820) return true; // Kolam Renang Royal Mediterania
          return false;
        };

        /* 5) TRUE SMOOTH 3D S-CURVED RIBBED ECO SKYWALK + SEAMLESS PORTAL DOCKING KE CENTRAL PARK & NEO SOHO (1:1 FOTO UDARA ALEX!):
              - Menapak mulus dari portal kaca-putih yang tertanam SOLID ke fasad NW Central Park Mall (-4028, -794) -> (-4038, -818) -> (-4044, -838)
              - Tabung rusuk terakota melengkung mulus di luar tepi kanopi Laguna (y = 7.4 -> 9.4 -> 8.6 m, NOL mengambang di atas kanopi!)
              - Ujung utara tertanam SOLID ke portal kaca podium SE Neo Soho (-4124, -926)! */
        if (cp && ns) {
          const matEcoCoral = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd47e5c, roughness: 0.50, metalness: 0.22 }), 'ecoCor', { scale: 0.36, wetK: 0.22 });
          const ecoCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-4043, 7.2, -838),
            new THREE.Vector3(-4054, 8.0, -856),
            new THREE.Vector3(-4070, 9.1, -871),
            new THREE.Vector3(-4088, 9.4, -882),
            new THREE.Vector3(-4104, 9.2, -898),
            new THREE.Vector3(-4116, 8.8, -914),
            new THREE.Vector3(-4124, 8.6, -926),
          ]);
          /* Tabung kaca melengkung mulus menerus (52 segmen kurva!) */
          const gTube = new THREE.TubeGeometry(ecoCurve, 52, 2.75, 12, false);
          gTube.scale(1, 0.86, 1);
          gTube.translate(0, 1.75, 0);
          const mTube = new THREE.Mesh(gTube, w1SkyGlass);
          mTube.castShadow = true; mTube.receiveShadow = true; mTube.userData.staticFreeze = true; scene.add(mTube);
          /* 42 rusuk cincin lengkung baja terakota-koral + dek lantai melengkung + planter hijau + pilar beton kokoh menapak terrain! */
          const nRibs = 42;
          for (let k = 0; k <= nRibs; k++) {
            const t = k / nRibs;
            const pt = ecoCurve.getPoint(t), tan = ecoCurve.getTangent(t);
            const ang = Math.atan2(tan.z, tan.x);
            const fR = frame(pt.x, pt.z, ang);
            const gArch = new THREE.TorusGeometry(3.15, 0.22, 6, 14, Math.PI);
            gArch.rotateY(fR.ry + Math.PI * 0.5);
            gArch.translate(pt.x, pt.y + 0.55, pt.z);
            LMK.put(k % 3 === 0 ? matEcoCoral : matEcoTerra, gArch, cp.fid);
            if (k < nRibs) {
              const pt2 = ecoCurve.getPoint((k + 1) / nRibs);
              const segL = Math.hypot(pt2.x - pt.x, pt2.z - pt.z);
              const fSeg = frame((pt.x + pt2.x) * 0.5, (pt.z + pt2.z) * 0.5, Math.atan2(pt2.z - pt.z, pt2.x - pt.x));
              LMK.put(matAndesite, box(fSeg, 0, 0, pt.y - 0.20, segL + 0.45, 0.72, 6.6), cp.fid);
              LMK.put(w1Green,     box(fSeg, 0,  3.45, pt.y + 0.12, segL + 0.2, 0.82, 0.78), cp.fid);
              LMK.put(w1Green,     box(fSeg, 0, -3.45, pt.y + 0.12, segL + 0.2, 0.82, 0.78), cp.fid);
              if (k % 2 === 0) LMK.put(lbGlow, box(fSeg, 0, 0, pt.y + 3.55, segL + 0.2, 0.20, 0.32), cp.fid);
            }
            if (k === 9 || k === 21 || k === 33) {
              LMK.put(matAndesite, cyl(pt.x, pt.z, -0.4, pt.y + 0.25, 1.05, 0.82, 10), cp.fid);
            }
          }
          /* A) PORTAL GALERI PENGHUBUNG SEAMLESS KE CENTRAL PARK MALL (persis koridor putih melengkung di foto udara Alex!):
                Menghubungkan ujung selatan Eco Skywalk (-4043, 7.2, -838) -> belok rapi -> TERTANAM SOLID ke dinding NW Central Park (-4029, 7.2, -792)! */
          const dockPts = [[-4043, -838], [-4040, -823], [-4035, -808], [-4028, -790]];
          for (let i = 0; i < dockPts.length - 1; i++) {
            const [ax, az] = dockPts[i], [bx, bz] = dockPts[i + 1];
            const segL = Math.hypot(bx - ax, bz - az);
            const fDk = frame((ax + bx) * 0.5, (az + bz) * 0.5, Math.atan2(bz - az, bx - ax));
            LMK.put(matWhiteClean, box(fDk, 0, 0, 6.55, segL + 1.6, 0.75, 7.6), cp.fid); // dek lantai putih menyambung mulus!
            LMK.put(matAplGlass,   box(fDk, 0, 0, 7.30, segL + 1.2, 3.25, 6.4), cp.fid); // koridor kaca tertutup
            LMK.put(matWhiteClean, box(fDk, 0, 0, 10.55, segL + 1.8, 0.65, 8.0), cp.fid); // atap galeri putih bersih
            LMK.put(matWhiteClean, cyl(ax, az, -0.4, 7.05, 0.48, 0.42, 10), cp.fid);
          }
          /* Sambungan mulus kanopi putih antara portal Eco Skywalk & tepi NW kanopi drop-off Laguna */
          {
            const fJoin = frame(-4038.5, -839.0, 0.42);
            LMK.put(matWhiteClean, box(fJoin, 0, 0, 5.75, 11.5, 0.72, 7.2), cp.fid);
            LMK.put(matWhiteClean, cyl(-4041.0, -838.0, -0.4, 6.25, 0.44, 0.40, 10), cp.fid);
          }
          /* B) PORTAL DOCKING SOLID KE PODIUM SE NEO SOHO (-4124, 8.6, -926) */
          {
            const fNsDk = frame(-4124.5, -927.5, -2.28);
            LMK.put(matDarkCharc,  box(fNsDk, 0, 0, 8.1, 10.5, 4.4, 8.2), ns.fid);
            LMK.put(matWhiteClean, box(fNsDk, 0, 0, 12.3, 10.8, 0.55, 8.6), ns.fid);
            LMK.put(matAplGlass,   box(fNsDk, 0, 0, 8.5, 9.8, 3.5, 7.4), ns.fid);
          }
        }
      }
}
