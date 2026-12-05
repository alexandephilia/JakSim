import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export async function initMonasHIPlazas(ctx) {
  const {
    ARCH, BID, FT, GB, ISQ, KAT_LATTICE, LATTICE, LK, LMK, LMSKIP, MODB, ORN, PICK, REC, addFeat, areaR, buildModules, buildingMat, centroid, domeM, flatPoly, goldM, groundMat, inRing, katLatticeM, lampLM, latticeD, latticeM, marble, monasFlameM, monasMarble, monasPlazaMat, orient, parseHex, pts2, scene, setMeta, spireM, squareLathe, stallLM, stoneLM, tileM, waterMat, winIsq, woodLM
  } = ctx;
{
  const Bp = new GB(), extra = [];
  if (ctx.state.MONAS) { // pelataran dasar granit Monas (y = 0,245 m, bersih 2.5 cm di atas Pelataran Merdeka 0,22 m!)
    const pm = new THREE.Mesh(flatPoly(ctx.state.MONAS.rings, 0.245, ctx.state.MONAS.id), monasPlazaMat); pm.receiveShadow = true; scene.add(pm); PICK.push(pm);
    Bp.meta = [ctx.state.MONAS.id, 0, -1, 0]; Bp.walls(ctx.state.MONAS.rings[0], 0, 0.245, [3, 4, 0, 0.245], 3); }
  const CAWAN = [];
  /* way yang ditag building DAN building:part sekaligus, tapi part-nya menunjuk induk lain (Grand Hyatt w538319724 → w538319726):
     gedungnya sudah digambar utuh (dengan parapet), part-nya menggandakan footprint & atap yang identik → z-fighting, atap berkedip.
     Aturan umum: part dengan id yang sama dengan gedung yang sudah digambar dilewati */
  const DRAWN_B = new Set(REC.b.filter(r => !r.hp && !r.mon && !r._skipOverlap).map(r => r.id));
  const DRAWN_BG = new Map();
  for (const r of REC.b) {
    if (r.hp || r.mon || r._skipOverlap || r.lm?.kind === 'own') continue;
    const rg = r._ring || orient(r.r.map(pts2))[0], c = r._c || centroid(rg), k = Math.floor(c[0] / 96) + ',' + Math.floor(c[1] / 96);
    let a = DRAWN_BG.get(k); if (!a) { a = []; DRAWN_BG.set(k, a); } a.push({ r, rg, c });
  }
  const hasCoveringDrawnB = (p, c) => {
    const gx = Math.floor(c[0] / 96), gz = Math.floor(c[1] / 96);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const arr = DRAWN_BG.get((gx + dx) + ',' + (gz + dz));
      if (!arr) continue;
      for (let i = 0; i < arr.length; i++) {
        const b = arr[i];
        if (Math.abs(b.c[0] - c[0]) < 85 && Math.abs(b.c[1] - c[1]) < 85 && (p.h <= b.r.h + 0.5 && (p.mh || 0) >= (b.r.mh || 0) - 0.5) && inRing(c[0], c[1], b.rg)) return true;
      }
    }
    return false;
  };
  const idSeed = id => {
    const s = String(id ?? '');
    let n = parseInt(s.slice(1), 10);
    if (!Number.isFinite(n)) {
      let h = 2166136261 >>> 0;
      for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
      n = h;
    }
    return ((Math.abs(n) % 997) / 997) * 50 + 1;
  };
  const MODB_P = [];
  for (const p of REC.p) {
    if (DRAWN_B.has(p.id) || LMSKIP.has(p.id)) continue;
    if (ctx.state.MONAS && (p.id === 'w1158893328' || p.id === 'w1158893330' || (p.pid === ctx.state.MONAS.r.id && p.rs === 'skillion'))) continue; /* inti dalam obelisk + blok redundan 114-115m + 12 blok skillion datar */
    const rings = orient(p.r.map(pts2)), c = centroid(rings[0]);
    if (!(ctx.state.MONAS && p.pid === ctx.state.MONAS.r.id) && !(ctx.state.ISTIQLAL && p.pid === ctx.state.ISTIQLAL.r.id)) {
      if (hasCoveringDrawnB(p, c)) continue;
    }
    if (ctx.state.MONAS && p.pid === ctx.state.MONAS.r.id && p.mh >= 6.5 && p.h <= 24.5 && Math.abs(areaR(rings[0])) > 400) { CAWAN.push([p.mh, p.h, Math.sqrt(Math.abs(areaR(rings[0]))) / 2, rings[0]]); continue; }
    const fid = p.pid && BID.has(p.pid) ? BID.get(p.pid) : addFeat('b', Object.assign({ t: 'building_part' }, p, { hs: p.hs }), c, p.h + 4);
    const parent = FT[fid].rec, mon = !!parent.mon, seed = idSeed(p.id);
    const A = Math.abs(areaR(rings[0])), w = Math.sqrt(A), st = p.stO ?? (mon ? 4 : parent.st ?? (p.h > 45 ? 2 : 0));
    Bp.meta = [fid, mon ? 0 : p.hs, parseHex(p.c), p.mh];
    if (FT[fid].top < p.h + 6) FT[fid].top = p.h + 6;
    if (mon && p.id === 'w1174760263') { // lidah api kemerdekaan 24K: kelopak teratai berukir 12 + inti lidah api berpilin + 5 jilatan api terpisah
      const V2 = (a, b) => new THREE.Vector2(a, b), V3 = (a, b, c) => new THREE.Vector3(a, b, c), fParts = [];
      const hF = p.h - p.mh - 3.2, rG = w / 2 * 0.78;
      fParts.push(new THREE.LatheGeometry([V2(0.01, 0), V2(rG * 0.56, 0), V2(rG * 0.68, 0.75), V2(rG * 0.96, 2.2), V2(rG * 1.06, 3.05), V2(rG * 0.88, 3.2), V2(0.01, 2.7)], 24).translate(c[0], p.mh, c[1]));
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2;
        const pet = new THREE.ConeGeometry(rG * 0.28, 2.5, 5).scale(1, 1, 0.38).rotateX(0.32).rotateY(a).translate(c[0] + Math.sin(a) * rG * 0.88, p.mh + 2.25, c[1] + Math.cos(a) * rG * 0.88);
        fParts.push(pet); }
      const prof = []; for (let i = 0; i <= 28; i++) { const t = i / 28; prof.push(V2(w / 2 * 0.88 * Math.sin(Math.PI * Math.pow(t, 0.58)) * (1 - t * 0.45) + 0.06, t * hF)); }
      const fl = new THREE.LatheGeometry(prof, 32), fp = fl.attributes.position;
      for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), y = fp.getY(i), z = fp.getZ(i), a = Math.atan2(z, x), t = y / hF;
        const k = 1 + (0.34 * Math.sin(a * 5 + y * 0.75) + 0.14 * Math.cos(a * 3 - y * 0.45)) * Math.sin(t * Math.PI);
        fp.setXYZ(i, x * k + Math.sin(t * 4.5) * 0.25 * t, y, z * k + Math.cos(t * 4.5) * 0.22 * t); }
      fl.computeVertexNormals(); fParts.push(fl.translate(c[0], p.mh + 3.0, c[1]));
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + 0.3, r0 = w * 0.28, ht = hF * (0.58 + (k % 2) * 0.2);
        const crv = new THREE.CatmullRomCurve3([V3(c[0] + Math.cos(a) * r0, p.mh + 3.0, c[1] + Math.sin(a) * r0), V3(c[0] + Math.cos(a + 0.45) * r0 * 1.18, p.mh + 3.0 + ht * 0.48, c[1] + Math.sin(a + 0.45) * r0 * 1.18), V3(c[0] + Math.cos(a + 0.9) * r0 * 0.38, p.mh + 3.0 + ht, c[1] + Math.sin(a + 0.9) * r0 * 0.38)]);
        const tg = new THREE.TubeGeometry(crv, 10, w * 0.11, 7), tp = tg.attributes.position;
        for (let i = 0; i < tp.count; i++) { const py = tp.getY(i), s = Math.max(0.15, 1 - (py - (p.mh + 3)) / ht * 0.85); const cx0 = c[0] + (tp.getX(i) - c[0]) * (0.75 + 0.25 * s), cz0 = c[1] + (tp.getZ(i) - c[1]) * (0.75 + 0.25 * s); tp.setX(i, cx0); tp.setZ(i, cz0); }
        tg.computeVertexNormals(); fParts.push(tg); }
      const m = new THREE.Mesh(mergeGeometries(fParts.map(g => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.computeVertexNormals(); return setMeta(g, fid); })), monasFlameM);
      m.castShadow = m.receiveShadow = true; scene.add(m); PICK.push(m); ctx.state.MONAS.flame = m; continue; }
    if (mon && p.id === 'w1158713753') { /* mahkota puncak Monas (marmer Carrara) + 16 rusuk korbel bawah mahkota + pagar pengaman + 8 teropong observasi di 115 m */
      const ang = Math.atan2(rings[0][1][1] - rings[0][0][1], rings[0][1][0] - rings[0][0][0]) + Math.PI / 4;
      const r0 = w / 2 * 0.54, r1 = 5.38, prof = []; for (let i = 0; i <= 10; i++) { const t = i / 10; prof.push([p.mh + t * (p.h - p.mh), r0 + (r1 - r0) * Math.pow(t, 1.8)]); }
      prof.push([p.h, 0.001]);
      LMK.put(monasMarble, squareLathe(c[0], c[1], prof, ang), fid);
      /* pita jendela galeri observasi tepat di bawah mahkota (105,6–107,8 m) */
      LMK.put(winIsq, new THREE.BoxGeometry(r0 * 2.04, 1.65, r0 * 2.04).rotateY(-ang + Math.PI / 4).translate(c[0], p.mh - 0.95, c[1]), fid);
      for (let k = 0; k < 4; k++) { const a0 = ang + k * Math.PI / 2, rot = -a0 + Math.PI / 4;
        /* rusuk korbel bawah mahkota */
        for (const f of [-0.6, -0.2, 0.2, 0.6]) {
          const pts = [new THREE.Vector3(f * r0, p.mh, r0 + 0.06), new THREE.Vector3(f * (r0 + r1) * 0.5, (p.mh + p.h) * 0.5, (r0 + r1) * 0.5 + 0.08), new THREE.Vector3(f * r1, p.h - 0.15, r1 + 0.05)];
          LMK.put(stoneLM, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 6, 0.14, 5).rotateY(rot).translate(c[0], 0, c[1]), fid);
        }
        /* pagar pengaman + 2 teropong kuningan per sisi pelataran puncak */
        const rail = new THREE.BoxGeometry(r1 * 1.94, 0.14, 0.14).translate(0, p.h + 1.18, r1 - 0.18).rotateY(rot).translate(c[0], 0, c[1]);
        const midR = new THREE.BoxGeometry(r1 * 1.94, 0.08, 0.08).translate(0, p.h + 0.62, r1 - 0.18).rotateY(rot).translate(c[0], 0, c[1]);
        LMK.put(spireM, rail, fid); LMK.put(spireM, midR, fid);
        for (let j = -3; j <= 3; j++) { const post = new THREE.BoxGeometry(0.12, 1.22, 0.12).translate(j * r1 * 0.28, p.h + 0.61, r1 - 0.18).rotateY(rot).translate(c[0], 0, c[1]); LMK.put(spireM, post, fid); }
        for (const tb of [-1.8, 1.8]) {
          LMK.put(goldM, new THREE.CylinderGeometry(0.08, 0.12, 1.25, 6).translate(tb, p.h + 0.62, r1 - 0.55).rotateY(rot).translate(c[0], 0, c[1]), fid);
          LMK.put(spireM, new THREE.CylinderGeometry(0.09, 0.11, 0.65, 6).rotateX(Math.PI / 2).translate(tb, p.h + 1.28, r1 - 0.45).rotateY(rot).translate(c[0], 0, c[1]), fid);
        }
      }
      continue; }
    if (mon && p.id === 'w1158742900') { /* obelisk utama Monas (23→108 m): marmer Italia Carrara berpanel + leher gerbang Ruang Kemerdekaan berbingkai perunggu */
      const ang = Math.atan2(rings[0][1][1] - rings[0][0][1], rings[0][1][0] - rings[0][0][0]) + Math.PI / 4, rB = w / 2, rT = rB * 0.54;
      const prof = [[p.mh, rB], [p.h, rT], [p.h, 0.001]];
      LMK.put(monasMarble, squareLathe(c[0], c[1], prof, ang), fid);
      /* kerah dasar obelisk & 4 gerbang seremonial Ruang Kemerdekaan di atas pelataran cawan (y = 24,9 m) */
      for (let k = 0; k < 4; k++) { const rot = -ang - k * Math.PI / 2 + Math.PI / 4;
        LMK.put(stoneLM, new THREE.BoxGeometry(rB * 2.08, 0.9, 0.6).translate(0, 25.35, rB + 0.08).rotateY(rot).translate(c[0], 0, c[1]), fid);
        LMK.put(spireM, new THREE.BoxGeometry(3.4, 4.2, 0.35).translate(0, 27.1, rB + 0.06).rotateY(rot).translate(c[0], 0, c[1]), fid);
        LMK.put(goldM, new THREE.BoxGeometry(2.6, 3.5, 0.38).translate(0, 26.85, rB + 0.09).rotateY(rot).translate(c[0], 0, c[1]), fid);
        LMK.put(monasMarble, new THREE.BoxGeometry(4.1, 0.55, 0.65).translate(0, 29.4, rB + 0.18).rotateY(rot).translate(c[0], 0, c[1]), fid);
      }
      continue; }
    if (p.minaret) { // Minaret Istiqlal (96,66 m, 100% akurat foto udara 1): batang marmer putih mulus meruncing 66,66 m + 1 balkon melingkar kantilever + pinakel baja tahan karat putih-perak 30 m!
      const V2 = (a, b) => new THREE.Vector2(a, b);
      extra.push(setMeta(new THREE.LatheGeometry([V2(0.01, -0.5), V2(3.8, -0.5), V2(3.8, 1.2), V2(3.15, 2.4), V2(2.72, 4.0), V2(2.62, 4.6)], 28).translate(c[0], 0, c[1]).toNonIndexed(), fid));
      extra.push(setMeta(new THREE.CylinderGeometry(2.12, 2.62, 66.66, 32).translate(c[0], 33.33, c[1]).toNonIndexed(), fid));
      /* 1 balkon melingkar putih-marmer ikonik di puncak 66,66 m (bukan 3 balkon palsu!) + pagar baja tahan karat */
      extra.push(setMeta(new THREE.LatheGeometry([V2(2.10, 0), V2(2.55, 0.6), V2(3.65, 1.35), V2(3.72, 2.25), V2(3.35, 2.25), V2(3.35, 1.55), V2(2.12, 1.55)], 32).translate(c[0], 64.8, c[1]).toNonIndexed(), fid));
      LMK.put(domeM, new THREE.TorusGeometry(3.62, 0.11, 6, 32).rotateX(Math.PI / 2).translate(c[0], 67.3, c[1]), fid);
      /* Pinakel kerawang baja tahan karat 30 m (66,66 -> 96,66 m) dengan kilau perak-putih KAT_LATTICE */
      KAT_LATTICE.push(setMeta(new THREE.CylinderGeometry(0.10, 2.25, p.h - 66.66, 12, 8, true).translate(c[0], 66.66 + (p.h - 66.66) / 2, c[1]).toNonIndexed(), fid));
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2;
        LMK.put(domeM, new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(c[0] + Math.cos(a) * 2.25, 66.66, c[1] + Math.sin(a) * 2.25), new THREE.Vector3(c[0] + Math.cos(a) * 0.12, p.h, c[1] + Math.sin(a) * 0.12)), 2, 0.08, 5), fid); }
      LMK.put(domeM, new THREE.SphereGeometry(0.45, 10, 8).translate(c[0], p.h + 0.35, c[1]), fid);
      FT[fid].note = (FT[fid].note || '') + ' Minaret Istiqlal 96,66 m: batang marmer putih ramping 66,66 m, balkon melingkar kantilever tunggal, & pinakel kerawang baja tahan karat 30 m.'; continue; }
    if (p.rs === 'pyramidal') {
      if (p.h - p.mh > 3 * w) { Bp.frustum(rings[0], p.mh, p.h, 0.54, [seed, st, 0, p.h], p.fl); continue; } // obelisk: menirus
      const rh = Math.min(p.h - p.mh, w * 0.35); if (p.h - rh > p.mh + 0.2) Bp.prism(rings, p.mh, p.h - rh, st, seed, p.fl); Bp.meta[1] = 2; Bp.pyramid(rings[0], p.h - rh, rh, seed, st === 6 ? 6 : 4, p.fl); continue; }
    const stP = parent.n === 'The Plaza' ? 2 : st; if (stP !== st) Bp.meta[2] = -1; /* The Plaza: curtain wall kaca hitam (setiapgedung.id) */
    /* ANTI-Z-FIGHTING building:part BERDEMPETAN (Grand Indonesia, Plaza Indonesia, menara bertingkat OSM):
       micro-inset 4.5 cm + jitter tinggi atap deterministik 0..4 cm agar blok part bersebelahan tak pernah koplanar 0.000 m! */
    let pH = p.h;
    if (mon && (p.id === 'w1159018071' || p.id === 'w1159018073' || p.id === 'w1159018076' || p.id === 'w1159018079') && rings.length === 1) {
      const shM = ctx.insetRing?.(rings[0], 0.04) || ARCH.inset(rings[0], c, A, 0.04);
      if (shM) rings[0] = shM;
      pH += 0.025;
    } else if (!mon && !(ctx.state.ISTIQLAL && p.pid === ctx.state.ISTIQLAL.r.id) && rings.length === 1 && A > 6) {
      const shP = ctx.insetRing?.(rings[0], 0.045) || ARCH.inset(rings[0], c, A, 0.045);
      if (shP) rings[0] = shP;
      if (pH - p.mh > 1.0) pH += ((seed * 17.3) % 1) * 0.04;
    }
    Bp.prism(rings, p.mh, pH, stP, seed, p.fl);
    /* part bertingkat (menara Keraton, The Plaza, GIST, dll.) dulu hanya prisma tanpa modul fasad → ikut generator fasad (pass kedua) */
    if (!mon && pH - p.mh > 12 && rings.length === 1 && A > 60) MODB_P.push({ isPart: true, r: Object.assign({}, p, { st: stP, rf: 0, fl: p.fl || 3.5, n: parent.n, h: pH }), ring: rings[0], c, seed, mh: p.mh, fac: [[rings[0], p.mh, pH]], top: rings[0], typ: pH >= 40 ? 'kantor' : 'komersial', A, major: pH >= 40 });
  }
  /* Gabungkan building:part ke MODB lalu jalankan buildModules(MODB) SEKALI untuk seluruh gedung + part (async time-sliced -> bebas freeze!) */
  if (MODB_P.length) MODB.push(...MODB_P);
  await buildModules(MODB);
  if (CAWAN.length) { // ===== MONAS CAWAN + PELATARAN BAWAH + 4 TANGGA MONUMENTAL + SILANG MONAS & TAMAN MONAS =====
    CAWAN.sort((a, b) => a[0] - b[0]); const r0 = CAWAN[CAWAN.length - 1][3], ang = Math.atan2(r0[1][1] - r0[0][1], r0[1][0] - r0[0][0]) + Math.PI / 4;
    const [cx, cz] = centroid(r0), ctrl = [[6.01, CAWAN[0][2] * 0.97]]; CAWAN.forEach(([mh, h, hw]) => ctrl.push([h, hw]));
    const prof = []; for (let i = 0; i < ctrl.length - 1; i++) { const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
      for (let k = 0; k < 5; k++) { const t = k / 5, t2 = t * t, t3 = t2 * t, cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        const y = cr(p0[0], p1[0], p2[0], p3[0]), w = cr(p0[1], p1[1], p2[1], p3[1]); if (!prof.length || y > prof[prof.length - 1][0] + 0.05) prof.push([y, Math.max(w, prof.length ? prof[prof.length - 1][1] : 0)]); } }
    prof.push(ctrl[ctrl.length - 1]);
    const top = prof[prof.length - 1][0], hwTop = prof[prof.length - 1][1] + 0.45;
    prof.push([top + 0.01, hwTop], [top + 0.95, hwTop]);
    /* badan cawan dari marmer Italia Carrara + dek granit pelataran cawan */
    LMK.put(monasMarble, squareLathe(cx, cz, prof, ang), ctx.state.MONAS.id);
    const cawDeck = new THREE.PlaneGeometry(hwTop * 2, hwTop * 2).rotateX(-Math.PI / 2).rotateY(-ang + Math.PI / 4).translate(cx, top + 0.96, cz);
    LMK.put(monasPlazaMat, cawDeck, ctx.state.MONAS.id);
    /* 20 rusuk teratai struktural menonjol + pita bayangan andesit + panel relief sejarah perunggu + langkan baluster cawan + 8 lampu seremonial */
    const baseHw = ctrl[0][1] + 0.25, mFr = LK.frame(cx, cz, 0);
    for (let k = 0; k < 4; k++) {
      const a0 = ang + k * Math.PI / 2, rot = -a0 + Math.PI / 4;
      for (const frac of [-0.74, -0.37, 0, 0.37, 0.74]) {
        const rPts = prof.slice(0, -1).map(([yy, hw]) => {
          const lx = frac * hw, lz = hw + 0.34;
          return new THREE.Vector3(cx + lx * Math.cos(rot) + lz * Math.sin(rot), yy, cz - lx * Math.sin(rot) + lz * Math.cos(rot));
        });
        LMK.put(stoneLM, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rPts), 12, 0.28, 6), ctx.state.MONAS.id);
      }
      /* pita bayangan andesit gelap di bawah bibir cawan */
      LMK.put(spireM, new THREE.BoxGeometry(hwTop * 2.02, 0.42, 0.35).translate(0, top + 0.15, hwTop - 0.12).rotateY(rot).translate(cx, 0, cz), ctx.state.MONAS.id);
      /* langkan baluster marmer terbuka di bibir pelataran cawan (menggantikan tembok kotak polos) */
      const cEdgeFr = LK.frame(cx + Math.sin(rot) * (hwTop - 0.3), cz + Math.cos(rot) * (hwTop - 0.3), -rot);
      ORN.balustrade(cEdgeFr, -hwTop + 0.6, hwTop - 0.6, 0, top + 0.96, 1.15, ctx.state.MONAS.id, monasMarble, true);
      /* panel relief sejarah perunggu berbingkai pilaster di dasar dinding cawan (y = 6,05→10,2 m) */
      LMK.put(monasMarble, new THREE.BoxGeometry(baseHw * 1.65, 3.8, 0.45).translate(0, 8.1, baseHw + 0.2).rotateY(rot).translate(cx, 0, cz), ctx.state.MONAS.id);
      LMK.putC(stallLM, new THREE.BoxGeometry(baseHw * 1.48, 2.85, 0.54).translate(0, 8.1, baseHw + 0.26).rotateY(rot).translate(cx, 0, cz), ctx.state.MONAS.id, 0x6b5034);
      for (const pf of [-0.72, -0.24, 0.24, 0.72]) LMK.put(monasMarble, new THREE.BoxGeometry(0.55, 4.1, 0.68).translate(pf * baseHw, 8.15, baseHw + 0.3).rotateY(rot).translate(cx, 0, cz), ctx.state.MONAS.id);
      /* 2 lampu globe seremonial per sisi di bibir pelataran cawan */
      for (const lf of [-0.52, 0.52]) {
        const lx = lf * hwTop, lz = hwTop - 0.75, wx = cx + lx * Math.cos(rot) + lz * Math.sin(rot), wz = cz - lx * Math.sin(rot) + lz * Math.cos(rot);
        LMK.put(spireM, LK.cyl(wx, wz, top + 0.96, 2.5, 0.14, 0.08, 6), ctx.state.MONAS.id);
        LMK.put(lampLM, new THREE.SphereGeometry(0.36, 8, 6).translate(wx, top + 3.55, wz), ctx.state.MONAS.id);
      }
    }
    /* ===== PELATARAN BAWAH MONAS (y = 6,01 m): dek granit kompas, 4 tangga monumental 14 anak tangga + dinding pipi ber-lampu, lereng taman, 4 teras sudut berbunga ===== */
    const T0 = 6.01, TW_H = 31.2;
    LMK.put(monasPlazaMat, new THREE.PlaneGeometry(TW_H * 2, TW_H * 2).rotateX(-Math.PI / 2).translate(cx, T0 + 0.04, cz), ctx.state.MONAS.id);
    /* helper lampu taman Monas klasik berkepala globe ganda (dipakai di tangga, pelataran, & Silang Monas) */
    const monasLamp = (lx, lz, y0, H = 4.6, twin = true) => {
      LMK.put(spireM, LK.cyl(lx, lz, y0, 0.55, 0.3, 0.22, 8), ctx.state.MONAS.id);
      LMK.put(spireM, LK.cyl(lx, lz, y0 + 0.55, H - 0.55, 0.11, 0.075, 6), ctx.state.MONAS.id);
      if (twin) {
        LMK.put(spireM, new THREE.BoxGeometry(1.1, 0.09, 0.09).translate(lx, y0 + H - 0.15, lz), ctx.state.MONAS.id);
        for (const sd of [-0.52, 0.52]) {
          LMK.put(lampLM, new THREE.SphereGeometry(0.24, 8, 6).translate(lx + sd, y0 + H + 0.08, lz), ctx.state.MONAS.id);
          LMK.put(spireM, new THREE.ConeGeometry(0.28, 0.18, 8).translate(lx + sd, y0 + H + 0.32, lz), ctx.state.MONAS.id);
        }
      } else {
        LMK.put(lampLM, new THREE.SphereGeometry(0.3, 8, 6).translate(lx, y0 + H + 0.14, lz), ctx.state.MONAS.id);
        LMK.put(goldM, new THREE.ConeGeometry(0.34, 0.22, 8).translate(lx, y0 + H + 0.42, lz), ctx.state.MONAS.id);
      }
    };
    const monasBench = (bx, bz, y0, ry) => {
      LMK.put(woodLM, new THREE.BoxGeometry(2.4, 0.1, 0.65).rotateY(ry).translate(bx, y0 + 0.52, bz), ctx.state.MONAS.id);
      LMK.put(woodLM, new THREE.BoxGeometry(2.4, 0.42, 0.09).rotateY(ry).translate(bx - Math.sin(ry) * 0.28, y0 + 0.82, bz - Math.cos(ry) * 0.28), ctx.state.MONAS.id);
      for (const sd of [-0.9, 0.9]) LMK.put(stoneLM, new THREE.BoxGeometry(0.18, 0.5, 0.6).translate(sd, 0.25, 0).rotateY(ry).translate(bx, y0, bz), ctx.state.MONAS.id);
      if (ctx.WORLD_ANCHORS) {
        const cr = Math.cos(ry), sr = Math.sin(ry), pYaw = ry - Math.PI / 2;
        for (const lx of [-0.72, 0.0, 0.72]) {
          ctx.WORLD_ANCHORS.seats.push({ x: bx + cr * lx + sr * 0.06, y: y0, z: bz - sr * lx + cr * 0.06, yaw: pYaw, kind: 'monas', occ: -1 });
        }
      }
    };
    /* 4 tangga monumental (Utara, Selatan, Timur, Barat): 14 undakan granit naik 0,22→6,01 m + pipi tangga marmer bertingkat + lampu + lereng rumput di samping tangga */
    for (let k = 0; k < 4; k++) {
      const aCard = k * Math.PI / 2, cf = LK.frame(cx, cz, aCard);
      const stairW = 24.0, nSt = 14, uStart = 31.2, uEnd = 42.4, duSt = (uEnd - uStart) / nSt;
      for (let i = 0; i < nSt; i++) {
        const h = T0 - i * ((T0 - 0.22) / nSt);
        LMK.put(i % 2 === 0 ? monasMarble : stoneLM, LK.box(cf, uStart + (i + 0.5) * duSt, 0, 0.22, duSt + 0.08, h - 0.22, stairW), ctx.state.MONAS.id);
      }
      /* dinding pipi tangga (cheek walls) + lampu pedestal di pangkal & puncak tangga + lereng rumput mengapit tangga */
      for (const sd of [-1, 1]) {
        const dvC = sd * (stairW / 2 + 0.75);
        for (let i = 0; i < 4; i++) { const h = T0 + 0.75 - i * 1.45; LMK.put(monasMarble, LK.box(cf, uStart + 1.4 + i * 2.8, dvC, 0.22, 2.85, h - 0.22, 1.4), ctx.state.MONAS.id); }
        monasLamp(...cf.P(uEnd + 0.2, dvC), 1.9, 2.6, false);
        monasLamp(...cf.P(uStart + 0.6, dvC), T0 + 0.75, 2.8, false);
        /* lereng rumput hijau & dinding batu mengapit kiri-kanan tangga menuju teras sudut */
        LMK.putC(stallLM, LK.tris([
          ...LK.quad(cf.P3(uStart, sd * (stairW / 2 + 1.45), T0 - 0.05), cf.P3(uStart, sd * 27.5, T0 - 0.05), cf.P3(uEnd + 0.6, sd * 27.5, 0.25), cf.P3(uEnd + 0.6, sd * (stairW / 2 + 1.45), 0.25))
        ]), ctx.state.MONAS.id, 0x3f6e33);
        /* balustrade di tepi atas pelataran kiri-kanan tangga */
        const bf = LK.frame(...cf.P(uStart, 0), aCard + Math.PI / 2);
        ORN.balustrade(bf, sd > 0 ? stairW / 2 + 1.5 : -27.5, sd > 0 ? 27.5 : -(stairW / 2 + 1.5), 0, T0, 1.05, ctx.state.MONAS.id, monasMarble, false);
      }
    }
    /* 4 teras sudut (y = 6,01 m, ±35 m): bak taman marmer + rumput hijau + pita bunga tropis merah/kuning + bangku + lampu sorot sudut */
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const qx = cx + sx * 35.5, qz = cz + sz * 35.5;
      LMK.put(monasPlazaMat, new THREE.PlaneGeometry(18.6, 18.6).rotateX(-Math.PI / 2).translate(qx, T0 + 0.54, qz), ctx.state.MONAS.id);
      LMK.put(monasMarble, new THREE.BoxGeometry(11.6, 0.55, 11.6).translate(qx, T0 + 0.8, qz), ctx.state.MONAS.id);
      LMK.putC(stallLM, new THREE.BoxGeometry(10.6, 0.62, 10.6).translate(qx, T0 + 0.84, qz), ctx.state.MONAS.id, 0x3b6e30);
      LMK.putC(stallLM, new THREE.BoxGeometry(6.8, 0.72, 6.8).translate(qx, T0 + 0.88, qz), ctx.state.MONAS.id, (sx * sz > 0) ? 0xc94238 : 0xdba02e);
      LMK.putC(stallLM, new THREE.BoxGeometry(3.4, 0.82, 3.4).translate(qx, T0 + 0.92, qz), ctx.state.MONAS.id, 0x2f5a27);
      monasLamp(qx + sx * 7.6, qz + sz * 7.6, T0 + 0.52, 4.4, true);
      monasBench(qx - sx * 7.2, qz, T0 + 0.52, sx > 0 ? Math.PI / 2 : -Math.PI / 2);
    }
    /* ===== SILANG MONAS & TAMAN MONAS (SEKITAR MONAS): Pelataran Merdeka 148×148 m, 4 bulevar aksial granit 20×185 m,
       4 Kolam Refleksi berair mancur, 8 Monumen Relief Sejarah Indonesia, 8 parterre taman bunga formal, 32 lampu taman klasik, 24 bangku ===== */
    const PL_H = 74, AV_W = 20, AV_END = 186, YP = 0.22;
    /* 1) Pelataran Merdeka 148×148 m + 4 Bulevar Silang Monas (U/S/T/B) di y = 0,22 m dengan kanstin batu */
    const mkSlab = (x0, z0, w, d, y = YP) => {
      const r = [[x0 - w / 2, z0 - d / 2], [x0 + w / 2, z0 - d / 2], [x0 + w / 2, z0 + d / 2], [x0 - w / 2, z0 + d / 2]];
      const g = flatPoly([r], y, ctx.state.MONAS.id); g.deleteAttribute('uv'); LMK.put(monasPlazaMat, g, ctx.state.MONAS.id);
      /* Kanstin/skirt batu berhenti 2cm di BAWAH bidang paving (top = y - 0.02 = 0.20m) -> nol z-fighting koplanar dengan monasPlazaMat (0.22) & pelataran Monas (0.245)! */
      LMK.put(stoneLM, new THREE.BoxGeometry(w + 0.6, y, d + 0.6).translate(x0, y / 2 - 0.02, z0), ctx.state.MONAS.id);
    };
    mkSlab(cx, cz, PL_H * 2, PL_H * 2, YP);
    const avLen = AV_END - PL_H - 0.6, avOff = PL_H + 0.6 + avLen / 2;
    for (const [dx, dz, w, d] of [[0, -avOff, AV_W, avLen], [0, avOff, AV_W, avLen], [avOff, 0, avLen, AV_W], [-avOff, 0, avLen, AV_W]]) {
      mkSlab(cx + dx, cz + dz, w, d, YP);
    }
    /* 2) 4 Kolam Refleksi Monas di 4 kuadran diagonal pelataran (±57 m): bibir marmer berprofil + air memantulkan Monas + pancuran bertingkat */
    const monasWater = [], MONAS_POOLS = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const px = cx + sx * 57, pz = cz + sz * 57, pw = 22, pd = 14;
      const outR = [[px - pw / 2, pz - pd / 2], [px + pw / 2, pz - pd / 2], [px + pw / 2, pz + pd / 2], [px - pw / 2, pz + pd / 2]];
      const inR = [[px - pw / 2 + 0.85, pz - pd / 2 + 0.85], [px + pw / 2 - 0.85, pz - pd / 2 + 0.85], [px + pw / 2 - 0.85, pz + pd / 2 - 0.85], [px - pw / 2 + 0.85, pz + pd / 2 - 0.85]];
      LMK.put(monasMarble, LK.ext([outR, inR.slice().reverse()], YP, 0.64), ctx.state.MONAS.id);
      monasWater.push(flatPoly([inR], 0.48, ctx.state.MONAS.id));
      MONAS_POOLS.push([px, pz]);
      /* pancuran batu bertingkat di tengah tiap kolam refleksi + bangku tepi kolam */
      const V2 = (a, b) => new THREE.Vector2(a, b);
      LMK.put(monasMarble, new THREE.LatheGeometry([V2(0.01, 0.45), V2(1.1, 0.45), V2(0.8, 0.9), V2(0.35, 1.2), V2(1.45, 1.55), V2(1.55, 1.75), V2(0.32, 1.65), V2(0.25, 2.35), V2(0.01, 2.65)], 18).translate(px, 0, pz), ctx.state.MONAS.id);
      monasBench(px, pz - sz * (pd / 2 + 2.4), YP, sz > 0 ? 0 : Math.PI);
      monasBench(px - sx * (pw / 2 + 2.4), pz, YP, sx > 0 ? -Math.PI / 2 : Math.PI / 2);
    }
    if (monasWater.length) { const wm = new THREE.Mesh(mergeGeometries(monasWater), waterMat); wm.receiveShadow = true; scene.add(wm); PICK.push(wm); }
    ctx.state.MONAS.pools = MONAS_POOLS;
    /* 3) Taman Relief Sejarah Indonesia: 8 dinding monumen relief batu-perunggu mengapit ke-4 tangga di tepi pelataran (d = 67 m) */
    for (let k = 0; k < 4; k++) {
      const aCard = k * Math.PI / 2, cf = LK.frame(cx, cz, aCard);
      for (const sd of [-1, 1]) {
        const du = 67.5, dv = sd * 21.5;
        LMK.put(stoneLM, LK.box(cf, du, dv, YP, 1.9, 0.55, 7.2), ctx.state.MONAS.id); // umpak tangga relief
        LMK.put(monasMarble, LK.box(cf, du, dv, YP + 0.55, 1.15, 3.05, 6.4), ctx.state.MONAS.id); // badan stele relief
        LMK.putC(stallLM, LK.box(cf, du, dv, YP + 0.95, 1.24, 2.25, 5.5), ctx.state.MONAS.id, 0x6b5034); // panel pahatan relief perunggu
        LMK.put(goldM, LK.box(cf, du, dv, YP + 3.22, 1.28, 0.14, 5.65), ctx.state.MONAS.id); // lis emas atas relief
        LMK.put(monasMarble, LK.box(cf, du, dv, YP + 3.6, 1.55, 0.38, 6.85), ctx.state.MONAS.id); // kornis mahkota relief
        for (const lu of [-2.2, 2.2]) { const [ux, uz] = cf.P(du - 1.25, dv + lu); LMK.put(lampLM, new THREE.BoxGeometry(0.28, 0.16, 0.42).translate(ux, YP + 0.1, uz), ctx.state.MONAS.id); }
      }
      /* 4) 8 parterre taman formal berbingkai batu + rumput rapi + pita bunga merah-emas mengapit 4 bulevar Silang Monas (d = 88→152 m) */
      for (const sd of [-1, 1]) {
        const duM = 118, dvM = sd * 22, lenP = 54, widP = 13.5;
        LMK.put(stoneLM, LK.box(cf, duM, dvM, YP - 0.04, lenP + 0.8, 0.44, widP + 0.8), ctx.state.MONAS.id);
        LMK.putC(stallLM, LK.box(cf, duM, dvM, YP + 0.02, lenP, 0.46, widP), ctx.state.MONAS.id, 0x3b7130);
        LMK.putC(stallLM, LK.box(cf, duM, dvM, YP + 0.1, lenP - 6, 0.52, widP - 5.2), ctx.state.MONAS.id, 0xc94238); // pita bunga merah
        LMK.putC(stallLM, LK.box(cf, duM, dvM, YP + 0.16, lenP - 14, 0.56, widP - 9.2), ctx.state.MONAS.id, 0xe0a52c); // inti bunga emas
      }
      /* 5) Barisan 32 lampu taman Monas berkepala globe ganda + 16 bangku sepanjang 4 bulevar Silang Monas */
      for (const dL of [52, 74, 98, 124, 150, 174]) {
        for (const sd of [-1, 1]) {
          monasLamp(...cf.P(dL, sd * (dL < 74 ? 14.5 : 11.2)), YP, 5.0, true);
          if (dL === 98 || dL === 150) monasBench(...cf.P(dL + 6, sd * 11.5), YP, -aCard + (sd > 0 ? 0 : Math.PI));
        }
      }
    }
    /* 6) Paviliun Loket & Terowongan Masuk Monas Utara ([-36, -993]): kanopi berkolom batu-kayu modern tropis */
    { const lx = cx + 3.2, lz = cz - 85.0;
      LMK.put(monasMarble, new THREE.BoxGeometry(15.5, 0.45, 9.5).translate(lx, YP + 0.22, lz), ctx.state.MONAS.id);
      LMK.put(woodLM, new THREE.BoxGeometry(14.8, 0.22, 8.8).translate(lx, YP + 4.35, lz), ctx.state.MONAS.id);
      LMK.put(tileM, new THREE.BoxGeometry(15.8, 0.34, 9.8).translate(lx, YP + 4.62, lz), ctx.state.MONAS.id);
      for (const sx of [-6.4, -2.2, 2.2, 6.4]) for (const sz of [-3.6, 3.6]) LMK.put(spireM, LK.cyl(lx + sx, lz + sz, YP + 0.45, 3.9, 0.18, 0.18, 8), ctx.state.MONAS.id);
    }
  }
  const m = new THREE.Mesh(Bp.build(), buildingMat()); m.castShadow = m.receiveShadow = true; scene.add(m); PICK.push(m);
  if (extra.length) { const g = mergeGeometries(extra.map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'aMeta'].includes(k)) g.deleteAttribute(k); g.computeVertexNormals(); return g; })); const mm2 = new THREE.Mesh(g, marble); mm2.castShadow = mm2.receiveShadow = true; scene.add(mm2); PICK.push(mm2); }
  if (LATTICE.length) { const lm = new THREE.Mesh(mergeGeometries(LATTICE.map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'aMeta'].includes(k)) g.deleteAttribute(k); if (!g.attributes.normal) g.computeVertexNormals(); return g; })), latticeM);
    lm.customDepthMaterial = latticeD; lm.castShadow = true; lm.receiveShadow = true; scene.add(lm); PICK.push(lm); }
  if (KAT_LATTICE.length) { const km = new THREE.Mesh(mergeGeometries(KAT_LATTICE.map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'aMeta'].includes(k)) g.deleteAttribute(k); if (!g.attributes.normal) g.computeVertexNormals(); return g; })), katLatticeM);
    km.customDepthMaterial = latticeD; km.castShadow = true; km.receiveShadow = true; scene.add(km); PICK.push(km); }
  if (ctx.state.ISTIQLAL) { const [ix, iz] = ctx.state.ISTIQLAL.c, top = ISQ.ringTop + 22.5 * 0.82, g = [], V2 = (a, b) => new THREE.Vector2(a, b);
    /* Kubah Ø45 m putih mulus duduk langsung & rapat di atas dek podium atap putih (33,4 m) + cincin kerah marmer-baja tipis (NOL 12 tiang melayang di luar!) */
    { const rg = [], H1 = ISQ.ringTop;
      rg.push(new THREE.LatheGeometry([V2(23.8, -0.4), V2(23.8, 0.55), V2(23.1, 1.05), V2(22.55, 1.35)], 48).translate(ix, H1 - 0.35, iz));
      LMK.put(domeM, new THREE.TorusGeometry(22.65, 0.24, 6, 48).rotateX(Math.PI / 2).translate(ix, H1 + 0.15, iz), ctx.state.ISTIQLAL.id);
      const rm = new THREE.Mesh(mergeGeometries(rg.map(q => { q.deleteAttribute('uv'); return setMeta(q.index ? q.toNonIndexed() : q, ctx.state.ISTIQLAL.id); })), marble); rm.castShadow = rm.receiveShadow = true; scene.add(rm); PICK.push(rm); }
    /* mastaka 17 m baja tahan karat: tumpal teratai bertingkat + tiang meruncing + bulan sabit & bintang 5 sudut */
    g.push(new THREE.LatheGeometry([V2(0.01, 0), V2(1.45, 0), V2(1.5, 0.7), V2(0.95, 1.4), V2(1.15, 2.2), V2(0.65, 3.0), V2(0.42, 3.4), V2(0.24, 11.2), V2(0.45, 11.6), V2(0.18, 12.2)], 16).translate(ix, top - 0.1, iz));
    g.push(ORN.crescent(2.85, 0.42).translate(ix, top + 14.3, iz));
    g.push(ORN.star5(1.1, 0.46, 0.34).translate(ix + 1.15, top + 14.7, iz));
    const pm = new THREE.Mesh(mergeGeometries(g.map(q => { q = q.index ? q.toNonIndexed() : q; for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); q.computeVertexNormals(); return setMeta(q, ctx.state.ISTIQLAL.id); })), domeM); pm.castShadow = pm.receiveShadow = true; scene.add(pm); PICK.push(pm);
    const F = FT[ctx.state.ISTIQLAL.id]; F.top = top + 20; F.hTxt = '±56 m (+ mastaka 17 m)'; F.hSrc = 'Masjid Istiqlal (Silaban + Revitalisasi 2020): sirip travertine vertikal rapat, kubah keramik putih Ø45 m duduk rapat di dek atap, Plaza Al-Fattah terakota, minaret 96,66 m, & Terowongan Silaturahmi.'; }
  if (ctx.state.MONAS) { const F = FT[ctx.state.MONAS.id]; F.top = 140; F.hTxt = '132 m'; F.hSrc = '35 building:part OSM';
    F.note = 'Bentuk dari 35 building:part OSM: cawan bertingkat 24 → 45,5 m (6,6–24 m), obelisk 23–108 m yang menirus dari 13 m, mahkota yang melebar ke pelataran puncak 11 × 11 m di 115 m, lidah api bulat sampai 132 m. Tirus obelisk (54%) dan kurva mahkota adalah interpretasi bentuk.'; }
}
if (ctx.state.ISTIQLAL) { FT[ctx.state.ISTIQLAL.id].note = 'Footprint dan courtyard dari relation OSM, massa dari building:part. Kubah 45 m mengikuti sumber publik dan diletakkan di titik terdalam footprint (polylabel). Minaret dari building:part OSM.' + (FT[ctx.state.ISTIQLAL.id].note || ''); FT[ctx.state.ISTIQLAL.id].hSrc = '5 lantai (sumber publik) × 3,5 m'; }

