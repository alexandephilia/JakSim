import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CEL_GROUND_PARK_GLSL, CEL_GROUND_SURFACE_GLSL, CEL_WATER_GLSL } from '../shaders/cel-shaders.js';

export async function initGround(ctx) {
  const {
    GB, Qd, REC, SD, SW, SX0, SX1, SZ0, SZ1, addFeat, areaR, buildingMat, centroid, hoverable, inRing, loaderSet, orient, patch, pts2, rep, scene, setMeta, tick0
  } = ctx;
const GROUND_FRAG = {
  /* Lantai dasar urban Jakarta terkalibrasi PBR siang hari (0.36..0.45 sRGB = 11-17% linear reflectance, bukan arang 4.7% -> terang & berdimensi!) */
  0: `vec3 c = srgb(mix(vec3(0.36,0.37,0.38), vec3(0.45,0.45,0.44), fbm(vWPos.xz*0.02)));
      vec4 lu = texture2D(uLUTex, mapUV(vWPos)); // warna landuse OSM (dibake)
      c = mix(c, srgb(lu.rgb) * (0.9 + 0.2*vnoise(vWPos.xz*0.35)), lu.a * 0.85);
      c *= 0.92 + 0.08*vnoise(vWPos.xz*0.6); wetMask = 0.5 + 0.5*smoothstep(0.55,0.7,fbm(vWPos.xz*0.05));
      { /* REDESAIN PERMUKAAN LAHAN BILINEAR HALUS: menggantikan kotak-kotak diskret NearestFilter 2 m dengan campuran kanal fisik kontinu
           (R=rumput..hardscape..aspal, G=kampung..paving..plaza, B=jarak mulus dari dinding, A=variasi persil) + tekstur mikro arsitektural anti-alias! */
        vec2 P = vWPos.xz;
        vec2 sj = P + (vec2(fbm(P * 0.14), fbm(P * 0.14 + 11.3)) - 0.5) * 1.15;
        vec4 sf = texture2D(uSurfTex, (sj - uMapXf.xy) / uMapXf.zw);
        vec4 sfRaw = texture2D(uSurfTex, (P - uMapXf.xy) / uMapXf.zw);
        float surf = sf.r, prest = sf.g, dist = sfRaw.b * 63.75, lot = sf.a;
        /* [T1] FILTER PER-OKTAF: dulu SATU saklar (0,05..0,34 m/px) mematikan SEMUA detail sekaligus -> tanah polos di bawah zoom ±3,
           padahal pelat beton 2,6 m & granit 1,4 m masih jelas terlihat. Sekarang tiap fitur memudar di batas Nyquist-nya sendiri,
           dan memudar ke WARNA RATA-RATANYA (bukan berganti material). */
        float fwP = max(length(fwidth(P)) * 0.7071, 1e-4);
        float det  = 1.0 - smoothstep(0.03, 0.09, fwP);  /* mikro: paving blok 0,24-0,46 m, butir agregat */
        float detM = 1.0 - smoothstep(0.14, 0.36, fwP);  /* modul granit 1,4 m, aus rumput */
        float detL = 1.0 - smoothstep(0.26, 0.66, fwP);  /* pelat beton 2,6 m */
        float detX = 1.0 - smoothstep(0.90, 2.40, fwP);  /* menengah 3-8 m: tambalan, noda, genangan */ float dampT = 0.0;
        float wLawn = 1.0 - smoothstep(0.14, 0.36, surf);
        float wAsph = smoothstep(0.68, 0.90, surf);
        float wHard = clamp(1.0 - wLawn - wAsph, 0.0, 1.0);
        float wPlaza = smoothstep(0.62, 0.88, prest);
        float wAlley = 1.0 - smoothstep(0.12, 0.38, prest);

        /* 1) Rumput halaman tropis segar (kanal biru seimbang -> hijau alami cerah, bukan olive pekat!) + tanah lembap di bawah tritisan */
        float clump = fbm(P * 0.22 + 3.0), tuft = det > 0.002 ? mix(0.5, fbm(P * 1.85), det) : 0.5; /* [SR] mikro hanya dihitung bila terlihat */
        vec3 sLawn = srgb(mix(vec3(0.33, 0.50, 0.24), vec3(0.48, 0.61, 0.28), clump)) * (0.90 + 0.18 * tuft);
        float eaveSoil = (1.0 - smoothstep(0.6, 2.8, dist)) * smoothstep(0.35, 0.72, fbm(P * 0.55));
        sLawn = mix(sLawn, srgb(vec3(0.38, 0.34, 0.25)), eaveSoil * 0.55);

        /* 2) Pelataran beton & paving blok arsitektural hangat (anti-alias halus tanpa moire) */
        vec2 qc = fract(P / 2.6); float jnc = min(min(qc.x, 1.0 - qc.x), min(qc.y, 1.0 - qc.y));
        float row = floor(P.y / 0.24); vec2 bp = vec2(P.x / 0.46 + 0.5 * mod(row, 2.0), P.y / 0.24), fp = fract(bp);
        float jnp = min(min(fp.x, 1.0 - fp.x) * 0.46, min(fp.y, 1.0 - fp.y) * 0.24), bid = hash12(floor(bp));
        vec3 baseConc = srgb(mix(vec3(0.48, 0.46, 0.41), vec3(0.57, 0.55, 0.49), vnoise(P * 0.25))) * (0.92 + 0.10 * hash12(floor(P / 2.6)));
        baseConc *= 1.0 - 0.18 * (1.0 - smoothstep(0.0, 0.024 + fwP / 2.6, jnc)) * detL;
        vec3 basePave = srgb(mix(vec3(0.50, 0.44, 0.37), vec3(0.58, 0.53, 0.46), lot) * mix(0.97, 0.88 + 0.18 * bid, det)) * mix(0.90, 0.80 + 0.20 * smoothstep(0.0, 0.022, jnp), det);
        vec3 sPave = mix(baseConc, basePave, smoothstep(0.35, 0.65, fbm(P * 0.08 + lot * 2.0))); /* paving tetap paving di zoom jauh (dulu berubah jadi beton) */
        /* gang kampung: beton hangat sedikit lebih tergerus + got halus tepi dinding */
        float got = (1.0 - smoothstep(0.35, 1.5, dist)) * (0.45 + 0.45 * fbm(P * 0.65));
        sPave = mix(sPave, sPave * 0.88 * mix(vec3(1.0), vec3(0.62, 0.60, 0.56), got * 0.55), wAlley * 0.65);

        /* 3) Granit / travertine plaza CBD modern hangat (modul 1.4 m + pita aksen halus ber-AA) */
        vec2 fg = fract(P / 1.4); float jng = min(min(fg.x, 1.0 - fg.x), min(fg.y, 1.0 - fg.y));
        float fwB = fwP / 8.4, bFade = 1.0 - smoothstep(0.14, 0.36, fwB);
        float bxA = smoothstep(0.5 - fwB, 0.5 + fwB, fract(P.x / 8.4)) * (1.0 - smoothstep(1.0 - fwB, 1.0, fract(P.x / 8.4)));
        float byA = smoothstep(0.84 - fwB, 0.84 + fwB, fract(P.y / 8.4)) * (1.0 - smoothstep(1.0 - fwB, 1.0, fract(P.y / 8.4)));
        float band = mix(0.08, bxA * byA, bFade);
        vec3 sPlaza = srgb(mix(vec3(0.58, 0.55, 0.49), vec3(0.66, 0.62, 0.56), mix(0.5, hash12(floor(P / 1.4)), detM)));
        sPlaza = mix(sPlaza, srgb(vec3(0.36, 0.35, 0.34)), band * 0.55) * (1.0 - 0.14 * (1.0 - smoothstep(0.0, 0.016 + fwP / 1.4, jng)) * detM);

        /* 4) Aspal servis / pelataran parkir beragregat halus (terkalibrasi PBR siang hari!) */
        float agg = det > 0.002 ? mix(0.5, vnoise(P * 8.0), det) : 0.5;
        vec3 sAsph = srgb(mix(vec3(0.31, 0.32, 0.33), vec3(0.39, 0.39, 0.40), fbm(P * 0.12))) * (0.92 + 0.14 * agg * det);
        sAsph *= 1.0 - 0.14 * smoothstep(0.68, 0.86, fbm(P * 0.5 + 2.0));

        vec3 sHard = mix(sPave, sPlaza, wPlaza);
        vec3 s = sLawn * wLawn + sHard * wHard + sAsph * wAsph;
        /* [T2] LAPISAN MENENGAH 1-20 m (BARU): yang membuat tanah "kaya" di zoom menengah. Selalu aktif, tiap fitur ber-AA sendiri. */
        { float stainN = fbm(P * 0.11 + lot * 3.1), stainF = fbm(P * 0.37 + 7.7);
          /* a) noda umur/cuaca per kavling ±7% */
          s *= 0.93 + 0.14 * stainN;
          /* b) jejak air & lumut di kaki dinding (0-4 m) */
          float drip = (1.0 - smoothstep(0.3, 4.0, dist)) * mix(0.3, smoothstep(0.45, 0.75, fbm(P * 0.9 + 3.3)), detM);
          s = mix(s, s * vec3(0.78, 0.82, 0.74), drip * 0.55 * (wHard + 0.4 * wAsph));
          /* c) aspal: tambalan persegi 2-4 m (tepi ber-AA) & noda oli */
          vec2 pcl = floor(P / 4.5), pfl = fract(P / 4.5), hp = vec2(hash12(pcl + 3.1), hash12(pcl + 9.7)); float phl = hash12(pcl + 17.0), aaP = fwP / 4.5 * 1.5 + 0.01;
          float rx = smoothstep(0.12, 0.12 + aaP, pfl.x) * (1.0 - smoothstep(0.45 + 0.4 * hp.x, 0.45 + 0.4 * hp.x + aaP, pfl.x));
          float ry = smoothstep(0.15, 0.15 + aaP, pfl.y) * (1.0 - smoothstep(0.50 + 0.35 * hp.y, 0.50 + 0.35 * hp.y + aaP, pfl.y));
          s = mix(s, s * (phl > 0.86 ? 0.80 : 1.13), step(0.72, phl) * rx * ry * wAsph * 0.7 * detX);
          vec2 ocl = floor(P / 3.5), opl = (fract(P / 3.5) - 0.5 - (vec2(hash12(ocl + 1.3), hash12(ocl + 5.9)) - 0.5) * 0.5) * 3.5;
          s *= 1.0 - 0.32 * step(0.55, hash12(ocl + 11.0)) * (1.0 - smoothstep(0.25, 0.9 + fwP, length(opl * vec2(1.0, 1.6)))) * wAsph * (1.0 - smoothstep(0.35, 0.9, fwP));
          /* d) rumput: bercak kering kekuningan */
          s = mix(s, s * vec3(1.22, 1.08, 0.70), smoothstep(0.58, 0.78, fbm(P * 0.045 + 5.0)) * wLawn * 0.45);
          /* e) rumput liar di sambungan rumput-pelataran */
          s = mix(s, srgb(vec3(0.30, 0.42, 0.18)), wLawn * (1.0 - wLawn) * 4.0 * smoothstep(0.4, 0.7, stainF) * 0.5);
          /* f) area cekung lembap: gelap-dingin & lebih basah saat hujan */
          float damp = smoothstep(0.62, 0.80, fbm(P * 0.07 + 13.0)) * (wHard + wAsph);
          s *= mix(vec3(1.0), vec3(0.84, 0.86, 0.90), damp * 0.6); dampT = damp; }
        bh = (tuft * wLawn + mix(smoothstep(0.0, 0.024, jnc), smoothstep(0.0, 0.016, jng), wPlaza) * wHard + agg * 0.45 * wAsph);
        bk = (0.72 * wLawn + mix(0.52, 0.34, wPlaza) * wHard + 0.52 * wAsph) * mix(0.25, 1.0, max(det, detL * 0.6)); /* [T1] relief pelat besar bertahan lebih lama */
        rv = -0.22 * wPlaza * wHard + 0.08 * wAsph;
        isRoadF = 0.55 * wAsph;
        wetMask = max(clamp(0.35 * wLawn + 0.85 * wHard + 0.98 * wAsph, 0.25, 1.0), dampT);
        /* AO kontak kaki bangunan lembut (0.78..1.0 agar tidak double-crush bersama uAOTex _aoContact + canyonAO + GTAO!) */
        float wallAO = mix(0.78, 1.0, smoothstep(0.0, 2.8, dist));
        c = mix(c, s * (0.96 + 0.08 * lot), 0.92) * wallAO; }`,
  10: `float al = vUvW.x, ac = vUvW.y * vRoad.x, Lr = vRoad2.x;
      vec3 c = srgb(mix(vec3(0.27,0.28,0.29), vec3(0.34,0.34,0.35), fbm(vWPos.xz*0.08)));
      float zbFw = fwidth(al), zbFade = 1.0 - smoothstep(0.16, 0.52, zbFw);
      float zbRaw = smoothstep(0.45 - zbFw * 0.6, 0.45 + zbFw * 0.6, fract(al / 1.0));
      float bar = mix(0.52, zbRaw, zbFade) * step(0.35, al) * step(al, Lr - 0.35) * step(0.25, ac) * step(ac, vRoad.x - 0.25);
      c = mix(c, srgb(vec3(0.9,0.89,0.84)), bar * mix(0.62, 0.92, zbFade)); wetMask = 1.0; isRoadF = 1.0;`,
  11: `vec3 c = srgb(vec3(0.9,0.89,0.84)); wetMask = 1.0;`,
  1: `float stCoord = dot(vWPos.xz, vec2(0.7071,0.7071)) / 7.0; float stFw = fwidth(stCoord);
      float stRaw = smoothstep(0.5 - stFw, 0.5 + stFw, fract(stCoord)) * (1.0 - smoothstep(1.0 - stFw, 1.0, fract(stCoord)));
      float st = 0.96 + 0.04 * mix(0.5, stRaw, 1.0 - smoothstep(0.15, 0.36, stFw));
      float tuft = fbm(vWPos.xz*1.7), clump = fbm(vWPos.xz*0.22 + 3.0);
      /* Rumput taman tropis seimbang secara fisik (kanal biru 0.21..0.26 -> segar alami di AgX, nol hijau pekat beracun!) */
      vec3 c = srgb(mix(vec3(0.30,0.48,0.21), vec3(0.49,0.60,0.26), clump)) * st * (0.90 + 0.20*tuft);
      c = mix(c, srgb(vec3(0.56,0.54,0.28)), smoothstep(0.68,0.84, fbm(vWPos.xz*0.07+7.0))*0.35);
      float edgeG = 1.0 - smoothstep(0.45, 0.85, texture2D(uGreenBlur, mapUV(vWPos)).r);
      float underT = 1.0 - smoothstep(0.52, 0.86, texture2D(uAOTex, mapUV(vWPos)).r);
      float soil = clamp(max(edgeG * 0.24, underT * 0.30) * smoothstep(0.46, 0.86, vnoise(vWPos.xz*0.5) + 0.22*tuft), 0.0, 1.0);
      c = mix(c, srgb(mix(vec3(0.38,0.35,0.22), vec3(0.48,0.44,0.28), vnoise(vWPos.xz*2.0))), soil);
      /* Variasi angin rumput halus (tanpa menyuntik uSunCol tak terbayang ke albedo -> bayangan pohon/gedung tetap akurat 100%!) */
      { vec2 wD = normalize(uWind.xy + vec2(1e-4, 0.0));
        float gs = gustAt(vWPos.xz, uTime); float br = gs * (0.55 + 0.45 * fbm(vWPos.xz * 0.35 - wD * uTime * 2.0)) * (1.0 - soil) * (1.0 - wetAt(vWPos.xz) * 0.7);
        c = mix(c, c * vec3(1.14, 1.18, 1.02), clamp(br * 0.85, 0.0, 0.52)); }
      ${CEL_GROUND_PARK_GLSL}
      bh = tuft * 0.8 + vnoise(vWPos.xz*6.0)*0.35; bk = 0.85 * (1.0 - soil*0.5); rv = 0.05; wetMask = 0.25 + soil*0.5; lampK = 0.45;`,
  2: `float wR = vRoad.x, nL = max(vRoad.y, 1.0), ac = vUvW.y * wR, al = vUvW.x, lw = wR / nL, fl = vRoad.z, Lr = vRoad2.x;
      float isBus = mod(floor(fl/2.0), 2.0), isFoot = mod(floor(fl/4.0), 2.0), noZeb = mod(floor(fl/8.0), 2.0), two = mod(fl, 2.0), cls = vRoad2.y;
      vec3 c = srgb(mix(vec3(0.27,0.28,0.29), vec3(0.34,0.34,0.35), fbm(vWPos.xz*0.08)));
      vec2 pc6 = floor(vWPos.xz / 7.0); float ph6 = hash12(pc6); vec2 pf6 = fract(vWPos.xz / 7.0);
      float fwR = fwidth(vWPos.x) + fwidth(vWPos.z);
      float detR = 1.0 - smoothstep(0.18, 0.58, fwR); /* mikro (retak, agregat) */
      float detW = 1.0 - smoothstep(0.35, 1.00, fwR), detP = 1.0 - smoothstep(1.4, 3.6, fwR); /* [T1] jalur roda/ubin ±1 m dan tambalan 7 m punya ambang sendiri (dulu ikut mikro, hilang di zoom ±3) */
      float aa6 = fwR / 7.0 + 0.004;
      float patchA = step(0.86, ph6) * smoothstep(0.12, 0.12 + aa6, pf6.x) * (1.0 - smoothstep(0.82, 0.82 + aa6, pf6.x)) * smoothstep(0.18, 0.18 + aa6, pf6.y) * (1.0 - smoothstep(0.9, 0.9 + aa6, pf6.y)) * detP;
      c *= mix(1.0, 0.84 + 0.30 * hash12(pc6 + 1.7), patchA);
      float crack = detR > 0.002 ? (1.0 - smoothstep(0.0, 0.025, abs(fbm(vWPos.xz * 0.45) - 0.5))) * step(0.55, vnoise(vWPos.xz * 0.12)) * detR : 0.0; /* [SR] retak & butir hanya dihitung bila terlihat */
      c *= mix(0.965, 1.0 - 0.35 * crack, detR); /* [OPSI 1] mean-preserving fade: aspal tidak ikut memucat saat zoom out! */
      float agg = detR > 0.002 ? vnoise(vWPos.xz * 9.0) : 0.5; c *= mix(1.0, 0.92 + 0.16 * agg, detR);
      bh = (agg * 0.5 + vnoise(vWPos.xz * 3.0) * 0.4 - crack * 0.8) * detR; bk = 0.55 * detR; rv = 0.10 * (agg - 0.5) * detR;
      float dashFw = fwidth(al / 9.0), acFw = fwidth(ac);
      if (isBus > 0.5) c = srgb(mix(vec3(0.42,0.24,0.22), vec3(0.50,0.30,0.27), fbm(vWPos.xz*0.1)));
      if (isFoot > 0.5) { vec2 tq = fract(vWPos.xz*1.1); float jt = min(min(tq.x,1.0-tq.x), min(tq.y,1.0-tq.y)); c = srgb(mix(vec3(0.64,0.60,0.54), vec3(0.72,0.68,0.60), vnoise(vWPos.xz*0.4))) * mix(0.95, 0.9 + 0.1*smoothstep(0.0,0.07,jt), detW); }
      else {
        for (int k=0;k<8;k++){ if (float(k) >= nL) break; float cx = (float(k)+0.5)*lw; c *= 1.0 - 0.09*mix(0.30, 1.0-smoothstep(0.4,0.9,abs(abs(ac-cx)-0.75)), detW); } /* [T1] jalur roda memudar ke rata-rata, bukan hilang */
        float endF = smoothstep(4.0, 9.0, al) * smoothstep(4.0, 9.0, Lr - al);
        float dashFade = 1.0 - smoothstep(0.14, 0.36, dashFw);
        float dashPat = mix(0.42, 1.0 - smoothstep(0.42 - dashFw, 0.42 + dashFw, fract(al / 9.0)), dashFade);
        float mk = (1.0 - smoothstep(0.08, 0.15, abs(ac - 0.3))) + (1.0 - smoothstep(0.08, 0.15, abs(ac - (wR - 0.3))));
        for (int k=1;k<8;k++){ if (float(k) >= nL) break; float x = float(k)*lw; float ln = 1.0 - smoothstep(0.06, 0.12, abs(ac - x));
          float center = two > 0.5 && abs(x - wR*0.5) < 0.05 ? 1.0 : dashPat; mk = max(mk, ln*center); }
        mk *= endF * step(1.5, cls);
        float zeb = 0.0; if (cls > 3.5 && isBus < 0.5 && noZeb < 0.5 && Lr > 40.0) { float zz = step(2.5, al) * step(al, 6.5) + step(Lr - 6.5, al) * step(al, Lr - 2.5); zeb = zz * smoothstep(0.42, 0.58, fract(ac/1.1)) * step(0.6, ac) * step(ac, wR - 0.6) * (1.0 - smoothstep(0.10, 0.28, acFw)); }
        mk = max(mk, zeb);
        mk *= 1.0 - smoothstep(0.06, 0.18, acFw); c = mix(c, srgb(vec3(0.88,0.87,0.82)), mk*0.85);
        /* kanstin hitam-putih Jakarta: box-filter mulus ke abu rata sebelum menembus batas Nyquist -> NOL kedip zoom out! */
        if (cls > 2.5 && isBus < 0.5) {
          float kEdge = max(1.0 - smoothstep(0.18, 0.28, ac), 1.0 - smoothstep(0.18, 0.28, wR - ac));
          float kGut = max(1.0 - smoothstep(0.24, 0.62, ac), 1.0 - smoothstep(0.24, 0.62, wR - ac)) * (1.0 - kEdge);
          float kFw = dashFw * (9.0 / 1.3);
          float kFade = 1.0 - smoothstep(0.12, 0.42, kFw);
          float kBlk = mix(0.5, smoothstep(0.46 - kFw, 0.54 + kFw, fract(al / 1.3)), kFade);
          vec3 kCol = mix(srgb(vec3(0.14, 0.14, 0.15)), srgb(vec3(0.84, 0.83, 0.80)), kBlk);
          c = mix(c, kCol, kEdge * (1.0 - smoothstep(0.25, 0.72, acFw)) * 0.85);
          c *= 1.0 - 0.22 * kGut * mix(0.48, 1.0, detR);
        }
        isRoadF = 1.0;
      }
      wetMask = 1.0;`,
  3: `float swFw = fwidth(vWPos.x) + fwidth(vWPos.z), swDet = 1.0 - smoothstep(0.22, 0.72, swFw);
      vec2 tq = fract(vWPos.xz * 0.9); float jt = min(min(tq.x,1.0-tq.x), min(tq.y,1.0-tq.y)); float tid = hash12(floor(vWPos.xz * 0.9));
      vec3 c = srgb(mix(vec3(0.55,0.53,0.49), vec3(0.64,0.62,0.57), vnoise(vWPos.xz*0.3))) * mix(0.96, 0.93 + 0.1*tid, swDet) * mix(0.92, 0.84 + 0.16*smoothstep(0.0,0.06,jt), swDet);
      c *= mix(0.98, 0.94 + 0.08 * vnoise(vWPos.xz * 6.0), swDet); bh = (smoothstep(0.0, 0.06, jt) * 0.8 + vnoise(vWPos.xz*7.0)*0.2) * swDet; bk = 0.5 * swDet; rv = 0.08*(tid-0.5)*swDet; wetMask = 0.8;`,
  4: `float ac = (vUvW.y - 0.5) * vRoad.x, al = vUvW.x;
      float rFwL = fwidth(al / 0.65), rFwC = fwidth(ac);
      float slpFade = 1.0 - smoothstep(0.14, 0.45, rFwL), railFade = 1.0 - smoothstep(0.12, 0.55, rFwC);
      vec3 c = srgb(mix(vec3(0.38,0.35,0.32), vec3(0.50,0.46,0.41), vnoise(vWPos.xz*3.0)));
      float rail = 0.0, slp = 0.0;
      float slpPat = mix(0.38, smoothstep(0.38 + rFwL * 0.5, 0.38 - rFwL * 0.5, fract(al/0.65)), slpFade);
      for (int k=0;k<2;k++){ float tc = k==0 ? -2.1 : 2.1; float d = abs(ac - tc);
        slp = max(slp, step(d, 1.35) * slpPat); rail = max(rail, (1.0 - smoothstep(0.06, 0.12 + rFwC * 0.5, abs(d - 0.72))) * (0.28 + 0.72 * railFade)); }
      c = mix(c, srgb(vec3(0.30,0.28,0.27)), slp*0.9); c = mix(c, srgb(vec3(0.74,0.74,0.76)), rail); wetMask = 0.6; isRoadF = rail*0.8;`,
  5: `vec2 q = vWPos.xz - uPlazaC; float an = atan(q.y, q.x), rd = length(q);
      float plFw = fwidth(rd / 3.0), anFw = min(fwidth(an * 8.0 / 3.14159), 1.0);
      float plFade = 1.0 - smoothstep(0.14, 0.38, max(plFw, anFw));
      float rPat = smoothstep(0.5 - plFw, 0.5 + plFw, fract(rd / 3.0)) * (1.0 - smoothstep(1.0 - plFw, 1.0, fract(rd / 3.0)));
      float aPat = smoothstep(0.5 - anFw, 0.5 + anFw, fract(an * 8.0 / 3.14159)) * (1.0 - smoothstep(1.0 - anFw, 1.0, fract(an * 8.0 / 3.14159)));
      float plPat = mix(0.25, aPat * rPat, plFade);
      vec3 c = srgb(mix(vec3(0.84,0.81,0.74), vec3(0.73,0.70,0.64), plPat)); wetMask = 1.0;`,
  6: `float y = -vWPos.y; float st = fbm(vec2(dot(vWPos.xz, vec2(0.01,0.013))*8.0, y*0.25));
      vec3 c = y < 1.6 ? srgb(vec3(0.42,0.38,0.33)) : srgb(mix(vec3(0.42,0.30,0.21), vec3(0.58,0.44,0.30), step(0.5, fract(y/7.0 + st*0.6))));
      c *= 0.85 + 0.15*vnoise(vWPos.xz*0.4 + y); wetMask = 0.0;`,
  7: `float pFwS = fwidth(vWPos.x / 6.0);
      float pStrip = mix(0.5, smoothstep(0.5 - pFwS, 0.5 + pFwS, fract(vWPos.x / 6.0)), 1.0 - smoothstep(0.15, 0.36, pFwS));
      vec3 c = srgb(mix(vec3(0.33,0.52,0.20), vec3(0.38,0.56,0.22), pStrip)); wetMask = 0.3;
      vec2 q = fract(vWPos.xz/18.0); float qFw = max(fwidth(vWPos.x), fwidth(vWPos.z)) / 18.0;
      float ln = (1.0 - smoothstep(0.0, max(0.012, qFw * 1.35), min(min(q.x,1.0-q.x), min(q.y,1.0-q.y)))) * (1.0 - smoothstep(0.06, 0.22, qFw)); c = mix(c, srgb(vec3(0.9)), ln*0.6);`,
  8: `float pkFw = fwidth(vWPos.x / 2.6), pkFade = 1.0 - smoothstep(0.16, 0.52, pkFw);
      vec3 c = srgb(mix(vec3(0.31,0.32,0.33), vec3(0.38,0.38,0.39), fbm(vWPos.xz*0.1)));
      float st = (1.0 - smoothstep(0.0, 0.05 + pkFw * 0.4, abs(fract(vWPos.x/2.6) - 0.5) - 0.45)) * pkFade; c = mix(c, srgb(vec3(0.85)), st*0.5*step(0.5, fract(vWPos.z/11.0)+0.3)); wetMask = 1.0; isRoadF = 1.0;`,
  12: `float cFw = fwidth(vUvW.x), cFade = 1.0 - smoothstep(0.14, 0.48, cFw);
      vec3 c = srgb(mix(vec3(0.62,0.61,0.58), vec3(0.72,0.71,0.68), vnoise(vWPos.xz*1.7)));
      float stp = mix(0.5, smoothstep(0.46 - cFw * 0.5, 0.54 + cFw * 0.5, fract(vUvW.x / 1.0)), cFade);
      c = mix(c, mix(srgb(vec3(0.10)), srgb(vec3(0.84)), stp), vRoad.z * (0.45 + 0.55 * cFade)); c *= mix(0.95, 0.9 + 0.1 * vnoise(vWPos.xz * 9.0), cFade); wetMask = 0.7; bh = vnoise(vWPos.xz*6.0)*cFade; bk = 0.3*cFade;`,
  9: `float lit_ = fbm(vWPos.xz*1.3); vec3 c = srgb(mix(vec3(0.30,0.40,0.22), vec3(0.46,0.41,0.28), smoothstep(0.35,0.7,lit_))); bh = lit_; bk = 0.8; wetMask = 0.2;`,
};
/* PENTING: tangga polygonOffset pure-units (factor=0 -> 0.0m slope-scaled depth inversion di semua zoom & kemiringan!):
   slab6 (+16) < base0 (+12) < park1 (+6) < area7/8/9 (+4) < water (+2) < sidewalk3/5 (-2) < kerb12/roadDisk (-4) < road2 (-6) < rail4 (-8) < zebra10/11 (-10) */
const GND_POFF = { 6: [0, 16], 0: [0, 12], 1: [0, 6], 7: [0, 4], 8: [0, 4], 9: [0, 4], 3: [0, -2], 5: [0, -2], 12: [0, -4], 2: [0, -6], 4: [0, -8], 10: [0, -10], 11: [0, -10] };
/* ================= [GROUND v2] MATERIAL TANAH BERTEKSTUR (CC0 ambientCG, assets/ground) =================
   4 lapis 512² dalam texture array: 0 rumput A, 1 rumput B, 2 rumput aus/belang, 3 tanah. ground_data = (tinggi, roughness, AO).
   RATIO DETAIL: warna akhir = warna desain × (tekstur / rata-rata teksturnya [mip 1×1]) -> palet hasil tuning tetap sama secara rata-rata,
   dari jauh (mip) otomatis IDENTIK dengan sebelumnya (nol lompatan saat zoom), dari dekat struktur material nyata.
   Anti-tiling: 2 lookup dengan offset acak per varian noise frekuensi rendah (teknik "texture repetition" IQ), turunan UV eksplisit (textureGrad).
   Sebelum aset termuat (uGndOn = 0) jalur prosedural lama berjalan apa adanya. */
const GND_TEX_GLSL = `
uniform highp sampler2DArray uGndA; uniform highp sampler2DArray uGndD; uniform float uGndOn;
void gndS(float L, vec2 uv, out vec3 A, out vec3 D){
  float k = vnoise(uv * 0.11 + L * 7.13) * 7.0, i = floor(k), f = fract(k);
  vec2 oA = fract(sin(vec2(3.1, 7.3) * (i + L * 5.0)) * 437.585), oB = fract(sin(vec2(3.1, 7.3) * (i + 1.0 + L * 5.0)) * 437.585);
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  vec3 a = textureGrad(uGndA, vec3(uv + oA, L), dx, dy).rgb, b = textureGrad(uGndA, vec3(uv + oB, L), dx, dy).rgb;
  float w = smoothstep(0.2, 0.8, f - 0.1 * dot(a - b, vec3(1.0)));
  A = mix(a, b, w);
  D = mix(textureGrad(uGndD, vec3(uv + oA, L), dx, dy).rgb, textureGrad(uGndD, vec3(uv + oB, L), dx, dy).rgb, w);
}
vec3 gndRatio(vec3 A, float L){ return clamp(A / max(textureLod(uGndA, vec3(0.5, 0.5, L), 9.0).rgb, vec3(1e-3)), vec3(0.35), vec3(2.4)); }
`;
const GROUND_TEX = {
  /* rumput taman: 2 varietas berpetak ±50 m + petak aus/injakan (fbm) memakai warna tekstur belang asli; tepi & bawah tajuk (soil) ikut */
  1: `if (uGndOn > 0.001) { vec3 _c0 = c, _a0, _d0, _a1, _d1, _a2, _d2; float _bh0 = bh, _rv0 = rv; vec2 _tu = vWPos.xz / 2.4;
        gndS(0.0, _tu, _a0, _d0); gndS(1.0, _tu * 0.93 + 0.41, _a1, _d1); gndS(2.0, _tu * 0.8 + 0.17, _a2, _d2);
        float _gv = smoothstep(0.30, 0.70, fbm(vWPos.xz * 0.021 + 11.0)), _wn = clamp(smoothstep(0.60, 0.82, fbm(vWPos.xz * 0.045 + 4.0)) * 0.5 + soil * 0.35, 0.0, 0.8);
        c *= mix(gndRatio(_a0, 0.0), gndRatio(_a1, 1.0), _gv);
        c = mix(c, _a2 * 0.92, _wn);
        vec3 _d = mix(mix(_d0, _d1, _gv), _d2, _wn); c *= mix(1.0, _d.b, 0.28);
        bh = mix(bh, _d.r * 1.4, 0.75); rv += (_d.g - 0.55) * 0.16;
        c = mix(c, _c0, max(uCel, 1.0 - uGndOn)); bh = mix(_bh0, bh, uGndOn); rv = mix(_rv0, rv, uGndOn); }`,
  /* lapangan olahraga: pola pangkas & garis tetap, struktur rumput B */
  7: `if (uGndOn > 0.001) { vec3 _c0 = c, _a, _d; gndS(1.0, vWPos.xz / 2.0, _a, _d);
        c *= mix(vec3(1.0), gndRatio(_a, 1.0), 0.85); c *= mix(1.0, _d.b, 0.28); bh = mix(bh, _d.r, uGndOn); bk = mix(bk, 0.6, uGndOn); c = mix(c, _c0, max(uCel, 1.0 - uGndOn)); }`,
  /* lantai hutan/semak: serasah & rumput belang + bercak tanah, teduh tajuk */
  9: `if (uGndOn > 0.001) { vec3 _c0 = c, _a2, _d2, _a3, _d3; gndS(2.0, vWPos.xz / 2.2, _a2, _d2); gndS(3.0, vWPos.xz / 2.6 + 0.3, _a3, _d3);
        float _s = smoothstep(0.40, 0.70, fbm(vWPos.xz * 0.08 + 2.0)) * 0.6; vec3 _d = mix(_d2, _d3, _s);
        c = mix(c, mix(_a2, _a3, _s) * vec3(0.78, 0.82, 0.72), 0.65); c *= mix(1.0, _d.b, 0.28); bh = mix(bh, _d.r * 1.3, uGndOn); bk = mix(bk, 0.85, uGndOn); c = mix(c, _c0, max(uCel, 1.0 - uGndOn)); }`,
  /* lahan dasar (landuse): hanya detail luminansi tanah, warna landuse OSM tidak digeser */
  0: `if (uGndOn > 0.001) { vec3 _a, _d; gndS(3.0, vWPos.xz / 3.0, _a, _d);
        c *= mix(1.0, dot(gndRatio(_a, 3.0), vec3(0.2126, 0.7152, 0.0722)), 0.45 * (1.0 - uCel) * uGndOn); }`,
};
function groundMat(kind, extra = {}) {
  const po = GND_POFF[kind];
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0, ...(po ? { polygonOffset: true, polygonOffsetFactor: po[0], polygonOffsetUnits: po[1] } : {}), ...extra });
  m.userData.uni = { uPlazaC: { value: new THREE.Vector2() } };
  return patch(m, 'gnd' + kind, sh => {
    hoverable(sh);
    if (GROUND_TEX[kind]) sh.fragmentShader = rep(sh.fragmentShader, 'varying vec3 vWPos;\n', 'varying vec3 vWPos;\n' + GND_TEX_GLSL);
    sh.vertexShader = rep(sh.vertexShader, '#include <common>', `#include <common>
      attribute vec2 aUvW; attribute vec3 aRoad; attribute vec2 aRoad2; varying vec2 vUvW; varying vec3 vRoad; varying vec2 vRoad2;`);
    sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
      vUvW = aUvW; vRoad = aRoad; vRoad2 = aRoad2;`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', `#include <common>
      uniform vec2 uPlazaC; varying vec2 vUvW; varying vec3 vRoad; varying vec2 vRoad2;`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
      float wetMask = 0.0; float isRoadF = 0.0; float bh = 0.0, bk = 0.0, rv = 0.0; float lampK = 1.0;
      ${GROUND_FRAG[kind]}
      ${GROUND_TEX[kind] || ''}
      vec2 muv = mapUV(vWPos);
      float gao = texture2D(uAOTex, muv).r;
      float puddle = smoothstep(0.52, 0.62, fbm(vWPos.xz*0.06 + 3.0));
      float localRain = rainAt(vWPos.xz);
      float wet = wetAt(vWPos.xz) * wetMask;
      c *= mix(1.0, 0.62, wet);
      ${CEL_GROUND_SURFACE_GLSL}`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      /* Aspal & terrain basah saat hujan: lembap gelap berkilau lembut (roughness 0.22..0.46), BUKAN cermin 0.05 yang menyilaukan! */
      roughnessFactor = mix(roughnessFactor, mix(0.46, 0.22, puddle), wet);
      /* Aspal kering asli bertekstur kasar (roughness 0.78, BUKAN 0.40 plastik licin!) */
      roughnessFactor = mix(roughnessFactor, 0.78, isRoadF*(1.0-wet)) + rv * (1.0 - wet);`);
    /* ortho: spekular langsung diredam saat hujan, TAPI menyala berkilau (wet sheen pasca-hujan) begitu matahari keluar di atas aspal basah! */
    sh.fragmentShader = rep(sh.fragmentShader, '#include <aomap_fragment>', `#include <aomap_fragment>
      float _postRainSun = wet * (1.0 - uOvercast * 0.88) * (1.0 - uNight);
      reflectedLight.directSpecular *= mix(1.0, mix(0.18, 1.35, _postRainSun), wet) * mix(1.0, 0.45, uNight);
      reflectedLight.indirectSpecular *= mix(1.0, mix(0.88, 1.28, _postRainSun), wet * puddle) * mix(1.0, 0.82, uNight * wet);
      vec3 _Np = normalize(normal);
      float _svG = clamp(dot(dFdx(_Np), dFdx(_Np)) + dot(dFdy(_Np), dFdy(_Np)), 0.0, 0.5);
      if (_postRainSun > 0.02) {
        vec3 _Vp = normalize(vViewPosition), _Lp = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
        vec3 _Hp = normalize(_Vp + _Lp);
        float _effG = 38.0 / (1.0 + 38.0 * _svG * 2.5), _gainG = (_effG + 2.0) / 40.0;
        float _shGlint = pow(max(dot(_Np, _Hp), 0.0), _effG) * _gainG * (0.35 + 0.65 * puddle);
        float _shFres = pow(1.0 - clamp(dot(_Np, _Vp), 0.0, 1.0), 3.2) * (0.28 + 0.72 * puddle);
        float _shSunV = _stylSh;
        reflectedLight.directSpecular += uSunCol * (_shGlint * 0.65 + _shFres * 0.24) * _postRainSun * _shSunV * isRoadF;
      }
      if (wet * uNight > 0.01) { vec2 cb = normalize(uCamBack.xz + vec2(1e-5)); float rs = 0.0;
        for (int i = 0; i < 7; i++) { float d = 3.0 + float(i) * 2.6; float l = textureLod(uLampTex, mapUV(vWPos - vec3(cb.x, 0.0, cb.y) * d), 0.0).r; rs += l * l * l * (1.0 - float(i) / 7.0); }
        /* Pantulan lampu jalan emas + pantulan NEON warna-warni CBD/ruko Jakarta di genangan aspal basah! */
        vec2 _nCell = floor(vWPos.xz / 14.0);
        float _nH = hash12(_nCell + 17.3);
        vec3 _neonC = _nH < 0.28 ? vec3(0.16, 0.85, 1.0) : _nH < 0.56 ? vec3(1.0, 0.26, 0.44) : _nH < 0.80 ? vec3(1.0, 0.70, 0.22) : vec3(0.20, 0.92, 0.62);
        float _nStreak = smoothstep(0.32, 0.86, sin(dot(vWPos.xz, vec2(cb.y, -cb.x)) * 0.55 + _nH * 6.28)) * smoothstep(0.15, 0.65, textureLod(uLampTex, muv, 2.0).r);
        reflectedLight.indirectSpecular += (vec3(1.0, 0.74, 0.42) * rs * 0.46 + _neonC * _nStreak * 0.34 * isRoadF) * wet * uNight * mix(0.28, 1.0, puddle); }`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      float bfade = 1.0 - smoothstep(0.03, 0.22, max(fwidth(vWPos.x), fwidth(vWPos.z))); vec2 dBh = clamp(vec2(dFdx(bh), dFdy(bh)), vec2(-0.35), vec2(0.35)); vec3 _bN = bumpN(-vViewPosition, normal, dBh * bk * bfade * (1.0 - wet * 0.6) * (1.0 - uCel * 0.90), faceDirection); if (bk > 0.0) normal = _bN;`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      // [MALAM LEBIH HIDUP] Genangan cahaya lampu jalan di aspal (dual-temp sodium hangat + LED protokol putih-hangat), di-skip 100% siang hari!
      if (uNight > 0.01) {
        float lamp = texture2D(uLampTex, muv).r, lampW = texture2D(uLampTex, muv, 4.0).r;
        float zonePick = step(0.46, fract(dot(floor(vWPos.xz / 65.0), vec2(0.37, 0.71))));
        vec3 lcol = mix(vec3(1.0, 0.88, 0.70), vec3(1.0, 0.66, 0.34), zonePick);
        float poolCore = smoothstep(0.18, 0.85, lamp) * lamp;
        float lampUse = mix(poolCore * 3.1 + lampW * 0.95, floor(clamp(lamp * 1.25, 0.0, 1.0) * 3.0) / 3.0 * 2.1 + step(0.22, lampW) * 0.55, uCel);
        totalEmissiveRadiance += lcol * uNight * (diffuseColor.rgb * lampK * lampUse * (1.0 + wet * 0.45) + poolCore * (0.06 + wet * 0.16) * isRoadF);
      }`);
  });
}
const fillAttr = (g, name, size, val) => { const n = g.attributes.position.count, a = new Float32Array(n * size); for (let i = 0; i < n; i++) a.set(val, i * size); g.setAttribute(name, new THREE.BufferAttribute(a, size)); };
const groundAttrs = (g, id = -1) => { fillAttr(g, 'aUvW', 2, [0, 0]); fillAttr(g, 'aRoad', 3, [1, 1, 0]); fillAttr(g, 'aRoad2', 2, [0, 0]); setMeta(g, id); return g; };
function flatPoly(rings, y, id) {
  const sh = new THREE.Shape(rings[0].map(p => new THREE.Vector2(p[0], -p[1])));
  rings.slice(1).forEach(h => sh.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], -p[1])))));
  const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); g.deleteAttribute('uv'); return groundAttrs(g, id);
}
// pita jalan: y bisa naik (jembatan) dengan ramp mulus, lebar kontinu wfn(s), & normal miter nOvr di simpul sambungan!
function ribbon(pl, w, y, road, road2, id, yfn, wfn, nOvr) {
  const N = nOvr || pl.normals(), P = [], UV = [], RD = [], R2 = [], M = [], idx = [];
  pl.p.forEach((p, i) => {
    const n = N[i], wi = wfn ? wfn(pl.c[i]) : w, yy = yfn ? yfn(pl.c[i]) : y;
    P.push(p[0] + n[0] * wi / 2, yy, p[1] + n[1] * wi / 2, p[0] - n[0] * wi / 2, yy, p[1] - n[1] * wi / 2);
    UV.push(pl.c[i], 1, pl.c[i], 0);
    RD.push(wi, road[1], road[2], wi, road[1], road[2]);
    R2.push(...road2, ...road2); M.push(id, 0, -1, 0, id, 0, -1, 0);
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('aUvW', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('aRoad', new THREE.Float32BufferAttribute(RD, 3)); g.setAttribute('aRoad2', new THREE.Float32BufferAttribute(R2, 2));
  g.setAttribute('aMeta', new THREE.Float32BufferAttribute(M, 4));
  const pa = g.attributes.position;
  if (idx.length) { const a = new THREE.Vector3().fromBufferAttribute(pa, idx[0]), b = new THREE.Vector3().fromBufferAttribute(pa, idx[1]), c = new THREE.Vector3().fromBufferAttribute(pa, idx[2]);
    if (b.sub(a).cross(c.sub(a)).y < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; }
  g.setIndex(idx); const nn = new Float32Array(P.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
  return g;
}
/* pengelompokan per chunk spasial: culling frustum + raycast lebih murah */
const CH = 420, chunkKey = (x, z) => Math.floor((x - SX0) / CH) + ',' + Math.floor((z - SZ0) / CH);
class Buckets { constructor() { this.m = new Map(); } add(k, g) { if (!this.m.has(k)) this.m.set(k, []); this.m.get(k).push(g); }
  flush(mat, opts = {}) { const out = []; for (const [k, gs] of this.m) { const g = mergeGeometries(gs); if (!g) continue; ctx.sanitizeGeometry(g); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat);
    m.receiveShadow = opts.receive !== false; m.castShadow = !!opts.cast; scene.add(m); out.push(m); gs.forEach(x => x.dispose()); } return out; } }

/* ================================================================
   MEMBANGUN DUNIA DARI DATA
   ================================================================ */
const PICK = [];
loaderSet('Menyusun slab…', 0.12); await tick0();
const slabDepth = 26;
{
  /* Slab geologis tanpa tutup atas (y=-1.2) agar ruang bawah tanah (Underpass Tomang y=-4.2 m) 100% terbuka bebas tanpa langit-langit palsu! */
  const rawBox = new THREE.BoxGeometry(SW, slabDepth, SD).toNonIndexed();
  rawBox.deleteAttribute('uv');
  const bp = rawBox.attributes.position.array, bn = rawBox.attributes.normal.array, fP = [], fN = [];
  for (let i = 0; i < bp.length; i += 9) {
    if (bn[i + 1] > 0.5 && bn[i + 4] > 0.5 && bn[i + 7] > 0.5) continue; // buang 2 segitiga tutup atas
    for (let k = 0; k < 9; k++) { fP.push(bp[i + k]); fN.push(bn[i + k]); }
  }
  const openBoxG = new THREE.BufferGeometry();
  openBoxG.setAttribute('position', new THREE.Float32BufferAttribute(fP, 3));
  openBoxG.setAttribute('normal', new THREE.Float32BufferAttribute(fN, 3));
  const box = new THREE.Mesh(groundAttrs(openBoxG), groundMat(6));
  box.position.set((SX0 + SX1) / 2, -slabDepth / 2 - 1.2, (SZ0 + SZ1) / 2); box.receiveShadow = true; scene.add(box);
  /* Potongan lubang fisik nyata di bidang tanah y=0 tepat di mulut timur & barat Underpass Tomang (aman di main pass, GTAO, depthCopy, shadow & TAA!) */
  const mkTrenchHole = (cx, cz, ux, uz, hl, hw) => {
    const px = -uz, pz = ux;
    const pts = [
      [cx - ux * hl - px * hw, cz - uz * hl - pz * hw],
      [cx + ux * hl - px * hw, cz + uz * hl - pz * hw],
      [cx + ux * hl + px * hw, cz + uz * hl + pz * hw],
      [cx - ux * hl + px * hw, cz - uz * hl + pz * hw],
    ];
    const v2 = pts.map(p => new THREE.Vector2(p[0], -p[1]));
    if (!THREE.ShapeUtils.isClockWise(v2)) pts.reverse();
    return pts;
  };
  const slabOuter = [[SX0, SZ0], [SX0, SZ1], [SX1, SZ1], [SX1, SZ0]];
  const upHoleEast = mkTrenchHole(-3394.5, -498.6, -0.8935, 0.4492, 46.2, 3.12);
  const upHoleWest = mkTrenchHole(-3568.4, -404.8, -0.8470, 0.5315, 29.8, 2.92);
  const top = new THREE.Mesh(flatPoly([slabOuter, upHoleEast, upHoleWest], 0, -1), groundMat(0));
  top.receiveShadow = true; scene.add(top);
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const cx = cv.getContext('2d');
  const gr = cx.createRadialGradient(64, 64, 20, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 128, 128);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(SW * 1.5, SD * 1.35).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, fog: false }));
  sh.position.set((SX0 + SX1) / 2, -slabDepth - 6, (SZ0 + SZ1) / 2); scene.add(sh);
}

/* ---------- area (taman, rumput, hutan kota, lapangan, parkir, paving, air) ---------- */
loaderSet('Area hijau dan air…', 0.18); await tick0();
const AREA_KIND = { pk: [1, 0.12], gd: [1, 0.12], gr: [1, 0.11], rg: [1, 0.12], fo: [9, 0.13], sc: [9, 0.13], pi: [7, 0.13], pa: [8, 0.1], pv: [3, 0.1], pf: [3, 0.9] };
const AREA_LBL = { pk: 'Taman', gd: 'Taman', gr: 'Rumput', rg: 'Ruang rekreasi', fo: 'Hutan kota', sc: 'Semak', pi: 'Lapangan olahraga', pa: 'Parkir', pv: 'Area pejalan kaki', pf: 'Peron', wa: 'Badan air' };
const GREEN = [], NON_GREEN = [], WATERP = [];
/* batas resmi Kompleks Istana Kepresidenan Jakarta (Jl. Medan Merdeka Utara – Jl. Veteran III – Jl. Veteran – sisi Setneg barat) + daftar pelataran keras */
const ISTANA_BOUND = [[-466.5, -1382.5], [-208.5, -1381.0], [-238.5, -1786.5], [-496.5, -1765.0]];
const ISTANA_PLAZAS = [
  [-401, -332, -1458, -1440], // teras depan & drop-off Istana Merdeka
  [-372, -361, -1445, -1382], // promenade sumbu upacara Istana Merdeka -> Gerbang Utama
  [-377, -356, -1429, -1409], // Pelataran Tiang Bendera 17 Agustus
  [-463, -415, -1501, -1450], // pelataran marmer Masjid Baiturrahim
  [-380, -372, -1650, -1526], // jalur aksial Halaman Tengah (Istana Merdeka <-> Istana Negara)
  [-405, -348, -1590, -1582], // jalur melintang Halaman Tengah
  [-388, -364, -1598, -1574], // bundaran air mancur Halaman Tengah
  [-432, -341, -1784, -1738], // pelataran depan Istana Negara (Jl. Veteran)
];
/* batas & pelataran keras Kompleks Mahkamah Agung RI (Jl. Medan Merdeka Utara No. 9–13, persis timur Istana Merdeka) */
const MA_BOUND = [[-196.0, -1380.0], [-54.0, -1379.5], [-56.0, -1618.0], [-209.0, -1618.0]];
const MA_PLAZAS = [
  [-166, -64, -1425, -1380], // pelataran upacara & drop-off depan Mahkamah Agung
  [-168, -62, -1550, -1514], // halaman tengah antara gedung utama & menara MA
  [-205, -176, -1542, -1514], // pelataran Masjid Al Mahkamah
];
const waterMat = patch(new THREE.MeshStandardMaterial({ color: 0x163b48, roughness: 0.045, metalness: 0.04, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 2 }), 'water', sh => {
  hoverable(sh);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    vec2 WW = windAt(vWPos.xz, uTime); float ws = length(WW); vec2 wd = WW / max(ws, 1e-3);
    float fp = fwidth(vWPos.x) + fwidth(vWPos.z);
    float wg = gustAt(vWPos.xz, uTime);
    float E = clamp((ws + length(pushAt(vWPos.xz)) * 0.8) / max(uWind.z, 0.2) * (0.35 + 0.65 * wg), 0.0, 1.4) * (0.75 + 0.25 * vnoise(vWPos.xz * 0.04 - wd * uTime * 0.4));
    float cap = clamp(E * 0.65, 0.0, 1.0);
    /* Riak mikro halus untuk refleksi matahari/langit yang hidup di permukaan air */
    float rN1 = vnoise(vWPos.xz * 0.85 - wd * uTime * 0.55) - 0.5;
    float rN2 = vnoise(vWPos.xz * 1.9 + vec2(uTime * 0.42, -uTime * 0.36)) - 0.5;
    float locRainW = clamp(rainAt(vWPos.xz) * 1.25, 0.0, 1.35);
    float ripAmp = (0.024 + 0.022 * cap + 0.020 * locRainW) * (1.0 - smoothstep(0.25, 0.85, fp));
    float rain = locRainW * (0.5 + 0.5 * sin(length(fract(vWPos.xz * 0.5) - 0.5) * 40.0 - uTime * 13.0));
    float rainAA = 1.0 - smoothstep(0.22, 0.78, fp);
    normal = normalize(normal + (viewMatrix * vec4(rN1 * ripAmp + 0.042 * rain * rainAA, 0.0, rN2 * ripAmp + 0.024 * rain * rainAA, 0.0)).xyz);
    roughnessFactor = clamp(0.035 + 0.075 * E + 0.055 * locRainW, 0.025, 0.30); diffuseColor.rgb *= 1.0 - cap * 0.08;
    /* [CAUSTICS AIR JAKARTA] Pola jaring cahaya refraksi ganda di dasar kanal & kolam (anti-alias fwidth + sun-gated!) */
    { float _cAA = 1.0 - smoothstep(0.14, 0.58, fp);
      if (_cAA > 0.01 && uNight < 0.85) {
        vec2 _cw1 = vWPos.xz * 0.48 + vec2(uTime * 0.34, -uTime * 0.26) + vec2(rN1, rN2) * 0.45;
        vec2 _cw2 = vWPos.xz * 0.72 * mat2(0.8, -0.6, 0.6, 0.8) + vec2(-uTime * 0.28, uTime * 0.38);
        float _ca1 = 1.0 - abs(sin(_cw1.x + sin(_cw1.y * 1.3 + uTime * 0.7)) * cos(_cw1.y + cos(_cw1.x * 1.2 - uTime * 0.6)));
        float _ca2 = 1.0 - abs(sin(_cw2.x + cos(_cw2.y * 1.4 - uTime * 0.8)) * cos(_cw2.y + sin(_cw2.x * 1.1 + uTime * 0.5)));
        float _caust = pow(clamp(_ca1 * _ca2, 0.0, 1.0), 3.4);
        float _cSun = heightShadow(vWPos + vec3(0.0, 0.4, 0.0), uSunDir);
        diffuseColor.rgb += vec3(0.16, 0.42, 0.44) * _caust * _cSun * _cAA * (1.0 - uNight) * (1.0 - uOvercast * 0.75) * (1.0 - uCel * 0.5);
      }
    }
    ${CEL_WATER_GLSL}`);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <lights_fragment_maps>', `#include <lights_fragment_maps>
    #if defined( RE_IndirectSpecular )
    /* Konservatif energi: refleksi PMREM air maksimal 1.28x (air dielektrik F0 0.02..0.04, bukan cermin 2.93x!) */
    radiance *= mix(1.28, 1.04, cap * 0.5) * (1.0 - uCel * 0.55);
    #endif`);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <aomap_fragment>', `#include <aomap_fragment>
    { /* KILAU MATAHARI & BULAN DIGERBANG BAYANGAN HEIGHTFIELD + REFLEKSI SKYLINE SEKITAR! */
      vec3 _Vw = normalize(vViewPosition), _Nw = normalize(normal), _Lw = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
      vec3 _Hw = normalize(_Vw + _Lw);
      float _ndH = max(dot(_Nw, _Hw), 0.0);
      float _fresW = pow(1.0 - max(dot(_Nw, _Vw), 0.0), 3.6);
      float _rip = vnoise(vWPos.xz * 1.45 - vec2(uTime * 0.65, -uTime * 0.42)) * 0.55 + vnoise(vWPos.xz * 3.4 + vec2(uTime * 0.95, uTime * 0.55)) * 0.45;
      float _aaW = 1.0 - smoothstep(0.18, 0.65, fp);
      float _wSunVis = _stylSh;
      vec3 _Vworld = isOrthographic ? uCamBack : normalize(cameraPosition - vWPos);
      vec3 _Nworld = normalize(vec3(rN1 * ripAmp * 2.4, 1.0, rN2 * ripAmp * 2.4));
      vec3 _Rworld = reflect(-_Vworld, _Nworld);
      vec2 _rDir = normalize(_Rworld.xz + vec2(1e-5));
      float _aoNear = textureLod(uHeightTex, mapUV(vWPos + vec3(_rDir.x * 16.0, 0.0, _rDir.y * 16.0)), 0.0).b;
      float _aoFar  = textureLod(uHeightTex, mapUV(vWPos + vec3(_rDir.x * 46.0, 0.0, _rDir.y * 46.0)), 0.0).b;
      vec4 _luRefl  = texture2D(uLUTex, mapUV(vWPos + vec3(_rDir.x * 22.0, 0.0, _rDir.y * 22.0)));
      float _bldgRefl = clamp((1.0 - min(_aoNear, _aoFar * 1.06)) * 1.35, 0.0, 1.0) * (1.0 - uCel);
      vec3 _skylineTint = mix(vec3(0.24, 0.31, 0.40), _luRefl.rgb * 0.92 + vec3(0.10), _luRefl.a * 0.68);
      float _nightWin = uNight * _bldgRefl * smoothstep(0.46, 0.84, vnoise(vWPos.xz * 0.65 + vec2(rN1 * 3.2, -uTime * 0.25))) * (0.35 + 0.65 * _fresW);
      float _svW = clamp(dot(dFdx(_Nw), dFdx(_Nw)) + dot(dFdy(_Nw), dFdy(_Nw)), 0.0, 0.5);
      float _eBroad = 32.0 / (1.0 + 32.0 * _svW * 2.5), _gBroad = (_eBroad + 2.0) / 34.0;
      float _eSpark = 104.0 / (1.0 + 104.0 * _svW * 2.5), _gSpark = (_eSpark + 2.0) / 106.0;
      float _glitBroad = pow(_ndH, _eBroad) * _gBroad * (0.48 + 0.80 * smoothstep(0.38, 0.82, _rip));
      float _glitSpark = pow(_ndH, _eSpark) * _gSpark * smoothstep(0.54, 0.86, _rip) * _aaW;
      vec3 _glitCol = mix(uSunCol * 1.45, vec3(0.72, 0.88, 1.24) * 0.68, uNight);
      reflectedLight.directSpecular = min(reflectedLight.directSpecular * mix(1.05, 0.48, uNight) * (1.0 - cap * 0.35) + _glitCol * (_glitBroad * 0.42 + _glitSpark * 0.95) * _wSunVis * (1.0 - cap * 0.25), vec3(1.85));
      reflectedLight.indirectSpecular = reflectedLight.indirectSpecular * (1.0 - cap * 0.22) * (1.02 + 0.18 * _fresW) * mix(vec3(1.0), _skylineTint, _bldgRefl * (0.55 + 0.25 * _fresW)) + vec3(1.15, 0.74, 0.32) * _nightWin * 0.36;
    }`);
});
{
  const B = {};
  /* LAPISAN AREA: OSM menumpuk poligon (Taman Monas pk ⊃ Monas Utara pk ⊃ rumput gr ⊃ taman gd; parkir/paving di dalam taman). Dulu tinggi per jenis
     (pk 0,12 = gd 0,12, pa/pv 0,10 di BAWAH taman) → pk-di-atas-pk sebidang = z-fighting berkedip, paving/parkir di dalam taman tenggelam.
     Sekarang tinggi = kedalaman sarang (jumlah poligon lebih besar yang memuatnya) × 1,6 cm + bias jenis 3 mm untuk saudara yang hanya bersinggungan.
     Maks 0,176 m: tetap di bawah jalur pejalan 0,2 m */
  const AL = REC.a.filter(r => r.t !== 'wa').map(r => { const ring = orient(r.r.map(pts2))[0]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    let c = centroid(ring); if (!inRing(c[0], c[1], ring)) { for (let k = 0; k < ring.length; k++) { const a = ring[k], b = ring[(k + 2) % ring.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (inRing(m[0], m[1], ring)) { c = m; break; } } }
    return { r, ring, A: Math.abs(areaR(ring)), c, x0, x1, z0, z1 }; });
  const ADEPTH = new Map(), ADLV = new Map(), KRANK = { pk: 0, gd: 1, rg: 1, gr: 2, fo: 3, sc: 3, pi: 4, pa: 4, pv: 4, pf: 4 };
  /* jaga seluruh poligon taman/lahan ketat di 0,048–0,152 m dengan jarak antar lapis ≥2,2 cm + stagger unik per poligon agar NOL z-fighting antar area! */
  for (const q of AL) { let d = 0; for (const o of AL) if (o !== q && o.A > q.A && q.c[0] > o.x0 && q.c[0] < o.x1 && q.c[1] > o.z0 && q.c[1] < o.z1 && inRing(q.c[0], q.c[1], o.ring)) d++;
    const aSeed = parseInt((q.r.id || '0').slice(1)) || 0;
    ADEPTH.set(q.r, 0.048 + 0.022 * Math.min(d, 4) + 0.003 * (KRANK[q.r.t] ?? 1) + ((aSeed % 17) / 17) * 0.008); ADLV.set(q.r, Math.min(d, 4)); }
  for (const r of REC.a) {
    const rings = orient(r.r.map(pts2)), id = addFeat('a', r, centroid(rings[0]), 4);
    if (r.t === 'wa') { (B.wa ||= new Buckets()).add(chunkKey(...rings[0][0]), flatPoly(rings, 0.175, id)); if (r.id === 'w1155592733') rings.idSkip = 1; /* kolam Pesona Monas: bibirnya aset air mancur menari */ WATERP.push(rings); NON_GREEN.push(rings); continue; }
    let [k] = AREA_KIND[r.t] || [1, 0.08], y = ADEPTH.get(r) ?? 0.08;
    /* 'pf' (platform) hanya peron bila dekat rel (≤ 25 m dari garis rel OSM). Di Taman Monas & plaza, tag yang sama dipakai untuk pelataran pejalan
       kaki → dulu jadi pelat beige 0,9 m dengan bayangan tajam di tengah taman. Di luar rel: paving rata tanah (seperti 'pv') */
    if (r.t === 'pf') { const c0 = centroid(rings[0]); let nearRail = false; for (const l of REC.l) { const P = l.p; for (let i = 0; i + 1 < P.length && !nearRail; i += 2) if (Math.hypot(P[i] * Qd - c0[0], P[i + 1] * Qd - c0[1]) < 25 + Math.sqrt(Math.abs(areaR(rings[0]))) / 2) nearRail = true; if (nearRail) break; } if (!nearRail) { k = 3; r.t = 'pv'; } else y = 0.9; }
    if (r.t === 'pf') { const gb = new GB(); gb.meta = [id, 0, -1, 0]; gb.prism(rings, 0.2, y, 3, 1, 3); (B.pfw ||= new Buckets()).add('x', gb.build()); }
    (B[k + '|' + (ADLV.get(r) || 0)] ||= new Buckets()).add(chunkKey(...rings[0][0]), flatPoly(rings, y, id)); /* satu material per lapisan sarang */
    if (k === 1 || k === 9) GREEN.push(rings); else NON_GREEN.push(rings);
  }
  /* hamparan rumput hijau terawat Kompleks Istana Kepresidenan (6,8 ha) + Kompleks Mahkamah Agung RI di timurnya */
  { const ir = orient([ISTANA_BOUND]); (B[1] ||= new Buckets()).add(chunkKey(-367, -1550), flatPoly(ir, 0.040, -1)); GREEN.push(ir); }
  { const mr = orient([MA_BOUND]); (B[1] ||= new Buckets()).add(chunkKey(-116, -1490), flatPoly(mr, 0.040, -1)); GREEN.push(mr); }
  /* Koridor Hijau Tol Jakarta–Merak (verifikasi satelit Bing 2026):
     1) Berm median hijau pemisah Tol dengan Jl. Arjuna Utara & Jl. Arjuna Selatan
     2) Rimbunan hijau tepi barat Kali Grogol (seberang Taman Cattleya) & grove selatan komplek 5-bay Tanjung Duren */
  {
    const putGreen = (poly, y = 0.056) => {
      const rg = orient([poly]);
      (B[1] ||= new Buckets()).add(chunkKey(poly[0][0], poly[0][1]), flatPoly(rg, y, -1));
      GREEN.push(rg);
    };
    /* Berm hijau utara (antara Tol Jakarta–Merak & Jl. Arjuna Utara) */
    putGreen([[-4449, 139], [-4350, 137], [-4260, 123], [-4140, 79], [-4005, 27], [-3972, 16], [-3972, 36], [-4012, 49], [-4220, 128], [-4326, 153], [-4449, 157]]);
    /* Berm hijau selatan (antara Tol Jakarta–Merak & Jl. Arjuna Selatan) */
    putGreen([[-4449, 169], [-4353, 167], [-4250, 149], [-4120, 104], [-3972, 47], [-3925, 26], [-3915, 38], [-3998, 72], [-4120, 118], [-4232, 160], [-4348, 184], [-4449, 187]]);
    /* Hutan kota & bantaran hijau sisi barat Kali Grogol (menutup total bidang abu-abu kosong hingga tepi jembatan!) */
    putGreen([[-3995, -172], [-3878, -182], [-3862, -75], [-3892, 24], [-3965, 36], [-4010, -25]]);
    /* Bantaran hijau selatan jembatan Kali Grogol (sisi barat kali di depan ruko selatan) */
    putGreen([[-3995, 42], [-3902, 26], [-3932, 84], [-4015, 92]]);
    /* Grove pepohonan rimbun sudut barat-daya komplek 5-bay (Tanjung Duren Selatan) */
    putGreen([[-4195, -22], [-4048, -12], [-4015, 26], [-4165, 84], [-4215, 32]]);
    /* Hamparan halaman hijau bersih di sekitar komplek 5-bay agar menghapus total bidang aspal abu-abu kosong */
    putGreen([[-4165, -162], [-3978, -168], [-3962, -10], [-4155, -8]], 0.044);
  }
  /* lapisan sarang juga dapat polygonOffsetUnits sendiri (-1 per lapis, dijepit ≥ -4,5 supaya jalan -5 & trotoar selalu di atas). Units = kelipatan
     resolusi depth buffer, jadi pemisahan ikut presisi di jarak berapa pun: di perspektif jauh selisih tinggi 1,3 cm < presisi depth (±1,3 cm di 2 km) → dulu berkedip */
  const MATL = new Map(); for (const key in B) { const [k, lv] = key.split('|'), po = GND_POFF[+k] || [0, 0], base = po[1];
    const mat = k === 'wa' ? waterMat : k === 'pfw' ? buildingMat() : (MATL.get(key) || MATL.set(key, groundMat(+k, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: Math.max(-2, base - (+lv || 0) * 0.5) })).get(key));
    B[key].flush(mat).forEach(m => PICK.push(m)); }
}

  Object.assign(ctx, {
    AREA_LBL, Buckets, GREEN, ISTANA_BOUND, ISTANA_PLAZAS, MA_BOUND, MA_PLAZAS, NON_GREEN, PICK, WATERP, chunkKey, fillAttr, flatPoly, groundAttrs, groundMat, ribbon, waterMat
  });
}
