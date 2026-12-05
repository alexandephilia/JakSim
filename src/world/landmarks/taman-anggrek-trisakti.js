import * as THREE from 'three';
import { initKolongTolAndGates } from './kolong-tol-gates.js';
import { initJakselIconicVenues } from './jaksel-iconic-venues.js';
import { initSpbuPertaminaSim } from './spbu-pertamina-sim.js';
import { initSenayanLifeSim } from './senayan-life-sim.js';
import { initTanahAbangHubWaterfront } from './tanah-abang-hub-waterfront.js';
import { mkOfficialLogoMat, mountLogoFlushOnRing } from './official-logos.js';

export async function initTamanAnggrekTrisakti(ctx) {
  const { frame, hip, safeInset, hollowParapet, polyLimasan } = ctx.LK;
  const {
    LATTICE, LMK, REC, ROADS, addDet, archGlassPBR, archSolidPBR, areaR, box, cyl, edges, ext, getB, hoverable, lbGlow, loaderSet, matAndesite, matBpGrn, matBrassPBR, matCyanGlass, matLeafD, matLeafL, matMaroon, matPadel, matSolar, matTerra, matWhiteClean, mkArchSign, mkCanvasPBR, obbOf, orient, patch, pts2, putArchSign, quad, rep, scene, setMeta, slopedPrism, spbuBlu, spbuRed, spbuYel, stoneLM, tick0, toXZ, tris, w1Bronze, w1Champ, w1Green, w1Pool, w1SkyGlass, woodLM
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

          /* d) GROUND STREETSCAPE & ELEMEN PELENGKAP SEKITAR MALL TAMAN ANGGREK (Promenade travertine 335 m, planter bertingkat,
                bollard granit, selter Taxi/Ojol drop-off, Monolith Totem Pylon "MALL TAMAN ANGGREK", gardu palang parkir, & taman saku MTA-Hublife!) */
          if (!window.__EXTRA_SHRUBS) window.__EXTRA_SHRUBS = [];
          const waSeatsMta = ctx.WORLD_ANCHORS ? ctx.WORLD_ANCHORS.seats : null;
          /* 1) Promenade trotoar travertine lengkung menyusuri seluruh fasad timur 335 m + planter beton bertingkat & bollard granit! */
          const ePtsProm = [];
          for (let i = 48; i <= Math.min(70, ring.length - 1); i++) ePtsProm.push(ring[i]);
          if (ePtsProm.length >= 6) {
            const cProm = [ePtsProm[0]];
            for (let i = 0; i < ePtsProm.length - 1; i++) {
              const a = ePtsProm[i], b = ePtsProm[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
              const nSub = Math.max(1, Math.ceil(d / 6.5));
              for (let k = 1; k <= nSub; k++) cProm.push([a[0] + (b[0] - a[0]) * (k / nSub), a[1] + (b[1] - a[1]) * (k / nSub)]);
            }
            for (let i = 0; i < cProm.length - 1; i++) {
              const a = cProm[i], b = cProm[i + 1];
              const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
              const nx = dz / l, nz = -dx / l; // normal timur (+X)
              const mx = (a[0] + b[0]) * 0.5 + nx * 4.6, mz = (a[1] + b[1]) * 0.5 + nz * 4.6;
              const angSeg = Math.atan2(dz, dx);
              const fSeg = frame(mx, mz, angSeg);
              /* Pelat promenade granit-travertine tepi fasad (y = 0.24 m, bebas z-fighting terhadap aspal jalan!) */
              LMK.put(w1Champ, box(fSeg, 0, 0, 0.16, l + 0.55, 0.12, 6.4), -1);
              /* Planter bertingkat + semak botani + bollard pengaman + bangku pejalan kaki (lewati celah kanopi lobby z=-556..-526) */
              if (mz > -556 && mz < -526) continue;
              if (i % 3 === 1) {
                LMK.put(matAndesite,   box(fSeg, 0, 1.35, 0.26, Math.min(4.8, l * 0.86), 0.52, 1.85), -1);
                LMK.put(matWhiteClean, box(fSeg, 0, 1.35, 0.78, Math.min(5.0, l * 0.88), 0.10, 2.02), -1);
                const [sx, sz] = fSeg.P(0, 1.35);
                window.__EXTRA_SHRUBS.push([sx, 0.84, sz, angSeg, 1.38, 0.88, 1.12, 0.20, 0.54, 0.22]);
                if (i % 6 === 1) {
                  /* Bangku plaza elegan + registrasi NPC duduk */
                  const [bx, bz] = fSeg.P(0, -1.25);
                  LMK.put(matAndesite, box(fSeg, 0, -1.25, 0.28, 2.2, 0.42, 0.56), -1);
                  LMK.put(w1Bronze,    box(fSeg, 0, -1.25, 0.70, 2.3, 0.08, 0.60), -1);
                  if (waSeatsMta) waSeatsMta.push({ x: bx, z: bz, dir: angSeg + Math.PI * 0.5, y: 0.74 });
                }
              }
              /* Bollard granit tiap segmen di tepi luar promenade */
              const [blx, blz] = fSeg.P(0, 2.85);
              LMK.put(matAndesite, cyl(blx, blz, 0.26, 0.78, 0.12, 0.12, 8), -1);
              LMK.put(lbGlow,      cyl(blx, blz, 0.94, 0.09, 0.125, 0.125, 8), -1);
            }
          }

          /* 2) Selter Drop-Off Taxi & Ojol Berkanopi Kaca + Marka Kuning di selatan Porte-Cochère */
          LMK.put(matAndesite,   box(fEnt, -28, 7.6, 0.22, 11.5, 0.18, 3.6), -1);
          LMK.put(matAndesite,   box(fEnt, -33.0, 6.2, 0.40, 0.26, 3.10, 0.26), -1);
          LMK.put(matAndesite,   box(fEnt, -23.0, 6.2, 0.40, 0.26, 3.10, 0.26), -1);
          LMK.put(w1Champ,       box(fEnt, -28, 7.2, 3.45, 11.8, 0.24, 3.4), -1);
          LMK.put(w1SkyGlass,    box(fEnt, -28, 7.2, 3.69, 10.8, 0.10, 2.8), -1);
          LMK.put(lbGlow,        box(fEnt, -28, 8.6, 3.36, 10.6, 0.10, 0.14), -1);
          LMK.put(spbuYel,       box(fEnt, -28, 10.2, 0.25, 10.8, 0.03, 0.28), -1);
          const [tbx, tbz] = fEnt.P(-28, 6.8);
          LMK.put(w1Bronze, box(fEnt, -28, 6.8, 0.40, 4.6, 0.44, 0.56), -1);
          if (waSeatsMta) waSeatsMta.push({ x: tbx, z: tbz, dir: fEnt.a + Math.PI * 0.5, y: 0.84 });

          /* 3) 2 Monolith Totem Pylon "MALL TAMAN ANGGREK" Menyala (sudut NE & SE Jl. S. Parman!) */
          const matMtaTotem = mkArchSign(384, 896, 'mtaTotemPylon', (c, w, h) => {
            c.fillStyle = '#1e222b'; c.fillRect(0, 0, w, h);
            c.fillStyle = '#d4af5e'; c.fillRect(0, 0, w, 18); c.fillRect(0, h - 18, w, 18);
            c.fillStyle = '#f8f7f2'; c.textAlign = 'center'; c.textBaseline = 'middle';
            c.font = '700 48px Georgia, serif';
            c.fillText('MALL', w * 0.5, 115);
            c.fillText('TAMAN', w * 0.5, 182);
            c.fillText('ANGGREK', w * 0.5, 249);
            c.fillStyle = '#d4af5e'; c.fillRect(48, 305, w - 96, 6);
            c.fillStyle = '#cbd5e1'; c.font = '700 28px sans-serif';
            const rows = ['LOBBY UTAMA', 'ICE RINK · XXI', 'RESIDENCES', 'PARKIR P1–P6', 'HUBLIFE LINK', 'CENTRAL PARK'];
            rows.forEach((txt, idx) => c.fillText(txt, w * 0.5, 385 + idx * 74));
          }, 'vec3(1.0, 0.94, 0.82)', 1.55);
          matMtaTotem.side = THREE.FrontSide;
          for (const [tx, tz, tang] of [[-3764.5, -678.0, -1.12], [-3808.0, -456.0, -1.52]]) {
            const fTot = frame(tx, tz, tang);
            LMK.put(matAndesite, box(fTot, 0, 0, 0.22, 3.4, 0.56, 2.2), -1);
            LMK.put(matAndesite, box(fTot, 0, 0, 0.78, 2.35, 7.6, 0.68), -1);
            LMK.put(w1Champ,     box(fTot, 0, 0, 8.38, 2.52, 0.24, 0.80), -1);
            LMK.put(lbGlow,      box(fTot, -1.20, 0, 1.0, 0.08, 7.2, 0.22), -1);
            LMK.put(lbGlow,      box(fTot,  1.20, 0, 1.0, 0.08, 7.2, 0.22), -1);
            putArchSign(matMtaTotem, 2.15, 6.4, fTot, 0,  0.37, 4.55, 0);
            putArchSign(matMtaTotem, 2.15, 6.4, fTot, 0, -0.37, 4.55, Math.PI);
            /* Planter mengelilingi kaki monolith pylon */
            window.__EXTRA_SHRUBS.push([tx + 1.8, 0.55, tz, tang, 1.15, 0.78, 1.10, 0.20, 0.54, 0.24]);
            window.__EXTRA_SHRUBS.push([tx - 1.8, 0.55, tz, tang + 1.1, 1.15, 0.78, 1.10, 0.22, 0.52, 0.22]);
          }

          /* 4) Pos Palang Parkir Masuk/Keluar MTA (NE & SE) + Taman Saku Teduh Penghubung MTA <-> Hublife! */
          for (const [px, pz, pang] of [[-3782.0, -692.0, 0.45], [-3824.0, -438.0, -0.18]]) {
            const fPk = frame(px, pz, pang);
            LMK.put(matWhiteClean, box(fPk, 0, 0, 0.24, 1.75, 2.45, 2.35), -1);
            LMK.put(w1SkyGlass,    box(fPk, 0, 0, 1.35, 1.82, 0.98, 2.15), -1);
            LMK.put(w1Bronze,      box(fPk, 0, 0, 2.68, 2.45, 0.28, 3.15), -1);
            LMK.put(spbuYel,       box(fPk, 1.45, 0, 0.24, 0.34, 1.05, 0.34), -1);
            LMK.put(spbuRed,       box(fPk, 2.75, 0, 1.08, 2.65, 0.09, 0.08), -1);
          }
          /* Taman saku plaza penghubung MTA SE <-> Hublife (-3852, -420) dengan pergola teduh, planter bertingkat, & bangku! */
          {
            const fPkt = frame(-3852.0, -422.0, 0.28);
            LMK.put(w1Champ,     box(fPkt, 0, 0, 0.18, 24.0, 0.14, 12.5), -1);
            LMK.put(matAndesite, box(fPkt, -6.5, 0, 0.32, 4.8, 0.54, 4.2), -1);
            LMK.put(matAndesite, box(fPkt,  6.5, 0, 0.32, 4.8, 0.54, 4.2), -1);
            for (const uSh of [-6.5, 6.5]) {
              const [sx, sz] = fPkt.P(uSh, 0);
              window.__EXTRA_SHRUBS.push([sx, 0.86, sz, 0.28, 1.55, 0.95, 1.45, 0.22, 0.54, 0.22]);
            }
            /* Pergola baja-kayu teduh di tengah taman saku + 4 bangku komuter */
            for (const du of [-4.2, 4.2]) for (const dv of [-2.4, 2.4]) {
              LMK.put(matAndesite, box(fPkt, du, dv, 0.32, 0.28, 3.35, 0.28), -1);
            }
            LMK.put(w1Bronze, box(fPkt, 0, 0, 3.62, 9.4, 0.22, 5.6), -1);
            for (let ul = -4.0; ul <= 4.0; ul += 1.0) LMK.put(w1Champ, box(fPkt, ul, 0, 3.80, 0.18, 0.12, 5.2), -1);
            LMK.put(lbGlow, box(fPkt, 0, 0, 3.50, 7.6, 0.08, 0.22), -1);
            for (const [du, dv] of [[-2.0, -1.6], [2.0, -1.6], [-2.0, 1.6], [2.0, 1.6]]) {
              const [bx, bz] = fPkt.P(du, dv);
              LMK.put(w1Bronze, box(fPkt, du, dv, 0.32, 2.0, 0.44, 0.52), -1);
              if (waSeatsMta) waSeatsMta.push({ x: bx, z: bz, dir: fPkt.a + (dv > 0 ? -Math.PI * 0.5 : Math.PI * 0.5), y: 0.76 });
            }
          }
          /* 5) TAMAN TEPIAN KALI GROGOL / RTH TAMAN ANGGREK (seberang timur Jl. Tanjung Duren Timur II hingga bantaran barat Kali Grogol!)
                Menghilangkan 100% hamparan lahan kosong abu-abu di depan Mall Taman Anggrek + baji tepi kali GT Tomang! */
          {
            /* Hamparan rumput hijau RTH Taman Anggrek (y = 0.145..0.168 m -> di atas tanah dasar 0.15, bersih di bawah jalan 0.30..0.59 m!) */
            const rthEastRing = [
              [-3782, -445], [-3756, -422], [-3732, -438], [-3716, -458], [-3702, -496],
              [-3696, -536], [-3692, -578], [-3696, -624], [-3708, -658], [-3744, -692],
              [-3756, -674], [-3778, -640], [-3794, -595], [-3800, -545], [-3796, -492]
            ];
            LMK.put(w1Green, ext([rthEastRing], 0.145, 0.168), -1);
            /* Jalur jogging / jalan setapak batu andesit menyusuri tepian barat Kali Grogol + 2 plaza bundar teduh + lampu taman */
            const jogPts = [[-3754, -440], [-3730, -456], [-3716, -492], [-3710, -534], [-3706, -578], [-3710, -622], [-3728, -658]];
            for (let ji = 0; ji < jogPts.length - 1; ji++) {
              const a = jogPts[ji], b = jogPts[ji + 1];
              const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
              const fJ = frame((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, Math.atan2(dz, dx));
              LMK.put(w1Champ, box(fJ, 0, 0, 0.168, l + 1.2, 0.06, 3.2), -1);
              /* Lampu taman & semak hias tepi jalur jogging */
              const [lx, lz] = fJ.P(0, 2.2);
              LMK.put(matAndesite, cyl(lx, lz, 0.18, 3.6, 0.08, 0.10, 7), -1);
              LMK.put(lbGlow,      cyl(lx, lz, 3.68, 0.24, 0.18, 0.16, 8), -1);
              const [sx, sz] = fJ.P(0, -2.5);
              window.__EXTRA_SHRUBS.push([sx, 0.20, sz, Math.atan2(dz, dx), 1.45, 0.95, 1.30, 0.20, 0.54, 0.22]);
            }
            /* Paviliun Gazebo + Plaza Duduk RTH Taman Anggrek di ruang terbuka utara-tengah (-3758, -618) & selatan (-3742, -468) */
            for (const [gx, gz, gang] of [[-3758, -618, 0.35], [-3740, -470, -0.45]]) {
              const fGz = frame(gx, gz, gang);
              LMK.put(w1Champ, cyl(gx, gz, 0.168, 0.14, 7.6, 7.8, 16), -1);
              LMK.put(matAndesite, box(fGz, -3.2, -3.2, 0.30, 0.28, 3.1, 0.28), -1);
              LMK.put(matAndesite, box(fGz,  3.2, -3.2, 0.30, 0.28, 3.1, 0.28), -1);
              LMK.put(matAndesite, box(fGz, -3.2,  3.2, 0.30, 0.28, 3.1, 0.28), -1);
              LMK.put(matAndesite, box(fGz,  3.2,  3.2, 0.30, 0.28, 3.1, 0.28), -1);
              LMK.put(w1Bronze,    box(fGz, 0, 0, 3.38, 7.6, 0.24, 7.6), -1);
              LMK.put(lbGlow,      box(fGz, 0, 0, 3.28, 4.8, 0.08, 4.8), -1);
              for (const sd of [-1, 1]) {
                const [bx, bz] = fGz.P(0, sd * 2.4);
                LMK.put(w1Bronze, box(fGz, 0, sd * 2.4, 0.30, 3.4, 0.44, 0.56), -1);
                if (waSeatsMta) waSeatsMta.push({ x: bx, z: bz, dir: gang + (sd > 0 ? -Math.PI * 0.5 : Math.PI * 0.5), y: 0.74 });
              }
              for (const angS of [0, 1.57, 3.14, 4.71]) {
                window.__EXTRA_SHRUBS.push([gx + Math.cos(angS) * 6.4, 0.22, gz + Math.sin(angS) * 6.4, angS, 1.35, 0.90, 1.25, 0.22, 0.56, 0.22]);
              }
            }
            /* Baji RTH Hijau di antara Kali Grogol & GT Tomang (-3846..-3780, -258..-176) agar tidak tampak beton kosong! */
            const tomangWedge = [[-3846, -242], [-3834, -182], [-3788, -196], [-3792, -256]];
            LMK.put(w1Green, ext([tomangWedge], 0.145, 0.168), -1);
            for (const [sx, sz] of [[-3830, -215], [-3814, -225], [-3802, -208], [-3822, -242]]) {
              window.__EXTRA_SHRUBS.push([sx, 0.20, sz, sx * 0.3, 1.50, 0.95, 1.35, 0.20, 0.55, 0.22]);
            }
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
      /* SPBU bp Ultimate & Toko Kopi TUKU Tomang (w521437857) kini dikelola lengkap di `spbu-pertamina-sim.js`! */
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
      /* Semua SPBU (Pertamina, Shell, BP-AKR, VIVO) kini dikelola lengkap dengan detailing bervariasi + real NPC traffic di `spbu-pertamina-sim.js`! */
      /* Minimarket 3D: Indomaret (biru-kuning-merah) & Alfamart (merah-kuning-biru) */
      for (const [mid, isIndo] of [['w1110209212', true], ['w495380274', true], ['w521136926', true], ['w507225463', false], ['w508848985', false]]) addDet(mid, ({ r, fid, ring, scaleR }) => {
        const H = r.h || 5.2, rF = scaleR(ring, 1.04);
        LMK.put(isIndo ? spbuBlu : spbuRed, ext([rF], H - 0.9, H - 0.35), fid);
        LMK.put(spbuYel, ext([scaleR(ring, 1.045)], H - 0.35, H + 0.05), fid);
        LMK.put(isIndo ? spbuRed : spbuBlu, ext([rF], H + 0.05, H + 0.45), fid);
        for (const e of edges(rF, 5)) LMK.put(lbGlow, box(e.fr, e.l * 0.5, -0.16, H - 0.95, e.l * 0.8, 0.22, 0.2), fid);
      });
      /* =========================================================================
         GERBANG TOL TOMANG (PT JASA MARGA) — REDESIGN ARSITEKTURAL 1:1 (OSM + FOTO 2024!):
         - w500593024 (building=roof, layer=1): Kanopi huruf-L bentang lebar melayang (y = 5.68..7.88 m)
           berfasi 2 tingkat khas Jasa Marga (Biru Kerajaan #163b7a + Kuning Emas #efb218), rangka baja ekspos,
           plafon akustik perak, dek atap standing-seam, lampu downlight LED malam, papan "GERBANG TOL TOMANG",
           5 papan gantung lajur GTO ("LAJUR KHUSUS KENDARAAN KECIL / TINGGI MAKS 2.1 M"), 6 pulau beton
           bermoncong chevron kuning-hitam + tiang baja crash bollard, 5 gardu GTO kaca + mesin tap e-Toll
           ganda (sisi kanan/pengemudi RHD!), palang otomatis (Gardu 01-04 terbuka 78° agar lalu lintas bebas
           tabrakan, Gardu 05 siaga tertutup), apron beton rigid melebar + MCB pemisah Tol Simpang Susun!
         - w500590679 (building:levels=2, min_level=1, layer=1): Kantor Operasional & Ruang Kontrol lantai 2
           melayang (y = 6.32..11.20 m) di atas jembatan box-girder yang bertumpu bersih di inti tangga barat
           (u = -4.75) & pilar portal median timur (u = +9.0), nol kolom di jalur kendaraan! Lengkap jendela
           pita panoramik, kisi brise-soleil aluminium, panel surya atap, chiller HVAC, menara komunikasi tol,
           & bangunan genset/utilitas di sayap barat laut.
         ========================================================================= */
      {
        const fGT = frame(-3755.75, -228.0, 0.6435011087932844); // +u = SE (ke Tol Simpang Susun), +v = SW (arah datang), -v = NE (arah keluar ke JPO/Westmark)
        const matJmBlue   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x163b7a, roughness: 0.36, metalness: 0.18 }), 'jmBlue',   { scale: 0.44, wetK: 0.16 });
        const matJmYellow = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xefb218, roughness: 0.36, metalness: 0.14 }), 'jmYellow', { scale: 0.44, wetK: 0.16 });
        const matGtSteel  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2e343d, roughness: 0.44, metalness: 0.42 }), 'gtSteel',  { scale: 0.46, wetK: 0.18 });
        const matGtSilver  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc8cdd4, roughness: 0.46, metalness: 0.24 }), 'gtSilver',  { scale: 0.38, wetK: 0.20 });
        const matGtAsphalt = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4b4f56, roughness: 0.86, metalness: 0.02 }), 'gtAsphalt', { scale: 0.24, wetK: 0.42, floodK: 0.55 });
        const matGtApron   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x6c7178, roughness: 0.84, metalness: 0.02 }), 'gtApron',   { scale: 0.28, wetK: 0.34, floodK: 0.55 });
        const matGtCurb   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9c9ea1, roughness: 0.80, metalness: 0.02 }), 'gtCurb',   { scale: 0.38, wetK: 0.28 });
        const matGtMark   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe6e7e4, roughness: 0.68, metalness: 0.02 }), 'gtMark',   { scale: 0.50, wetK: 0.20 });
        const matGtGlass  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1b344a, roughness: 0.07, metalness: 0.14 }), 'gtGlass',  { floorH: 3.0, bayW: 1.8, envBoost: 1.60, nightLit: 1.15 });
        const matGtRed    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd42c28, roughness: 0.38, metalness: 0.12 }), 'gtRed',    { scale: 0.48, wetK: 0.16 });
        const matGtGreen  = patch(new THREE.MeshStandardMaterial({ color: 0x24c468, emissive: 0x18d868, emissiveIntensity: 0.85, roughness: 0.28, metalness: 0.06 }), 'gtLedGrn');
        const matGtRedLed = patch(new THREE.MeshStandardMaterial({ color: 0xe23632, emissive: 0xff2c24, emissiveIntensity: 0.85, roughness: 0.28, metalness: 0.06 }), 'gtLedRed');
        const matGtHazard = mkCanvasPBR(128, 64, 'gtHazardChev', (c, w, h) => {
          c.fillStyle = '#f2b718'; c.fillRect(0, 0, w, h);
          c.fillStyle = '#1b1e23';
          for (let x = -h; x < w + h; x += 28) {
            c.beginPath(); c.moveTo(x, h); c.lineTo(x + 14, h); c.lineTo(x + 14 + h * 0.75, 0); c.lineTo(x + h * 0.75, 0); c.closePath(); c.fill();
          }
        }, { roughness: 0.56, metalness: 0.06, repeat: [3, 1] });
        /* Helper papan nama FrontSide-only (anti teks kebalik/mirror!) + bingkai belakang 3D solid */
        const mkGtSignMat = (w, h, key, drawFn, emitGain = 0.52) => mkCanvasPBR(w, h, key, drawFn, {
          double: false, roughness: 0.30, metalness: 0.08,
          emissive: 0xffffff, emissiveIntensity: emitGain,
          polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -5
        });
        const putGtSign = (mat, w, h, d, du, dv, y0, rotYExtra, fid) => {
          LMK.put(matGtSteel, box(fGT, du, dv, y0, w + 0.16, h + 0.14, d), fid);
          const g = new THREE.PlaneGeometry(w, h);
          const totRot = rotYExtra + fGT.ry;
          g.rotateY(totRot);
          const nx = Math.sin(totRot), nz = Math.cos(totRot);
          const [px, pz] = fGT.P(du, dv);
          g.translate(px + nx * (d * 0.5 + 0.04), y0 + h * 0.5 + 0.07, pz + nz * (d * 0.5 + 0.04));
          const m = new THREE.Mesh(g, mat);
          m.receiveShadow = true; m.renderOrder = 2; scene.add(m);
        };
        /* Helper palang pintu otomatis GTO miring/terangkat di bidang (u, y) */
        const putBoomArm = (mat, uPivot, vPos, yPivot, len, pitchRad, fid) => {
          const g = new THREE.BoxGeometry(len, 0.11, 0.08);
          g.translate(-len * 0.5, 0, 0); // mengarah -u (menyeberangi lajur dari pulau kanan)
          g.rotateZ(-pitchRad);          // pitchRad > 0 mengangkat ujung kiri ke atas (+Y)
          g.rotateY(fGT.ry);
          const [px, pz] = fGT.P(uPivot, vPos);
          g.translate(px, yPivot, pz);
          LMK.put(mat, g, fid);
        };
        const drawJmWave = (c, cx, cy, sc) => {
          c.save(); c.translate(cx, cy); c.scale(sc, sc);
          c.fillStyle = '#163b7a';
          c.beginPath(); c.moveTo(-30, 18); c.bezierCurveTo(-18, -22, 8, -24, 30, -14); c.lineTo(24, -2); c.bezierCurveTo(6, -10, -10, -8, -18, 18); c.closePath(); c.fill();
          c.fillStyle = '#f0b318';
          c.beginPath(); c.moveTo(-12, 22); c.bezierCurveTo(0, -8, 16, -6, 34, 4); c.lineTo(28, 16); c.bezierCurveTo(14, 8, 4, 8, -2, 22); c.closePath(); c.fill();
          c.restore();
        };

        /* 1) KANOPI UTAMA, PLAZA BETON, 6 PULAU & 5 GARDU GTO (w500593024) */
        addDet('w500593024', ({ fid, ring }) => {
          const yAsph = 0.578, yBay = 0.594; // aspal flare menyatu mulus ke w164124676/w844134210 + pelat beton rigid khusus zona gardu (persis Jasa Marga!)
          /* Apron aspal gelap melebar mulus dari ramp masuk (+v) ke ramp keluar (-v), 1.3 m aman dari Tol Simpang Susun (u>=+10.8)! */
          const apronUV = [
            [-4.2,  32.0], [ 3.6,  32.0], [ 9.5,  20.0], [ 9.5,  -7.5],
            [ 4.4, -22.0], [-3.6, -22.0], [-13.8, -7.5], [-13.8,  20.0]
          ];
          const apronRing = apronUV.map(([du, dv]) => fGT.P(du, dv));
          LMK.put(matGtAsphalt, ext([apronRing], 0.0, yAsph), fid);
          /* Pelat beton rigid perkerasan gardu tol tepat di bawah kanopi (v = +1.5 .. +17.5, kontras natural aspal <-> beton rigid!) */
          LMK.put(matGtApron, box(fGT, -2.1, 9.5, yAsph, 23.1, yBay - yAsph, 16.0), fid);
          /* Pelataran utilitas & parkir operasional barat laut di kolong sayap L */
          LMK.put(matGtAsphalt, box(fGT, -17.2, -1.8, 0.0, 7.2, yAsph - 0.015, 11.2), fid);
          const yApron = yBay;

          /* Pembatas beton Jersey (MCB) pemisah Tol Simpang Susun (u = +9.45) & tepi barat plaza (u = -13.65) */
          for (const [uB, v0, v1] of [[9.45, -13.5, 22.5], [-13.65, 3.2, 21.5]]) {
            const vMid = (v0 + v1) * 0.5, lenB = v1 - v0;
            LMK.put(matGtCurb, box(fGT, uB, vMid, yAsph, 0.64, 0.42, lenB), fid);
            LMK.put(matGtCurb, box(fGT, uB, vMid, yAsph + 0.42, 0.34, 0.62, lenB), fid);
            for (let vv = v0 + 1.5; vv <= v1 - 1.5; vv += 4.5) {
              LMK.put(matJmYellow, box(fGT, uB, vv, yAsph + 0.88, 0.38, 0.14, 0.65), fid);
            }
          }

          /* 6 Pulau Beton Tol (u = -12.60 .. +7.90, jarak as 4.10 m -> 5 lajur bebas 3.00 m; Gardu 03 & 04 tepat di 2 lajur lalu lintas aktif!) */
          const uIslands = [-12.60, -8.50, -4.40, -0.30, 3.80, 7.90];
          const uLanes   = [-10.55, -6.45, -2.35,  1.75, 5.85];

          /* Marka lajur plaza (garis henti kuning e-Toll di beton rigid + garis penuntun putih di aspal flare) */
          for (const uL of uLanes) {
            LMK.put(matJmYellow, box(fGT, uL, 12.2, yBay + 0.006, 2.35, 0.016, 0.28), fid);
            for (const vm of [19.2, 22.6, -1.2, -4.8]) {
              LMK.put(matGtMark, box(fGT, uL, vm, yAsph + 0.008, 0.36, 0.014, 1.85), fid);
            }
          }
          for (let i = 1; i < uIslands.length - 1; i++) {
            for (const vm of [18.8, 22.0, 25.2, -1.0, -4.2, -7.4]) {
              LMK.put(matGtMark, box(fGT, uIslands[i], vm, yAsph + 0.008, 0.14, 0.014, 1.5), fid);
            }
          }

          /* Bangun 6 pulau beton + moncong chevron + bollard pengaman + kolom baja penyangga kanopi */
          for (let idx = 0; idx < uIslands.length; idx++) {
            const uI = uIslands[idx];
            /* Badan pulau beton utama */
            LMK.put(matGtCurb, box(fGT, uI, 9.2, yApron, 1.12, 0.38, 11.4), fid);
            /* Moncong pengaman depan (+v, sisi datang kendaraan) & belakang (-v) berpola chevron kuning-hitam */
            LMK.put(matGtHazard, box(fGT, uI, 15.45, yApron, 0.92, 0.56, 1.35), fid);
            LMK.put(matGtHazard, box(fGT, uI, 2.95, yApron, 0.90, 0.42, 1.15), fid);
            /* Tiang crash bollard baja di ujung datang */
            for (const bu of [-0.26, 0.26]) {
              const [bx, bz] = fGT.P(uI + bu, 16.45);
              LMK.put(matJmYellow, cyl(bx, bz, yApron, 0.95, 0.11, 0.11, 10), fid);
              LMK.put(matGtSteel,  cyl(bx, bz, yApron + 0.62, 0.16, 0.116, 0.116, 10), fid);
            }
            /* 2 Kolom baja struktur utama penyangga kanopi (v = +4.6 & +13.4, y = 0.96 -> 5.70 m) */
            for (const vc of [4.6, 13.4]) {
              LMK.put(matGtSilver, box(fGT, uI, vc, yApron + 0.38, 0.44, 4.74, 0.44), fid);
              LMK.put(matGtHazard, box(fGT, uI, vc, yApron + 0.38, 0.52, 0.92, 0.52), fid);
              LMK.put(matGtSteel,  box(fGT, uI, vc, 5.25, 0.62, 0.45, 0.62), fid);
            }

            /* 5 Gardu GTO Modern + Mesin Tap e-Toll Ganda + Palang Otomatis pada pulau 1..5 (sisi kanan/pengemudi RHD!) */
            if (idx >= 1) {
              const laneIdx = idx - 1; // 0..4 => Gardu 01..05
              const isOpen = laneIdx < 4; // Gardu 01-04 terbuka (termasuk 03 & 04 lajur trafik aktif!), Gardu 05 siaga tertutup
              /* Kabin gardu GTO ramping */
              LMK.put(matWhiteClean, box(fGT, uI, 8.8, yApron + 0.38, 1.02, 0.96, 3.70), fid);
              LMK.put(matJmBlue,     box(fGT, uI, 8.8, yApron + 1.16, 1.05, 0.22, 3.74), fid);
              LMK.put(matGtGlass,    box(fGT, uI, 8.8, yApron + 1.38, 0.98, 1.32, 3.45), fid);
              LMK.put(matGtSteel,    box(fGT, uI, 8.8, yApron + 2.70, 1.10, 0.28, 3.85), fid);
              /* Mullion sudut kabin & unit outdoor AC mini di atap gardu */
              for (const mv of [-1.72, 1.72]) LMK.put(matGtSilver, box(fGT, uI, 8.8 + mv, yApron + 1.38, 1.04, 1.32, 0.14), fid);
              LMK.put(matGtSilver,   box(fGT, uI, 7.6, yApron + 2.98, 0.58, 0.42, 0.42), fid);
              /* Mesin tap e-Toll ganda (tinggi sedan 1.25 m + tinggi bus/truk 2.02 m) menghadap -u (jendela pengemudi!) */
              LMK.put(matJmBlue,   box(fGT, uI - 0.56, 11.45, yApron + 0.38, 0.24, 1.48, 0.44), fid);
              LMK.put(matJmYellow, box(fGT, uI - 0.56, 11.45, yApron + 1.86, 0.26, 0.22, 0.46), fid);
              LMK.put(isOpen ? matGtGreen : matGtRedLed, box(fGT, uI - 0.69, 11.45, yApron + 0.96, 0.04, 0.24, 0.24), fid);
              LMK.put(isOpen ? matGtGreen : matGtRedLed, box(fGT, uI - 0.69, 11.45, yApron + 1.56, 0.04, 0.20, 0.20), fid);
              /* Rumah motor palang pintu otomatis + lengan palang merah-putih */
              LMK.put(matJmYellow, box(fGT, uI - 0.46, 5.95, yApron + 0.38, 0.34, 1.02, 0.34), fid);
              LMK.put(matJmBlue,   box(fGT, uI - 0.46, 5.95, yApron + 1.22, 0.36, 0.18, 0.36), fid);
              const pitch = isOpen ? 1.36 : 0.0; // 78° tegak terbuka vs 0° mendatar tertutup
              putBoomArm(matWhiteClean, uI - 0.56, 5.95, yApron + 1.14, 2.75, pitch, fid);
              putBoomArm(matGtRed,      uI - 0.56, 5.95, yApron + 1.14, 1.38, pitch, fid);
            }
          }

          /* Rangka baja space-frame bawah kanopi (menyatukan 6 jalur kolom + menopang kantilever timur & sayap NW) */
          for (const uI of uIslands) LMK.put(matGtSteel, box(fGT, uI, 9.5, 5.42, 0.32, 0.30, 14.8), fid);
          for (const vb of [3.0, 6.8, 10.6, 14.2, 17.0]) LMK.put(matGtSteel, box(fGT, 1.2, vb, 5.44, 28.0, 0.28, 0.34), fid);
          /* Kolom penyangga sayap barat laut (di luar jalan raya, di pelataran utilitas) */
          for (const uc of [-19.8, -13.6]) for (const vc of [-5.8, 2.0]) {
            LMK.put(matGtSilver, box(fGT, uc, vc, yApron, 0.40, 5.10, 0.40), fid);
          }
          for (const vb of [-5.8, -1.9, 2.0]) LMK.put(matGtSteel, box(fGT, -11.6, vb, 5.44, 16.8, 0.26, 0.30), fid);

          /* KANOPI HURUF-L ASLI OSM (w500593024): Plafon perak + Fasi Biru Jasa Marga + Mahkota Kuning Emas + Atap Standing-Seam! */
          LMK.put(matGtSilver, ext([ring], 5.68, 6.16), fid);
          LMK.put(matJmBlue,   ext([ring], 6.16, 6.98), fid);
          LMK.put(matJmYellow, ext([ring], 6.98, 7.68), fid);
          LMK.put(matGtSilver, ext([ring], 7.68, 7.88), fid);
          /* Rib atap standing-seam metalik presisi di dalam batas tapak L (tidak pernah melebihi lekukan sudut!) */
          for (let ur = -12.0; ur <= 15.2; ur += 2.2) {
            const vStart = ur > 13.0 ? 3.9 : 2.5, vEnd = 17.1;
            LMK.put(matGtSteel, box(fGT, ur, (vStart + vEnd) * 0.5, 7.88, 0.14, 0.16, vEnd - vStart), fid);
          }
          for (let ur = -19.8; ur <= -3.6; ur += 2.2) LMK.put(matGtSteel, box(fGT, ur, -1.8, 7.88, 0.14, 0.16, 8.6), fid);
          /* Parapet lis atap baja gelap rata dengan tepi depan & belakang tapak L */
          LMK.put(matGtSteel, box(fGT, 1.5, 17.42, 7.68, 28.2, 0.26, 0.24), fid);
          LMK.put(matGtSteel, box(fGT, -11.6, -6.50, 7.68, 17.2, 0.26, 0.24), fid);

          /* Lampu LED bawah kanopi (malam hari menerangi seluruh 5 lajur gardu!) */
          for (const uL of uLanes) {
            for (const vl of [5.8, 9.4, 13.0]) LMK.put(lbGlow, box(fGT, uL, vl, 5.60, 1.55, 0.08, 0.42), fid);
          }
          LMK.put(lbGlow, box(fGT, 1.4, 17.65, 6.12, 27.6, 0.14, 0.14), fid);

          /* Bangunan utilitas / genset & pos keamanan Jasa Marga di bawah sayap barat laut (terlindung atap L, bebas jalan!) */
          LMK.put(matWhiteClean, box(fGT, -17.0, -2.0, yApron, 5.4, 3.35, 7.4), fid);
          LMK.put(matJmBlue,     box(fGT, -17.0, -2.0, yApron + 2.95, 5.52, 0.42, 7.52), fid);
          LMK.put(matJmYellow,   box(fGT, -17.0, -2.0, yApron + 3.37, 5.56, 0.16, 7.56), fid);
          LMK.put(matGtSteel,    box(fGT, -14.28, -2.0, yApron + 0.65, 0.08, 1.85, 4.6), fid); // kisi ventilasi genset

          /* PAPAN NAMA IKONIK "GERBANG TOL TOMANG" (persis foto 2024: latar putih bersih + logo Jasa Marga + teks navy tegas!) */
          const matGtHeroSign = mkGtSignMat(1024, 128, 'gtTomangHeroSign', (c, w, h) => {
            c.fillStyle = '#f6f7f5'; c.fillRect(0, 0, w, h);
            c.fillStyle = '#163b7a'; c.fillRect(0, h - 12, w, 12);
            c.fillStyle = '#efb218'; c.fillRect(0, 0, w, 8);
            drawJmWave(c, 82, h * 0.50, 1.35);
            c.fillStyle = '#142c54'; c.font = '900 62px "Helvetica Neue", Arial, sans-serif';
            c.textAlign = 'left'; c.textBaseline = 'middle';
            c.fillText('GERBANG TOL TOMANG', 150, h * 0.52);
          }, 0.55);
          /* Dipasang di sisi datang (+v) menghadap kendaraan dari Kebon Jeruk / Tangerang */
          putGtSign(matGtHeroSign, 17.6, 1.85, 0.34, 0.6, 17.45, 7.88, 0, fid);

          /* 5 Papan Gantung Lajur GTO + Lampu Status LED di tepi datang kanopi (y = 4.52..5.58 m -> 100% aman di atas bus/truk!) */
          const laneSpecs = [
            { num: '01', top: 'MULTI GOLONGAN', sub: 'BUS / TRUK · 4.2 M', open: true,  smallOnly: false },
            { num: '02', top: 'GTO MULTI GOL',  sub: 'E-TOLL · SEMUA GOL', open: true,  smallOnly: false },
            { num: '03', top: 'LAJUR KHUSUS',   sub: 'KENDARAAN KECIL · 2.1M', open: true, smallOnly: true },
            { num: '04', top: 'LAJUR KHUSUS',   sub: 'KENDARAAN KECIL · 2.1M', open: true, smallOnly: true },
            { num: '05', top: 'GARDU 05 · GTO', sub: 'SIAGA / TUTUP',      open: false, smallOnly: false },
          ];
          for (let li = 0; li < laneSpecs.length; li++) {
            const sp = laneSpecs[li], uL = uLanes[li];
            /* Papan gantung sisi datang (+v) */
            const matLane = mkGtSignMat(320, 128, 'gtTomangLane_' + sp.num, (c, w, h) => {
              c.fillStyle = sp.open ? '#184996' : '#3a3f4a'; c.fillRect(0, 0, w, h);
              c.strokeStyle = '#f2f4f8'; c.lineWidth = 4; c.strokeRect(4, 4, w - 8, h - 8);
              c.fillStyle = sp.open ? '#1ee06b' : '#ff3a30';
              c.fillRect(10, 10, 56, h - 20);
              c.fillStyle = '#0e1924'; c.font = '900 36px "Helvetica Neue", Arial, sans-serif';
              c.textAlign = 'center'; c.textBaseline = 'middle';
              c.fillText(sp.open ? '↓' : '✕', 38, h * 0.52);
              c.fillStyle = '#ffffff'; c.font = '800 22px "Helvetica Neue", Arial, sans-serif';
              c.textAlign = 'left';
              c.fillText(sp.num + '  ' + sp.top, 78, 38);
              if (sp.smallOnly) {
                c.fillStyle = '#f2b718'; c.fillRect(74, 72, w - 86, 40);
                c.fillStyle = '#181c22'; c.font = '900 17px "Helvetica Neue", Arial, sans-serif';
                c.fillText(sp.sub, 82, 94);
              } else {
                c.fillStyle = '#dce7f8'; c.font = '700 18px "Helvetica Neue", Arial, sans-serif';
                c.fillText(sp.sub, 78, 86);
              }
            }, 0.62);
            putGtSign(matLane, 2.75, 1.02, 0.16, uL, 17.62, 4.56, 0, fid);
            /* Indikator nomor gardu ringkas di sisi belakang kanopi (terlihat jelas dari arah JPO / Westmark!) */
            LMK.put(sp.open ? matGtGreen : matGtRedLed, box(fGT, uL, 1.72, 6.45, 0.56, 0.42, 0.12), fid);
          }
        });

        /* 2) KANTOR OPERASIONAL & RUANG KONTROL LANTAI 2 MELAYANG (w500590679: min_level=1, layer=1) */
        addDet('w500590679', ({ fid, ring }) => {
          const yApron = 0.578;
          /* Jembatan balok transfer baja (y = 5.68 -> 6.32 m) di bawah lantai 2, bertumpu bersih di luar jalur tol! */
          LMK.put(matGtSteel, ext([ring], 5.68, 6.32), fid);
          /* Inti tangga beton & penghubung kaca tertutup ke ruang kontrol barat (u = -4.75 -> -2.7, 100% bebas jalur mobil & menyatu rapi tanpa celah!) */
          LMK.put(matWhiteClean, box(fGT, -4.65, -3.1, yApron, 1.35, 9.40, 4.6), fid);
          LMK.put(matGtGlass,    box(fGT, -5.34, -3.1, yApron + 1.8, 0.08, 6.8, 2.8), fid);
          LMK.put(matGtSteel,    box(fGT, -4.65, -3.1, 9.98, 1.48, 0.24, 4.75), fid);
          /* Jembatan koridor penghubung tertutup lantai 2 (menghubungkan inti tangga langsung ke dinding barat w500590679) */
          LMK.put(matWhiteClean, box(fGT, -3.45, -3.1, 6.32, 1.65, 1.12, 3.6), fid);
          LMK.put(matGtGlass,    box(fGT, -3.45, -3.1, 7.44, 1.55, 1.92, 3.4), fid);
          LMK.put(matWhiteClean, box(fGT, -3.45, -3.1, 9.36, 1.72, 0.62, 3.7), fid);
          LMK.put(matGtSteel,    box(fGT, -3.45, -3.1, 9.98, 1.76, 0.24, 3.76), fid);
          /* Pilar portal kembar timur (u = +8.95 -> duduk tepat di median pemisah Tol Simpang Susun, nol tabrakan!) */
          for (const vp of [-5.4, 0.6]) {
            LMK.put(matGtCurb,   box(fGT, 8.95, vp, yApron, 0.92, 5.15, 0.92), fid);
            LMK.put(matGtHazard, box(fGT, 8.95, vp, yApron + 0.1, 0.98, 1.15, 0.98), fid);
            LMK.put(matGtSteel,  box(fGT, 8.95, vp, 5.42, 1.15, 0.40, 1.15), fid);
          }
          /* Badan Kantor Kontrol Lantai 2 (y = 6.32 -> 10.75 m, persis tapak OSM w500590679!) */
          LMK.put(matWhiteClean, ext([ring], 6.32, 7.45), fid);  // spandrel bawah ACP putih
          LMK.put(matJmBlue,     ext([ring], 7.22, 7.46), fid);  // aksen pita biru Jasa Marga
          LMK.put(matGtGlass,    ext([ring], 7.46, 9.42), fid);  // pita jendela kaca panoramik ruang kontrol!
          LMK.put(matWhiteClean, ext([ring], 9.42, 10.72), fid); // spandrel atas & mahkota
          LMK.put(matGtSteel,    ext([ring], 10.72, 11.12), fid);// parapet atap gelap
          /* Sirip peneduh aluminium (brise-soleil) & mullion vertikal ritmis sekeliling ruang kontrol */
          LMK.put(matGtSilver, box(fGT, 5.45, -2.6, 9.42, 17.2, 0.22, 9.8), fid);
          LMK.put(matGtSilver, box(fGT, 5.45, -2.6, 10.68, 17.3, 0.24, 9.9), fid);
          for (let um = -2.2; um <= 13.0; um += 2.52) {
            LMK.put(matWhiteClean, box(fGT, um, -7.12, 7.42, 0.24, 2.04, 0.28), fid);
            LMK.put(matWhiteClean, box(fGT, um,  1.88, 7.42, 0.24, 2.04, 0.28), fid);
          }
          for (let vm = -6.2; vm <= 1.0; vm += 2.4) {
            LMK.put(matWhiteClean, box(fGT, 13.68, vm, 7.42, 0.28, 2.04, 0.24), fid);
          }
          /* Papan Identitas Sisi Keluar / NE ("GERBANG TOL TOMANG · JASA MARGA" menghadap JPO & Westmark!) */
          const matGtRearSign = mkGtSignMat(1024, 144, 'gtTomangRearSign', (c, w, h) => {
            c.fillStyle = '#163b7a'; c.fillRect(0, 0, w, h);
            c.fillStyle = '#efb218'; c.fillRect(0, 0, w, 14);
            c.fillStyle = '#f6f7f5'; c.fillRect(0, h - 10, w, 10);
            drawJmWave(c, 74, h * 0.54, 1.25);
            c.fillStyle = '#ffffff'; c.font = '900 54px "Helvetica Neue", Arial, sans-serif';
            c.textAlign = 'left'; c.textBaseline = 'middle';
            c.fillText('GERBANG TOL TOMANG', 136, h * 0.44);
            c.fillStyle = '#f4cb58'; c.font = '700 22px "Helvetica Neue", Arial, sans-serif';
            c.fillText('PT JASA MARGA (PERSERO) TBK  ·  RUAS TOL DALAM KOTA', 138, h * 0.78);
          }, 0.58);
          putGtSign(matGtRearSign, 13.6, 1.38, 0.28, 5.4, -7.28, 6.02, Math.PI, fid);
          /* Kelengkapan atap kantor kontrol: panel surya, unit chiller HVAC, & menara komunikasi telemetri tol */
          for (const us of [-0.5, 3.2, 6.9]) {
            LMK.put(matGtSteel, box(fGT, us, -2.8, 11.12, 2.9, 0.32, 3.4), fid);
            LMK.put(matSolar,   box(fGT, us, -2.8, 11.44, 2.8, 0.12, 3.2), fid);
          }
          for (const uh of [10.4, 12.1]) {
            LMK.put(matGtSilver, box(fGT, uh, -4.6, 11.12, 1.25, 1.15, 1.65), fid);
            LMK.put(matGtSteel,  box(fGT, uh, -4.6, 12.27, 1.10, 0.16, 1.45), fid);
          }
          const [mx, mz] = fGT.P(11.4, -0.6);
          LMK.put(matGtSilver, cyl(mx, mz, 11.12, 4.6, 0.12, 0.06, 10), fid);
          LMK.put(matWhiteClean, cyl(mx + 0.22, mz, 13.9, 0.55, 0.34, 0.34, 12), fid);
          LMK.put(matGtRedLed, cyl(mx, mz, 15.72, 0.26, 0.11, 0.11, 10), fid);
        });

        /* Helper umum papan rambu FrontSide-only di koordinat dunia (menghadap vektor normal faceNx, faceNz -> NOL teks kebalik!) */
        const putWorldSign = (mat, w, h, d, cx, cz, y0, faceNx, faceNz, fid = -1) => {
          const rotY = Math.atan2(faceNx, faceNz);
          const gb = new THREE.BoxGeometry(w + 0.16, h + 0.14, d);
          gb.rotateY(rotY); gb.translate(cx, y0 + h * 0.5 + 0.07, cz);
          LMK.put(matGtSteel, gb, fid);
          const g = new THREE.PlaneGeometry(w, h);
          g.rotateY(rotY);
          g.translate(cx + faceNx * (d * 0.5 + 0.045), y0 + h * 0.5 + 0.07, cz + faceNz * (d * 0.5 + 0.045));
          const m = new THREE.Mesh(g, mat);
          m.receiveShadow = true; m.renderOrder = 2; scene.add(m);
        };

        /* 3) PAPAN RPPJ HIJAU OVERHEAD DI FASCIA JPO GERBANG TOL TOMANG (w557274373 — 1:1 foto Kompas April 2024!) */
        {
          const rdJpoT = ROADS.find(x => x.r.id === 'w557274373');
          let jx = -3732.0, jz = -264.25, fnx = -0.606, fnz = 0.796;
          if (rdJpoT && rdJpoT.pl.p.length >= 2) {
            const [mx, mz, tx, tz] = rdJpoT.pl.at(rdJpoT.pl.L * 0.5);
            jx = mx; jz = mz;
            /* Pilih normal yang menghadap SW ke Gerbang Tol Tomang (-3755.75, -228.0) */
            const n1x = tz, n1z = -tx;
            const dotToGt = n1x * (-3755.75 - mx) + n1z * (-228.0 - mz);
            fnx = dotToGt >= 0 ? n1x : -n1x;
            fnz = dotToGt >= 0 ? n1z : -n1z;
          }
          const matJpoGantry = mkGtSignMat(1024, 320, 'jpoTomangRppj', (c, w, h) => {
            c.fillStyle = '#0d6b3b'; c.fillRect(0, 0, w, h);
            c.strokeStyle = '#f5f7f5'; c.lineWidth = 10; c.strokeRect(14, 14, w - 28, h - 28);
            /* Header biru TOL LINGKAR DALAM */
            c.fillStyle = '#154794'; c.fillRect(24, 24, 340, 56);
            c.fillStyle = '#ffffff'; c.font = '900 28px "Helvetica Neue", Arial, sans-serif';
            c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillText('LINGKAR DALAM', 194, 53);
            /* Destinasi tol utama (persis foto JPO GT Tomang 2024!) */
            c.textAlign = 'left'; c.fillStyle = '#ffffff';
            c.font = '800 50px "Helvetica Neue", Arial, sans-serif';
            c.fillText('Pluit  ·  Bandara', 42, 132);
            c.fillText('Semanggi  ·  Cawang', 42, 202);
            c.fillStyle = '#f2c12e'; c.font = '800 32px "Helvetica Neue", Arial, sans-serif';
            c.fillText('Jkt - Cikampek  ·  MASUK ↘', 42, 266);
            /* Rambu tinggi bebas 5 m (lingkaran putih berpinggir merah + segitiga hitam) */
            const rx = w - 135, ry = h * 0.44, rr = 72;
            c.fillStyle = '#ffffff'; c.beginPath(); c.arc(rx, ry, rr, 0, Math.PI * 2); c.fill();
            c.strokeStyle = '#d42824'; c.lineWidth = 14; c.stroke();
            c.fillStyle = '#181c20'; c.font = '900 44px "Helvetica Neue", Arial, sans-serif';
            c.textAlign = 'center'; c.fillText('5 m', rx, ry + 2);
            c.beginPath(); c.moveTo(rx - 14, ry - rr + 14); c.lineTo(rx + 14, ry - rr + 14); c.lineTo(rx, ry - rr + 30); c.closePath(); c.fill();
            c.beginPath(); c.moveTo(rx - 14, ry + rr - 14); c.lineTo(rx + 14, ry + rr - 14); c.lineTo(rx, ry + rr - 30); c.closePath(); c.fill();
            /* Panah lajur putih bawah */
            c.fillStyle = '#ffffff'; c.font = '900 48px "Helvetica Neue", Arial, sans-serif';
            c.fillText('↓   ↓', rx, h - 46);
          }, 0.56);
          putWorldSign(matJpoGantry, 10.6, 3.15, 0.24, jx + fnx * 1.72, jz + fnz * 1.72, 5.48, fnx, fnz, -1);
        }

        /* 4) 10 GERBANG TOL DALAM KOTA TERKUNCI TANGEN RUAS OSM + ARSITEKTUR RUANG 3D KOLONG TOL & TAMAN KOLONG TOL */
        initKolongTolAndGates(ctx, {
          matJmBlue, matJmYellow, matGtSilver, matGtSteel, matGtCurb, matGtApron,
          matGtGlass, matGtRed, matGtGreen, matGtRedLed, matGtHazard,
          mkGtSignMat, putWorldSign, drawJmWave
        });
        /* 4b) VENUES, GOLF, SPORTS FIELDS, & CIVIC LANDSCAPES JAKARTA SELATAN (100% zero-overlap complementary module!) */
        initJakselIconicVenues(ctx);
        initSpbuPertaminaSim(ctx);
        initSenayanLifeSim(ctx);
        initTanahAbangHubWaterfront(ctx);

        /* 5) 6 PORTAL GANTRY RPPJ HIJAU TOL & PAPAN VMS LED JAKARTA (mengunci 100% akurat pada sumbu ruas jalan tol OSM!) */
        const GANTRY_SPECS = [
          { id: 'w509530222', frac: 0.62, hdr: 'TOL JAKARTA - MERAK', l1: 'GERBANG TOL TOMANG', l2: 'Slipi  ·  Semanggi  ·  Pluit', sub: 'SIAPKAN KARTU E-TOLL  ·  500 M', arrows: '↓    ↓    ↓', vms: '' },
          { id: 'w406822995', frac: 0.45, hdr: 'SIMPANG SUSUN TOMANG', l1: '←  PLUIT / BANDARA SOETTA', l2: 'SEMANGGI / CAWANG  →', sub: 'IKUTI LAJUR TUJUAN ANDA', arrows: '↙    ↓    ↘', vms: '' },
          { id: 'w1487818718', frac: 0.50, hdr: 'TOL DALAM KOTA', l1: 'Tomang  /  Kebon Jeruk ↘', l2: 'Slipi  ·  Semanggi  ·  Cawang', sub: 'KELUAR 400 M', arrows: '↓    ↓    ↘', vms: '' },
          { id: 'w320149213', frac: 0.55, hdr: 'TOL CAWANG - PLUIT', l1: 'Grogol  /  Tanjung Duren ↘', l2: 'Pluit  ·  Bandara Soekarno-Hatta', sub: '', arrows: '↓    ↓    ↘', vms: 'LANCAR  ·  HATI-HATI DI JALAN' },
          { id: 'w514485760', frac: 0.42, hdr: 'TOL DALAM KOTA', l1: 'Slipi  /  Palmerah ↘', l2: 'Semanggi  ·  Kuningan  ·  Cawang', sub: 'BATAS KECEPATAN MAKS 80 KM/J', arrows: '↓    ↓    ↘', vms: '' },
          { id: 'w761833544', frac: 0.48, hdr: 'TOL DALAM KOTA', l1: 'Tomang  /  Tangerang ↘', l2: 'Grogol  ·  Pluit  ·  Bandara', sub: '', arrows: '↓    ↓    ↘', vms: 'PATUHI RAMBU & JAGA JARAK' },
        ];
        for (let gi = 0; gi < GANTRY_SPECS.length; gi++) {
          const sp = GANTRY_SPECS[gi];
          const rd = ROADS.find(x => x.r.id === sp.id);
          if (!rd || !rd.pl || rd.pl.L < 20) continue;
          const sPos = rd.pl.L * sp.frac;
          const [gx, gz, tx, tz] = rd.pl.at(sPos);
          const yBase = typeof rd.yfn === 'function' ? rd.yfn(sPos) : (rd.y0 || 0.35);
          /* Normal melintang ruas jalan (nx, nz) + arah hadap papan ke kendaraan datang (-tx, -tz)! */
          const nx = tz, nz = -tx;
          const halfSpan = (rd.r.w || 12) * 0.5 + 1.85;
          const fullSpan = halfSpan * 2;
          const gAng = Math.atan2(nz, nx); // sumbu +u = [cos(a), sin(a)] = [nx, nz] (100% melintang ruas jalan!)
          const fGan = frame(gx, gz, gAng);
          /* 2 Menara kolom portal baja galvanis di luar tepi aspal + pondasi beton + balok truss ganda (clearance >= 5.85 m!) */
          for (const sd of [-1, 1]) {
            const [px, pz] = fGan.P(sd * halfSpan, 0);
            LMK.put(matGtCurb,   box(fGan, sd * halfSpan, 0, yBase, 1.05, 1.10, 1.05), -1);
            LMK.put(matGtHazard, box(fGan, sd * halfSpan, 0, yBase + 0.15, 1.12, 0.72, 1.12), -1);
            LMK.put(matGtSilver, cyl(px, pz, yBase + 1.0, 6.75, 0.28, 0.24, 12), -1);
            LMK.put(matGtSteel,  box(fGan, sd * halfSpan, 0, yBase + 7.55, 0.78, 0.24, 0.78), -1);
          }
          /* Balok portal truss ganda atas & bawah + batang vertikal tiap 2.0 m */
          LMK.put(matGtSilver, box(fGan, 0, 0, yBase + 6.08, fullSpan + 0.5, 0.24, 0.34), -1);
          LMK.put(matGtSilver, box(fGan, 0, 0, yBase + 7.42, fullSpan + 0.5, 0.24, 0.34), -1);
          for (let ut = -halfSpan + 1.2; ut <= halfSpan - 1.2; ut += 2.2) {
            LMK.put(matGtSilver, box(fGan, ut, 0, yBase + 6.32, 0.12, 1.10, 0.26), -1);
          }
          /* Papan RPPJ Hijau Tol FrontSide-only menghadap tepat ke arus lalu lintas (-tx, -tz)! */
          const signW = Math.min(fullSpan - 2.4, 12.2), signH = sp.vms ? 3.25 : 2.85;
          const matRppj = mkGtSignMat(1024, sp.vms ? 320 : 272, 'rppjGan_' + gi, (c, w, h) => {
            c.fillStyle = '#0d6b3b'; c.fillRect(0, 0, w, h);
            c.strokeStyle = '#f5f7f5'; c.lineWidth = 9; c.strokeRect(12, 12, w - 24, h - 24);
            c.fillStyle = '#154794'; c.fillRect(22, 22, 370, 46);
            c.fillStyle = '#ffffff'; c.font = '900 24px "Helvetica Neue", Arial, sans-serif';
            c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillText(sp.hdr, 207, 46);
            c.textAlign = 'left'; c.fillStyle = '#ffffff';
            c.font = '800 44px "Helvetica Neue", Arial, sans-serif';
            c.fillText(sp.l1, 36, 110);
            c.font = '700 36px "Helvetica Neue", Arial, sans-serif';
            c.fillStyle = '#e8f5ee';
            c.fillText(sp.l2, 36, 166);
            if (sp.vms) {
              c.fillStyle = '#121417'; c.fillRect(26, h - 88, w - 210, 56);
              c.strokeStyle = '#404852'; c.lineWidth = 3; c.strokeRect(26, h - 88, w - 210, 56);
              c.fillStyle = '#ffb82e'; c.font = '900 28px "Helvetica Neue", Arial, sans-serif';
              c.fillText(sp.vms, 44, h - 59);
            } else if (sp.sub) {
              c.fillStyle = '#f2b718'; c.fillRect(26, h - 74, w - 230, 44);
              c.fillStyle = '#14181e'; c.font = '900 24px "Helvetica Neue", Arial, sans-serif';
              c.fillText(sp.sub, 42, h - 51);
            }
            c.textAlign = 'right'; c.fillStyle = '#ffffff';
            c.font = '900 44px "Helvetica Neue", Arial, sans-serif';
            c.fillText(sp.arrows, w - 36, h - 52);
          }, sp.vms ? 0.68 : 0.52);
          putWorldSign(matRppj, signW, signH, 0.22, gx - tx * 0.28, gz - tz * 0.28, yBase + 5.75, -tx, -tz, -1);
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
          /* Mahkota Atap Cantilever + Papan Tulisan "UNIVERSITAS TRISAKTI" bebas overlap sudut & lis navy (flush rapi!) */
          LMK.put(matUsaTile, box(fGM, 0, 0, H - 3.6, 33.8, 3.6, 32.8), fid);
          LMK.put(matUsaNavy, box(fGM, 0, 0, H, 34.0, 0.48, 33.0), fid);
          LMK.put(matUsaTile, box(fGM, 0, 0, H + 0.48, 16.0, 4.2, 14.0), fid); // rumah mesin lift atap
          const matGmTopSign = mkArchSign(1024, 160, 'usaGmRoofSign', (c, w, h) => {
            c.fillStyle = '#ecebe5'; c.fillRect(0, 0, w, h);
            c.fillStyle = '#1b3878'; c.font = '800 72px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillText('UNIVERSITAS TRISAKTI', w * 0.48, h * 0.54);
            drawTrisula(c, w * 0.92, h * 0.52, 0.95, '#1b3878');
          });
          putArchSign(matGmTopSign, 26.5, 3.0, fGM, 0, -16.82, H - 1.85, Math.PI);              // menghadap Utara (Jl. Kyai Tapa, nol overlap sudut!)
          putArchSign(matGmTopSign, 25.5, 3.0, fGM, -17.32, 0, H - 1.85, -Math.PI * 0.5);       // menghadap Barat (Jl. S. Parman, nol overlap!)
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
            /* Tutup pelat atap beton abu-abu terang di dalam lis navy agar atap Trisakti realistis (bukan tutup biru datar!) */
            LMK.put(matAndesite, ext([scaleR(ring, 0.955)], H + 1.5, H + 1.98), fid);
            if (H >= 24) LMK.put(matUsaTile, ext([scaleR(ring, 0.36)], H + 1.98, H + 4.4), fid);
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

        /* 4) PENGISI KORIDOR JL. KYAI TAPA — GROGOL (ANTI-KOSONG DI LINGKARAN ORANYE ALEX!):
              A) Upgrade gedung nyata OSM di Jl. Kyai Tapa (Aston Kartika Grogol 70m, Apartemen Gloria 52.5m, BNI 46, Bank Mandiri, PLN, Masjid Jami Tawakal)
              B) Deretan 13 Blok Ruko & Komersial Kampus Kyai Tapa (verifikasi 100% bebas jalan & bangunan OSM!)
              C) Penghijauan 160+ POHON FISIK BERANGIN MULTI-SPESIES (`ctx.state.TREEDATA`) + 180+ SEMAK di Kampus A Trisakti, UNTAR, & koridor Jl. Kyai Tapa! */
        const logoAstonKt = mkOfficialLogoMat(ctx, 'aston', { mode: 'fascia', bg: '#1e2530', invertDarkToWhite: true, accent: '#d9a432', wPx: 512, hPx: 140 });
        const logoMandiriKt = mkOfficialLogoMat(ctx, 'mandiri', { mode: 'fascia', bg: '#0c3b75', invertDarkToWhite: true, accent: '#f2be1a', wPx: 512, hPx: 140 });

        addDet('w156926457', ({ r, fid, ring, scaleR, cx, cz }) => {
          /* Aston Kartika Grogol Hotel & Conference Center (70 m, Jl. Kyai Tapa) */
          const H = r.h || 70;
          LMK.put(w1Champ,    ext([scaleR(ring, 1.015)], 0, 11.5), fid);
          LMK.put(w1SkyGlass, ext([scaleR(ring, 1.008)], 11.5, H - 3.0), fid);
          for (let y = 15.0; y < H - 3.0; y += 3.8) LMK.put(w1Champ, ext([scaleR(ring, 1.022)], y, y + 0.55), fid);
          LMK.put(w1Bronze,   ext([scaleR(ring, 1.032)], H - 3.2, H + 1.8), fid);
          LMK.put(matAndesite, ext([scaleR(ring, 0.88)], H + 0.6, H + 1.9), fid);
          LMK.put(w1Champ,    ext([scaleR(ring, 0.52)], H + 1.9, H + 5.2), fid);
          mountLogoFlushOnRing(ctx, scaleR(ring, 1.032), cx, cz, 0, -1, H - 0.8, 16.5, 4.0, logoAstonKt, {
            backing: { mat: matAndesite, depth: 0.42, fid }, label: 'Aston Kartika Grogol',
          });
        });
        addDet('w156926483', ({ r, fid, ring, scaleR }) => {
          /* Apartemen Gloria Kyai Tapa (52.5 m) */
          const H = r.h || 52.5;
          LMK.put(matUsaTile, ext([scaleR(ring, 1.016)], 0, 8.0), fid);
          LMK.put(w1SkyGlass, ext([scaleR(ring, 1.008)], 8.0, H - 2.2), fid);
          for (let y = 11.5; y < H - 2.0; y += 3.5) LMK.put(w1Champ, ext([scaleR(ring, 1.024)], y, y + 0.62), fid);
          LMK.put(matUsaTile, ext([scaleR(ring, 1.032)], H - 2.2, H + 1.2), fid);
          LMK.put(matAndesite, ext([scaleR(ring, 0.86)], H + 0.5, H + 1.35), fid);
        });
        addDet('w518483324', ({ r, fid, ring, scaleR, cx, cz }) => {
          const H = r.h || 12;
          LMK.put(matWhiteClean, ext([scaleR(ring, 1.018)], 0, H - 1.6), fid);
          LMK.put(w1SkyGlass,    ext([scaleR(ring, 1.022)], 2.2, H - 2.8), fid);
          LMK.put(spbuBlu,       ext([scaleR(ring, 1.030)], H - 1.6, H + 0.2), fid);
          LMK.put(spbuYel,       ext([scaleR(ring, 1.034)], H + 0.2, H + 0.65), fid);
          LMK.put(matAndesite,   ext([scaleR(ring, 0.90)],  H + 0.1, H + 0.72), fid);
          mountLogoFlushOnRing(ctx, scaleR(ring, 1.030), cx, cz, 0, -1, H - 0.7, 10.5, 2.4, logoMandiriKt, {
            backing: { mat: spbuBlu, depth: 0.34, fid }, label: 'Bank Mandiri Kyai Tapa',
          });
        });
        for (const [bid, accentM] of [['w156926456', matUsaCanG], ['w156926464', spbuBlu]]) {
          addDet(bid, ({ r, fid, ring, scaleR }) => {
            const H = r.h || 16;
            LMK.put(matUsaTile, ext([scaleR(ring, 1.016)], 0, H - 1.6), fid);
            LMK.put(w1SkyGlass, ext([scaleR(ring, 1.022)], 3.2, H - 2.4), fid);
            LMK.put(accentM,    ext([scaleR(ring, 1.030)], H - 1.6, H + 0.6), fid);
            LMK.put(matAndesite, ext([scaleR(ring, 0.90)], H + 0.1, H + 0.75), fid);
          });
        }

        /* B) 13 Blok Ruko & Komersial Kampus Kyai Tapa (di kavling kosong terverifikasi bebas jalan & bangunan OSM!) */
        const rukoMats = [matUsaTile, w1Champ, matWhiteClean, matUsaTaupe];
        const awningMats = [spbuRed, matUsaCanG, spbuBlu, matUsaBrnz, matMaroon];
        const rukoSlots = [
          [-4228, -1926, 22, 11.5, 13.5, 0],
          [-4116, -1962, 22, 11.5, 11.0, 1],
          [-4116, -1944, 22, 11.5, 14.0, 2],
          [-3724, -1926, 23, 11.5, 14.2, 0],
          [-3696, -1926, 23, 11.5, 11.8, 3],
          [-3668, -1926, 23, 11.5, 14.5, 1],
          [-3640, -1926, 23, 11.5, 12.4, 2],
          [-3584, -1962, 24, 12.0, 15.0, 0],
          [-3444, -1944, 23, 11.5, 13.8, 1],
          [-3416, -1944, 23, 11.5, 11.6, 3],
          [-3360, -1944, 23, 11.5, 14.0, 2],
          [-3584, -1812, 21, 11.0, 13.5, 1],
          [-4200, -1832, 18, 10.5, 12.0, 0],
        ];
        for (let ri = 0; ri < rukoSlots.length; ri++) {
          const [rx, rz, rL, rW, rH, mi] = rukoSlots[ri];
          const frR = frame(rx, rz, -0.075); // sejajar sudut Jl. Kyai Tapa!
          const faceSouth = rz < -1890; // ruko utara menghadap Selatan (+v) ke Jl. Kyai Tapa; ruko selatan menghadap Utara (-v)
          const fSign = faceSouth ? 1 : -1;
          /* Badan ruko 3–4 lantai dengan 3 petak toko per blok */
          LMK.put(rukoMats[mi % rukoMats.length], box(frR, 0, 0, 0.14, rL, rH, rW), -1);
          LMK.put(matAndesite, box(frR, 0, 0, rH + 0.14, rL + 0.3, 0.32, rW + 0.3), -1);
          /* Etalase kaca toko lantai 1 + kanopi ruko warna-warni + balkon lantai 2-3 + tangki air atap */
          LMK.put(matUsaDarkG, box(frR, 0, fSign * (rW * 0.5 + 0.04), 0.5, rL * 0.88, 3.2, 0.24), -1);
          LMK.put(lbGlow,      box(frR, 0, fSign * (rW * 0.5 + 0.16), 3.65, rL * 0.84, 0.20, 0.16), -1);
          LMK.put(awningMats[ri % awningMats.length], box(frR, 0, fSign * (rW * 0.5 + 1.15), 3.75, rL * 0.94, 0.55, 2.2), -1);
          for (let fy = 7.2; fy < rH - 1.2; fy += 3.4) {
            LMK.put(matUsaDarkG,   box(frR, 0, fSign * (rW * 0.5 + 0.04), fy, rL * 0.82, 1.85, 0.20), -1);
            LMK.put(matWhiteClean, box(frR, 0, fSign * (rW * 0.5 + 0.42), fy - 0.32, rL * 0.88, 0.32, 0.95), -1);
          }
          /* Pembatas vertikal antar petak ruko + tandon air oranye/biru & unit AC atap */
          for (const du of [-rL * 0.33, 0, rL * 0.33]) {
            LMK.put(matWhiteClean, box(frR, du, fSign * (rW * 0.5 + 0.22), 0.14, 0.42, rH, 0.48), -1);
          }
          LMK.put(spbuBlu, cyl(...frR.P(-rL * 0.28, -fSign * 2.2), rH + 0.46, 1.55, 0.72, 0.68, 10), -1);
          LMK.put(matAndesite, box(frR, rL * 0.22, 0, rH + 0.46, 2.2, 1.15, 1.6), -1);
          /* Daftarkan tapak ruko ke REC.p + LMSKIP agar pohon tidak menembus bangunan ruko! */
          if (REC.p && ctx.LMSKIP) {
            const rid = '__ruko_kt_' + ri;
            ctx.LMSKIP.add(rid);
            const c0 = frR.P(-rL * 0.52, -rW * 0.52), c1 = frR.P(rL * 0.52, -rW * 0.52), c2 = frR.P(rL * 0.52, rW * 0.52), c3 = frR.P(-rL * 0.52, rW * 0.52);
            REC.p.push({ id: rid, h: rH, mh: 0, lm: true, r: [[c0[0]*2, c0[1]*2, c1[0]*2, c1[1]*2, c2[0]*2, c2[1]*2, c3[0]*2, c3[1]*2]] });
          }
        }

        /* C) PENGHIJAUAN 160+ POHON FISIK BERANGIN MULTI-SPESIES (`ctx.state.TREEDATA`) + SEMAK DI TRISAKTI, UNTAR & JL. KYAI TAPA! */
        const pushKtTree = (x, z, sp) => {
          if (ctx.state && Array.isArray(ctx.state.TREEDATA)) {
            ctx.state.TREEDATA.push(Math.round(x * 2), Math.round(z * 2), sp, 0);
          }
        };
        const pushKtBush = (x, z, yaw = 0, col = [0.19, 0.53, 0.21]) => {
          if (!window.__EXTRA_SHRUBS) window.__EXTRA_SHRUBS = [];
          window.__EXTRA_SHRUBS.push([x, 0.20, z, yaw, 1.35, 0.84, 1.25, col[0], col[1], col[2]]);
        };
        /* 1) Pohon & semak di dalam halaman Kampus A Universitas Trisakti & sekitar Monumen 12 Mei + UNTAR */
        const campusTrees = [
          [-4256, -1748, 3],  [-4256, -1772, 11], [-4246, -1796, 13], [-4216, -1808, 3],  [-4192, -1808, 3],
          [-4148, -1810, 11], [-4118, -1816, 13], [-4082, -1820, 7],  [-4038, -1824, 11], [-4004, -1826, 4],
          [-4218, -1738, 11], [-4202, -1756, 1],  [-4156, -1732, 11], [-4134, -1722, 13], [-4108, -1706, 7],
          [-4076, -1744, 1],  [-4064, -1772, 11], [-4022, -1748, 14], [-4016, -1782, 11], [-3962, -1738, 13],
          [-4258, -1638, 11], [-4230, -1652, 1],  [-4198, -1658, 7],  [-4162, -1646, 11], [-4124, -1638, 13],
          [-4088, -1648, 6],  [-4044, -1658, 11], [-4010, -1664, 1],  [-3968, -1682, 11], [-3928, -1728, 7],
          [-4280, -1712, 3],  [-4280, -1682, 3],  [-4280, -1650, 11], [-4280, -1618, 13], [-4280, -1586, 7],
          [-4180, -1546, 11], [-4136, -1550, 1],  [-4092, -1554, 13], [-4048, -1560, 11], [-4002, -1566, 7],
          /* Taman hijau & rindang di kantong lahan terbuka antara Aston Kartika Grogol (-3906,-1815) & TSM (-3738,-1775) */
          [-3876, -1786, 11], [-3854, -1778, 13], [-3834, -1792, 1],  [-3812, -1782, 11], [-3792, -1796, 4],
          [-3878, -1754, 7],  [-3850, -1748, 11], [-3824, -1756, 14], [-3796, -1752, 1],  [-3774, -1768, 13],
          [-3868, -1722, 11], [-3840, -1720, 6],  [-3814, -1726, 11], [-3784, -1728, 7],  [-3888, -1842, 3],
          [-3862, -1846, 3],  [-3832, -1848, 11], [-3806, -1850, 13],
        ];
        for (const [tx, tz, sp] of campusTrees) {
          pushKtTree(tx, tz, sp);
          pushKtBush(tx + 2.0, tz + 1.2, tx * 0.05, sp === 13 ? [0.76, 0.60, 0.18] : sp === 4 ? [0.68, 0.25, 0.34] : [0.19, 0.54, 0.21]);
        }
        /* 2) Jalur hijau bulevar & median sepanjang Jl. Kyai Tapa (x = -4340 .. -3300, dari Grogol ke Sumber Waras / Roxy!) */
        const ktSp = [11, 7, 13, 1, 11, 3, 14, 0, 11, 4, 7, 15];
        for (let i = 0, x = -4335; x <= -3300; x += 22, i++) {
          const zRoad = -1868 - ((x + 4335) / 1035) * 44; // mengikuti kemiringan eksak Jl. Kyai Tapa!
          const spN = ktSp[i % ktSp.length];
          const spS = ktSp[(i + 5) % ktSp.length];
          /* Sisi Utara trotoar Jl. Kyai Tapa */
          pushKtTree(x, zRoad - 22, spN);
          pushKtBush(x + 4.5, zRoad - 20, i * 0.4, i % 4 === 0 ? [0.76, 0.60, 0.18] : [0.18, 0.52, 0.21]);
          /* Sisi Selatan trotoar Jl. Kyai Tapa (kecuali bukaan driveway SPBU Pertamina di x = -3645..-3595!) */
          if (x < -3655 || x > -3585) {
            pushKtTree(x + 8, zRoad + 22, spS);
            pushKtBush(x + 12, zRoad + 20, i * 0.7, i % 5 === 0 ? [0.68, 0.24, 0.32] : [0.20, 0.54, 0.22]);
          }
          /* Taman tepi utara sejajar batas map (mengisi ruang kosong di sisi kanan-atas lingkaran oranye!) */
          if (i % 2 === 0 && zRoad - 48 > -1978) {
            pushKtTree(x + 5, zRoad - 52, ktSp[(i + 3) % ktSp.length]);
            pushKtBush(x + 9, zRoad - 49, i * 0.3, [0.17, 0.50, 0.20]);
          }
        }
      }
      /* RSAB Harapan Kita (Slipi) */
      for (const uid of ['w122159980', 'w496038145', 'w496038045']) addDet(uid, ({ r, fid, ring, scaleR }) => {
        const H = r.h;
        for (let y = 3.8; y < H; y += 3.8) LMK.put(stoneLM, ext([scaleR(ring, 1.024)], y, y + 0.58), fid);
        LMK.put(stoneLM, ext([scaleR(ring, 1.04)], H - 0.4, H + 1.1), fid);
      });
      /* (ITC Roxy Mas w121716529, Roxy Square w494066797 -> roxy-grogol.js; Plaza Slipi Jaya w120911811, Wisma 77 w121240655, Wisma Slipi w121243102, Jkt Intl w1331293709, Twin Plaza w122160058, Dinas Teknis w492512037/57 -> tanah-abang-slipi.js) */
      /* =====================================================================
         5) UPGRADE ARSITEKTURAL KAWASAN TOMANG · JL. LETJEN S. PARMAN · TOMANG RAYA (FOTO 2!)
            Kurasi gedung nyata sepanjang sisi timur S. Parman & Tomang Raya:
            PPEI Kemendag, Dukcapil DKI, Kejari Jakbar, Graha Sucofindo, Total Building,
            Gedung Mandala, PT Halim Sakti, Mayora HQ, JNE Express HQ, Cermati.com,
            Wisma Lampung, KPP Pratama, Masjid Al-Muhtidin, Taman Tomang + 10 blok
            infill kost/ruko Tomang Utara + 220+ pohon fisik rindang!
         ===================================================================== */
      {
        const matTomDarkRoof = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3f454d, roughness: 0.72, metalness: 0.14 }), 'tomRfDk', { scale: 0.42, wetK: 0.20 });
        const matTomCream    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe4dccb, roughness: 0.48, metalness: 0.05 }), 'tomCrm',  { scale: 0.32, wetK: 0.20 });
        const matTomSilver   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xcad0d8, roughness: 0.34, metalness: 0.44 }), 'tomSlv',  { scale: 0.34, wetK: 0.16 });
        const matTomNavy     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x163158, roughness: 0.38, metalness: 0.24 }), 'tomNvy',  { scale: 0.36, wetK: 0.18 });
        const matTomEmerald  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x266b4c, roughness: 0.40, metalness: 0.20 }), 'tomEmr',  { scale: 0.36, wetK: 0.20 });
        const matTomGlass    = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x193f56, roughness: 0.07, metalness: 0.18 }), 'tomGls',  { floorH: 3.8, bayW: 2.1, envBoost: 1.85, nightLit: 1.25 });
        const mkTomSign = (key, title, sub, bg, fg, accent) => {
          const m = mkArchSign(768, 176, key, (c, w, h) => {
            c.fillStyle = bg; c.fillRect(0, 0, w, h);
            if (accent) { c.fillStyle = accent; c.fillRect(0, h - 14, w, 14); }
            c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
            c.font = `800 ${sub ? 50 : 66}px "Helvetica Neue", Arial, sans-serif`;
            c.fillText(title, w * 0.5, sub ? h * 0.40 : h * 0.50, w * 0.90);
            if (sub) {
              c.font = '700 24px "Helvetica Neue", Arial, sans-serif';
              c.globalAlpha = 0.88; c.fillText(sub, w * 0.5, h * 0.75, w * 0.90); c.globalAlpha = 1;
            }
          }, 'vec3(1.0, 0.97, 0.90)', 1.45);
          m.side = THREE.FrontSide;
          return m;
        };
        const putCleanTomRoof = (ring, H, matP, fid, parTop = 1.05, wallT = 1.3) => {
          const rY = H - 0.50;
          LMK.put(matP, hollowParapet(ring, H - 1.5, H + parTop, 0.0, wallT), fid);
          LMK.put(matTomDarkRoof, ext([safeInset(ring, Math.max(0.35, wallT - 0.12))], H - 1.4, rY), fid);
          return rY;
        };

        /* A) TOTAL BUILDING (w521422055, 44 m, Jl. S. Parman Kav. 106A) — Menara kaca-aluminium modern kantor pusat Total Bangun Persada! */
        const sTotal = mkTomSign('totalBldgSign', 'TOTAL BUILDING', 'PT TOTAL BANGUN PERSADA TBK', '#172b48', '#ffffff', '#e67e22');
        addDet('w521422055', ({ fid, cx, cz, ring, scaleR }) => {
          const H = 44.0;
          LMK.put(matTomSilver, ext([safeInset(ring, 0.15)], -0.15, 7.5), fid);
          LMK.put(matTomGlass,  ext([safeInset(ring, 0.85)], 7.5, H - 1.5), fid);
          for (let y = 11.2; y <= H - 2.2; y += 3.8) LMK.put(matTomSilver, ext([safeInset(ring, 0.25)], y, y + 0.65), fid);
          for (const e of edges(ring, 12)) {
            for (const t of [0.06, 0.35, 0.65, 0.94]) LMK.put(matTomSilver, box(e.fr, t * e.l, -0.25, 7.2, 1.15, H - 8.5, 0.72), fid);
          }
          LMK.put(matTomSilver, ext([scaleR(ring, 1.038)], 5.4, 6.2), fid);
          const ry = putCleanTomRoof(ring, H, matTomSilver, fid, 1.8, 1.45);
          LMK.put(matTomSilver, box(frame(cx, cz, 0), 0, 0, ry, 18.0, 2.8, 14.0), fid);
          mountLogoFlushOnRing(ctx, scaleR(ring, 1.01), cx, cz, -1, 0, H - 1.0, 18.0, 4.0, sTotal, {
            off: 0.65, backing: { mat: matTomSilver, depth: 0.42, fid }, label: 'Total Building West',
          });
        });

        /* B) KEJARI JAKBAR (w156926489, 14 m), CLUSTER OASE (w156926487, 21 m), MANDIRI ANNEX (w1396568457, 14 m),
              & KOMERSIAL S. PARMAN (w156926494, w521466489, w521422054) — PPEI/Dukcapil/Sucofindo/Telkom sudah dibersihkan atapnya di roxy-grogol & podomoro-city! */
        for (const [id, H, wallM, accM, signM, dirX, dirZ] of [
          ['w156926489',  14.0, matTomCream,  matTomEmerald,null,    0, 0],
          ['w156926487',  21.0, matTomCream,  w1Bronze,     null,    0, 0],
          ['w1396568457', 14.0, matTomSilver, matTomNavy,   null,    0, 0],
          ['w156926494',  22.0, matTomSilver, w1Bronze,     null,    0, 0],
          ['w521466489',  22.0, matTomCream,  matTomNavy,   null,    0, 0],
          ['w521422054',  22.0, matTomSilver, matTomNavy,   null,    0, 0],
        ]) {
          addDet(id, ({ fid, cx, cz, ring, scaleR }) => {
            LMK.put(wallM,       ext([safeInset(ring, 0.15)], -0.15, 5.2), fid);
            LMK.put(matTomGlass, ext([safeInset(ring, 0.72)], 5.2, H - 1.2), fid);
            for (let y = 8.8; y <= H - 1.8; y += 3.6) LMK.put(wallM, ext([safeInset(ring, 0.20)], y, y + 0.68), fid);
            LMK.put(accM, hollowParapet(ring, H - 1.6, H - 0.55, 0.15, 0.95), fid);
            LMK.put(wallM, ext([scaleR(ring, 1.032)], 4.5, 5.25), fid);
            const ry = putCleanTomRoof(ring, H, wallM, fid, 1.15, 1.35);
            LMK.put(matTomDarkRoof, box(frame(cx, cz, 0), 0, 0, ry, 10.0, 1.8, 8.0), fid);
            if (signM) {
              mountLogoFlushOnRing(ctx, scaleR(ring, 1.01), cx, cz, dirX, dirZ, H - 2.6, 16.5, 3.6, signM, {
                off: 0.60, backing: { mat: wallM, depth: 0.40, fid }, label: id,
              });
            }
          });
        }

        /* C) KORIDOR JL. TOMANG RAYA: GEDUNG MANDALA (38 m), PT HALIM SAKTI (38 m), MAYORA GROUP HQ (24 m),
              JNE EXPRESS HQ (16 m), CERMATI.COM HQ (16 m), GEDUNG JAGAT (22 m), WISMA LAMPUNG (24.5 m),
              KREDIVO (14 m), KPP PRATAMA GROGOL & PALMERAH (14 m), STIE IBEK (14 m), KELURAHAN TOMANG (10.5 m) */
        const sMandala = mkTomSign('mandalaSign', 'GEDUNG MANDALA', 'JL. TOMANG RAYA · JAKARTA BARAT', '#182c4c', '#ffffff', '#d8a642');
        const sHalim   = mkTomSign('halimSign',   'PT HALIM SAKTI', 'TOMANG RAYA OFFICE TOWER', '#1a3656', '#ffffff', '#52a8dc');
        const sMayora  = mkTomSign('mayoraSign',  'MAYORA GROUP', 'HEAD OFFICE · TOMANG RAYA 21-23', '#8c1a1c', '#ffffff', '#f0b83a');
        const sJne     = mkTomSign('jneSign',     'JNE EXPRESS', 'HEAD OFFICE · JL. TOMANG RAYA 11', '#14336e', '#ffffff', '#e02828');
        const sCermati = mkTomSign('cermatiSign', 'CERMATI.COM', 'JL. TOMANG RAYA NO. 38', '#14447e', '#ffffff', '#2cb0e6');
        const sKpp     = mkTomSign('kppTomSign',  'DJP · KPP PRATAMA', 'KEMENTERIAN KEUANGAN RI', '#14386e', '#ffffff', '#eab308');
        for (const [id, H, wallM, accM, signM, dirX, dirZ] of [
          ['w121716578', 38.0, matTomCream,  matTomNavy,   sMandala, 0,  1],
          ['w121716544', 38.0, matTomSilver, matTomNavy,   sHalim,   0,  1],
          ['w121716539', 24.0, matTomCream,  matMaroon,    sMayora,  0,  1],
          ['w156926485', 16.0, matWhiteClean,spbuBlu,      sJne,     0,  1],
          ['w498169279', 16.0, matWhiteClean,matTomNavy,   sCermati, 0,  1],
          ['w156915063', 22.0, matTomCream,  w1Bronze,     null,     0,  0],
          ['w156915071', 24.5, matTomCream,  matMaroon,    null,     0,  0],
          ['w121716559', 14.0, matTomSilver, matTomNavy,   null,     0,  0],
          ['w518301830', 14.0, matTomCream,  matTomNavy,   sKpp,     0,  1],
          ['w156915176', 14.0, matTomCream,  matTomNavy,   sKpp,    -1,  0],
          ['w156926480', 14.0, matTomCream,  w1Bronze,     null,     0,  0],
        ]) {
          addDet(id, ({ fid, cx, cz, ring, scaleR }) => {
            LMK.put(wallM,       ext([safeInset(ring, 0.15)], -0.15, 5.0), fid);
            LMK.put(matTomGlass, ext([safeInset(ring, 0.72)], 5.0, H - 1.2), fid);
            for (let y = 8.4; y <= H - 1.8; y += 3.6) LMK.put(wallM, ext([safeInset(ring, 0.22)], y, y + 0.65), fid);
            LMK.put(accM, hollowParapet(ring, H - 1.5, H - 0.5, 0.15, 0.95), fid);
            LMK.put(wallM, ext([scaleR(ring, 1.030)], 4.4, 5.1), fid);
            putCleanTomRoof(ring, H, wallM, fid, 1.25, 1.35);
            if (signM) {
              mountLogoFlushOnRing(ctx, scaleR(ring, 1.01), cx, cz, dirX, dirZ, H - 2.4, 15.5, 3.4, signM, {
                off: 0.60, backing: { mat: wallM, depth: 0.38, fid }, label: id,
              });
            }
          });
        }

        /* D) KANTOR KELURAHAN TOMANG (w518483274) & 3 MASJID UTAMA TOMANG (Al-Muhtidin w162934217, Al-Muhtadin w163102343, Al Hidayah w518483301) */
        addDet('w518483274', ({ fid, ring, scaleR }) => {
          const H = 8.2;
          LMK.put(matTomCream, ext([safeInset(ring, 0.15)], -0.15, H), fid);
          LMK.put(matTomGlass, ext([safeInset(ring, 0.55)], 1.4, H - 1.2), fid);
          LMK.put(matTerra,    polyLimasan(scaleR(ring, 1.045), H - 0.05, 2.8, 0.35, 3.4, 4), fid);
        });
        for (const [mid, H, domeR] of [['w163102343', 7.4, 5.6], ['w518483301', 7.4, 5.8]]) {
          addDet(mid, ({ fid, cx, cz, ring, scaleR }) => {
            LMK.put(matAndesite,   ext([scaleR(ring, 1.025)], -0.15, 0.75), fid);
            LMK.put(matWhiteClean, ext([safeInset(ring, 0.2)], 0.75, H), fid);
            LMK.put(matTomGlass,   ext([safeInset(ring, 0.16)], 1.6, H - 1.4), fid);
            LMK.put(matWhiteClean, hollowParapet(ring, H - 0.5, H + 0.85, 0.0, 1.0), fid);
            LMK.put(matTomDarkRoof, ext([safeInset(ring, 0.9)], H - 0.3, H + 0.1), fid);
            LMK.put(matWhiteClean, cyl(cx, cz, H + 0.1, 1.35, domeR + 0.3, domeR + 0.1, 18), fid);
            const gDm = new THREE.SphereGeometry(domeR, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52);
            gDm.scale(1, 0.86, 1); gDm.translate(cx, H + 1.4, cz);
            LMK.put(matTomEmerald, gDm.toNonIndexed(), fid);
            LMK.put(w1Champ, cyl(cx, cz, H + 1.4 + domeR * 0.86, 2.1, 0.24, 0.05, 8), fid);
            LMK.put(matWhiteClean, cyl(cx - domeR - 3.5, cz - domeR - 2.0, 0.2, 16.5, 1.2, 0.85, 8), fid);
            LMK.put(matTomEmerald, new THREE.ConeGeometry(1.25, 2.6, 8).translate(cx - domeR - 3.5, 17.9, cz - domeR - 2.0), fid);
          });
        }

        /* E) TAMAN TOMANG (w28926393, -3222, -1059, 64x65 m) — Ruang Terbuka Hijau Warga Tomang! */
        {
          const px = -3222.0, pz = -1059.0;
          LMK.put(matLeafD,      cyl(px, pz, 0.12, 0.08, 28.0, 28.0, 24), -1);
          LMK.put(stoneLM,       cyl(px, pz, 0.19, 0.14, 11.5, 11.5, 20), -1);
          LMK.put(stoneLM,       box(frame(px, pz, 0.4), 0, 0, 0.18, 52.0, 0.10, 3.2), -1);
          LMK.put(stoneLM,       box(frame(px, pz, 1.97), 0, 0, 0.18, 52.0, 0.10, 3.2), -1);
          LMK.put(woodLM,        cyl(px, pz, 0.32, 0.25, 4.4, 4.4, 8), -1);
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            LMK.put(w1Bronze, cyl(px + Math.cos(a) * 3.6, pz + Math.sin(a) * 3.6, 0.55, 2.9, 0.10, 0.09, 6), -1);
          }
          LMK.put(matTerra, new THREE.ConeGeometry(5.2, 2.1, 8).translate(px, 4.4, pz), -1);
        }

        /* F) PENGISI LAHAN KOSONG TOMANG UTARA / TANJUNG GEDONG (sisi timur PPEI & selatan UNTAR: x:-4060..-3885, z:-1395..-1245)
              8 blok kost eksklusif & ruko mahasiswa 3-4 lantai (100% collision-checked vs jalan & gedung OSM, terdaftar di REC.p + LMSKIP!) */
        {
          const tmRoads = (ROADS || []).filter(rd => {
            const p0 = rd.pl?.p?.[0];
            return p0 && p0[0] > -4150 && p0[0] < -3780 && p0[1] > -1620 && p0[1] < -1180;
          });
          const tmBldgs = (REC?.b || []).filter(b => b._bb && b._bb[2] > -4150 && b._bb[0] < -3780 && b._bb[3] > -1620 && b._bb[1] < -1180);
          const isFreeLot = (cx, cz, hw, hd) => {
            for (const b of tmBldgs) {
              const bb = b._bb;
              if (cx + hw + 2.5 > bb[0] && cx - hw - 2.5 < bb[2] && cz + hd + 2.5 > bb[1] && cz - hd - 2.5 < bb[3]) return false;
            }
            for (const rd of tmRoads) {
              const pts = rd.pl.p, rPad = (rd.r.w || 6) * 0.5 + Math.max(hw, hd) + 2.5;
              for (let i = 0; i < pts.length - 1; i++) {
                const ax = pts[i][0], az = pts[i][1], bx = pts[i + 1][0], bz = pts[i + 1][1];
                const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
                const u = Math.max(0, Math.min(1, ((cx - ax) * dx + (cz - az) * dz) / l2));
                if (Math.hypot(ax + dx * u - cx, az + dz * u - cz) < rPad) return false;
              }
            }
            return true;
          };
          const infillSpots = [
            [-4042, -1356, 22, 14, 13.5, 0.08],
            [-4010, -1356, 22, 14, 11.0, 0.08],
            [-3976, -1352, 20, 14, 14.0, 0.08],
            [-4044, -1322, 22, 14, 11.5, 0.08],
            [-4008, -1320, 22, 14, 13.8, 0.08],
            [-3974, -1318, 20, 14, 11.0, 0.08],
            [-4038, -1286, 22, 14, 13.5, 0.08],
            [-4002, -1284, 22, 14, 11.2, 0.08],
            [-3968, -1280, 20, 14, 13.2, 0.08],
            [-3984, -1242, 22, 14, 11.5, 0.08],
            /* Kantong lahan kosong selatan UNTAR/Trisakti (-3950..-3835, -1580..-1440) */
            [-3938, -1552, 22, 14, 11.0, 0.08],
            [-3902, -1546, 22, 14, 13.2, 0.08],
            [-3866, -1540, 20, 14, 10.8, 0.08],
            [-3936, -1506, 22, 14, 12.6, 0.08],
            [-3898, -1498, 22, 14, 11.2, 0.08],
            [-3862, -1490, 20, 14, 12.8, 0.08],
          ];
          const wallPalette = [matTomCream, matWhiteClean, stoneLM];
          for (let i = 0; i < infillSpots.length; i++) {
            const [bx, bz, bL, bW, bH, bA] = infillSpots[i];
            if (!isFreeLot(bx, bz, bL * 0.5, bW * 0.5)) continue;
            const frI = frame(bx, bz, bA);
            const wM = wallPalette[i % wallPalette.length];
            LMK.put(wM,          box(frI, 0, 0, -0.15, bL, bH, bW), -1);
            LMK.put(matTomGlass, box(frI, 0, 0, 1.4, bL + 0.16, 2.2, bW - 2.0), -1);
            LMK.put(matTomGlass, box(frI, 0, 0, 5.2, bL + 0.16, 2.0, bW - 2.0), -1);
            LMK.put(matTomGlass, box(frI, 0, 0, 8.6, bL + 0.16, 2.0, bW - 2.0), -1);
            LMK.put(w1Bronze,    box(frI, 0, 0, 4.1, bL + 0.5, 0.52, bW + 0.5), -1);
            LMK.put(matTerra,    hip(frI, -bL * 0.54, bL * 0.54, -bW * 0.54, bW * 0.54, bH - 0.05, bH + 2.35), -1);
            if (REC.p && ctx.LMSKIP) {
              const pid = '__tomang_infill_' + i;
              ctx.LMSKIP.add(pid);
              const c0 = frI.P(-bL * 0.54, -bW * 0.54), c1 = frI.P(bL * 0.54, -bW * 0.54), c2 = frI.P(bL * 0.54, bW * 0.54), c3 = frI.P(-bL * 0.54, bW * 0.54);
              REC.p.push({ id: pid, h: bH, mh: 0, lm: true, r: [[c0[0]*2, c0[1]*2, c1[0]*2, c1[1]*2, c2[0]*2, c2[1]*2, c3[0]*2, c3[1]*2]] });
            }
          }
        }

        /* G) PENGHIJAUAN 220+ POHON FISIK BERANGIN MULTI-SPESIES (TREEDATA) + 180+ SEMAK
              DI SELURUH KOTAK ORANYE TOMANG · S. PARMAN · TOMANG RAYA · TANJUNG GEDONG! */
        const pushTmTree = (x, z, sp) => {
          if (ctx.state && Array.isArray(ctx.state.TREEDATA)) ctx.state.TREEDATA.push(Math.round(x * 2), Math.round(z * 2), sp, 0);
        };
        const pushTmBush = (x, z, ang = 0, col = [0.19, 0.53, 0.21]) => {
          if (!window.__EXTRA_SHRUBS) window.__EXTRA_SHRUBS = [];
          window.__EXTRA_SHRUBS.push([x, 0.20, z, ang, 1.35, 0.85, 1.25, col[0], col[1], col[2]]);
        };
        const tmSp = [11, 0, 1, 13, 3, 7, 11, 4, 6, 14, 0, 11];
        let ti = 0;
        /* 1) Bulevar sisi timur Jl. Letjen S. Parman (dari Dukcapil/PPEI -> Mandiri -> Sucofindo -> Telkom -> Total Building -> Simpang Tomang!) */
        for (let k = 0; k <= 34; k++) {
          const u = k / 34;
          const sx = -4205 + u * 725;
          const sz = -1390 + u * 870;
          const sp = tmSp[(ti++) % tmSp.length];
          pushTmTree(sx, sz, sp);
          pushTmTree(sx + 26, sz - 18, tmSp[(ti + 4) % tmSp.length]);
          if (k % 2 === 0) pushTmBush(sx + 4, sz + 3, k * 0.5, sp === 13 ? [0.76, 0.60, 0.18] : [0.19, 0.53, 0.22]);
        }
        /* 2) Bulevar rindang kedua sisi Jl. Tomang Raya (dari Simpang Tomang -3500,-540 ke Mandala/Cideng -2850,-850!) */
        for (let k = 0; k <= 26; k++) {
          const u = k / 26;
          const tx = -3510 + u * 680;
          const tz = -520 - u * 340;
          pushTmTree(tx - 10, tz - 22, tmSp[(ti++) % tmSp.length]);
          pushTmTree(tx + 10, tz + 22, tmSp[(ti++) % tmSp.length]);
          if (k % 2 === 0) pushTmBush(tx, tz - 18, k * 0.4, k % 6 === 0 ? [0.70, 0.26, 0.34] : [0.18, 0.52, 0.21]);
        }
        /* 3) Taman Tomang (w28926393) & sabuk pohon rindang Tomang Utara / Tanjung Gedong / Masjid Al-Muhtidin! */
        for (let k = 0; k < 18; k++) {
          const a = (k / 18) * Math.PI * 2;
          const rr = 14 + (k % 3) * 7;
          pushTmTree(-3222 + Math.cos(a) * rr, -1059 + Math.sin(a) * rr, tmSp[(ti++) % tmSp.length]);
          pushTmBush(-3222 + Math.cos(a) * (rr - 2), -1059 + Math.sin(a) * (rr - 2), a);
        }
        /* Grid organik penghijauan halaman & lorong permukiman Tomang (trees-wind-bakes otomatis menyaring yang di dalam tapak rumah!) */
        for (let x = -4080; x <= -3040; x += 48) {
          for (let z = -1520; z <= -660; z += 48) {
            const jx = ((ti * 17) % 19) - 9, jz = ((ti * 23) % 19) - 9;
            const sp = tmSp[(ti++) % tmSp.length];
            pushTmTree(x + jx, z + jz, sp);
            if (ti % 3 === 0) pushTmBush(x + jx + 3.2, z + jz + 2.4, ti * 0.4);
          }
        }
      }
      /* Wisma Barito Pacific · Tower A (24F, Simpang Susun Tomang): arsitektur hijau ikonik dengan sky-terrace & living green balconies! */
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
      /* Millennium Hotel Sirih (w497105904) kini dibangun penuh dengan logo resmi di `kebon-sirih-hotels.js`! */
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
