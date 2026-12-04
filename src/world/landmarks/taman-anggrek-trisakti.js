import * as THREE from 'three';

export async function initTamanAnggrekTrisakti(ctx) {
  const { frame } = ctx.LK;
  const {
    LATTICE, LMK, REC, addDet, archGlassPBR, archSolidPBR, areaR, box, cyl, edges, ext, getB, hoverable, lbGlow, loaderSet, matAndesite, matBpGrn, matBrassPBR, matCyanGlass, matLeafD, matLeafL, matMaroon, matPadel, matSolar, matWhiteClean, mkArchSign, mkCanvasPBR, obbOf, orient, patch, pts2, putArchSign, quad, rep, scene, setMeta, slopedPrism, spbuBlu, spbuRed, spbuYel, stoneLM, tick0, toXZ, tris, w1Bronze, w1Champ, w1Green, w1Pool, w1SkyGlass
  } = ctx;
addDet('w156924651', ({ r, fid, ring, scaleR }) => {
        const H = 28.0;
        /* Podium dasar berkolom gelap + galeri kaca ritel bawah hangat keemasan + bingkai beton krem + parapet atap */
        const matMtaWarmGal = patch(new THREE.MeshStandardMaterial({ color: 0x3b3128, roughness: 0.16, metalness: 0.20, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 2.0 }), 'mtaWarmGal', sh => {
          sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
            float _mrC = dot(vWPos.xz, vec2(0.45, 0.89)) * 0.65, _mrFw = max(fwidth(_mrC), 1e-4);
            float _mfC = vWPos.y / 3.8, _mfFw = max(fwidth(_mfC), 1e-4);
            float mrib = mix(0.65, smoothstep(0.28 - _mrFw, 0.44 + _mrFw, abs(fract(_mrC) - 0.5)), 1.0 - smoothstep(0.12, 0.34, _mrFw));
            float mflr = mix(0.84, smoothstep(0.08 - _mfFw, 0.20 + _mfFw, abs(fract(_mfC + 0.5) - 0.5)), 1.0 - smoothstep(0.12, 0.34, _mfFw));
            totalEmissiveRadiance += vec3(1.55, 1.06, 0.56) * mrib * mflr * (0.14 + 1.25 * uNight);`);
        });
        LMK.put(matAndesite,   ext([scaleR(ring, 1.008)], 0, 1.6), fid);
        LMK.put(matMtaWarmGal, ext([scaleR(ring, 0.992)], 1.6, 9.4), fid);
        LMK.put(w1Champ,       ext([scaleR(ring, 1.016)], 9.2, 10.0), fid);
        LMK.put(w1SkyGlass,    ext([scaleR(ring, 0.992)], 10.0, H - 1.2), fid);
        for (let y = 14.5; y < H - 2.0; y += 5.2) LMK.put(w1Champ, ext([scaleR(ring, 1.014)], y, y + 0.68), fid);
        LMK.put(w1Champ,       ext([scaleR(ring, 1.022)], H - 1.2, H + 1.2), fid);
        LMK.put(matAndesite,   ext([scaleR(ring, 1.024)], H + 1.2, H + 1.55), fid);

        /* 1) 354m CURVED CANTILEVERED LED ILLUMINATED MEDIA FACADE (Custom 3D Curved Ribbon Geometry + Time-of-Day Blade Shader!) */
        {
          /* Kontur kurva timur asli ring[48..70]: ~335m menerus dari ujung NE (-3777,-700) melewati lobi cekung (-3842,-535) hingga SE (-3822,-455.5) */
          const ePts = [];
          for (let i = 48; i <= Math.min(70, ring.length - 1); i++) ePts.push(ring[i]);
          if (ePts.length >= 6) {
            /* Subdivisi halus kurva timur tiap <= 6m agar ribbon lengkung 3D & bilah LED benar-benar mulus */
            const cPts = [ePts[0]];
            for (let i = 0; i < ePts.length - 1; i++) {
              const a = ePts[i], b = ePts[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
              const nSub = Math.max(1, Math.ceil(d / 6.0));
              for (let k = 1; k <= nSub; k++) cPts.push([a[0] + (b[0] - a[0]) * (k / nSub), a[1] + (b[1] - a[1]) * (k / nSub)]);
            }
            const arcS = [0], outN = [];
            for (let i = 1; i < cPts.length; i++) arcS.push(arcS[i - 1] + Math.hypot(cPts[i][0] - cPts[i - 1][0], cPts[i][1] - cPts[i - 1][1]));
            for (let i = 0; i < cPts.length; i++) {
              const p0 = cPts[Math.max(0, i - 1)], p1 = cPts[Math.min(cPts.length - 1, i + 1)];
              const dx = p1[0] - p0[0], dz = p1[1] - p0[1], l = Math.hypot(dx, dz) || 1;
              outN.push([dz / l, -dx / l]); // normal luar menghadap TIMUR (+X ke Jl. S. Parman!)
            }
            const yBot = 9.4, yTop = 26.8, cant = 2.35;
            const pos = [], nrm = [], uvs = [], idx = [];
            /* Jendela cekung lobi tengah (s sekitar 160..192m -> z sekitar -556..-524) diberi celah untuk Hero Jumbotron */
            for (let i = 0; i < cPts.length; i++) {
              const px = cPts[i][0] + outN[i][0] * cant, pz = cPts[i][1] + outN[i][1] * cant;
              pos.push(px, yBot, pz, px, yTop, pz);
              nrm.push(outN[i][0], 0, outN[i][1], outN[i][0], 0, outN[i][1]);
              uvs.push(arcS[i], 0, arcS[i], 1);
            }
            for (let i = 0; i < cPts.length - 1; i++) {
              const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
              idx.push(a, c, d, a, d, b);
            }
            const gLed = new THREE.BufferGeometry();
            gLed.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
            gLed.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
            gLed.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
            gLed.setIndex(idx);

            /* Shader Fasad LED 354m Terkupling Penuh Matahari/Bulan/Malam (bilah kisi aluminium fisik siang + gelombang media art biru-orchid-koral malam!) */
            const matMtaLedSkin = patch(new THREE.MeshStandardMaterial({
              color: 0x3b485c, roughness: 0.34, metalness: 0.44, side: THREE.DoubleSide
            }), 'mtaLed354', sh => {
              sh.vertexShader = rep(sh.vertexShader, '#include <common>', '#include <common>\nvarying vec2 vMtaUv;');
              sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvMtaUv = uv;');
              sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', '#include <common>\nvarying vec2 vMtaUv;');
              sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
                float uS = vMtaUv.x, vY = vMtaUv.y;
                /* Bilah kisi aluminium vertikal khas 28.000 bilah LED Mall Taman Anggrek (anti-moire dengan fwidth!) */
                float bFw = fwidth(uS / 0.85);
                float blade = mix(0.68, smoothstep(0.18, 0.34, abs(fract(uS / 0.85) - 0.5)), 1.0 - smoothstep(0.16, 0.52, bFw));
                float pFrame = smoothstep(0.02, 0.04, vY) * (1.0 - smoothstep(0.96, 0.98, vY));
                float w1 = sin(uS * 0.055 - uTime * 0.72 + sin(vY * 4.2 + uTime * 0.35) * 1.4);
                float w2 = cos(uS * 0.095 + uTime * 0.48 - vY * 3.1);
                float w3 = sin((uS * 0.032 + vY * 2.4) - uTime * 0.28);
                vec3 cBlue = srgb(vec3(0.16, 0.44, 0.96));
                vec3 cCyan = srgb(vec3(0.24, 0.78, 0.96));
                vec3 cOrch = srgb(vec3(0.92, 0.32, 0.62));
                vec3 cCoral = srgb(vec3(0.98, 0.58, 0.38));
                vec3 art = mix(cBlue, cCyan, smoothstep(-0.3, 0.6, w1));
                art = mix(art, cOrch, smoothstep(0.28, 0.82, w2) * 0.72);
                art = mix(art, cCoral, smoothstep(0.52, 0.92, w1 * w3) * 0.65);
                /* Siang hari: kisi aluminium metalik memantulkan matahari dengan jejak warna media halus; senja/malam penuh vibran! */
                vec3 aluBase = srgb(vec3(0.26, 0.31, 0.39)) * (0.72 + 0.35 * blade);
                diffuseColor.rgb = mix(aluBase, mix(aluBase, art, 0.55), pFrame) * (0.78 + 0.22 * blade);`);
              sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
                float uS2 = vMtaUv.x, vY2 = vMtaUv.y;
                float bFw2 = fwidth(uS2 / 0.85);
                float blade2 = mix(0.75, smoothstep(0.14, 0.32, abs(fract(uS2 / 0.85) - 0.5)), 1.0 - smoothstep(0.16, 0.52, bFw2));
                float pFrame2 = smoothstep(0.025, 0.05, vY2) * (1.0 - smoothstep(0.95, 0.975, vY2));
                float e1 = sin(uS2 * 0.055 - uTime * 0.72 + sin(vY2 * 4.2 + uTime * 0.35) * 1.4);
                float e2 = cos(uS2 * 0.095 + uTime * 0.48 - vY2 * 3.1);
                float e3 = sin((uS2 * 0.032 + vY2 * 2.4) - uTime * 0.28);
                vec3 mCol = mix(srgb(vec3(0.18, 0.48, 1.0)), srgb(vec3(0.28, 0.82, 0.98)), smoothstep(-0.3, 0.6, e1));
                mCol = mix(mCol, srgb(vec3(0.96, 0.34, 0.64)), smoothstep(0.28, 0.82, e2) * 0.75);
                mCol = mix(mCol, srgb(vec3(1.0, 0.62, 0.38)), smoothstep(0.52, 0.92, e1 * e3) * 0.68);
                /* Inter-relasi otomatis Siang -> Golden Hour -> Senja -> Malam (bukan neon silau di terik siang!) */
                float todGain = mix(0.26, 1.85, smoothstep(0.04, 0.78, uNight));
                totalEmissiveRadiance += mCol * blade2 * pFrame2 * todGain * (1.0 - uCel * 0.45);`);
            });
            const mLed = new THREE.Mesh(gLed, matMtaLedSkin);
            mLed.castShadow = true; mLed.receiveShadow = true; scene.add(mLed);

            /* Bingkai baja mega-frame (top soffit, bottom soffit, & rusuk kantilever vertikal gelap tiap ~12m — persis teknik Davy Sukamta!) */
            for (let i = 0; i < cPts.length - 1; i++) {
              const a = cPts[i], b = cPts[i + 1], nA = outN[i], nB = outN[i + 1];
              const aOut = [a[0] + nA[0] * (cant + 0.12), a[1] + nA[1] * (cant + 0.12)];
              const bOut = [b[0] + nB[0] * (cant + 0.12), b[1] + nB[1] * (cant + 0.12)];
              const gTopB = slopedPrism(aOut, bOut, yTop, yTop + 0.55, yTop, yTop + 0.55, 2.55);
              const gBotB = slopedPrism(aOut, bOut, yBot - 0.52, yBot + 0.04, yBot - 0.52, yBot + 0.04, 2.55);
              if (gTopB) LMK.put(matAndesite, gTopB, fid);
              if (gBotB) LMK.put(matAndesite, gBotB, fid);
              if (i % 2 === 0) {
                const mx = a[0] + nA[0] * (cant * 0.52), mz = a[1] + nA[1] * (cant * 0.52);
                const fRib = frame(mx, mz, Math.atan2(nA[1], nA[0]));
                LMK.put(matAndesite, box(fRib, 0, 0, yBot - 0.45, cant + 0.25, 0.42, 0.36), fid);
                LMK.put(matAndesite, box(fRib, 0, 0, yTop + 0.05, cant + 0.25, 0.42, 0.36), fid);
                /* Kolom batu gelap galeri ritel bawah kantilever (y = 0 -> 9.2m) */
                LMK.put(matAndesite, box(fRib, -cant * 0.25, 0, 0.18, 0.65, 9.1, 0.65), fid);
              }
            }
          }
        }

        /* 2) CENTRAL CONCAVE GRAND ENTRANCE (ring[62..66], (-3838, -540)):
              - TULISAN RAKSASA "TAMAN ANGGREK" menyala putih di atas atap (1:1 foto senja!)
              - LAYAR JUMBOTRON HERO MELENGKUNG di tengah celah
              - LOBI KACA UTAMA 3 LANTAI + KANOPI PORTE-COCHÈRE + 8 LAMPU PLAZA Y-BRANCH & PALEM! */
        {
          /* Arah lobi cekung menghadap langsung ke Timur (+X ke Jl. S. Parman): u = [0.09, -0.996] (N-S), +v = [+0.996, +0.09] (Timur!) */
          const fEnt = frame(-3837.5, -541.5, -1.48);
          /* a) Tulisan Raksasa 3D "TAMAN ANGGREK" pada rangka baja atap (38m x 5.2m, y = 27.1 -> 32.3m — persis foto senja!) */
          LMK.put(matAndesite, box(fEnt, 0, 1.8, 26.8, 37.0, 0.48, 0.85), fid);
          for (const du of [-16, -8, 0, 8, 16]) LMK.put(matAndesite, box(fEnt, du, 1.4, 26.8, 0.36, 4.4, 1.4), fid);
          const matMtaSign = mkCanvasPBR(1024, 160, 'mtaRoofSignTxt', (c, w, h) => {
            c.clearRect(0, 0, w, h);
            c.font = '700 84px Georgia, "Times New Roman", serif';
            c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillStyle = 'rgba(20,24,32,0.45)';
            c.fillText('TAMAN ANGGREK', w * 0.5 + 3, h * 0.54 + 3);
            c.fillStyle = '#f8f7f2';
            c.fillText('TAMAN ANGGREK', w * 0.5, h * 0.54);
          }, { alphaTest: 0.25, double: true, roughness: 0.28, metalness: 0.08 });
          /* Coupling emisi tulisan TAMAN ANGGREK ke time-of-day: putih tegas kena matahari siang, berpendar luminous saat senja/malam! */
          matMtaSign.onBeforeCompile = ((orig) => (sh, ren) => {
            if (orig) orig(sh, ren);
            sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
              totalEmissiveRadiance += diffuseColor.rgb * mix(0.18, 2.25, smoothstep(0.06, 0.72, uNight));`);
          })(matMtaSign.onBeforeCompile);
          matMtaSign.customProgramCacheKey = () => 'mtaSignEmissive';
          const gSign = new THREE.PlaneGeometry(37.5, 5.4);
          gSign.rotateY(fEnt.ry);
          const [sx, sz] = fEnt.P(0, 2.55);
          gSign.translate(sx, 29.8, sz);
          const mSign = new THREE.Mesh(gSign, matMtaSign);
          scene.add(mSign);

          /* b) Layar Jumbotron Hero Melengkung di Tengah (22m x 13.8m, y = 11.2 -> 25.0m) berbingkai baja hitam */
          LMK.put(matAndesite, box(fEnt, 0, 2.8, 10.7, 23.4, 14.8, 1.35), fid);
          const matHeroJumbo = patch(new THREE.MeshStandardMaterial({ color: 0x262834, roughness: 0.24, metalness: 0.12 }), 'mtaHeroJumbo', sh => {
            sh.vertexShader = rep(sh.vertexShader, '#include <common>', '#include <common>\nvarying vec2 vJUv;');
            sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvJUv = uv;');
            sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', '#include <common>\nvarying vec2 vJUv;');
            sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
              vec2 q = vJUv * 2.0 - 1.0;
              float r = length(q * vec2(1.15, 0.95));
              float sw = sin(q.x * 3.8 - uTime * 1.1 + q.y * 2.6) * 0.5 + 0.5;
              vec3 bg = mix(srgb(vec3(0.08, 0.14, 0.36)), srgb(vec3(0.24, 0.44, 0.92)), smoothstep(1.15, 0.15, r));
              vec3 rib = mix(srgb(vec3(0.96, 0.46, 0.62)), srgb(vec3(1.0, 0.84, 0.52)), sw);
              vec3 col = mix(bg, rib, smoothstep(0.62, 0.12, abs(q.y - sin(q.x * 2.4 + uTime * 0.85) * 0.38)));
              diffuseColor.rgb = col;`);
            sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
              totalEmissiveRadiance += diffuseColor.rgb * mix(0.42, 2.15, smoothstep(0.05, 0.78, uNight));`);
          });
          const gJumbo = new THREE.PlaneGeometry(22.0, 13.6);
          gJumbo.rotateY(fEnt.ry);
          const [jx, jz] = fEnt.P(0, 3.60);
          gJumbo.translate(jx, 18.1, jz);
          const mJumbo = new THREE.Mesh(gJumbo, matHeroJumbo);
          scene.add(mJumbo);

          /* c) Lobi Kaca Utama 3 Lantai + Kanopi Porte-Cochère Melayang + Kolom Drop-off + 6 Lampu Y-Branch & Palem Boulevard Depan! */
          LMK.put(matMtaWarmGal, box(fEnt, 0, 1.4, 0.2, 24.0, 10.4, 2.6), fid);
          for (const du of [-11.5, -5.8, 0, 5.8, 11.5]) LMK.put(w1Champ, box(fEnt, du, 2.8, 0.2, 0.52, 10.4, 0.65), fid);
          LMK.put(matWhiteClean, box(fEnt, 0, 7.6, 5.2, 26.5, 0.68, 9.8), fid);
          LMK.put(w1SkyGlass,    box(fEnt, 0, 7.6, 5.9, 24.8, 0.28, 8.6), fid);
          LMK.put(lbGlow,        box(fEnt, 0, 12.2, 5.0, 24.5, 0.18, 0.25), fid);
          for (const du of [-9.5, 9.5]) LMK.put(matAndesite, cyl(...fEnt.P(du, 10.8), 0.2, 5.1, 0.42, 0.48, 10), fid);
          /* 4 Lampu Plaza Y-Branch Modern berbaris ke SAMPING mengikuti pinggiran trotoar kiri & kanan kanopi (dv=9.0 -> 100% di trotoar, NOL tiang/pohon jamur di tengah aspal!) */
          for (const du of [-26, -18, 18, 26]) {
            const dv = 9.0, [lx, lz] = fEnt.P(du, dv);
            LMK.put(matWhiteClean, cyl(lx, lz, 0.2, 7.2, 0.12, 0.18, 8), -1);
            LMK.put(matWhiteClean, box(fEnt, du, dv, 6.9, 2.2, 0.16, 0.22), -1);
            LMK.put(lbGlow,        box(fEnt, du, dv, 6.75, 2.0, 0.14, 0.28), -1);
          }
        }

        /* 3) BESPOKE PODIUM ROOFTOP OASIS (y = 28.0m — 2 Skylight Kubah Lengkung Kaca-Baja, 2 Kolam Renang Resor, Taman Tropis, & Chiller Yard — 100% BEBAS 8 MENARA!) */
        {
          const yR = H + 0.15;
          /* a) 2 Barrel-Vaulted Curved Glass Atrium Skylights (Atrium Tengah & Ice Rink, lengkung setengah silinder + rusuk baja!) */
          const addVaultSkylight = (vx, vz, len, rad, ang) => {
            const fV = frame(vx, vz, ang);
            LMK.put(matWhiteClean, box(fV, 0, 0, yR, len + 1.4, 1.35, rad * 2 + 1.4), fid);
            const gVault = new THREE.CylinderGeometry(rad, rad, len, 16, 1, false, 0, Math.PI);
            gVault.rotateZ(Math.PI * 0.5); gVault.rotateY(fV.ry);
            gVault.translate(vx, yR + 1.25, vz);
            const mV = new THREE.Mesh(gVault, w1SkyGlass);
            mV.castShadow = true; mV.receiveShadow = true; scene.add(mV);
            for (let u = -len * 0.45; u <= len * 0.45 + 0.1; u += len / 5) {
              LMK.put(matAndesite, box(fV, u, 0, yR + 1.25, 0.36, rad + 0.25, rad * 2 + 0.4), fid);
            }
          };
          addVaultSkylight(-3862, -534, 24.0, 7.2, 0.18); // Center Atrium Skylight
          addVaultSkylight(-3848, -612, 20.0, 6.2, 0.48); // North Rink Skylight

          /* b) 2 Kolam Renang Resor Kondominium di Atap Podium + Dek Travertine + Pergola + 16 Pohon Taman Atap! */
          for (const [px, pz, ang, pw, pd] of [[-3942, -476, 0.25, 22, 11], [-3828, -678, 0.55, 20, 10]]) {
            const fP = frame(px, pz, ang);
            LMK.put(matWhiteClean, box(fP, 0, 0, yR, pw + 5.5, 0.36, pd + 5.5), fid);
            LMK.put(matCyanGlass,  box(fP, 0, 0, yR + 0.32, pw, 0.14, pd), fid);
            LMK.put(w1Green,       box(fP, 0, pd * 0.5 + 4.8, yR, pw + 4, 0.42, 4.5), fid);
            LMK.put(w1Green,       box(fP, 0, -pd * 0.5 - 4.8, yR, pw + 4, 0.42, 4.5), fid);
            for (const du of [-pw * 0.36, 0, pw * 0.36]) {
              for (const sd of [-1, 1]) {
                const [tx, tz] = fP.P(du, sd * (pd * 0.5 + 4.8));
                LMK.put(matAndesite, cyl(tx, tz, yR + 0.35, 3.8, 0.16, 0.22, 6), fid);
                const gCr = new THREE.IcosahedronGeometry(2.1, 1); gCr.scale(1.2, 0.62, 1.15); gCr.translate(tx, yR + 4.3, tz);
                LMK.put(sd > 0 ? matLeafL : matLeafD, gCr, fid);
              }
            }
          }
          /* c) Taman Hijau Atap Tengah & Yard Chiller Pendingin di Sudut Barat (-3968, -568) */
          const fCh = frame(-3968, -568, 0.62);
          LMK.put(matAndesite, box(fCh, 0, 0, yR, 20, 3.2, 14), fid);
          for (const du of [-6.5, -2.2, 2.2, 6.5]) {
            for (const dv of [-3.2, 3.2]) {
              LMK.put(matWhiteClean, cyl(...fCh.P(du, dv), yR + 3.2, 1.8, 1.55, 1.75, 12), fid);
              LMK.put(matAndesite,   cyl(...fCh.P(du, dv), yR + 5.0, 0.22, 1.15, 1.15, 10), fid);
            }
          }
        }
      });

      /* 7) KORIDOR JL. TOMANG RAYA (SESUAI FOTO GOOGLE MAPS ALEX!), GROGOL, & SLIPI:
         J Trust Bank, Panorama JTB, SPBU Pertamina 31.114.05, EZ Padel Tomang, Trinity International School, BCA Tomang (panel surya!),
         KDK / Tarakusuma Indah, Wisma Lumbini, Danamon, bp Ultimate & TUKU, Stasiun Pompa Cideng, SPBU, Minimarket, & Gerbang Tol! */
      /* J Trust Bank KCP Tomang (w506372644): sudut utara ramp Jembatan Tomang Raya */
      addDet('w506372644', ({ r, fid, ring, scaleR }) => {
        const H = r.h;
        LMK.put(matAndesite, ext([scaleR(ring, 1.028)], 0, 3.8), fid);
        LMK.put(matCyanGlass, ext([scaleR(ring, 1.015)], 3.8, H - 1.2), fid);
        for (let y = 3.8; y < H - 1.0; y += 3.5) LMK.put(matWhiteClean, ext([scaleR(ring, 1.028)], y, y + 0.48), fid);
        LMK.put(spbuBlu, ext([scaleR(ring, 1.045)], H - 1.2, H + 1.1), fid);
        LMK.put(matWhiteClean, ext([scaleR(ring, 1.05)], H + 1.1, H + 1.45), fid);
      });
      /* Panorama JTB Head Office / PT Gawih Jaya Jakarta 2 (w506372662, 5.465 m² Jl. Tomang Raya): gedung kantor modern 6 lantai putih-kaca + sirip vertikal + deck mekanikal atap */
      addDet('w506372662', ({ r, fid, ring, scaleR }) => {
        const H = r.h;
        LMK.put(matAndesite, ext([scaleR(ring, 1.02)], 0, 4.2), fid);
        LMK.put(w1SkyGlass, ext([scaleR(ring, 1.012)], 4.2, H - 0.8), fid);
        for (let y = 4.2; y < H; y += 3.8) LMK.put(matWhiteClean, ext([scaleR(ring, 1.028)], y, y + 0.62), fid);
        for (const e of edges(ring, 7)) {
          const nF = Math.max(4, Math.floor(e.l / 5.2));
          for (let k = 0; k <= nF; k++) LMK.put(w1Champ, box(e.fr, (k / nF) * e.l, -0.32, 4.2, 0.34, H - 4.2, 0.44), fid);
        }
        LMK.put(matWhiteClean, ext([scaleR(ring, 1.04)], H - 0.5, H + 1.1), fid);
        LMK.put(matAndesite, ext([scaleR(ring, 0.52)], H + 1.1, H + 3.2), fid);
      });
      /* Trinity International School / SD & SMP Trinity (w497108813, Jl. Tomang Raya): sekolah 5 lantai putih cerah + koridor teduh & core tangga kaca */
      addDet('w497108813', ({ r, fid, ring, scaleR }) => {
        const H = r.h;
        LMK.put(w1SkyGlass, ext([scaleR(ring, 1.01)], 3.2, H - 0.6), fid);
        for (let y = 3.4; y < H; y += 3.6) LMK.put(matWhiteClean, ext([scaleR(ring, 1.032)], y, y + 0.95), fid);
        LMK.put(matWhiteClean, ext([scaleR(ring, 1.042)], H - 0.4, H + 1.2), fid);
        LMK.put(spbuBlu, ext([scaleR(ring, 1.046)], H + 1.2, H + 1.55), fid);
      });
      /* BCA KCP Tomang Raya (w497108756, sebelah Trinity International School): fasad biru BCA + PANEL SURYA DI ATAP persis foto satelit Google Maps! */
      addDet('w497108756', ({ r, fid, ring, scaleR, cx, cz }) => {
        const H = r.h;
        LMK.put(matAndesite, ext([scaleR(ring, 1.024)], 0, 3.6), fid);
        LMK.put(w1SkyGlass, ext([scaleR(ring, 1.012)], 3.6, H - 0.8), fid);
        LMK.put(spbuBlu, ext([scaleR(ring, 1.045)], H - 1.1, H + 0.95), fid);
        LMK.put(matWhiteClean, ext([scaleR(ring, 1.05)], H + 0.95, H + 1.25), fid);
        /* Barisan panel surya di atap datar BCA KCP Tomang Raya (terlihat sangat jelas di foto satelit!) */
        const fSol = frame(cx, cz, -0.58);
        for (let row = -1; row <= 1; row++) {
          for (let col = -1; col <= 1; col++) {
            LMK.put(matSolar, box(fSol, col * 5.2, row * 4.4, H + 1.32, 4.4, 0.25, 3.2), fid);
          }
        }
      });
      /* KDK Indonesia / PT Tarakusuma Indah / Cosa Building (w121716547, Jl. Tomang Raya – Jl. Rasamala): gedung showroom & kantor 4 lantai putih-kaca + kanopi */
      addDet('w121716547', ({ r, fid, ring, scaleR }) => {
        const H = r.h;
        LMK.put(w1SkyGlass, ext([scaleR(ring, 1.012)], 3.6, H - 0.5), fid);
        for (let y = 3.6; y < H; y += 3.6) LMK.put(stoneLM, ext([scaleR(ring, 1.028)], y, y + 0.78), fid);
        LMK.put(matWhiteClean, ext([scaleR(ring, 1.038)], H - 0.4, H + 0.9), fid);
        LMK.put(spbuBlu, ext([scaleR(ring, 1.042)], H + 0.9, H + 1.3), fid);
      });
      /* Wisma Lumbini (w521437829), Bank Danamon Tomang (w521437836), BRI Tomang (w497108693), Gedung Batik Semar (w121716556), Gedung Darmawan (w121716541), STMIK Indonesia (w492512049) */
      addDet('w521437829', ({ r, fid, ring, scaleR }) => {
        const H = r.h;
        LMK.put(w1SkyGlass, ext([scaleR(ring, 1.012)], 3.4, H - 0.5), fid);
        for (let y = 3.6; y < H; y += 3.6) LMK.put(stoneLM, ext([scaleR(ring, 1.028)], y, y + 0.72), fid);
        LMK.put(w1Champ, ext([scaleR(ring, 1.038)], H - 0.3, H + 0.95), fid);
      });
      addDet('w521437836', ({ r, fid, ring, scaleR }) => {
        const H = r.h;
        LMK.put(w1SkyGlass, ext([scaleR(ring, 1.012)], 3.4, H - 0.8), fid);
        LMK.put(spbuYel, ext([scaleR(ring, 1.044)], H - 1.2, H + 0.75), fid);
        LMK.put(matAndesite, ext([scaleR(ring, 1.048)], H + 0.75, H + 1.05), fid);
      });
      addDet('w497108693', ({ r, fid, ring, scaleR }) => {
        const H = r.h;
        LMK.put(w1SkyGlass, ext([scaleR(ring, 1.012)], 3.2, H - 0.7), fid);
        LMK.put(spbuBlu, ext([scaleR(ring, 1.044)], H - 1.1, H + 0.7), fid);
        LMK.put(matWhiteClean, ext([scaleR(ring, 1.048)], H + 0.7, H + 1.0), fid);
      });
      for (const gid of ['w121716556', 'w121716541', 'w492512049']) addDet(gid, ({ r, fid, ring, scaleR }) => {
        const H = r.h;
        LMK.put(w1SkyGlass, ext([scaleR(ring, 1.01)], 3.4, H - 0.6), fid);
        for (let y = 3.5; y < H; y += 3.6) LMK.put(stoneLM, ext([scaleR(ring, 1.026)], y, y + 0.65), fid);
        LMK.put(stoneLM, ext([scaleR(ring, 1.036)], H - 0.4, H + 0.85), fid);
      });
      /* Bantaran Banjir Kanal Barat sebelah rel kereta (Jl. Bakti, sejajar 100% lurus dengan rel KRL w494047093 ang=0.965 rad!):
         Tanpa kotak alas coklat jelek; pagar besi putih tepat di tepi rel kereta + 4 bedeng seng rapi + 2 gerobak 100% di tanah kering (bebas air & bebas kolong jembatan!) */
      {
        const matZinc = patch(new THREE.MeshStandardMaterial({ color: 0x6f7376, roughness: 0.72, metalness: 0.35 }), 'bkbZinc');
        const matRust = patch(new THREE.MeshStandardMaterial({ color: 0x6e4736, roughness: 0.85, metalness: 0.22 }), 'bkbRust');
        const matWood = patch(new THREE.MeshStandardMaterial({ color: 0x5c4734, roughness: 0.92, metalness: 0.0 }), 'bkbWood');
        const matTarp = patch(new THREE.MeshStandardMaterial({ color: 0x2f5a8a, roughness: 0.78, metalness: 0.02 }), 'bkbTarp');
        /* Pusat strip tanah kering antara rel timur KRL (off=15.8m) & turap kanal timur (off=38m), s=9..45m selatan Jembatan Tomang */
        const fB = frame(-2368.7, -1116.8, 0.965);
        /* Pagar besi putih lurus persis di sisi timur rel kereta (dv=+8.2 -> off=17.3m, du=-18..+18) */
        for (let u = -18; u <= 18; u += 4.5) {
          LMK.put(matWhiteClean, box(fB, u, 8.2, 0.22, 0.14, 1.35, 0.14), -1);
        }
        LMK.put(matWhiteClean, box(fB, 0, 8.2, 1.42, 36.4, 0.10, 0.10), -1);
        LMK.put(matWhiteClean, box(fB, 0, 8.2, 0.78, 36.4, 0.08, 0.08), -1);
        /* 4 bedeng/gubuk kecil pinggir kali berbaris lurus sejajar rel kereta (dv=+3.0 -> off=22.5m) */
        const SHACKS = [
          [-13.0, 3.0, 5.2, 2.5, 3.8, matZinc],
          [ -4.5, 3.0, 5.6, 2.6, 4.0, matRust],
          [  4.5, 3.0, 5.4, 2.4, 3.8, matTarp],
          [ 13.0, 3.0, 5.0, 2.5, 3.6, matZinc],
        ];
        for (const [du, dv, sw, sh, sd, rMat] of SHACKS) {
          LMK.put(matWood, box(fB, du, dv, 0.22, sw, sh, sd), -1);
          LMK.put(rMat, box(fB, du, dv, 0.22 + sh, sw + 0.4, 0.14, sd + 0.4), -1);
        }
        /* 2 gerobak dorong rapi di tepi jalur dalam pagar (dv=+6.0) */
        for (const du of [-8.8, 8.8]) {
          LMK.put(matRust, box(fB, du, 6.0, 0.42, 1.75, 0.82, 0.92), -1);
          LMK.put(matWood, box(fB, du - 1.05, 6.0, 0.60, 0.80, 0.10, 0.72), -1);
        }
      }
      /* SPBU bp Ultimate & Toko Kopi TUKU Tomang (w521437857): kanopi hijau-kuning khas bp modern */
      addDet('w521437857', ({ r, fid, ring, scaleR }) => {
        const H = 6.2, rF = scaleR(ring, 1.06);
        LMK.put(matBpGrn, ext([rF], H - 1.1, H + 0.35), fid);
        LMK.put(spbuYel, ext([scaleR(ring, 1.07)], H + 0.35, H + 0.65), fid);
        for (const e of edges(rF, 5)) LMK.put(lbGlow, box(e.fr, e.l * 0.5, -0.18, H - 1.05, e.l * 0.85, 0.28, 0.25), fid);
      });
      /* SPBU Pertamina 31.114.05 Tomang Raya (di sebelah barat Panorama JTB, sesuai pin Google Maps Alex!) */
      { const [px, pz] = toXZ(106.80325, -6.17426), fP = frame(px, pz, -0.58);
        LMK.put(spbuRed, box(fP, 0, 0, 5.2, 22, 1.1, 12), -1);
        LMK.put(matWhiteClean, box(fP, 0, 0, 6.3, 22.4, 0.35, 12.4), -1);
        LMK.put(lbGlow, box(fP, 0, 6.1, 5.4, 19, 0.28, 0.22), -1);
        for (const sx of [-7, 7]) for (const sz of [-3.5, 3.5]) LMK.put(matWhiteClean, box(fP, sx, sz, 0, 0.7, 5.2, 0.7), -1);
        LMK.put(spbuRed, box(fP, 12.5, 4.5, 0, 1.4, 8.2, 0.55), -1);
        LMK.put(lbGlow, box(fP, 12.5, 4.85, 5.2, 1.1, 2.5, 0.14), -1);
      }
      /* EZ Padel Tomang (tepat di sisi selatan Jl. Tomang Raya depan Trinity & BCA, sesuai foto satelit Alex!):
         Kanopi baja hitam modern + 2 lapangan padel karpet biru pirus + dinding kaca transparan */
      { const [ex, ez] = toXZ(106.80395, -6.17488), fE = frame(ex, ez, -0.58);
        LMK.put(matPadel, box(fE, 0, 0, 0.16, 24, 0.18, 16), -1);
        LMK.put(matAndesite, box(fE, 0, 0, 6.2, 25.5, 0.55, 17.5), -1);
        LMK.put(matWhiteClean, box(fE, 0, 0, 6.75, 25.2, 0.25, 17.2), -1);
        for (const sx of [-11.5, 0, 11.5]) for (const sz of [-7.8, 7.8]) LMK.put(matAndesite, box(fE, sx, sz, 0, 0.45, 6.2, 0.45), -1);
        LMK.put(w1SkyGlass, box(fE, -11.4, 0, 0.3, 0.16, 3.2, 15.2), -1);
        LMK.put(w1SkyGlass, box(fE, 11.4, 0, 0.3, 0.16, 3.2, 15.2), -1);
      }
      /* SPBU 3D (Pertamina merah-putih, Shell kuning-merah, VIVO biru-putih): kanopi tinggi + 4 kolom baja + lampu bawah kanopi + totem harga */
      for (const [sid, brand] of [['w762105880','pertamina'],['w757042422','pertamina'],['w762013752','pertamina'],['w1319706058','shell'],['w1319706064','shell'],['w1319706062','shell'],['w1317971455','vivo']]) addDet(sid, ({ r, fid, ring, scaleR, cx, cz }) => {
        const H = 6.0, fasciaMat = brand === 'shell' ? spbuYel : brand === 'vivo' ? spbuBlu : spbuRed;
        const trimMat = brand === 'shell' ? spbuRed : matWhiteClean, rF = scaleR(ring, 1.06);
        LMK.put(fasciaMat, ext([rF], H - 1.1, H + 0.35), fid);
        LMK.put(trimMat, ext([scaleR(ring, 1.07)], H + 0.35, H + 0.65), fid);
        for (const e of edges(rF, 6)) LMK.put(lbGlow, box(e.fr, e.l * 0.5, -0.18, H - 1.05, e.l * 0.85, 0.28, 0.25), fid);
        /* Totem harga SPBU di sudut terdekat */
        const fTot = frame(cx + 12, cz + 8, 0);
        LMK.put(fasciaMat, box(fTot, 0, 0, 0, 1.4, 8.2, 0.55), fid);
        LMK.put(lbGlow, box(fTot, 0, 0.3, 5.2, 1.1, 2.6, 0.15), fid);
      });
      /* Minimarket 3D: Indomaret (biru-kuning-merah) & Alfamart (merah-kuning-biru) */
      for (const [mid, isIndo] of [['w1110209212', true], ['w495380274', true], ['w521136926', true], ['w507225463', false], ['w508848985', false]]) addDet(mid, ({ r, fid, ring, scaleR }) => {
        const H = r.h || 5.2, rF = scaleR(ring, 1.04);
        LMK.put(isIndo ? spbuBlu : spbuRed, ext([rF], H - 0.9, H - 0.35), fid);
        LMK.put(spbuYel, ext([scaleR(ring, 1.045)], H - 0.35, H + 0.05), fid);
        LMK.put(isIndo ? spbuRed : spbuBlu, ext([rF], H + 0.05, H + 0.45), fid);
        for (const e of edges(rF, 5)) LMK.put(lbGlow, box(e.fr, e.l * 0.5, -0.16, H - 0.95, e.l * 0.8, 0.22, 0.2), fid);
      });
      /* Gerbang Tol Jasa Marga 3D (GT Tomang, GT Tanjung Duren, GT Slipi 1, GT Slipi 2): kanopi bentang lebar + 4 gardu GTO + lampu malam! */
      const TOLL_GATES = [
        [106.79352, -6.18164, 0.42, 26],  // Gerbang Tol Tomang
        [106.79048, -6.17314, 0.18, 22],  // Gerbang Tol Tanjung Duren (dekat Central Park 2)
        [106.79859, -6.19982, 0.10, 22],  // Gerbang Tol Slipi 1
        [106.79753, -6.19515, 0.12, 22],  // Gerbang Tol Slipi 2
      ];
      for (const [lon, lat, ang, spanW] of TOLL_GATES) {
        const [gx, gz] = toXZ(lon, lat), fG = frame(gx, gz, ang);
        LMK.put(matWhiteClean, box(fG, 0, 0, 5.8, spanW, 1.1, 8.2), -1);
        LMK.put(spbuBlu, box(fG, 0, 0, 6.9, spanW + 0.4, 0.65, 8.5), -1);
        LMK.put(spbuYel, box(fG, 0, 0, 7.55, spanW + 0.5, 0.28, 8.6), -1);
        LMK.put(lbGlow, box(fG, 0, 4.2, 6.2, spanW * 0.9, 0.32, 0.25), -1);
        LMK.put(lbGlow, box(fG, 0, -4.2, 6.2, spanW * 0.9, 0.32, 0.25), -1);
        for (let k = -1.5; k <= 1.5; k += 1.0) {
          const bx = k * (spanW * 0.25);
          LMK.put(matWhiteClean, box(fG, bx, 0, 0, 1.6, 5.8, 5.8), -1);
          LMK.put(w1SkyGlass, box(fG, bx, 0, 1.4, 1.7, 2.2, 3.2), -1);
        }
      }
      /* =========================================================================
         UNIVERSITAS TRISAKTI — REDESIGN ARSITEKTURAL 2026 LENGKAP (3 KAMPUS!):
         1) KAMPUS A GROGOL (Jl. Kyai Tapa No. 1): Gedung M Dr. Sjarif Thajeb (12 lantai, 46 m, waffle-coffered canopy, crown "UNIVERSITAS TRISAKTI"),
            Gerbang Utama ikonik lengkung "UNIVERSITAS TRISAKTI / KAMPUS PAHLAWAN REFORMASI" + kanopi koridor hijau, Monumen Tragedi 12 Mei 1998 (4 pilar),
            New Gate S. Parman (2025/2026), & fasad terpadu 12 gedung fakultas (A1/A2, C, D, E, F&G, H/I/K, N, O, P, S, T)!
         2) TRISAKTI SCHOOL OF MANAGEMENT (w518483263, Jl. Kyai Tapa No. 20, 36 m): brise-soleil beton miring tiap lantai + sirip trapesium taupe berlogo Trisakti!
         3) KAMPUS B FAKULTAS KEDOKTERAN & FKG (w518483265, Jl. Kyai Tapa No. 260, 28 m): Gedung Ki Hajar Dewantara + gerbang tangga marmer putih & dinding lengkung perunggu berlogo emas!
         ========================================================================= */
      {
        const matUsaNavy  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x16326b, roughness: 0.40, metalness: 0.16 }), 'usaNavy', { scale: 0.42, wetK: 0.18 });
        const matUsaTile  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xeae8e0, roughness: 0.54, metalness: 0.04 }), 'usaTile', { scale: 0.34, wetK: 0.22 });
        const matUsaDarkG = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1c2732, roughness: 0.08, metalness: 0.12 }), 'usaDarkG', { floorH: 3.5, bayW: 2.2, envBoost: 1.50, nightLit: 0.88 });
        const matUsaTaupe = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x7b7167, roughness: 0.58, metalness: 0.08 }), 'usaTaupe', { scale: 0.38, wetK: 0.20 });
        const matUsaBrnz  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4b4238, roughness: 0.46, metalness: 0.24 }), 'usaBrnz', { scale: 0.42, wetK: 0.18 });
        const matUsaCanG  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1f6b56, roughness: 0.48, metalness: 0.16 }), 'usaCanG', { scale: 0.45, wetK: 0.20 });
        /* Vektor lambang Trisula Universitas Trisakti (untuk semua papan nama Kampus A, TSM, & FK Kampus B!) */
        const drawTrisula = (c, cx, cy, sc, col) => {
          c.save(); c.translate(cx, cy); c.scale(sc, sc);
          c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 4.5; c.lineJoin = 'round';
          /* Mata tombak tengah menjulang */
          c.beginPath(); c.moveTo(0, -48); c.quadraticCurveTo(9, -18, 6, 16); c.lineTo(14, 24);
          c.lineTo(0, 18); c.lineTo(-14, 24); c.lineTo(-6, 16); c.quadraticCurveTo(-9, -18, 0, -48); c.fill();
          /* Sayap lengkung kiri & kanan */
          for (const s of [-1, 1]) {
            c.beginPath(); c.moveTo(s * 6, 12); c.bezierCurveTo(s * 36, 18, s * 46, -10, s * 22, -30);
            c.quadraticCurveTo(s * 32, -8, s * 18, 4); c.quadraticCurveTo(s * 12, 8, s * 6, 6); c.closePath(); c.fill();
          }
          /* Alas trisula */
          c.beginPath(); c.arc(0, 26, 26, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
          c.restore();
        };

        /* 1A) GEDUNG M — DR. SJARIF THAJEB (w518483250, 12 Lantai = 46 m, Kampus A Universitas Trisakti — 1:1 foto Liputan6 & Kompas 2025!) */
        addDet('w518483250', ({ r, fid }) => {
          const H = r.h; // 46 m
          const fGM = frame(-4230.0, -1704.5, -0.05); // -v menghadap Utara ke Gerbang Utama & Jl. Kyai Tapa, -u menghadap Barat ke Jl. S. Parman
          /* Podium dasar & tangga granit gelap + kolom lobi Museum Tragedi 12 Mei */
          LMK.put(matAndesite, box(fGM, 0, 0, 0.0, 29.5, 5.4, 28.5), fid);
          LMK.put(matUsaDarkG, box(fGM, 0, -14.3, 0.4, 22.0, 4.8, 0.35), fid);
          for (let st = 0; st < 5; st++) LMK.put(matAndesite, box(fGM, 0, -15.5 - st * 0.72, 0.0, 16.0, 1.35 - st * 0.24, 0.8), fid);
          /* Kanopi Porte-Cochère Beton Keramik Putih Melayang + Plafon Waffle-Coffered 3D (persis foto Kompas 2025!) */
          LMK.put(matUsaTile,  box(fGM, 0, -18.5, 5.1, 15.5, 1.85, 8.8), fid);
          LMK.put(matWhiteClean, box(fGM, 0, -18.5, 4.85, 14.8, 0.30, 8.2), fid);
          for (let gu = -5.5; gu <= 5.5; gu += 2.75) LMK.put(matAndesite, box(fGM, gu, -18.5, 4.65, 0.32, 0.28, 7.6), fid);
          for (let gv = -15.5; gv >= -21.5; gv -= 2.0) LMK.put(matAndesite, box(fGM, 0, gv, 4.65, 14.0, 0.28, 0.32), fid);
          /* Papan tulisan huruf timbul "GEDUNG DR. SJARIF THAJEB" di bibir kanopi depan (persis foto Kompas 2025!) */
          const matGmCanSign = mkArchSign(768, 160, 'usaGmCanopy', (c, w, h) => {
            c.fillStyle = '#e7e5dd'; c.fillRect(0, 0, w, h);
            c.strokeStyle = 'rgba(0,0,0,0.08)'; c.lineWidth = 2;
            for (let x = 0; x < w; x += 24) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
            for (let y = 0; y < h; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
            c.fillStyle = '#262b30'; c.textAlign = 'center'; c.textBaseline = 'middle';
            c.font = '800 40px sans-serif'; c.fillText('GEDUNG', w * 0.5, h * 0.30);
            c.font = '800 58px sans-serif'; c.fillText('DR. SJARIF THAJEB', w * 0.5, h * 0.70);
          });
          putArchSign(matGmCanSign, 15.0, 1.8, fGM, 0, -22.98, 6.02, Math.PI);
          /* Badan Menara 12 Lantai Bertingkat Modernis (pita spandrel keramik putih tebal + jendela pita gelap terbenam, persis foto kiri atas!) */
          LMK.put(matUsaDarkG, box(fGM, 0, 0, 5.4, 28.4, H - 8.2, 27.4), fid);
          for (let fl = 0; fl < 10; fl++) {
            const y = 6.2 + fl * 3.55;
            const flare = fl >= 7 ? (fl - 6) * 0.45 : 0; // siluet mahkota sedikit melebar di puncak khas Gedung M!
            LMK.put(matUsaTile, box(fGM, 0, 0, y, 31.2 + flare, 1.95, 30.2 + flare), fid);
            LMK.put(matAndesite, box(fGM, 0, 0, y - 0.16, 31.0 + flare, 0.18, 30.0 + flare), fid);
          }
          /* Mahkota Atap Cantilever + Papan Tulisan "UNIVERSITAS TRISAKTI" di Sisi Utara & Barat (persis foto Liputan6!) */
          LMK.put(matUsaTile, box(fGM, 0, 0, H - 3.6, 33.8, 3.6, 32.8), fid);
          LMK.put(matUsaNavy, box(fGM, 0, 0, H, 34.2, 0.48, 33.2), fid);
          LMK.put(matUsaTile, box(fGM, 0, 0, H + 0.48, 16.0, 4.2, 14.0), fid); // rumah mesin lift atap
          const matGmTopSign = mkArchSign(1024, 160, 'usaGmRoofSign', (c, w, h) => {
            c.fillStyle = '#ecebe5'; c.fillRect(0, 0, w, h);
            c.fillStyle = '#1b3878'; c.font = '800 72px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillText('UNIVERSITAS TRISAKTI', w * 0.48, h * 0.54);
            drawTrisula(c, w * 0.92, h * 0.52, 0.95, '#1b3878');
          });
          putArchSign(matGmTopSign, 32.0, 3.2, fGM, 0, -16.48, H - 1.8, Math.PI);              // menghadap Utara (Jl. Kyai Tapa)
          putArchSign(matGmTopSign, 31.0, 3.2, fGM, -16.98, 0, H - 1.8, -Math.PI * 0.5);       // menghadap Barat (Jl. S. Parman)
        });

        /* 1B) GERBANG UTAMA IKONIK UNIVERSITAS TRISAKTI KAMPUS A (-4172, -1832, menghadap Utara ke Jl. Kyai Tapa — 1:1 foto Liputan6!) */
        {
          const fGateA = frame(-4172.0, -1832.0, -0.08);
          /* Balok gerbang putih raksasa + 2 sirip lengkung tinggi di kiri & kanan */
          LMK.put(matUsaTile, box(fGateA, 0, 0, 4.6, 26.0, 4.8, 1.8), -1);
          for (const su of [-1, 1]) {
            /* Pilar dasar batu abu + sirip sayap melengkung bertingkat khas Gerbang Trisakti! */
            LMK.put(matAndesite, box(fGateA, su * 15.2, 0, 0.0, 5.2, 3.4, 2.4), -1);
            LMK.put(matUsaTile,  box(fGateA, su * 14.8, 0, 3.4, 5.8, 7.6, 1.9), -1);
            LMK.put(matUsaTile,  box(fGateA, su * 17.6, 0, 3.4, 2.2, 5.6, 1.8), -1);
            LMK.put(matUsaTile,  box(fGateA, su * 19.2, 0, 3.4, 1.6, 3.8, 1.7), -1);
            /* Bunting kain Merah-Putih di tembok pagar kiri & kanan gerbang (persis foto!) */
            LMK.put(spbuRed,       box(fGateA, su * 21.8, -0.8, 1.8, 7.5, 0.75, 0.16), -1);
            LMK.put(matWhiteClean, box(fGateA, su * 21.8, -0.8, 1.1, 7.5, 0.70, 0.16), -1);
            LMK.put(matAndesite,   box(fGateA, su * 21.8, 0.0, 0.0, 8.0, 2.6, 0.65), -1);
          }
          /* Pintu pagar besi hijau tua + Pos Satpam sisi kanan */
          LMK.put(matUsaCanG,  box(fGateA, -5.5, 0, 0.2, 10.2, 2.6, 0.28), -1);
          LMK.put(matUsaCanG,  box(fGateA,  5.5, 0, 0.2, 10.2, 2.6, 0.28), -1);
          LMK.put(matAndesite, box(fGateA, 11.2, 0.8, 0.0, 4.2, 3.5, 3.8), -1);
          LMK.put(matUsaTile,  box(fGateA, 11.2, 0.8, 3.5, 4.8, 0.5, 4.4), -1);
          /* Papan Huruf Timbul Raksasa "UNIVERSITAS TRISAKTI" + Logo Trisula Kiri + "KAMPUS PAHLAWAN REFORMASI" Kanan (1:1 foto!) */
          const matGateSign = mkArchSign(1536, 320, 'usaMainGateSign', (c, w, h) => {
            c.fillStyle = '#ebebea'; c.fillRect(0, 0, w, h);
            c.strokeStyle = 'rgba(0,0,0,0.08)'; c.lineWidth = 2;
            for (let x = 0; x < w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
            drawTrisula(c, w * 0.11, h * 0.52, 2.2, '#1e428a');
            c.fillStyle = '#1e428a'; c.textAlign = 'center'; c.textBaseline = 'middle';
            c.font = '800 84px Georgia, serif';  c.fillText('UNIVERSITAS', w * 0.50, h * 0.30);
            c.font = '800 132px Georgia, serif'; c.fillText('T R I S A K T I', w * 0.50, h * 0.72);
            c.fillStyle = '#242930'; c.textAlign = 'left'; c.font = '800 40px sans-serif';
            c.fillText('KAMPUS', w * 0.835, h * 0.32);
            c.fillText('PAHLAWAN', w * 0.835, h * 0.54);
            c.fillText('REFORMASI', w * 0.835, h * 0.76);
          });
          putArchSign(matGateSign, 36.0, 4.9, fGateA, 0, -0.98, 7.1, Math.PI);
          /* Koridor Kanopi Pejalan Kaki Beratap Hijau-Teal memanjang dari Gerbang Utama masuk ke plaza kampus (berhenti rapi sebelum Gedung R!) */
          LMK.put(matUsaCanG, box(fGateA, 3.2, 22.0, 3.1, 4.4, 0.32, 36.0), -1);
          for (let gv = 6; gv <= 38; gv += 6.4) {
            LMK.put(matAndesite, cyl(...fGateA.P(1.4, gv), 0.1, 3.0, 0.12, 0.14, 6), -1);
            LMK.put(matAndesite, cyl(...fGateA.P(5.0, gv), 0.1, 3.0, 0.12, 0.14, 6), -1);
          }

          /* 1C) MONUMEN TRAGEDI 12 MEI 1998 (TUGU REFORMASI, -4228, -1762, tepat di tengah plaza terbuka di muka Gedung M Dr. Sjarif Thajeb!) */
          const fMon12 = frame(-4228.0, -1762.0, -0.05);
          LMK.put(matAndesite, cyl(-4228.0, -1762.0, 0.05, 0.65, 7.6, 8.2, 16), -1);
          LMK.put(matUsaTile,  cyl(-4228.0, -1762.0, 0.70, 0.45, 5.4, 5.8, 16), -1);
          /* 4 Pilar Pahlawan Reformasi (Elang Mulia Lesmana, Heri Hartanto, Hafidin Royan, Hendriawan Sie) + dinding prasasti emas */
          for (const [pu, pv, ph] of [[-1.9, -1.2, 8.8], [-0.65, -1.6, 9.8], [0.65, -1.6, 9.8], [1.9, -1.2, 8.8]]) {
            LMK.put(matUsaTile,  box(fMon12, pu, pv, 1.1, 0.72, ph, 0.72), -1);
            LMK.put(matBrassPBR, box(fMon12, pu, pv, 1.1 + ph, 0.80, 0.35, 0.80), -1);
          }
          LMK.put(matAndesite, box(fMon12, 0, 1.4, 1.1, 4.6, 1.6, 0.65), -1);
          LMK.put(matBrassPBR, box(fMon12, 0, 1.05, 1.4, 3.8, 0.9, 0.08), -1);
          /* 3 Tiang Bendera Seremonial + Bendera Merah-Putih & Biru Trisakti */
          for (const [fu, colF] of [[-5.2, spbuRed], [0, spbuRed], [5.2, matUsaNavy]]) {
            const [fx, fz] = fMon12.P(fu, -5.8);
            LMK.put(matWhiteClean, cyl(fx, fz, 0.1, 11.5, 0.10, 0.14, 6), -1);
            LMK.put(colF, box(fMon12, fu + 0.9, -5.8, 9.8, 1.7, 1.1, 0.08), -1);
          }

          /* 1D) NEW GATE S. PARMAN UNIVERSITAS TRISAKTI (2025/2026 Upgrade, -4290, -1742, menghadap Barat ke Jl. S. Parman!) */
          const fGateSP = frame(-4290.0, -1742.0, Math.PI * 0.5);
          LMK.put(matUsaNavy,  box(fGateSP, 0, 0, 5.2, 18.5, 2.2, 3.2), -1);
          LMK.put(matUsaTile,  box(fGateSP, 0, 0, 7.4, 19.2, 0.55, 3.6), -1);
          LMK.put(matUsaTile,  box(fGateSP, -8.2, 0, 0.0, 2.2, 5.2, 2.6), -1);
          LMK.put(matUsaTile,  box(fGateSP,  8.2, 0, 0.0, 2.2, 5.2, 2.6), -1);
          LMK.put(matUsaDarkG, box(fGateSP,  5.5, 0, 0.1, 3.2, 3.2, 2.4), -1);
          const matSpGateSign = mkArchSign(768, 128, 'usaSpGateSign', (c, w, h) => {
            c.fillStyle = '#16326b'; c.fillRect(0, 0, w, h);
            drawTrisula(c, w * 0.10, h * 0.52, 0.85, '#f2c94c');
            c.fillStyle = '#ffffff'; c.font = '800 54px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillText('UNIVERSITAS TRISAKTI', w * 0.54, h * 0.54);
          }, 'vec3(0.92, 0.96, 1.0)', 1.75);
          putArchSign(matSpGateSign, 16.5, 2.0, fGateSP, 0, 1.68, 6.3);
        }

        /* 1E) TERPADU 13 GEDUNG FAKULTAS KAMPUS A UNIVERSITAS TRISAKTI (Gedung A1/A2, C, D, E, F&G, H/I/K, N, O, P, R, S, T) */
        for (const tid of ['w518483249', 'w518483251', 'w518483252', 'w518483253', 'w518483254', 'w518483255', 'w518483257', 'w518483258', 'w518483259', 'w518483260', 'w518483261', 'w518483262', 'w519523107']) {
          addDet(tid, ({ r, fid, ring, scaleR }) => {
            const H = r.h;
            LMK.put(matUsaDarkG, ext([scaleR(ring, 1.008)], 3.2, H - 1.0), fid);
            for (let y = 3.5; y < H - 0.6; y += 3.55) LMK.put(matUsaTile, ext([scaleR(ring, 1.028)], y, y + 1.55), fid);
            LMK.put(matUsaTile, ext([scaleR(ring, 1.036)], H - 1.2, H + 1.2), fid);
            LMK.put(matUsaNavy, ext([scaleR(ring, 1.042)], H + 1.2, H + 1.8), fid);
            if (H >= 24) LMK.put(matAndesite, ext([scaleR(ring, 0.36)], H + 1.8, H + 4.4), fid);
          });
        }

        /* 2) TRISAKTI SCHOOL OF MANAGEMENT — TSM (w518483263, Jl. Kyai Tapa No. 20, 36 m — 1:1 foto Yayasan Trisakti!)
              Fasad beton pracetak abu-terang + brise-soleil beton miring tiap lantai + sirip menara trapesium taupe-abu berlogo putih Trisakti! */
        addDet('w518483263', ({ r, fid, baseRing, scaleR }) => {
          const H = r.h; // 36 m
          const fTSM = frame(-3737.5, -1767.0, -0.05); // -v menghadap Utara ke Jl. Kyai Tapa
          LMK.put(matUsaTile,  ext([baseRing], 0, H), fid);
          LMK.put(matUsaDarkG, ext([scaleR(baseRing, 1.010)], 4.0, H - 1.4), fid);
          /* Brise-soleil beton miring proyeksi tebal di atas setiap lantai jendela gelap (ciri khas arsitektur TSM di foto!) */
          for (let y = 4.0; y < H - 1.5; y += 3.6) {
            LMK.put(matUsaTile, ext([scaleR(baseRing, 1.048)], y + 2.05, y + 2.65), fid);
            LMK.put(matUsaTile, ext([scaleR(baseRing, 1.032)], y + 2.65, y + 3.25), fid);
          }
          /* Kolom vertikal beton pembagi antar bay jendela */
          for (const e of edges(baseRing, 10)) {
            const nBay = Math.max(3, Math.round(e.l / 8.5));
            for (let k = 0; k <= nBay; k++) LMK.put(matUsaTile, box(e.fr, (k / nBay) * e.l, -0.45, 0, 1.35, H + 0.6, 1.1), fid);
          }
          LMK.put(matUsaTile, ext([scaleR(baseRing, 1.038)], H - 0.6, H + 1.4), fid);
          /* Sirip Menara Trapesium Taupe-Abu Ikonik menjulang di muka Jl. Kyai Tapa (persis foto TSM!) */
          LMK.put(matUsaTaupe, box(fTSM, -6.5, -37.2, 4.0, 12.0, H - 0.2, 2.2), fid);
          LMK.put(matUsaTaupe, box(fTSM, -5.2, -37.2, H - 0.2, 14.6, 3.8, 2.2), fid);
          const matTsmLogo = mkArchSign(512, 512, 'usaTsmLogo', (c, w, h) => {
            c.fillStyle = '#7c7268'; c.fillRect(0, 0, w, h);
            c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 3;
            for (let y = 0; y < h; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
            drawTrisula(c, w * 0.50, h * 0.30, 2.15, '#ffffff');
            c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
            c.font = '800 58px Georgia, serif'; c.fillText('TRISAKTI', w * 0.50, h * 0.64);
            c.font = '700 32px sans-serif';     c.fillText('School of Management', w * 0.50, h * 0.78);
          });
          putArchSign(matTsmLogo, 11.4, 11.4, fTSM, -6.5, -38.4, H - 2.6, Math.PI);
          /* Kanopi drop-off kaca depan TSM */
          LMK.put(matAndesite, box(fTSM, 4.0, -39.5, 4.6, 12.0, 0.55, 5.2), fid);
          LMK.put(matUsaDarkG, box(fTSM, 4.0, -39.5, 5.15, 11.2, 0.16, 4.6), fid);
        });

        /* 3) KAMPUS B UNIVERSITAS TRISAKTI — FAKULTAS KEDOKTERAN & KEDOKTERAN GIGI (w518483265, Jl. Kyai Tapa No. 260, 28 m — 1:1 foto Cove!)
              Gedung Ki Hajar Dewantara 8 lantai putih modernis + GERBANG MONUMENTAL TANGGA MARMER PUTIH, PIER WAFFLE, & DINDING LENGKUNG PERUNGGU BERLOGO EMAS! */
        addDet('w518483265', ({ r, fid, baseRing, scaleR }) => {
          const H = r.h; // 28 m
          /* Badan utama Gedung Ki Hajar Dewantara (mengikuti 32 titik poligon asli) */
          LMK.put(matUsaTile,  ext([baseRing], 0, H), fid);
          LMK.put(matUsaDarkG, ext([scaleR(baseRing, 1.008)], 3.4, H - 1.0), fid);
          for (let y = 3.5; y < H - 0.6; y += 3.5) LMK.put(matUsaTile, ext([scaleR(baseRing, 1.028)], y, y + 1.45), fid);
          for (const e of edges(baseRing, 10)) {
            const nP = Math.max(2, Math.round(e.l / 7.5));
            for (let k = 0; k <= nP; k++) LMK.put(matUsaTile, box(e.fr, (k / nP) * e.l, -0.38, 0, 0.95, H + 0.5, 0.72), fid);
          }
          LMK.put(matUsaTile,  ext([scaleR(baseRing, 1.036)], H - 0.5, H + 1.3), fid);
          LMK.put(matUsaBrnz,  ext([scaleR(baseRing, 1.042)], H + 1.3, H + 1.8), fid);
          LMK.put(matAndesite, ext([scaleR(baseRing, 0.35)], H + 1.8, H + 4.5), fid);
          /* GERBANG MONUMENTAL TANGGA MARMER PUTIH + PIER WAFFLE + DINDING LENGKUNG PERUNGGU EMAS (persis foto FK/FKG Kampus B!) */
          const fFKG = frame(-3394.0, -1881.5, -0.06); // menghadap Utara (-v) ke Jl. Kyai Tapa (z = -1904, aman 22.5 m!)
          /* 7 Anak Tangga Marmer Putih Lebar + Planter Box Bertingkat di Kiri & Kanan */
          for (let st = 0; st < 7; st++) {
            LMK.put(matWhiteClean, box(fFKG, 0, -2.5 - st * 0.58, 0.0, 14.5, 1.75 - st * 0.24, 0.64), fid);
          }
          for (const su of [-1, 1]) {
            LMK.put(matWhiteClean, box(fFKG, su * 9.8, -3.8, 0.0, 4.8, 2.35, 5.2), fid);
            LMK.put(w1Green,       box(fFKG, su * 9.8, -3.8, 2.35, 4.2, 0.85, 4.4), fid);
            LMK.put(matWhiteClean, box(fFKG, su * 13.6, -4.6, 0.0, 3.2, 1.65, 4.0), fid);
            LMK.put(w1Green,       box(fFKG, su * 13.6, -4.6, 1.65, 2.7, 0.75, 3.4), fid);
          }
          /* Pier Beton Putih Kisi Waffle-Grid Penopang Dinding Signboard Lengkung */
          for (const pu of [-7.5, -2.5, 2.5, 7.5]) LMK.put(matWhiteClean, box(fFKG, pu, 0.2, 1.6, 1.15, 4.8, 1.25), fid);
          for (let wy = 2.4; wy <= 5.4; wy += 1.0) LMK.put(matWhiteClean, box(fFKG, 0, 0.6, wy, 15.5, 0.22, 0.35), fid);
          /* Dinding Signboard Lengkung Keramik Perunggu Gelap + Huruf Timbul Emas 3D (persis foto!) */
          LMK.put(matUsaBrnz, box(fFKG, 0, -0.2, 6.2, 19.6, 3.6, 1.25), fid);
          LMK.put(matWhiteClean, box(fFKG, 0, -0.2, 9.8, 19.8, 0.25, 1.35), fid);
          const matFkgSign = mkArchSign(1280, 256, 'usaFkgGateSign', (c, w, h) => {
            c.fillStyle = '#4e453b'; c.fillRect(0, 0, w, h);
            c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 2;
            for (let x = 0; x < w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
            for (let y = 0; y < h; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
            drawTrisula(c, w * 0.11, h * 0.52, 1.95, '#d9a432');
            c.fillStyle = '#e0ad38'; c.textAlign = 'center'; c.textBaseline = 'middle';
            c.font = '800 66px Georgia, serif'; c.fillText('UNIVERSITAS  TRISAKTI', w * 0.56, h * 0.28);
            c.font = '800 44px Georgia, serif'; c.fillText('KAMPUS  B', w * 0.56, h * 0.56);
            c.font = '700 38px sans-serif';     c.fillText('FAKULTAS KEDOKTERAN & KEDOKTERAN GIGI', w * 0.56, h * 0.80);
          }, 'vec3(1.0, 0.88, 0.52)', 1.55);
          putArchSign(matFkgSign, 19.2, 3.4, fFKG, 0, -0.88, 8.0, Math.PI);
        });
      }
      /* RSAB Harapan Kita (Slipi) */
      for (const uid of ['w122159980', 'w496038145', 'w496038045']) addDet(uid, ({ r, fid, ring, scaleR }) => {
        const H = r.h;
        for (let y = 3.8; y < H; y += 3.8) LMK.put(stoneLM, ext([scaleR(ring, 1.024)], y, y + 0.58), fid);
        LMK.put(stoneLM, ext([scaleR(ring, 1.04)], H - 0.4, H + 1.1), fid);
      });
      for (const cid of ['w121716529', 'w494066797', 'w120911811']) addDet(cid, ({ r, fid, ring, scaleR }) => {
        const H = r.h;
        LMK.put(w1Champ, ext([scaleR(ring, 1.025)], H - 0.8, H + 1.2), fid);
        for (const e of edges(ring, 10)) LMK.put(lbGlow, box(e.fr, e.l * 0.5, -0.25, H * 0.72, e.l * 0.85, 0.55, 0.3), fid);
      });
      for (const oid of ['w121240655', 'w121243102', 'w1331293709', 'w121716578', 'w121716544']) addDet(oid, ({ r, fid, ring, scaleR }) => {
        const H = r.h, rC = scaleR(ring, 1.035);
        LMK.put(w1SkyGlass, ext([scaleR(ring, 1.012)], 6, H), fid);
        for (let y = 8; y < H; y += 7.4) LMK.put(w1Champ, ext([scaleR(ring, 1.026)], y, y + 0.55), fid);
        LMK.put(w1Champ, ext([rC], H, H + 2.2), fid);
        for (const e of edges(rC, 8)) LMK.put(lbGlow, box(e.fr, e.l * 0.5, -0.18, H + 1.5, e.l * 0.8, 0.4, 0.3), fid);
      });
      /* Wisma Barito Pacific II (24F, Simpang Susun Tomang): arsitektur hijau ikonik dengan sky-terrace & living green balconies! */
      addDet('w122159970', ({ r, fid, ring, scaleR }) => {
        const H = r.h, rC = scaleR(ring, 0.94);
        LMK.put(w1SkyGlass, ext([scaleR(ring, 1.012)], 8, H), fid);
        for (let y = 14; y < H - 6; y += 14) {
          LMK.put(w1Champ, ext([scaleR(ring, 1.03)], y, y + 0.7), fid);
          LMK.put(w1Green, ext([scaleR(ring, 1.038)], y + 0.7, y + 3.2), fid);
        }
        LMK.put(w1Champ, ext([rC], H, H + 3.5), fid);
        for (const e of edges(rC, 6)) LMK.put(lbGlow, box(e.fr, e.l * 0.5, -0.18, H + 2.8, e.l * 0.85, 0.45, 0.3), fid);
      });
      /* Hotel Twin Plaza Tomang (klasik 90-an krem-batu) & Dinas Cipta Karya DKI (16F) & Dinas Perumahan DKI (9F) & Millennium Hotel Sirih (15F) — NOL goldM! */
      for (const hid of ['w122160058', 'w492512037', 'w492512057', 'w497105904']) addDet(hid, ({ r, fid, ring, scaleR }) => {
        const H = r.h;
        LMK.put(matAndesite, ext([scaleR(ring, 1.024)], 0, 4.2), fid);
        LMK.put(w1SkyGlass, ext([scaleR(ring, 1.01)], 4.2, H - 0.6), fid);
        for (let y = 4.2; y < H; y += 4.2) LMK.put(stoneLM, ext([scaleR(ring, 1.026)], y, y + 0.72), fid);
        LMK.put(stoneLM, ext([scaleR(ring, 1.045)], H - 0.6, H + 1.8), fid);
        LMK.put(w1Champ, ext([scaleR(ring, 1.05)], H + 1.8, H + 2.2), fid);
        LMK.put(matAndesite, ext([scaleR(ring, 0.65)], H + 2.2, H + 4.2), fid);
      });
      /* CIMB Niaga Tomang Raya (7F): aksen fasad merah marun korporat CIMB */
      addDet('w497108859', ({ r, fid, ring, scaleR }) => {
        const H = r.h, rC = scaleR(ring, 1.04);
        LMK.put(w1SkyGlass, ext([scaleR(ring, 1.012)], 3.8, H - 0.8), fid);
        LMK.put(matMaroon, ext([rC], H - 1.2, H + 0.9), fid);
        for (const e of edges(rC, 6)) LMK.put(lbGlow, box(e.fr, e.l * 0.5, -0.18, H - 0.1, e.l * 0.72, 0.5, 0.3), fid);
      });
{ const stR = getB('w1049210639'), stA = getB('w1049210638'), stP = getB('w481728114');
      if (stP) {
        const { f, o, fid, baseRing, scaleR } = stP;
        LMK.put(w1Champ, ext([scaleR(baseRing, 1.01)], 13.6, 14.1), fid);
        for (const e of edges(baseRing, 12)) LMK.put(w1Green, box(e.fr, e.l * 0.5, -0.25, 3.5, e.l * 0.62, 8.8, 0.45), fid);
        LMK.put(w1Pool, box(f, 0, 0, 14.15, Math.min(18, o.L * 0.26), 0.35, Math.min(8.5, o.W * 0.18)), fid);
      }
      for (const T of [stR, stA]) if (T) {
        const { r, fid, ring, scaleR } = T, H = r.h, y0 = r.mh || 14;
        for (const p of ring) LMK.put(w1Bronze, cyl(p[0], p[1], y0, H - y0 + 2.2, 0.38, 0.38, 6), fid);
        const longestS = edges(ring, 5).sort((a, b) => b.l - a.l)[0];
        if (longestS) LMK.put(w1Green, box(longestS.fr, longestS.l * 0.5, -0.28, y0 + 2, 2.6, (H - y0) * 0.76, 0.45), fid);
        const c1 = scaleR(ring, 0.94), c2 = scaleR(ring, 0.88);
        LMK.put(w1Champ, ext([c1], H + 0.5, H + 1.05), fid);
        LMK.put(w1Bronze, ext([c2], H + 2.8, H + 3.25), fid);
        for (const e of edges(c2, 4)) LMK.put(lbGlow, box(e.fr, e.l / 2, -0.18, H + 2.6, e.l, 0.26, 0.26), fid);
      }
    }
{ const postM = patch(new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.4, metalness: 0.3 }), 'post', hoverable), redM = patch(new THREE.MeshStandardMaterial({ color: 0xd8401c, roughness: 0.5 }), 'red', hoverable);
    let nP = 0;
    for (const r of REC.a) { if (r.t !== 'pi') continue; const ring = orient(r.r.map(pts2))[0], o = obbOf(ring), A = Math.abs(areaR(ring)); let ou = o.u, L = 0, W = 0;
      { let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; ring.forEach(([x, z]) => { const du = (x - o.cx) * o.u[0] + (z - o.cz) * o.u[1], dv = (x - o.cx) * o.v[0] + (z - o.cz) * o.v[1]; u0 = Math.min(u0, du); u1 = Math.max(u1, du); v0 = Math.min(v0, dv); v1 = Math.max(v1, dv); });
        L = u1 - u0; W = v1 - v0; if (L * W < 1e-4 || A / (L * W) < 0.75) continue; o.du = (u0 + u1) / 2; o.dv = (v0 + v1) / 2; }
      const f = frame(...o.P(o.du, o.dv), W > L ? o.a + Math.PI / 2 : o.a), LL = Math.max(L, W), WW = Math.min(L, W), y = 0.14, id = -1;
      const goal = (u, gw, gh, s) => { for (const sv of [-1, 1]) LMK.put(postM, box(f, u, sv * gw / 2, y, 0.12, gh, 0.12), id); LMK.put(postM, box(f, u, 0, y + gh - 0.06, 0.12, 0.12, gw + 0.12), id);
        const [x0, z0] = f.P(u, -gw / 2), [x1, z1] = f.P(u, gw / 2), [x2, z2] = f.P(u + s * gh * 0.8, gw / 2), [x3, z3] = f.P(u + s * gh * 0.8, -gw / 2);
        LATTICE.push(setMeta(tris([...quad([x0, y + gh, z0], [x1, y + gh, z1], [x2, y, z2], [x3, y, z3]), [x0, y + gh, z0], [x0, y, z0], [x3, y, z3], [x1, y + gh, z1], [x1, y, z1], [x2, y, z2]]), id)); };
      if (LL >= 60 && WW >= 35) { for (const s of [-1, 1]) goal(s * (LL / 2 - 0.3), 7.32, 2.44, s); for (const a of [-1, 1]) for (const b of [-1, 1]) { LMK.put(postM, box(f, a * LL / 2, b * WW / 2, y, 0.05, 1.5, 0.05), id); LMK.put(redM, box(f, a * LL / 2, b * WW / 2 + 0.25 * b, y + 1.15, 0.02, 0.35, 0.45), id); } }
      else if (LL >= 24 && LL < 60 && WW >= 12) { if (LL < 34 && WW < 20) for (const s of [-1, 1]) { const u = s * (LL / 2 - 0.4); LMK.put(postM, box(f, u, 0, y, 0.18, 3.3, 0.18), id); LMK.put(postM, box(f, u - s * 1.0, 0, y + 2.9, 0.08, 1.05, 1.8), id);
            const [x, z] = f.P(u - s * 1.35, 0); LMK.put(redM, new THREE.TorusGeometry(0.23, 0.02, 4, 14).rotateX(Math.PI / 2).translate(x, y + 3.05, z), id); }
        else for (const s of [-1, 1]) goal(s * (LL / 2 - 0.3), 3, 2, s); }
      else if (LL >= 12) { for (const sv of [-1, 1]) LMK.put(postM, box(f, 0, sv * (WW / 2 + 0.3), y, 0.08, 2.3, 0.08), id); const [x0, z0] = f.P(0, -WW / 2 - 0.3), [x1, z1] = f.P(0, WW / 2 + 0.3);
        LATTICE.push(setMeta(tris(quad([x0, y + 1.5, z0], [x1, y + 1.5, z1], [x1, y + 2.3, z1], [x0, y + 2.3, z0])), id)); }
      if (LL < 45 && A < 1400) for (const e of edges(ring, 2)) { const [x0, z0] = e.fr.P(0, 0.05), [x1, z1] = e.fr.P(e.l, 0.05); LATTICE.push(setMeta(tris(quad([x0, 0, z0], [x1, 0, z1], [x1, 3, z1], [x0, 3, z0])), id));
        for (let u = 0; u < e.l; u += 3) LMK.put(postM, box(e.fr, u, 0.05, 0, 0.07, 3.05, 0.07), id); }
      nP++; } }
  /* LMK.flush() tunggal dilakukan setelah Monas/HI & monumen/kolam selesai di trees-wind-bakes.js agar bin material tergabung penuh dalam 1 pass */
  loaderSet('Menyelesaikan detail landmark…', 0.50); await tick0();
}
