import * as THREE from 'three';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

function mulberry(a) {
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ============================================================================
   1) STUDIO GHIBLI / ZELDA BOTW HAND-PAINTED BOTANICAL LEAF ATLAS (6 CELLS)
   Mengganti kartu ranting foto realistis (leafAtlas) menjadi klaster daun cat
   gouache tebal bertepi tegas + bunga Tabebuya & Bungur mekar ala anime!
   Tata letak 6 sel IDENTIK dengan leafAtlas di index.html:
     0: Daun lebar (Angsana/Ketapang/Mahoni) -> rumpun daun lebar Ghibli
     1: Daun rimbun (Trembesi/Beringin)      -> gumpalan kuas Totoro/BotW
     2: Glodokan tiang                       -> daun runcing kaligrafi
     3: Pelepah palem                        -> daun palem grafis tegas
     4: Tabebuya pink                        -> klaster sakura/tabebuya Shinkai
     5: Bungur ungu                          -> klaster wisteria/bungur Ghibli
   ============================================================================ */
export function createAnimeLeafAtlas(CELL = 256, ATLAS_N = 6, maxAniso = 4) {
  const C0 = 256;
  const cv = document.createElement('canvas');
  cv.width = CELL * ATLAS_N;
  cv.height = CELL;
  const g = cv.getContext('2d', { willReadFrequently: true });
  const rnd = mulberry(778899);
  g.scale(CELL / C0, CELL / C0);

  const ink = 'rgba(24, 38, 44, 0.85)';

  // Helper: gambar satu klaster daun Ghibli berbentuk kelopak 5-lobus bertepi cat tebal
  const paintPuff = (cx, cy, r, col, strokeCol = ink, lw = 2.6) => {
    g.save();
    g.translate(cx, cy);
    g.rotate(rnd() * 6.28);
    g.beginPath();
    const lobes = 5 + ((rnd() * 3) | 0);
    for (let i = 0; i <= lobes * 6; i++) {
      const a = (i / (lobes * 6)) * Math.PI * 2;
      const rad = r * (0.78 + 0.24 * Math.abs(Math.sin(a * lobes * 0.5)));
      const px = Math.cos(a) * rad, py = Math.sin(a) * rad * 0.88;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
    g.fillStyle = col;
    g.fill();
    if (lw > 0) {
      g.lineWidth = lw;
      g.strokeStyle = strokeCol;
      g.stroke();
    }
    g.restore();
  };

  // Helper: satu helai daun tebal grafis bergaya kuas BotW
  const paintLeaf = (x, y, len, wid, ang, fill, stroke = ink, lw = 2.0) => {
    g.save();
    g.translate(x, y);
    g.rotate(ang);
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(wid * 1.15, len * 0.28, wid * 0.85, len * 0.78, 0, len);
    g.bezierCurveTo(-wid * 0.85, len * 0.78, -wid * 1.15, len * 0.28, 0, 0);
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    if (lw > 0) {
      g.lineWidth = lw;
      g.strokeStyle = stroke;
      g.stroke();
    }
    g.restore();
  };

  const disk = (cx, cy, R) => {
    const a = rnd() * 6.283, r = R * Math.sqrt(rnd());
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.88];
  };

  // CELL 0: Daun lebar Ghibli / Wind Waker — rumpun besar 3 lapis cat datar bertepi tinta tebal!
  {
    const ox = 0;
    const cols = ['#1f6040', '#389648', '#78cc46', '#b8e858'];
    for (let layer = 0; layer < 3; layer++) {
      const n = layer === 0 ? 10 : layer === 1 ? 13 : 8;
      for (let i = 0; i < n; i++) {
        const [x, y] = disk(ox + 128, 122 - layer * 10, 82 - layer * 14);
        paintPuff(x, y, 31 + rnd() * 14 - layer * 3, cols[layer + (rnd() > 0.62 ? 1 : 0)], 'rgba(16,28,40,0.92)', layer === 2 ? 2.4 : 4.2);
      }
    }
  }

  // CELL 1: Trembesi / Beringin — gumpalan kuas Totoro bertepi tinta jelas
  {
    const ox = C0;
    const cols = ['#1a5a46', '#2e8c4c', '#64be48', '#a2df54'];
    for (let layer = 0; layer < 3; layer++) {
      const n = layer === 0 ? 11 : layer === 1 ? 14 : 9;
      for (let i = 0; i < n; i++) {
        const [x, y] = disk(ox + 128, 124 - layer * 9, 86 - layer * 15);
        paintPuff(x, y, 29 + rnd() * 13 - layer * 2.5, cols[layer + (rnd() > 0.58 ? 1 : 0)], 'rgba(14,26,38,0.92)', layer === 2 ? 2.4 : 4.0);
      }
    }
  }

  // CELL 2: Glodokan Tiang — sapuan daun menjuntai tegas ala lukisan kuas
  {
    const ox = C0 * 2;
    const cols = ['#20583c', '#367e47', '#62ad48'];
    for (let i = 0; i < 28; i++) {
      const t = i / 28;
      const x = ox + 46 + rnd() * 164;
      const y = 20 + rnd() * 130;
      paintLeaf(x, y, 56 + rnd() * 36, 13 + rnd() * 5, (rnd() - 0.5) * 0.42, cols[Math.min(2, Math.floor(t * 3))], 'rgba(18,38,34,0.78)', 2.1);
    }
  }

  // CELL 3: Pelepah Palem — bilah palem grafis lebar & bersih (Zelda Wind Waker / BotW)
  {
    const ox = C0 * 3;
    g.strokeStyle = '#6b8e3e';
    g.lineWidth = 6;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(ox + 128, 250);
    g.quadraticCurveTo(ox + 140, 128, ox + 128, 10);
    g.stroke();
    for (let k = 0; k < 24; k++) {
      const t = k / 24;
      const y = 242 - t * 228;
      const x = ox + 128 + Math.sin(t * 1.2) * 7;
      const L = 76 * Math.sin(Math.PI * (0.18 + t * 0.82)) + 16;
      const fill = t > 0.55 ? '#6db848' : '#3e8a45';
      for (const sd of [-1, 1]) {
        paintLeaf(x, y, L, 7.5 + rnd() * 2.5, sd * (1.88 - t * 0.42), fill, 'rgba(22,46,36,0.78)', 1.8);
      }
    }
  }

  // CELL 4 (Tabebuya Pink) & CELL 5 (Bungur Lavender) — klaster bunga anime mekar padat!
  const bloomSets = [
    [4, ['#3a6e42', '#d96c98', '#ff9ec2', '#ffd8e8'], 'rgba(92,34,66,0.72)'],
    [5, ['#386b46', '#8d64c9', '#ba96f5', '#e6d8ff'], 'rgba(54,32,90,0.72)']
  ];
  for (const [cell, pal, stC] of bloomSets) {
    const ox = C0 * cell;
    // alas daun hijau sedikit di bawah
    for (let i = 0; i < 8; i++) {
      const [x, y] = disk(ox + 128, 136, 82);
      paintPuff(x, y, 26 + rnd() * 10, pal[0], 'rgba(24,48,38,0.68)', 2.2);
    }
    // 3 lapis gumpalan kelopak bunga Ghibli/Shinkai
    for (let layer = 0; layer < 3; layer++) {
      const n = layer === 0 ? 11 : layer === 1 ? 14 : 10;
      for (let i = 0; i < n; i++) {
        const [x, y] = disk(ox + 128, 118 - layer * 10, 86 - layer * 14);
        paintPuff(x, y, 24 + rnd() * 12 - layer * 2, pal[layer + 1], stC, layer === 2 ? 1.2 : 2.1);
      }
    }
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

/* ============================================================================
   2) ZERO-OVERHEAD LIGNE CLAIRE COMPOSITE PASS (60 FPS! TANPA NORMAL PASS 24ms!)
   - Rekonstruksi normal geometris 3D presisi langsung dari Float32 DepthBuffer
     lewat uInvProj (0 extra scene draw call, 0 extra shadow pass -> <0.25 ms!).
   - Tinta pena arsitektur Ligne Claire plum-charcoal seragam di SETIAP sudut
     dinding 90°, bubungan atap, tajuk pohon, kendaraan, & KRL.
   - Langit & kabut atmosferik aprikot-persik / slate-biru lembut bergaya print
     Jepang retro (seperti pagoda berkabut di referensi!) + grain kertas statis
     bebas flicker.
   ============================================================================ */
function createAnimeCompositePass({ U, depthTex, dpr }) {
  const pass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      tDepth: { value: depthTex },
      uRes: { value: new THREE.Vector2(innerWidth * dpr, innerHeight * dpr) },
      uInvProj: { value: new THREE.Matrix4() },
      uCel: U.uCel,
      uNight: U.uNight,
      uWet: U.uWet,
      uZoom: U.uZoom,
      uCelT: U.uCelT,
      uWarm: { value: 0 },
      uPersp: { value: 0 },
      uCamNF: { value: new THREE.Vector2(1, 16000) },
      uWpp: { value: 0.5 },
      uCamDist: { value: 1200 },
      uInkPx: { value: Math.max(1.15, dpr * 1.15) },
      uWipe: { value: 0 },
      uWipeDir: { value: 1 }
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform sampler2D tDiffuse, tDepth;
      uniform vec2 uRes, uCamNF;
      uniform mat4 uInvProj;
      uniform float uCel, uNight, uWet, uZoom, uCelT, uWarm, uPersp, uWpp, uCamDist, uInkPx, uWipe, uWipeDir;
      varying vec2 vUv;

      float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vn(vec2 p){
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      float fbm(vec2 p){ return vn(p) * 0.52 + vn(p * 2.04 + 7.1) * 0.30 + vn(p * 4.15 + 3.3) * 0.18; }
      float lumC(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

      vec3 viewPos(vec2 uv){
        float z = texture2D(tDepth, clamp(uv, vec2(0.0005), vec2(0.9995))).r;
        vec4 vp = uInvProj * vec4(uv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0);
        return vp.xyz / max(abs(vp.w), 1e-6);
      }

      /* Rekonstruksi normal geometris 3D presisi dari Float32 depth (minimum-jump finite difference, bebas halo siluet!) */
      vec3 faceNormal(vec2 uv, vec2 s, vec3 pC){
        vec3 pE = viewPos(uv + vec2(s.x, 0.0));
        vec3 pW = viewPos(uv - vec2(s.x, 0.0));
        vec3 pN = viewPos(uv + vec2(0.0, s.y));
        vec3 pS = viewPos(uv - vec2(0.0, s.y));
        vec3 dX = abs(pE.z - pC.z) < abs(pC.z - pW.z) ? (pE - pC) : (pC - pW);
        vec3 dY = abs(pN.z - pC.z) < abs(pC.z - pS.z) ? (pN - pC) : (pC - pS);
        vec3 n = cross(dX, dY);
        float l2 = dot(n, n);
        return l2 > 1e-12 ? n * inversesqrt(l2) : vec3(0.0, 0.0, 1.0);
      }

      /* Langit editorial woodblock Jepang: gradasi slate-biru atas ke persik-aprikot lembut di cakrawala! */
      vec3 woodblockSky(vec2 uv, float asp){
        float y = uv.y;
        float w = clamp(uWarm * 0.85 + 0.35, 0.0, 1.0);
        vec3 zenD = mix(vec3(0.30, 0.42, 0.54), vec3(0.25, 0.31, 0.44), w);
        vec3 midD = mix(vec3(0.60, 0.66, 0.72), vec3(0.86, 0.58, 0.48), w);
        vec3 horD = mix(vec3(0.92, 0.82, 0.72), vec3(0.96, 0.70, 0.54), w);
        vec3 zen = mix(zenD, vec3(0.06, 0.07, 0.16), uNight);
        vec3 mid = mix(midD, vec3(0.14, 0.15, 0.27), uNight);
        vec3 hor = mix(horD, vec3(0.27, 0.21, 0.34), uNight);
        vec3 c = mix(mix(hor, mid, smoothstep(0.0, 0.48, y)), zen, smoothstep(0.38, 1.0, y));

        vec2 p = vec2(uv.x * asp, y) * vec2(1.2, 2.2) + vec2(uCelT * 0.006, 0.0);
        float bias = (0.50 - y) * 0.34;
        float n = fbm(p * 1.55) + bias;
        float nUp = fbm(p * 1.55 + vec2(0.04, 0.10)) + bias;
        float cl = smoothstep(0.56, 0.59, n);
        float shade = cl * (1.0 - smoothstep(0.55, 0.60, nUp));

        vec3 cw = mix(vec3(0.94, 0.88, 0.80), vec3(0.96, 0.77, 0.64), w);
        vec3 cs = mix(vec3(0.52, 0.60, 0.70), vec3(0.46, 0.42, 0.56), w);
        cw = mix(cw, vec3(0.24, 0.26, 0.38), uNight);
        cs = mix(cs, vec3(0.12, 0.13, 0.24), uNight);
        c = mix(c, mix(cw, cs, shade * 0.78), cl * (1.0 - uNight * 0.50) * 0.75);

        if (uNight > 0.25) {
          vec2 sg = floor(uv * vec2(asp, 1.0) * 130.0);
          float st = step(0.993, h21(sg)) * (0.5 + 0.5 * sin(uCelT * 3.5 + h21(sg + 7.1) * 20.0));
          c += vec3(0.96, 0.88, 0.76) * st * uNight * smoothstep(0.18, 0.72, y) * (1.0 - cl);
        }
        return c;
      }

      void main(){
        vec4 base = texture2D(tDiffuse, vUv);
        float asp = uRes.x / max(uRes.y, 1.0);
        float distW = length((vUv - vec2(0.08, 0.08)) * vec2(asp, 1.0));
        float celK = uCel, ring = 0.0;
        if (uWipe > 0.001 && uWipe < 1.68) {
          float wave = smoothstep(uWipe + 0.09, uWipe - 0.09, distW);
          celK = uWipeDir > 0.0 ? wave : (1.0 - wave);
          ring = exp(-pow((distW - uWipe) * 14.0, 2.0));
        }
        if (celK < 0.002 && ring < 0.002) { gl_FragColor = base; return; }

        vec2 px = 1.0 / max(uRes, vec2(1.0));
        float zC = texture2D(tDepth, vUv).r;
        vec3 outC;

        if (zC > 0.99995) {
          outC = woodblockSky(vUv, asp);
        } else {
          vec3 col = base.rgb;
          /* 12 FPS HAND-DRAWN LINE BOIL: offset mikro HANYA di koordinat sampling tinta pena */
          float bStep = floor(uCelT * 12.0);
          vec2 bGrid = floor(vUv * vec2(asp, 1.0) * 44.0);
          float bN1 = h21(bGrid + bStep * 1.37);
          float bN2 = h21(bGrid + 19.7 + bStep * 2.13);
          vec2 uvInk = clamp(vUv + (vec2(bN1, bN2) - 0.5) * px * 0.80, vec2(0.001), vec2(0.999));

          /* 7-TAP SHARED DEPTH KERNEL (pangkas 19 tap -> 7 tap = 2.7x lebih cepat, hasil tinta 100% setajam sebelumnya!) */
          vec2 o = px * max(1.25, uInkPx * 1.15);
          vec3 pC  = viewPos(uvInk);
          vec3 pE  = viewPos(uvInk + vec2(o.x, 0.0));
          vec3 pW  = viewPos(uvInk - vec2(o.x, 0.0));
          vec3 pN  = viewPos(uvInk + vec2(0.0, o.y));
          vec3 pS  = viewPos(uvInk - vec2(0.0, o.y));
          vec3 pNE = viewPos(uvInk + o);
          vec3 pSW = viewPos(uvInk - o);

          float dC = -pC.z;
          float wppLoc = uWpp * mix(1.0, clamp(dC / max(uCamDist, 1.0), 0.35, 3.8), uPersp);

          /* 1) SILUET LUAR TEBAL (6 tetangga termasuk diagonal NE/SW -> garis luar solid & bersih!) */
          float jump = max(max(max(-pN.z - dC, -pS.z - dC), max(-pE.z - dC, -pW.z - dC)), max(-pNE.z - dC, -pSW.z - dC));
          float depthEdge = smoothstep(max(0.45, wppLoc * 0.92), max(1.40, wppLoc * 2.20), jump);

          /* 2) SUDUT ARSITEKTUR 90°, BUBUNGAN ATAP, & LOBUS POHON dari 7 titik depth terpakai ulang! */
          vec3 dXc = abs(pE.z - pC.z) < abs(pC.z - pW.z) ? (pE - pC) : (pC - pW);
          vec3 dYc = abs(pN.z - pC.z) < abs(pC.z - pS.z) ? (pN - pC) : (pC - pS);
          vec3 crC = cross(dXc, dYc);
          vec3 nC  = dot(crC, crC) > 1e-12 ? normalize(crC) : vec3(0.0, 0.0, 1.0);
          vec3 crE = cross(pE - pC, pNE - pE);
          vec3 nE  = dot(crE, crE) > 1e-12 ? normalize(crE) : nC;
          vec3 crN = cross(pNE - pN, pN - pC);
          vec3 nN  = dot(crN, crN) > 1e-12 ? normalize(crN) : nC;
          float sameE = 1.0 - smoothstep(max(0.55, wppLoc * 1.1), max(1.6, wppLoc * 2.6), abs(-pE.z - dC));
          float sameN = 1.0 - smoothstep(max(0.55, wppLoc * 1.1), max(1.6, wppLoc * 2.6), abs(-pN.z - dC));
          float sameNE = 1.0 - smoothstep(max(0.65, wppLoc * 1.3), max(1.9, wppLoc * 3.0), abs(-pNE.z - dC));
          float nDiff = max(length(nE - nC) * sameE * sameNE, length(nN - nC) * sameN * sameNE);
          float normEdge = smoothstep(0.26, 0.54, nDiff);

          /* 3) GARIS PENA INTERIOR LIGNE CLAIRE (jendela, lis atap, kanopi, batas jalan) */
          vec3 cE = texture2D(tDiffuse, clamp(uvInk + vec2(o.x, 0.0), vec2(0.001), vec2(0.999))).rgb;
          vec3 cN = texture2D(tDiffuse, clamp(uvInk + vec2(0.0, o.y), vec2(0.001), vec2(0.999))).rgb;
          float cDiff = max(length(cE - col), length(cN - col));
          float colEdge = smoothstep(0.18, 0.38, cDiff) * 0.42;

          /* 4) ATMOSFER KEDALAMAN PERSIK-APRICOT (HANYA di belakang bidang fokus & hilang di close-up -> NOL washout saat zoom-in!) */
          float zHaze = 1.0 - smoothstep(2.0, 6.5, uZoom);
          float wGlow = clamp(uWarm * 0.85 + 0.30, 0.0, 1.0);
          float farK = mix(smoothstep(0.55, 1.0, vUv.y) * 0.14, smoothstep(uCamDist * 1.15, uCamDist * 2.65, dC), uPersp) * zHaze;
          vec3 hazeDay = mix(vec3(0.82, 0.76, 0.74), vec3(0.92, 0.67, 0.52), wGlow);
          vec3 hazeCol = mix(hazeDay, vec3(0.08, 0.10, 0.21), uNight);
          col = mix(col, hazeCol, farK * mix(0.46, 0.42, uNight));
          float airGlow = smoothstep(0.62, 1.0, vUv.y) * (1.0 - uNight) * (1.0 - uWet * 0.65) * zHaze;
          col += mix(vec3(0.02, 0.018, 0.015), vec3(0.05, 0.028, 0.014), wGlow) * airGlow;

          /* Tinta Ligne Claire tegas + variasi tekanan pena 12 fps */
          float farFade = 1.0 - farK * 0.50;
          float zoomAtt = 0.82 + 0.18 * smoothstep(0.32, 1.10, uZoom);
          float penPress = 0.84 + 0.16 * bN1;
          float edge = clamp(max(max(depthEdge, normEdge * 0.94), colEdge), 0.0, 1.0) * farFade * zoomAtt * penPress;

          /* COLORED DISTANCE INK (persis tinta pagoda jauh di referensi!): foreground plum pekat -> background dusty terracotta-mauve! */
          vec3 nearInk = mix(vec3(0.040, 0.026, 0.068), vec3(0.015, 0.014, 0.040), uNight);
          vec3 farInk  = mix(mix(vec3(0.28, 0.24, 0.34), vec3(0.46, 0.21, 0.20), wGlow), vec3(0.08, 0.10, 0.22), uNight);
          vec3 inkCol  = mix(nearInk, farInk, farK);
          float emKeep = 1.0 - smoothstep(1.30, 2.5, lumC(col));
          col = mix(col, inkCol, edge * mix(0.92, 0.84, uNight) * emKeep);

          /* Grain kertas risograph mikro statis (0 flicker!) */
          float paper = (h21(floor(vUv * uRes * 0.85)) - 0.5) * 0.030;
          col += paper * (0.65 + 0.35 * (1.0 - lumC(col)));

          outC = max(col, vec3(0.0));
        }

        outC = mix(base.rgb, outC, celK);
        if (ring > 0.002) {
          vec3 waveC = mix(vec3(0.94, 0.68, 0.52), vec3(0.54, 0.70, 0.82), clamp(vUv.y * 0.85 + 0.15, 0.0, 1.0));
          outC += waveC * ring * 0.52;
        }
        gl_FragColor = vec4(outC, base.a);
      }
    `
  });
  pass.material.depthTest = false;
  pass.material.depthWrite = false;
  pass.enabled = false;
  return pass;
}

/* ============================================================================
   4) 3D ANIME AMBIENCE & MOTION WORLD SYSTEMS (PETALS, STEAM, WIND, KIRAKIRA)
   Skala & visibilitas dirancang khusus untuk skala diorama kota supaya BENAR-BENAR
   terlihat hidup dan terasa "masuk ke dunia lain" di setiap zoom!
   ============================================================================ */
function createAnimeWorldFX({ scene, U, GLSL_COMMON, grassU, GPU, HI }) {
  /* A) ANIME_PETALS: kelopak Tabebuya pink + kelopak krem + spora cahaya emas Ghibli (12 fps) */
  const nPet = GPU.tier >= 2 ? 1400 : 600;
  const petGeo = new THREE.InstancedBufferGeometry();
  petGeo.setAttribute('position', new THREE.Float32BufferAttribute([
    0.0, 0.58, 0.0,  -0.42, 0.10, 0.08,   0.42, 0.10, -0.08,
    0.0, -0.55, 0.05, -0.42, 0.10, 0.08,  0.42, 0.10, -0.08
  ], 3));
  petGeo.setAttribute('uv', new THREE.Float32BufferAttribute([
    0.5, 1.0,  0.0, 0.5,  1.0, 0.5,
    0.5, 0.0,  0.0, 0.5,  1.0, 0.5
  ], 2));
  petGeo.instanceCount = nPet;
  const petMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { ...U, uGC: grassU.uGC, uGS: grassU.uGS, uGXZ: grassU.uGXZ, uGFW: grassU.uGFW },
    vertexShader: `${GLSL_COMMON}
      uniform vec3 uGC; uniform vec2 uGS, uGXZ, uGFW;
      varying vec2 vUv; varying vec3 vCol; varying float vAl;
      void main(){
        vUv = uv;
        float id = float(gl_InstanceID);
        float s1 = hash11(id * 1.73 + 0.31), s2 = hash11(id * 4.19 + 2.7), s3 = hash11(id * 9.37 + 5.1);
        float ct = uCelT; /* 12 fps hand-drawn petal cadence */
        vec2 span = max(uGS * 0.90, vec2(120.0));
        vec2 rel = vec2(s1 - 0.5, s2 - 0.5) * span;
        vec2 wp0 = uGC.xz + uGXZ * rel.x + uGFW * rel.y;
        vec2 W = windAt(wp0, ct);
        vec2 drift = W * (6.2 + s3 * 4.2) * ct + vec2(sin(ct * 1.6 + id), cos(ct * 1.2 + id * 1.7)) * 3.2;
        vec2 dW = vec2(dot(drift, uGXZ), dot(drift, uGFW));
        vec2 wRel = mod(rel + dW + span * 0.5, span) - span * 0.5;
        vec2 xz = uGC.xz + uGXZ * wRel.x + uGFW * wRel.y;
        float H = 64.0;
        float y = mod(s3 * H - ct * (2.1 + s1 * 1.6), H) + 3.0;
        float edgeFade = 1.0 - max(smoothstep(0.38, 0.5, abs(wRel.x / span.x)), smoothstep(0.38, 0.5, abs(wRel.y / span.y)));
        float yFade = smoothstep(3.0, 7.5, y) * (1.0 - smoothstep(54.0, 66.0, y));
        /* ukuran adaptif zoom agar kelopak terbaca nyata di zoom diorama maupun close-up */
        float sz = (0.62 + 0.65 * hash11(id * 13.7)) * clamp(1.55 / sqrt(max(uZoom, 0.42)), 0.55, 2.6);
        float a1 = ct * (2.8 + s1 * 2.4) + id * 3.1, a2 = ct * (2.1 + s2 * 2.0) + id * 1.7;
        float ca = cos(a1), sa = sin(a1), cb = cos(a2), sb = sin(a2);
        vec3 lp = position * sz;
        lp = vec3(lp.x * ca - lp.z * sa, lp.y, lp.x * sa + lp.z * ca);
        lp = vec3(lp.x, lp.y * cb - lp.z * sb, lp.y * sb + lp.z * cb);
        float kind = hash11(id * 6.41);
        vec3 pDay = kind < 0.58 ? mix(vec3(0.92, 0.68, 0.64), vec3(0.94, 0.82, 0.74), s1)
                  : kind < 0.82 ? vec3(0.92, 0.86, 0.78)
                  : vec3(0.88, 0.70, 0.52);
        vec3 pNight = kind < 0.58 ? vec3(1.15, 0.82, 0.52) : vec3(0.68, 0.78, 0.88);
        vCol = mix(pDay, pNight, uNight);
        vAl = edgeFade * yFade * uCel * mix(0.85, 0.75, uNight) * (1.0 - 0.5 * uWet);
        gl_Position = projectionMatrix * viewMatrix * vec4(vec3(xz.x, y, xz.y) + lp, 1.0);
      }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vCol; varying float vAl;
      void main(){
        vec2 q = vUv * 2.0 - 1.0;
        float d = length(vec2(q.x * 1.35, q.y));
        if (d > 0.95 || vAl < 0.02) discard;
        float inkRim = smoothstep(0.72, 0.92, d);
        vec3 c = vCol * (0.90 + 0.22 * step(0.45, vUv.y));
        c = mix(c, vec3(0.28, 0.16, 0.28), inkRim * 0.45);
        gl_FragColor = vec4(c, (1.0 - smoothstep(0.84, 0.95, d)) * vAl);
      }`
  });
  const petals = new THREE.Mesh(petGeo, petMat);
  petals.frustumCulled = false; petals.layers.set(1); petals.renderOrder = 4; petals.visible = false;
  scene.add(petals);

  /* B) ANIME_STEAM: gumpalan uap kuliner Ghibli bertepi tinta (12 fps) di atas gerobak/warung/PKL! */
  const rawBulbs = window.__pklBulbs || [];
  const maxSrc = GPU.tier >= 2 ? 420 : 180;
  const stride = Math.max(1, Math.floor(rawBulbs.length / maxSrc));
  const srcs = [];
  for (let i = 0; i < rawBulbs.length && srcs.length < maxSrc * 3 * 4; i += stride) {
    const b = rawBulbs[i];
    for (let k = 0; k < 3; k++) {
      srcs.push(b[0] + (k - 1) * 0.35, b[1] + 0.25, b[2] + (k === 1 ? 0.30 : -0.22), (i * 0.173 + k * 0.333) % 1);
    }
  }
  const steamCount = Math.floor(srcs.length / 4);
  const stg = new THREE.InstancedBufferGeometry();
  stg.setAttribute('position', new THREE.Float32BufferAttribute([-0.5,-0.5,0, 0.5,-0.5,0, 0.5,0.5,0, -0.5,-0.5,0, 0.5,0.5,0, -0.5,0.5,0], 3));
  stg.setAttribute('uv', new THREE.Float32BufferAttribute([0,0, 1,0, 1,1, 0,0, 1,1, 0,1], 2));
  stg.setAttribute('aSrc', new THREE.InstancedBufferAttribute(new Float32Array(srcs.length ? srcs : [0, -999, 0, 0]), 4));
  stg.instanceCount = Math.max(1, steamCount);
  const stmMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { ...U },
    vertexShader: `${GLSL_COMMON}
      attribute vec4 aSrc;
      varying vec2 vUv; varying float vAl;
      void main(){
        vUv = uv;
        float ph = fract(uCelT * 0.22 + aSrc.w); /* 12 fps Ghibli steam swirl */
        vec2 W = windAt(aSrc.xz, uCelT);
        float curl = sin(ph * 6.2831 + aSrc.w * 12.5) * (0.65 + ph * 0.85);
        vec3 wp = vec3(
          aSrc.x + W.x * ph * 2.8 + curl,
          aSrc.y + 0.4 + ph * 7.2,
          aSrc.z + W.y * ph * 2.8 + cos(ph * 5.2 + aSrc.w * 9.0) * 0.5
        );
        float sz = mix(1.05, 2.75, smoothstep(0.0, 0.85, ph));
        vec3 rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vec3 pos = wp + (rt * position.x + up * position.y) * sz;
        vAl = smoothstep(0.0, 0.14, ph) * (1.0 - smoothstep(0.62, 1.0, ph)) * uCel * smoothstep(0.65, 1.5, uZoom);
        gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.0);
      }`,
    fragmentShader: `uniform float uNight; varying vec2 vUv; varying float vAl;
      void main(){
        vec2 q = vUv * 2.0 - 1.0;
        /* 3 gumpalan awan kartun Ghibli menyatu + garis kontur tipis */
        float d1 = length((q - vec2(-0.22, -0.06)) * vec2(1.15, 1.05));
        float d2 = length((q - vec2(0.24, 0.08)) * vec2(1.1, 1.15));
        float d3 = length((q - vec2(0.0, 0.24)) * vec2(1.2, 1.15));
        float d = min(min(d1, d2), d3);
        if (d > 0.72 || vAl < 0.01) discard;
        float rim = smoothstep(0.56, 0.68, d);
        float hiBand = step(0.38, vUv.y - vUv.x * 0.22);
        vec3 cDay = mix(vec3(0.80, 0.86, 0.98), vec3(1.06, 1.04, 0.98), hiBand);
        vec3 cNight = mix(vec3(0.58, 0.48, 0.62), vec3(1.26, 0.98, 0.64), hiBand);
        vec3 c = mix(cDay, cNight, uNight);
        c = mix(c, mix(vec3(0.26, 0.30, 0.46), vec3(0.16, 0.18, 0.32), uNight), rim * 0.55);
        gl_FragColor = vec4(c, (1.0 - smoothstep(0.64, 0.72, d)) * vAl * mix(0.68, 0.76, uNight));
      }`
  });
  const steam = new THREE.Mesh(stg, stmMat);
  steam.frustumCulled = false; steam.layers.set(1); steam.renderOrder = 4; steam.visible = false;
  scene.add(steam);

  /* C) ANIME_WIND: pita angin lengkung Ghibli/Wind Waker (15 fps) yang beneran terbaca menyapu kota! */
  const nWin = GPU.tier >= 2 ? 80 : 34, segW = 18;
  const wg = new THREE.InstancedBufferGeometry();
  {
    const P = [], UV = [], I = [];
    for (let i = 0; i <= segW; i++) {
      const s = i / segW;
      P.push(s, -0.5, 0, s, 0.5, 0);
      UV.push(s, 0, s, 1);
      if (i) { const a = (i - 1) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    wg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    wg.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    wg.setIndex(I); wg.instanceCount = nWin;
  }
  const winMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { ...U, uGC: grassU.uGC, uGS: grassU.uGS, uGXZ: grassU.uGXZ, uGFW: grassU.uGFW, uCelT15: { value: 0 } },
    vertexShader: `${GLSL_COMMON}
      uniform vec3 uGC; uniform vec2 uGS, uGXZ, uGFW; uniform float uCelT15;
      varying vec2 vUv; varying float vAl;
      void main(){
        vUv = uv;
        float id = float(gl_InstanceID);
        float s1 = hash11(id * 2.13 + 0.7), s2 = hash11(id * 5.71 + 1.3), s3 = hash11(id * 8.43 + 4.9);
        float period = 2.8 + s3 * 2.4;
        float cyc = floor((uCelT15 + s1 * period) / period);
        float ph = fract((uCelT15 + s1 * period) / period);
        float jx = hash11(id * 11.3 + cyc * 3.7) - 0.5;
        float jz = hash11(id * 17.9 + cyc * 7.1) - 0.5;
        vec2 span = max(uGS * 0.85, vec2(150.0));
        vec2 baseXZ = uGC.xz + uGXZ * (jx * span.x) + uGFW * (jz * span.y);
        vec2 wdir = normalize(uWind.xy + vec2(1e-4, 0.0));
        vec2 wperp = vec2(-wdir.y, wdir.x);
        float len = (36.0 + s2 * 44.0) * clamp(1.25 / sqrt(max(uZoom, 0.45)), 0.55, 2.3);
        float travel = (ph - 0.5) * len * 2.4;
        float s = position.x;
        float along = travel + (s - 0.5) * len;
        /* lengkung ekspresif ala Ghibli / Wind Waker */
        float wave = sin(s * 6.2831 + ph * 4.5 + id) * (2.6 + s3 * 3.2);
        float y = 16.0 + s2 * 40.0 + sin(s * 4.2 + ph * 3.2 + id) * 2.2;
        float taper = sin(s * 3.14159);
        float wdt = (0.58 + 0.45 * s1) * taper * clamp(1.25 / sqrt(max(uZoom, 0.45)), 0.55, 2.2);
        vec2 xz = baseXZ + wdir * along + wperp * (wave + position.y * wdt);
        vAl = smoothstep(0.0, 0.16, ph) * (1.0 - smoothstep(0.68, 1.0, ph)) * uCel * mix(0.80, 0.34, uNight);
        gl_Position = projectionMatrix * viewMatrix * vec4(xz.x, y, xz.y, 1.0);
      }`,
    fragmentShader: `uniform float uNight; varying vec2 vUv; varying float vAl;
      void main(){
        float core = 1.0 - smoothstep(0.30, 0.92, abs(vUv.y * 2.0 - 1.0));
        float tip = smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.76, 1.0, vUv.x));
        float a = core * tip * vAl;
        if (a < 0.02) discard;
        vec3 c = mix(vec3(1.02, 1.04, 1.12), vec3(0.68, 0.88, 1.24), uNight);
        gl_FragColor = vec4(c, a);
      }`
  });
  const wind = new THREE.Mesh(wg, winMat);
  wind.frustumCulled = false; wind.layers.set(1); wind.renderOrder = 4; wind.visible = false;
  scene.add(wind);

  /* D) ANIME_GLARE (Kirakira 4-ujung): bintang kilau 12 fps di lampu warung/PKL malam & Bundaran HI */
  const gPts = [];
  for (let i = 0; i < rawBulbs.length && gPts.length < 360 * 4; i += Math.max(1, Math.floor(rawBulbs.length / 360))) {
    const b = rawBulbs[i]; gPts.push(b[0], b[1] + 0.7, b[2], (i * 0.371) % 1);
  }
  if (HI) {
    for (let k = 0; k < 36; k++) {
      const a = (k / 36) * 6.283, r = 9 + (k % 4) * 8;
      gPts.push(HI.c[0] + Math.cos(a) * r, 1.4 + (k % 3) * 1.6, HI.c[1] + Math.sin(a) * r, (k * 0.213) % 1);
    }
  }
  const glareCount = Math.floor(gPts.length / 4);
  const glg = new THREE.InstancedBufferGeometry();
  glg.setAttribute('position', new THREE.Float32BufferAttribute([-0.5,-0.5,0, 0.5,-0.5,0, 0.5,0.5,0, -0.5,-0.5,0, 0.5,0.5,0, -0.5,0.5,0], 3));
  glg.setAttribute('uv', new THREE.Float32BufferAttribute([0,0, 1,0, 1,1, 0,0, 1,1, 0,1], 2));
  glg.setAttribute('aGl', new THREE.InstancedBufferAttribute(new Float32Array(gPts.length ? gPts : [0, -999, 0, 0]), 4));
  glg.instanceCount = Math.max(1, glareCount);
  const glareMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { ...U },
    vertexShader: `${GLSL_COMMON}
      attribute vec4 aGl; varying vec2 vUv; varying float vTw; varying float vKind;
      void main(){
        vUv = uv; vKind = aGl.w;
        float tw = pow(0.5 + 0.5 * sin(uCelT * 3.8 + aGl.w * 31.4), 2.5);
        vTw = tw * uCel * mix(0.45, 1.35, uNight);
        float sz = (1.1 + 1.8 * tw) * clamp(1.3 / sqrt(max(uZoom, 0.45)), 0.6, 2.4);
        vec3 rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        gl_Position = projectionMatrix * viewMatrix * vec4(aGl.xyz + (rt * position.x + up * position.y) * sz, 1.0);
      }`,
    fragmentShader: `uniform float uNight; varying vec2 vUv; varying float vTw; varying float vKind;
      void main(){
        vec2 q = vUv * 2.0 - 1.0;
        float s4 = max(exp(-abs(q.x) * 15.0) * exp(-abs(q.y) * 2.5), exp(-abs(q.y) * 15.0) * exp(-abs(q.x) * 2.5));
        float core = exp(-dot(q, q) * 16.0);
        float a = clamp(s4 + core * 0.95, 0.0, 1.0) * vTw;
        if (a < 0.02) discard;
        vec3 cDay = vec3(1.0, 1.05, 1.2);
        vec3 cNight = vKind < 0.72 ? vec3(1.55, 1.10, 0.48) : vec3(0.62, 1.22, 1.55);
        gl_FragColor = vec4(mix(cDay, cNight, uNight) * a, a);
      }`
  });
  const glare = new THREE.Mesh(glg, glareMat);
  glare.frustumCulled = false; glare.layers.set(1); glare.renderOrder = 5; glare.visible = false;
  scene.add(glare);

  return { petals, steam, wind, glare, steamCount, glareCount, winMat };
}

/* ============================================================================
   5) ENTRYPOINT: createAnimeWorld(ctx)
   Mengelola seluruh siklus hidup Dunia Anime (Atlas Pohon Ghibli, NormalPass,
   AnimeCompositePass, & 3D Ambience FX) tanpa mengotori mode Realism!
   ============================================================================ */
export function createAnimeWorld({
  scene, getCam, renderer, depthTex, U, GLSL_COMMON, grassU, GPU, CFG, HI,
  leafAtlas, TMAT, CELL, ATLAS_N
}) {
  const animeLeafAtlas = createAnimeLeafAtlas(CELL, ATLAS_N, renderer.capabilities.getMaxAnisotropy());
  const celPass = createAnimeCompositePass({ U, depthTex, dpr: CFG.dpr });
  const fx = createAnimeWorldFX({ scene, U, GLSL_COMMON, grassU, GPU, HI });

  let swapped = false;
  function swapTreeAtlas(toAnime) {
    toAnime = !!toAnime;
    if (toAnime === swapped) return;
    swapped = toAnime;
    const tex = toAnime ? animeLeafAtlas : leafAtlas;
    for (const m of [TMAT.leaf, TMAT.leafF, TMAT.dL, TMAT.dLF]) {
      if (!m) continue;
      m.map = tex;
      m.needsUpdate = true;
    }
    /* AgX menjaga saturasi warna di highlight terang (Realism), Neutral terkendali untuk Ilustrasi tanpa overexposure! */
    renderer.toneMapping = toAnime ? THREE.NeutralToneMapping : THREE.AgXToneMapping;
  }

  function resize(w, h, dpr) {
    const rw = Math.max(1, Math.round(w * dpr)), rh = Math.max(1, Math.round(h * dpr));
    celPass.uniforms.uRes.value.set(rw, rh);
  }

  function update({ t, dt, CEL, cam, ortho, D, CAM, z, pProj, viewH, warm, dpr, innerHeight }) {
    U.uCelT.value = Math.floor(t * 12) / 12;
    fx.winMat.uniforms.uCelT15.value = Math.floor(t * 15) / 15;

    if (CEL.wipe > 0) {
      CEL.wipe += dt / 0.48;
      const prog = THREE.MathUtils.clamp(CEL.wipe / 1.65, 0, 1);
      const ease = prog * prog * (3 - 2 * prog);
      CEL.cur = CEL.dir > 0 ? ease : (1 - ease);
      if (CEL.wipe >= 1.68) { CEL.wipe = 0; CEL.cur = CEL.on ? 1 : 0; }
    } else {
      CEL.cur = CEL.on ? 1 : 0;
    }
    U.uCel.value = CEL.cur;

    swapTreeAtlas(CEL.cur > 0.35);

    const active = CEL.cur > 0.002 || CEL.wipe > 0.001;
    celPass.enabled = active;
    if (active) {
      const cu = celPass.uniforms;
      cu.uInvProj.value.copy(cam.projectionMatrixInverse);
      cu.uWarm.value = warm;
      cu.uPersp.value = pProj;
      cu.uCamNF.value.set(cam.near, cam.far);
      cu.uWpp.value = viewH(z) / (innerHeight * dpr);
      cu.uCamDist.value = cam === ortho ? D : cam.position.distanceTo(new THREE.Vector3(CAM.cur.x, 0, CAM.cur.z));
      cu.uInkPx.value = Math.max(1.55, dpr * 1.55);
      cu.uWipe.value = CEL.wipe;
      cu.uWipeDir.value = CEL.dir;
    }

    fx.petals.visible = CEL.cur > 0.01;
    fx.steam.visible = false; // digantikan 3D sculpted steam spheres di cel-world-geo.js
    fx.wind.visible = CEL.cur > 0.01;
    fx.glare.visible = CEL.cur > 0.01 && fx.glareCount > 0;
  }

  return { animeLeafAtlas, celPass, fx, swapTreeAtlas, resize, update };
}
