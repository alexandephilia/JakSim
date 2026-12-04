import * as THREE from 'three';

export function initHeritageNorthWest(ctx) {
  const { frame } = ctx.LK;
  const {
    BID, FT, LMK, LMSKIP, ORN, REC, addDet, archGlassPBR, archSolidPBR, areaR, box, centroid, cyl, edges, ext, gable, goldM, hip, hoverable, insetRing, lampLM, matAndesite, matCourtBlue, matCourtGreen, matDarkCharc, mkGlowSignMat, obbOf, orient, patch, placeSignOnEdge, pts2, rep, scene, spireM, stallLM, stoneLM, w1Green, w1PO
  } = ctx;
{
        const matColWhite  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xefece4, roughness: 0.44, metalness: 0.03 }), 'colWht', { scale: 0.34, wetK: 0.18 });
        const matColCream  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe4dccb, roughness: 0.50, metalness: 0.03 }), 'colCrm', { scale: 0.36, wetK: 0.20 });
        const matColTerra  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc85226, roughness: 0.68, metalness: 0.04 }), 'colTer', { scale: 0.45, wetK: 0.24 });
        const matColMint   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b7a5d, roughness: 0.48, metalness: 0.08 }), 'colMnt', { scale: 0.38, wetK: 0.18 });
        const matColTeak   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4b3120, roughness: 0.62, metalness: 0.05 }), 'colTek', { scale: 0.42, wetK: 0.22 });
        const matRagTile   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9ac6df, roughness: 0.28, metalness: 0.06 }), 'ragTil', { scale: 0.55, wetK: 0.15 });
        const matRagBlue   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x264488, roughness: 0.42, metalness: 0.08 }), 'ragBlu', { scale: 0.40, wetK: 0.18 });
        const matSolarPV   = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x122238, roughness: 0.12, metalness: 0.38, ...w1PO }), 'solarPV', { floorH: 1.8, bayW: 1.1, envBoost: 1.55, nightLit: 0.02 });
        const matBoroGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1d4b58, roughness: 0.08, metalness: 0.14, ...w1PO }), 'boroGls', { floorH: 3.2, bayW: 2.2, envBoost: 1.65, nightLit: 1.25 });
        const matBoroPool  = patch(new THREE.MeshStandardMaterial({ color: 0x16a2c4, roughness: 0.08, metalness: 0.14 }), 'boroPool', sh => { hoverable(sh);
          sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
            { float _bAA = 1.0 - smoothstep(0.16, 0.60, fwidth(vWPos.x) + fwidth(vWPos.z));
              vec2 _b1 = vWPos.xz * 0.78 + vec2(uTime * 0.40, -uTime * 0.30), _b2 = vWPos.xz * 1.10 * mat2(0.8,-0.6,0.6,0.8) + vec2(-uTime * 0.32, uTime * 0.42);
              float _bc = pow(clamp((1.0 - abs(sin(_b1.x + sin(_b1.y)) * cos(_b1.y + cos(_b1.x)))) * (1.0 - abs(sin(_b2.x + cos(_b2.y)) * cos(_b2.y + sin(_b2.x)))), 0.0, 1.0), 3.0);
              diffuseColor.rgb += vec3(0.26, 0.68, 0.76) * _bc * _bAA * (1.0 - uNight * 0.5) * (1.0 - uOvercast * 0.65); }`);
          sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.14, 0.72, 0.92) * (0.10 + uNight * 1.15);'); });
        const matKaiOrange = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe8641b, roughness: 0.38, metalness: 0.22 }), 'kaiOrg', { scale: 0.32, wetK: 0.16 });
        const matRedSide   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9a4c44, roughness: 0.76, metalness: 0.02 }), 'redSdw', { scale: 0.40, wetK: 0.25 });
        window.__EXTRA_SHRUBS = window.__EXTRA_SHRUBS || [];

        /* Helper papan nama 3D berdiri/menempel berbasis mkGlowSignMat (100% aman ANGLE Metal) */
        const placeFreeSign = (x, y, z, w, h, ry, mat) => {
          const g = new THREE.PlaneGeometry(w, h);
          g.rotateY(ry); g.translate(x, y, z);
          const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = 2; scene.add(m); return m;
        };
        const mkCivicPlaque = (key, title, sub, bg, fg) => mkGlowSignMat(640, 144, key, (c, w, h) => {
          c.fillStyle = bg; c.fillRect(0, 0, w, h);
          c.strokeStyle = '#d4af5a'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16);
          c.fillStyle = fg; c.font = 'bold 44px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(title, w / 2, h * 0.42);
          c.fillStyle = '#d8d2c2'; c.font = '600 22px sans-serif';
          c.fillText(sub, w / 2, h * 0.78);
        }, 0.42);

        /* 1) HOTEL BOROBUDUR JAKARTA (w121706052 — 1:1 foto borobudur_0.jpg!):
              Monumen modernis-brutalis tropis putih 1974 (68 m): pelat sunshade balkon horizontal rapat 14 lantai,
              mahkota eksekutif kantilever 3 lantai berkolom vertikal dalam, penthouse kaca toska datar, menara tangga ujung bertingkat,
              porte-cochère utara, papan monumen "HOTEL BOROBUDUR JAKARTA", & Taman Tropis 23 Acre + Kolam Renang Olimpiade! */
        addDet('w121706052', ({ r, fid, ring, o, cx, cz, scaleR }) => {
          const H = 60.0, PH = 66.5;
          /* Badan utama tertanam ke tanah (y = -0.6..49 m) + kaca kamar gelap di balik sunshade horizontal rapat */
          LMK.put(matColWhite, ext([ring], -0.6, 8.2), fid); // podium lobi & ballroom
          LMK.put(matBoroGlass, ext([scaleR(ring, 0.988)], 8.0, 49.5), fid);
          /* 13 sabuk balkon/sunshade beton putih horizontal tebal yang menjadi ciri khas fasad Hotel Borobudur! */
          for (let y = 9.5; y <= 48.5; y += 3.15) {
            LMK.put(matColWhite, ext([scaleR(ring, 1.006)], y, y + 1.05), fid);
          }
          /* Mahkota Eksekutif Brutalis 3 Lantai Kantilever (y = 49.5..59.5 m) dengan kolom sirip vertikal dalam (persis foto borobudur_0.jpg!) */
          LMK.put(matBoroGlass, ext([scaleR(ring, 0.996)], 49.5, H), fid);
          LMK.put(matColWhite,  ext([scaleR(ring, 1.015)], 49.2, 50.6), fid); // bibir kantilever bawah mahkota
          LMK.put(matColWhite,  ext([scaleR(ring, 1.016)], H - 1.1, H + 0.5), fid); // bibir atap mahkota
          for (const e of edges(ring, 10)) {
            const nFin = Math.max(3, Math.round(e.l / 4.4));
            for (let i = 0; i <= nFin; i++) {
              LMK.put(matColWhite, box(e.fr, e.l * i / nFin, -0.55, 49.6, 1.25, H - 49.6, 1.65), fid);
            }
          }
          /* Penthouse Kaca Toska Panoramik Tengah (y = 60..66.5 m) + overstek atap datar + menara lift pusat & ujung bertingkat! */
          LMK.put(matBoroGlass, box(o, 0, 0, H, o.L * 0.34, 5.2, o.W * 0.36), fid);
          LMK.put(matColWhite,  box(o, 0, 0, H + 5.1, o.L * 0.38, 1.25, o.W * 0.42), fid);
          LMK.put(matColWhite,  box(o, -o.L * 0.04, 0, H + 6.2, 16.5, 8.2, 12.0), fid); // inti lift beton putih
          for (const su of [-0.46, 0.46]) {
            LMK.put(matColWhite, box(o, su * o.L, 0, 0, 14.5, H + 4.8, 22.0), fid); // menara tangga brutalis ujung timur & barat
            LMK.put(matColWhite, box(o, su * o.L + Math.sign(su) * 2.2, 0, 28, 8.5, H - 24, 15.0), fid); // kantilever tangga ujung
          }
          /* Porte-Cochère Lobi Utara (menghadap Jl. Lapangan Banteng Selatan, sisi -v) + Papan Monumen "HOTEL BOROBUDUR JAKARTA" */
          const [pcX, pcZ] = o.P(-18, -o.W * 0.42);
          LMK.put(matColWhite, box(o, -18, -o.W * 0.48, 5.8, 36.0, 1.15, 13.5), fid);
          for (const du of [-32, -22, -12, -2]) LMK.put(matColWhite, cyl(...o.P(du, -o.W * 0.52), -0.4, 6.4, 0.48, 0.42, 10), fid);
          const matBoroSign = mkGlowSignMat(768, 160, 'boroLogoSign', (c, w, h) => {
            c.fillStyle = '#242220'; c.fillRect(0, 0, w, h);
            c.strokeStyle = '#d4af5a'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16);
            c.fillStyle = '#e8c872'; c.font = 'bold 46px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillText('HOTEL BOROBUDUR', w / 2, h * 0.42);
            c.fillStyle = '#f2ede0'; c.font = '600 28px Georgia,serif';
            c.fillText('J A K A R T A', w / 2, h * 0.76);
          }, 0.48);
          /* Papan monumen di gerbang Jl. Lapangan Banteng Selatan (865, -1338 -> terverifikasi +9.1 m bebas jalan!) */
          const fBS = frame(865, -1338, o.a);
          LMK.put(matAndesite, box(fBS, 0, 0, -0.3, 14.5, 3.6, 1.2), fid);
          placeFreeSign(865 - fBS.v[0] * 0.68, 2.0, -1338 - fBS.v[1] * 0.68, 13.4, 2.8, Math.atan2(-fBS.v[0], -fBS.v[1]), matBoroSign);
          /* TAMAN TROPIS 23 ACRE + KOLAM RENANG OLIMPIADE 50 m + LAPANGAN TENIS (905, -1206 -> +63.9 m bebas semua jalan!) */
          const fGrd = frame(905, -1206, o.a);
          LMK.put(w1Green,     box(fGrd, 0, 0, 0.02, 148, 0.14, 72), fid);
          LMK.put(matColWhite, box(fGrd, -22, 0, 0.14, 62, 0.24, 30), fid); // dek marmer putih kolam Olimpiade
          LMK.put(matBoroPool, box(fGrd, -22, 0, 0.32, 50, 0.14, 21), fid); // air biru toska Olimpiade 50x21 m
          for (let ln = -7; ln <= 7; ln += 3.5) LMK.put(matColWhite, box(fGrd, -22, ln, 0.44, 48, 0.04, 0.14), fid); // garis lintasan renang
          /* Lapangan tenis hijau-biru + gazebo kolam + deret semak tropis bergoyang angin! */
          LMK.put(matCourtBlue,  box(fGrd, 38, 0, 0.16, 36, 0.14, 20), fid);
          LMK.put(matCourtGreen, box(fGrd, 38, 0, 0.28, 24, 0.06, 11), fid);
          LMK.put(matColTeak,    box(fGrd, 10, -12, 0.16, 10, 3.4, 6), fid);
          LMK.put(matColTerra,   hip(fGrd, 4.5, 15.5, -15.5, -8.5, 3.55, 5.2), fid);
          for (let k = -6; k <= 6; k++) {
            for (const sv of [-30, 30]) {
              const [bx, bz] = fGrd.P(k * 10.5, sv);
              window.__EXTRA_SHRUBS.push([bx, 0.08, bz, k * 0.9, 1.55, 1.25, 1.55, 0.22, 0.50, 0.16]);
            }
          }
          if (fid >= 0) Object.assign(FT[fid], { top: PH + 10, hTxt: '68 m (18 lantai, 1974)', hSrc: 'Hotel Borobudur Jakarta: fasad beton modernis putih bersirip horizontal, mahkota eksekutif 3 lantai, taman tropis 23 acre & kolam renang Olimpiade.' });
        });

        /* 2) GEDUNG KESENIAN JAKARTA / SCHOUWBURG WELTEVREDEN 1821 (w155112805 — 1:1 foto gkj_0.jpg!):
              Neoklasik putih murni (#efece4) + atap limasan genteng terakota cerah (#c85226) +
              PORTIKO PORTE-COCHÈRE 3 BUSUR LENGKUNG SEMICIRCULAR dengan pilar Korintia persegi berpasangan menghadap Jl. Pos (-u),
              balustrade atap berukir + mahkota puncak lengkung Neo-Barok + tulisan 3D "GEDUNG KESENIAN JAKARTA"! */
        addDet('w155112805', ({ r, fid, ring, o }) => {
          const EH = 10.8, RH = 17.8;
          /* Fondasi tertanam + badan auditorium putih neoklasik + sayap samping simetris berjendela kayu jati & pediment segitiga */
          LMK.put(stoneLM,     ext([ring], -0.5, 1.25), fid);
          LMK.put(matColWhite, ext([ring], 1.2, EH), fid);
          LMK.put(matColWhite, ext([ring], EH, EH + 1.15), fid); // entablatur & kornis keliling
          LMK.put(matColTerra, hip(o, o.u0 + 10.5, o.u1 - 3.5, o.v0 + 0.8, o.v1 - 0.8, EH + 1.05, RH), fid); // atap limasan terakota cerah!
          /* Pilaster dinding & jendela krepyak berpedimen segitiga di sisi panjang utara & selatan */
          for (const sv of [-1, 1]) {
            for (let u = o.u0 + 13; u <= o.u1 - 8; u += 6.8) {
              LMK.put(matColWhite, box(o, u, sv * (o.W * 0.48 + 0.25), 1.2, 0.85, EH - 1.2, 0.55), fid);
              LMK.put(matColTeak,  box(o, u + 3.4, sv * (o.W * 0.48 + 0.14), 3.4, 2.1, 4.2, 0.20), fid);
              LMK.put(matColWhite, box(o, u + 3.4, sv * (o.W * 0.48 + 0.34), 7.7, 2.7, 0.42, 0.48), fid);
            }
          }
          /* PORTIKO AGUNG 3 BUSUR PORTE-COCHÈRE di sisi barat-daya (-u, menghadap forecourt Jl. Pos persis foto gkj_0.jpg!):
             4 pasang pilar persegi Korintia berumpak + 3 busur melengkung + balustrade atap + mahkota Neo-Barok + "GEDUNG KESENIAN JAKARTA" */
          const pU = o.u0 - 2.6, pW = 19.6, pH = 9.2;
          LMK.put(matColWhite, box(o, pU + 3.2, 0, -0.3, 9.2, 1.15, pW + 1.6), fid); // pelataran & tangga serambi
          LMK.put(matColWhite, box(o, pU + 2.8, 0, pH, 9.8, 1.35, pW + 2.0), fid); // atap & architrave portiko
          LMK.put(matColWhite, box(o, pU - 1.6, 0, pH + 1.35, 0.65, 1.25, pW + 1.4), fid); // balustrade atap depan
          /* Mahkota sculptural lengkung Neo-Barok di tengah atas balustrade (persis foto gkj_0.jpg!) */
          const [crX, crZ] = o.P(pU - 1.6, 0);
          LMK.put(matColWhite, new THREE.CylinderGeometry(2.6, 2.8, 0.72, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(o.ry).translate(crX, pH + 2.35, crZ), fid);
          /* 4 pilar berpasangan dengan umpak tebal + kapitel berukir membentuk 3 busur terbuka! */
          for (const dv of [-8.8, -3.0, 3.0, 8.8]) {
            LMK.put(matColWhite, box(o, pU - 1.4, dv, 0.85, 1.85, 1.85, 2.15), fid); // umpak
            LMK.put(matColWhite, box(o, pU - 1.4, dv, 2.70, 1.45, pH - 3.3, 1.72), fid); // badan pilar berpasangan
            LMK.put(matColWhite, box(o, pU - 1.4, dv, pH - 0.65, 1.78, 0.68, 2.05), fid); // kapitel Korintia
          }
          /* 3 spandrel lengkung di antara 4 pilar + pot palem tropis di antara umpak (persis gkj_0.jpg!) */
          for (const dv of [-5.9, 0, 5.9]) {
            LMK.put(matColWhite, box(o, pU - 1.4, dv, pH - 1.55, 1.05, 1.55, 4.4), fid);
            const [px, pz] = o.P(pU - 1.4, dv);
            window.__EXTRA_SHRUBS.push([px, 0.9, pz, dv * 0.7, 0.95, 1.05, 0.95, 0.24, 0.52, 0.16]);
          }
          /* Papan tulisan 3D resmi "GEDUNG KESENIAN JAKARTA" di atas 3 busur portiko! */
          const matGkjSign = mkGlowSignMat(1024, 144, 'gkjLogoSign', (c, w, h) => {
            c.clearRect(0, 0, w, h);
            c.fillStyle = '#1d1c1a'; c.font = '900 54px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillText('GEDUNG KESENIAN JAKARTA', w / 2, h / 2);
          }, 0.22);
          const [sgX, sgZ] = o.P(pU - 2.38, 0);
          placeFreeSign(sgX, pH + 0.68, sgZ, 12.8, 1.8, Math.atan2(-o.u[0], -o.u[1]), matGkjSign);
          if (fid >= 0) Object.assign(FT[fid], { top: RH + 3, hTxt: '17,8 m (Schouwburg 1821)', hSrc: 'Gedung Kesenian Jakarta (J.C. Schultze, 1821): neoklasik putih, portiko 3 busur Korintia, atap terakota cerah, & huruf GEDUNG KESENIAN JAKARTA.' });
        });

        /* 3) POS BLOC JAKARTA / GEDUNG FILATELI JAKARTA 1913 (r2084969 — 1:1 foto posbloc_0.jpg & posbloc_1.jpg!):
              Warisan Art Deco–Kolonial putih menjaga 2 courtyard asli OSM, GABLE BUSUR SETENGAH LINGKARAN AGUNG menghadap Jl. Pos (-u)
              dengan lis kaso kayu jati gelap + tulisan lengkung "GEDUNG FILATELI JAKARTA" + 4 PASANG KOLOM TUSCAN KEMBAR +
              papan kotak hitam-emas "Pos Bloc" + atap monitor klerestori rangka baja melengkung + kubus duduk warna-warni! */
        { const pb = REC.b.find(b => b.id === 'r2084969');
          if (pb) {
            const fid = BID.get(pb.id), rings = orient(pb.r.map(pts2)), outer = rings[0], holes = rings.slice(1), o = obbOf(outer);
            const EH = 9.4;
            LMK.put(stoneLM,     ext([outer, ...holes], -0.5, 1.15), fid);
            LMK.put(matColWhite, ext([outer, ...holes], 1.1, EH), fid);
            /* Atap pelana-monitor klerestori rangka baja memanjang (posbloc_0.jpg!) + paviliun sudut bertingkat Art Deco */
            LMK.put(matColWhite, ext([outer, ...holes], EH, EH + 0.95), fid);
            LMK.put(matColTerra, box(o, 0, 0, EH + 0.85, o.L * 0.78, 1.65, o.W * 0.52), fid);
            LMK.put(matColWhite, box(o, 0, 0, EH + 2.45, o.L * 0.72, 2.2, o.W * 0.24), fid); // monitor clerestory cahaya siang!
            LMK.put(matSolarPV,  box(o, 0, 0, EH + 3.05, o.L * 0.73, 1.15, o.W * 0.255), fid);
            /* Fasad depan agung menghadap Jl. Pos (-u): GABLE BUSUR SETENGAH LINGKARAN + kaso jati + 4 pasang kolom Tuscan + tangga marmer! */
            const fU = o.u0 - 0.5;
            const [arX, arZ] = o.P(fU, 0);
            /* Busur putih setengah lingkaran agung + lis kayu jati gelap + pinakel Art Deco + tiang bendera! */
            LMK.put(matColWhite, new THREE.CylinderGeometry(11.5, 11.5, 2.2, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(o.ry).translate(arX, EH - 1.2, arZ), fid);
            LMK.put(matColTeak,  new THREE.TorusGeometry(11.6, 0.35, 6, 24, Math.PI).rotateY(o.ry + Math.PI / 2).translate(arX - o.u[0] * 1.15, EH - 1.2, arZ - o.u[1] * 1.15), fid);
            LMK.put(matColWhite, box(o, fU, 0, EH + 9.6, 1.8, 2.4, 3.6), fid); // pinakel mahkota Art Deco
            LMK.put(spireM,      cyl(arX, arZ, EH + 11.8, 4.2, 0.08, 0.04, 6), fid);
            /* Paviliun sudut bertingkat putih di kiri & kanan busur agung */
            for (const sv of [-1, 1]) LMK.put(matColWhite, box(o, fU + 2.0, sv * 17.5, EH, 9.5, 2.6, 11.5), fid);
            /* Kanopi datar berlis kaso kayu jati + 4 PASANG KOLOM TUSCAN KEMBAR (8 kolom!) + tangga marmer */
            LMK.put(matColWhite, box(o, fU - 4.4, 0, -0.3, 9.2, 1.05, 24.5), fid);
            LMK.put(matColTeak,  box(o, fU - 4.6, 0, 5.4, 9.6, 0.58, 25.4), fid);
            LMK.put(matColWhite, box(o, fU - 4.6, 0, 5.95, 9.2, 0.25, 24.8), fid);
            for (const dv of [-10.2, -3.6, 3.6, 10.2]) {
              for (const dt of [-0.68, 0.68]) {
                const [cxT, czT] = o.P(fU - 7.8, dv + dt);
                LMK.put(matColWhite, cyl(cxT, czT, 1.05, 4.35, 0.32, 0.26, 10), fid);
              }
            }
            /* Papan lengkung "GEDUNG FILATELI JAKARTA" di bawah busur + Papan Hitam-Emas "Pos Bloc" di tengah lobi (persis posbloc_1.jpg!) */
            const matFilSign = mkGlowSignMat(768, 128, 'filateliSign', (c, w, h) => {
              c.clearRect(0, 0, w, h);
              c.fillStyle = '#1b1d1f'; c.font = '900 44px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
              c.fillText('GEDUNG FILATELI JAKARTA', w / 2, h / 2);
            }, 0.24);
            const matPosBlocLogo = mkGlowSignMat(256, 256, 'posBlocEmblem', (c, w, h) => {
              c.fillStyle = '#141517'; c.fillRect(0, 0, w, h);
              c.strokeStyle = '#d8b44c'; c.lineWidth = 10;
              c.beginPath(); c.arc(w / 2, h * 0.44, 46, Math.PI, 0); c.lineTo(w / 2 + 46, h * 0.56); c.lineTo(w / 2 - 46, h * 0.56); c.closePath(); c.stroke();
              c.fillStyle = '#d8b44c'; c.font = 'bold 42px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
              c.fillText('Pos Bloc', w / 2, h * 0.78);
            }, 0.42);
            const [fsX, fsZ] = o.P(fU - 1.35, 0);
            placeFreeSign(fsX, EH + 6.4, fsZ, 12.2, 2.0, Math.atan2(-o.u[0], -o.u[1]), matFilSign);
            const [pbX, pbZ] = o.P(fU - 1.45, 0);
            placeFreeSign(pbX, 3.25, pbZ, 3.2, 3.2, Math.atan2(-o.u[0], -o.u[1]), matPosBlocLogo);
            /* Kubus duduk kreatif warna-warni di courtyard Pos Bloc (persis posbloc_0.jpg!) */
            const cubeCols = [0x1c4eb5, 0xb82438, 0xd8b24c, 0x7b2266];
            for (const hl of holes) {
              const [hx, hz] = centroid(hl);
              LMK.put(stoneLM, ext([hl.slice().reverse()], 0.04, 0.24), fid);
              for (let k = 0; k < 4; k++) {
                const a = k * Math.PI / 2;
                LMK.putC(stallLM, new THREE.BoxGeometry(1.3, 0.55, 1.3).translate(hx + Math.cos(a) * 2.2, 0.52, hz + Math.sin(a) * 2.2), fid, cubeCols[k]);
              }
            }
            if (fid >= 0) Object.assign(FT[fid], { top: EH + 14, hTxt: '14 m (Gedung Filateli 1913)', hSrc: 'Pos Bloc Jakarta / Gedung Filateli (1913): busur fasad agung, 4 pasang kolom Tuscan, papan Pos Bloc hitam-emas, & ruang kreatif.' });
          }
        }

        /* 3B) KANTOR POS BESAR / GEDUNG POS IBUKOTA (w28705625 — 1:1 foto kpb_1_174264624.jpg & kpb_3_13387238.jpg!):
               Gedung Oktagonal Modern-Tropis 5 Lantai + Sayap Operasional Barat Laut (Jl. Lapangan Banteng Utara No. 1):
               - Fasad cladding abu-perak terang ber-6 bay per sisi oktagon, jendela busur segmental L2 & L5, topi-topi beton L3 & L4
               - Mahkota fasia aluminium perak kantilever melebar ikonik (y = 17.6..22.6 m) mengitari seluruh 8 sisi oktagon (NOL atap limas ngambang!)
               - Kanopi pintu masuk selatan berplafon gelap + tulisan 3D "GEDUNG POS IBUKOTA" + tangga granit lebar
               - Patung Perunggu "Pak Pos & Sepeda" di atas umpak granit (796, -1694) + Pylon Resmi "POS IND / KANTOR POS BESAR" (802, -1674) + semak botani! */
        addDet('w28705625', ({ r, fid, ring, o, scaleR }) => {
          const matPosClad  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe3e7eb, roughness: 0.42, metalness: 0.08 }), 'posCld', { scale: 0.36, wetK: 0.16 });
          const matPosCrown = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xbac2c9, roughness: 0.28, metalness: 0.56 }), 'posCrn', { scale: 0.28, wetK: 0.14 });
          const matPosSoff  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b4148, roughness: 0.62, metalness: 0.12 }), 'posSof', { scale: 0.35, wetK: 0.18 });
          const matPosBronz = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x453a2e, roughness: 0.34, metalness: 0.78 }), 'posBrz', { scale: 0.40, wetK: 0.18 });
          const matPosOrg   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xeb5e1a, roughness: 0.36, metalness: 0.12 }), 'posOrg', { scale: 0.34, wetK: 0.16 });
          /* 1) Sayap operasional & penghubung barat-laut pada poligon OSM penuh (tertanam -0.5..14.2 m) + lis oranye Pos Indonesia */
          LMK.put(matPosClad,   ext([ring], -0.5, 4.4), fid);
          LMK.put(matBoroGlass, ext([scaleR(ring, 0.985)], 4.4, 13.6), fid);
          for (const yF of [4.3, 7.4, 10.5, 13.5]) LMK.put(matPosClad, ext([ring], yF, yF + 0.85), fid);
          LMK.put(matPosOrg,    ext([scaleR(ring, 1.006)], 14.3, 14.85), fid);
          /* 2) Badan Utama Oktagonal 5 Lantai (8 simpul oktagon persis OSM e5..e11, pusat [829, -1736], y = -0.5..17.8 m!) */
          const octCx = 829.0, octCz = -1736.0;
          const octRaw = [[794,-1762],[785,-1730],[803,-1699.5],[835,-1692],[864,-1708],[873,-1740.5],[856,-1770.5],[823.5,-1779.5]];
          const octRing = areaR(octRaw) < 0 ? octRaw.slice().reverse() : octRaw;
          const scaleOct = k => octRing.map(([x, z]) => [octCx + (x - octCx) * k, octCz + (z - octCz) * k]);
          LMK.put(matPosSoff,   ext([scaleOct(1.005)], -0.5, 0.75), fid); // plint granit bawah
          LMK.put(matBoroGlass, ext([scaleOct(0.972)], 0.7, 17.8), fid);  // kaca gelap cekung seluruh 5 lantai
          LMK.put(matPosClad,   ext([scaleOct(1.004)], 4.25, 5.15), fid); // sabuk lantai 2 menonjol
          LMK.put(matPosClad,   ext([scaleOct(1.002)], 8.10, 8.75), fid); // sabuk lantai 3
          LMK.put(matPosClad,   ext([scaleOct(1.002)], 11.25, 11.85), fid); // sabuk lantai 4
          LMK.put(matPosClad,   ext([scaleOct(1.002)], 14.35, 14.95), fid); // sabuk lantai 5
          /* Deret 6 bay pilar vertikal + topi-topi sunshade L3/L4 + kepala busur segmental L2/L5 di setiap 8 sisi oktagon! */
          const octEdges = edges(octRing, 10);
          for (const e of octEdges) {
            const ef = e.fr, nBay = 6;
            for (let i = 0; i <= nBay; i++) {
              const s = e.l * i / nBay;
              LMK.put(matPosClad, box(ef, s, -0.42, -0.4, i === 0 || i === nBay ? 1.55 : 0.92, 18.2, 1.45), fid);
            }
            for (let i = 0; i < nBay; i++) {
              const sm = e.l * (i + 0.5) / nBay, bw = e.l / nBay - 0.85;
              /* Topi-topi beton sunshade menonjol pada L3 & L4 (persis foto kpb_1_174264624.jpg!) */
              LMK.put(matPosClad, box(ef, sm, -0.95, 11.15, bw, 0.34, 1.15), fid);
              LMK.put(matPosClad, box(ef, sm, -0.95, 14.25, bw, 0.34, 1.15), fid);
              /* Balok kepala busur segmental halus pada L2 & L5 */
              LMK.put(matPosClad, box(ef, sm, -0.45, 7.65, bw, 0.52, 0.72), fid);
              LMK.put(matPosClad, box(ef, sm, -0.45, 17.15, bw, 0.62, 0.72), fid);
            }
          }
          /* 3) MAHKOTA FASIA ALUMINIUM PERAK KANTILEVER MELEBAR IKONIK (y = 17.6..22.6 m, 5 tingkat melebar ke luar 1.00 -> 1.088!) */
          LMK.put(matPosSoff,  ext([scaleOct(1.018)], 17.55, 18.05), fid);
          LMK.put(matPosCrown, ext([scaleOct(1.045)], 18.00, 18.75), fid);
          LMK.put(matPosCrown, ext([scaleOct(1.072)], 18.70, 19.65), fid);
          LMK.put(matPosCrown, ext([scaleOct(1.090)], 19.60, 21.85), fid);
          LMK.put(matPosCrown, ext([scaleOct(1.078)], 21.80, 22.45), fid);
          /* Dek atap datar tenggelam + ruang mesin tengah & antena komunikasi */
          LMK.put(matPosSoff,  ext([scaleOct(0.96)], 21.1, 21.45), fid);
          LMK.put(matPosClad,  cyl(octCx, octCz, 21.4, 2.8, 12.5, 12.2, 8), fid);
          LMK.put(spireM,      cyl(octCx + 5, octCz - 4, 24.1, 6.5, 0.09, 0.04, 6), fid);
          /* 4) KANOPI PINTU MASUK SELATAN (sisi e7: [803,-1699.5]->[835,-1692] menghadap Jl. Lapangan Banteng Utara) + "GEDUNG POS IBUKOTA"! */
          const frontE = octEdges.reduce((best, e) => (!best || (e.a[1] + e.b[1]) > (best.a[1] + best.b[1])) ? e : best, null);
          if (frontE) {
            const mx = (frontE.a[0] + frontE.b[0]) * 0.5, mz = (frontE.a[1] + frontE.b[1]) * 0.5;
            let nx = frontE.n[0], nz = frontE.n[1];
            if ((mx - octCx) * nx + (mz - octCz) * nz < 0) { nx = -nx; nz = -nz; }
            const fCan = frame(mx, mz, Math.atan2(frontE.b[1] - frontE.a[1], frontE.b[0] - frontE.a[0]));
            const outS = (fCan.v[0] * nx + fCan.v[1] * nz) >= 0 ? 1 : -1;
            /* Tangga granit seremonial + kanopi kantilever berplafon gelap dengan lampu tanam + lis perak tebal */
            for (let st = 0; st < 4; st++) LMK.put(stoneLM, box(fCan, 0, outS * (1.2 + st * 0.55), -0.2, 16.5 + st * 0.6, 0.95 - st * 0.2, 0.62), fid);
            LMK.put(matPosSoff,  box(fCan, 0, outS * 2.85, 4.45, 19.6, 0.35, 5.4), fid);
            LMK.put(matPosClad,  box(fCan, 0, outS * 2.85, 4.78, 20.2, 1.05, 5.7), fid);
            for (const du of [-6.0, -2.0, 2.0, 6.0]) LMK.put(lampLM, box(fCan, du, outS * 3.2, 4.38, 1.1, 0.08, 1.1), fid);
            /* Tulisan 3D logam ikonik "GEDUNG POS IBUKOTA" persis di bibir kanopi depan (kpb_1_174264624.jpg!) */
            const matPosTitle = mkGlowSignMat(1024, 144, 'gedungPosIbukota', (c, w, h) => {
              c.clearRect(0, 0, w, h);
              c.fillStyle = '#242930'; c.font = '900 72px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
              c.fillText('GEDUNG POS IBUKOTA', w / 2 + 3, h / 2 + 3);
              c.fillStyle = '#f4f6f8';
              c.fillText('GEDUNG POS IBUKOTA', w / 2, h / 2);
              c.fillStyle = '#eb5e1a'; c.fillRect(w * 0.44, h * 0.84, w * 0.12, 8);
            }, 0.42);
            const [txS, tzS] = fCan.P(0, outS * 5.82);
            placeFreeSign(txS, 5.32, tzS, 14.8, 2.05, Math.atan2(nx, nz), matPosTitle);
          }
          /* 5) PATUNG PERUNGGU "PAK POS & SEPEDA" (kpb_3_13387238.jpg!) di taman depan barat-daya (796, -1694 -> +7.4 m bebas jalan!):
                Umpak granit abu-abu + plakat perunggu + figur Pak Pos bertopi memegang surat + sepeda ontel perunggu! */
          { const px = 796.0, pz = -1694.0, fPk = frame(px, pz, 0.35);
            LMK.put(stoneLM,     box(fPk, 0, 0, -0.3, 2.8, 0.55, 2.6), fid);
            LMK.put(matPosCrown, box(fPk, 0, 0, 0.25, 2.2, 2.45, 2.0), fid);
            LMK.put(matPosBronz, box(fPk, 0, 1.04, 0.85, 0.95, 0.85, 0.08), fid); // plakat dedikasi
            /* Figur Pak Pos perunggu berdiri di kanan umpak (y = 2.7..5.3 m) */
            const [mxP, mzP] = fPk.P(0.42, 0.08);
            LMK.put(matPosBronz, cyl(mxP - 0.14, mzP, 2.7, 1.05, 0.14, 0.12, 8), fid);
            LMK.put(matPosBronz, cyl(mxP + 0.14, mzP, 2.7, 1.05, 0.14, 0.12, 8), fid);
            LMK.put(matPosBronz, cyl(mxP, mzP, 3.72, 0.98, 0.22, 0.28, 10), fid);
            LMK.put(matPosBronz, new THREE.SphereGeometry(0.22, 10, 8).translate(mxP, 4.92, mzP), fid);
            LMK.put(matPosBronz, cyl(mxP, mzP, 5.06, 0.16, 0.26, 0.22, 10), fid); // topi pet Pak Pos
            /* Sepeda ontel perunggu (2 roda torus + rangka + setang) tepat di kiri Pak Pos! */
            for (const wx of [-0.95, -0.08]) {
              const [rxW, rzW] = fPk.P(wx, -0.05);
              LMK.put(matPosBronz, new THREE.TorusGeometry(0.42, 0.045, 6, 16).rotateY(fPk.ry).translate(rxW, 3.12, rzW), fid);
            }
            LMK.put(matPosBronz, box(fPk, -0.52, -0.05, 3.35, 0.95, 0.08, 0.08), fid); // rangka atas sepeda
            LMK.put(matPosBronz, box(fPk, -0.08, -0.05, 3.12, 0.08, 0.95, 0.08), fid); // garpu & setang
            LMK.put(matPosBronz, box(fPk, -0.08, -0.05, 4.02, 0.10, 0.08, 0.56), fid); // stang sepeda
            for (const [dx, dz] of [[-2.4, -1.2], [2.4, -1.4], [-2.2, 1.8], [2.6, 1.6]]) {
              const [sx, sz] = fPk.P(dx, dz);
              window.__EXTRA_SHRUBS.push([sx, 0.06, sz, dx * 0.9, 1.25, 1.0, 1.25, 0.23, 0.51, 0.16]);
            }
          }
          /* 6) PYLON TOTEM RESMI "POS IND · KANTOR POS BESAR JAKARTA 10000" (802, -1674 -> +6.7 m bebas jalan!) */
          { const txP = 802.0, tzP = -1674.0, fTot = frame(txP, tzP, 0.22);
            LMK.put(matPosOrg,  box(fTot, 0, 0, -0.3, 2.8, 6.4, 0.72), fid);
            LMK.put(matPosClad, box(fTot, 0, 0, -0.3, 3.1, 0.65, 1.05), fid);
            const matPosIndTot = mkGlowSignMat(256, 512, 'posIndTotem', (c, w, h) => {
              c.fillStyle = '#eb5e1a'; c.fillRect(0, 0, w, h);
              c.fillStyle = '#ffffff'; c.fillRect(14, 14, w - 28, h * 0.42);
              /* Siluet burung merpati oranye Pos Indonesia */
              c.fillStyle = '#eb5e1a';
              c.beginPath(); c.moveTo(w * 0.22, h * 0.22); c.quadraticCurveTo(w * 0.52, h * 0.08, w * 0.80, h * 0.18);
              c.quadraticCurveTo(w * 0.56, h * 0.26, w * 0.72, h * 0.34); c.quadraticCurveTo(w * 0.44, h * 0.32, w * 0.22, h * 0.22); c.fill();
              c.fillStyle = '#1d2d5c'; c.font = '900 44px sans-serif'; c.textAlign = 'center';
              c.fillText('POS IND', w / 2, h * 0.40);
              c.fillStyle = '#ffffff'; c.font = 'bold 26px sans-serif';
              c.fillText('KANTOR POS', w / 2, h * 0.60);
              c.fillText('BESAR', w / 2, h * 0.70);
              c.fillStyle = '#ffe299'; c.font = '900 30px sans-serif';
              c.fillText('JAKARTA', w / 2, h * 0.82);
              c.fillText('10000', w / 2, h * 0.91);
            }, 0.55);
            for (const sd of [-1, 1]) {
              placeFreeSign(txP + sd * fTot.v[0] * 0.40, 3.15, tzP + sd * fTot.v[1] * 0.40, 2.55, 5.4, Math.atan2(sd * fTot.v[0], sd * fTot.v[1]), matPosIndTot);
            }
          }
          if (fid >= 0) Object.assign(FT[fid], { top: 26, hTxt: '22,5 m (5 lantai oktagonal)', hSrc: 'Gedung Pos Ibukota / Kantor Pos Besar Jakarta 10000: bangunan oktagonal bermahkota fasia perak kantilever, jendela busur segmental, kanopi GEDUNG POS IBUKOTA, pylon POS IND, & Patung Pak Pos bersepeda.' });
        });

        /* 4) RAGUSA ES ITALIA 1932 & DERET KOLONIAL JL. VETERAN I (w493611541 — 1:1 foto ragusa_1.jpg!):
              Rumah toko Batavia 2 lantai krem-hangat menghadap timur (+v) ke Jl. Veteran I:
              - Bay hero Ragusa No. 10 (sisi selatan): KERAMIK DINDING BIRU MUDA (#9ac6df), PINTU & KUSEN KAYU BIRU TUA (#264488),
                KANOPI BETON PUTIH DATAR, PAPAN NAMA MENJOROK PUTIH "Ragusa" (MERAH) / "ES ITALIA" (BIRU),
                trotoar semen merah-bata + 2 gerobak kayu kuliner sate/gado-gado ikonik! */
        addDet('w493611541', ({ r, fid, ring, o }) => {
          const EH = 8.2, RH = 11.4;
          LMK.put(matColCream, ext([ring], -0.4, EH), fid);
          LMK.put(matColTerra, hip(o, o.u0 - 0.5, o.u1 + 0.5, o.v0 - 0.5, o.v1 + 0.5, EH, RH), fid);
          /* Trotoar semen merah-bata sepanjang tepi Jl. Veteran I (+v) */
          const fV = o.W * 0.5;
          LMK.put(matRedSide,  box(o, 0, fV + 1.15, 0.02, o.L, 0.14, 2.3), fid);
          LMK.put(matColWhite, box(o, 0, fV + 1.05, 3.65, o.L + 0.4, 0.28, 2.2), fid); // kanopi beton menerus deret ruko Veteran I
          /* Jendela horizontal kaca gelap lantai 2 sepanjang deret kolonial */
          for (let du = -o.L * 0.42; du <= o.L * 0.42; du += 5.4) {
            LMK.put(matBoroGlass, box(o, du, fV + 0.12, 4.7, 3.8, 2.1, 0.20), fid);
            LMK.put(matColWhite,  box(o, du, fV + 0.20, 4.6, 4.1, 0.18, 0.28), fid);
          }
          /* BAY HERO RAGUSA ES ITALIA NO. 10 (du = -11.5 m tepat di titik GPS Nominatim 268.9, -1548.6!) */
          const rU = -11.5;
          LMK.put(matRagTile,  box(o, rU, fV + 0.16, 0.16, 9.8, 1.55, 0.22), fid); // keramik dinding biru muda setinggi pinggang!
          LMK.put(matRagBlue,  box(o, rU, fV + 0.18, 0.16, 4.2, 3.35, 0.26), fid); // kusen pintu & jendela kayu biru tua!
          LMK.put(matDarkCharc,box(o, rU, fV + 0.24, 0.22, 2.8, 2.95, 0.22), fid); // pintu masuk kedai es krim
          /* Papan nama menjorok ikonik: latar putih, "Ragusa" merah tegas di atas "ES ITALIA" biru serif! */
          const matRagSign = mkGlowSignMat(512, 256, 'ragusaEsItalia', (c, w, h) => {
            c.fillStyle = '#f5f3ee'; c.fillRect(0, 0, w, h);
            c.strokeStyle = '#c8c4bc'; c.lineWidth = 6; c.strokeRect(4, 4, w - 8, h - 8);
            c.fillStyle = '#c82a24'; c.font = 'bold italic 108px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillText('Ragusa', w / 2, h * 0.38);
            c.fillStyle = '#244b8f'; c.font = '900 58px Georgia,serif';
            c.fillText('ES ITALIA', w / 2, h * 0.78);
          }, 0.55);
          const [rsX, rsZ] = o.P(rU, fV + 1.65);
          LMK.put(matColWhite, box(o, rU, fV + 1.55, 3.85, 5.2, 2.55, 0.34), fid);
          placeFreeSign(rsX + o.v[0] * 0.18, 5.12, rsZ + o.v[1] * 0.18, 5.0, 2.45, Math.atan2(o.v[0], o.v[1]), matRagSign);
          /* 2 Gerobak kuliner kayu ikonik di trotoar depan Ragusa (sate & gado-gado persis ragusa_1.jpg!) */
          for (const gOff of [-3.2, 3.4]) {
            LMK.put(matColTeak, box(o, rU + gOff, fV + 1.45, 0.20, 1.45, 1.25, 0.85), fid);
            LMK.put(matColWhite, box(o, rU + gOff, fV + 1.45, 1.45, 1.55, 0.18, 0.95), fid);
          }
          if (fid >= 0) Object.assign(FT[fid], { top: RH + 2, hTxt: '11,4 m (Heritage 1932)', hSrc: 'Ragusa Es Italia (Jl. Veteran I No. 10, 1932): fasad kolonial krem, keramik biru muda, pintu biru tua, papan ikonik Ragusa ES ITALIA, & gerobak trotoar.' });
        });

        /* 5) PASTORAN & MUSEUM KATEDRAL (w155112795, panel surya persis foto 3!) + KOMPLEKS 7 GEDUNG SANTA URSULA (1:1 foto 3 & ursula_1.jpg!) */
        addDet('w155112795', ({ r, fid, ring, o }) => {
          const EH = 8.4, RH = 12.6;
          LMK.put(stoneLM,     ext([ring], -0.4, 0.9), fid);
          LMK.put(matColWhite, ext([ring], 0.85, EH), fid);
          LMK.put(matColTeak,  hip(o, o.u0 - 0.6, o.u1 + 0.6, o.v0 - 0.6, o.v1 + 0.6, EH, RH), fid);
          /* Deret panel surya biru-gelap di lereng atap Pastoran Katedral (persis terlihat di foto udara 3!) */
          for (const sv of [-0.24, 0.24]) {
            LMK.put(matSolarPV, box(o, 0, sv * o.W, EH + 1.85, o.L * 0.56, 0.22, o.W * 0.28), fid);
          }
          for (const e of edges(ring, 8)) {
            const nW = Math.max(2, Math.floor(e.l / 3.8));
            for (let i = 1; i < nW; i++) LMK.put(matColTeak, box(e.fr, e.l * i / nW, -0.14, 2.2, 1.45, 3.8, 0.18), fid);
          }
        });
        /* 7 Gedung Kompleks Santa Ursula Jakarta: dinding putih kolonial + kusen HIJAU MINT (#3b7a5d) + atap genteng TERAKOTA ORANYE CERAH (#c85226)! */
        for (const uId of ['w155112799', 'w501941727', 'w155242923', 'w501941686', 'w155112796', 'w501941706', 'w501941712']) {
          addDet(uId, ({ r, fid, ring, o }) => {
            const isChapel = (uId === 'w501941727');
            const isMain = (uId === 'w501941686');
            const EH = isChapel ? 9.6 : isMain ? 9.2 : 8.0;
            const RH = EH + (isChapel ? 5.2 : 3.8);
            LMK.put(stoneLM,     ext([ring], -0.4, 0.75), fid);
            LMK.put(matColWhite, ext([ring], 0.7, EH), fid);
            if (isChapel) {
              const gCh = gable(o, o.u0, o.u1, o.W * 0.5, EH, RH, 0.5);
              LMK.put(matColTerra, gCh.roof, fid); LMK.put(matColWhite, gCh.ends, fid);
              for (const e of edges(ring, 8)) {
                const nW = Math.max(3, Math.floor(e.l / 4.2));
                for (let i = 1; i < nW; i++) ORN.gothicArch(e.fr, e.l * i / nW, -0.14, 2.2, 1.45, 4.8, fid);
              }
            } else {
              LMK.put(matColTerra, hip(o, o.u0 - 0.5, o.u1 + 0.5, o.v0 - 0.5, o.v1 + 0.5, EH, RH), fid);
              for (const e of edges(ring, 9)) {
                const nW = Math.min(18, Math.max(2, Math.floor(e.l / 4.5)));
                for (let i = 1; i < nW; i++) {
                  LMK.put(matColMint, box(e.fr, e.l * i / nW, -0.14, 1.8, 1.6, 2.4, 0.16), fid);
                  LMK.put(matColMint, box(e.fr, e.l * i / nW, -0.14, 5.2, 1.6, 2.4, 0.16), fid);
                }
              }
            }
            if (isMain) {
              /* Papan nama hijau tua legendaris "SMP - SMA SANTA URSULA" (persis foto ursula_1.jpg, di 672, -1648 -> +39.8 m bebas jalan!) */
              const matUrsSign = mkGlowSignMat(512, 192, 'santaUrsulaSign', (c, w, h) => {
                c.fillStyle = '#1b4a32'; c.fillRect(0, 0, w, h);
                c.strokeStyle = '#d4c48a'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16);
                c.fillStyle = '#e8e4d4'; c.font = 'bold 26px sans-serif'; c.textAlign = 'center';
                c.fillText('YAYASAN SATYA BHAKTI', w / 2, h * 0.28);
                c.fillStyle = '#ffffff'; c.font = '900 38px Georgia,serif';
                c.fillText('SMP - SMA SANTA URSULA', w / 2, h * 0.62);
                c.fillStyle = '#c8d6cc'; c.font = '600 18px sans-serif';
                c.fillText('JL. POS NO. 2 · JAKARTA PUSAT', w / 2, h * 0.85);
              }, 0.35);
              const fU = frame(672, -1648, 0.45);
              for (const du of [-4.2, 4.2]) LMK.put(spireM, cyl(...fU.P(du, 0), -0.3, 4.2, 0.12, 0.12, 6), fid);
              LMK.put(matColMint, box(fU, 0, 0, 2.2, 10.6, 3.8, 0.28), fid);
              placeFreeSign(672 + fU.v[0] * 0.18, 4.1, -1648 + fU.v[1] * 0.18, 10.2, 3.6, Math.atan2(fU.v[0], fU.v[1]), matUrsSign);
            }
          });
        }

        /* 6) STASIUN LAYANG KRL JUANDA (326.6, -1870.0, tepat di atas rel layang y = 9 m, tangent -1.628 rad -> 100% bebas kereta & jalan!):
              Concourse bawah (0..7.4 m) + peron kembar samping (v = ±4.0..±8.4 m, y = 10.1 m) bergaris kuning taktil +
              kanopi lengkung putih-oranye KAI Commuter (16.5..19.5 m) + skybridge menuju Halte TransJakarta Juanda + papan "STASIUN JUANDA"! */
        {
          const fJ = frame(326.6, -1870.0, -1.628), jL = 106;
          /* Concourse bawah di antara tiang viaduk (y = -0.5..7.4 m) + lobi kaca penumpang */
          LMK.put(matColWhite,  box(fJ, 0, 0, -0.5, jL * 0.52, 7.8, 16.5), -1);
          LMK.put(matBoroGlass, box(fJ, 0, 0, 0.8, jL * 0.46, 5.4, 17.0), -1);
          LMK.put(matKaiOrange, box(fJ, 0, 0, 6.6, jL * 0.54, 0.95, 17.4), -1);
          /* Peron kembar di luar ruang bebas KRL (±4.0..±8.4 m -> nol tabrakan kereta pada ±2.1±1.55 m!) */
          for (const sd of [-1, 1]) {
            LMK.put(matColWhite, box(fJ, 0, sd * 6.2, 7.4, jL, 2.75, 4.4), -1);
            LMK.put(matKaiOrange, box(fJ, 0, sd * 4.22, 10.14, jL - 2, 0.06, 0.42), -1); // garis kuning-oranye tepi peron
            LMK.put(matColWhite, box(fJ, 0, sd * 8.35, 10.15, jL, 1.35, 0.24), -1); // pagar pengaman luar
            for (let du = -jL * 0.45; du <= jL * 0.45; du += 12) {
              LMK.put(matColWhite, cyl(...fJ.P(du, sd * 6.6), 10.15, 7.2, 0.28, 0.24, 8), -1);
              LMK.put(matColWhite, cyl(...fJ.P(du, sd * 6.6), -0.5, 8.0, 0.55, 0.48, 8), -1);
            }
          }
          /* Kanopi atap melengkung putih-perak + pita aksen oranye KAI Commuter + papan nama "STASIUN JUANDA" */
          for (const [dv, dy, tilt] of [[-5.6, 17.4, -0.18], [0, 18.6, 0], [5.6, 17.4, 0.18]]) {
            const gR = new THREE.BoxGeometry(jL + 4, 0.42, 6.8).rotateX(tilt).rotateY(fJ.ry);
            const [rx, rz] = fJ.P(0, dv); gR.translate(rx, dy, rz);
            LMK.put(dv === 0 ? matSolarPV : matColWhite, gR, -1);
          }
          for (const sd of [-1, 1]) LMK.put(matKaiOrange, box(fJ, 0, sd * 9.0, 16.5, jL + 4, 0.72, 0.35), -1);
          const matJuandaSign = mkGlowSignMat(512, 128, 'stasiunJuandaSign', (c, w, h) => {
            c.fillStyle = '#1d3566'; c.fillRect(0, 0, w, h);
            c.fillStyle = '#e8641b'; c.fillRect(0, h - 18, w, 18);
            c.fillStyle = '#ffffff'; c.font = '900 46px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillText('STASIUN JUANDA', w / 2, h * 0.44);
          }, 0.58);
          for (const sd of [-1, 1]) {
            const [sx, sz] = fJ.P(0, sd * 9.35);
            placeFreeSign(sx, 16.85, sz, 15.0, 3.6, Math.atan2(sd * fJ.v[0], sd * fJ.v[1]), matJuandaSign);
          }
        }

        /* 7) GEDUNG DJUANDA II (w122152064, 70 m Kemenkeu — 1:1 foto dhanapala_0.jpg!) & GEDUNG DHANAPALA (w485453685) */
        { const dj = REC.p.find(p => p.id === 'w122152064');
          if (dj) {
            LMSKIP.add('w122152064');
            const ring = orient(dj.r.map(pts2))[0], o = obbOf(ring), H = 70;
            const djC = centroid(ring), djIn = ring.map(([x, z]) => [djC[0] + (x - djC[0]) * 0.985, djC[1] + (z - djC[1]) * 0.985]);
            LMK.put(matBoroGlass, ext([djIn], -0.6, H - 1.5), -1);
            /* Grid beton neoklasik-modernis putih rapat bertingkat + relung busur klasik di lantai puncak (persis foto dhanapala_0.jpg!) */
            for (let y = 0; y <= H - 8; y += 3.8) LMK.put(matColWhite, ext([ring], y, y + 1.05), -1);
            LMK.put(matColWhite, ext([ring], H - 9.2, H - 7.8), -1);
            LMK.put(matColWhite, ext([ring], H - 1.6, H + 0.8), -1);
            for (const e of edges(ring, 12)) {
              const nP = Math.max(4, Math.round(e.l / 5.4));
              for (let i = 0; i <= nP; i++) LMK.put(matColWhite, box(e.fr, e.l * i / nP, -0.35, -0.5, 1.35, H + 0.8, 1.15), -1);
            }
            LMK.put(matColWhite, box(o, 0, 0, H + 0.8, o.L * 0.48, 3.8, o.W * 0.42), -1);
          }
        }
        addDet('w485453685', ({ r, fid, ring, o }) => {
          const EH = 13.5, RH = 18.8;
          LMK.put(stoneLM,     ext([ring], -0.5, 1.5), fid);
          LMK.put(matColWhite, ext([ring], 1.4, EH), fid);
          LMK.put(matColTerra, hip(o, o.u0 - 0.6, o.u1 + 0.6, o.v0 - 0.6, o.v1 + 0.6, EH, RH), fid);
          for (const e of edges(ring, 10)) {
            const nC = Math.max(3, Math.round(e.l / 5.2));
            for (let i = 0; i <= nC; i++) LMK.put(matColWhite, box(e.fr, e.l * i / nC, -0.4, 1.4, 1.05, EH - 1.2, 0.95), fid);
          }
          const matDhanSign = mkGlowSignMat(512, 128, 'dhanapalaSign', (c, w, h) => {
            c.fillStyle = '#1e2c48'; c.fillRect(0, 0, w, h);
            c.fillStyle = '#e8c872'; c.font = 'bold 42px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillText('GEDUNG DHANAPALA', w / 2, h / 2);
          }, 0.45);
          const [dx, dz] = o.P(0, -o.W * 0.5 - 0.85);
          placeFreeSign(dx, EH - 1.4, dz, 11.5, 2.8, Math.atan2(-o.v[0], -o.v[1]), matDhanSign);
        });

        /* 8) ELEMEN PELENGKAP & PAPAN MONUMEN RESMI KAWASAN (1:1 foto banteng_0.jpg & silaturahmi_0.jpg):
              - Monumen tipografi 3D "Jakarta / kota kolaborasi" di gerbang barat Lapangan Banteng (725, -1470 -> +23.1 m bebas jalan!)
              - Papan nama resmi "MASJID ISTIQLAL", "GEREJA KATEDRAL JAKARTA", "TEROWONGAN SILATURAHMI", & "GEDUNG A.A. MARAMIS" */
        {
          /* Monumen "Jakarta kota kolaborasi" + bollard taman Lapangan Banteng (banteng_0.jpg!) */
          const fJK = frame(725, -1470, 0);
          LMK.put(matAndesite, box(fJK, 0, 0, -0.2, 2.8, 1.45, 16.5), -1); // plinth granit hitam bertingkat
          LMK.put(matAndesite, box(fJK, 0, 0, -0.2, 3.6, 0.65, 19.5), -1);
          for (let k = -4; k <= 4; k++) LMK.put(matAndesite, cyl(717.5, -1470 + k * 2.4, 0, 0.95, 0.14, 0.14, 8), -1);
          const matJktCollab = mkGlowSignMat(768, 224, 'jktKolabSign', (c, w, h) => {
            c.clearRect(0, 0, w, h);
            c.fillStyle = '#ffffff'; c.font = '900 118px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillText('Jakarta', w / 2, h * 0.42);
            c.fillStyle = '#181a1d'; c.fillRect(w * 0.18, h * 0.72, w * 0.64, h * 0.24);
            c.fillStyle = '#e8ecf2'; c.font = '600 34px sans-serif';
            c.fillText('kota kolaborasi', w / 2, h * 0.84);
          }, 0.48);
          placeFreeSign(723.4, 3.05, -1470, 15.2, 4.4, -Math.PI / 2, matJktCollab);
          /* Semak botani bergoyang angin di kiri-kanan promenade barat Lapangan Banteng */
          for (let dx = 735; dx <= 785; dx += 9.5) {
            for (const dz of [-1461.5, -1478.5]) window.__EXTRA_SHRUBS.push([dx, 0.06, dz, dx * 0.37, 1.35, 1.1, 1.35, 0.23, 0.51, 0.16]);
          }
          /* Papan Monumen Resmi: MASJID ISTIQLAL (Plaza Timur), GEREJA KATEDRAL JAKARTA, & GEDUNG A.A. MARAMIS */
          /* Masjid Istiqlal plaque di tepi Plaza Al-Fattah Timur (522, -1507) */
          LMK.put(matColWhite, box(frame(522, -1507, -0.4), 0, 0, -0.2, 9.6, 2.8, 0.8), -1);
          placeFreeSign(522.4, 1.65, -1506.4, 9.2, 2.1, 0.4, mkCivicPlaque('isqPlaque', 'MASJID ISTIQLAL', 'JAKARTA · INDONESIA', '#1f3a2e', '#f4e2a8'));
          /* Gereja Katedral Jakarta plaque di gerbang barat Plaza Katedral (586.5, -1580) */
          LMK.put(matAndesite, box(frame(586.5, -1580, 1.1), 0, 0, -0.2, 8.8, 2.6, 0.75), -1);
          placeFreeSign(585.8, 1.55, -1579.7, 8.4, 1.9, -1.1, mkCivicPlaque('katPlaque', 'GEREJA KATEDRAL', 'ST. MARIA DIANGKAT KE SURGA · 1901', '#2c2824', '#f2e8d2'));
          /* Gedung A.A. Maramis plaque di sisi barat menghadap Lapangan Banteng Timur (1004, -1599) */
          LMK.put(matColWhite, box(frame(1004, -1599, 1.12), 0, 0, -0.2, 10.2, 2.8, 0.8), -1);
          placeFreeSign(1003.2, 1.65, -1598.6, 9.8, 2.2, -Math.PI / 2, mkCivicPlaque('maramisPlaque', 'GEDUNG A.A. MARAMIS', 'PALEIS VAN WELTEVREDEN · 1809', '#242a34', '#f2dfa2'));
        }

        /* =========================================================================
           KORIDOR MEDAN MERDEKA BARAT:
           1) KEMENTERIAN PERTAHANAN REPUBLIK INDONESIA (r7237601 Gedung Jenderal Soedirman,
              w28715651 Gedung A. Yani 70 m, w292272609 S. Parman, w492953280 Urip Sumoharjo,
              w292272621 Bhinneka Tunggal Ika + Helipad Lapangan Bela Negara + Patung Bung Karno Berkuda + Emblem Resmi!)
           2) MUSEUM NASIONAL INDONESIA (r9123397: Gedung A "Gedung Gajah" 1862 + Gedung B "Gedung Arca" 2007 +
              Jembatan Kaca + Amfiteater Setengah Lingkaran + Kolam Air Mancur Salib & Patung Gajah 1871 + 2 Meriam + Taman Arca!)
           ========================================================================= */
        {
          const matKhWhite  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xf2f1ed, roughness: 0.42, metalness: 0.03 }), 'khWht', { scale: 0.34, wetK: 0.16 });
          const matKhBlack  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.56, metalness: 0.12 }), 'khBlk', { scale: 0.36, wetK: 0.20 });
          const matKhAsph   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2c2e32, roughness: 0.78, metalness: 0.04 }), 'khAsp', { scale: 0.44, wetK: 0.28 });
          const matKhBronze = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x463624, roughness: 0.34, metalness: 0.78 }), 'khBrz', { scale: 0.38, wetK: 0.18 });
          const matKhMaroon = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x7c1416, roughness: 0.48, metalness: 0.08 }), 'khMrn', { scale: 0.36, wetK: 0.18 });
          const matMnSlate  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x474c52, roughness: 0.66, metalness: 0.10 }), 'mnSlt', { scale: 0.48, wetK: 0.24 });
          const matMnShut   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4e555e, roughness: 0.58, metalness: 0.08 }), 'mnSht', { scale: 0.42, wetK: 0.20 });
          const matMnTrav   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd3c7b2, roughness: 0.58, metalness: 0.04 }), 'mnTrv', { scale: 0.36, wetK: 0.20 });
          const matMnRedFl  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xba201c, roughness: 0.54, metalness: 0.04 }), 'mnRFl', { scale: 0.38, wetK: 0.18 });
          const matMnGlass  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1c3a4c, roughness: 0.07, metalness: 0.16, ...w1PO }), 'mnGls', { floorH: 3.6, bayW: 2.2, envBoost: 1.75, nightLit: 1.25 });

          /* Helper gambar lambang resmi Kementerian Pertahanan RI (kh2_129316355.jpg: medali merah marun + rantai emas + Garuda emas!) */
          const matKemhanSeal = mkGlowSignMat(512, 512, 'kemhanSealLogo', (c, w, h) => {
            c.clearRect(0, 0, w, h);
            const cx = w / 2, cy = h / 2, R = w * 0.44;
            c.fillStyle = '#8b1114'; c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.fill();
            c.strokeStyle = '#d4a638'; c.lineWidth = 14; c.stroke();
            /* Cincin rantai emas di dalam medali */
            c.strokeStyle = '#e6c05a'; c.lineWidth = 5; c.setLineDash([12, 6]);
            c.beginPath(); c.arc(cx, cy, R * 0.72, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
            /* Siluet Garuda Pancasila emas di pusat */
            c.fillStyle = '#f0c648';
            c.beginPath(); c.moveTo(cx, cy - 82); c.lineTo(cx + 22, cy - 52); c.lineTo(cx + 95, cy - 68);
            c.lineTo(cx + 76, cy + 28); c.lineTo(cx + 38, cy + 68); c.lineTo(cx, cy + 92);
            c.lineTo(cx - 38, cy + 68); c.lineTo(cx - 76, cy + 28); c.lineTo(cx - 95, cy - 68); c.lineTo(cx - 22, cy - 52); c.closePath(); c.fill();
            c.fillStyle = '#a81c1c'; c.fillRect(cx - 24, cy - 22, 48, 52);
            c.fillStyle = '#f8e6a0'; c.font = 'bold 28px sans-serif'; c.textAlign = 'center';
            c.fillText('KEMHAN RI', cx, cy + R * 0.87);
          }, 0.50);

          /* 1A) GEDUNG JENDERAL SOEDIRMAN — KEMENTERIAN PERTAHANAN RI (r7237601 — 1:1 foto kh1_36687535.jpg!):
                 Art Deco Nieuwe Bouwen putih murni berplint hitam, 3 garis kecepatan horizontal L2, mahkota tengah bertingkat +
                 papan hitam besar "KEMENTERIAN PERTAHANAN / REPUBLIK INDONESIA" + Garuda Pancasila + Merah-Putih,
                 kanopi hitam "JENDERAL SOEDIRMAN", Lapangan Bela Negara ber-helipad H oranye-putih, & Patung Bung Karno Berkuda! */
          { const kh = REC.b.find(b => b.id === 'r7237601');
            if (kh) {
              const fid = BID.get(kh.id), rings = orient(kh.r.map(pts2)), outer = rings[0], holes = rings.slice(1);
              /* Plint hitam khas Kemhan (-0.5..1.35 m) + badan putih 2 lantai (1.35..8.8 m) + lis overstek putih kantilever */
              LMK.put(matKhBlack, ext([outer, ...holes], -0.5, 1.35), fid);
              LMK.put(matKhWhite, ext([outer, ...holes], 1.35, 8.85), fid);
              /* Sabuk overstek putih lantai 2 (4.35..4.85 m) & atap lebar (8.45..9.25 m) + deret jendela & 3 garis Deco horizontal! */
              for (const e of edges(outer, 6)) {
                const ef = e.fr, nW = Math.max(2, Math.floor(e.l / 5.2));
                LMK.put(matKhWhite, box(ef, e.l / 2, -0.55, 4.35, e.l + 1.2, 0.45, 1.35), fid);
                LMK.put(matKhWhite, box(ef, e.l / 2, -0.72, 8.45, e.l + 1.5, 0.72, 1.65), fid);
                for (let i = 0; i < nW; i++) {
                  const s = e.l * (i + 0.5) / nW;
                  LMK.put(matMnGlass, box(ef, s, -0.15, 1.55, 3.2, 2.55, 0.22), fid); // jendela lebar L1
                  LMK.put(matMnGlass, box(ef, s, -0.15, 5.25, 3.4, 2.65, 0.22), fid); // jendela vertikal L2
                  for (const dm of [-1.1, 0, 1.1]) LMK.put(matKhWhite, box(ef, s + dm, -0.28, 5.25, 0.22, 2.65, 0.20), fid);
                }
                /* 3 garis kecepatan Art Deco horizontal di sepanjang dinding L2 (persis foto kh1_36687535.jpg!) */
                for (const yL of [5.85, 6.55, 7.25]) LMK.put(matKhWhite, box(ef, e.l / 2, -0.34, yL, e.l + 0.3, 0.14, 0.26), fid);
              }
              /* Mahkota Blok Tengah Bertingkat 3 Lantai (pusat timur [-588, -719], y = 8.8..15.0 m) + Papan Hitam + Garuda + Merah-Putih! */
              const fCr = frame(-587.5, -719.0, 0);
              LMK.put(matKhWhite, box(fCr, 0, 0, 8.8, 22.0, 5.6, 28.0), fid);
              LMK.put(matKhWhite, box(fCr, 0, 0, 14.3, 23.2, 0.75, 29.2), fid);
              for (const dz of [-4.5, -2.2, 0, 2.2, 4.5]) LMK.put(matKhWhite, box(fCr, 11.1, dz, 4.8, 0.65, 9.6, 0.75), fid); // pilaster Deco tengah
              /* Papan Hitam Monumental "KEMENTERIAN PERTAHANAN / REPUBLIK INDONESIA" menghadap Timur (+X ke Monas) */
              LMK.put(matKhBlack, box(fCr, 11.45, 0, 9.2, 0.75, 4.6, 17.6), fid);
              const matKhBoard = mkGlowSignMat(1024, 256, 'kemhanMainBoard', (c, w, h) => {
                c.fillStyle = '#181b1f'; c.fillRect(0, 0, w, h);
                c.fillStyle = '#ffffff'; c.font = '900 58px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
                c.fillText('KEMENTERIAN PERTAHANAN', w / 2, h * 0.34);
                c.font = '800 52px sans-serif';
                c.fillText('REPUBLIK INDONESIA', w / 2, h * 0.70);
              }, 0.55);
              placeFreeSign(-575.6, 11.5, -719.0, 17.0, 4.2, Math.PI / 2, matKhBoard);
              /* Garuda Pancasila Perunggu di puncak papan + tiang bendera Merah-Putih (persis kh1_36687535.jpg!) */
              ORN.garuda(fCr, 11.6, 0, 15.6, 1.35, fid);
              LMK.put(spireM,     cyl(-576.8, -719.0, 15.0, 14.5, 0.11, 0.05, 8), fid);
              LMK.put(matMnRedFl, box(frame(-576.8, -719.0, 0.25), 1.4, 0, 28.4, 2.6, 0.82, 0.08), fid);
              LMK.put(matKhWhite, box(frame(-576.8, -719.0, 0.25), 1.4, 0, 27.58, 2.6, 0.82, 0.08), fid);
              /* Kanopi Porte-Cochère Hitam bertuliskan "JENDERAL SOEDIRMAN" (persis foto kh1_36687535.jpg!) */
              LMK.put(matKhBlack, box(fCr, 14.8, 0, 4.15, 7.2, 1.05, 16.4), fid);
              LMK.put(matKhWhite, box(fCr, 14.8, 0, 5.18, 7.5, 0.24, 16.8), fid);
              LMK.put(matKhWhite, box(fCr, 14.8, 0, 3.98, 7.5, 0.18, 16.8), fid);
              for (const dz of [-7.4, 7.4]) LMK.put(matKhWhite, box(fCr, 17.8, dz, -0.3, 0.95, 4.4, 0.95), fid);
              const matSoedSign = mkGlowSignMat(768, 96, 'jendSoedirmanCanopy', (c, w, h) => {
                c.fillStyle = '#181a1d'; c.fillRect(0, 0, w, h);
                c.fillStyle = '#e8ecf0'; c.font = 'bold 46px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
                c.fillText('JENDERAL SOEDIRMAN', w / 2, h / 2);
              }, 0.45);
              placeFreeSign(-569.0, 4.65, -719.0, 13.5, 0.95, Math.PI / 2, matSoedSign);
              /* Halaman Dalam Courtyard Kemhan (r1): rumput hijau terawat + jalan setapak + semak botani */
              for (const hl of holes) {
                LMK.put(w1Green, ext([hl.slice().reverse()], 0.04, 0.22), fid);
                const [hx, hz] = centroid(hl);
                for (const [dx, dz] of [[-8, -12], [8, -12], [-8, 12], [8, 12]]) window.__EXTRA_SHRUBS.push([hx + dx, 0.22, hz + dz, dx * 0.7, 1.3, 1.05, 1.3, 0.22, 0.50, 0.16]);
              }
              /* LAPANGAN BELA NEGARA: Aspal gelap seremonial + Kanstin Hitam-Putih + HELIPAD H ORANYE-PUTIH (-556, -718 -> +17.5 m bebas jalan!) */
              LMK.put(matKhAsph, box(frame(-558.5, -714.0, 0), 0, 0, 0.02, 29.0, 0.14, 62.0), fid);
              for (let cz = -742; cz <= -686; cz += 2.2) {
                LMK.put((Math.round(cz) & 1) ? matKhWhite : matKhBlack, box(frame(-572.5, cz, 0), 0, 0, 0.12, 0.45, 0.24, 1.1), fid);
              }
              const matKhHeli = mkGlowSignMat(512, 512, 'kemhanHelipad', (c, w, h) => {
                c.clearRect(0, 0, w, h);
                const cx = w / 2, cy = h / 2;
                c.fillStyle = '#c83a28'; c.beginPath(); c.arc(cx, cy, 240, 0, Math.PI * 2); c.fill();
                c.fillStyle = '#eb9224'; c.beginPath(); c.arc(cx, cy, 206, 0, Math.PI * 2); c.fill();
                c.strokeStyle = '#ffffff'; c.lineWidth = 22; c.beginPath(); c.arc(cx, cy, 178, 0, Math.PI * 2); c.stroke();
                c.fillStyle = '#ffffff';
                c.fillRect(cx - 82, cy - 106, 36, 212); c.fillRect(cx + 46, cy - 106, 36, 212); c.fillRect(cx - 82, cy - 18, 164, 36);
              }, 0.12);
              { const gH = new THREE.PlaneGeometry(15.5, 15.5).rotateX(-Math.PI / 2).translate(-556.0, 0.20, -718.0);
                const mH = new THREE.Mesh(gH, matKhHeli); mH.receiveShadow = true; scene.add(mH); }
              /* PATUNG BUNG KARNO MENUNGGANG KUDA (Dunadi, 2021) di Lapangan Bela Negara (-556, -696 -> +17.8 m bebas jalan!):
                 Umpak granit bertingkat + plakat emas + kuda perunggu gagah (ORN.horse) + figur Bung Karno berpeci menghadap Timur ke Monas! */
              { const sx = -556.0, sz = -696.0, fBk = frame(sx, sz, 0);
                LMK.put(matKhBlack,  box(fBk, 0, 0, 0.04, 8.2, 0.55, 6.4), fid);
                LMK.put(matMnTrav,   box(fBk, 0, 0, 0.58, 6.4, 0.72, 4.6), fid);
                LMK.put(matKhWhite,  box(fBk, 0, 0, 1.30, 4.6, 2.85, 2.9), fid);
                LMK.put(goldM,       box(fBk, 2.34, 0, 2.25, 0.08, 1.15, 1.65), fid);
                /* Kuda perunggu gagah menghadap Timur (+X) + Bung Karno di atas pelana */
                LMK.put(matKhBronze, ORN.horse(1.65, 0.65).rotateY(Math.PI).translate(sx, 4.15, sz), fid);
                LMK.put(matKhBronze, cyl(sx - 0.15, sz, 6.45, 1.55, 0.32, 0.42, 10), fid); // torso Bung Karno
                LMK.put(matKhBronze, new THREE.SphereGeometry(0.30, 10, 8).translate(sx - 0.05, 8.25, sz), fid); // kepala
                LMK.put(matKhBlack,  box(frame(sx - 0.05, sz, 0), 0, 0, 8.42, 0.56, 0.24, 0.34), fid); // peci hitam ikonik Bung Karno!
                for (const [dx, dz] of [[-4.8, -3.8], [4.8, -3.8], [-4.8, 3.8], [4.8, 3.8]]) {
                  window.__EXTRA_SHRUBS.push([sx + dx, 0.14, sz + dz, dx * 0.9, 1.35, 1.1, 1.35, 0.23, 0.50, 0.16]);
                }
              }
              /* GERBANG SEREMONIAL KEMHAN RI menghadap Jl. Medan Merdeka Barat (-546, -718 & -546, -692) + Emblem Resmi Merah-Emas! */
              for (const gz of [-732, -708, -686]) {
                LMK.put(matKhWhite, box(frame(-545.5, gz, 0), 0, 0, -0.3, 1.65, 4.4, 1.65), fid);
                LMK.put(matKhMaroon, box(frame(-545.5, gz, 0), 0, 0, 3.85, 1.85, 0.48, 1.85), fid);
                LMK.put(goldM, new THREE.SphereGeometry(0.36, 10, 8).translate(-545.5, 4.65, gz), fid);
              }
              /* Medali lambang resmi Kementerian Pertahanan RI + papan nama di gerbang depan (-545.5, -718) */
              LMK.put(matKhMaroon, box(frame(-545.5, -719.5, 0), 0, 0, -0.2, 1.0, 3.2, 12.6), fid);
              placeFreeSign(-544.92, 1.75, -719.5, 2.8, 2.8, Math.PI / 2, matKemhanSeal);
              placeFreeSign(-544.92, 1.75, -714.2, 7.6, 2.1, Math.PI / 2, matKhBoard);
              if (fid >= 0) Object.assign(FT[fid], { top: 28, hTxt: '15,5 m (Gedung Jenderal Soedirman)', hSrc: 'Kementerian Pertahanan RI (Jl. Medan Merdeka Barat No. 13–14): Art Deco Nieuwe Bouwen putih, papan KEMENTERIAN PERTAHANAN RI + Garuda, helipad Bela Negara, Patung Bung Karno Berkuda, & emblem merah-emas Kemhan.' });
            }
          }

          /* 1B) GEDUNG JENDERAL A. YANI (w28715651, 70 m — Menara Utama 16 Lantai Kemhan RI) + 3 SAYAP KOMPLEKS KEMHAN */
          addDet('w28715651', ({ r, fid, ring, o, scaleR }) => {
            const H = 70.0;
            LMK.put(matKhBlack, ext([ring], -0.6, 2.2), fid);
            LMK.put(matMnGlass, ext([scaleR(ring, 0.985)], 2.2, H - 2.0), fid);
            for (let y = 5.5; y <= H - 4; y += 3.9) LMK.put(matKhWhite, ext([ring], y, y + 1.05), fid);
            LMK.put(matKhWhite, ext([ring], H - 3.6, H + 0.8), fid);
            LMK.put(matKhMaroon, ext([scaleR(ring, 1.008)], H - 1.2, H - 0.2), fid); // pita marun Kemhan di mahkota!
            for (const e of edges(ring, 12)) {
              const nP = Math.max(4, Math.round(e.l / 5.5));
              for (let i = 0; i <= nP; i++) LMK.put(matKhWhite, box(e.fr, e.l * i / nP, -0.35, -0.4, 1.35, H + 0.8, 1.15), fid);
            }
            LMK.put(matKhWhite, box(o, 0, 0, H + 0.8, o.L * 0.45, 4.2, o.W * 0.45), fid);
            LMK.put(spireM,     cyl(o.cx, o.cz, H + 5.0, 14.0, 0.16, 0.05, 8), fid);
            /* Emblem resmi Kemhan RI raksasa di muka timur & utara mahkota Menara A. Yani menghadap Monas! */
            const eastE = edges(ring, 10).sort((a, b) => (b.a[0] + b.b[0]) - (a.a[0] + a.b[0]))[0];
            if (eastE) placeSignOnEdge(eastE, o.cx, o.cz, H - 6.5, 9.5, 9.5, matKemhanSeal, 1.05);
          });
          for (const [kId, kH] of [['w292272609', 14.0], ['w492953280', 11.5], ['w292272621', 18.0]]) {
            addDet(kId, ({ r, fid, ring, o, scaleR }) => {
              LMK.put(matKhBlack, ext([ring], -0.5, 1.25), fid);
              LMK.put(matMnGlass, ext([scaleR(ring, 0.985)], 1.25, kH - 1.2), fid);
              for (let y = 4.2; y <= kH - 1.5; y += 3.6) LMK.put(matKhWhite, ext([ring], y, y + 0.95), fid);
              LMK.put(matKhWhite, ext([ring], kH - 1.4, kH + 0.6), fid);
              for (const e of edges(ring, 10)) {
                const nP = Math.max(3, Math.round(e.l / 5.2));
                for (let i = 0; i <= nP; i++) LMK.put(matKhWhite, box(e.fr, e.l * i / nP, -0.30, 1.2, 0.95, kH - 0.6, 0.85), fid);
              }
            });
          }

          /* 2) MUSEUM NASIONAL INDONESIA — GEDUNG A (GEDUNG GAJAH, 1862) + GEDUNG B (GEDUNG ARCA, 2007)
                (r9123397 — 1:1 foto musnas_a_0.jpg, musnas_a_1.jpg, musnas_b_0.jpg, musnas_b_1.jpg!):
                - Gedung A (selatan z=-828..-764): neoklasik Yunani putih murni, daun jendela krepyak abu-arang, atap perisai slate gelap,
                  portiko 6 kolom Doria berkanelur + pediment ganda + tulisan "M U S E U M" + lambang Museum Nasional,
                  kolonade Doria & Taman Arca di courtyard dalam (r1)
                - Gedung B (utara z=-889..-834): podium putih 6 kolom Doria + pediment ganda, badan utama batu travertine krem 3 lantai
                  berjendela atrium lebar, lantai atik putih jendela 2-3-2
                - Jembatan Kaca penghubung Gedung A <-> B + Amfiteater Setengah Lingkaran berundak panggung terakota (-566, -833)
                - Halaman Depan: Kolam Air Mancur Bentuk Salib + Umpak Borobudur + Patung Gajah Perunggu 1871 + Tiang Merah-Putih (-563, -795),
                  2 Meriam Perunggu Beroda Kolonial (-563, -785 & -563, -804), & Papan "MUSEUM NASIONAL INDONESIA"! */
          { const mn = REC.b.find(b => b.id === 'r9123397');
            if (mn) {
              const fid = BID.get(mn.id), rings = orient(mn.r.map(pts2)), outer = rings[0], holes = rings.slice(1);
              /* A) Fondasi & Badan Dasar Gedung A + B pada poligon OSM penuh (tertanam -0.5..7.6 m) */
              LMK.put(stoneLM,    ext([outer, ...holes], -0.5, 0.95), fid);
              LMK.put(matKhWhite, ext([outer, ...holes], 0.90, 7.85), fid);
              LMK.put(matKhWhite, ext([outer, ...holes], 7.80, 8.65), fid); // kornis klasik keliling
              /* Daun jendela krepyak abu-arang (musnas_a_0.jpg!) di fasad timur menghadap Jl. Medan Merdeka Barat */
              for (const zW of [-771, -776, -781, -809, -814, -819, -844, -849, -873, -878]) {
                LMK.put(matMnShut,  box(frame(-578.0, zW, 0), 0, 0, 2.0, 0.35, 4.4, 2.15), fid);
                LMK.put(matKhWhite, box(frame(-577.7, zW, 0), 0, 0, 6.45, 0.45, 0.32, 2.55), fid);
              }
              /* B) GEDUNG A (GEDUNG GAJAH 1862, selatan z = -827..-764):
                    Atap perisai SLATE ABU-GELAP (#474c52 persis musnas_a_0.jpg!) mengitari courtyard Taman Arca (r1) +
                    Portiko 6 Kolom Doria + Pediment Depan (lambang Museum) + Paviliun Atik + Pediment Atas bertuliskan "M U S E U M"! */
              const fGA = frame(-579.0, -795.5, 0);
              /* Atap perisai slate abu-gelap untuk sayap selatan, utara, & barat Gedung A */
              LMK.put(matMnSlate, hip(frame(-638, -775.5, 0), -58, 58, -11.5, 11.5, 8.55, 12.8), fid); // sayap selatan
              LMK.put(matMnSlate, hip(frame(-638, -815.5, 0), -58, 58, -11.5, 11.5, 8.55, 12.8), fid); // sayap utara A
              LMK.put(matMnSlate, hip(frame(-674, -795.5, 0), -24, 24, -30.5, 30.5, 8.55, 13.0), fid); // sayap barat A
              /* Paviliun Atik Tengah Gedung A (y = 8.4..14.4 m) + Pediment Atas "M U S E U M" */
              LMK.put(matKhWhite, box(fGA, -9.5, 0, 8.4, 22.0, 5.4, 21.5), fid);
              for (const dz of [-7.5, -5.0, -2.5, 0, 2.5, 5.0, 7.5]) LMK.put(matMnShut, box(fGA, 1.55, dz, 9.6, 0.25, 2.4, 1.25), fid);
              ORN.pediment(fGA, -18.0, 1.8, 0, 13.8, 22.0, fid, { entH: 1.0, pH: 4.0, medallion: false, roofMat: matMnSlate });
              const matMusWord = mkGlowSignMat(512, 112, 'musnasPedimentTxt', (c, w, h) => {
                c.clearRect(0, 0, w, h);
                c.fillStyle = '#2a2e33'; c.font = 'bold 64px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
                c.fillText('M U S E U M', w / 2, h / 2);
              }, 0.16);
              placeFreeSign(-576.9, 15.65, -795.5, 9.2, 2.0, Math.PI / 2, matMusWord);
              /* Portiko Hexastyle 6 Kolom Doria Berkanelur + Plafon Kayu Jati + Pediment Depan (persis musnas_a_0.jpg!) */
              LMK.put(stoneLM,    box(fGA, 3.8, 0, -0.3, 8.8, 1.15, 23.6), fid);
              for (let st = 0; st < 4; st++) LMK.put(stoneLM, box(fGA, 8.2 + st * 0.5, 0, -0.2, 0.52, 1.0 - st * 0.22, 20.5), fid);
              LMK.put(matColTeak, box(fGA, 3.6, 0, 8.15, 8.2, 0.25, 22.2), fid);
              for (let k = 0; k < 6; k++) {
                const dv = -9.5 + k * 3.8, [qx, qz] = fGA.P(7.2, dv);
                ORN.col(qx, qz, 1.15, 7.1, 0.44, 'doric', fid, matKhWhite, fGA.ry);
              }
              ORN.pediment(fGA, -0.5, 8.2, 0, 8.25, 23.2, fid, { entH: 1.15, pH: 3.6, medallion: true, roofMat: matMnSlate });
              /* Taman Arca Courtyard Dalam (r1, [-648..-613, -803.5..-787.5]): kolonade Doria keliling + 6 arca batu kuno! */
              for (const hl of holes) {
                const hr = hl.slice().reverse(), inn = insetRing(hr, 2.4);
                LMK.put(stoneLM, ext([hr], 0.04, 0.26), fid);
                if (inn) {
                  for (let k = 0; k < inn.length; k++) {
                    const a = inn[k], b = inn[(k + 1) % inn.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
                    for (let u = 1.5; u < l - 0.5; u += 3.5) {
                      const cxI = a[0] + (b[0] - a[0]) * u / l, czI = a[1] + (b[1] - a[1]) * u / l;
                      ORN.col(cxI, czI, 0.26, 5.4, 0.30, 'doric', fid, matKhWhite, 0);
                    }
                  }
                }
                const [tcx, tcz] = centroid(hr);
                for (const [dx, dz] of [[-10, -3], [0, -3], [10, -3], [-10, 3], [0, 3], [10, 3]]) {
                  LMK.put(stoneLM, cyl(tcx + dx, tcz + dz, 0.26, 1.05, 0.65, 0.55, 8), fid);
                  LMK.put(matMnTrav, cyl(tcx + dx, tcz + dz, 1.30, 1.45, 0.42, 0.28, 8), fid); // arca batu candi
                }
              }

              /* C) GEDUNG B (GEDUNG ARCA 2007, utara z = -888..-836 — 1:1 foto musnas_b_0.jpg & musnas_b_1.jpg!):
                    Podium neoklasik putih + 6 kolom Doria + pediment ganda, badan utama batu TRAVERTINE KREM 3 lantai berjendela atrium lebar,
                    & lantai atik putih berjendela tinggi 2-3-2! */
              const fGB = frame(-644.0, -861.5, 0);
              LMK.put(matMnTrav,  box(fGB, 0, 0, 7.8, 114.0, 11.4, 46.0), fid); // badan travertine krem monumental!
              LMK.put(matKhWhite, box(fGB, 0, 0, 19.2, 108.0, 5.4, 42.5), fid); // lantai atik putih (y = 19.2..24.6 m)!
              LMK.put(matKhWhite, box(fGB, 0, 0, 24.5, 110.5, 0.95, 44.5), fid); // kornis puncak
              /* Jendela atrium panoramik gelap lebar di atas portiko Gedung B (musnas_b_1.jpg!) */
              LMK.put(matMnGlass, box(fGB, 57.15, 0, 12.6, 0.45, 4.4, 24.5), fid);
              for (let dz = -10.5; dz <= 10.5; dz += 3.0) LMK.put(matKhWhite, box(fGB, 57.4, dz, 12.6, 0.22, 4.4, 0.22), fid);
              /* Jendela vertikal atik 2-3-2 putih-gelap di muka timur Gedung B (persis musnas_b_1.jpg!) */
              for (const dz of [-15.5, -13.0, -3.2, 0, 3.2, 13.0, 15.5]) {
                LMK.put(matMnGlass, box(fGB, 54.15, dz, 19.8, 0.35, 4.2, 1.55), fid);
              }
              /* Portiko 6 Kolom Doria + Pediment Ganda Gedung B menghadap Timur */
              const fGBP = frame(-576.0, -861.5, 0);
              LMK.put(stoneLM,    box(fGBP, 3.0, 0, -0.3, 7.6, 1.15, 21.0), fid);
              for (let k = 0; k < 6; k++) {
                const dv = -8.2 + k * 3.28, [qx, qz] = fGBP.P(5.8, dv);
                ORN.col(qx, qz, 1.15, 6.2, 0.38, 'doric', fid, matKhWhite, 0);
              }
              ORN.pediment(fGBP, -0.4, 6.6, 0, 7.35, 20.4, fid, { entH: 0.95, pH: 3.1, medallion: false, roofMat: matColTerra });
              LMK.put(matKhWhite, box(fGBP, -4.5, 0, 7.8, 8.5, 4.2, 16.5), fid);
              ORN.pediment(fGBP, -8.5, 0.2, 0, 12.0, 17.2, fid, { entH: 0.85, pH: 3.0, medallion: false, roofMat: matMnSlate });

              /* D) JEMBATAN KACA PENGHUBUNG GEDUNG A <-> B + AMFITEATER SETENGAH LINGKARAN BERUNDAK (musnas_b_0.jpg!): */
              LMK.put(matMnGlass, box(frame(-581.0, -832.5, 0), 0, 0, 2.6, 9.5, 4.1, 14.5), fid);
              LMK.put(matKhWhite, box(frame(-581.0, -832.5, 0), 0, 0, 2.2, 10.2, 0.42, 15.2), fid);
              LMK.put(matKhWhite, box(frame(-581.0, -832.5, 0), 0, 0, 6.7, 10.6, 0.45, 15.6), fid);
              /* Amfiteater setengah lingkaran panggung terakota di (-566, -833 -> +11.6 m bebas jalan!) */
              { const ax = -566.0, az = -833.0;
                LMK.put(matColTerra, cyl(ax, az, 0.04, 0.14, 4.8, 4.8, 24), fid);
                for (let st = 0; st < 5; st++) {
                  const rIn = 5.2 + st * 1.15, rOut = rIn + 1.2, hS = 0.24 + st * 0.26;
                  const sh = new THREE.Shape();
                  for (let k = 0; k <= 16; k++) { const a = -Math.PI * 0.48 + Math.PI * 0.96 * (k / 16); const px = Math.cos(a) * rOut, py = Math.sin(a) * rOut; k ? sh.lineTo(px, py) : sh.moveTo(px, py); }
                  for (let k = 16; k >= 0; k--) { const a = -Math.PI * 0.48 + Math.PI * 0.96 * (k / 16); sh.lineTo(Math.cos(a) * rIn, Math.sin(a) * rIn); }
                  sh.closePath();
                  LMK.put(stoneLM, new THREE.ExtrudeGeometry(sh, { depth: hS, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(ax, 0.04, az), fid);
                }
              }

              /* E) HALAMAN DEPAN HERO: KOLAM AIR MANCUR SALIB + UMPAK BOROBUDUR + PATUNG GAJAH PERUNGGU 1871 +
                    2 MERIAM PERUNGGU BERODA + TIANG MERAH-PUTIH + PAPAN "MUSEUM NASIONAL INDONESIA" (1:1 musnas_a_0/1.jpg!): */
              LMK.put(stoneLM, box(frame(-563.5, -795.5, 0), 0, 0, 0.02, 26.0, 0.14, 52.0), fid);
              { const ex = -563.0, ez = -795.5, V2 = (a, b) => new THREE.Vector2(a, b), V3 = (a, b, c) => new THREE.Vector3(a, b, c);
                /* Kolam air mancur bentuk salib berundak batu andesit (tanpa kotak salib saling timpa) + air biru-hijau di atas alas batu + 8 semburan air putih! */
                LMK.put(matKhAsph,  box(frame(ex, ez, 0), 0, 0, 0.14, 9.2, 0.32, 13.6), fid);
                LMK.put(matKhAsph,  box(frame(ex - 5.45, ez, 0), 0, 0, 0.14, 1.7, 0.32, 8.2), fid);
                LMK.put(matKhAsph,  box(frame(ex + 5.45, ez, 0), 0, 0, 0.14, 1.7, 0.32, 8.2), fid);
                LMK.put(matBoroPool,box(frame(ex, ez, 0), 0, 0, 0.46, 8.2, 0.09, 12.4), fid);
                LMK.put(matBoroPool,box(frame(ex - 4.9, ez, 0), 0, 0, 0.46, 1.6, 0.09, 7.2), fid);
                LMK.put(matBoroPool,box(frame(ex + 4.9, ez, 0), 0, 0, 0.46, 1.6, 0.09, 7.2), fid);
                for (const [jx, jz] of [[-3.8,-3.5],[3.8,-3.5],[-3.8,3.5],[3.8,3.5],[0,-5.0],[0,5.0],[-4.6,0],[4.6,0]]) {
                  LMK.put(matKhWhite, cyl(ex + jx, ez + jz, 0.52, 0.95, 0.16, 0.05, 6), fid);
                }
                /* Umpak marmer putih ukir Borobudur bertingkat + Patung Gajah Perunggu hadiah Raja Chulalongkorn 1871 menghadap Timur (+X)! */
                LMK.put(matKhWhite, new THREE.LatheGeometry([V2(0.01,0),V2(2.4,0),V2(2.4,0.4),V2(1.9,0.6),V2(1.7,2.4),V2(2.3,2.8),V2(2.3,3.3),V2(1.85,3.45),V2(0.01,3.45)], 4, Math.PI / 4).scale(1.15, 1, 0.92).translate(ex, 0.35, ez), fid);
                const Yg = 3.78;
                const el = (r0, a, b, c, sx, sy, sz) => LMK.put(matKhBronze, new THREE.SphereGeometry(r0, 14, 10).scale(sx, sy, sz).translate(ex + a, Yg + b, ez + c), fid);
                const tb = (pts, rr) => LMK.put(matKhBronze, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([a, b, c]) => V3(ex + a, Yg + b, ez + c))), 12, rr, 8), fid);
                el(1.0, 0, 1.55, 0, 1.45, 0.95, 0.85); el(0.55, 1.35, 2.05, 0, 1.0, 1.0, 0.9);
                for (const sd of [-1, 1]) { el(0.5, 1.15, 2.05, sd * 0.55, 0.25, 1.1, 0.95); tb([[1.75, 1.75, sd * 0.25], [2.05, 1.55, sd * 0.32], [2.2, 1.4, sd * 0.3]], 0.07); }
                tb([[1.8, 1.9, 0], [2.15, 1.3, 0], [2.2, 0.7, 0], [2.0, 0.35, 0]], 0.15); tb([[-1.4, 1.8, 0], [-1.55, 1.3, 0], [-1.5, 0.95, 0]], 0.05);
                for (const [lx, lz] of [[0.9, 0.42], [0.9, -0.42], [-0.85, 0.42], [-0.85, -0.42]]) LMK.put(matKhBronze, new THREE.LatheGeometry([V2(0.32, 0), V2(0.3, 0.6), V2(0.27, 1.2), V2(0.3, 1.25), V2(0, 1.25)], 12).translate(ex + lx, Yg, ez + lz), fid);
                /* Tiang Bendera Merah-Putih tepat di belakang Patung Gajah (persis musnas_a_0.jpg!) */
                LMK.put(spireM,     cyl(ex - 4.8, ez, 0.14, 15.5, 0.10, 0.05, 8), fid);
                LMK.put(matMnRedFl, box(frame(ex - 4.8, ez, 0.2), 1.3, 0, 14.6, 2.4, 0.76, 0.07), fid);
                LMK.put(matKhWhite, box(frame(ex - 4.8, ez, 0.2), 1.3, 0, 13.84, 2.4, 0.76, 0.07), fid);
                /* 2 Meriam Perunggu Kolonial Beroda di kiri (-563, -785) & kanan (-563, -804) kolam gajah (persis musnas_a_1.jpg!) */
                for (const czC of [-785.0, -804.0]) {
                  LMK.put(stoneLM,     box(frame(-563.0, czC, 0), 0, 0, 0.14, 3.2, 0.42, 2.0), fid);
                  LMK.put(matKhBronze, new THREE.CylinderGeometry(0.16, 0.26, 2.6, 12).rotateZ(-Math.PI / 2 + 0.14).translate(-562.8, 1.38, czC), fid);
                  for (const sd of [-0.62, 0.62]) LMK.put(matKhBronze, new THREE.TorusGeometry(0.58, 0.065, 6, 16).translate(-563.0, 1.14, czC + sd), fid);
                }
                /* Lampu taman klasik + deret pot & semak botani bergoyang angin di tepi pelataran Museum Nasional */
                for (const dz of [-14, -8.5, 8.5, 14]) {
                  LMK.put(matKhBlack, cyl(ex + 6.5, ez + dz, 0.14, 3.6, 0.09, 0.05, 6), fid);
                  LMK.put(lampLM, new THREE.SphereGeometry(0.24, 8, 6).translate(ex + 6.5, 3.85, ez + dz), fid);
                  window.__EXTRA_SHRUBS.push([ex + 4.8, 0.14, ez + dz, dz * 0.7, 1.25, 1.0, 1.25, 0.23, 0.51, 0.16]);
                }
              }
              /* Papan Monumen Resmi "MUSEUM NASIONAL INDONESIA" menghadap Jl. Medan Merdeka Barat (-546, -795 & -546, -862) */
              const matMusSign = mkGlowSignMat(768, 160, 'musnasFrontSign', (c, w, h) => {
                c.fillStyle = '#22262b'; c.fillRect(0, 0, w, h);
                c.strokeStyle = '#d4af5a'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16);
                c.fillStyle = '#f6f2e8'; c.font = 'bold 44px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
                c.fillText('MUSEUM NASIONAL', w / 2, h * 0.40);
                c.fillStyle = '#e6c674'; c.font = '700 28px Georgia,serif';
                c.fillText('I N D O N E S I A · GEDUNG GAJAH', w / 2, h * 0.76);
              }, 0.48);
              LMK.put(stoneLM, box(frame(-546.0, -795.5, 0), 0, 0, -0.2, 1.1, 2.8, 11.4), fid);
              placeFreeSign(-545.38, 1.65, -795.5, 10.6, 2.2, Math.PI / 2, matMusSign);
              LMK.put(stoneLM, box(frame(-546.0, -861.5, 0), 0, 0, -0.2, 1.1, 2.6, 9.6), fid);
              placeFreeSign(-545.38, 1.55, -861.5, 9.0, 1.9, Math.PI / 2, mkCivicPlaque('musnasArcaSign', 'GEDUNG ARCA', 'MUSEUM NASIONAL INDONESIA', '#22262b', '#f2dfa2'));
              if (fid >= 0) Object.assign(FT[fid], { top: 28, hTxt: '24,5 m (Gedung Gajah 1862 & Gedung Arca 2007)', hSrc: 'Museum Nasional Indonesia: neoklasik putih 6 kolom Doria & pediment ganda MUSEUM, Gedung Arca travertine 4 lantai, jembatan kaca & amfiteater, kolam air mancur salib + Patung Gajah 1871 + 2 meriam kolonial.' });
            }
          }
        }
      }
}
