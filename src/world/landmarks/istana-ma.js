import * as THREE from 'three';
import { put3DText } from './text-3d.js';

export function initIstanaMA(ctx) {
  const {
    BID, FT, LK, LMK, LMSKIP, ORN, REC, areaR, centroid, goldM, hoverable, lampLM, monasMarble, monasPlazaMat, orient, patch, pts2, rep, roofLM, spireM, stallLM, stoneLM, tileM, waterMat, winIstana, winKat, woodLM
  } = ctx;
  const { frame, obbOf, box, cyl, ext, tris, quad, rect, gable, hip, edges, dedupe } = LK;
  /* ===== ISTANA MERDEKA (1873–1879, J.B. Drossaers) + SELURUH KOMPLEKS ISTANA KEPRESIDENAN JAKARTA:
     1) Istana Merdeka: Palladian / Indies Empire putih, kolong ventilasi granit, fasad 2 lapis berpilaster & kornis dentil,
        6 kolom Korintia berkanelur + pediment Garuda Pancasila 24K + tangga marmer 8 undakan berkarpet merah kenegaraan + lampu klasik,
        veranda belakang (Veranda Talks) menghadap Halaman Tengah, atap perisai bertingkat bermonitor & dormer + balustrade ber-urn.
     2) Masjid Baiturrahim (R.M. Soedarsono, 1961): serambi lengkung putih, atap limasan terakota, tambur oktagonal, kubah toska beriga 16 + mastaka emas & menara.
     3) Wisma Negara (R.M. Soedarsono, 1962): modern tropis 6 lantai dengan pelat peneduh horizontal, brise-soleil & pergola atap.
     4) Istana Negara (1796): Indies Empire putih penuh, 14 saka Korintia ke Jl. Veteran + serambi selatan ke Halaman Tengah.
     5) Seluruh Paviliun / Kantor Presiden / Posko Paspampres / Gedung Setneg Sayap Timur: kolonial neoklasik putih beratap terakota.
     6) Pelataran Upacara 17 Agustus, Pelataran Tiang Bendera oktagonal, 2 air mancur kolonial + parterre depan, & bundaran air mancur Halaman Tengah. ===== */
  const ist = REC.b.find(r => r.n === 'Istana Merdeka');
  if (ist) { const fid = BID.get(ist.id), ring = orient(ist.r.map(pts2))[0], fr = obbOf(ring);
    const toUV = ([x, z]) => [(x - fr.cx) * fr.u[0] + (z - fr.cz) * fr.u[1], (x - fr.cx) * fr.v[0] + (z - fr.cz) * fr.v[1]];
    const uv = ring.map(toUV), front = Math.sign(fr.u[1]) || 1;
    const UVs = uv.map(([du, dv]) => [du * front, dv * front]), maxU = Math.max(...UVs.map(p => p[0])), minU = Math.min(...UVs.map(p => p[0]));
    const fu = frame(fr.cx, fr.cz, front > 0 ? fr.a : fr.a + Math.PI); // fu: +u = selatan (muka Monas)
    const porchU0 = maxU - 8.8, wallU = porchU0 + 0.6;
    const body = dedupe(UVs.map(([du, dv]) => fu.P(Math.min(du, wallU), dv)));
    const PL0 = 2.0, EAVE = 13.0;
    /* podium granit bertingkat + kisi kolong Palladian */
    LMK.put(stoneLM, ext([ring], 0, PL0), fid);
    LMK.put(monasMarble, ext([body], PL0, EAVE), fid);
    for (const e of edges(body, 2.5)) {
      const n = Math.max(1, Math.floor((e.l - 1.4) / 3.6)), sp = e.l / n, ef = e.fr;
      for (let i = 0; i < n; i++) { const s = (i + 0.5) * sp;
        /* lantai utama: pintu/jendela krepyak tinggi ber-bovenlicht + kisi kolong granit */
        ORN.krepyakWin(ef, s, -0.07, PL0 + 1.35, 1.55, 5.1, fid, winIstana, monasMarble);
        LMK.put(spireM, box(ef, s, -0.08, 0.52, 1.05, 0.72, 0.14), fid); // kisi kolong bawah podium
        if (i) {
          LMK.put(monasMarble, box(ef, s - sp / 2, -0.18, PL0, 0.68, EAVE - PL0 - 0.85, 0.36), fid); // pilaster berkanelur
          LMK.put(monasMarble, box(ef, s - sp / 2, -0.24, EAVE - 1.45, 0.88, 0.58, 0.46), fid); // kapital pilaster
          LMK.put(stoneLM, box(ef, s - sp / 2, -0.22, PL0, 0.78, 0.55, 0.42), fid); // umpak pilaster
        }
      }
      /* horizontal belt-course tengah, arkitraf kornis, dentil & lis atap menjorok, serta langkan baluster */
      LMK.put(monasMarble, box(ef, e.l / 2, -0.18, PL0 + 6.95, e.l + 0.45, 0.24, 0.32), fid);
      LMK.put(monasMarble, box(ef, e.l / 2, -0.28, EAVE - 0.96, e.l + 0.75, 0.46, 0.56), fid);
      LMK.put(monasMarble, box(ef, e.l / 2, -0.44, EAVE - 0.5, e.l + 1.15, 0.5, 0.88), fid);
      LMK.put(stoneLM, box(ef, e.l / 2, -0.22, PL0 - 0.06, e.l + 0.55, 0.34, 0.46), fid);
      LMK.put(stoneLM, box(ef, e.l / 2, -0.26, 0.18, e.l + 0.65, 0.36, 0.5), fid);
      ORN.balustrade(ef, 0.3, e.l - 0.3, 0.18, EAVE, 1.12, fid, monasMarble, e.l > 5.5);
    }
    /* atap perisai bertingkat + lentera monitor puncak + dormer kolonial + lis nok emas */
    { const u0 = minU + 12.5, u1 = wallU - 1.2, hwR = 16.5;
      LMK.put(roofLM, hip(fu, u0, u1, -hwR, hwR, EAVE + 0.35, EAVE + 5.6), fid);
      /* monitor clerestory & atap kecil puncak */
      const mu0 = (u0 + u1) * 0.5 - 8.5, mu1 = (u0 + u1) * 0.5 + 8.5;
      LMK.put(monasMarble, box(fu, (mu0 + mu1) / 2, 0, EAVE + 4.3, mu1 - mu0, 1.85, 6.2), fid);
      LMK.put(winIstana, box(fu, (mu0 + mu1) / 2, 0, EAVE + 4.65, mu1 - mu0 + 0.16, 0.95, 6.32), fid);
      LMK.put(roofLM, hip(fu, mu0 - 0.8, mu1 + 0.8, -3.7, 3.7, EAVE + 6.15, EAVE + 7.85), fid);
      LMK.put(goldM, box(fu, (mu0 + mu1) / 2, 0, EAVE + 7.85, 11.5, 0.24, 0.22), fid); // cresting nok emas
      for (const ru of [mu0 + 1.8, mu1 - 1.8]) ORN.urn(...fu.P(ru, 0), EAVE + 7.85, 0.72, fid, goldM);
      /* dormer ventilasi pada lereng timur & barat atap */
      for (const dv of [-1, 1]) for (const du of [(u0 + u1) * 0.5 - 6.5, (u0 + u1) * 0.5 + 6.5]) ORN.dormer(fu, du, dv * 11.5, EAVE + 1.85, dv, fid);
    }
    /* serambi depan Palladian (selatan, menghadap Monas): 6 kolom Korintia agung, pediment Garuda 24K, tangga marmer 8 undakan berkarpet merah kenegaraan */
    { const vs = UVs.filter(p => p[0] > maxU - 3.5).map(p => p[1]), v0 = Math.min(...vs), v1 = Math.max(...vs), vc = (v0 + v1) / 2, W = v1 - v0, u1 = maxU;
      const colH = EAVE - 1.65 - PL0, cu = u1 - 0.95;
      /* lantai marmer teras serambi & karpet merah kenegaraan */
      LMK.put(monasPlazaMat, box(fu, (wallU + u1) / 2, vc, PL0 - 0.04, u1 - wallU + 0.4, 0.12, W + 0.4), fid);
      LMK.putC(stallLM, box(fu, (wallU + u1) / 2 + 0.3, vc, PL0 + 0.04, u1 - wallU + 0.6, 0.05, 4.4), fid, 0x9e1820);
      for (let k = 0; k < 6; k++) { const dv = v0 + 1.15 + (W - 2.3) * k / 5, [x, z] = fu.P(cu, dv);
        ORN.col(x, z, PL0, colH, 0.55, 'corinthian', fid, monasMarble, fu.ry); }
      /* kolom tepi samping serambi (kedalaman serambi terbuka) */
      for (const sd of [-1, 1]) for (const du of [wallU + (cu - wallU) * 0.5]) { const [x, z] = fu.P(du, vc + sd * (W / 2 - 1.15)); ORN.col(x, z, PL0, colH, 0.5, 'corinthian', fid, monasMarble, fu.ry); }
      ORN.pediment(fu, wallU, u1 + 0.25, vc, PL0 + colH, W + 0.4, fid, { entH: 1.55, pH: W * 0.155, garuda: true, roofMat: roofLM });
      /* pintu agung istana + jendela lengkung fanlight + bingkai berkolom + 2 jendela pendamping */
      LMK.put(woodLM, box(fu, wallU + 0.05, vc, PL0, 0.16, 5.6, 3.2), fid);
      LMK.put(winIstana, box(fu, wallU + 0.07, vc, PL0 + 5.6, 0.14, 1.45, 3.2), fid);
      LMK.put(monasMarble, box(fu, wallU + 0.18, vc, PL0 + 7.05, 0.38, 0.34, 3.9), fid);
      for (const sd of [-1, 1]) { const [px, pz] = fu.P(wallU + 0.22, vc + sd * 2.15); ORN.col(px, pz, PL0, 7.05, 0.24, 'ionic', fid, monasMarble, fu.ry); }
      /* tangga marmer seremonial 8 undakan + karpet merah turun ke pelataran + pipi tangga marmer ber-urn & lampu dua-bola */
      const stW = W - 3.6;
      for (let k = 0; k < 8; k++) {
        const yStep = PL0 - k * (PL0 / 8), uStep = u1 + 0.28 + k * 0.52;
        LMK.put(k % 2 === 0 ? monasMarble : stoneLM, box(fu, uStep, vc, 0, 0.54, yStep, stW), fid);
        LMK.putC(stallLM, box(fu, uStep + 0.02, vc, yStep - 0.02, 0.56, 0.06, 4.4), fid, 0xa81b24);
      }
      for (const sd of [-1, 1]) {
        const sv = vc + sd * (stW / 2 + 0.55);
        LMK.put(monasMarble, box(fu, u1 + 2.35, sv, 0, 4.7, PL0 + 0.45, 0.85), fid);
        ORN.urn(...fu.P(u1 + 0.65, sv), PL0 + 0.45, 0.58, fid, monasMarble);
        const [lx, lz] = fu.P(u1 + 4.2, sv);
        LMK.put(spireM, cyl(lx, lz, PL0 + 0.45, 1.9, 0.13, 0.075, 8), fid);
        LMK.put(spireM, box(fu, u1 + 4.2, sv, PL0 + 2.15, 0.09, 0.09, 1.05), fid);
        for (const ds of [-0.46, 0.46]) { const [gx, gz] = fu.P(u1 + 4.2, sv + ds);
          LMK.put(lampLM, new THREE.SphereGeometry(0.24, 10, 8).translate(gx, PL0 + 2.36, gz), fid);
          LMK.put(goldM, new THREE.ConeGeometry(0.27, 0.2, 8).translate(gx, PL0 + 2.6, gz), fid); }
      }
    }
    /* veranda belakang Istana Merdeka (Veranda Talks, menghadap utara ke Halaman Tengah & Istana Negara): 6 kolom + tangga marmer + teras */
    { const bu = minU, bw = 20, bDp = 5.6, colH = EAVE - 2.0 - PL0;
      const bf = frame(...fu.P(bu, 0), fu.a + Math.PI); // +u mengarah ke utara (keluar menuju Halaman Tengah)
      LMK.put(stoneLM, box(bf, bDp / 2, 0, 0, bDp, PL0, bw + 1.2), fid);
      LMK.put(monasPlazaMat, box(bf, bDp / 2, 0, PL0 - 0.04, bDp - 0.2, 0.12, bw + 0.6), fid);
      for (let k = 0; k < 6; k++) { const dv = -bw / 2 + 1.2 + (bw - 2.4) * k / 5; const [x, z] = bf.P(bDp - 0.75, dv);
        ORN.col(x, z, PL0, colH, 0.44, 'ionic', fid, monasMarble, bf.ry); }
      LMK.put(monasMarble, box(bf, bDp / 2, 0, PL0 + colH, bDp + 0.4, 1.25, bw + 1.4), fid);
      const bfEdge = frame(...bf.P(bDp - 0.2, 0), bf.a + Math.PI / 2);
      ORN.balustrade(bfEdge, -bw / 2, bw / 2, 0, PL0 + colH + 1.25, 1.05, fid, monasMarble, true);
      for (let k = 0; k < 6; k++) LMK.put(monasMarble, box(bf, bDp + 0.3 + k * 0.5, 0, 0, 0.52, PL0 - k * (PL0 / 6), 9.2), fid);
      for (const sd of [-1, 1]) { LMK.put(monasMarble, box(bf, bDp + 1.6, sd * 5.0, 0, 3.2, PL0 + 0.3, 0.65), fid); ORN.urn(...bf.P(bDp + 2.8, sd * 5.0), PL0 + 0.3, 0.5, fid, monasMarble); }
    }
    ist.h = EAVE; ist.hs = 2; Object.assign(FT[fid], { top: EAVE + 9, hTxt: '±18 m (puncak pediment & monitor)', hSrc: 'Indies Empire / Palladian 1873–1879: 6 kolom Korintia, Garuda 24K, karpet merah seremonial, veranda belakang, monitor atap' });
    FT[fid].note = 'Istana Merdeka (Drossaers, 1873–1879), menghadap selatan ke Monas. 6 kolom Korintia berkanelur, Garuda Pancasila 24K, tangga marmer berkarpet merah kenegaraan, Veranda Belakang, atap perisai bermonitor & dormer, serta Pelataran Upacara 17 Agustus.';

    /* ===== PELATARAN UPACARA 17 AGUSTUS, TIANG BENDERA, AIR MANCUR KOLONIAL & HALAMAN TENGAH KOMPLEKS ISTANA ===== */
    { const mx = fr.cx, flagX = mx, flagZ = -1419;
      const plazaRect = (x0, x1, z0, z1, y = 0.16) => {
        const w = x1 - x0, d = z1 - z0, cxP = (x0 + x1) * 0.5, czP = (z0 + z1) * 0.5;
        LMK.put(monasPlazaMat, new THREE.BoxGeometry(w, y + 0.18, d).translate(cxP, (y - 0.18) * 0.5, czP), fid);
      };
      const curbBox = (x, z, w, d, h = 0.26, y = 0.14) => LMK.put(monasMarble, new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), fid);
      const palLamp = (lx, lz, y0 = 0.14) => {
        LMK.put(spireM, cyl(lx, lz, y0, 0.55, 0.24, 0.18, 8), fid);
        LMK.put(spireM, cyl(lx, lz, y0 + 0.55, 3.45, 0.09, 0.065, 6), fid);
        LMK.put(spireM, new THREE.BoxGeometry(0.95, 0.08, 0.08).translate(lx, y0 + 3.88, lz), fid);
        for (const sd of [-0.42, 0.42]) {
          LMK.put(lampLM, new THREE.SphereGeometry(0.21, 8, 6).translate(lx + sd, y0 + 4.08, lz), fid);
          LMK.put(goldM, new THREE.ConeGeometry(0.24, 0.16, 8).translate(lx + sd, y0 + 4.3, lz), fid);
        }
      };
      const palBench = (bx, bz, ry) => {
        LMK.put(woodLM, new THREE.BoxGeometry(2.1, 0.09, 0.58).rotateY(ry).translate(bx, 0.58, bz), fid);
        LMK.put(woodLM, new THREE.BoxGeometry(2.1, 0.36, 0.08).rotateY(ry).translate(bx - Math.sin(ry) * 0.24, 0.86, bz - Math.cos(ry) * 0.24), fid);
        for (const sd of [-0.78, 0.78]) LMK.put(monasMarble, new THREE.BoxGeometry(0.16, 0.44, 0.54).translate(sd, 0.36, 0).rotateY(ry).translate(bx, 0, bz), fid);
      };
      const palFountain = (fx, fz, R = 4.2) => {
        LMK.put(stoneLM, new THREE.CylinderGeometry(R + 0.45, R + 0.58, 0.42, 24).translate(fx, 0.34, fz), fid);
        LMK.put(monasMarble, new THREE.TorusGeometry(R + 0.16, 0.24, 8, 28).rotateX(Math.PI / 2).translate(fx, 0.68, fz), fid);
        LMK.put(waterMat, new THREE.CircleGeometry(R + 0.04, 24).rotateX(-Math.PI / 2).translate(fx, 0.66, fz), fid);
        LMK.put(monasMarble, cyl(fx, fz, 0.45, 1.35, 0.55, 0.32, 12), fid);
        LMK.put(monasMarble, new THREE.CylinderGeometry(1.45, 0.55, 0.32, 16).translate(fx, 1.76, fz), fid);
        LMK.put(monasMarble, cyl(fx, fz, 1.82, 0.85, 0.28, 0.16, 10), fid);
        LMK.put(monasMarble, new THREE.CylinderGeometry(0.72, 0.25, 0.22, 14).translate(fx, 2.66, fz), fid);
        LMK.put(monasMarble, cyl(fx, fz, 2.72, 1.3, 0.08, 0.02, 8), fid); // pancuran air tengah
      };
      /* 1. Teras depan Istana Merdeka + promenade sumbu upacara lurus ke Gerbang Utama (bersambung tanpa tumpang tindih koplanar!) */
      plazaRect(-400, -333, -1456, -1441, 0.145);
      plazaRect(flagX - 4.8, flagX + 4.8, -1441, -1382.5, 0.145);
      /* 2. Pelataran Oktagonal Tiang Bendera 17 Agustus (18×18 m) + mimbar 3 undakan marmer + tiang 18 m */
      LMK.put(monasPlazaMat, new THREE.CylinderGeometry(10.5, 10.8, 0.16, 8).rotateY(Math.PI / 8).translate(flagX, 0.16, flagZ), fid);
      LMK.put(monasMarble, new THREE.CylinderGeometry(3.8, 4.1, 0.26, 8).rotateY(Math.PI / 8).translate(flagX, 0.34, flagZ), fid);
      LMK.put(monasMarble, new THREE.CylinderGeometry(2.6, 2.85, 0.28, 8).rotateY(Math.PI / 8).translate(flagX, 0.6, flagZ), fid);
      LMK.put(monasMarble, new THREE.CylinderGeometry(1.45, 1.65, 0.38, 8).rotateY(Math.PI / 8).translate(flagX, 0.92, flagZ), fid);
      LMK.put(goldM, new THREE.CylinderGeometry(1.52, 1.52, 0.08, 8).rotateY(Math.PI / 8).translate(flagX, 1.12, flagZ), fid);
      LMK.put(monasMarble, cyl(flagX, flagZ, 1.1, 16.8, 0.14, 0.075, 12), fid);
      LMK.put(goldM, new THREE.SphereGeometry(0.28, 12, 8).translate(flagX, 18.08, flagZ), fid);
      /* 3. Dua air mancur kolonial + parterre boxwood + bunga merah-emas mengapit halaman upacara depan */
      for (const sd of [-1, 1]) {
        const fx = flagX + sd * 19.5, fz = -1414;
        palFountain(fx, fz, 3.9);
        /* cincin pagar tanaman boxwood & bedengan bunga tropis */
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, hx = fx + Math.cos(a) * 6.4, hz = fz + Math.sin(a) * 6.4;
          LMK.putC(stallLM, new THREE.BoxGeometry(3.6, 0.68, 1.15).rotateY(-a + Math.PI / 2).translate(hx, 0.42, hz), fid, 0x2f5f28);
          LMK.putC(stallLM, new THREE.BoxGeometry(2.6, 0.44, 0.72).rotateY(-a + Math.PI / 2).translate(fx + Math.cos(a) * 5.2, 0.3, fz + Math.sin(a) * 5.2), fid, k % 2 ? 0xc83a32 : 0xdfa628); }
        /* deret lampu taman kolonial mengapit promenade sumbu upacara */
        for (const lz of [-1436, -1425, -1410, -1396]) palLamp(flagX + sd * 5.5, lz, 0.14);
        palBench(flagX + sd * 6.4, -1419, sd > 0 ? -Math.PI / 2 : Math.PI / 2);
      }
      /* kerb marmer rendah sepanjang promenade depan */
      for (const sd of [-1, 1]) { curbBox(flagX + sd * 4.85, -1434, 0.28, 14, 0.22); curbBox(flagX + sd * 4.85, -1396, 0.28, 22, 0.22); }
      /* 4. Pelataran Marmer Masjid Baiturrahim */
      plazaRect(-462, -416, -1500, -1451, 0.145);
      /* 5. Halaman Tengah (Central Courtyard antara Istana Merdeka & Istana Negara): jalur silang granit + bundaran air mancur agung */
      const htx = -376, htz = -1586;
      plazaRect(htx - 3.2, htx + 3.2, -1649, -1527, 0.145);
      plazaRect(-404, htx - 3.2, htz - 2.8, htz + 2.8, 0.145);
      plazaRect(htx + 3.2, -349, htz - 2.8, htz + 2.8, 0.145);
      LMK.put(monasPlazaMat, new THREE.CylinderGeometry(11.2, 11.5, 0.16, 28).translate(htx, 0.15, htz), fid);
      palFountain(htx, htz, 4.9);
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4;
        palLamp(htx + Math.cos(a) * 9.8, htz + Math.sin(a) * 9.8, 0.15);
        palBench(htx + Math.cos(a) * 7.8, htz + Math.sin(a) * 7.8, -a + Math.PI / 2);
        LMK.putC(stallLM, new THREE.BoxGeometry(5.5, 0.72, 1.25).rotateY(-a + Math.PI / 2).translate(htx + Math.cos(a) * 13.5, 0.44, htz + Math.sin(a) * 13.5), fid, 0x31642a);
      }
      /* 6. Pelataran Depan Istana Negara (menghadap Jl. Veteran) */
      plazaRect(-431, -342, -1782, -1740, 0.145);
    }
  }

  /* ===== MASJID BAITURRAHIM (Kompleks Istana, R.M. Soedarsono 1961): serambi lengkung putih, atap limasan terakota, tambur oktagonal, kubah toska beriga 16 + mastaka emas & menara ===== */
  const bait = REC.b.find(r => r.n === 'Masjid Baiturrahim');
  if (bait) {
    const fid = BID.get(bait.id), ring = orient(bait.r.map(pts2))[0], o = obbOf(ring), [cx, cz] = centroid(ring);
    const domeTealM = patch(new THREE.MeshStandardMaterial({ color: 0x2a7a6d, roughness: 0.34, metalness: 0.28 }), 'baitDome', sh => { hoverable(sh);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
        { vec4 dp = texture2D(uWallPBR, vec2(vWPos.x + vWPos.z, vWPos.y) * 0.55); diffuseColor.rgb *= (0.9 + 0.16 * dp.b) * (1.0 - 0.18 * wetAt(vWPos.xz)); }`);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(0.75, 1.0, 0.88) * uNight * 0.25;'); });
    const PL = 1.0, EAVE = 6.2;
    /* podium batu putih & dinding ruang shalat + pilaster & jendela lengkung islami */
    LMK.put(stoneLM, ext([ring], 0, PL), fid);
    LMK.put(monasMarble, ext([ring], PL, EAVE), fid);
    for (const e of edges(ring, 3.0)) {
      const n = Math.max(1, Math.floor((e.l - 1.2) / 3.4)), sp = e.l / n, ef = e.fr;
      for (let i = 0; i < n; i++) { const s = (i + 0.5) * sp;
        ORN.gothicArch(ef, s, -0.08, PL + 0.9, 1.5, 2.7, fid, { glass: winKat, wall: monasMarble });
        if (i) LMK.put(monasMarble, box(ef, s - sp / 2, -0.18, PL, 0.52, EAVE - PL, 0.34), fid);
      }
      LMK.put(monasMarble, box(ef, e.l / 2, -0.35, EAVE - 0.45, e.l + 0.9, 0.45, 0.72), fid); // lis teritis putih
    }
    /* atap limasan terakota sejati mengikuti 9 sisi poligon asli Masjid Baiturrahim (tanpa persegi melayang & tanpa menabrak menara!) */
    { const offR = (rg, d) => rg.map((p, i) => {
        const a = rg[(i - 1 + rg.length) % rg.length], b = rg[(i + 1) % rg.length];
        const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
        const n1 = [(p[1] - a[1]) / l1, -(p[0] - a[0]) / l1], n2 = [(b[1] - p[1]) / l2, -(b[0] - p[0]) / l2];
        const bx = n1[0] + n2[0], bz = n1[1] + n2[1], bl = Math.hypot(bx, bz) || 1, cs = Math.max(0.45, (bx * n1[0] + bz * n1[1]) / bl);
        return [p[0] + bx / bl * (d / cs), p[1] + bz / bl * (d / cs)];
      });
      const outerR = offR(ring, 0.55), peak = [cx, EAVE + 4.3, cz], pts = [];
      for (let k = 0; k < outerR.length; k++) { const a = outerR[k], b = outerR[(k + 1) % outerR.length]; pts.push([a[0], EAVE - 0.05, a[1]], [b[0], EAVE - 0.05, b[1]], peak); }
      LMK.put(tileM, tris(pts), fid);
      /* plafon putih tipis di bawah teritis agar tepi atap rapi tanpa celah melayang */
      LMK.put(monasMarble, ext([outerR], EAVE - 0.25, EAVE), fid);
    }
    /* tambur oktagonal putih + jendela clerestory melingkar + sabuk kaligrafi emas */
    const dY = EAVE + 3.1, dR = 8.4;
    LMK.put(monasMarble, new THREE.CylinderGeometry(dR, dR + 0.35, 3.2, 8).rotateY(Math.PI / 8).translate(cx, dY + 1.6, cz), fid);
    LMK.put(goldM, new THREE.CylinderGeometry(dR + 0.24, dR + 0.24, 0.38, 8).rotateY(Math.PI / 8).translate(cx, dY + 3.15, cz), fid);
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, ef = frame(cx + Math.cos(a) * dR * 0.94, cz + Math.sin(a) * dR * 0.94, a + Math.PI / 2);
      for (const ds of [-1.5, 0, 1.5]) LMK.put(winKat, box(ef, ds, -0.12, dY + 0.7, 0.85, 1.85, 0.16), fid); }
    /* kubah utama hijau-toska beriga 16 + puncak mastaka bulan-bintang 24K */
    const kY = dY + 3.2, kR = 7.9;
    LMK.put(domeTealM, new THREE.SphereGeometry(kR, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.54).scale(1, 0.92, 1).translate(cx, kY, cz), fid);
    for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, pts = [];
      for (let i = 0; i <= 8; i++) { const ph = (i / 8) * Math.PI * 0.5; pts.push(new THREE.Vector3(cx + Math.cos(a) * Math.sin(ph) * (kR + 0.08), kY + Math.cos(ph) * kR * 0.92, cz + Math.sin(a) * Math.sin(ph) * (kR + 0.08))); }
      LMK.put(monasMarble, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.1, 5), fid); }
    const mTop = kY + kR * 0.92;
    LMK.put(goldM, cyl(cx, cz, mTop - 0.1, 2.8, 0.14, 0.06, 8), fid);
    LMK.put(goldM, new THREE.SphereGeometry(0.45, 10, 8).translate(cx, mTop + 0.85, cz), fid);
    LMK.put(goldM, ORN.crescent(0.85, 0.18).translate(cx, mTop + 2.65, cz), fid);
    /* menara oktagonal putih ramping berdiri bebas di sudut tenggara pelataran marmer masjid (100% di luar atap & bebas dari paviliun belakang!) */
    const [mnx, mnz] = [-421.5, -1457.5];
    LMK.put(monasMarble, new THREE.CylinderGeometry(1.75, 2.0, 2.2, 8).translate(mnx, 1.1, mnz), fid);
    LMK.put(monasMarble, new THREE.CylinderGeometry(1.25, 1.5, 15.5, 8).translate(mnx, 9.95, mnz), fid);
    for (const by of [11.8, 17.6]) { LMK.put(monasMarble, new THREE.CylinderGeometry(1.95, 1.55, 0.9, 8).translate(mnx, by, mnz), fid); LMK.put(goldM, new THREE.CylinderGeometry(2.02, 2.02, 0.16, 8).translate(mnx, by + 0.45, mnz), fid); }
    LMK.put(winKat, new THREE.CylinderGeometry(1.0, 1.0, 2.2, 8).translate(mnx, 19.1, mnz), fid);
    LMK.put(domeTealM, new THREE.SphereGeometry(1.38, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56).scale(1, 1.15, 1).translate(mnx, 20.1, mnz), fid);
    LMK.put(goldM, cyl(mnx, mnz, 21.6, 1.8, 0.07, 0.03, 6), fid);
    FT[fid].top = 24;
  }

  /* ===== WISMA NEGARA (1962, R.M. Soedarsono): modern tropis 6 lantai dengan pelat peneduh horizontal, brise-soleil, kanopi porte-cochere & pergola atap ===== */
  const wis = REC.b.find(r => r.n === 'Wisma Negara');
  if (wis) {
    const fid = BID.get(wis.id), ring = orient(wis.r.map(pts2))[0], o = obbOf(ring), H = 21.5;
    LMK.put(stoneLM, ext([ring], 0, 1.2), fid);
    LMK.put(monasMarble, ext([ring], 1.2, H), fid);
    for (const e of edges(ring, 3.0)) {
      const ef = e.fr, nBay = Math.max(2, Math.floor(e.l / 3.2)), sp = e.l / nBay;
      /* 6 lapis pelat peneduh horizontal (cantilevered tropical sun-breaker slabs) & jendela kaca penuh */
      for (let fl = 0; fl < 6; fl++) { const fy = 1.4 + fl * 3.35;
        LMK.put(monasMarble, box(ef, e.l / 2, -0.52, fy, e.l + 1.1, 0.34, 1.05), fid);
        if (fl < 5) LMK.put(winIstana, box(ef, e.l / 2, -0.08, fy + 0.4, e.l - 1.2, 2.55, 0.18), fid);
      }
      /* sirip vertikal brise-soleil khas arsitektur modern tropis Soekarno */
      for (let i = 0; i <= nBay; i++) LMK.put(monasMarble, box(ef, i * sp, -0.42, 1.2, 0.3, H - 1.2, 0.85), fid);
      LMK.put(monasMarble, box(ef, e.l / 2, -0.8, H - 0.45, e.l + 1.8, 0.55, 1.6), fid); // kanopi atap menjorok
    }
    /* pergola atap & ruang mesin rapi */
    LMK.put(stoneLM, box(o, 0, 0, H, o.L * 0.55, 2.6, o.W * 0.48), fid);
    LMK.put(monasMarble, box(o, 0, 0, H + 2.6, o.L * 0.65, 0.38, o.W * 0.58), fid);
    /* kanopi porte-cochere di sisi timur menghadap halaman istana */
    LMK.put(monasMarble, box(o, o.L / 2 + 2.8, 0, 4.2, 5.6, 0.4, 9.5), fid);
    for (const sd of [-3.8, 3.8]) { const [px, pz] = o.P(o.L / 2 + 4.8, sd); LMK.put(monasMarble, cyl(px, pz, 0, 4.2, 0.28, 0.25, 10), fid); }
    FT[fid].top = H + 3.5;
  }

  /* ===== ISTANA NEGARA (1796, menghadap utara ke Jl. Veteran): Indies Empire putih penuh, 14 saka Korintia agung + beranda selatan ke Halaman Tengah ===== */
  const isn = REC.b.find(r => r.n === 'Istana Negara');
  if (isn) {
    const fid = BID.get(isn.id), ring = orient(isn.r.map(pts2))[0], o = obbOf(ring), PL0 = 1.6, EAVE = 13.8;
    LMK.put(stoneLM, ext([ring], 0, PL0), fid);
    LMK.put(monasMarble, ext([ring], PL0, EAVE), fid);
    for (const e of edges(ring, 3.0)) {
      const n = Math.max(1, Math.floor((e.l - 1.4) / 3.8)), sp = e.l / n, ef = e.fr;
      for (let i = 0; i < n; i++) { const s = (i + 0.5) * sp;
        ORN.krepyakWin(ef, s, -0.07, PL0 + 1.3, 1.45, 4.4, fid, winIstana, monasMarble);
        ORN.krepyakWin(ef, s, -0.07, PL0 + 6.5, 1.35, 3.6, fid, winIstana, monasMarble);
        if (i) LMK.put(monasMarble, box(ef, s - sp / 2, -0.17, PL0, 0.62, EAVE - PL0 - 0.8, 0.32), fid);
      }
      LMK.put(monasMarble, box(ef, e.l / 2, -0.26, EAVE - 0.88, e.l + 0.7, 0.45, 0.52), fid);
      LMK.put(monasMarble, box(ef, e.l / 2, -0.42, EAVE - 0.44, e.l + 1.05, 0.44, 0.84), fid);
      ORN.balustrade(ef, 0.3, e.l - 0.3, 0.18, EAVE, 1.05, fid, monasMarble, e.l > 6);
    }
    /* atap perisai mansard sejati mengikuti 24 sisi denah asli Istana Negara (tidak lagi piramida raksasa menutupi halaman samping!) */
    { const offR = (rg, d) => rg.map((p, i) => {
        const a = rg[(i - 1 + rg.length) % rg.length], b = rg[(i + 1) % rg.length];
        const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
        const n1 = [(p[1] - a[1]) / l1, -(p[0] - a[0]) / l1], n2 = [(b[1] - p[1]) / l2, -(b[0] - p[0]) / l2];
        const bx = n1[0] + n2[0], bz = n1[1] + n2[1], bl = Math.hypot(bx, bz) || 1, cs = Math.max(0.48, (bx * n1[0] + bz * n1[1]) / bl);
        return [p[0] + bx / bl * (d / cs), p[1] + bz / bl * (d / cs)];
      });
      const oR = offR(ring, 0.4), iR = offR(ring, -4.6), pts = [];
      for (let k = 0; k < oR.length; k++) { const k2 = (k + 1) % oR.length;
        pts.push(...quad([oR[k][0], EAVE + 0.15, oR[k][1]], [oR[k2][0], EAVE + 0.15, oR[k2][1]], [iR[k2][0], EAVE + 3.6, iR[k2][1]], [iR[k][0], EAVE + 3.6, iR[k][1]])); }
      LMK.put(roofLM, tris(pts), fid);
      LMK.put(stoneLM, ext([iR], EAVE + 3.1, EAVE + 3.62), fid);
      /* monitor atap utama di poros tengah Istana Negara */
      LMK.put(roofLM, hip(o, -18, 18, -9, 9, EAVE + 3.6, EAVE + 6.4), fid);
    }
    /* serambi utara ikonik: 14 kolom Korintia berkanelur menghadap Jl. Veteran + tangga marmer + pediment berdentil */
    { let best = -1, bs = -1e9;
      for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 14) continue; const nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, sc = (-nz) * Math.sqrt(l); if (sc > bs) { bs = sc; best = i; } }
      if (best >= 0) { const a = ring[best], b = ring[(best + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [t[1], -t[0]];
        const W = Math.min(l * 0.82, 46), Dp = 6.2, pf = frame((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(n[1], n[0])), colH = EAVE - 1.6 - PL0;
        LMK.put(stoneLM, box(pf, Dp / 2, 0, 0, Dp + 0.5, PL0, W + 1.6), fid);
        for (let k = 0; k < 6; k++) LMK.put(monasMarble, box(pf, Dp + 0.3 + k * 0.5, 0, 0, 0.52, PL0 - k * (PL0 / 6), W - 4), fid);
        for (let k = 0; k < 14; k++) { const dv = -W / 2 + 1.2 + (W - 2.4) * k / 13, [qx, qz] = pf.P(Dp - 0.75, dv);
          ORN.col(qx, qz, PL0, colH, 0.42, 'corinthian', fid, monasMarble, pf.ry); }
        ORN.pediment(pf, 0, Dp + 0.15, 0, PL0 + colH, W, fid, { entH: 1.35, pH: 4.0, medallion: true, roofMat: roofLM });
      }
    }
    FT[fid].top = EAVE + 6;
  }

  /* ===== PAVILIUN & GEDUNG PENDUKUNG KOMPLEKS ISTANA (Kantor Presiden, Sayap Barat/Timur, Posko Paspampres, Setneg Timur):
     seluruhnya dinaikkan dari kotak krem generik menjadi arsitektur kolonial putih Indies Empire beratap limasan terakota yang menyatu dengan Istana Merdeka ===== */
  for (const r of REC.b) {
    if (!r.lm?.istWing) continue;
    const fid = BID.get(r.id), ring = orient(r.r.map(pts2))[0], o = obbOf(ring);
    const hRaw = r.h || 10.5, PL0 = 1.0, EAVE = Math.max(6.8, Math.min(hRaw, 16.5)), nFl = Math.max(1, Math.min(3, Math.round((EAVE - PL0) / 4.2)));
    LMK.put(stoneLM, ext([ring], 0, PL0), fid);
    LMK.put(monasMarble, ext([ring], PL0, EAVE), fid);
    for (const e of edges(ring, 2.8)) {
      const n = Math.max(1, Math.floor((e.l - 1.2) / 3.9)), sp = e.l / n, ef = e.fr, flH = (EAVE - PL0 - 0.9) / nFl;
      for (let i = 0; i < n; i++) { const s = (i + 0.5) * sp;
        for (let fl = 0; fl < nFl; fl++) ORN.krepyakWin(ef, s, -0.07, PL0 + fl * flH + 0.75, 1.32, Math.min(2.75, flH * 0.62), fid, winIstana, monasMarble);
        if (i) LMK.put(monasMarble, box(ef, s - sp / 2, -0.15, PL0, 0.48, EAVE - PL0 - 0.65, 0.28), fid);
      }
      if (nFl >= 2) for (let fl = 1; fl < nFl; fl++) LMK.put(monasMarble, box(ef, e.l / 2, -0.14, PL0 + fl * flH, e.l + 0.35, 0.2, 0.26), fid);
      LMK.put(monasMarble, box(ef, e.l / 2, -0.32, EAVE - 0.48, e.l + 0.85, 0.48, 0.66), fid);
      ORN.balustrade(ef, 0.3, e.l - 0.3, 0.16, EAVE, 0.85, fid, monasMarble, false);
    }
    const A0 = Math.abs(areaR(ring)), rectLike = ring.length <= 5 && A0 / Math.max(1, o.L * o.W) > 0.8;
    const rise = Math.min(4.6, Math.max(2.4, Math.min(o.L, o.W) * 0.19));
    if (rectLike) {
      LMK.put(tileM, hip(o, o.u0 - 0.3, o.u1 + 0.3, o.v0 - 0.3, o.v1 + 0.3, EAVE + 0.1, EAVE + rise), fid);
    } else {
      /* bangunan kompleks berbentuk L/E/melengkung (mis. Gedung Setneg Sayap Timur & Posko Paspampres): atap perisai mansard sejati memeluk tapak asli, bukan piramida OBB raksasa */
      const offR = (rg, d) => rg.map((p, i) => {
        const a = rg[(i - 1 + rg.length) % rg.length], b = rg[(i + 1) % rg.length];
        const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
        const n1 = [(p[1] - a[1]) / l1, -(p[0] - a[0]) / l1], n2 = [(b[1] - p[1]) / l2, -(b[0] - p[0]) / l2];
        const bx = n1[0] + n2[0], bz = n1[1] + n2[1], bl = Math.hypot(bx, bz) || 1, cs = Math.max(0.5, (bx * n1[0] + bz * n1[1]) / bl);
        return [p[0] + bx / bl * (d / cs), p[1] + bz / bl * (d / cs)];
      });
      const oR = offR(ring, 0.35), iR = offR(ring, -Math.min(4.2, Math.min(o.L, o.W) * 0.22)), pts = [];
      for (let k = 0; k < oR.length; k++) { const k2 = (k + 1) % oR.length;
        pts.push(...quad([oR[k][0], EAVE + 0.1, oR[k][1]], [oR[k2][0], EAVE + 0.1, oR[k2][1]], [iR[k2][0], EAVE + 3.1, iR[k2][1]], [iR[k][0], EAVE + 3.1, iR[k][1]])); }
      LMK.put(tileM, tris(pts), fid);
      LMK.put(stoneLM, ext([iR], EAVE + 2.6, EAVE + 3.12), fid);
    }
    FT[fid].top = EAVE + rise + 1;
  }

  /* ===== MAHKAMAH AGUNG REPUBLIK INDONESIA (w28703035, Jl. Medan Merdeka Utara No. 9–13):
     Gedung Utama Neoklasik 20 sisi berkolom 8 Korintia agung, pediment Garuda emas, tangga marmer 8 undakan, atap mansard & kubah lentera peradilan,
     plus Menara Mahkamah Agung 15 lantai (w122152278), Masjid Al Mahkamah (w493608133), pelataran upacara & kolam air mancur depan ===== */
  const ma = REC.b.find(r => r.n === 'Mahkamah Agung');
  if (ma) {
    const fid = BID.get(ma.id), ring = orient(ma.r.map(pts2))[0], o = obbOf(ring), [cx, cz] = centroid(ring);
    const PL0 = 2.0, EAVE = 15.2;
    LMK.put(stoneLM, ext([ring], 0, PL0), fid);
    LMK.put(monasMarble, ext([ring], PL0, EAVE), fid);
    for (const e of edges(ring, 2.8)) {
      const n = Math.max(1, Math.floor((e.l - 1.4) / 3.9)), sp = e.l / n, ef = e.fr;
      for (let i = 0; i < n; i++) { const s = (i + 0.5) * sp;
        /* 3 lapis jendela peradilan tinggi berbingkai marmer klasik + pilaster penuh */
        for (const [wy, wh] of [[PL0 + 0.9, 3.0], [PL0 + 4.9, 2.9], [PL0 + 8.7, 2.6]]) {
          LMK.put(winIstana, box(ef, s, -0.11, wy, 1.5, wh, 0.14), fid);
          LMK.put(monasMarble, box(ef, s, -0.15, wy - 0.14, 1.82, 0.18, 0.28), fid);
          LMK.put(monasMarble, box(ef, s, -0.18, wy + wh + 0.04, 1.9, 0.22, 0.3), fid);
        }
        if (i) {
          LMK.put(monasMarble, box(ef, s - sp / 2, -0.2, PL0, 0.62, EAVE - PL0 - 0.9, 0.36), fid);
          LMK.put(monasMarble, box(ef, s - sp / 2, -0.26, EAVE - 1.45, 0.84, 0.52, 0.46), fid);
        }
      }
      for (const by of [PL0 + 4.35, PL0 + 8.2]) LMK.put(stoneLM, box(ef, e.l / 2, -0.16, by, e.l + 0.4, 0.22, 0.3), fid);
      LMK.put(monasMarble, box(ef, e.l / 2, -0.3, EAVE - 0.96, e.l + 0.78, 0.46, 0.58), fid);
      LMK.put(monasMarble, box(ef, e.l / 2, -0.46, EAVE - 0.5, e.l + 1.15, 0.5, 0.9), fid);
      ORN.balustrade(ef, 0.3, e.l - 0.3, 0.2, EAVE, 1.15, fid, monasMarble, e.l > 7);
    }
    /* atap mansard perisai 20 sisi memeluk tapak asli + kubah lentera peradilan sentral berpuncak emas 24K */
    { const offR = (rg, d) => rg.map((p, i) => {
        const a = rg[(i - 1 + rg.length) % rg.length], b = rg[(i + 1) % rg.length];
        const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
        const n1 = [(p[1] - a[1]) / l1, -(p[0] - a[0]) / l1], n2 = [(b[1] - p[1]) / l2, -(b[0] - p[0]) / l2];
        const bx = n1[0] + n2[0], bz = n1[1] + n2[1], bl = Math.hypot(bx, bz) || 1, cs = Math.max(0.5, (bx * n1[0] + bz * n1[1]) / bl);
        return [p[0] + bx / bl * (d / cs), p[1] + bz / bl * (d / cs)];
      });
      const oR = offR(ring, 0.4), iR = offR(ring, -5.2), pts = [];
      for (let k = 0; k < oR.length; k++) { const k2 = (k + 1) % oR.length;
        pts.push(...quad([oR[k][0], EAVE + 0.15, oR[k][1]], [oR[k2][0], EAVE + 0.15, oR[k2][1]], [iR[k2][0], EAVE + 3.9, iR[k2][1]], [iR[k][0], EAVE + 3.9, iR[k][1]])); }
      LMK.put(roofLM, tris(pts), fid);
      LMK.put(stoneLM, ext([iR], EAVE + 3.4, EAVE + 3.92), fid);
      /* Menara Utama Mahkamah Agung RI (part OSM w1251158690, 68 m): menggantikan balok beton abu-abu dengan menara neoklasik marmer putih + kaca perunggu + kubah rotunda emas */
      LMSKIP.add('w1251158689'); LMSKIP.add('w1251158690');
      const twPart = REC.p.find(p => p.id === 'w1251158690');
      if (twPart) {
        const tr = orient(twPart.r.map(pts2))[0], [tcx, tcz] = centroid(tr), T0 = EAVE + 3.8, T1 = 68.0;
        LMK.put(monasMarble, ext([tr], T0, T1), fid);
        for (const e of edges(tr, 2.2)) {
          const ef = e.fr, nBay = Math.max(1, Math.floor(e.l / 3.4)), sp = e.l / nBay;
          LMK.put(winIstana, box(ef, e.l / 2, -0.11, T0 + 1.2, e.l - 0.9, T1 - T0 - 4.2, 0.14), fid);
          for (let i = 0; i <= nBay; i++) LMK.put(monasMarble, box(ef, i * sp, -0.3, T0, 0.44, T1 - T0, 0.62), fid);
          for (let fy = T0 + 3.6; fy <= T1 - 2.4; fy += 3.6) LMK.put(monasMarble, box(ef, e.l / 2, -0.22, fy, e.l + 0.4, 0.34, 0.46), fid);
          LMK.put(monasMarble, box(ef, e.l / 2, -0.58, T1 - 1.8, e.l + 1.2, 1.1, 1.15), fid);
          LMK.put(goldM, box(ef, e.l / 2, -0.62, T1 - 0.62, e.l + 1.25, 0.22, 1.2), fid);
          ORN.balustrade(ef, 0.3, e.l - 0.3, 0.18, T1, 1.1, fid, monasMarble, e.l > 6);
        }
        /* lentera kubah rotunda peradilan berpuncak emas 24K di mahkota menara 68 m */
        const cY = T1 + 0.1;
        LMK.put(monasMarble, new THREE.CylinderGeometry(8.8, 9.4, 3.8, 16).translate(tcx, cY + 1.9, tcz), fid);
        for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2;
          ORN.col(tcx + Math.cos(a) * 9.0, tcz + Math.sin(a) * 9.0, cY, 3.7, 0.28, 'ionic', fid, monasMarble, -a); }
        LMK.put(monasMarble, new THREE.CylinderGeometry(9.8, 9.8, 0.55, 16).translate(tcx, cY + 4.0, tcz), fid);
        LMK.put(roofLM, new THREE.SphereGeometry(8.6, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.48).scale(1, 0.72, 1).translate(tcx, cY + 4.2, tcz), fid);
        LMK.put(goldM, cyl(tcx, tcz, cY + 10.2, 3.0, 0.18, 0.06, 8), fid);
        LMK.put(goldM, new THREE.SphereGeometry(0.5, 10, 8).translate(tcx, cY + 11.3, tcz), fid);
      }
    }
    /* serambi agung selatan menghadap Monas (8 kolom Korintia monumental + pediment Garuda 24K + tangga marmer 8 undakan) */
    { const px = -114.0, pzBack = -1424.0, W = 29.0, Dp = 9.2, colH = EAVE - 1.75 - PL0;
      const pf = frame(px, pzBack, Math.PI / 2); // +u mengarah ke selatan (+z)
      LMK.put(stoneLM, box(pf, Dp / 2, 0, 0, Dp + 0.4, PL0, W + 1.4), fid);
      LMK.put(monasPlazaMat, box(pf, Dp / 2, 0, PL0 - 0.04, Dp, 0.12, W + 0.6), fid);
      for (let k = 0; k < 8; k++) { const dv = -W / 2 + 1.2 + (W - 2.4) * k / 7, [qx, qz] = pf.P(Dp - 0.9, dv);
        ORN.col(qx, qz, PL0, colH, 0.5, 'corinthian', fid, monasMarble, pf.ry); }
      ORN.pediment(pf, 0, Dp + 0.25, 0, PL0 + colH, W + 0.4, fid, { entH: 1.55, pH: 4.5, garuda: true, roofMat: roofLM });
      /* True 3D extruded channel letters "MAHKAMAH AGUNG" on the south entablature + golden circular MA crest in glazed lobby (Apr 2025 Street View step_45_shot_1!) */
      put3DText(LMK, goldM, 'MAHKAMAH AGUNG', px, PL0 + colH + 0.36, pzBack + Dp + 0.36, 0, 1, 0.92, 0.20, fid, 0.14, 0.10);
      LMK.put(goldM, new THREE.CylinderGeometry(1.15, 1.15, 0.16, 18).rotateX(Math.PI / 2).translate(px, PL0 + 4.2, pzBack + 0.22), fid);
      /* pintu agung Mahkamah Agung + tangga marmer 8 undakan + pipi tangga ber-urn emas & lampu klasik */
      LMK.put(woodLM, box(pf, 0.06, 0, PL0, 0.18, 5.8, 4.4), fid);
      LMK.put(winIstana, box(pf, 0.08, 0, PL0 + 5.8, 0.14, 2.0, 4.4), fid);
      for (let k = 0; k < 8; k++) LMK.put(k % 2 === 0 ? monasMarble : stoneLM, box(pf, Dp + 0.3 + k * 0.52, 0, 0, 0.54, PL0 - k * (PL0 / 8), W - 4.2), fid);
      for (const sd of [-1, 1]) {
        const sv = sd * (W / 2 - 1.55);
        LMK.put(monasMarble, box(pf, Dp + 2.35, sv, 0, 4.7, PL0 + 0.45, 0.9), fid);
        ORN.urn(...pf.P(Dp + 0.7, sv), PL0 + 0.45, 0.6, fid, goldM);
        const [lx, lz] = pf.P(Dp + 4.2, sv);
        LMK.put(spireM, cyl(lx, lz, PL0 + 0.45, 1.9, 0.12, 0.07, 8), fid);
        LMK.put(lampLM, new THREE.SphereGeometry(0.25, 8, 6).translate(lx, PL0 + 2.45, lz), fid);
        LMK.put(goldM, new THREE.ConeGeometry(0.28, 0.2, 8).translate(lx, PL0 + 2.72, lz), fid);
      }
      /* Deeply embedded (-0.18..0.16 m) curbed stone plazas for Mahkamah Agung (zero floating PlaneGeometry or Z-fighting!) */
      LMK.put(monasPlazaMat, new THREE.BoxGeometry(102, 0.34, 44).translate(-115, -0.01, -1402.5), fid);
      LMK.put(monasPlazaMat, new THREE.BoxGeometry(106, 0.34, 36).translate(-115, -0.01, -1532), fid);
      LMK.put(monasPlazaMat, new THREE.BoxGeometry(29, 0.34, 28).translate(-190.5, -0.01, -1528), fid);
      const fx = -114.0, fz = -1396.5, R = 4.4;
      LMK.put(stoneLM, new THREE.CylinderGeometry(R + 0.45, R + 0.58, 0.42, 24).translate(fx, 0.34, fz), fid);
      LMK.put(monasMarble, new THREE.TorusGeometry(R + 0.16, 0.24, 8, 28).rotateX(Math.PI / 2).translate(fx, 0.68, fz), fid);
      LMK.put(waterMat, new THREE.CircleGeometry(R + 0.04, 24).rotateX(-Math.PI / 2).translate(fx, 0.66, fz), fid);
      LMK.put(monasMarble, cyl(fx, fz, 0.45, 1.5, 0.52, 0.28, 12), fid);
      LMK.put(monasMarble, new THREE.CylinderGeometry(1.4, 0.5, 0.3, 16).translate(fx, 1.9, fz), fid);
      LMK.put(monasMarble, cyl(fx, fz, 1.98, 1.35, 0.08, 0.02, 8), fid);
      /* tiang bendera Merah Putih Mahkamah Agung (16 m) di utara air mancur */
      const flX = -114.0, flZ = -1404.5;
      LMK.put(monasMarble, new THREE.CylinderGeometry(1.6, 1.9, 0.55, 8).rotateY(Math.PI / 8).translate(flX, 0.42, flZ), fid);
      LMK.put(monasMarble, cyl(flX, flZ, 0.68, 15.2, 0.12, 0.07, 10), fid);
      LMK.put(goldM, new THREE.SphereGeometry(0.24, 10, 8).translate(flX, 16.02, flZ), fid);
      for (const sd of [-1, 1]) {
        LMK.putC(stallLM, new THREE.BoxGeometry(18, 0.72, 2.2).translate(fx + sd * 21, 0.5, -1392), fid, 0x2f6028);
        LMK.putC(stallLM, new THREE.BoxGeometry(14, 0.46, 1.1).translate(fx + sd * 21, 0.85, -1392), fid, sd > 0 ? 0xc83a32 : 0xe0a626);
        for (const lx of [fx + sd * 9.5, fx + sd * 24, fx + sd * 38]) {
          LMK.put(spireM, cyl(lx, -1387.5, 0.14, 3.8, 0.12, 0.07, 6), fid);
          LMK.put(lampLM, new THREE.SphereGeometry(0.24, 8, 6).translate(lx, 4.08, -1387.5), fid);
          LMK.put(goldM, new THREE.ConeGeometry(0.27, 0.18, 8).translate(lx, 4.32, -1387.5), fid);
        }
      }
    }
    FT[fid].top = 80;
  }

  /* ===== MENARA MAHKAMAH AGUNG RI (w122152278, 15 lantai di utara gedung utama): neoklasik modern berpilaster marmer putih, kaca perunggu & mahkota klasik ===== */
  const matw = REC.b.find(r => r.lm?.maTower);
  if (matw) {
    const fid = BID.get(matw.id), ring = orient(matw.r.map(pts2))[0], o = obbOf(ring), H = 52;
    LMK.put(stoneLM, ext([ring], 0, 6.2), fid);
    LMK.put(monasMarble, ext([ring], 6.2, H), fid);
    for (const e of edges(ring, 3.0)) {
      const ef = e.fr, nBay = Math.max(3, Math.floor(e.l / 3.4)), sp = e.l / nBay;
      /* curtain wall kaca gelap perunggu di balik barisan pilaster vertikal marmer putih penuh */
      LMK.put(winIstana, box(ef, e.l / 2, -0.11, 6.5, e.l - 1.4, H - 9.2, 0.14), fid);
      for (let i = 0; i <= nBay; i++) LMK.put(monasMarble, box(ef, i * sp, -0.34, 6.2, 0.48, H - 6.2, 0.68), fid);
      for (let fy = 6.2; fy <= H - 2; fy += 3.6) LMK.put(monasMarble, box(ef, e.l / 2, -0.26, fy, e.l + 0.5, 0.36, 0.52), fid);
      /* mahkota kornis bertingkat khas menara neoklasik modern */
      LMK.put(monasMarble, box(ef, e.l / 2, -0.62, H - 1.8, e.l + 1.4, 1.1, 1.25), fid);
      LMK.put(goldM, box(ef, e.l / 2, -0.66, H - 0.65, e.l + 1.45, 0.2, 1.3), fid);
    }
    LMK.put(stoneLM, box(o, 0, 0, H, o.L * 0.66, 3.4, o.W * 0.58), fid);
    LMK.put(monasMarble, box(o, 0, 0, H + 3.4, o.L * 0.72, 0.45, o.W * 0.64), fid);
    FT[fid].top = H + 4.5;
  }

  /* ===== MASJID AL MAHKAMAH (w493608133, sisi barat kompleks Mahkamah Agung): serambi lengkung putih, limasan terakota, kubah toska beriga & menara ===== */
  const mal = REC.b.find(r => r.n === 'Masjid Al Mahkamah');
  if (mal) {
    const fid = BID.get(mal.id), ring = orient(mal.r.map(pts2))[0], o = obbOf(ring), [cx, cz] = centroid(ring);
    const domeMaM = patch(new THREE.MeshStandardMaterial({ color: 0x267465, roughness: 0.34, metalness: 0.28 }), 'maDome', hoverable);
    const PL = 0.9, EAVE = 7.4;
    LMK.put(stoneLM, ext([ring], 0, PL), fid);
    LMK.put(monasMarble, ext([ring], PL, EAVE), fid);
    for (const e of edges(ring, 3.0)) {
      const n = Math.max(2, Math.floor((e.l - 1.2) / 3.6)), sp = e.l / n, ef = e.fr;
      for (let i = 0; i < n; i++) { const s = (i + 0.5) * sp; ORN.gothicArch(ef, s, -0.08, PL + 0.9, 1.45, 3.2, fid, { glass: winKat, wall: monasMarble }); }
      LMK.put(monasMarble, box(ef, e.l / 2, -0.32, EAVE - 0.42, e.l + 0.85, 0.42, 0.66), fid);
    }
    LMK.put(tileM, hip(o, o.u0 - 0.35, o.u1 + 0.35, o.v0 - 0.35, o.v1 + 0.35, EAVE + 0.05, EAVE + 3.6), fid);
    const dY = EAVE + 2.4, dR = 5.4;
    LMK.put(monasMarble, new THREE.CylinderGeometry(dR, dR + 0.25, 2.4, 8).rotateY(Math.PI / 8).translate(cx, dY + 1.2, cz), fid);
    LMK.put(goldM, new THREE.CylinderGeometry(dR + 0.18, dR + 0.18, 0.28, 8).rotateY(Math.PI / 8).translate(cx, dY + 2.38, cz), fid);
    LMK.put(domeMaM, new THREE.SphereGeometry(5.1, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.54).scale(1, 0.92, 1).translate(cx, dY + 2.4, cz), fid);
    LMK.put(goldM, cyl(cx, cz, dY + 7.0, 2.1, 0.11, 0.05, 8), fid);
    LMK.put(goldM, ORN.crescent(0.65, 0.14).translate(cx, dY + 9.0, cz), fid);
    FT[fid].top = dY + 10;
  }

  Object.assign(ctx, {
    box, cyl, dedupe, edges, ext, gable, hip, obbOf, quad, rect, tris
  });
}