/* ---------- Bundaran HI (relation OSM 4633700) + Kolam Air Mancur Berundak + Taman Bunga & Lampu Plaza ---------- */
ctx.state.HI = null;
if (ctx.state.HIREC) {
  const rings = orient(ctx.state.HIREC.r.map(pts2)), outer = rings[0], inner = rings[1], c = centroid(outer), id = addFeat('hi', ctx.state.HIREC, c, 12);
  const [hx, hz] = c;
  const pm = groundMat(5); pm.userData.uni.uPlazaC.value.set(hx, hz);
  const plaza = new THREE.Mesh(flatPoly(rings, 0.62, id), pm); plaza.receiveShadow = true; scene.add(plaza); PICK.push(plaza);
  const lip = new GB(); lip.meta = [id, 0, -1, 0]; lip.walls(outer, 0, 0.62, [3, 3, 0, 0.62], 3); scene.add(Object.assign(new THREE.Mesh(lip.build(), buildingMat()), { castShadow: true, receiveShadow: true }));
  if (inner) { const w = new THREE.Mesh(flatPoly([inner.slice().reverse()], 0.48, id), waterMat); w.receiveShadow = true; scene.add(w); }
  const Rout = outer.reduce((m, p) => Math.max(m, Math.hypot(p[0] - hx, p[1] - hz)), 0);
  const Rinn = inner ? inner.reduce((s, p) => s + Math.hypot(p[0] - hx, p[1] - hz), 0) / inner.length : Rout * 0.72;
  ctx.state.HI = { c, R: Rout, Rinn };
  /* bibir marmer bertingkat mengelilingi kolam air & tepi luar plaza */
  LMK.put(monasMarble, new THREE.TorusGeometry(Rinn + 0.35, 0.34, 8, 56).rotateX(Math.PI / 2).translate(hx, 0.72, hz), id);
  LMK.put(stoneLM, new THREE.TorusGeometry(Rout - 0.35, 0.28, 8, 64).rotateX(Math.PI / 2).translate(hx, 0.68, hz), id);
  /* cincin taman bunga tropis (bougainvillea merah-magenta-emas & pagar boxwood) + 24 lampu taman modern-heritage mengelilingi plaza Bundaran HI */
  const Rmid = (Rinn + Rout) * 0.5, bw = Math.max(1.8, (Rout - Rinn) * 0.42);
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    const lx = hx + ca * (Rout - 1.35), lz = hz + sa * (Rout - 1.35);
    LMK.put(spireM, LK.cyl(lx, lz, 0.62, 0.45, 0.2, 0.14, 8), id);
    LMK.put(spireM, LK.cyl(lx, lz, 1.07, 3.6, 0.08, 0.055, 6), id);
    LMK.put(spireM, new THREE.BoxGeometry(0.9, 0.07, 0.07).rotateY(-a).translate(lx, 4.55, lz), id);
    for (const sd of [-0.38, 0.38]) {
      const gx = lx - sa * sd, gz = lz + ca * sd;
      LMK.put(lampLM, new THREE.SphereGeometry(0.2, 8, 6).translate(gx, 4.72, gz), id);
      LMK.put(goldM, new THREE.ConeGeometry(0.22, 0.14, 8).translate(gx, 4.92, gz), id);
    }
    /* petak taman bunga konsentris di antara kolam & trotoar luar */
    const a2 = a + Math.PI / 24, fx = hx + Math.cos(a2) * Rmid, fz = hz + Math.sin(a2) * Rmid;
    const arcL = (2 * Math.PI * Rmid / 24) * 0.72;
    LMK.putC(stallLM, new THREE.BoxGeometry(bw, 0.46, arcL).rotateY(-a2).translate(fx, 0.85, fz), id, 0x2c6028);
    LMK.putC(stallLM, new THREE.BoxGeometry(bw * 0.55, 0.34, arcL * 0.78).rotateY(-a2).translate(fx, 1.12, fz), id, [0xc92c46, 0xe3a424, 0xb53478][k % 3]);
    LMK.put(monasMarble, new THREE.BoxGeometry(bw + 0.3, 0.22, arcL + 0.3).rotateY(-a2).translate(fx, 0.73, fz), id);
  }
  /* 3 cincin manifold pipa nosel kuningan & lampu sorot bawah air (menyala dramatis malam hari mengikuti cincin semburan JET_SPEC) */
  for (const [rg, nNoz] of [[8, 12], [17, 20], [27, 28]]) {
    LMK.put(spireM, new THREE.TorusGeometry(rg, 0.12, 6, 48).rotateX(Math.PI / 2).translate(hx, 0.46, hz), id);
    for (let k = 0; k < nNoz; k++) {
      const a = (k / nNoz) * Math.PI * 2, nx = hx + Math.cos(a) * rg, nz = hz + Math.sin(a) * rg;
      LMK.put(goldM, LK.cyl(nx, nz, 0.46, 0.45, 0.08, 0.04, 6), id);
      if (k % 2 === 0) LMK.put(lampLM, new THREE.CylinderGeometry(0.18, 0.22, 0.14, 8).translate(nx + Math.cos(a) * 0.35, 0.52, nz + Math.sin(a) * 0.35), id);
    }
  }
  FT[id].note = 'Bundaran HI (relation OSM 4633700): kolam air mancur Ø100 m dengan 3 cincin manifold nosel & sorot bawah air, bibir marmer bertingkat, cincin taman bunga tropis, dan 24 lampu plaza heritage.';
}
}
