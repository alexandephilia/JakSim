import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function initKatedralIstiqlalHI(ctx) {
  const { frame } = ctx.LK;
  const {
    BID, FT, ISQ, KAT_LATTICE, LATTICE, LENGGANG, LMK, LMSKIP, ORN, REC, areaR, box, centroid, cyl, domeW, edges, ext, gable, goldM, hoverable, inRing, lampLM, marble, obbOf, orient, patch, pts2, quad, rect, renderer, rep, scene, setMeta, spireM, stallLM, stoneLM, tileM, tris, winIsq, woodLM
  } = ctx;
const kat = REC.b.find(r => r.n === 'Katedral Jakarta');
  if (kat) { const fid = BID.get(kat.id), ring = orient(kat.r.map(pts2))[0], o = obbOf(ring);
    const katStone = patch(new THREE.MeshStandardMaterial({ color: 0xc2a270, roughness: 0.70, metalness: 0.03 }), 'katStone', sh => { hoverable(sh);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
        vec2 kUv = vec2(vWPos.x + vWPos.z, vWPos.y);
        vec4 kp = texture2D(uWallPBR, kUv * 0.38);
        vec2 g = vec2((vWPos.x + vWPos.z) / 1.15 + 0.5 * floor(vWPos.y / 0.58), vWPos.y / 0.58); vec2 f = abs(fract(g) - 0.5); vec2 w = fwidth(g) + 1e-4;
        float ln = smoothstep(0.46 - w.y * 1.4, 0.5, f.y) + smoothstep(0.46 - w.x * 1.4, 0.5, f.x) * 0.65;
        diffuseColor.rgb *= (1.0 - 0.16 * clamp(ln, 0.0, 1.0) * (1.0 - smoothstep(0.25, 0.6, max(w.x, w.y)))) * (0.90 + 0.15 * kp.b) * (0.94 + 0.10 * vnoise(vWPos.xz * 0.22 + vWPos.y * 0.15)) * (1.0 - 0.22 * wetAt(vWPos.xz));`);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uNight * vec3(1.15, 0.88, 0.52) * floodLight(normalize((vec4(normal, 0.0) * viewMatrix).xyz), vWPos, diffuseColor.rgb) * 1.35;'); });
    /* Atap tembaga teroksidasi patina HIJAU VERDIGRIS berusuk berdiri (standing seam) 100% sesuai foto Katedral Jakarta! */
    const katSlate = patch(new THREE.MeshStandardMaterial({ color: 0x5c9b80, roughness: 0.42, metalness: 0.28 }), 'katCopper', sh => { hoverable(sh);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
        float rS = (vWPos.x * 0.72 + vWPos.z * 0.69) / 0.75; float wS = fwidth(rS) + 1e-4;
        float ribS = smoothstep(0.45 - wS, 0.5, abs(fract(rS) - 0.5)) * (1.0 - smoothstep(0.3, 0.6, wS));
        float pat = vnoise(vWPos.xz * 0.18 + vWPos.y * 0.12);
        diffuseColor.rgb = mix(diffuseColor.rgb * 0.86, diffuseColor.rgb * 1.14, pat) * (1.0 - 0.18 * ribS) * (1.0 - 0.18 * wetAt(vWPos.xz));`);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uNight * vec3(0.35, 0.68, 0.55) * 0.22;'); });
    /* Besi tempa kerawang PUTIH GADING untuk 3 puncak menara ikonik Katedral Jakarta */
    const katSpireW = patch(new THREE.MeshStandardMaterial({ color: 0xf2efe7, roughness: 0.34, metalness: 0.32 }), 'katSpireW', sh => { hoverable(sh);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uNight * vec3(1.18, 0.98, 0.74) * 0.52;'); });
    const katPlaza = patch(new THREE.MeshStandardMaterial({ color: 0x867b6c, roughness: 0.76, metalness: 0.04 }), 'katPlaza', sh => { hoverable(sh);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
        vec2 pUv = vWPos.xz * 0.45, pFw = max(fwidth(pUv), vec2(1e-4)), pF = abs(fract(pUv) - 0.5);
        float pFade = 1.0 - smoothstep(0.14, 0.36, max(pFw.x, pFw.y));
        float pv = mix(0.88, smoothstep(0.47 + pFw.x, 0.47 - pFw.x, pF.x) * smoothstep(0.47 + pFw.y, 0.47 - pFw.y, pF.y), pFade);
        diffuseColor.rgb *= (0.90 + 0.12 * pv) * (1.0 - 0.24 * wetAt(vWPos.xz));`); });
    const katGrotto = patch(new THREE.MeshStandardMaterial({ color: 0x524c44, roughness: 0.90, metalness: 0.02 }), 'katGrot', hoverable);
    const katWhiteTrim = patch(new THREE.MeshStandardMaterial({ color: 0xebe7de, roughness: 0.48, metalness: 0.04 }), 'katWTrim', hoverable);
    const katRedFlag = patch(new THREE.MeshStandardMaterial({ color: 0xb82420, roughness: 0.58, metalness: 0.04 }), 'katRFlag', hoverable);
    const UV = ring.map(([x, z]) => [(x - o.cx) * o.u[0] + (z - o.cz) * o.u[1], (x - o.cx) * o.v[0] + (z - o.cz) * o.v[1]]);
    const westIsMin = o.P(-1, 0)[0] < o.P(1, 0)[0], fr = westIsMin ? o : frame(o.cx, o.cz, o.a + Math.PI), F = westIsMin ? 1 : -1, U2 = UV.map(([u, v]) => [u * F, v * F]);
    const uMin = Math.min(...U2.map(p => p[0])), uMax = Math.max(...U2.map(p => p[0])), wide = U2.filter(p => Math.abs(p[1]) > 15).map(p => p[0]);
    const tr0 = wide.length ? Math.min(...wide) : uMin + 36, tr1 = wide.length ? Math.max(...wide) : tr0 + 14, hwA = 12, hwN = 6.2, hwT = Math.max(...U2.map(p => Math.abs(p[1]))) - 0.3;
    const narrow = U2.filter(p => p[0] > tr1 + 1).map(p => Math.abs(p[1])), hwC = narrow.length ? Math.max(...narrow) : 6.5;
    const TW = 7.4, tu = uMin + TW / 2, tv = hwA - TW / 2, nave0 = uMin + 0.6;
    const AE = 10.6, NE = 17.5, NR = 26.8;
    /* fondasi tertanam ke tanah (y = -0.5) + badan basilika salib batu sandstone madu-oker + atap tembaga verdigris + dormer segitiga gotik! */
    LMK.put(katPlaza, ext([rect(fr, nave0 - 0.7, uMax + 0.7, -hwA - 0.7, hwA + 0.7)], -0.5, 0.80), fid);
    LMK.put(katStone, ext([rect(fr, nave0, tr0 + 0.01, -hwA + 0.05, hwA - 0.05)], 0.75, AE), fid);
    LMK.put(katStone, ext([rect(fr, nave0, tr0 + 0.01, -hwN, hwN)], AE, NE), fid);
    LMK.put(katStone, ext([rect(fr, tr0, tr1, -hwT, hwT)], 0.75, NE), fid);
    LMK.put(katStone, ext([rect(fr, tr1 - 0.01, uMax, -hwC, hwC)], 0.75, NE - 1.8), fid);
    /* kornis sabuk batu horizontal & atap miring tembaga verdigris lorong samping */
    for (const s of [-1, 1]) {
      LMK.put(katStone, box(fr, (nave0 + tr0) / 2, s * (hwA + 0.16), AE - 0.35, tr0 - nave0, 0.58, 0.48), fid);
      LMK.put(katStone, box(fr, (nave0 + tr0) / 2, s * (hwN + 0.16), NE - 0.35, tr0 - nave0, 0.58, 0.48), fid);
      LMK.put(katSlate, tris(quad(fr.P3(nave0 + TW - 0.6, s * (hwA + 0.65), AE - 0.35), fr.P3(tr0, s * (hwA + 0.65), AE - 0.35), fr.P3(tr0, s * hwN, AE + 3.45), fr.P3(nave0 + TW - 0.6, s * hwN, AE + 3.45))), fid);
    }
    { const g = gable(fr, nave0, tr0, hwN, NE, NR); LMK.put(katSlate, g.roof, fid); LMK.put(katStone, g.ends, fid); }
    { const ft = frame(...fr.P((tr0 + tr1) / 2, 0), fr.a + Math.PI / 2), g = gable(ft, -hwT, hwT, (tr1 - tr0) / 2, NE, NR); LMK.put(katSlate, g.roof, fid); LMK.put(katStone, g.ends, fid); }
    { const g = gable(fr, tr1, uMax, hwC, NE - 1.8, NR - 2.6); LMK.put(katSlate, g.roof, fid); LMK.put(katStone, g.ends, fid); }
    /* Deret 4 dormer segitiga atap tembaga verdigris per sisi nave (persis foto udara Katedral Jakarta!) */
    for (const s of [-1, 1]) {
      const nDorm = 4;
      for (let i = 0; i < nDorm; i++) {
        const du = nave0 + TW + 2.2 + (tr0 - nave0 - TW - 4.4) * (i + 0.5) / nDorm;
        const fd = frame(...fr.P(du, s * (hwN * 0.55)), fr.a + Math.PI / 2);
        const dg = gable(fd, -hwN * 0.52, hwN * 0.52, 2.25, NE + 0.2, NE + 5.8, 0.25);
        LMK.put(katSlate, dg.roof, fid); LMK.put(katStone, dg.ends, fid);
      }
      /* Kapel samping poligonal beratap kubah tembaga verdigris di sudut pertemuan nave–transept */
      const [cxC, czC] = fr.P(tr0 - 1.5, s * (hwA + 1.8));
      LMK.put(katStone, cyl(cxC, czC, -0.3, 8.2, 2.55, 2.45, 8), fid);
      LMK.put(katSlate, new THREE.ConeGeometry(2.75, 4.4, 8).translate(cxC, 10.1, czC), fid);
      LMK.put(katSpireW, cyl(cxC, czC, 12.2, 1.35, 0.08, 0.04, 6), fid);
    }
    /* Gothic white-iron ridge cresting di sepanjang bubungan atap tembaga verdigris */
    LMK.put(katSpireW, box(fr, (nave0 + tr0) / 2, 0, NR + 0.05, tr0 - nave0 - 1.2, 0.72, 0.16), fid);
    for (let du = nave0 + 2.5; du < tr0 - 1.5; du += 3.2) LMK.put(katSpireW, new THREE.ConeGeometry(0.14, 0.65, 4).translate(...fr.P3(du, 0, NR + 1.02)), fid);
    LMK.put(katSpireW, box(fr, (tr0 + tr1) / 2, 0, NR + 0.05, 0.16, 0.72, hwT * 2 - 1.6), fid);
    LMK.put(katSpireW, box(fr, (tr1 + uMax) / 2, 0, NR - 2.55, uMax - tr1 - 1.0, 0.62, 0.16), fid);
    /* salib putih-emas puncak gable di fasad barat, transept utara/selatan, & panti imam */
    const gableCross = (du, dv, y0, s = 1) => { const [gx, gz] = fr.P(du, dv);
      LMK.put(katSpireW, cyl(gx, gz, y0, 2.6 * s, 0.10 * s, 0.06 * s, 6), fid);
      LMK.put(katSpireW, new THREE.BoxGeometry(1.3 * s, 0.16 * s, 0.16 * s).rotateY(fr.ry).translate(gx, y0 + 1.8 * s, gz), fid); };
    gableCross(nave0, 0, NR, 1.15); gableCross(uMax, 0, NR - 2.6, 0.95);
    for (const s of [-1, 1]) gableCross((tr0 + tr1) / 2, s * hwT, NR, 1.0);
    /* penopang bertingkat sandstone + pinakel + jendela lancet ogive tinggi ber-kaca patri gelap */
    for (const s of [-1, 1]) { const nB = Math.max(4, Math.round((tr0 - nave0 - TW) / 4.8));
      for (let i = 0; i <= nB; i++) { const du = nave0 + TW + (tr0 - nave0 - TW) * i / nB;
        LMK.put(katStone, box(fr, du, s * (hwA + 0.68), -0.3, 1.12, AE - 0.6, 1.45), fid);
        LMK.put(katStone, box(fr, du, s * (hwA + 0.40), AE - 0.9, 0.84, 2.6, 0.84), fid);
        LMK.put(katStone, new THREE.ConeGeometry(0.48, 3.2, 4).rotateY(Math.PI / 4 + fr.ry).translate(...fr.P3(du, s * (hwA + 0.40), AE + 3.25)), fid);
        LMK.put(katSpireW, new THREE.ConeGeometry(0.13, 0.95, 4).translate(...fr.P3(du, s * (hwA + 0.40), AE + 5.15)), fid);
        if (i < nB) { const dm = du + (tr0 - nave0 - TW) / nB / 2;
          ORN.gothicArch(fr, dm, s * (hwA + 0.08), 2.2, 1.85, 6.2, fid);
          ORN.gothicArch(fr, dm, s * (hwN + 0.08), AE + 3.4, 1.32, 2.75, fid); } } }
    for (const s of [-1, 1]) { const ft = frame(...fr.P(tr0, s * hwT), fr.a);
      for (const k of [0.28, 0.72]) ORN.gothicArch(ft, (tr1 - tr0) * k, s * 0.08, 2.6, 1.9, 7.8, fid);
      for (const k of [0.02, 0.98]) {
        LMK.put(katStone, box(ft, (tr1 - tr0) * k, s * 0.45, -0.3, 1.15, NE + 1.2, 1.15), fid);
        LMK.put(katStone, new THREE.ConeGeometry(0.56, 3.8, 4).rotateY(Math.PI / 4 + fr.ry).translate(...ft.P3((tr1 - tr0) * k, s * 0.45, NE + 3.2)), fid);
      }
      ORN.roseWindow(fr, (tr0 + tr1) / 2, s * (hwT + 0.10), NE + 2.2, 1.9, fid, 'v'); }
    for (const s of [-1, 1]) for (const k of [0.25, 0.5, 0.75]) ORN.gothicArch(fr, tr1 + (uMax - tr1) * k, s * (hwC + 0.08), 2.6, 1.6, 7.4, fid);
    /* Fasad barat ikonik: portal gotik runcing dengan archivolt berukir, tangga apron putih melebar, Rosa Mistica 12 jari, blind arcading, Plaza Katedral, tiang bendera Merah-Putih, & Gua Maria! */
    { const fw = nave0 - 0.08, ff = frame(...fr.P(fw, 0), fr.a);
      ORN.gothicArch(ff, -0.08, 0, 0.8, 4.4, 7.6, fid, { axis: 'u', depth: 0.65 });
      for (const s of [-1, 1]) {
        LMK.put(katStone, box(ff, -0.48, s * 3.25, -0.2, 0.96, 11.2, 0.92), fid);
        LMK.put(katStone, new THREE.ConeGeometry(0.45, 3.0, 4).rotateY(Math.PI / 4 + fr.ry).translate(...ff.P3(-0.48, s * 3.25, 12.5)), fid);
      }
      /* patung Bunda Maria di atas puncak portal + wimperg runcing + jendela mawar Rosa Mistica */
      const [mx, mz] = ff.P(-0.42, 0), V2 = (a, b) => new THREE.Vector2(a, b);
      LMK.put(marble, new THREE.LatheGeometry([V2(0.01, 0), V2(0.32, 0), V2(0.26, 0.9), V2(0.22, 1.4), V2(0.11, 1.75), V2(0.15, 1.96), V2(0.01, 2.08)], 12).translate(mx, 8.6, mz), fid);
      LMK.put(katStone, tris([ff.P3(-0.22, -3.7, 7.4), ff.P3(-0.22, 3.7, 7.4), ff.P3(-0.22, 0, 10.6)]), fid);
      ORN.roseWindow(ff, -0.14, 0, 14.0, 3.05, fid, 'u');
      /* tangga apron putih bersih menghadap pelataran parkir & Plaza Katedral (dijaga bebas Jl. Katedral!) */
      LMK.put(katWhiteTrim, box(fr, uMin - 2.6, 0, 0.04, 4.8, 0.72, 10.8), fid);
      for (let st = 0; st < 4; st++) LMK.put(katWhiteTrim, box(fr, uMin - 5.1 - st * 0.45, 0, 0.04, 0.48, 0.66 - st * 0.14, 10.8 + st * 0.5), fid);
      LMK.put(katPlaza, box(fr, uMin - 10.2, 0, 0.02, 16.5, 0.14, hwA * 2 + 10), fid);
      /* Tiang bendera Merah-Putih di sisi kiri pelataran depan Katedral (sesuai foto udara 3!) */
      { const [fxF, fzF] = fr.P(uMin - 13.5, -10.5);
        LMK.put(katWhiteTrim, cyl(fxF, fzF, 0.04, 0.8, 0.55, 0.42, 8), fid);
        LMK.put(katSpireW, cyl(fxF, fzF, 0.8, 12.5, 0.09, 0.045, 8), fid);
        LMK.put(katRedFlag, box(frame(fxF, fzF, fr.a + 0.4), 1.05, 0, 12.2, 2.0, 0.62, 0.07), fid);
        LMK.put(katWhiteTrim, box(frame(fxF, fzF, fr.a + 0.4), 1.05, 0, 11.58, 2.0, 0.62, 0.07), fid);
      }
      for (const s of [-1, 1]) {
        for (const du of [uMin - 6.8, uMin - 13.0]) {
          const [lx, lz] = fr.P(du, s * 6.2);
          LMK.put(spireM, cyl(lx, lz, 0.14, 3.8, 0.09, 0.055, 6), fid);
          LMK.put(lampLM, new THREE.SphereGeometry(0.28, 8, 6).translate(lx, 4.08, lz), fid);
        }
      }
      /* GUA MARIA (Lourdes Grotto) + rumpun semak botani bergoyang angin di tepi halaman Katedral */
      { const [gx, gz] = fr.P(uMin - 5.8, -hwA - 3.6);
        LMK.put(katGrotto, new THREE.DodecahedronGeometry(3.2, 1).scale(1.15, 1.25, 0.95).translate(gx, 2.2, gz), fid);
        LMK.put(katGrotto, new THREE.DodecahedronGeometry(2.2, 1).scale(1.2, 0.9, 1.0).translate(gx + 1.6, 1.4, gz + 1.0), fid);
        LMK.put(lampLM, new THREE.SphereGeometry(0.55, 8, 6).translate(gx - fr.u[0] * 1.4, 2.1, gz - fr.u[1] * 1.4), fid);
        LMK.put(marble, cyl(gx - fr.u[0] * 1.6, gz - fr.u[1] * 1.6, 1.0, 1.75, 0.24, 0.14, 10), fid);
      }
      window.__EXTRA_SHRUBS = window.__EXTRA_SHRUBS || [];
      for (const [du, dv, sc] of [[uMin - 4.0, -hwA - 1.2, 1.35], [uMin - 8.5, -hwA - 2.2, 1.25], [uMin - 12.5, -hwA - 1.5, 1.30], [uMin - 4.0, hwA + 1.5, 1.35], [uMin - 9.0, hwA + 1.8, 1.25], [uMin - 13.5, hwA + 1.5, 1.20]]) {
        const [bx, bz] = fr.P(du, dv);
        window.__EXTRA_SHRUBS.push([bx, 0.06, bz, du * 0.7, sc, sc * 0.95, sc, 0.24, 0.50, 0.17]);
      }
    }
    /* MENARA KEMBAR 60 m (Benteng Daud & Menara Gading) + ANGELUS DEI 45 m:
       Badan batu sandstone madu-oker bertingkat + 4 menara pinakel sudut + jam analog putih + JARUM BESI TEMPA KERAWANG PUTIH GADING BERCAHAYA! */
    const tower = (du, dv, w, y0, sh, H, hasClock = false) => { const [x, z] = fr.P(du, dv);
      LMK.put(katStone, box(fr, du, dv, y0 < 1 ? -0.5 : y0, w, sh - (y0 < 1 ? -0.5 : y0), w), fid);
      if (y0 < 1) for (const cy of [9.5, 17.5, 25.5]) LMK.put(katStone, box(fr, du, dv, cy, w + 0.68, 0.56, w + 0.68), fid);
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        const pu = du + a * (w / 2 - 0.15), pv = dv + b * (w / 2 - 0.15);
        LMK.put(katStone, box(fr, pu, pv, y0 < 1 ? -0.5 : y0, 1.28, sh - (y0 < 1 ? -0.5 : y0) + 1.8, 1.28), fid);
        LMK.put(katStone, new THREE.ConeGeometry(0.62, 5.8, 6).translate(...fr.P3(pu, pv, sh + 4.7)), fid);
        LMK.put(katSpireW, cyl(...fr.P(pu, pv), sh + 7.5, 1.45, 0.07, 0.03, 5), fid);
      }
      for (const [eu, ev] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const fu2 = frame(...fr.P(du + eu * (w / 2 + 0.07), dv + ev * (w / 2 + 0.07)), fr.a + (eu ? Math.PI / 2 : 0));
        ORN.gothicArch(fu2, 0, 0, sh - 7.4, w * 0.40, 4.2, fid); if (y0 < 1) ORN.gothicArch(fu2, 0, 0, sh - 15.6, w * 0.28, 3.8, fid); }
      if (hasClock) {
        /* Jam analog putih di sisi barat & sisi selatan Menara Gading (persis foto udara 3!) */
        for (const [eu, ev, rotAdd] of [[-1, 0, 0], [0, 1, Math.PI / 2]]) {
          const [cx2, cz2] = fr.P(du + eu * (w / 2 + 0.16), dv + ev * (w / 2 + 0.16)), cy2 = sh - 1.8;
          LMK.put(katWhiteTrim, new THREE.CylinderGeometry(1.18, 1.18, 0.18, 20).rotateZ(Math.PI / 2).rotateY(fr.ry + rotAdd).translate(cx2, cy2, cz2), fid);
          LMK.put(goldM, new THREE.TorusGeometry(1.22, 0.10, 6, 20).rotateY(Math.PI / 2 + fr.ry + rotAdd).translate(cx2, cy2, cz2), fid);
        }
      }
      LMK.put(katStone, box(fr, du, dv, sh, w + 0.78, 0.92, w + 0.78), fid);
      /* Mahkota kerawang gotik PUTIH di pangkal puncak menara + 8 rusuk besi tempa putih + 4 cincin horisontal + KAT_LATTICE putih berongga + salib puncak! */
      const spY0 = sh + 0.85, spH = H - spY0;
      KAT_LATTICE.push(setMeta(new THREE.CylinderGeometry(0.14, w * 0.43, spH, 8, 8, true).rotateY(Math.PI / 8 + fr.ry).translate(x, spY0 + spH / 2, z).toNonIndexed(), fid));
      for (let k = 0; k < 8; k++) {
        const a = Math.PI / 8 + fr.ry + k * Math.PI / 4, rB = w * 0.43;
        LMK.put(katSpireW, new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(x + Math.cos(a) * rB, spY0, z + Math.sin(a) * rB), new THREE.Vector3(x + Math.cos(a) * 0.14, H, z + Math.sin(a) * 0.14)), 2, 0.11, 4), fid);
        /* pinakel kerawang putih kecil mengelilingi mahkota pangkal spire */
        LMK.put(katSpireW, new THREE.ConeGeometry(0.24, 3.2, 4).translate(x + Math.cos(a) * (rB * 1.05), spY0 + 1.6, z + Math.sin(a) * (rB * 1.05)), fid);
      }
      for (const f of [0.22, 0.44, 0.66, 0.84]) {
        const rf = w * 0.43 * (1 - f) + 0.14 * f;
        LMK.put(katSpireW, new THREE.TorusGeometry(rf, 0.12, 5, 8).rotateX(Math.PI / 2).rotateY(Math.PI / 8 + fr.ry).translate(x, spY0 + spH * f, z), fid);
      }
      LMK.put(katSpireW, cyl(x, z, spY0, spH * 0.94, w * 0.12, 0.05, 6), fid);
      LMK.put(katSpireW, cyl(x, z, H - 0.2, 3.2, 0.09, 0.05, 6), fid);
      LMK.put(katSpireW, box(fr, du, dv, H + 1.65, 0.16, 0.16, 1.55), fid);
    };
    for (const s of [-1, 1]) tower(tu, s * tv, TW, 0.5, 27.5, 60, s * fr.v[1] > 0);
    LMK.put(katStone, ext([rect(fr, uMin, uMin + TW, -tv + TW / 2 - 0.01, tv - TW / 2 + 0.01)], NE, NE + 1.8), fid);
    tower((tr0 + tr1) / 2, 0, 3.6, NR - 2.6, NR + 2.8, 46, false); // Menara tengah Angelus Dei putih
    kat.h = NE; kat.hs = 3; Object.assign(FT[fid], { top: 66, hTxt: '60 m (Benteng Daud & Menara Gading), 46 m (Angelus Dei)', hSrc: 'Neo-Gotik 1901: batu sandstone madu-oker, atap tembaga patina hijau verdigris ber-dormer, 3 puncak besi tempa kerawang putih gading, Rosa Mistica, Plaza Katedral & Gua Maria.' });
    FT[fid].note = 'Neo-gotik 1901 (Dijkmans). Batu sandstone madu-oker, atap tembaga hijau verdigris ber-dormer segitiga, 3 menara kerawang besi putih 60 m & 46 m, Rosa Mistica, Plaza Katedral, tiang Merah-Putih, & Gua Maria.';
  }

  /* ===== MASJID ISTIQLAL (Silaban, 1961–1978 + Revitalisasi 2020 — REDESAIN 4-PILAR 100% AKURAT FOTO UDARA):
     Gedung induk travertine krem-putih berkolom sirip vertikal rapat tiap 2,6 m, 4 menara tangga sudut terbuka 6 lapis,
     dek podium atap putih bertingkat tempat Kubah Ø45 m putih mulus duduk rapat, Bangunan Pendahuluan berkisi kotak + tambur arkade kubah kecil,
     Pelataran Plaza Al-Fattah berlantai terakota hangat berkolonade putih 2 lapis, Portiko Gerbang Al-Fattah,
     Tanggul Kali Ciliwung + Jembatan Pejalan Kaki + Plaza Al-Fattah Timur + Terowongan Silaturahmi akurat OSM ===== */
  const isq = REC.b.find(r => r.id === 'r9627236'), hall = REC.p.find(p => p.id === ISQ.hall);
  if (isq && hall) { const fid = BID.get(isq.id), hring = orient(hall.r.map(pts2))[0], H = ISQ.hallH, FL = [0, 5.2, 10.4, 15.6, 20.8, 26];
    const isqMarble = patch(new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.42, metalness: 0.04 }), 'isqMar', sh => { hoverable(sh);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
        vec4 mp = texture2D(uWallPBR, vec2((vWPos.x + vWPos.z) * 0.25, vWPos.y * 0.35));
        diffuseColor.rgb *= (0.93 + 0.12 * mp.b) * (1.0 - 0.18 * wetAt(vWPos.xz));`);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uNight * vec3(1.22, 0.94, 0.56) * floodLight(normalize((vec4(normal, 0.0) * viewMatrix).xyz), vWPos, diffuseColor.rgb) * 1.45;'); });
    const isqRecess = patch(new THREE.MeshStandardMaterial({ color: 0x3b3835, roughness: 0.72, metalness: 0.08 }), 'isqRec', sh => { hoverable(sh);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uNight * vec3(1.10, 0.82, 0.42) * 0.42;'); });
    const isqGranite = patch(new THREE.MeshStandardMaterial({ color: 0x545960, roughness: 0.62, metalness: 0.08 }), 'isqGrn', hoverable);
    const isqTerra = patch(new THREE.MeshStandardMaterial({ color: 0xba785c, roughness: 0.76, metalness: 0.02 }), 'isqTer', sh => { hoverable(sh);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
        vec2 tUv = vWPos.xz * 0.28, tFw = max(fwidth(tUv), vec2(1e-4)), tF = abs(fract(tUv) - 0.5);
        float tFade = 1.0 - smoothstep(0.14, 0.36, max(tFw.x, tFw.y));
        float gT = mix(0.92, smoothstep(0.48 + tFw.x, 0.48 - tFw.x, tF.x) * smoothstep(0.48 + tFw.y, 0.48 - tFw.y, tF.y), tFade);
        diffuseColor.rgb *= (0.91 + 0.11 * gT) * (0.94 + 0.10 * vnoise(vWPos.xz * 0.12)) * (1.0 - 0.22 * wetAt(vWPos.xz));`); });
    const isqSteel = patch(new THREE.MeshStandardMaterial({ color: 0xbac2ca, roughness: 0.24, metalness: 0.76 }), 'isqStl', hoverable);
    const isqWater = patch(new THREE.MeshStandardMaterial({ color: 0x1689a4, roughness: 0.08, metalness: 0.16 }), 'isqWat', sh => { hoverable(sh);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.12, 0.64, 0.86) * (0.06 + uNight * 1.1);'); });
    const isqGlass = patch(new THREE.MeshStandardMaterial({ color: 0x26485e, roughness: 0.08, metalness: 0.18 }), 'isqGls', sh => { hoverable(sh);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uNight * vec3(1.15, 0.90, 0.56) * 0.65;'); });
    const isqGlow = patch(new THREE.MeshStandardMaterial({ color: 0xffeec8, roughness: 0.18, emissive: 0xffc864, emissiveIntensity: 0.06 }), 'isqGlw', sh => { hoverable(sh);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.40, 1.02, 0.52) * (0.04 + 1.45 * uNight);'); });
    hall.mh = 0; hall.c = '#44403b'; hall.stO = 4; LMSKIP.add('w850564209'); LMSKIP.add('w850564210');
    /* 1) Dinding fasad Gedung Induk & Bangunan Pendahuluan: deret sirip kolom marmer vertikal rapat tiap 2,6 m (persis foto udara 1 & 2!) */
    let isqEdgeI = 0;
    for (const e of edges(hring, 3.2)) { const D = 2.4, ef = e.fr, yJit = (isqEdgeI++ % 2) * 0.008;
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const isAnnex = (mx > 418 && mz > -1525); // Bangunan Pendahuluan sisi tenggara: kisi grid kotak putih
      const stepC = isAnnex ? 3.2 : 2.65;
      const nc = Math.max(2, Math.round(e.l / stepC));
      /* backing bayangan gelap di balik deret sirip marmer agar kedalaman fluted vertikal muncul tajam! */
      LMK.put(isqRecess, box(ef, e.l / 2, -0.35, -0.4, e.l + 0.1, H + 0.4, 0.55), fid);
      for (let i = 0; i <= nc; i++) {
        const s = e.l * i / nc;
        const isCorner = (i === 0 || i === nc);
        LMK.put(isqMarble, box(ef, s, -D * 0.72, -0.5, isCorner ? 1.45 : 0.76, H + 0.9, isCorner ? 2.4 : 2.1), fid);
      }
      if (isAnnex) {
        for (const y of FL.slice(1)) LMK.put(isqMarble, box(ef, e.l / 2, -D * 0.82, y - 0.42 + yJit, e.l + 2.2, 0.72, 1.8), fid);
      } else {
        /* 2 sabuk lantai halus tersembunyi di belakang sirip utama agar nuansa garis vertikal tetap dominan seperti foto asli */
        for (const y of [10.4, 20.8]) LMK.put(isqMarble, box(ef, e.l / 2, -D * 0.35, y - 0.35 + yJit, e.l + 0.8, 0.55, 0.95), fid);
      }
      /* Lis overstek atap putih lebar & bersih menjorok keluar + parapet tepi atap + deret lampu sorot atap */
      LMK.put(isqMarble, box(ef, e.l / 2, -D * 0.85, H - 0.5 + yJit, e.l + 2 * D + 1.2, 1.95, D + 2.4), fid);
      LMK.put(isqMarble, box(ef, e.l / 2, -D * 1.15, H + 1.42 + yJit, e.l + 2 * D + 1.0, 0.65, 0.52), fid);
      if (e.l > 22) {
        const nSt = Math.max(3, Math.floor(e.l / 12));
        for (let k = 1; k < nSt; k++) {
          const [sx, sz] = ef.P(e.l * k / nSt, -D * 0.6);
          LMK.put(isqSteel, cyl(sx, sz, H + 1.45, 2.2, 0.08, 0.05, 5), fid);
          LMK.put(isqGlow, new THREE.BoxGeometry(0.45, 0.22, 0.28).translate(sx, H + 3.65, sz), fid);
        }
      }
    }
    /* 2) Dek podium atap persegi bertingkat (w850564209) + 4 menara tangga sudut bergaleri horizontal 6 lapis (persis foto 2!) */
    const roofPlinth = REC.p.find(p => p.id === 'w850564209');
    if (roofPlinth) {
      const pr = orient(roofPlinth.r.map(pts2))[0];
      LMK.put(isqMarble, ext([pr], H + 0.2, ISQ.ringTop), fid);
      for (const e of edges(pr, 4)) {
        LMK.put(isqMarble, box(e.fr, e.l / 2, -0.35, ISQ.ringTop - 0.1, e.l + 1.6, 0.95, 0.72), fid);
      }
      /* 4 menara tangga sudut terbuka dengan 6 pelat lantai putih horizontal di setiap sudut gedung induk */
      const po = obbOf(pr);
      for (const su of [-1, 1]) for (const sv of [-1, 1]) {
        const cu = su * (po.L * 0.5 + 4.8), cv = sv * (po.W * 0.5 + 4.8);
        const [tx, tz] = po.P(cu, cv);
        if (!inRing(tx, tz, hring)) continue;
        LMK.put(isqRecess, box(po, cu, cv, 0, 7.6, H, 7.6), fid);
        for (let fl = 0; fl <= 6; fl++) LMK.put(isqMarble, box(po, cu, cv, fl * (H / 6), 8.4, 0.68, 8.4), fid);
        for (const a of [-1, 1]) for (const b of [-1, 1]) LMK.put(isqMarble, box(po, cu + a * 3.8, cv + b * 3.8, -0.4, 0.95, H + 0.8, 0.95), fid);
      }
    }
    /* 3) Portiko Pintu Masuk Utara-Timur (Gerbang Al-Fattah / VIP, persis foto 1 & 2!) */
    { const poH = obbOf(hring);
      const pEdge = edges(hring, 20).sort((a, b) => (a.a[1] + a.b[1]) - (b.a[1] + b.b[1]))[0];
      if (pEdge) {
        const ef = pEdge.fr, sMid = pEdge.l * 0.42;
        LMK.put(isqMarble, box(ef, sMid, -8.8, -0.4, 30.0, 1.15, 16.5), fid); // podium & tangga gerbang
        LMK.put(isqMarble, box(ef, sMid, -8.8, 8.2, 31.6, 1.55, 18.0), fid); // kanopi overstek putih datar
        LMK.put(isqMarble, box(ef, sMid, -8.8, 9.75, 29.8, 0.85, 16.2), fid); // parapet atap portiko
        LMK.put(isqGlass, box(ef, sMid, -4.6, 0.75, 22.0, 7.4, 6.2), fid); // lobi pintu kaca berbingkai
        for (let k = -3; k <= 3; k++) {
          LMK.put(isqMarble, box(ef, sMid + k * 4.4, -15.6, 0.75, 0.95, 7.5, 0.95), fid);
          LMK.put(isqMarble, box(ef, sMid + k * 4.4, -11.2, 0.75, 0.85, 7.5, 0.85), fid);
        }
      }
    }
    /* 4) Teras Raksasa + PLAZA AL-FATTAH INNER COURTYARD BERLANTAI TERAKOTA HANGAT + KOLONADE PUTIH 2 LAPIS! */
    { const R3 = orient(isq.r.map(pts2)), TOP = 3.6, outer = R3[0], holes = R3.slice(1);
      const inTer = (x, z) => inRing(x, z, outer) && !holes.some(h => inRing(x, z, h)) && !inRing(x, z, hring);
      LMK.put(isqMarble, ext([outer, ...holes], -0.5, TOP), fid);
      for (const r of R3) for (const e of edges(r, 4)) { const m = [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2];
        const sv = inTer(m[0] - e.n[0] * 3, m[1] - e.n[1] * 3) ? 1 : inTer(m[0] + e.n[0] * 3, m[1] + e.n[1] * 3) ? -1 : 0; if (!sv) continue;
        const nc = Math.max(2, Math.round(e.l / 4.2)), ef = e.fr;
        LMK.put(isqRecess, box(ef, e.l / 2, sv * 2.4, TOP, e.l, 7.2, 0.5), fid);
        for (let i = 0; i <= nc; i++) {
          LMK.put(isqMarble, box(ef, e.l * i / nc, sv * 1.1, TOP, 0.78, 7.2, 0.92), fid);
        }
        LMK.put(isqMarble, box(ef, e.l / 2, sv * 1.3, TOP + 3.4, e.l + 0.6, 0.55, 1.4), fid); // lantai tingkat 2 kolonade
        LMK.put(isqMarble, box(ef, e.l / 2, sv * 4.6, TOP + 7.2, e.l + 1.4, 0.98, 9.8), fid); // atap selasar putih
        LMK.put(isqMarble, box(ef, e.l / 2, sv * 0.2, TOP + 8.18, e.l + 1.2, 0.45, 0.42), fid);
      }
      /* Pelataran dalam (Plaza Al-Fattah): lantai batu TERAKOTA HANGAT eksak sesuai foto udara 1 & silaturahmi_0.jpg! */
      for (const hl of holes) {
        const hlCCW = hl.slice().reverse();
        const oH = obbOf(hlCCW);
        if (oH.L < 16 || oH.W < 12) continue;
        LMK.put(isqTerra, ext([hlCCW], 0.06, 0.40), fid);
        const fC = frame(oH.cx, oH.cz, oH.a);
        const insideHole = (x, z) => inRing(x, z, hlCCW) && !inRing(x, z, hring);
        for (const su of [-oH.L * 0.36, 0, oH.L * 0.36]) for (const sv of [-oH.W * 0.32, oH.W * 0.32]) {
          const [lx, lz] = fC.P(su, sv);
          if (!insideHole(lx, lz)) continue;
          LMK.put(isqGranite, cyl(lx, lz, 0.38, 0.55, 0.32, 0.22, 8), fid);
          LMK.put(isqSteel, cyl(lx, lz, 0.90, 4.4, 0.09, 0.06, 6), fid);
          LMK.put(isqGlow, new THREE.OctahedronGeometry(0.38, 0).translate(lx, 5.45, lz), fid);
        }
      }
      /* 5) REVITALISASI TANGGUL KALI CILIWUNG + JEMBATAN PEJALAN KAKI + PLAZA AL-FATTAH TIMUR + TEROWONGAN SILATURAHMI AKURAT OSM! */
      const cilRec = REC.w.find(w => w.id === 'w482170940');
      if (cilRec && cilRec.p) {
        const cPts = pts2(cilRec.p);
        for (let i = 0; i < cPts.length - 1; i++) {
          const a = cPts[i], b = cPts[i + 1];
          const mz = (a[1] + b[1]) * 0.5;
          if (mz < -1660 || mz > -1360) continue;
          const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
          if (l < 1) continue;
          const frW = frame((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, Math.atan2(b[1] - a[1], b[0] - a[0]));
          const hw = (cilRec.w || 14) * 0.5 + 0.65;
          for (const sd of [-1, 1]) {
            LMK.put(isqGranite, box(frW, 0, sd * hw, -0.4, l + 0.8, 1.55, 1.35), fid); // turap batu andesit Ciliwung
            LMK.put(isqMarble, box(frW, 0, sd * (hw + 1.15), 0.05, l + 0.4, 0.24, 2.2), fid); // promenade tepi sungai
          }
        }
      }
      /* Jembatan Pejalan Kaki Al-Fattah menyeberangi Kali Ciliwung di (489, -1518) sesuai footway OSM w508138526/w168977869 */
      { const fBr = frame(489.5, -1517.5, -0.52);
        LMK.put(isqMarble, box(fBr, 0, 0, 0.95, 22.0, 0.58, 8.8), fid);
        LMK.put(isqGranite, box(fBr, 0, 0, 1.52, 22.0, 0.14, 7.6), fid);
        for (const sd of [-1, 1]) {
          LMK.put(isqMarble, box(fBr, 0, sd * 4.2, 1.52, 22.0, 1.05, 0.42), fid);
          LMK.put(isqGlow, box(fBr, 0, sd * 4.42, 1.32, 20.5, 0.16, 0.14), fid);
        }
        /* Bundaran pelataran batu Plaza Al-Fattah Timur + 4 lampu taman */
        const [px, pz] = [522.0, -1494.0];
        LMK.put(isqMarble, cyl(px, pz, 0.04, 0.16, 12.8, 12.8, 32), fid);
        LMK.put(isqGranite, new THREE.TorusGeometry(4.4, 0.32, 6, 24).rotateX(Math.PI / 2).translate(px, 0.34, pz), fid);
        window.__EXTRA_SHRUBS = window.__EXTRA_SHRUBS || [];
        window.__EXTRA_SHRUBS.push([px, 0.18, pz, 1.2, 1.85, 1.25, 1.85, 0.22, 0.50, 0.16]);
        for (const [bx, bz, sc] of [[505,-1476,1.3],[516,-1466,1.4],[532,-1452,1.3],[511,-1525,1.25],[503,-1542,1.3],[496,-1558,1.25],[486,-1578,1.3],[478,-1598,1.25]]) {
          window.__EXTRA_SHRUBS.push([bx, 0.06, bz, bx * 0.31, sc, sc * 0.9, sc, 0.24, 0.52, 0.17]);
        }
      }
      /* Kanopi Revitalisasi Plaza Al-Fattah Timur (w1502926933) */
      { const kPl = REC.b.find(r => r.id === 'w1502926933');
        if (kPl) { const kfid = BID.get(kPl.id) ?? fid, kring = orient(kPl.r.map(pts2))[0], ko = obbOf(kring);
          LMK.put(isqGranite, ext([kring], -0.2, 0.25), kfid);
          LMK.put(isqMarble, ext([kring], 3.85, 4.35), kfid);
          for (const e of edges(kring, 5)) {
            const nC = Math.max(2, Math.round(e.l / 7.5));
            for (let i = 0; i <= nC; i++) LMK.put(isqSteel, cyl(...e.fr.P(e.l * i / nC, 0.4), 0.25, 3.65, 0.16, 0.16, 8), kfid);
          }
          LMK.put(isqGlow, box(ko, 0, 0, 3.74, ko.L * 0.72, 0.12, ko.W * 0.18), kfid);
        }
      }
      /* TEROWONGAN SILATURAHMI AKURAT OSM (w958457869 sisi Istiqlal [531.5,-1610.5] <-> w958457867 sisi Katedral [568.2,-1604.4]):
         Paviliun pintu turun kaca-travertine modern hasil revitalisasi 2021, 100% BEBAS Jl. Katedral! */
      for (const [tx, tz, tang] of [[531.5, -1610.5, -1.08], [568.2, -1604.4, -1.08]]) {
        const fS = frame(tx, tz, tang);
        LMK.put(isqGranite, box(fS, 0, 0, -0.2, 11.2, 0.42, 5.4), fid);
        LMK.put(isqMarble, box(fS, -4.6, 0, 0.22, 1.4, 3.6, 4.8), fid);
        LMK.put(isqMarble, box(fS, 4.6, 0, 0.22, 1.4, 3.6, 4.8), fid);
        LMK.put(isqGlass, box(fS, 0, 0, 0.35, 8.2, 3.3, 4.2), fid);
        LMK.put(isqMarble, box(fS, 0, 0, 3.75, 11.8, 0.46, 5.8), fid);
        LMK.put(isqGlow, box(fS, 0, 0, 3.64, 9.2, 0.14, 3.6), fid);
      }
    }
    /* 6) KUBAH KECIL BANGUNAN PENDAHULUAN (w850564207): tambur arkade putih berjendela gelap + kubah putih mulus + mastaka bulan sabit (persis foto 1 & 2!) */
    { const sd = REC.p.find(p => p.id === 'w850564207'); if (sd) { LMSKIP.add(sd.id); const [x, z] = centroid(pts2(sd.r[0])), R = Math.max(4.8, Math.sqrt(Math.abs(areaR(pts2(sd.r[0]))) / Math.PI));
      const dBase = H - 2.0, dH = 9.2;
      /* Tambur kotak-oktagonal putih dengan celah jendela arkade gelap khas Bangunan Pendahuluan */
      LMK.put(isqRecess, box(frame(x, z, -0.4), 0, 0, dBase, R * 1.85, dH, R * 1.85), fid);
      const frS = frame(x, z, -0.4);
      for (const su of [-1, 1]) for (const sv of [-1, 1]) LMK.put(isqMarble, box(frS, su * R * 0.92, sv * R * 0.92, dBase, 1.15, dH + 0.5, 1.15), fid);
      for (const sd2 of [-1, 1]) for (const k of [-0.38, 0.38]) {
        LMK.put(isqMarble, box(frS, k * R * 1.85, sd2 * R * 0.92, dBase, 0.65, dH, 0.72), fid);
        LMK.put(isqMarble, box(frS, sd2 * R * 0.92, k * R * 1.85, dBase, 0.72, dH, 0.65), fid);
      }
      LMK.put(isqMarble, box(frS, 0, 0, dBase + dH * 0.45, R * 2.05, 0.65, R * 2.05), fid);
      LMK.put(isqMarble, box(frS, 0, 0, dBase + dH, R * 2.15, 0.95, R * 2.15), fid);
      LMK.put(isqMarble, cyl(x, z, dBase + dH + 0.85, 1.25, R * 0.96, R * 0.96, 28), fid);
      LMK.put(domeW, new THREE.SphereGeometry(R * 1.04, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.56).translate(x, dBase + dH + 1.85, z), fid);
      const topS = dBase + dH + 1.85 + R * 1.04;
      LMK.put(isqSteel, cyl(x, z, topS - 0.1, 3.2, 0.11, 0.05, 8), fid);
      LMK.put(isqSteel, ORN.crescent(0.85, 0.14).translate(x, topS + 3.4, z), fid);
      LMK.put(isqSteel, ORN.star5(0.32, 0.14, 0.12).translate(x + 0.35, topS + 3.55, z), fid); } }
  }
  /* ===== LENGGANG JAKARTA MONAS / PARKIR IRTI (w1160194171, w1160194172, w1160194174):
     Redesain penuh paviliun kuliner & cenderamata terbuka mengikuti poligon OSM: lantai plaza batu, tiang H baja di atas umpak beton + siku penopang,
     atap baja rangka truss + plafon bilah kayu hangat, atap monitor clerestory berventilasi silang + turbin ventilasi, kios modular berwarna khas Jakarta,
     meja-bangku makan kayu komunal, lampu gantung hangat, & bak tanaman keliling ===== */
  if (LENGGANG.length) {
    const STALL_PAL = [0xc95b3c, 0xd89b38, 0x2f7a73, 0x54784b, 0xb8463e, 0x3b6088, 0xc77e3e];
    const V2 = (a, b) => new THREE.Vector2(a, b);
    const ventGeo = new THREE.LatheGeometry([V2(0.01, 0), V2(0.24, 0), V2(0.22, 0.22), V2(0.38, 0.38), V2(0.36, 0.62), V2(0.22, 0.78), V2(0.01, 0.82)], 10);
    for (const lg of LENGGANG) {
      const { rings, id: fid, seed } = lg, ring = rings[0], o = obbOf(ring);
      const uv = ring.map(([x, z]) => [(x - o.cx) * o.u[0] + (z - o.cz) * o.u[1], (x - o.cx) * o.v[0] + (z - o.cz) * o.v[1]]);
      const u0 = Math.min(...uv.map(p => p[0])), u1 = Math.max(...uv.map(p => p[0])), v0 = Math.min(...uv.map(p => p[1])), v1 = Math.max(...uv.map(p => p[1]));
      const EAVE = 4.45, DECK = 4.78;
      /* 1) pelat plaza batu paving + lis tepi + atap utama berlapis (plafon kayu hangat + dek arsitektural terang) */
      LMK.put(stoneLM, ext([ring], 0, 0.18), fid);
      LMK.put(woodLM, ext([ring], EAVE - 0.08, EAVE + 0.04), fid);
      LMK.put(stoneLM, ext([ring], EAVE + 0.04, DECK), fid);
      /* 2) kolom baja ber-umpak beton + siku penyangga (knee brace) + balok lis keliling + papan aksen Betawi & bak tanaman tepi */
      for (const e of edges(ring, 2.2)) {
        const ef = e.fr, nCol = Math.max(1, Math.round(e.l / 5.2));
        LMK.put(spireM, box(ef, e.l / 2, 0.12, EAVE - 0.12, e.l + 0.25, 0.62, 0.32), fid); // balok lis baja tepi atap
        LMK.put(marble, box(ef, e.l / 2, 0.02, DECK - 0.14, e.l + 0.34, 0.2, 0.42), fid); // lis putih arsitektural tepi atas
        LMK.put(woodLM, box(ef, e.l / 2, 0.36, EAVE - 0.2, e.l, 0.16, 0.28), fid); // list kayu bawah lis
        for (let i = 0; i <= nCol; i++) {
          const s = e.l * i / nCol, [px, pz] = ef.P(s, 0.42);
          LMK.put(stoneLM, box(ef, s, 0.42, 0.18, 0.58, 0.68, 0.58), fid); // umpak beton
          LMK.put(spireM, box(ef, s, 0.42, 0.86, 0.24, EAVE - 0.94, 0.24), fid); // kolom baja H
          if (i < nCol) {
            const sm = s + (e.l / nCol) * 0.5;
            for (const sd of [-1, 1]) {
              const pA = ef.P3(s + (sd > 0 ? 0.1 : e.l / nCol - 0.1), 0.42, EAVE - 0.95);
              const pB = ef.P3(s + (sd > 0 ? 0.95 : e.l / nCol - 0.95), 0.42, EAVE - 0.16);
              LMK.put(spireM, new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(...pA), new THREE.Vector3(...pB)), 2, 0.065, 5), fid);
            }
            if (e.l / nCol > 3.4) {
              LMK.put(stoneLM, box(ef, sm, 0.55, 0.18, e.l / nCol - 1.5, 0.52, 0.65), fid);
              LMK.putC(stallLM, box(ef, sm, 0.55, 0.68, e.l / nCol - 1.75, 0.36, 0.48), fid, 0x456e3e); // tanaman perdu
              /* lampu gantung hangat di kolonnade luar agar terasa hidup siang & malam */
              const [lx, lz] = ef.P(sm, 0.65);
              LMK.put(lampLM, new THREE.SphereGeometry(0.15, 7, 5).translate(lx, EAVE - 0.72, lz), fid);
            }
          }
        }
      }
      /* 3) grid struktural interior: atap monitor galeri terakota MENERUS sepanjang sayap (bukan kotak-kotak terpisah), rangka truss baja, kios modular berwarna & meja makan komunal */
      const stepU = 6.2, stepV = 6.6;
      const insideAll = (cu, cv, hu, hv) => [[-hu, -hv], [hu, -hv], [hu, hv], [-hu, hv], [0, 0]].every(([du, dv]) => inRing(...o.P(cu + du, cv + dv), ring));
      let bayIdx = 0;
      for (let u = u0 + 3.1; u < u1 - 2.0; u += stepU) {
        let rowIdx = 0;
        for (let v = v0 + 3.3; v < v1 - 2.0; v += stepV) {
          rowIdx++; bayIdx++;
          if (!insideAll(u, v, 2.3, 2.3)) continue;
          const [bx, bz] = o.P(u, v);
          /* balok truss baja melintang & lampu gantung hangat di bawah plafon */
          LMK.put(spireM, box(o, u, v, EAVE - 0.48, stepU - 0.2, 0.16, 0.16), fid);
          LMK.put(spireM, box(o, u, v, EAVE - 0.48, 0.16, 0.16, stepV - 0.2), fid);
          LMK.put(spireM, cyl(bx, bz, EAVE - 1.15, 0.95, 0.025, 0.025, 5), fid);
          LMK.put(goldM, new THREE.ConeGeometry(0.32, 0.24, 8).translate(bx, EAVE - 1.12, bz), fid);
          LMK.put(lampLM, new THREE.SphereGeometry(0.15, 8, 6).translate(bx, EAVE - 1.24, bz), fid);
          /* atap monitor pelana terakota MENERUS antar-bay (ml = stepU + 0.12 agar bubungan menyatu panjang rapi) */
          const hasPrev = insideAll(u - stepU, v, 2.3, 2.3), hasNext = insideAll(u + stepU, v, 2.3, 2.3);
          const mw = 4.9, ml = stepU + (hasPrev || hasNext ? 0.12 : -0.4), yC0 = DECK, yC1 = DECK + 0.78, yTop = DECK + 2.05;
          for (const su of [-1, 1]) for (const sv of [-1, 1]) LMK.put(spireM, box(o, u + su * (ml / 2 - 0.15), v + sv * (mw / 2 - 0.15), yC0, 0.16, yC1 - yC0, 0.16), fid);
          LMK.put(winIsq, box(o, u, v, yC0 + 0.08, ml - 0.25, yC1 - yC0 - 0.14, mw - 0.32), fid); // pita clerestory menyala hangat
          const mf = frame(bx, bz, o.a);
          const mg = gable(mf, -ml / 2, ml / 2, mw / 2, yC1, yTop, hasPrev && hasNext ? 0.02 : 0.35);
          LMK.put(tileM, mg.roof, fid); // atap pelana terakota hangat seragam tepat di atas clerestory bay ini
          if (!hasPrev || !hasNext) LMK.put(woodLM, mg.ends, fid);
          LMK.put(marble, box(o, u, v, yTop - 0.01, ml + 0.25, 0.16, 0.22), fid); // nok bubungan terang
          if (bayIdx % 2 === 0) LMK.put(spireM, ventGeo.clone().translate(bx, yTop + 0.08, bz), fid); // turbin ventilasi atap
          /* baris bergantian: kios kuliner & suvenir modular berwarna vs koridor meja-bangku makan kayu komunal */
          if ((rowIdx + Math.floor(seed)) % 2 === 0) {
            for (const sd of [-1, 1]) {
              const kv = v + sd * 1.25, kCol = STALL_PAL[(bayIdx * 3 + (sd > 0 ? 1 : 0)) % STALL_PAL.length];
              LMK.putC(stallLM, box(o, u, kv - sd * 0.8, 0.18, 4.2, 2.75, 0.22), fid, kCol);
              for (const su of [-1, 1]) LMK.putC(stallLM, box(o, u + su * 2.0, kv, 0.18, 0.2, 2.75, 1.7), fid, kCol);
              LMK.put(marble, box(o, u, kv + sd * 0.72, 0.18, 4.0, 0.98, 0.56), fid);
              LMK.put(woodLM, box(o, u, kv + sd * 0.76, 1.16, 4.15, 0.08, 0.68), fid);
              LMK.putC(stallLM, box(o, u, kv + sd * 0.88, 2.38, 4.3, 0.56, 0.32), fid, kCol);
              LMK.put(lampLM, box(o, u, kv + sd * 0.92, 2.52, 3.1, 0.26, 0.08), fid);
              LMK.put(tileM, box(o, u, kv + sd * 1.08, 2.92, 4.4, 0.12, 0.72), fid);
            }
          } else {
            for (const su of [-1.35, 1.35]) {
              LMK.put(woodLM, box(o, u + su, v, 0.88, 1.8, 0.1, 1.0), fid);
              for (const lx of [-0.68, 0.68]) LMK.put(spireM, box(o, u + su + lx, v, 0.18, 0.1, 0.7, 0.82), fid);
              for (const sv of [-0.82, 0.82]) LMK.put(woodLM, box(o, u + su, v + sv, 0.52, 1.75, 0.08, 0.36), fid);
            }
          }
        }
      }
      FT[fid].note = 'Lenggang Jakarta Monas (IRTI): paviliun kuliner & cenderamata dengan rangka baja truss, atap monitor clerestory berventilasi silang, kios modular berwarna, & area makan komunal.';
    }
  }
  /* ===== MENARA BCA (RTKL, 2008): 230 m, 56 lantai, kaca curtain wall (grand-indonesia.com, Wikipedia). Badan dari generator menara
     (podium → badan → mahkota diinset), di sini ditambah mahkota kisi baja 7 m dan papan nama "BCA" geometri ekstrusi di dua muka terlebar.
     Huruf: bentuk blok sederhana (bukan aset logo resmi), biru BCA, menyala putih-biru saat malam ===== */
  const bca = REC.b.find(r => r.n === 'Menara BCA');
  if (bca && bca.topRing) { const fid = BID.get(bca.id), top = bca.topRing, H = bca.h;
    const logoM = patch(new THREE.MeshStandardMaterial({ color: 0x0b5cb8, roughness: 0.35, metalness: 0.2 }), 'bcaLogo', sh => { hoverable(sh);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uNight * vec3(0.35, 0.7, 2.2);'); });
    const sl = (pts, holes = []) => { const f = p => new THREE.Vector2(p[0] + p[1] * 0.16, p[1]); const sh = new THREE.Shape(pts.map(f)); holes.forEach(h => sh.holes.push(new THREE.Path(h.map(f)))); return sh; };
    const GLY = [sl([[0, 0], [0.62, 0], [0.8, 0.12], [0.8, 0.4], [0.68, 0.5], [0.78, 0.6], [0.78, 0.88], [0.62, 1], [0, 1]], [[[0.18, 0.14], [0.58, 0.14], [0.62, 0.2], [0.62, 0.37], [0.58, 0.42], [0.18, 0.42]], [[0.18, 0.58], [0.56, 0.58], [0.6, 0.63], [0.6, 0.8], [0.56, 0.86], [0.18, 0.86]]]),
      sl([[0.8, 0.22], [0.6, 0], [0.2, 0], [0, 0.2], [0, 0.8], [0.2, 1], [0.6, 1], [0.8, 0.78], [0.62, 0.78], [0.54, 0.84], [0.26, 0.84], [0.18, 0.76], [0.18, 0.24], [0.26, 0.16], [0.54, 0.16], [0.62, 0.22]]),
      sl([[0, 0], [0.19, 0], [0.26, 0.27], [0.56, 0.27], [0.62, 0], [0.82, 0], [0.52, 1], [0.32, 1]], [[[0.3, 0.42], [0.52, 0.42], [0.41, 0.8]]])];
    const word = mergeGeometries(GLY.map((g, i) => { const e = new THREE.ExtrudeGeometry(g, { depth: 0.06, bevelEnabled: false, curveSegments: 1 }).translate(i * 1.02 - 1.45, 0, 0); e.deleteAttribute('uv'); return e.toNonIndexed(); }));
    const E = edges(top, 6).sort((a, b) => b.l - a.l), used = [];
    for (const e of E) { if (used.some(u => u.n[0] * e.n[0] + u.n[1] * e.n[1] > 0.5)) continue; used.push(e); if (used.length > 3) break;
      const S = Math.min(7.5, e.l / 3.6), X = new THREE.Vector3(-e.t[0], 0, -e.t[1]), Z = new THREE.Vector3(e.n[0], 0, e.n[1]), [x, z] = e.fr.P(e.l / 2, -0.35);
      const g = word.clone().scale(S, S, S).applyMatrix4(new THREE.Matrix4().makeBasis(X, new THREE.Vector3(0, 1, 0), Z)).translate(x, H - S - 3.2, z); LMK.put(logoM, g, fid); }
    for (const e of edges(top, 2)) { const [x0, z0] = e.fr.P(0, -0.15), [x1, z1] = e.fr.P(e.l, -0.15); // mahkota kisi 7 m di atas parapet
      LATTICE.push(setMeta(tris(quad([x0, H + 0.9, z0], [x1, H + 0.9, z1], [x1, H + 7.5, z1], [x0, H + 7.5, z0])), fid)); LMK.put(spireM, box(e.fr, e.l / 2, -0.15, H + 7.5, e.l + 0.3, 0.45, 0.45), fid); }
    Object.assign(FT[fid], { top: H + 12, hTxt: '230 m (56 lantai)', hSrc: 'grand-indonesia.com / Wikipedia: 230 m, 56 lantai; mahkota & papan nama: interpretasi' }); }

  /* ===== GRAND INDONESIA SHOPPING TOWN (RTKL Associates, 2007):
     Kompleks ritel mewah terpadu paling ikonik di jantung Bundaran HI — terdiri atas:
     1) East Mall (w120691243): podium ritel mewah 8 lantai (35 m) + crown 40 m berlapis batu travertine sampanye, etalase double-height bercahaya,
        kanopi porte-cochere melengkung di muka Thamrin/Sudirman & utara (Jl. H.M. Saleh Ishak), kubah skylight atrium timur & rooftop deck.
     2) West Mall (w120691365): podium ritel 8 lantai (36 m) + blok parkir bertingkat & CGV 5 lantai mundur (36→56 m) berkisi louver aluminium,
        rotunda kaca melingkar ikonik di sudut barat-laut (Main Lobby West Mall) bermahkota halo LED, skylight Fountain Atrium & drop-off plaza.
     3) Skybridge 5 Lantai (w168526553): jembatan ritel tertutup melayang (y = 11,5→34,5 m) melintasi Jl. Teluk Betung yang menghubungkan
        West Mall & East Mall, berdinding kaca panoramik penuh + rangka baja diagonal + plafon ber-cove LED + skylight memanjang. ===== */
  {
    const giParent = REC.b.find(r => r.id === 'w974882100');
    const giEast = REC.p.find(p => p.id === 'w120691243');
    const giWest = REC.p.find(p => p.id === 'w120691365');
    const giSky = REC.p.find(p => p.id === 'w168526553');
    if (giEast && giWest && giSky) {
      const fid = giParent ? BID.get(giParent.id) : -1;
      LMSKIP.add('w120691243'); LMSKIP.add('w120691365'); LMSKIP.add('w168526553');
      const _poS = { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -1 };
      const _poM = { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2 };
      const _poG = { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 2 };
      const _poL = { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 };
      const giTrav = patch(new THREE.MeshStandardMaterial({ color: 0xe2d8c5, roughness: 0.48, metalness: 0.08, ..._poS }), 'giTrav', sh => { hoverable(sh);
        sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
          { vec4 wp = texture2D(uWallPBR, vec2(vWPos.x + vWPos.z, vWPos.y) * 0.25);
            float bC = vWPos.y / 4.35, bFw = max(fwidth(bC), 1e-4);
            float band = mix(0.92, smoothstep(0.0, 0.06 + bFw, abs(fract(bC) - 0.5)), 1.0 - smoothstep(0.14, 0.36, bFw));
            diffuseColor.rgb *= (0.91 + 0.14 * wp.b) * (0.92 + 0.08 * band) * (1.0 - 0.20 * wetAt(vWPos.xz)); }`); });
      const giChamp = patch(new THREE.MeshStandardMaterial({ color: 0xcab692, roughness: 0.34, metalness: 0.56, ..._poM }), 'giChamp', hoverable);
      const giDark = patch(new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.42, metalness: 0.48, ..._poM }), 'giDark', hoverable);
      const giLouver = patch(new THREE.MeshStandardMaterial({ color: 0x8d887e, roughness: 0.52, metalness: 0.35, ..._poM }), 'giLouver', sh => { hoverable(sh);
        sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
          { float lvC = vWPos.y * 1.45, lvFw = max(fwidth(lvC), 1e-4);
            float lv = mix(0.50, smoothstep(0.18 - lvFw, 0.35 + lvFw, abs(fract(lvC) - 0.5)), 1.0 - smoothstep(0.12, 0.32, lvFw));
            diffuseColor.rgb *= (0.68 + 0.32 * lv); }`); });
      const giGlass = patch(new THREE.MeshStandardMaterial({ color: 0x203548, roughness: 0.09, metalness: 0.10, ..._poG }), 'giGlass', sh => { hoverable(sh);
        sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
          vec2 _giUv = vec2((vWPos.x + vWPos.z) * 0.34, vWPos.y * 0.28);
          vec2 _giFw = max(fwidth(_giUv), vec2(1e-4)), _giF = abs(fract(_giUv) - 0.5);
          float _giFade = 1.0 - smoothstep(0.08, 0.26, max(_giFw.x, _giFw.y));
          float _giMull = mix(0.14, max(smoothstep(0.45 - _giFw.x * 0.75, 0.45 + _giFw.x * 0.75, _giF.x), smoothstep(0.43 - _giFw.y * 0.75, 0.43 + _giFw.y * 0.75, _giF.y)), _giFade);
          diffuseColor.rgb = mix(diffuseColor.rgb, srgb(vec3(0.46, 0.44, 0.39)), _giMull * 0.45);`);
        sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, max(roughnessFactor, 0.34), (1.0 - smoothstep(0.38, 1.15, uZoom)) * 0.72);`);
        sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { vec2 cell = floor(_giUv);
            float lit = mix(0.46, step(0.46, hash12(cell + 17.3)), _giFade);
            float lv = mix(0.82, 0.65 + 0.35 * hash12(cell * 1.9), _giFade);
            totalEmissiveRadiance += uNight * (1.0 - _giMull) * mix(vec3(0.03, 0.04, 0.05), vec3(0.68, 0.54, 0.34) * lv, lit); }`); });
      const giShop = patch(new THREE.MeshStandardMaterial({ color: 0x324352, roughness: 0.09, metalness: 0.10, ..._poG }), 'giShop', sh => { hoverable(sh);
        sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
          float _gsU = (vWPos.x + vWPos.z) * 0.22, _gsFw = max(fwidth(_gsU), 1e-4);
          float _gsFade = 1.0 - smoothstep(0.10, 0.30, _gsFw);
          float _gsMull = mix(0.10, smoothstep(0.46 - _gsFw * 0.75, 0.46 + _gsFw * 0.75, abs(fract(_gsU) - 0.5)), _gsFade);
          diffuseColor.rgb = mix(diffuseColor.rgb, srgb(vec3(0.52, 0.48, 0.41)), _gsMull * 0.40);`);
        sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, max(roughnessFactor, 0.34), (1.0 - smoothstep(0.38, 1.15, uZoom)) * 0.72);`);
        sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { float bay = floor(_gsU);
            float lit = mix(0.76, 0.55 + 0.45 * hash11(bay * 7.1 + 3.2), _gsFade);
            totalEmissiveRadiance += uNight * (1.0 - _gsMull) * vec3(0.82, 0.66, 0.42) * lit; }`); });
      const giSkyG = patch(new THREE.MeshStandardMaterial({ color: 0x4f7490, roughness: 0.08, metalness: 0.10, transparent: true, opacity: 0.84, depthWrite: false }), 'giSkyG', sh => { hoverable(sh);
        sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.62, 0.5, 0.32) * uNight * 0.65;'); });
      const giGlow = patch(new THREE.MeshStandardMaterial({ color: 0xfff0cf, roughness: 0.2, emissive: 0xffd180, emissiveIntensity: 0.06, ..._poL }), 'giGlow', sh => { hoverable(sh);
        sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.15, 0.88, 0.45) * (0.04 + 1.15 * uNight);'); });
      const giRoof = patch(new THREE.MeshStandardMaterial({ color: 0x6b6c6a, roughness: 0.84, metalness: 0.04, ..._poS }), 'giRoof', hoverable);
      const giPool = patch(new THREE.MeshStandardMaterial({ color: 0x1e88a8, roughness: 0.12, metalness: 0.15 }), 'giPool', sh => { hoverable(sh);
        sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.14, 0.58, 0.78) * uNight * 0.9;'); });

      const rEast = orient(giEast.r.map(pts2))[0];
      const rWest = orient(giWest.r.map(pts2))[0];
      const rSky = orient(giSky.r.map(pts2))[0];
      const nearbyB = ['w120691276', 'w492250605', 'w1340527906', 'w1509577460'].map(id0 => REC.b.find(b => b.id === id0)).filter(Boolean).map(b => orient(b.r.map(pts2))[0]);
      const giAll = [rEast, rWest, rSky, ...nearbyB];
      const isOuterEdge = (ring, a, b, skipSelf) => {
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 3.5) return null;
        const tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l;
        let nx = tz, nz = -tx;
        const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        if (inRing(mx + nx * 0.4, mz + nz * 0.4, ring)) { nx = -nx; nz = -nz; }
        for (const or of giAll) {
          if (or === skipSelf) continue;
          if (inRing(mx + nx * 3.5, mz + nz * 3.5, or) || inRing(mx + nx * 10, mz + nz * 10, or)) return null;
        }
        return { a, b, l, mx, mz, tx, tz, nx, nz, fr: frame(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0])) };
      };
      const insetPoly = (ring, d) => {
        const n = ring.length;
        return ring.map((p, i) => {
          const a = ring[(i - 1 + n) % n], b = ring[(i + 1) % n];
          const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
          const n1 = [(p[1] - a[1]) / l1, -(p[0] - a[0]) / l1], n2 = [(b[1] - p[1]) / l2, -(b[0] - p[0]) / l2];
          let mx = n1[0] + n2[0], mz = n1[1] + n2[1]; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
          const k = d / Math.max(0.55, mx * n1[0] + mz * n1[1]);
          return [p[0] - mx * k, p[1] - mz * k];
        });
      };
      /* helper artikulasi fasad ritel mewah Grand Indonesia pada tepi luar yang bebas halangan */
      const articulateMallEdge = (e, yTop, flH, isUpperPark = false) => {
        const signN = ((e.fr.v[0] * e.nx + e.fr.v[1] * e.nz) >= 0) ? 1 : -1;
        /* etalase kaca double-height lantai dasar + lis sampanye + brow canopy */
        if (!isUpperPark && e.l >= 7) {
          LMK.put(giShop, box(e.fr, e.l / 2, signN * 0.22, 0.35, e.l - 1.2, 6.8, 0.24), fid);
          LMK.put(giChamp, box(e.fr, e.l / 2, signN * 0.42, 7.2, e.l - 0.4, 0.45, 0.65), fid);
          LMK.put(giGlow, box(e.fr, e.l / 2, signN * 0.55, 7.12, e.l - 0.8, 0.14, 0.22), fid);
          /* pilaster vertikal batu travertine & kolom pembagi etalase tiap 6,5 m */
          const step = Math.max(5.5, e.l / Math.max(2, Math.round(e.l / 6.8)));
          for (let u = 0.6; u <= e.l - 0.4; u += step) {
            LMK.put(giTrav, box(e.fr, u, signN * 0.32, 0, 0.85, yTop, 0.52), fid);
            LMK.put(giChamp, box(e.fr, u, signN * 0.52, 7.4, 0.18, yTop - 8.2, 0.16), fid);
          }
          /* pita jendela ritel kaca berbingkai sampanye + spandrel horisontal per lantai (Lt. 3..7) */
          for (let y = 8.4; y < yTop - 2.6; y += flH) {
            LMK.put(giGlass, box(e.fr, e.l / 2, signN * 0.18, y, e.l - 0.9, flH * 0.56, 0.2), fid);
            LMK.put(giChamp, box(e.fr, e.l / 2, signN * 0.34, y + flH * 0.58, e.l - 0.3, 0.36, 0.46), fid);
          }
          /* lis mahkota atap & cove LED hangat */
          LMK.put(giChamp, box(e.fr, e.l / 2, signN * 0.52, yTop - 0.55, e.l + 0.3, 0.72, 0.88), fid);
          LMK.put(giGlow, box(e.fr, e.l / 2, signN * 0.72, yTop - 0.68, e.l - 0.4, 0.18, 0.24), fid);
        }
      };

      /* ===== 1) GRAND INDONESIA EAST MALL (w120691243) ===== */
      const EH = 35.2, ECROWN = 40.2;
      LMK.put(giTrav, ext([rEast], 0, EH), fid);
      LMK.put(giRoof, ext([rEast], EH, EH + 0.35), fid);
      /* parapet atap keliling East Mall + blok crown & ruang mekanikal mundur di bagian selatan */
      for (let i = 0; i < rEast.length; i++) {
        const a = rEast[i], b = rEast[(i + 1) % rEast.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l < 1.5) continue;
        const frE = frame(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
        LMK.put(giDark, box(frE, l / 2, 0, EH + 0.2, l + 0.2, 1.35, 0.55), fid);
        const oe = isOuterEdge(rEast, a, b, rEast);
        if (oe) articulateMallEdge(oe, EH, 4.35, false);
      }
      /* East Mall Upper Retail/Entertainment Crown + Skylight Kubah Atrium Timur (di sayap selatan-barat East Mall yg lapang) */
      { const fEA = frame(-620, 1384, -0.74);
        LMK.put(giTrav, box(fEA, 0, 0, EH, 52, ECROWN - EH, 26), fid);
        LMK.put(giLouver, box(fEA, 0, 0, EH + 0.8, 52.5, ECROWN - EH - 1.4, 26.5), fid);
        LMK.put(giChamp, box(fEA, 0, 0, ECROWN - 0.3, 53.2, 0.55, 27.2), fid);
        /* skylight kubah kaca beriga baja di atas Atrium East Mall */
        LMK.put(giSkyG, new THREE.SphereGeometry(11.5, 22, 10, 0, Math.PI * 2, 0, Math.PI * 0.48).scale(1.35, 0.45, 0.88).rotateY(fEA.ry).translate(-620, ECROWN + 0.1, 1384), fid);
        for (let k = -3; k <= 3; k++) LMK.put(giChamp, box(fEA, k * 4.2, 0, ECROWN + 0.1, 0.28, 3.8, 19.5), fid);
      }
      /* Porte-Cochere Drop-Off Mewah East Mall:
         (a) Pintu Utama Utara menghadap Jl. H.M. Saleh Ishak / Kebon Kacang (-630, 1217.5)
         (b) Pintu Utama Timur menghadap Jl. M.H. Thamrin / Bundaran HI (-527, 1424) */
      const addPorteCochere = (cx, cz, nx, nz, w, d, y = 7.4) => {
        const ang = Math.atan2(nx, -nz); // u sejajar dinding, v ke arah luar (nx, nz)
        const fp = frame(cx, cz, ang);
        const sn = (fp.v[0] * nx + fp.v[1] * nz) >= 0 ? 1 : -1;
        /* kanopi melayang bergaya modern mewah (rangka baja gelap + kaca bening + bingkai sampanye + lampu cove bawah) */
        LMK.put(giChamp, box(fp, 0, sn * (d / 2), y, w, 0.52, d), fid);
        LMK.put(giSkyG, box(fp, 0, sn * (d / 2), y + 0.35, w - 1.2, 0.14, d - 1.2), fid);
        LMK.put(giGlow, box(fp, 0, sn * (d / 2), y - 0.08, w - 1.6, 0.12, d - 1.6), fid);
        LMK.put(giDark, box(fp, 0, sn * (d - 0.15), y + 0.1, w + 0.4, 0.72, 0.32), fid);
        for (const sx of [-w * 0.42, 0, w * 0.42]) {
          const [px, pz] = fp.P(sx, sn * (d - 1.0));
          LMK.put(giChamp, cyl(px, pz, 0.18, y - 0.1, 0.38, 0.32, 12), fid);
          LMK.put(giDark, cyl(px, pz, 0.0, 0.55, 0.58, 0.52, 12), fid);
        }
        /* lantai apron granit drop-off + planter box di kedua sisi */
        LMK.put(stoneLM, box(fp, 0, sn * (d / 2 + 0.5), 0.04, w + 4.5, 0.16, d + 1.8), fid);
        for (const sx of [-w * 0.56, w * 0.56]) {
          LMK.put(stoneLM, box(fp, sx, sn * (d * 0.65), 0.18, 2.8, 0.62, 1.5), fid);
          LMK.put(giDark, box(fp, sx, sn * (d * 0.65), 0.78, 2.5, 0.12, 1.2), fid);
        }
      };
      addPorteCochere(-630.0, 1217.5, 0.17, -0.99, 18.0, 5.4, 7.6); // East Mall North Entrance
      addPorteCochere(-527.0, 1424.2, 1.0, 0.09, 22.0, 5.6, 7.8);  // East Mall Thamrin Main Drop-Off
      addPorteCochere(-686.0, 1334.0, -0.88, 0.47, 20.0, 5.2, 7.6); // East Mall Teluk Betung Lobby

      /* ===== 2) GRAND INDONESIA WEST MALL (w120691365) ===== */
      const WH = 36.2, WPARK = 55.5;
      LMK.put(giTrav, ext([rWest], 0, WH), fid);
      LMK.put(giRoof, ext([rWest], WH, WH + 0.35), fid);
      for (let i = 0; i < rWest.length; i++) {
        const a = rWest[i], b = rWest[(i + 1) % rWest.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l < 1.5) continue;
        const frW = frame(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
        LMK.put(giDark, box(frW, l / 2, 0, WH + 0.2, l + 0.2, 1.4, 0.55), fid);
        const oe = isOuterEdge(rWest, a, b, rWest);
        if (oe) articulateMallEdge(oe, WH, 4.4, false);
      }
      /* West Mall Iconic Circular Main Lobby Rotunda (koordinat asli kurva OSM: pusat -913, 1223, radius 15.6 m!) */
      { const rx = -913.0, rz = 1223.2, R = 15.6;
        LMK.put(giGlass, cyl(rx, rz, 0.4, WH + 2.2, R + 0.25, R + 0.25, 28), fid);
        for (let y = 7.6; y <= WH + 2.4; y += 4.45) {
          LMK.put(giChamp, new THREE.TorusGeometry(R + 0.42, 0.28, 6, 32).rotateX(Math.PI / 2).translate(rx, y, rz), fid);
        }
        /* sirip kaca vertikal + mahkota halo LED atap rotunda */
        for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2;
          LMK.put(giChamp, cyl(rx + Math.cos(a) * (R + 0.35), rz + Math.sin(a) * (R + 0.35), 0.4, WH + 2.2, 0.14, 0.14, 6), fid); }
        LMK.put(giDark, cyl(rx, rz, WH + 2.4, 1.1, R + 1.3, R + 1.1, 28), fid);
        LMK.put(giGlow, new THREE.TorusGeometry(R + 1.15, 0.22, 6, 32).rotateX(Math.PI / 2).translate(rx, WH + 2.75, rz), fid);
        LMK.put(giSkyG, new THREE.SphereGeometry(R - 1.2, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.42).scale(1, 0.42, 1).translate(rx, WH + 3.2, rz), fid);
        /* kanopi melingkar Main Lobby West Mall menghadap utara (Jl. H.M. Saleh Ishak / Kebon Kacang) */
        addPorteCochere(-913.0, 1208.5, 0.0, -1.0, 22.0, 5.8, 7.6);
      }
      /* West Mall Drop-Off Utara Tengah (Jl. Kebon Kacang) */
      addPorteCochere(-855.0, 1225.0, 0.0, -1.0, 20.0, 5.2, 7.6);
      /* West Mall Upper Multi-Level Parking & CGV Block (lantai 9–13, y = 36,2 → 55,5 m, mundur rapi di atas podium West Mall) */
      { const fWP = frame(-872, 1284, 0.0);
        LMK.put(giLouver, box(fWP, 0, 0, WH, 118, WPARK - WH, 76), fid);
        LMK.put(giTrav, box(fWP, 0, 0, WH, 118.6, 1.6, 76.6), fid);
        LMK.put(giChamp, box(fWP, 0, 0, WPARK - 0.5, 119.4, 1.0, 77.4), fid);
        /* parapet keliling berlubang 4 sisi (bukan blok pejal yg menutup dek atap & kolam renang!) */
        for (const sv of [-38.1, 38.1]) LMK.put(giDark, box(fWP, 0, sv, WPARK + 0.45, 119.0, 1.15, 0.75), fid);
        for (const su of [-59.1, 59.1]) LMK.put(giDark, box(fWP, su, 0, WPARK + 0.45, 0.75, 1.15, 77.0), fid);
        LMK.put(giRoof, box(fWP, 0, 0, WPARK + 0.2, 117.5, 0.35, 75.5), fid);
        /* kolom vertikal aksen setiap 12 m mengelilingi menara parkir */
        for (let u = -54; u <= 54; u += 12) for (const sv of [-38.2, 38.2]) LMK.put(giTrav, box(fWP, u, sv, WH, 1.2, WPARK - WH + 0.5, 0.8), fid);
        for (let v = -32; v <= 32; v += 12) for (const su of [-59.2, 59.2]) LMK.put(giTrav, box(fWP, su, v, WH, 0.8, WPARK - WH + 0.5, 1.2), fid);
        /* Skylight Fountain Atrium (barat-tengah) + Rooftop Pool Terrace & Chiller Penthouse */
        LMK.put(giSkyG, new THREE.CylinderGeometry(9.5, 9.5, 34, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.42, 1).translate(-846, WPARK + 0.6, 1284), fid);
        for (let k = -15; k <= 15; k += 5) LMK.put(giChamp, box(fWP, 26 + k, 0, WPARK + 0.5, 0.25, 3.8, 19.2), fid);
        LMK.put(stoneLM, box(fWP, -26, -8, WPARK + 0.52, 29, 0.45, 15.5), fid);
        LMK.put(giPool, box(fWP, -26, -8, WPARK + 0.82, 24, 0.35, 11), fid);
        LMK.put(giDark, box(fWP, -26, 20, WPARK + 0.55, 34, 4.2, 16), fid);
        LMK.put(giLouver, box(fWP, -26, 20, WPARK + 1.05, 34.4, 3.2, 16.4), fid);
      }

      /* ===== 3) GRAND INDONESIA 5-STORY ICONIC SKYBRIDGE (w168526553, melintasi Jl. Teluk Betung) ===== */
      const SBY0 = 11.5, SBY1 = 34.2;
      /* badan utama Skybridge dari ring OSM asli, melayang bersih di y = 11,5..34,2 m di atas Jl. Teluk Betung! */
      LMK.put(giDark, ext([rSky], SBY0 - 0.9, SBY0), fid); // balok transfer perut jembatan gelap
      LMK.put(giTrav, ext([rSky], SBY0, SBY1), fid);
      LMK.put(giRoof, ext([rSky], SBY1, SBY1 + 0.35), fid);
      /* pita lampu LED hangat di bawah perut Skybridge menerangi Jl. Teluk Betung di bawahnya */
      { const frSB = frame(-752.5, 1277.5, Math.atan2(-20, 76)); // sumbu u sepanjang bentang jembatan (barat→timur)
        for (const sv of [-14, 0, 14]) LMK.put(giGlow, box(frSB, 0, sv, SBY0 - 1.02, 72, 0.16, 0.75), fid);
        /* skylight kaca memanjang di punggung atap Skybridge */
        LMK.put(giSkyG, new THREE.CylinderGeometry(5.5, 5.5, 62, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.42, 1).rotateY(frSB.ry).translate(-752.5, SBY1 + 0.5, 1277.5), fid);
        LMK.put(giChamp, box(frSB, 0, 0, SBY1 + 0.35, 64, 0.65, 12.2), fid);
        /* pilar transfer baja di tepi barat & timur jembatan (bebas aspal Jl. Teluk Betung di x ≈ -764..-736) */
        for (const su of [-35, 35]) for (const sv of [-14, 0, 14]) {
          const [px, pz] = frSB.P(su, sv);
          if (Math.abs(px + 750) > 18) {
            LMK.put(giDark, cyl(px, pz, 0, SBY0 - 0.6, 0.85, 0.72, 12), fid);
            LMK.put(giChamp, cyl(px, pz, 0, 1.4, 1.05, 0.92, 12), fid);
          }
        }
      }
      /* dinding kaca panoramik 5 lantai + rangka baja diagonal + spandrel sampanye di sisi UTARA & SELATAN Skybridge! */
      for (let i = 0; i < rSky.length; i++) {
        const a = rSky[i], b = rSky[(i + 1) % rSky.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l < 4) continue;
        const oe = isOuterEdge(rSky, a, b, rSky);
        if (!oe) continue;
        const signN = ((oe.fr.v[0] * oe.nx + oe.fr.v[1] * oe.nz) >= 0) ? 1 : -1;
        /* dinding tirai kaca 5 tingkat penuh sepanjang Skybridge */
        LMK.put(giGlass, box(oe.fr, l / 2, signN * 0.25, SBY0 + 0.4, l - 0.2, SBY1 - SBY0 - 1.2, 0.26), fid);
        /* spandrel sampanye 5 lantai + fascia LED atas & bawah */
        for (let lv = 0; lv <= 5; lv++) {
          const yy = SBY0 + lv * ((SBY1 - SBY0 - 0.6) / 5);
          LMK.put(giChamp, box(oe.fr, l / 2, signN * 0.44, yy, l + 0.15, 0.58, 0.58), fid);
        }
        LMK.put(giGlow, box(oe.fr, l / 2, signN * 0.64, SBY0 + 0.15, l - 0.4, 0.22, 0.22), fid);
        LMK.put(giGlow, box(oe.fr, l / 2, signN * 0.64, SBY1 - 0.55, l - 0.4, 0.24, 0.24), fid);
        /* kolom mullion vertikal rapat di kaca Skybridge */
        for (let u = 1.2; u < l - 0.8; u += 3.8) {
          LMK.put(giDark, box(oe.fr, u, signN * 0.42, SBY0 + 0.3, 0.22, SBY1 - SBY0 - 0.8, 0.36), fid);
        }
        /* parapet atap Skybridge */
        LMK.put(giDark, box(oe.fr, l / 2, signN * 0.1, SBY1 + 0.2, l + 0.2, 1.35, 0.55), fid);
      }

      /* simpan titik dinding LUAR terverifikasi untuk Videotron Eksterior Grand Indonesia (100% menghadap jalan, BUKAN ke halaman dalam Hotel Indonesia!) */
      window.__GI_VTRONS = [
        /* 1) East Mall — Fasad Luar Utama Jl. M.H. Thamrin / Bundaran HI (menghadap timur +X ke Jl. Thamrin/Sudirman!) */
        { cx: -526.8, cz: 1426.0, tx: -0.086, tz: 0.996, w: 22, h: 11, y0: 15.5, sd: 7.9, fid, nm: 'GI-East-Thamrin' },
        /* 2) East Mall — Fasad Luar Utara menghadap Jl. H.M. Saleh Ishak / Kebon Kacang & Bundaran HI! */
        { cx: -630.0, cz: 1217.5, tx: 0.985, tz: 0.172, w: 18, h: 9.5, y0: 14.5, sd: 3.1, fid, nm: 'GI-East-North' },
        /* 3) Skybridge — Pita LED Eksterior Sisi Utara menghadap Jl. Teluk Betung / Kebon Kacang! */
        { cx: -754.0, cz: 1255.0, tx: 0.974, tz: -0.228, w: 26, h: 5.2, y0: 25.4, sd: 5.4, fid, nm: 'GI-Skybridge-N' },
        /* 4) Skybridge — Pita LED Eksterior Sisi Selatan menghadap Jl. Teluk Betung Selatan! */
        { cx: -758.0, cz: 1299.0, tx: -0.96, tz: 0.28, w: 24, h: 4.8, y0: 25.4, sd: 2.3, fid, nm: 'GI-Skybridge-S' },
        /* 5) West Mall — Fasad Luar Utara menghadap Jl. Kebon Kacang / H.M. Saleh Ishak! */
        { cx: -855.5, cz: 1225.2, tx: 1.0, tz: -0.02, w: 18, h: 9.2, y0: 15.0, sd: 9.3, fid, nm: 'GI-West-North' },
      ];
      if (fid >= 0) Object.assign(FT[fid], { top: WPARK + 6, hTxt: '56 m (West Mall 13 lt) · 40 m (East Mall 8 lt) · Skybridge 5 lt', hSrc: 'Grand Indonesia Shopping Town (RTKL 2007): West Mall + rotunda lobi barat + parkir atas, East Mall + skylight atrium, Skybridge 5 lantai melintasi Jl. Teluk Betung.' });
    }
  }

  /* ===== PLAZA INDONESIA SUPERBLOCK (HOK 1990 + Ekspansi 2009–2012):
     1) Plaza Indonesia Luxury Mall Podium (w538319726, 31.440 m², 6 lantai 27,5 m): dulu hilang karena hp=1! Sekarang penuh mengikuti tapak OSM,
        berlapis batu kapur krem-gading mewah, etalase butik luxury double-height berpendar hangat, 3 kanopi drop-off melayang, & kubah skylight Atrium Utama.
     2) Grand Hyatt Jakarta (w538319724, 122 m): podium dek kolam laguna tropis Level 5 menghadap Bundaran HI (air toska menyala malam + dek kayu jati +
        taman tropis) + menara hotel 28 lantai bertingkat berpilaster krem-sampanye, kaca perunggu hangat, & mahkota Grand Club menyala.
     3) The Plaza Office Tower (w483368939, 208 m): pencakar langit kaca biru-perak ramping 46 lantai di muka Jl. Thamrin dengan 3 sabuk sky-lobby,
        sirip vertikal aluminium, mahkota kaca miring pahatan + rusuk LED vertikal ikonik di malam hari.
     4) Keraton at The Plaza (w120691324, 226 m): menara hunian ultra-mewah 48 lantai di sudut barat-laut podium dengan pilaster batu hangat & mahkota emas. ===== */
  {
    const piRec = REC.b.find(r => r.id === 'w538319726');
    const ghRec = REC.b.find(r => r.id === 'w538319724');
    const tpRec = REC.p.find(p => p.id === 'w483368939') || REC.b.find(r => r.id === 'w483368939');
    const krRec = REC.p.find(p => p.id === 'w120691324') || REC.b.find(r => r.id === 'w120691324');
    if (piRec) {
      const piFid = BID.get(piRec.id) ?? -1;
      const ghFid = ghRec ? (BID.get(ghRec.id) ?? piFid) : piFid;
      const tpFid = BID.get('w483368939') ?? piFid;
      const krFid = BID.get('w120691324') ?? piFid;
      LMSKIP.add('w538319724'); LMSKIP.add('w483368939'); LMSKIP.add('w120691324');

      const _piS = { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -1 };
      const _piM = { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2 };
      const _piG = { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 2 };
      const _piL = { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 };
      const piLimestone = patch(new THREE.MeshStandardMaterial({ color: 0xebe3d3, roughness: 0.44, metalness: 0.08, ..._piS }), 'piLime', sh => { hoverable(sh);
        sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
          { vec4 wp = texture2D(uWallPBR, vec2(vWPos.x + vWPos.z, vWPos.y) * 0.24);
            float fC = vWPos.y / 4.4, fFw = max(fwidth(fC), 1e-4);
            float fl = mix(0.92, smoothstep(0.0, 0.055 + fFw, abs(fract(fC) - 0.5)), 1.0 - smoothstep(0.14, 0.36, fFw));
            diffuseColor.rgb *= (0.92 + 0.12 * wp.b) * (0.93 + 0.07 * fl) * (1.0 - 0.18 * wetAt(vWPos.xz)); }`);
        sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uNight * vec3(0.06, 0.048, 0.032) * smoothstep(34.0, 0.0, vWPos.y);'); });
      const piChamp = patch(new THREE.MeshStandardMaterial({ color: 0xd4be94, roughness: 0.3, metalness: 0.62, ..._piM }), 'piChamp', hoverable);
      const piSilver = patch(new THREE.MeshStandardMaterial({ color: 0xc2cad2, roughness: 0.28, metalness: 0.68, ..._piM }), 'piSilv', hoverable);
      const piDark = patch(new THREE.MeshStandardMaterial({ color: 0x242930, roughness: 0.4, metalness: 0.5, ..._piM }), 'piDark', hoverable);
      /* kaca jendela ber-grid kamar/kantor realistis ber-fwidth AA + handoff mullion zoom-out + Toksvig roughness lift (NOL blink/semut!) */
      const mkWinGrid = (col, litRgb, occ, sx, sy, key) => patch(new THREE.MeshStandardMaterial({ color: col, roughness: 0.09, metalness: 0.10, ..._piG }), key, sh => { hoverable(sh);
        sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
          vec2 _wgUv = vec2((vWPos.x + vWPos.z) * ${sx.toFixed(3)}, vWPos.y * ${sy.toFixed(3)});
          vec2 _wgFw = max(fwidth(_wgUv), vec2(1e-4)), _wgF = abs(fract(_wgUv) - 0.5);
          float _wgFade = 1.0 - smoothstep(0.07, 0.24, max(_wgFw.x, _wgFw.y));
          float _wgMull = mix(0.14, max(smoothstep(0.455 - _wgFw.x * 0.75, 0.455 + _wgFw.x * 0.75, _wgF.x), smoothstep(0.44 - _wgFw.y * 0.75, 0.44 + _wgFw.y * 0.75, _wgF.y)), _wgFade);
          diffuseColor.rgb = mix(diffuseColor.rgb, srgb(vec3(0.46, 0.49, 0.52)), _wgMull * 0.52);`);
        sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, 0.42, _wgMull);
          roughnessFactor = mix(roughnessFactor, max(roughnessFactor, 0.34), (1.0 - smoothstep(0.38, 1.15, uZoom)) * 0.72);`);
        sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { vec2 cell = floor(_wgUv);
            float on = mix(${occ.toFixed(2)}, step(${(1 - occ).toFixed(2)}, hash12(cell + 11.7)), _wgFade);
            float lv = mix(0.78, 0.55 + 0.45 * hash12(cell * 2.3 + 5.1), _wgFade);
            totalEmissiveRadiance += uNight * (1.0 - _wgMull) * mix(vec3(0.025, 0.032, 0.045), vec3(${litRgb.map(v => v.toFixed(3)).join(',')}) * lv, on); }`); });
      const piShop = mkWinGrid(0x3f4c58, [0.82, 0.66, 0.42], 0.72, 0.24, 0.16, 'piShop');
      const piGlass = mkWinGrid(0x283e52, [0.68, 0.55, 0.36], 0.52, 0.32, 0.24, 'piGlass');
      const piSkyGlass = mkWinGrid(0x284359, [0.48, 0.64, 0.82], 0.36, 0.28, 0.26, 'piSkyG');
      const piWarmGlass = mkWinGrid(0x2b343e, [0.76, 0.56, 0.32], 0.38, 0.26, 0.28, 'piWarmG');
      const piSkylight = patch(new THREE.MeshStandardMaterial({ color: 0x6c90ad, roughness: 0.08, metalness: 0.10, transparent: true, opacity: 0.84, depthWrite: false }), 'piSkyL', sh => { hoverable(sh);
        sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.72, 0.56, 0.34) * uNight * 0.78;'); });
      const piGlow = patch(new THREE.MeshStandardMaterial({ color: 0xfff3d6, roughness: 0.18, emissive: 0xffd27a, emissiveIntensity: 0.06, ..._piL }), 'piGlow', sh => { hoverable(sh);
        sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.18, 0.9, 0.48) * (0.04 + 1.15 * uNight);'); });
      const piCoolGlow = patch(new THREE.MeshStandardMaterial({ color: 0xe6f4ff, roughness: 0.18, emissive: 0x8fd2ff, emissiveIntensity: 0.06, ..._piL }), 'piCoolG', sh => { hoverable(sh);
        sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.75, 1.08, 1.48) * (0.04 + 1.25 * uNight);'); });
      const piPool = patch(new THREE.MeshStandardMaterial({ color: 0x1aa4c4, roughness: 0.1, metalness: 0.12 }), 'piPool', sh => { hoverable(sh);
        sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.14, 0.68, 0.86) * uNight * 0.95;'); });
      const piTeak = patch(new THREE.MeshStandardMaterial({ color: 0x8f6b47, roughness: 0.68, metalness: 0.04, ..._piS }), 'piTeak', hoverable);
      const piLawn = patch(new THREE.MeshStandardMaterial({ color: 0x3b6e34, roughness: 0.86, metalness: 0.02, ..._piS }), 'piLawn', hoverable);
      const piRoof = patch(new THREE.MeshStandardMaterial({ color: 0x7a7974, roughness: 0.82, metalness: 0.04, ..._piS }), 'piRoof', hoverable);

      const rPIRaw = orient(piRec.r.map(pts2))[0];
      /* Potong kuadran SE Grand Hyatt (x > -614, z > 1097.5) dari podium solid 27.5m Plaza Indonesia agar podium bertingkat,
         kolom mega, kolam laguna Level 5, & menara V-wing cekung Grand Hyatt 100% TERBUKA menghadap Bundaran HI (tidak terkubur)! */
      const rPI = (() => {
        const out = []; let cutIns = false;
        for (const p of rPIRaw) {
          if (p[0] > -614 && p[1] > 1097.5) {
            if (!cutIns) { out.push([-614, 1098]); cutIns = true; }
          } else out.push(p);
        }
        return out;
      })();
      const PIH = 27.5;
      /* 1) BADAN PODIUM MAL MEWAH PLAZA INDONESIA (0 → 27,5 m) */
      LMK.put(piLimestone, ext([rPI], 0, PIH), piFid);
      LMK.put(piRoof, ext([rPI], PIH, PIH + 0.32), piFid);
      for (let i = 0; i < rPI.length; i++) {
        const a = rPI[i], b = rPI[(i + 1) % rPI.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l < 2.2) continue;
        const tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l;
        let nx = tz, nz = -tx;
        const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        if (inRing(mx + nx * 0.4, mz + nz * 0.4, rPI)) { nx = -nx; nz = -nz; }
        const frP = frame(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
        const sn = (frP.v[0] * nx + frP.v[1] * nz) >= 0 ? 1 : -1;
        /* parapet keliling atap podium */
        LMK.put(piDark, box(frP, l / 2, 0, PIH + 0.2, l + 0.25, 1.3, 0.55), piFid);
        if (l >= 6.5) {
          /* etalase flagship luxury double-height lantai dasar + cornice sampanye + pita LED hangat */
          LMK.put(piShop, box(frP, l / 2, sn * 0.22, 0.35, l - 1.1, 7.2, 0.24), piFid);
          LMK.put(piChamp, box(frP, l / 2, sn * 0.44, 7.65, l - 0.3, 0.52, 0.72), piFid);
          LMK.put(piGlow, box(frP, l / 2, sn * 0.58, 7.55, l - 0.8, 0.16, 0.24), piFid);
          /* pilaster batu kapur elegan tiap ~6,5 m */
          const step = Math.max(5.2, l / Math.max(2, Math.round(l / 6.5)));
          for (let u = 0.6; u <= l - 0.4; u += step) {
            LMK.put(piLimestone, box(frP, u, sn * 0.34, 0, 0.9, PIH, 0.54), piFid);
            LMK.put(piChamp, box(frP, u, sn * 0.54, 7.8, 0.2, PIH - 8.6, 0.18), piFid);
          }
          /* pita jendela kaca mal lantai 3–6 */
          for (let y = 9.0; y < PIH - 2.4; y += 4.5) {
            LMK.put(piGlass, box(frP, l / 2, sn * 0.2, y, l - 0.9, 2.65, 0.22), piFid);
            LMK.put(piChamp, box(frP, l / 2, sn * 0.36, y + 2.75, l - 0.3, 0.38, 0.48), piFid);
          }
          /* mahkota podium ber-LED hangat */
          LMK.put(piChamp, box(frP, l / 2, sn * 0.52, PIH - 0.55, l + 0.3, 0.74, 0.88), piFid);
          LMK.put(piGlow, box(frP, l / 2, sn * 0.72, PIH - 0.68, l - 0.5, 0.2, 0.24), piFid);
        }
      }
      /* Kubah Skylight Atrium Utama Plaza Indonesia (tengah podium, x = -654, z = 1114) */
      { const sx = -654, sz = 1114;
        LMK.put(piChamp, cyl(sx, sz, PIH + 0.2, 2.2, 17.5, 16.8, 8), piFid);
        LMK.put(piSkylight, new THREE.SphereGeometry(16.2, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.46).scale(1, 0.48, 1).translate(sx, PIH + 2.1, sz), piFid);
        LMK.put(piGlow, new THREE.TorusGeometry(16.9, 0.24, 6, 24).rotateX(Math.PI / 2).translate(sx, PIH + 2.25, sz), piFid);
        /* skylight tambahan lorong utara-selatan Plaza Indonesia */
        LMK.put(piSkylight, new THREE.CylinderGeometry(6.8, 6.8, 42, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).scale(1, 0.42, 1).translate(-598, PIH + 0.6, 1036), piFid);
        LMK.put(piChamp, box(frame(-598, 1036, 0), 0, 0, PIH + 0.3, 14.5, 0.7, 44), piFid);
      }
      /* 3 Kanopi Drop-Off Porte-Cochere Mewah Plaza Indonesia */
      const addPiCanopy = (cx, cz, nx, nz, w, d, y = 7.8) => {
        const fp = frame(cx, cz, Math.atan2(nx, -nz));
        const sn = (fp.v[0] * nx + fp.v[1] * nz) >= 0 ? 1 : -1;
        LMK.put(piChamp, box(fp, 0, sn * (d / 2), y, w, 0.54, d), piFid);
        LMK.put(piSkylight, box(fp, 0, sn * (d / 2), y + 0.38, w - 1.2, 0.14, d - 1.2), piFid);
        LMK.put(piGlow, box(fp, 0, sn * (d / 2), y - 0.1, w - 1.4, 0.14, d - 1.4), piFid);
        LMK.put(piDark, box(fp, 0, sn * (d - 0.15), y + 0.1, w + 0.45, 0.74, 0.34), piFid);
        for (const sx of [-w * 0.42, 0, w * 0.42]) {
          const [px, pz] = fp.P(sx, sn * (d - 0.95));
          LMK.put(piChamp, cyl(px, pz, 0.18, y - 0.1, 0.4, 0.34, 12), piFid);
          LMK.put(piDark, cyl(px, pz, 0.0, 0.55, 0.6, 0.54, 12), piFid);
        }
        LMK.put(stoneLM, box(fp, 0, sn * (d / 2 + 0.4), 0.04, w + 4.5, 0.16, d + 1.6), piFid);
      };
      addPiCanopy(-531.5, 1029.0, 0.96, 0.27, 20.0, 5.0, 7.8);   // North Lobby Thamrin (Extension)
      addPiCanopy(-660.0, 1163.5, -0.14, 0.99, 20.0, 4.8, 7.6);  // South-West Lobby menghadap Jl. H.M. Saleh Ishak

      /* Helper kanvas tanda & logo terkupling time-of-day khusus Kompleks Bundaran HI (Grand Hyatt, Plaza Indonesia, ThePlaza, Louis Vuitton!) */
      const mkHiSign = (w, h, key, drawFn, emitCol = 'vec3(1.0, 0.96, 0.88)', nightGain = 1.95) => {
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        drawFn(cv.getContext('2d'), w, h);
        const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        return patch(new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.22, side: THREE.DoubleSide, roughness: 0.28, metalness: 0.10, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -5 }), key, sh => {
          sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
            totalEmissiveRadiance += diffuseColor.rgb * ${emitCol} * mix(0.16, ${nightGain.toFixed(2)}, smoothstep(0.06, 0.72, uNight));`);
        });
      };
      const putHiPlane = (mat, w, h, fr, du, dv, yMid, rotYExtra = 0) => {
        const g = new THREE.PlaneGeometry(w, h);
        if (rotYExtra) g.rotateY(rotYExtra);
        g.rotateY(fr.ry);
        const [px, pz] = fr.P(du, dv);
        g.translate(px, yMid, pz);
        const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m);
      };

      /* 2) GRAND HYATT JAKARTA & GERBANG BUNDARAN HI PLAZA INDONESIA (w538319724 — REDESIGN ARSITEKTUR 1:1 FOTO SIANG & SENJA!):
            - Geometri V-WING CEKUNG (CONCAVE L) membuka lebar 90° ke Tenggara (+x, +z) menghadap Bundaran HI (BUKAN baji terbalik!)
            - Core tengah chamfer 45° di sudut dalam NW (-598, 1114) tertinggi 122m + celah kaca vertikal + tulisan "GRAND HYATT"
            - 2 Sayap Bertingkat 4-undak (115 -> 110 -> 105 -> 100 m) turun elegan ke luar + 2 kubah barel kaca di pundak + pilar ujung vertikal
            - Podium Chevron-Stone melayang 3-sisi faset (y = 15.5..24 m) di atas 6 mega-kolom bundar + sirip uplight emas + 2 tulisan "GRAND HYATT"
            - Dek Kolam Laguna Tropis Level 5 + rimbunan taman palem tepat di atas podium chevron (TERBUKA, tidak terkubur podium mal!)
            - Deretan 7 tiang bendera putih + kanopi drop-off + tangga air terjun 6 tingkat + fasad biru-krem "PLAZA INDONESIA" + LED biru vertikal SW! */
      {
        const fGH = frame(-565.0, 1147.0, -Math.PI * 0.25); // +v = [+0.707, +0.707] tepat ke Monumen Bundaran HI, +u = [+0.707, -0.707] SW->NE
        const GHT = 122;
        const piCobalt = patch(new THREE.MeshStandardMaterial({ color: 0x224b8f, roughness: 0.28, metalness: 0.22 }), 'piCobalt', hoverable);
        const piLedBlue = patch(new THREE.MeshStandardMaterial({ color: 0x1e66d8, roughness: 0.16, emissive: 0x1a58cc, emissiveIntensity: 0.35 }), 'piLedBlue', sh => {
          hoverable(sh);
          sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
            float _sL = 0.78 + 0.22 * sin(vWPos.y * 0.9 + uTime * 1.4);
            totalEmissiveRadiance += vec3(0.14, 0.48, 1.18) * _sL * mix(0.45, 1.65, uNight);`);
        });
        const piFlagRed = patch(new THREE.MeshStandardMaterial({ color: 0xc82424, roughness: 0.65, side: THREE.DoubleSide }), 'piFlagR', hoverable);

        /* a) Pelataran Dasar & Gerbang Utama "PLAZA INDONESIA" menghadap Bundaran HI (y = 0..6.5m, persis bawah foto siang & senja!) */
        LMK.put(stoneLM, box(fGH, 0, -4, 0.0, 74, 0.35, 62), piFid);
        /* Podium dasar mal di sisi dalam kuadran (menghubungkan ke mal barat & utara di bawah dek drop-off) */
        LMK.put(piLimestone, box(fGH, 0, -28, 0.2, 62, 15.4, 24), piFid);
        /* Fasad melengkung/faset biru-kobalt + papan nama "PLAZA INDONESIA" di mulut taman Bundaran HI */
        LMK.put(piCobalt,    box(fGH, 0, 22.0, 0.2, 34, 4.4, 5.2), piFid);
        LMK.put(piLimestone, box(fGH, 0, 22.2, 4.6, 36, 2.2, 5.6), piFid);
        LMK.put(piGlow,      box(fGH, 0, 25.0, 4.55, 34, 0.18, 0.22), piFid);
        /* Sayap faset kiri & kanan gerbang bawah */
        const fEntL = frame(...fGH.P(-23.5, 17.5), -Math.PI * 0.25 + 0.36);
        const fEntR = frame(...fGH.P( 23.5, 17.5), -Math.PI * 0.25 - 0.36);
        for (const fe of [fEntL, fEntR]) {
          LMK.put(piCobalt,    box(fe, 0, 0, 0.2, 16, 4.2, 4.4), piFid);
          LMK.put(piLimestone, box(fe, 0, 0, 4.4, 16.5, 1.6, 4.6), piFid);
        }
        /* Taman hijau depan & tangga air terjun 6 tingkat menyala di kiri jalur drop-off */
        LMK.put(piLawn, box(fGH, -24, 24.5, 0.2, 16, 0.9, 5.5), piFid);
        LMK.put(piLawn, box(fGH,  24, 24.5, 0.2, 16, 0.9, 5.5), piFid);
        for (let st = 0; st < 6; st++) {
          LMK.put(piDark, box(fGH, -21.0 - st * 0.35, 10.5 + st * 0.72, 0.25 + (5 - st) * 0.42, 8.8, 0.42, 0.74), ghFid);
          LMK.put(piGlow, box(fGH, -21.0 - st * 0.35, 10.85 + st * 0.72, 0.58 + (5 - st) * 0.42, 8.4, 0.08, 0.12), ghFid);
        }
        /* Layar LED Vertikal Biru Ikonik di sudut SW (persis pojok kiri bawah foto siang & senja!) */
        LMK.put(piDark,    box(frame(-612.0, 1167.5, -Math.PI * 0.25 + 0.22), 0, 0, 6.0, 7.6, 17.5, 1.4), piFid);
        LMK.put(piLedBlue, box(frame(-612.0, 1167.5, -Math.PI * 0.25 + 0.22), 0, 0.78, 6.6, 6.8, 16.2, 0.24), piFid);

        /* b) Lobi Kaca Terbuka 2-Lantai + 6 Mega-Kolom Bundar + Kanopi Porte-Cochère + 7 Tiang Bendera (y = 6.5..15.5m) */
        LMK.put(piWarmGlass, box(fGH, 0, -5.0, 0.4, 46, 15.2, 18), ghFid);
        for (const du of [-22, -13, -4, 4, 13, 22]) LMK.put(piLimestone, cyl(...fGH.P(du, 7.2), 0.2, 15.5, 1.05, 1.15, 14), ghFid);
        /* Kanopi Porte-Cochère melayang gelap-emas */
        LMK.put(piDark, box(fGH, 0, 12.2, 8.8, 26, 0.70, 9.5), ghFid);
        LMK.put(piGlow, box(fGH, 0, 12.2, 8.6, 24.5, 0.14, 8.5), ghFid);
        /* Deretan 7 tiang bendera putih tinggi dengan bendera merah-putih di depan podium (persis foto siang!) */
        for (let k = -3; k <= 3; k++) {
          const [fx, fz] = fGH.P(k * 4.4, 17.8);
          LMK.put(piSilver, cyl(fx, fz, 6.4, 14.2, 0.12, 0.16, 6), ghFid);
          LMK.put(piFlagRed, box(fGH, k * 4.4 + 0.9, 17.8, 18.8, 1.6, 1.1, 0.08), ghFid);
        }

        /* c) PODIUM CHEVRON-STONE MELAYANG 3-SISI FASET (y = 15.5..24.0m) + Sirip Vertikal Uplight Emas + Dek Kolam Laguna Level 5! */
        const buildChevronFace = (frC, len) => {
          LMK.put(piLimestone, box(frC, 0, 0, 15.54, len, 8.40, 6.0), ghFid);
          for (let u = -len * 0.46; u <= len * 0.46; u += 2.35) {
            LMK.put(piChamp, box(frC, u, 3.18, 15.5, 0.34, 8.6, 0.52), ghFid);
            LMK.put(piGlow,  box(frC, u, 3.35, 15.7, 0.20, 1.6, 0.20), ghFid);
          }
          LMK.put(piGlow, box(frC, 0, 3.25, 15.55, len - 0.8, 0.22, 0.26), ghFid);
        };
        const fChC = frame(...fGH.P(0, 6.5), -Math.PI * 0.25);
        const fChL = frame(...fGH.P(-22.5, 1.5), -Math.PI * 0.25 + 0.48);
        const fChR = frame(...fGH.P( 22.5, 1.5), -Math.PI * 0.25 - 0.48);
        buildChevronFace(fChC, 30);
        buildChevronFace(fChL, 20);
        buildChevronFace(fChR, 20);
        /* Slab penuh dek Level 5 (y = 15.5..24.0m) di dalam pelukan 3 faset chevron + Kolam Renang Laguna Tropis + Taman Palem! */
        LMK.put(piLimestone, box(fGH, 0, -9.5, 15.5, 52, 8.5, 30), ghFid);
        LMK.put(piTeak,      box(fGH, 0, -7.5, 24.0, 48, 0.38, 26), ghFid);
        LMK.put(piPool,      box(fGH, 0, -7.0, 24.35, 32, 0.26, 15), ghFid);
        LMK.put(piLawn,      box(fGH, 0, 4.5, 24.15, 42, 1.15, 4.5), ghFid);
        LMK.put(piLawn,      box(fGH, -21, -7.0, 24.15, 5.5, 1.15, 19), ghFid);
        LMK.put(piLawn,      box(fGH,  21, -7.0, 24.15, 5.5, 1.15, 19), ghFid);

        /* d) MENARA V-WING CEKUNG BERTINGKAT 4-UNDAK GRAND HYATT JAKARTA (Membuka lebar 90° ke Tenggara / Bundaran HI!) */
        const buildTier = (tx, tz, ang, len, dep, hTop, withVault = false, outerCapSide = 0) => {
          const ft = frame(tx, tz, ang);
          LMK.put(piLimestone, box(ft, 0, 0, 24.0, len, hTop - 24.0, dep), ghFid);
          /* Fasad kisi dalam & luar (terpisah fisik bersih tanpa saling tusuk antara kaca, spandrel, & pilaster!) */
          for (const sv of [-1, 1]) {
            LMK.put(piWarmGlass, box(ft, 0, sv * (dep * 0.5 + 0.12), 25.5, len - 1.6, hTop - 28.0, 0.16), ghFid);
            for (let y = 26.8; y < hTop - 1.5; y += 3.4) LMK.put(piLimestone, box(ft, 0, sv * (dep * 0.5 + 0.38), y, len + 0.02, 0.72, 0.30), ghFid);
            const nBay = Math.max(3, Math.round(len / 3.4));
            for (let k = 0; k <= nBay; k++) {
              const u = -len * 0.5 + (k / nBay) * len;
              LMK.put(piLimestone, box(ft, u, sv * (dep * 0.5 + 0.48), 24.0, 0.78, hTop - 23.6, 0.44), ghFid);
            }
          }
          /* Pilar ujung luar padat dengan celah kaca vertikal tinggi (persis ujung kiri & kanan di foto siang & senja!) */
          if (outerCapSide !== 0) {
            const su = outerCapSide;
            LMK.put(piLimestone, box(ft, su * (len * 0.5 + 1.4), 0, 24.0, 3.2, hTop - 24.0, dep + 0.4), ghFid);
            LMK.put(piWarmGlass, box(ft, su * (len * 0.5 + 3.05), 0, 26.0, 0.28, hTop - 30.0, 5.2), ghFid);
          }
          /* Parapet mahkota + kubah barel kaca gelap di undak tertinggi dekat core (persis foto senja!) */
          LMK.put(piChamp, box(ft, 0, 0, hTop, len + 0.6, 1.25, dep + 0.6), ghFid);
          if (withVault) {
            const gV = new THREE.CylinderGeometry(3.8, 3.8, len * 0.72, 12, 1, false, 0, Math.PI);
            gV.rotateZ(Math.PI * 0.5); gV.rotateY(ft.ry);
            gV.translate(tx, hTop + 1.2, tz);
            LMK.put(piDark, gV, ghFid);
          }
        };
        /* SAYAP KIRI (memanjang ke SELATAN di sisi Barat kuadran, x = -602, fasad dalam menghadap TIMUR +x ke kolam & HI!) */
        buildTier(-602.0, 1125.0, Math.PI * 0.5, 13.96, 19.5, 115, true,  0);
        buildTier(-602.0, 1139.0, Math.PI * 0.5, 13.96, 19.5, 110, false, 0);
        buildTier(-602.0, 1153.0, Math.PI * 0.5, 13.96, 19.5, 105, false, 0);
        buildTier(-602.0, 1166.0, Math.PI * 0.5, 11.96, 19.5, 100, false, 1);
        /* SAYAP KANAN (memanjang ke TIMUR di sisi Utara kuadran, z = 1110, fasad dalam menghadap SELATAN +z ke kolam & HI!) */
        buildTier(-587.0, 1110.0, 0.0, 13.96, 19.5, 115, true,  0);
        buildTier(-573.0, 1110.0, 0.0, 13.96, 19.5, 110, false, 0);
        buildTier(-559.0, 1110.0, 0.0, 13.96, 19.5, 105, false, 0);
        buildTier(-546.0, 1110.0, 0.0, 11.96, 19.5, 100, false, 1);

        /* CORE TENGAH CHAMFER 45° di sudut dalam NW (-598, 1114) tertinggi 122m + celah kaca vertikal + mahkota! */
        const fCore = frame(-599.5, 1112.5, -Math.PI * 0.25);
        LMK.put(piLimestone, box(fCore, 0, 0, 24.0, 21.5, GHT - 24.0, 21.5), ghFid);
        LMK.put(piWarmGlass, box(fCore, 0, 10.85, 28.0, 4.6, GHT - 39.0, 0.36), ghFid);
        for (let y = 30.0; y < GHT - 11.0; y += 3.4) LMK.put(piLimestone, box(fCore, 0, 10.95, y, 4.9, 0.55, 0.35), ghFid);
        LMK.put(piChamp, box(fCore, 0, 0, GHT, 22.4, 1.4, 22.4), ghFid);
        LMK.put(piGlow,  box(fCore, 0, 11.0, GHT - 0.3, 21.8, 0.32, 0.32), ghFid);

        /* e) TULISAN & LOGO IKONIK: "GRAND HYATT" (puncak core + 2 sisi chevron podium) & "PLAZA INDONESIA" (gerbang depan HI!) */
        const matGhTopTxt = mkHiSign(512, 192, 'ghTopSign', (c, w, h) => {
          c.clearRect(0, 0, w, h); c.fillStyle = '#3a342c'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.font = '700 54px Georgia, serif'; c.fillText('GRAND', w * 0.5, h * 0.34);
          c.font = '700 56px Georgia, serif'; c.fillText('HYATT', w * 0.5, h * 0.74);
        }, 'vec3(1.0, 0.96, 0.88)', 2.4);
        const matGhLineTxt = mkHiSign(768, 128, 'ghLineSign', (c, w, h) => {
          c.clearRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.font = '700 60px Georgia, serif'; c.fillText('GRAND  HYATT', w * 0.5, h * 0.54);
        });
        const matPiEntTxt = mkHiSign(768, 128, 'piEntSign', (c, w, h) => {
          c.clearRect(0, 0, w, h); c.fillStyle = '#3c342b'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.font = '700 56px Georgia, serif'; c.fillText('PLAZA  INDONESIA', w * 0.5, h * 0.54);
        }, 'vec3(1.0, 0.95, 0.84)', 2.1);
        putHiPlane(matGhTopTxt,  15.5, 5.8, fCore, 0, 11.2, GHT - 5.2);   // GRAND HYATT di puncak core chamfer NW
        putHiPlane(matGhLineTxt, 15.0, 2.8, fChL,  0, 3.65, 20.0);        // GRAND HYATT di faset chevron kiri
        putHiPlane(matGhLineTxt, 15.0, 2.8, fChR,  0, 3.65, 20.0);        // GRAND HYATT di faset chevron kanan
        putHiPlane(matPiEntTxt,  26.0, 2.6, fGH,   0, 25.25, 5.7);        // PLAZA INDONESIA di gerbang biru-krem Bundaran HI
        Object.assign(FT[ghFid], { top: GHT + 4, hTxt: '122 m (28 lantai)', hSrc: 'Grand Hyatt Jakarta: menara V-wing cekung 4-undak menghadap Bundaran HI + podium chevron 3-faset + kolam laguna tropis Level 5 + gerbang Plaza Indonesia.' });
      }

      /* 3) THE PLAZA OFFICE TOWER (w483368939: 46 lantai, 208 m — menara kaca biru-perak ikonik Jl. Thamrin + logo "ThePlaza" + Louis Vuitton Flagship!) */
      if (tpRec) {
        const fTP = frame(-554.0, 1078.5, 0.0);
        const TPW = 48, TPD = 31, TPM = 192, TPT = 208;
        LMK.put(piSkyGlass, box(fTP, 0, 0, PIH, TPW, TPM - PIH, TPD), tpFid);
        for (const sv of [-1, 1]) {
          for (let u = -22; u <= 22; u += 4.4) LMK.put(piSilver, box(fTP, u, sv * (TPD / 2 + 0.24), PIH, 0.34, TPM - PIH, 0.46), tpFid);
          for (let y = PIH + 4.2; y < TPM; y += 8.4) LMK.put(piSilver, box(fTP, 0, sv * (TPD / 2 + 0.16), y, TPW + 0.2, 0.28, 0.26), tpFid);
        }
        for (const su of [-1, 1]) {
          for (let v = -13; v <= 13; v += 4.3) LMK.put(piSilver, box(fTP, su * (TPW / 2 + 0.24), v, PIH, 0.46, TPM - PIH, 0.34), tpFid);
          for (let y = PIH + 4.2; y < TPM; y += 8.4) LMK.put(piSilver, box(fTP, su * (TPW / 2 + 0.16), 0, y, 0.26, 0.28, TPD + 0.2), tpFid);
        }
        for (const my of [82, 138, 189]) LMK.put(piDark, box(fTP, 0, 0, my, TPW + 0.6, 3.2, TPD + 0.6), tpFid);
        for (const sv of [-1, 1]) LMK.put(piCoolGlow, box(fTP, TPW / 2 + 0.35, sv * (TPD / 2 - 1.2), PIH + 8, 0.35, TPT - PIH - 12, 0.45), tpFid);
        LMK.put(piSkyGlass, box(fTP, 4, 0, TPM, TPW - 10, TPT - TPM, TPD - 4), tpFid);
        LMK.put(piSilver, box(fTP, 4, 0, TPT - 0.5, TPW - 8.5, 1.1, TPD - 2.5), tpFid);
        LMK.put(piRoof, box(fTP, 4, 0, TPT + 0.15, TPW - 10.2, 0.35, TPD - 4.2), tpFid);
        for (const sv of [-(TPD - 2.8) / 2, (TPD - 2.8) / 2]) LMK.put(piCoolGlow, box(fTP, 4, sv, TPT + 0.38, TPW - 8.6, 0.36, 0.42), tpFid);
        for (const su of [4 - (TPW - 8.6) / 2, 4 + (TPW - 8.6) / 2]) LMK.put(piCoolGlow, box(fTP, su, 0, TPT + 0.38, 0.42, 0.36, TPD - 2.8), tpFid);
        LMK.put(piDark, box(fTP, -8, 0, TPM, 18, 9.5, 22), tpFid);
        /* Logo "ThePlaza" menyala putih di puncak timur & selatan The Plaza (persis kanan atas Foto 1!) */
        const matTpLogo = mkHiSign(512, 128, 'thePlazaLogo', (c, w, h) => {
          c.clearRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.font = '700 72px sans-serif'; c.fillText('ThePlaza', w * 0.5, h * 0.54);
        });
        putHiPlane(matTpLogo, 18.0, 4.4, fTP, 4, (TPD - 4) / 2 + 0.45, TPT - 4.5);
        putHiPlane(matTpLogo, 16.0, 4.0, fTP, 4 + (TPW - 10) / 2 + 0.45, 0, TPT - 4.5, Math.PI * 0.5);
        /* Louis Vuitton Flagship Storefront kubus keemasan hangat di kaki Thamrin The Plaza (persis kanan bawah Foto 1!) */
        const matLvCube = mkHiSign(256, 256, 'piLvCube', (c, w, h) => {
          c.fillStyle = '#f2e0ba'; c.fillRect(0, 0, w, h);
          c.strokeStyle = '#c4a66a'; c.lineWidth = 6; c.strokeRect(10, 10, w - 20, h - 20);
          c.fillStyle = '#3b2e1e'; c.font = '700 96px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('LV', w * 0.5, h * 0.52);
        }, 'vec3(1.15, 0.98, 0.72)', 1.35);
        LMK.put(piChamp, box(fTP, TPW / 2 + 2.2, 2.0, 0.2, 5.2, 14.5, 16.0), piFid);
        putHiPlane(matLvCube, 12.5, 11.5, fTP, TPW / 2 + 4.95, 2.0, 7.6, Math.PI * 0.5);
        if (tpFid >= 0) Object.assign(FT[tpFid], { top: TPT + 8, hTxt: '208 m (46 lantai)', hSrc: 'The Plaza Office Tower: pencakar langit kaca biru-perak 46 lantai + logo ThePlaza + flagship Louis Vuitton di Jl. M.H. Thamrin.' });
      }

      /* 4) KERATON AT THE PLAZA (w120691324: 48 lantai, 226 m — menara residensial & hotel ultra-mewah!) */
      if (krRec) {
        const fKR = frame(-662.0, 1031.5, 0.0);
        const KRW = 54, KRD = 44, KRM = 198, KRT = 226;
        LMK.put(piLimestone, box(fKR, 0, 0, PIH, KRW, KRM - PIH, KRD), krFid);
        for (const sv of [-1, 1]) {
          LMK.put(piWarmGlass, box(fKR, 0, sv * (KRD / 2 + 0.18), PIH + 3, KRW - 4, KRM - PIH - 6, 0.24), krFid);
          for (let u = -24; u <= 24; u += 6) LMK.put(piChamp, box(fKR, u, sv * (KRD / 2 + 0.38), PIH, 1.1, KRM - PIH + 1, 0.58), krFid);
          for (let y = PIH + 12; y < KRM; y += 16) LMK.put(piLimestone, box(fKR, 0, sv * (KRD / 2 + 0.3), y, KRW + 0.5, 0.9, 0.52), krFid);
        }
        for (const su of [-1, 1]) {
          LMK.put(piWarmGlass, box(fKR, su * (KRW / 2 + 0.18), 0, PIH + 3, 0.24, KRM - PIH - 6, KRD - 4), krFid);
          for (let v = -18; v <= 18; v += 6) LMK.put(piChamp, box(fKR, su * (KRW / 2 + 0.38), v, PIH, 0.58, KRM - PIH + 1, 1.1), krFid);
        }
        /* Mahkota bertingkat Penthouse Keraton (198 → 226 m) + pendaran emas hangat */
        LMK.put(piChamp, box(fKR, 0, 0, KRM, KRW + 1.2, 1.4, KRD + 1.2), krFid);
        LMK.put(piLimestone, box(fKR, 0, 0, KRM + 1.2, KRW - 12, KRT - KRM - 1.2, KRD - 10), krFid);
        LMK.put(piWarmGlass, box(fKR, 0, 0, KRM + 2.4, KRW - 11.4, KRT - KRM - 4.4, KRD - 9.4), krFid);
        LMK.put(piChamp, box(fKR, 0, 0, KRT - 0.5, KRW - 10, 1.2, KRD - 8), krFid);
        LMK.put(piRoof, box(fKR, 0, 0, KRT + 0.18, KRW - 11.4, 0.35, KRD - 9.4), krFid);
        /* cincin LED emas perimeter tipis di puncak Keraton at The Plaza */
        for (const sv of [-(KRD - 8.4) / 2, (KRD - 8.4) / 2]) LMK.put(piGlow, box(fKR, 0, sv, KRT + 0.42, KRW - 10.2, 0.38, 0.46), krFid);
        for (const su of [-(KRW - 10.2) / 2, (KRW - 10.2) / 2]) LMK.put(piGlow, box(fKR, su, 0, KRT + 0.42, 0.46, 0.38, KRD - 8.4), krFid);
        LMK.put(piDark, box(fKR, 0, 0, KRT + 0.45, 18, 3.2, 14), krFid);
        if (krFid >= 0) Object.assign(FT[krFid], { top: KRT + 8, hTxt: '226 m (48 lantai)', hSrc: 'Keraton at The Plaza: menara residensial & hotel mewah 48 lantai di sisi barat-laut Plaza Indonesia.' });
      }

      /* Titik Videotron Eksterior Terverifikasi Plaza Indonesia (menghadap langsung Jl. Thamrin & Bundaran HI, 100% di LUAR dinding!) */
      window.__PI_VTRONS = [
        /* 1) Pita LED Ikonik Plaza Indonesia di fasad Timur (Jl. M.H. Thamrin menghadap Bundaran HI!) */
        { cx: -535.4, cz: 1128.0, tx: -0.048, tz: 0.999, w: 54, h: 3.6, y0: 11.4, sd: 4.7, fid: piFid, nm: 'PI-Thamrin-Ribbon' },
        /* 2) Pita LED Sisi Selatan menghadap langsung Bundaran HI! */
        { cx: -569.2, cz: 1176.2, tx: -1.0, tz: 0.0, w: 34, h: 3.6, y0: 11.4, sd: 8.3, fid: piFid, nm: 'PI-HI-South-Ribbon' },
        /* 3) Layar Media Besar sudut utara Plaza Indonesia Extension menghadap Jl. M.H. Thamrin! */
        { cx: -532.0, cz: 1029.0, tx: -0.27, tz: 0.96, w: 20, h: 10.5, y0: 12.0, sd: 1.8, fid: piFid, nm: 'PI-North-Screen' },
      ];
      if (piFid >= 0) Object.assign(FT[piFid], { top: PIH + 8, hTxt: '28 m (Mal 6 lt) · Grand Hyatt 122 m · The Plaza 208 m · Keraton 226 m', hSrc: 'Kompleks Plaza Indonesia (HOK 1990 & Ekspansi 2009): podium ritel 6 lantai penuh tapak + kubah atrium + kolam laguna Grand Hyatt + The Plaza + Keraton.' });
    }
  }

  /* ===== KORIDOR TIMUR BUNDARAN HI: WISMA NUSANTARA (1972) + PULLMAN JAKARTA + MANDARIN ORIENTAL ===== */
  {
    const _eS = { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -1 };
    const _eM = { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2 };
    const _eG = { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 2 };
    const _eL = { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 };
    const mkGridM = (col, litRgb, occ, sx, sy, key) => patch(new THREE.MeshStandardMaterial({ color: col, roughness: 0.12, metalness: 0.16, ..._eG }), key, sh => { hoverable(sh);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
        vec2 _egUv = vec2((vWPos.x + vWPos.z) * ${sx.toFixed(3)}, vWPos.y * ${sy.toFixed(3)});
        vec2 _egFw = max(fwidth(_egUv), vec2(1e-4)), _egF = abs(fract(_egUv) - 0.5);
        float _egFade = 1.0 - smoothstep(0.07, 0.24, max(_egFw.x, _egFw.y));
        float _egMull = mix(0.14, max(smoothstep(0.455 - _egFw.x * 0.75, 0.455 + _egFw.x * 0.75, _egF.x), smoothstep(0.44 - _egFw.y * 0.75, 0.44 + _egFw.y * 0.75, _egF.y)), _egFade);
        diffuseColor.rgb = mix(diffuseColor.rgb, srgb(vec3(0.42, 0.44, 0.47)), _egMull * 0.50);`);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.44, _egMull);
        roughnessFactor = mix(roughnessFactor, max(roughnessFactor, 0.34), (1.0 - smoothstep(0.38, 1.15, uZoom)) * 0.72);`);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec2 cell = floor(_egUv);
          float on = mix(${occ.toFixed(2)}, step(${(1 - occ).toFixed(2)}, hash12(cell + 19.3)), _egFade);
          float lv = mix(0.78, 0.55 + 0.45 * hash12(cell * 2.1 + 7.7), _egFade);
          totalEmissiveRadiance += uNight * (1.0 - _egMull) * mix(vec3(0.025, 0.032, 0.044), vec3(${litRgb.map(v => v.toFixed(3)).join(',')}) * lv, on); }`); });
    const eStone = patch(new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.46, metalness: 0.08, ..._eS }), 'eStone', hoverable);
    const eChamp = patch(new THREE.MeshStandardMaterial({ color: 0xcfb78c, roughness: 0.32, metalness: 0.58, ..._eM }), 'eChamp', hoverable);
    const eDark = patch(new THREE.MeshStandardMaterial({ color: 0x22262c, roughness: 0.38, metalness: 0.54, ..._eM }), 'eDark', hoverable);
    const eRoof = patch(new THREE.MeshStandardMaterial({ color: 0x626466, roughness: 0.84, metalness: 0.04, ..._eS }), 'eRoof', hoverable);
    const eWinOff = mkGridM(0x273545, [0.58, 0.72, 0.86], 0.38, 0.3, 0.27, 'eWinOff');
    const eWinHot = mkGridM(0x2e343c, [0.78, 0.58, 0.34], 0.4, 0.28, 0.29, 'eWinHot');
    const eGlowG = patch(new THREE.MeshStandardMaterial({ color: 0xfff0ce, roughness: 0.2, emissive: 0xffd078, emissiveIntensity: 0.03, ..._eL }), 'eGlowG', sh => { hoverable(sh);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.15, 0.88, 0.46) * (0.02 + 1.25 * uNight);'); });
    const eGlowC = patch(new THREE.MeshStandardMaterial({ color: 0xe8f5ff, roughness: 0.2, emissive: 0x8ad0ff, emissiveIntensity: 0.03, ..._eL }), 'eGlowC', sh => { hoverable(sh);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.74, 1.06, 1.44) * (0.02 + 1.30 * uNight);'); });
    const ePool = patch(new THREE.MeshStandardMaterial({ color: 0x1ba4c2, roughness: 0.1, metalness: 0.12 }), 'ePool', sh => { hoverable(sh);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.14, 0.68, 0.86) * uNight * 0.95;'); });
    const eTeak = patch(new THREE.MeshStandardMaterial({ color: 0x8e6b48, roughness: 0.68, metalness: 0.04, ..._eS }), 'eTeak', hoverable);
    const eLawn = patch(new THREE.MeshStandardMaterial({ color: 0x3b6f34, roughness: 0.86, metalness: 0.02, ..._eS }), 'eLawn', hoverable);

    /* 1) WISMA NUSANTARA (w120691360: 30 lantai 117,5 m — 3 modul baja bertingkat: sayap kiri-kanan 22 lt, inti tengah 30 lt) */
    const wn = REC.b.find(r => r.id === 'w120691360');
    if (wn) {
      const fid = BID.get(wn.id) ?? -1, ring = orient(wn.r.map(pts2))[0], o = obbOf(ring);
      const Lw = o.L, Ww = o.W, fWN = frame(o.cx, o.cz, o.a);
      const POD = 11.0, MIDH = 85.0, TOPH = 117.5;
      /* podium modernis 2 lantai + kanopi pintu masuk menghadap Jl. Thamrin (barat) */
      LMK.put(eStone, ext([ring], 0, POD), fid);
      LMK.put(eWinOff, box(fWN, 0, 0, 0.5, Lw + 0.3, POD - 1.2, Ww + 0.3), fid);
      LMK.put(eDark, box(fWN, 0, 0, POD - 0.5, Lw + 1.0, 0.85, Ww + 1.0), fid);
      /* 3 modul modernis vertikal: badan penuh sampai Lt 22 (85 m), lalu inti tengah naik sampai Lt 30 (117,5 m) */
      LMK.put(eDark, box(fWN, 0, 0, POD, Lw - 1.6, MIDH - POD, Ww - 1.4), fid);
      LMK.put(eWinOff, box(fWN, 0, 0, POD + 0.5, Lw - 1.1, MIDH - POD - 1.5, Ww - 0.9), fid);
      /* sirip baja gelap vertikal khas Wisma Nusantara & spandrel horizontal per lantai */
      for (const sv of [-1, 1]) {
        for (let u = -Lw * 0.46; u <= Lw * 0.46; u += 3.8) LMK.put(eDark, box(fWN, u, sv * (Ww / 2 - 0.3), POD, 0.36, MIDH - POD + 0.5, 0.52), fid);
        for (let y = POD + 3.6; y < MIDH; y += 3.6) LMK.put(eStone, box(fWN, 0, sv * (Ww / 2 - 0.38), y, Lw - 0.8, 0.48, 0.4), fid);
      }
      for (const su of [-1, 1]) {
        for (let v = -Ww * 0.42; v <= Ww * 0.42; v += 3.6) LMK.put(eDark, box(fWN, su * (Lw / 2 - 0.55), v, POD, 0.52, MIDH - POD + 0.5, 0.36), fid);
      }
      LMK.put(eRoof, box(fWN, 0, 0, MIDH, Lw - 1.8, 0.4, Ww - 1.6), fid);
      /* Modul inti tengah Lt 23–30 (85 → 117,5 m) + dak gelap + cincin LED mahkota biru-putih tipis + antena puncak */
      const cL = Lw * 0.42;
      LMK.put(eDark, box(fWN, 0, 0, MIDH, cL, TOPH - MIDH, Ww - 1.4), fid);
      LMK.put(eWinOff, box(fWN, 0, 0, MIDH + 0.5, cL + 0.4, TOPH - MIDH - 1.5, Ww - 0.9), fid);
      for (const sv of [-1, 1]) {
        for (let u = -cL * 0.45; u <= cL * 0.45; u += 3.6) LMK.put(eDark, box(fWN, u, sv * (Ww / 2 - 0.3), MIDH, 0.34, TOPH - MIDH + 0.5, 0.52), fid);
        for (let y = MIDH + 3.6; y < TOPH; y += 3.6) LMK.put(eStone, box(fWN, 0, sv * (Ww / 2 - 0.38), y, cL + 0.6, 0.48, 0.4), fid);
      }
      LMK.put(eRoof, box(fWN, 0, 0, TOPH, cL - 0.6, 0.4, Ww - 2.0), fid);
      for (const sv of [-(Ww - 1.2) / 2, (Ww - 1.2) / 2]) LMK.put(eGlowC, box(fWN, 0, sv, TOPH + 0.35, cL + 0.6, 0.36, 0.4), fid);
      for (const su of [-(cL + 0.6) / 2, (cL + 0.6) / 2]) LMK.put(eGlowC, box(fWN, su, 0, TOPH + 0.35, 0.4, 0.36, Ww - 1.2), fid);
      LMK.put(eDark, box(fWN, 0, 0, TOPH + 0.4, 10, 3.6, 10), fid);
      LMK.put(spireM, cyl(o.cx, o.cz, TOPH + 4.0, 14, 0.35, 0.14, 8), fid);
      if (fid >= 0) Object.assign(FT[fid], { top: TOPH + 18, hTxt: '117,5 m (30 lantai)', hSrc: 'Wisma Nusantara (1972): pencakar langit rangka baja pertama Jakarta, 3 modul bertingkat (sayap 22 lt + inti 30 lt).' });
    }

    /* 2) PULLMAN JAKARTA INDONESIA (w120691230: hotel mewah 14 lantai 45 m bersebelahan Wisma Nusantara + dek kolam & porte-cochere Thamrin) */
    const pm = REC.b.find(r => r.id === 'w120691230');
    if (pm) {
      const fid = BID.get(pm.id) ?? -1, ring = orient(pm.r.map(pts2))[0], o = obbOf(ring);
      const fPM = frame(o.cx, o.cz, o.a), POD = 12.0, HPM = 45.0;
      LMK.put(eStone, ext([ring], 0, POD), fid);
      LMK.put(eRoof, ext([ring], POD, POD + 0.3), fid);
      /* badan menara hotel mundur rapi di atas podium + kanopi drop-off menghadap Jl. Thamrin (barat) */
      const pL = o.L * 0.84, pW = o.W * 0.72;
      LMK.put(eStone, box(fPM, 0, 0, POD, pL, HPM - POD, pW), fid);
      LMK.put(eWinHot, box(fPM, 0, 0, POD + 1.2, pL + 0.4, HPM - POD - 2.6, pW + 0.4), fid);
      for (const sv of [-1, 1]) {
        for (let y = POD + 3.4; y < HPM; y += 3.4) LMK.put(eStone, box(fPM, 0, sv * (pW / 2 + 0.25), y, pL + 0.8, 0.56, 0.44), fid);
        for (let u = -pL * 0.46; u <= pL * 0.46; u += 6.5) LMK.put(eChamp, box(fPM, u, sv * (pW / 2 + 0.34), POD, 0.9, HPM - POD + 0.6, 0.55), fid);
      }
      LMK.put(eRoof, box(fPM, 0, 0, HPM, pL - 0.6, 0.35, pW - 0.6), fid);
      for (const sv of [-(pW + 0.4) / 2, (pW + 0.4) / 2]) LMK.put(eGlowG, box(fPM, 0, sv, HPM + 0.3, pL + 0.6, 0.28, 0.36), fid);
      for (const su of [-(pL + 0.4) / 2, (pL + 0.4) / 2]) LMK.put(eGlowG, box(fPM, su, 0, HPM + 0.3, 0.36, 0.28, pW + 0.6), fid);
      /* kanopi drop-off Thamrin di sisi barat Pullman (-442, 1068) */
      const fPC = frame(-444.5, 1068, 0);
      LMK.put(eChamp, box(fPC, 0, 0, 7.0, 5.2, 0.48, 22), fid);
      LMK.put(eGlowG, box(fPC, 0, 0, 6.80, 4.2, 0.14, 20), fid);
      for (const sz of [-9, 0, 9]) LMK.put(eChamp, cyl(-446.6, 1068 + sz, 0, 7.0, 0.35, 0.3, 10), fid);
      if (fid >= 0) Object.assign(FT[fid], { top: HPM + 6, hTxt: '45 m (14 lantai)', hSrc: 'Pullman Jakarta Indonesia: hotel bintang 5 di kompleks Wisma Nusantara, Jl. M.H. Thamrin.' });
    }

    /* 3) MANDARIN ORIENTAL JAKARTA (w374263985 + w374263986: sudut tenggara Bundaran HI, podium penuh + dek kolam tropis Level 5 + menara 114 m) */
    const mo = REC.b.find(r => r.id === 'w374263985');
    if (mo) {
      LMSKIP.add('w374263986');
      const fid = BID.get(mo.id) ?? -1, rMO = orient(mo.r.map(pts2))[0];
      const mp = REC.p.find(p => p.id === 'w374263986');
      const rShaft = mp ? orient(mp.r.map(pts2))[0] : rMO;
      const oS = obbOf(rShaft), fMO = frame(oS.cx, oS.cz, oS.a);
      const POD = 18.0, HM = 106.0, HT = 114.0;
      /* Podium penuh 2.964 m² berlapis travertine sampanye + etalase hangat + kanopi porte-cochere menghadap Bundaran HI */
      LMK.put(eStone, ext([rMO], 0, POD), fid);
      LMK.put(eRoof, ext([rMO], POD, POD + 0.35), fid);
      for (let i = 0; i < rMO.length; i++) {
        const a = rMO[i], b = rMO[(i + 1) % rMO.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 3) continue;
        const frE = frame(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
        LMK.put(eDark, box(frE, l / 2, 0, POD + 0.2, l + 0.2, 1.15, 0.5), fid);
        LMK.put(eWinHot, box(frE, l / 2, 0, 1.0, l - 1.2, POD - 2.6, 0.3), fid);
        LMK.put(eChamp, box(frE, l / 2, 0, POD - 0.5, l + 0.25, 0.55, 0.72), fid);
      }
      /* Dek Kolam Tropis Level 5 Mandarin Oriental menghadap Bundaran HI (utara-barat podium, x ≈ -432, z ≈ 1356) */
      const fPool = frame(-432, 1357, 0.35);
      LMK.put(eTeak, box(fPool, 0, 0, POD + 0.35, 34, 0.42, 22), fid);
      LMK.put(eLawn, box(fPool, -11, -6, POD + 0.5, 10, 0.38, 10), fid);
      LMK.put(eLawn, box(fPool, 11, -6, POD + 0.5, 10, 0.38, 10), fid);
      LMK.put(stoneLM, box(fPool, 0, 1, POD + 0.55, 20, 0.42, 11), fid);
      LMK.put(ePool, box(fPool, 0, 1, POD + 0.84, 17, 0.32, 8.2), fid);
      /* Kanopi Drop-Off Mewah menghadap Bundaran HI / Jl. Imam Bonjol (-450, 1362) */
      const fDrop = frame(-451.5, 1364, 0.22);
      LMK.put(eChamp, box(fDrop, 0, 0, 7.6, 5.6, 0.5, 22), fid);
      LMK.put(eGlowG, box(fDrop, 0, 0, 7.38, 4.4, 0.14, 20), fid);
      for (const sz of [-8.5, 0, 8.5]) LMK.put(eChamp, cyl(-453.6, 1364 + sz, 0, 7.6, 0.38, 0.32, 10), fid);
      /* Menara Hotel Mandarin Oriental (27 lantai, 18 → 114 m) berpilaster sampanye & kaca perunggu + mahkota emas */
      const ML = Math.max(24, oS.L - 1.5), MW = Math.max(20, oS.W - 1.5);
      LMK.put(eStone, box(fMO, 0, 0, POD, ML, HM - POD, MW), fid);
      LMK.put(eWinHot, box(fMO, 0, 0, POD + 1.5, ML + 0.35, HM - POD - 3.0, MW + 0.35), fid);
      for (const sv of [-1, 1]) {
        for (let u = -ML * 0.46; u <= ML * 0.46; u += 5.4) LMK.put(eChamp, box(fMO, u, sv * (MW / 2 + 0.34), POD, 0.95, HM - POD + 0.8, 0.56), fid);
        for (let y = POD + 3.6; y < HM; y += 3.6) LMK.put(eStone, box(fMO, 0, sv * (MW / 2 + 0.24), y, ML + 0.6, 0.55, 0.42), fid);
      }
      for (const su of [-1, 1]) {
        for (let v = -MW * 0.45; v <= MW * 0.45; v += 5.4) LMK.put(eChamp, box(fMO, su * (ML / 2 + 0.34), v, POD, 0.56, HM - POD + 0.8, 0.95), fid);
        for (let y = POD + 3.6; y < HM; y += 3.6) LMK.put(eStone, box(fMO, su * (ML / 2 + 0.24), 0, y, 0.42, 0.55, MW + 0.6), fid);
      }
      LMK.put(eChamp, box(fMO, 0, 0, HM, ML + 1.2, 1.3, MW + 1.2), fid);
      LMK.put(eStone, box(fMO, 0, 0, HM + 1.1, ML - 6, HT - HM - 1.1, MW - 5), fid);
      LMK.put(eWinHot, box(fMO, 0, 0, HM + 2.0, ML - 5.5, HT - HM - 3.6, MW - 4.5), fid);
      LMK.put(eRoof, box(fMO, 0, 0, HT, ML - 6.6, 0.35, MW - 5.6), fid);
      for (const sv of [-(MW - 4.8) / 2, (MW - 4.8) / 2]) LMK.put(eGlowG, box(fMO, 0, sv, HT + 0.32, ML - 5.4, 0.34, 0.4), fid);
      for (const su of [-(ML - 5.4) / 2, (ML - 5.4) / 2]) LMK.put(eGlowG, box(fMO, su, 0, HT + 0.32, 0.4, 0.34, MW - 4.8), fid);
      LMK.put(eDark, box(fMO, 0, 0, HT + 0.4, 12, 3.0, 9), fid);
      if (fid >= 0) Object.assign(FT[fid], { top: HT + 8, hTxt: '114 m (27 lantai)', hSrc: 'Mandarin Oriental Jakarta: podium travertine penuh menghadap Bundaran HI, kolam tropis Level 5, & menara hotel 27 lantai.' });
    }
  }
}
