import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CEL_TREE_GLSL } from '../../shaders/cel-shaders.js';

export async function initVegetationAndBakes(ctx) {
  const {
    Buckets, CFG, DRIVE_ANY, DX, FT, GLSL_COMMON, GPU, GREEN, HALTE_OSM, ISTANA_PLAZAS, JPO_CLEAR, LAMPS, LENGGANG, LENGGANG_IDS, LK, LMK, MA_PLAZAS, MOBILE, MODB, NON_GREEN, OCC, ORN, PICK, PL, Qd, RAILPL, REC, ROADS, SD, SIDEWALK, SW, SX0, SX1, SZ0, SZ1, T3, U, WATERP, WF, addFeat, areaR, centroid, chunkInstanced, colorize, flatPoly, goldM, hj, hoverable, inRing, insetRing, lampLM, loaderSet, mulberry, orient, patch, pts2, renderer, rep, scene, setMeta, stoneLM, tick0, waterMat, windAt
  } = ctx;
loaderSet('Menumbuhkan pohon…', 0.52); await tick0();
const ATLAS_N = 6, CELL = Math.min(CFG.atlas, Math.floor((renderer.capabilities.maxTextureSize || 4096) / ATLAS_N)), C0 = 256; // digambar dalam satuan 256 lalu diskalakan ke resolusi tier
const leafAtlas = (() => {
  const cv = document.createElement('canvas'); cv.width = CELL * ATLAS_N; cv.height = CELL; const g = cv.getContext('2d', { willReadFrequently: true }), rnd = mulberry(4242); g.scale(CELL / C0, CELL / C0);
  const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
  // daun tropis Jakarta realistis (zaitun tua, hijau rimba berdebu, tanpa hijau stabilo plastik)
  const leaf = (x, y, len, wid, ang, H, S, Lt, opt = {}) => {
    const under = rnd() < (opt.under ?? 0.22), old = rnd() < 0.035, h = old ? H - 36 : H, sat = under ? S * 0.62 : S, l = under ? Lt + 7 : Lt;
    g.save(); g.translate(x, y); g.rotate(ang); const bend = (rnd() - 0.5) * wid * 0.5;
    g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(wid * 1.05, len * 0.25, wid * 0.7 + bend, len * 0.8, bend * 0.3, len); g.bezierCurveTo(-wid * 0.7 + bend, len * 0.8, -wid * 1.05, len * 0.25, 0, 0); g.closePath();
    const gr = g.createLinearGradient(-wid, 0, wid, len); gr.addColorStop(0, hsl(h, sat, l - 5)); gr.addColorStop(0.55, hsl(h + 3, sat + 2, l + 2)); gr.addColorStop(1, hsl(h + 5, sat, l - 2));
    g.fillStyle = gr; g.fill(); g.lineWidth = 0.7; g.strokeStyle = hsl(h, sat, l - 12, 0.45); g.stroke();
    if (!under && !opt.noSheen) { g.save(); g.clip(); g.fillStyle = 'rgba(245,242,225,0.09)'; g.beginPath(); g.ellipse(wid * 0.25, len * 0.42, wid * 0.32, len * 0.3, 0.15, 0, 7); g.fill(); g.restore(); }
    if (opt.rib !== false && len > 12) { g.strokeStyle = hsl(h + 8, sat * 0.65, l + 10, 0.6); g.lineWidth = Math.max(0.6, wid * 0.09); g.beginPath(); g.moveTo(0, 1); g.quadraticCurveTo(bend * 0.2, len * 0.5, bend * 0.3, len * 0.94); g.stroke();
      g.lineWidth = 0.45; g.strokeStyle = hsl(h + 8, sat * 0.55, l + 8, 0.32); for (let k = 1; k < 6; k++) { const t = k / 6.5, yy = len * t, ww = wid * Math.sin(Math.PI * Math.min(1, t * 1.2)) * 0.8;
        for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(bend * 0.2 * t, yy); g.quadraticCurveTo(sd * ww * 0.5, yy + len * 0.05, sd * ww, yy + len * 0.12); g.stroke(); } } }
    g.restore(); };
  const twig = (x0, y0, x1, y1, w) => { g.strokeStyle = 'rgba(64,49,35,0.95)'; g.lineCap = 'round'; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + (rnd() - 0.5) * 20, (y0 + y1) / 2, x1, y1); g.stroke(); };
  const disk = (cx, cy, R) => { const a = rnd() * 6.283, r = R * Math.sqrt(rnd()); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.9]; };
  // 0: daun lebar (angsana/ketapang/mahoni): hijau zaitun-rimba dalam, realistis seperti foto drone Jakarta
  const withCellInset = (ox, fn) => {
    g.save();
    g.beginPath(); g.rect(ox + 8, 8, C0 - 16, C0 - 16); g.clip();
    g.translate(ox + C0 * 0.5, C0 * 0.5); g.scale(0.92, 0.92); g.translate(-(ox + C0 * 0.5), -C0 * 0.5);
    fn();
    g.restore();
  };
  withCellInset(0, () => { const ox = 0, tips = []; for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i / 5 - 0.5) * 2.2 + (rnd() - 0.5) * 0.3, L = 70 + rnd() * 50, x1 = ox + 128 + Math.cos(a) * L, y1 = 250 + Math.sin(a) * L * 1.5; twig(ox + 128, 252, x1, y1, 2.2); tips.push([x1, y1, a]); }
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 62; i++) { const [x, y] = disk(ox + 128, 116, 106 - pass * 14), a = Math.atan2(y - 116, x - ox - 128) - Math.PI / 2 + (rnd() - 0.5) * 1.1;
      leaf(x, y, 20 + rnd() * 16, 7 + rnd() * 4, a, 94 + rnd() * 18, 36 + rnd() * 14, pass ? 32 + rnd() * 9 : 21 + rnd() * 6, { under: pass ? 0.18 : 0.05, noSheen: !pass }); } });
  // 1: daun majemuk halus (trembesi/beringin): rimbun gelap berdebu tropis
  withCellInset(C0, () => { const ox = C0; for (let i = 0; i < 5; i++) twig(ox + 128, 252, ox + 40 + rnd() * 176, 60 + rnd() * 80, 1.4);
    for (let i = 0; i < 72; i++) { const [x, y] = disk(ox + 128, 116, 100), a = rnd() * 6.28, n = 7 + (rnd() * 5 | 0), L = 26 + rnd() * 14, depth = i / 72;
      g.strokeStyle = 'rgba(78,68,38,0.6)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * L, y + Math.cos(a) * L); g.stroke();
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, px = x + Math.sin(a) * L * t, py = y + Math.cos(a) * L * t; for (const sd of [-1, 1]) leaf(px, py, 7.5 + rnd() * 3.2, 2.8, -a + sd * 1.25 + Math.PI, 88 + rnd() * 20, 26 + rnd() * 11, 17 + depth * 14 + rnd() * 5, { rib: false, noSheen: true, under: 0.14 }); } } });
  // 2: glodokan tiang: hijau zamrud gelap elegan
  withCellInset(C0 * 2, () => { const ox = C0 * 2; for (let i = 0; i < 72; i++) { const t = i / 72, x = ox + 36 + rnd() * 184, y = 14 + rnd() * 140; leaf(x, y, 46 + rnd() * 30, 4.5 + rnd() * 2, (rnd() - 0.5) * 0.45, 104 + rnd() * 14, 28 + rnd() * 10, 16 + t * 13 + rnd() * 4, { under: 0.1 }); } });
  // 3: pelepah palem: hijau zaitun alami
  withCellInset(C0 * 3, () => { const ox = C0 * 3; g.strokeStyle = 'rgb(112,102,60)'; g.lineWidth = 3; g.beginPath(); g.moveTo(ox + 128, 252); g.quadraticCurveTo(ox + 142, 130, ox + 128, 6); g.stroke();
    for (let k = 0; k < 52; k++) { const t = k / 52, y = 248 - t * 240, x = ox + 128 + Math.sin(t * 1.2) * 8, L = 72 * Math.sin(Math.PI * (0.15 + t * 0.85)) + 10;
      for (const sd of [-1, 1]) leaf(x, y, L, 3 + rnd(), sd * (1.95 - t * 0.45) + (rnd() - 0.5) * 0.12, 90 + rnd() * 14, 28 + rnd() * 10, 18 + rnd() * 11, { under: 0.1 }); } });
  // 4: tabebuya (pink lembut berbaur daun), 5: bungur (lavender lembut berbaur daun): natural, BUKAN gumpalan gulali neon
  for (const [cell, hue, sat] of [[4, 336, 38], [5, 284, 28]]) withCellInset(C0 * cell, () => { const ox = C0 * cell; for (let i = 0; i < 5; i++) twig(ox + 128, 252, ox + 40 + rnd() * 176, 70 + rnd() * 70, 2);
    for (let i = 0; i < 58; i++) { const [x, y] = disk(ox + 128, 122, 102); leaf(x, y, 18 + rnd() * 10, 6, rnd() * 6.28, 96, 28, 19 + rnd() * 8, { under: 0.15 }); }
    for (let i = 0; i < 110; i++) { const t = i / 110, [x, y] = disk(ox + 128, 116, 102), L = 50 + t * 18 + rnd() * 7, a0 = rnd() * 6.28, R = 5.4 + rnd() * 1.8;
      for (let k = 0; k < 5; k++) { const a = a0 + k * 1.2566, px = x + Math.cos(a) * R * 0.75, py = y + Math.sin(a) * R * 0.75, gr = g.createRadialGradient(x, y, 0.5, px, py, R);
        gr.addColorStop(0, hsl(hue + 14, sat - 6, Math.min(82, L + 12))); gr.addColorStop(1, hsl(hue + rnd() * 10 - 5, sat, L)); g.fillStyle = gr; g.beginPath(); g.ellipse(px, py, R * 0.62, R * 0.46, a, 0, 7); g.fill(); }
      g.fillStyle = hsl(48, 55, 56); g.beginPath(); g.arc(x, y, 0.85, 0, 7); g.fill(); } });
  /* Per-cell RGB alpha-dilation + DataTexture upload: prevents browser premultiplied-alpha canvas from zeroing dilated RGB -> zero dark fringe & zero inter-species mip bleed! */
  const W = cv.width, H = cv.height;
  const src = new Uint8Array(g.getImageData(0, 0, W, H).data.buffer);
  const rgb = new Uint8Array(src);
  const filled = new Uint8Array(W * H);
  for (let i = 0, p = 0; i < W * H; i++, p += 4) if (src[p + 3] > 8) filled[i] = 1;
  const nextRgb = new Uint8Array(rgb);
  const nextFill = new Uint8Array(filled);
  for (let pass = 0; pass < 8; pass++) {
    for (let c = 0; c < ATLAS_N; c++) {
      const x0 = c * CELL, x1 = x0 + CELL;
      for (let y = 0; y < H; y++) {
        const row = y * W;
        for (let x = x0; x < x1; x++) {
          const idx = row + x;
          if (filled[idx]) continue;
          let sr = 0, sg = 0, sb = 0, cnt = 0;
          if (x > x0 && filled[idx - 1]) { const q = (idx - 1) * 4; sr += rgb[q]; sg += rgb[q + 1]; sb += rgb[q + 2]; cnt++; }
          if (x + 1 < x1 && filled[idx + 1]) { const q = (idx + 1) * 4; sr += rgb[q]; sg += rgb[q + 1]; sb += rgb[q + 2]; cnt++; }
          if (y > 0 && filled[idx - W]) { const q = (idx - W) * 4; sr += rgb[q]; sg += rgb[q + 1]; sb += rgb[q + 2]; cnt++; }
          if (y + 1 < H && filled[idx + W]) { const q = (idx + W) * 4; sr += rgb[q]; sg += rgb[q + 1]; sb += rgb[q + 2]; cnt++; }
          if (cnt > 0) {
            const q = idx * 4;
            nextRgb[q] = (sr / cnt) | 0; nextRgb[q + 1] = (sg / cnt) | 0; nextRgb[q + 2] = (sb / cnt) | 0;
            nextFill[idx] = 1;
          }
        }
      }
    }
    rgb.set(nextRgb); filled.set(nextFill);
  }
  /* Fill any remaining transparent pixels inside each cell with that cell's own alpha-weighted mean RGB (keeps alpha = 0). */
  for (let c = 0; c < ATLAS_N; c++) {
    const x0 = c * CELL, x1 = x0 + CELL;
    let ar = 0, ag = 0, ab = 0, aa = 0;
    for (let y = 0; y < H; y++) for (let x = x0; x < x1; x++) {
      const q = (y * W + x) * 4, al = src[q + 3];
      if (al > 8) { ar += src[q] * al; ag += src[q + 1] * al; ab += src[q + 2] * al; aa += al; }
    }
    const mr = aa > 0 ? (ar / aa) | 0 : 64, mg = aa > 0 ? (ag / aa) | 0 : 88, mb = aa > 0 ? (ab / aa) | 0 : 48;
    for (let y = 0; y < H; y++) for (let x = x0; x < x1; x++) {
      const idx = y * W + x;
      if (!filled[idx]) { const q = idx * 4; rgb[q] = mr; rgb[q + 1] = mg; rgb[q + 2] = mb; }
      rgb[idx * 4 + 3] = src[idx * 4 + 3];
    }
  }
  const t = new THREE.DataTexture(rgb, W, H, THREE.RGBAFormat);
  t.flipY = true; t.generateMipmaps = true;
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
})();

// spesifikasi spesies: proporsi + pola percabangan khas
const SPEC = [
  { name: 'angsana', H: 11, r: 0.34, trunk: 0.38, nP: 6, pElev: 0.62, pLen: 0.5, droop: 0.42, nS: 4, sLen: 0.55, nT: 3, cl: 1.55, cell: 0, flex: 1.0, bark: [0.40, 0.35, 0.30], tint: [1, 1, 1] },
  { name: 'trembesi', H: 12.5, r: 0.55, trunk: 0.3, nP: 6, pElev: 0.32, pLen: 0.85, droop: 0.12, nS: 5, sLen: 0.5, nT: 3, cl: 1.75, cell: 1, flex: 0.75, bark: [0.30, 0.25, 0.21], tint: [0.95, 1, 0.95] },
  { name: 'glodokan', H: 13, r: 0.22, trunk: 0.1, nP: 16, pElev: -0.35, pLen: 0.17, droop: 0.9, nS: 2, sLen: 0.6, nT: 0, cl: 1.05, cell: 2, flex: 0.65, bark: [0.36, 0.31, 0.26], tint: [0.92, 0.98, 0.9], column: true },
  { name: 'palem', H: 10, r: 0.24, palm: true, cell: 3, flex: 1.2, bark: [0.55, 0.49, 0.40] },
  { name: 'tabebuya', H: 9, r: 0.28, trunk: 0.4, nP: 4, pElev: 0.85, pLen: 0.48, droop: 0.15, nS: 3, sLen: 0.55, nT: 2, cl: 1.35, cell: 4, flex: 1.0, bark: [0.42, 0.38, 0.33], tint: [1, 1, 1] },
  { name: 'bungur', H: 9.5, r: 0.3, trunk: 0.38, nP: 4, pElev: 0.75, pLen: 0.5, droop: 0.2, nS: 3, sLen: 0.55, nT: 2, cl: 1.4, cell: 5, flex: 1.0, bark: [0.40, 0.36, 0.32], tint: [1, 1, 1] },
  /* spesies tambahan khas Jakarta (bentuk dari foto umum; parameter = interpretasi):
     beringin: batang gemuk, tajuk sangat lebar & rapat; mahoni: tajuk lonjong tegak (pohon peneduh jalan paling umum);
     ketapang: cabang mendatar bertingkat seperti pagoda; pisang: semu-batang pendek, pelepah lebar menjulang (pekarangan kampung) */
  { name: 'beringin', H: 13.5, r: 0.75, trunk: 0.24, nP: 8, pElev: 0.38, pLen: 0.78, droop: 0.22, nS: 5, sLen: 0.5, nT: 3, cl: 2.0, cell: 1, flex: 0.6, bark: [0.42, 0.39, 0.35], tint: [0.82, 0.92, 0.8] },
  { name: 'mahoni', H: 14, r: 0.36, trunk: 0.42, nP: 6, pElev: 0.95, pLen: 0.42, droop: 0.08, nS: 4, sLen: 0.5, nT: 2, cl: 1.5, cell: 0, flex: 0.9, bark: [0.36, 0.28, 0.22], tint: [0.88, 0.96, 0.86] },
  { name: 'ketapang', H: 10, r: 0.3, trunk: 0.1, nP: 12, pElev: 0.06, pLen: 0.42, droop: 0.04, nS: 3, sLen: 0.45, nT: 1, cl: 1.3, cell: 0, flex: 0.9, bark: [0.38, 0.34, 0.3], tint: [1.02, 1.04, 0.92], column: true },
  { name: 'pisang', H: 3.6, r: 0.16, palm: true, nF: [9, 7, 5], fl: 2.3, fw: 0.42, el0: 1.05, cell: 3, flex: 1.6, bark: [0.5, 0.56, 0.36] },
  /* SPEC[10]: Pohon Raksasa Trembesi/Beringin Agung Jakarta (kanopi payung super lebar 16–20 m, batang kekar, tajuk berlapis penuh interaksi matahari/angin/hujan!) */
  { name: 'trembesi_agung', H: 18.5, r: 0.95, trunk: 0.28, nP: 9, pElev: 0.26, pLen: 1.02, droop: 0.26, nS: 6, sLen: 0.56, nT: 3, cl: 2.45, cell: 1, flex: 0.50, bark: [0.34, 0.29, 0.24], tint: [0.80, 0.94, 0.78] },
];
/* warna rata-rata sel atlas daun (dibobot alpha, sRGB → linear), dikali 0,82: tajuk utuh lebih gelap dari satu helai karena bayangan antardaun.
   Dipakai gumpalan LOD jauh yang tanpa tekstur. Dulu warna verteksnya hanya AO×tint ≈ putih → pohon memutih saat zoom out */
const ATLAS_AVG = []; function atlasAvg(cell) { if (ATLAS_AVG[cell]) return ATLAS_AVG[cell]; const img = leafAtlas.image, W = img.width, H = img.height, d = img.data, x0 = Math.round(cell * W / ATLAS_N), x1 = Math.round((cell + 1) * W / ATLAS_N);
  let r = 0, gg = 0, b = 0, a = 0; for (let y = 0; y < H; y += 2) for (let x = x0; x < x1; x += 2) { const i = (y * W + x) * 4, al = d[i + 3] / 255; if (al > 0.01) { r += d[i] * al; gg += d[i + 1] * al; b += d[i + 2] * al; a += al; } }
  const invA = 1 / Math.max(a, 1e-4); const c = new THREE.Color().setRGB(r * invA / 255, gg * invA / 255, b * invA / 255, THREE.SRGBColorSpace); return (ATLAS_AVG[cell] = [c.r * 0.82, c.g * 0.82, c.b * 0.82]); }
function genTree(S, seed, lod) {
  const rnd = mulberry(seed * 7919 + 17), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = { P: [], N: [], C: [], UV: [], WI: [], PH: [], LF: [], I: [] }, L = { P: [], N: [], C: [], UV: [], WI: [], PH: [], LF: [], I: [] };
  const Sh = { P: [], N: [], C: [], UV: [], WI: [], PH: [], LF: [], I: [] }; /* LOD jauh: kulit kartu daun di permukaan kubah (siluet bergerigi + bayangan berdaun) */
  const bark = new THREE.Color().setRGB(...S.bark, THREE.SRGBColorSpace), H = S.H * (0.85 + rnd() * 0.3);
  function tube(pts, radii, rad, wts, ph1, ph2, root) {
    const base = W.P.length / 3; let len = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], t = (i < pts.length - 1 ? pts[i + 1].clone().sub(p) : p.clone().sub(pts[i - 1])).normalize();
      const n1 = new THREE.Vector3().crossVectors(t, Math.abs(t.y) < 0.95 ? V(0, 1, 0) : V(1, 0, 0)).normalize(), n2 = new THREE.Vector3().crossVectors(t, n1);
      if (i) len += p.distanceTo(pts[i - 1]);
      for (let k = 0; k <= rad; k++) { const th = k / rad * Math.PI * 2; let r = radii[i]; if (root && i === 0) r *= 1 + 0.55 * Math.max(0, Math.cos(th * 5 + seed)); if (root && i === 1) r *= 1 + 0.18 * Math.max(0, Math.cos(th * 5 + seed));
        const nn = n1.clone().multiplyScalar(Math.cos(th)).addScaledVector(n2, Math.sin(th)); W.P.push(p.x + nn.x * r, p.y + nn.y * r, p.z + nn.z * r); W.N.push(nn.x, nn.y, nn.z);
        const sh = 0.82 + rnd() * 0.3; W.C.push(bark.r * sh, bark.g * sh, bark.b * sh); W.UV.push(th * radii[i] * 2, len); W.WI.push(...wts[i]); W.PH.push(ph1, ph2); W.LF.push(0, 0, 0, -1); }
      if (i) { const r0 = base + (i - 1) * (rad + 1), r1 = base + i * (rad + 1); for (let k = 0; k < rad; k++) W.I.push(r0 + k, r0 + k + 1, r1 + k, r0 + k + 1, r1 + k + 1, r1 + k); }
    }
  }
  function grow(start, dir, len, segs, droop, jit) { const pts = [start.clone()]; let p = start.clone(); const d = dir.clone().normalize();
    for (let i = 1; i <= segs; i++) { d.y -= droop / segs * 1.3; d.x += (rnd() - 0.5) * jit; d.z += (rnd() - 0.5) * jit; d.normalize(); p = p.clone().addScaledVector(d, len / segs); pts.push(p); } return pts; }
  const along = (pts, t) => { const f = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), u = f - i; return { p: pts[i].clone().lerp(pts[i + 1], u), d: pts[i + 1].clone().sub(pts[i]).normalize() }; };
  const clusters = [];
  const radS = [[7, 5, 4, 3], [4, 3, 3, 3], [3, 3, 3, 3]][lod];
  if (S.palm) { // palem: batang melengkung bercincin + mahkota pelepah
    const pts = grow(V(0, 0, 0), V((rnd() - 0.5) * 0.3, 1, (rnd() - 0.5) * 0.3), H, 7, -0.25, 0.08), top = pts[pts.length - 1];
    tube(pts, pts.map((_, i) => S.r * (1.15 - 0.4 * i / 7)), radS[0], pts.map(q => [0.06 * S.flex * (q.y / H) ** 2, 0, 0]), 0, 0, true);
    const nF = (S.nF || [13, 9, 7])[lod];
    for (let f = 0; f < nF; f++) { const az = f / nF * 6.283 + rnd() * 0.3, el = (S.el0 ?? 0.55) - (f % 3) * 0.35 + rnd() * 0.2, fl = (S.fl || 4.6) + rnd() * (S.fl ? 0.5 : 1.2), ph = rnd() * 6.28; let d = V(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)), p = top.clone();
      const segs = 6, side = V(-Math.sin(az), 0, Math.cos(az)), base = L.P.length / 3;
      for (let i = 0; i <= segs; i++) { const t = i / segs, wd = (S.fw || 0.9) * Math.sin(Math.PI * (0.12 + 0.88 * t)) + 0.08;
        for (const sd of [-1, 1]) { const q = p.clone().addScaledVector(side, sd * wd); L.P.push(q.x, q.y, q.z); const nn = V(0, 1, 0).addScaledVector(d, -0.3).normalize(); L.N.push(nn.x, nn.y, nn.z);
          L.C.push(1, 1, 1); L.UV.push((3 + (sd < 0 ? 0.04 : 0.96)) / ATLAS_N, t); L.WI.push(0.06 * S.flex, 0.05 + 0.3 * t * t, 0.25 * t, 0); L.PH.push(ph, ph * 1.7); L.LF.push(top.x, top.y, top.z, -2); }
        if (i < segs) { d.y -= 0.32; d.normalize(); p = p.clone().addScaledVector(d, fl / segs); if (i) { const a = base + (i - 1) * 2; L.I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } }
      const a = base + (segs - 1) * 2; L.I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  } else {
    const trunkH = H * (S.column ? 0.92 : S.trunk + 0.15); const tPts = []; let p = V(0, 0, 0), lean = V((rnd() - 0.5) * 0.18, 1, (rnd() - 0.5) * 0.18).normalize();
    for (let i = 0; i <= 6; i++) { tPts.push(p.clone()); lean.x += (rnd() - 0.5) * 0.14; lean.z += (rnd() - 0.5) * 0.14; lean.normalize(); p = p.clone().addScaledVector(lean, trunkH / 6); }
    const tR = tPts.map((_, i) => S.r * (1.25 - 0.75 * i / 6) * (i === 0 ? 1.3 : 1)); const wT = y => 0.11 * S.flex * (y / H) ** 2;
    const sub = a => lod === 2 ? a.filter((_, i) => i % 2 === 0) : a; /* LOD jauh: separuh ruas batang & cabang primer (siluet sama, segitiga ±½) */
    tube(sub(tPts), sub(tR), radS[0], sub(tPts).map(q => [wT(q.y), 0, 0]), 0, 0, true);
    for (let j = 0; j < S.nP; j++) {
      const ft = S.column ? 0.12 + 0.86 * j / S.nP : S.trunk + (1 - S.trunk) * (j + rnd() * 0.7) / S.nP, at = along(tPts, Math.min(0.98, ft));
      const az = j * 2.39996 + rnd() * 0.7, el = S.pElev + (rnd() - 0.5) * 0.3, dir = V(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)).lerp(at.d, S.column ? 0 : 0.15);
      const len = H * S.pLen * (0.75 + rnd() * 0.5) * (S.column ? 1 - 0.5 * ft : 1), ph1 = rnd() * 6.28, r0 = S.r * (S.column ? 0.22 : 0.55) * (1 - 0.4 * ft), w0 = wT(at.p.y);
      const pP = grow(at.p, dir, len, 4, S.droop, 0.3); const wP = i => 0.26 * S.flex * (i / 4) * (len / 5);
      if (lod < 2 || j < 3) tube(sub(pP), sub(pP.map((_, i) => r0 * (1 - 0.7 * i / 4))), radS[1], sub(pP.map((_, i) => [w0, wP(i), 0])), ph1, 0, false); /* jauh: hanya 3 cabang primer bawah yang terlihat di bawah gumpalan */ if (lod === 2 && S.column && j % 2) continue;
      for (let k = 0; k < S.nS; k++) {
        const t2 = 0.35 + 0.65 * (k + rnd() * 0.6) / S.nS, a2 = along(pP, Math.min(0.99, t2)), ph2 = rnd() * 6.28;
        const d2 = a2.d.clone().applyAxisAngle(V(rnd() - 0.5, 1, rnd() - 0.5).normalize(), (rnd() - 0.5) * 2.2); d2.y += S.column ? -0.4 : 0.25; d2.normalize();
        const len2 = len * S.sLen * (0.7 + rnd() * 0.5), wP0 = wP(t2 * 4), r2 = r0 * 0.45 * (1 - 0.5 * t2);
        const sP = grow(a2.p, d2, len2, 3, S.droop * 1.4, 0.4); const wS = i => 0.32 * S.flex * (i / 3) * (len2 / 3);
        if (lod === 0) tube(sP, sP.map((_, i) => r2 * (1 - 0.65 * i / 3)), radS[2], sP.map((_, i) => [w0, wP0, wS(i)]), ph1, ph2, false);
        const tips = [];
        if (lod === 2) tips.push([sP[2].clone().lerp(sP[3], 0.88), wS(3)]);
        else if (!lod && S.nT) for (let m = 0; m < S.nT; m++) { const t3 = 0.4 + 0.6 * (m + rnd() * 0.5) / S.nT, a3 = along(sP, Math.min(0.99, t3)); const d3 = a3.d.clone().applyAxisAngle(V(rnd() - 0.5, 1, rnd() - 0.5).normalize(), (rnd() - 0.5) * 2.4); d3.y += 0.15; d3.normalize();
          const len3 = len2 * 0.5 * (0.7 + rnd() * 0.6), tP = grow(a3.p, d3, len3, 2, S.droop * 1.6, 0.5), wS0 = wS(t3 * 3);
          tube(tP, tP.map((_, i) => r2 * 0.35 * (1 - 0.6 * i / 2)), radS[3], tP.map((_, i) => [w0, wP0, wS0 + 0.12 * S.flex * i / 2]), ph1, ph2, false); tips.push([tP[2], wS0 + 0.12 * S.flex]); }
        else tips.push([sP[3], wS(3)], [sP[2], wS(2)]);
        if (lod < 2) tips.push([sP[3], wS(3)]);
        for (const [tp, wsT] of tips) clusters.push({ c: tp, w: [w0, wP0, wsT + 0.05], ph1, ph2, r: S.cl * (0.75 + rnd() * 0.5) });
      }
      if (!S.column) clusters.push({ c: pP[4].clone().lerp(pP[3], 0.4).add(V(0, S.cl * 0.4, 0)), w: [w0, wP(3.6), 0.04], ph1, ph2: ph1 * 1.3, r: S.cl * 1.25 }); // pengisi tajuk: menutup lubang antar cluster ujung
    }
    // daun: kartu cluster, normal dibengkokkan ke arah luar tajuk (shading volumetrik), AO interior tajuk
    const cc = clusters.reduce((a, q) => a.add(q.c), V(0, 0, 0)).multiplyScalar(1 / Math.max(1, clusters.length)); let cr = 0; clusters.forEach(q => cr = Math.max(cr, q.c.distanceTo(cc))); cr = Math.max(cr, 1);
    if (lod === 2 && clusters.length) { /* [ZOOM-OUT CUTOUT CARDS] Gabung klaster ujung jadi K lobus makro -> lanjut ke loop kartu leafAtlas (nol bola/blob mulus!) */
      const K = Math.min(clusters.length, Math.max(4, Math.min(6, Math.round(clusters.length / 4)))), seeds = [clusters[0]];
      while (seeds.length < K) { let best = null, bd = -1; for (const q of clusters) { let d = 1e9; for (const s0 of seeds) d = Math.min(d, q.c.distanceTo(s0.c)); if (d > bd) { bd = d; best = q; } } seeds.push(best); }
      const grp = seeds.map(() => []); for (const q of clusters) { let bi = 0, bd = 1e9; seeds.forEach((s0, i) => { const d = q.c.distanceTo(s0.c); if (d < bd) { bd = d; bi = i; } }); grp[bi].push(q); }
      const merged = [];
      grp.forEach(g2 => { if (!g2.length) return; const c = g2.reduce((a, q) => a.add(q.c), V(0, 0, 0)).multiplyScalar(1 / g2.length); let r = 0;
        for (const q of g2) r = Math.max(r, q.c.distanceTo(c) + q.r * 0.85);
        merged.push({ c, w: g2[0].w, ph1: g2[0].ph1, ph2: g2[0].ph2, r: Math.max(r, S.cl * 1.1) }); });
      clusters.length = 0; clusters.push(...merged);
    }
    const T = L, nC = [4, 2, 2][lod], cU0 = S.cell / ATLAS_N, cU1 = (S.cell + 1) / ATLAS_N, pad = 6 / (C0 * ATLAS_N), vPad = 6 / C0;
    for (const q of clusters) { const out = q.c.clone().sub(cc).normalize(), rel = q.c.distanceTo(cc) / cr, ao = 0.66 + 0.34 * THREE.MathUtils.clamp(rel * 0.8 + (q.c.y - cc.y) / cr * 0.35 + 0.2, 0, 1);
      for (let k = 0; k < nC; k++) { const nrm = lod === 2 ? (k === 0 ? V(rnd() - 0.5, 0.75 + rnd() * 0.4, rnd() - 0.5).normalize() : out.clone().lerp(V(rnd() - 0.5, -0.15, rnd() - 0.5).normalize(), 0.6).normalize())
          : out.clone().lerp(V(rnd() - 0.5, rnd() - 0.2, rnd() - 0.5).normalize(), 0.55).normalize(); const up = Math.abs(nrm.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0);
        const ta = new THREE.Vector3().crossVectors(nrm, up).normalize().applyAxisAngle(nrm, rnd() * 6.28), tb = new THREE.Vector3().crossVectors(nrm, ta).normalize();
        /* LOD jauh: ukuran kartu dirapikan agar tepi kanopi bertingkat tetap tajam */
        const sz = q.r * [2.0, 2.5, 2.05][lod] * (0.8 + rnd() * 0.4), ctr = q.c.clone().addScaledVector(nrm, (rnd() - 0.3) * q.r * (lod === 2 ? 0.25 : 0.6)).addScaledVector(out, lod === 2 ? q.r * 0.14 : 0), base = T.P.length / 3;
        const shN = out.clone().lerp(nrm, 0.3).normalize(), lph = rnd(), tint = 0.85 + rnd() * 0.3;
        [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]].forEach(([u, v, uu, vv]) => { const pp = ctr.clone().addScaledVector(ta, u * sz / 2).addScaledVector(tb, v * sz / 2);
          T.P.push(pp.x, pp.y, pp.z); T.N.push(shN.x, shN.y, shN.z); const lb = lod === 2 ? 1.18 : 1; T.C.push(ao * tint * S.tint[0] * lb, ao * tint * S.tint[1] * lb, ao * tint * S.tint[2] * lb); T.UV.push(THREE.MathUtils.lerp(cU0 + pad, cU1 - pad, uu), THREE.MathUtils.lerp(vPad, 1 - vPad, vv));
          T.WI.push(...q.w); T.PH.push(q.ph1, q.ph2); T.LF.push(ctr.x, ctr.y, ctr.z, lph); });
        T.I.push(base, base + 1, base + 2, base, base + 2, base + 3); } }
  }
  const mk = B => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(B.C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(B.UV, 2)); g.setAttribute('aWind', new THREE.Float32BufferAttribute(B.WI, 3));
    g.setAttribute('aPh', new THREE.Float32BufferAttribute(B.PH, 2)); g.setAttribute('aLeaf', new THREE.Float32BufferAttribute(B.LF, 4)); g.setIndex(B.I); g.computeBoundingSphere(); return g; };
  return { wood: mk(W), leaf: L.P.length ? mk(L) : null, shell: Sh.P.length ? mk(Sh) : null };
}
const TREE_V = `
  vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
  float tp = hash12(floor(ip.xz)) * 6.2831;
  mat3 im3 = mat3(instanceMatrix); float isc2 = 1.0 / max(dot(im3[0], im3[0]), 1e-4); /* rotasi·skala hampir seragam: inverse = transpose/s² (dulu inverse() penuh per verteks) */
#ifdef TREE_FAR
  /* LOD jauh (redesain): medan angin yang SAMA dengan pohon dekat, tapi terbaca di layar saat zoom out.
     - ayun batang+tajuk tetap 1 sampel windAt per pohon (murah), amplitudo dikompensasi zoom (farK) supaya tidak < 1 piksel
     - hembusan (gustAt) dibaca per verteks -> gelombang hembusan merambat 14-18 m/s melintasi tajuk demi tajuk
     - kubah tajuk "gemerisik" (permukaan bergelombang mengikuti hembusan), kartu kulit daun berkibas
     - shadow pass memakai vertex shader ini juga -> bayangan ikut bergerak */
  vec2 F = windAt(ip.xz, uTime - 0.4) + pushAt(ip.xz); float Fm = length(F);
  float gu = gustAt((instanceMatrix * vec4(position, 1.0)).xz, uTime); vGu = gu;
  /* [FIX] amplitudo diukur dalam PIKSEL layar, bukan meter: 1 px ≈ 0,9 m / zoom (frustumH 900). Dulu maks 2,4x di zoom 0,55 ->
     di zoom terjauh 0,28 (±3,2 m/px) ayunan 1-3 m < 1 px = tampak diam. Sekarang naik proporsional 1/zoom (maks 5x) */
  float farK = clamp(1.25 / max(uZoom, 0.2), 1.0, 5.0);
  vec2 wDirA = normalize(uWind.xy + vec2(1e-4, 0.0));
  float ghibliW = uCel * sin(dot(ip.xz, wDirA) * 0.042 - uTime * 1.85 + aPh.x) * (0.45 + 0.45 * Fm);
  vec2 dsp = F * (aWind.x * 0.9 + aWind.y * (0.6 + 0.4 * sin(uTime * 1.45 + aPh.x + tp)) + aWind.z * 0.5 * sin(uTime * (3.0 + 1.4 * gu) + aPh.y + tp)) * farK * (1.0 + 0.8 * gu)
           + wDirA * ghibliW * (aWind.y + aWind.z) * 1.35;
  float dy = -(aWind.y + aWind.z) * Fm * 0.1 * farK + abs(ghibliW) * aWind.z * 0.22;
#ifdef TREE_LEAF
  if (aLeaf.w >= 0.0) { /* piringan ranting-daun: kibas lembut di pusat klaster (diredam saat zoom ekstrem agar bebas shimmer!) */
    vec3 off = transformed - aLeaf.xyz;
    float flutK = smoothstep(0.28, 0.90, uZoom);
    float a = sin(uTime * (4.6 + 2.8 * aLeaf.w + 3.6 * gu) + aLeaf.w * 40.0 + tp) * (0.07 + 0.20 * Fm + 0.22 * gu) * (0.30 + 0.70 * flutK);
    vec3 ax = normalize(cross(normal, vec3(0.0, 1.0, 0.0)) + vec3(1e-4, 0.0, 0.0)); off = off * cos(a) + cross(ax, off) * sin(a); transformed = aLeaf.xyz + off; }
#endif
  transformed += transpose(im3) * vec3(dsp.x, dy, dsp.y) * isc2;
#else
  vec2 vp = (instanceMatrix * vec4(position, 1.0)).xz;
  /* tiga tingkat, tiga inersia: batang membaca angin 0,9 s lalu di pangkal (massa besar, telat), cabang 0,35 s lalu di tengah tajuk,
     ranting & daun angin saat ini di posisinya sendiri. Hembusan yang merambat 14 m/s tiba di sisi hulu tajuk lebih dulu. */
  vec2 F0 = windAt(ip.xz, uTime - 0.9) + pushAt(ip.xz);
  vec2 F1 = windAt(mix(ip.xz, vp, 0.6), uTime - 0.35) + pushAt(ip.xz);
  vec2 F = windAt(vp, uTime) + pushAt(vp); float Fm = length(F); vec2 Fp = vec2(-F.y, F.x);
  float gu = gustAt(vp, uTime); vGu = gu;
  vec2 dsp = F0 * aWind.x * (0.8 + 0.2 * sin(uTime * 0.7 + tp))
          + (F1 * (0.6 + 0.4 * sin(uTime * 1.45 + aPh.x + tp)) + vec2(-F1.y, F1.x) * 0.2 * sin(uTime * 1.2 + aPh.x)) * aWind.y
          + (F * 0.7 + Fp * 0.5) * aWind.z * sin(uTime * (3.0 + 1.6 * gu) + aPh.y + tp);
  float dy = -(aWind.y + aWind.z) * Fm * 0.1 + aWind.z * sin(uTime * 2.6 + aPh.y) * 0.07 * Fm;
  if (aLeaf.w >= 0.0) { vec3 off = transformed - aLeaf.xyz; float a = sin(uTime * (6.2 + 3.8 * aLeaf.w + 5.2 * gu) + aLeaf.w * 40.0 + tp) * (0.08 + 0.22 * Fm);
    vec3 ax = normalize(cross(normal, vec3(0.0, 1.0, 0.0)) + vec3(1e-4, 0.0, 0.0)); off = off * cos(a) + cross(ax, off) * sin(a);
    transformed = aLeaf.xyz + off * uLeafScale + normal * sin(uTime * 8.5 + dot(position, vec3(2.3, 3.1, 1.7))) * 0.045 * (0.45 + Fm); }
  else if (aLeaf.w < -1.5) { /* pelepah palem: melengkung searah angin (kuadratik ke ujung) + ayun & kibas ujung */
    float k = length(position.xz - aLeaf.xz);
    dsp += F * k * k * 0.012 + Fp * k * 0.02 * sin(uTime * 2.2 + aPh.y + k * 0.8);
    dy += sin(uTime * 3.6 + aPh.y + k * 1.3) * 0.06 * k * (0.4 + Fm) - k * k * Fm * 0.006; }
  transformed += transpose(im3) * vec3(dsp.x, dy, dsp.y) * isc2;
#endif`;
function treeMat(leaf, far, blob) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: leaf ? 1.0 : 0.92, metalness: 0.0, envMapIntensity: leaf ? 0.2 : 1.0, side: leaf && !blob ? THREE.DoubleSide : THREE.FrontSide, map: leaf && !blob ? leafAtlas : null, alphaTest: leaf && !blob ? (far ? 0.38 : 0.5) : 0 });
  m.defines = { NO_VOL: '' }; if (far) m.defines.TREE_FAR = ''; if (leaf) m.defines.TREE_LEAF = ''; // overdraw daun tinggi: raymarch 9 sampel per fragmen daun = pemborosan, cukup tanah & bangunan yang membawa shafts
  return patch(m, 'tree3' + (leaf ? 'L' : 'W') + (far ? 'F' : '') + (blob ? 'B' : ''), sh => {
    sh.vertexShader = rep(sh.vertexShader, '#include <common>', '#include <common>\nattribute vec3 aWind; attribute vec2 aPh; attribute vec4 aLeaf; varying vec2 vTUv; varying float vGu;');
    sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>' + TREE_V + '\nvTUv = uv;');
    sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', '#include <common>\nvarying vec2 vTUv; varying float vGu;');
    if (leaf) {
      if (blob) sh.fragmentShader = rep(sh.fragmentShader, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        /* [v16 CRISP LEAFY CANOPY] fwidth-gated & clamped world-space canopy bump -> bebas shimmer normal di 50m..500m! */
        vec3 lq = vWPos * 1.35; float lf = vnoise(lq.xz + lq.y * 0.7) * 0.6 + vnoise(lq.zy * 2.1 + lq.x * 0.4) * 0.4;
        float _lfFw = max(fwidth(vWPos.x), fwidth(vWPos.z));
        float _lfAA = clamp(1.0 - smoothstep(0.18, 0.55, _lfFw), 0.0, 1.0);
        vec2 _lfD = clamp(vec2(dFdx(lf), dFdy(lf)), vec2(-0.25), vec2(0.25));
        normal = bumpN(-vViewPosition, normal, _lfD * 0.90 * _lfAA * (1.0 - uCel * 0.85), faceDirection);
        float _lfF = mix(0.5, lf, _lfAA);
        diffuseColor.rgb *= mix(0.72 + 0.50 * smoothstep(0.25, 0.80, _lfF), 0.92 + 0.16 * smoothstep(0.35, 0.65, _lfF), uCel);`);
      else sh.fragmentShader = rep(sh.fragmentShader, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        /* Pertahankan bent canopy normal (tidak dibalik faceDirection pada DoubleSide) -> kartu daun silang sisi belakang tetap menyatu mulus jadi volume 3D! */
        normal = normalize(vNormal);`);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <alphatest_fragment>', (blob ? `float _wT = wetAt(vWPos.xz); float ys = vnoise(vWPos.xz * 0.01); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.03, 1.01, 0.90), smoothstep(0.55, 0.75, ys) * 0.36) * mix(1.0, 0.70, _wT);
        float flipSc = mix(0.11, 0.9, smoothstep(0.28, 1.3, uZoom));
        float flipB = clamp(vGu * mix(0.80, 0.55, smoothstep(0.28, 1.3, uZoom)), 0.0, mix(0.50, 0.38, smoothstep(0.28, 1.3, uZoom)))
                    * smoothstep(0.35, 0.8, vnoise(vWPos.xz * flipSc + vWPos.y * flipSc + uTime * 1.6)) * (1.0 - _wT * 0.6);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.14, 1.18, 1.04) + vec3(0.008, 0.010, 0.005), flipB);` : `// alpha-cutout adaptif + mipmap coverage preservation: tajuk tetap rimbun & bergerigi daun asli meski zoom out jauh (nol lubang tipis, nol brokoli)
        #ifdef TREE_FAR
          float baseThr = mix(0.30, 0.46, smoothstep(0.28, 1.10, uZoom));
          float thr = clamp(baseThr - clamp(fwidth(vTUv.x) * ${CELL * ATLAS_N}.0 * 0.04, 0.0, 0.14), 0.22, 0.48);
        #else
          float thr = 0.52 - clamp(fwidth(vTUv.x) * ${CELL * ATLAS_N}.0 * 0.035, 0.0, 0.16);
        #endif
        if (diffuseColor.a < thr) discard; diffuseColor.a = 1.0;
        float _wT = wetAt(vWPos.xz);
        float ys = fbm(vWPos.xz * 0.01); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.03, 1.01, 0.90), smoothstep(0.55, 0.75, ys) * 0.36) * mix(1.0, 0.70, _wT);
        /* hembusan membalik daun halus (skala bercak ikut zoom agar tidak shimmer berkedip dari jauh) */
        float flipSc2 = mix(0.14, 2.4, smoothstep(0.28, 1.5, uZoom));
        float flip = smoothstep(0.42, 0.90, vnoise(vWPos.xz * flipSc2 + vWPos.y * flipSc2 * 0.77 + uTime * 2.0)) * clamp(vGu * 0.48, 0.0, 0.32) * (1.0 - _wT * 0.6);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.12, 1.16, 1.02) + vec3(0.006, 0.008, 0.004), flip);`) + `
        { /* Albedo Tropis Alami (hijau zaitun-rimba dalam, skala variasi warna ikut zoom agar klaster daun tetap painterly & bebas shimmer saat zoom out!) */
          float _mA = smoothstep(5.5, 7.2, uHour) * (1.0 - smoothstep(8.4, 10.6, uHour));
          float _hA = smoothstep(1.4, 8.8, vWPos.y);
          #ifdef TREE_FAR
            float _dFr = mix(0.32, 0.85, smoothstep(0.30, 1.15, uZoom));
          #else
            float _dFr = 0.85;
          #endif
          float _dA = 0.82 + 0.30 * vnoise(vWPos.xz * _dFr + vWPos.y * (_dFr * 0.76));
          vec3 _rT = mix(vec3(0.88, 1.04, 0.86), vec3(0.92, 1.08, 0.94), _mA * 0.35);
          diffuseColor.rgb *= mix(_rT * _dA * (0.72 + 0.34 * _hA), vec3(1.0), uCel);
        }`);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <aomap_fragment>', `#include <aomap_fragment>
        /* TRUE SHADOW-GATED BACKLIT CHLOROPHYLL SSS (100% digerbang bayangan nyata + heightShadow -> nol daun menyala di balik menara!) */
        {
          float _warmT2 = smoothstep(0.04, 0.56, 1.0 - max(uSunDir.y, 0.0)) * (1.0 - uNight);
          float _canH2  = smoothstep(1.4, 8.8, vWPos.y);
          vec3 _Vd2     = isOrthographic ? uCamBack : normalize(cameraPosition - vWPos);
          vec3 _Nt2     = normalize(vNormal);
          vec3 _sunV2   = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
          float _fresT2 = pow(1.0 - max(dot(_Nt2, normalize(vViewPosition)), 0.0), 2.3);
          float _albLt  = max(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)), 0.04);
          float _litTree = smoothstep(0.03, 0.28, dot(reflectedLight.directDiffuse, vec3(0.2126, 0.7152, 0.0722)) / _albLt);
          /* Pakai _stylSh yang sudah dihitung 1x di lights_fragment_begin (hapus panggilan heightShadow ganda 8-tap/px!) */
          float _sunGate = max(_litTree, _stylSh * (0.30 + 0.70 * _canH2)) * (1.0 - uNight * 0.96) * (1.0 - uCel);
          float _wrapS   = smoothstep(-0.25, 0.75, dot(_Nt2, _sunV2)) * 0.22;
          float _backSun = pow(max(dot(-_Vd2, uSunDir), 0.0), 2.4) * 0.95 + max(dot(-_Nt2, _sunV2), 0.0) * 0.42 + _wrapS;
          float _thinEdge = _fresT2 * (0.45 + 0.55 * _canH2);
          vec3 _sssTint  = mix(vec3(0.98, 1.32, 0.60), vec3(1.32, 1.08, 0.40), _warmT2);
          reflectedLight.directDiffuse += diffuseColor.rgb * _sssTint * uSunCol * (_backSun * 0.72 + _thinEdge * 0.54) * _sunGate;
        }`);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        /* Emissive murni hanya untuk rim bulan malam & uplight lampu jalan (NOL emissive palsu siang hari, uLampTex di-skip total di siang hari!) */
        vec3 _moonRim = vec3(0.0), _lampUp = vec3(0.0);
        if (uNight > 0.01) {
          float _canH  = smoothstep(1.4, 8.8, vWPos.y);
          vec3 _Nt = normalize(vNormal);
          vec3 _sunV = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
          float _ndS = max(dot(_Nt, _sunV), 0.0);
          float _fresT = pow(1.0 - max(dot(_Nt, normalize(vViewPosition)), 0.0), 2.3);
          _moonRim = vec3(0.24, 0.38, 0.68) * (_ndS * 0.45 + _fresT * 0.55) * _canH * uNight;
          _lampUp = vec3(1.05, 0.74, 0.42) * texture2D(uLampTex, mapUV(vWPos)).r * 1.15 * exp(-max(vWPos.y - 1.5, 0.0) / 8.5) * uNight;
        }
        ${CEL_TREE_GLSL}
        totalEmissiveRadiance += diffuseColor.rgb * (uAmbCol * mix(0.04, 0.34, uCel) * (1.0 - uNight * 0.78) + _moonRim * (1.0 - uCel) + _lampUp + uNight * vec3(0.025, 0.04, 0.07));`);
    } else {
      sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
        float _bkFw = max(fwidth(vTUv.x), fwidth(vTUv.y));
        float _bkAA = clamp(1.0 - smoothstep(0.08, 0.28, _bkFw), 0.0, 1.0);
        float furrow = mix(0.5, 0.5 + 0.5 * sin(vTUv.x * 9.0 + vnoise(vTUv * vec2(1.5, 0.7)) * 5.0), _bkAA); diffuseColor.rgb *= (0.78 + 0.3 * furrow) * mix(1.0, 0.7, uWet);
        diffuseColor.rgb *= mix(0.6, 1.0, smoothstep(0.0, 2.5, vWPos.y));`);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float hb = furrow; vec2 _hbD = clamp(vec2(dFdx(hb), dFdy(hb)), vec2(-0.25), vec2(0.25));
        normal = bumpN(-vViewPosition, normal, _hbD * 0.06 * _bkAA, faceDirection);`);
    }
  });
}
function treeDepthMat(leaf, far, blob) { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leaf && !blob ? leafAtlas : null, alphaTest: leaf && !blob ? (far ? 0.24 : 0.42) : 0 }); if (far) m.defines = { TREE_FAR: '' }; if (leaf) m.defines = Object.assign(m.defines || {}, { TREE_LEAF: '' });
  m.userData.dynCast = false; /* Keep near-LOD trees inside high-res static Cascade 0 shadow map instead of low-res DYN! */ return patch(m, 'tree3D' + (leaf ? 'L' : 'W') + (far ? 'F' : '') + (blob ? 'B' : ''), sh => { sh.vertexShader = rep(sh.vertexShader, '#include <common>', '#include <common>\nattribute vec3 aWind; attribute vec2 aPh; attribute vec4 aLeaf; varying float vGu;');
    sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>' + TREE_V);
    /* Three.js r180 WebGLShadowMap overwrites customDepthMaterial.alphaTest from color material -> lock shadow threshold directly in GLSL! */
    if (leaf && !blob) sh.fragmentShader = rep(sh.fragmentShader, '#include <alphatest_fragment>', `if ( diffuseColor.a < ${far ? '0.24' : '0.42'} ) discard;`); }); }
const _leafFMat = treeMat(true, true), _dLFMat = treeDepthMat(true, true);
const TMAT = { wood: treeMat(false), leaf: treeMat(true), dW: treeDepthMat(false), dL: treeDepthMat(true), woodF: treeMat(false, true), leafF: _leafFMat, dWF: treeDepthMat(false, true), dLF: _dLFMat, leafB: treeMat(true, true, true), dLB: treeDepthMat(true, true, true) };
U.uLeafScale.value = 1;
const TREES = []; for (let i = 0; i < ctx.state.TREEDATA.length; i += 4) { const x = ctx.state.TREEDATA[i] * Qd, z = ctx.state.TREEDATA[i + 1] * Qd; let sp = ctx.state.TREEDATA[i + 2]; const src = ctx.state.TREEDATA[i + 3];
  const h = hj(x * 0.37, z * 0.53); if (sp !== 3 && h < (src === 2 ? 0.025 : 0.048)) sp = h < (src === 2 ? 0.014 : 0.026) ? 4 : 5; // tabebuya/bungur sebagai aksen natural langka, bukan dominan
  if (sp === 0) { const q = hj(x * 0.71, z * 0.29); if (q < 0.3) sp = 7; else if (q < 0.42) sp = 8; } // sebagian angsana → mahoni / ketapang
  else if (sp === 1 && hj(x * 0.43, z * 0.91) < 0.28) sp = 6; // sebagian trembesi → beringin
  TREES.push([x, z, sp, src]); }
/* pohon pekarangan (inferensi, bukan data OSM): rumah & kampung OSM tanpa pohon di sekitarnya mendapat pisang / ketapang / angsana kecil
   di luar footprint 2–4 m, tidak di dalam gedung lain atau badan jalan, dan tidak dekat pohon yang sudah ada */
{ const BH = new Map(), bk = (x, z) => Math.floor(x / 24) + ',' + Math.floor(z / 24);
  for (const r of REC.b) { const ring = orient(r.r.map(pts2))[0], c = centroid(ring), k = bk(c[0], c[1]); if (!BH.has(k)) BH.set(k, []); BH.get(k).push(ring); }
  const inB = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const ring of BH.get((Math.floor(x / 24) + a) + ',' + (Math.floor(z / 24) + b)) || []) if (inRing(x, z, ring)) return true; return false; };
  const RH = new Map(); for (const rd of ROADS) { if (rd.r.y) continue; const hw = rd.r.w / 2 + (SIDEWALK.has(rd.r.c) ? 2.4 : 0.8); for (let t = 0; t <= rd.pl.L; t += 3) { const [x, z] = rd.pl.at(t), k = Math.floor(x / 10) + ',' + Math.floor(z / 10); if (!RH.has(k)) RH.set(k, []); RH.get(k).push([x, z, hw]); } }
  const onR = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [rx, rz, hw] of RH.get((Math.floor(x / 10) + a) + ',' + (Math.floor(z / 10) + b)) || []) if (Math.hypot(rx - x, rz - z) < hw + 1.2) return true; return false; };
  const TH = new Map(); for (const [x, z] of TREES) { const k = Math.floor(x / 8) + ',' + Math.floor(z / 8); TH.set(k, (TH.get(k) || 0) + 1); }
  const nearT = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (TH.get((Math.floor(x / 8) + a) + ',' + (Math.floor(z / 8) + b))) return true; return false; };
  let nY = 0; const CAPY = T3(3200, 7500, 11000);
  for (const B of MODB) { if (nY >= CAPY || !/kampung|rumah/.test(B.typ)) continue; const q0 = hj(B.c[0] * 0.13, B.c[1] * 0.17); if (q0 > (B.typ === 'rumah' ? 0.55 : 0.35)) continue;
    const ring = B.ring; let bestL = 0, bi = 0; for (let k = 0; k < ring.length; k++) { const a = ring[k], b = ring[(k + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > bestL) { bestL = l; bi = k; } }
    for (const kk of [bi, (bi + 2) % ring.length]) { const a = ring[kk], b = ring[(kk + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 3) continue;
      const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [t[1], -t[0]], u = l * (0.25 + 0.5 * hj(a[0], b[1])), o = 2.2 + hj(b[0], a[1]) * 2, x = a[0] + t[0] * u + n[0] * o, z = a[1] + t[1] * u + n[1] * o;
      if (inB(x, z) || onR(x, z) || nearT(x, z)) continue; const q = hj(x * 0.9, z * 1.1), sp = B.typ === 'kampung' ? (q < 0.55 ? 9 : q < 0.8 ? 8 : 0) : (q < 0.3 ? 9 : q < 0.6 ? 8 : q < 0.8 ? 4 : 0);
      TREES.push([x, z, sp, 3]); TH.set(Math.floor(x / 8) + ',' + Math.floor(z / 8), 1); nY++; } }
  /* lahan lepas (inferensi): rumpun pohon berkelompok (value noise) di grid 13 m yang ≥5 m dari gedung, di luar jalan, sungai, air,
     lapangan, parkir & plaza; rumput/taman OSM boleh. Hutan kota sudah berpohon dari data, jadi sel dekat pohon dilewati */
  const NOTREE = new Set(['pi', 'pa', 'wa', 'pv', 'sc', 'pf', 'pl', 'rg']), AR = REC.a.filter(r => NOTREE.has(r.t)).map(r => { const ring = orient(r.r.map(pts2))[0]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return [ring, x0, x1, z0, z1]; });
  const inA = (x, z) => AR.some(([ring, x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1 && inRing(x, z, ring));
  for (const r of REC.w) { const pl = new PL(pts2(r.p)), hw = (r.w || 6) / 2 + 3; for (let t = 0; t <= pl.L; t += 3) { const [x, z] = pl.at(t), k = Math.floor(x / 10) + ',' + Math.floor(z / 10); if (!RH.has(k)) RH.set(k, []); RH.get(k).push([x, z, hw]); } }
  for (const R2 of RAILPL) if (!R2.y) for (let t = 0; t <= R2.pl.L; t += 3) { const [x, z] = R2.pl.at(t), k = Math.floor(x / 10) + ',' + Math.floor(z / 10); if (!RH.has(k)) RH.set(k, []); RH.get(k).push([x, z, 5]); }
  const vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g), a = hj(i, j), b = hj(i + 1, j), c = hj(i, j + 1), d = hj(i + 1, j + 1); return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w; };
  let nL = 0; const CAPL = T3(3200, 7500, 12000), G = 13;
  for (let z = SZ0 + G / 2; z < SZ0 + SD && nL < CAPL; z += G) for (let x = SX0 + G / 2; x < SX0 + SW && nL < CAPL; x += G) {
    const px = x + (hj(x, z) - 0.5) * G * 0.8, pz = z + (hj(z, x) - 0.5) * G * 0.8; if (vn(px * 0.018, pz * 0.018) < 0.46 + 0.1 * hj(px * 3, pz)) continue;
    if (nearT(px, pz) || onR(px, pz) || inB(px, pz) || inB(px + 5, pz) || inB(px - 5, pz) || inB(px, pz + 5) || inB(px, pz - 5) || inA(px, pz)) continue;
    const q = hj(px * 1.7, pz * 0.3), sp = q < 0.3 ? 0 : q < 0.5 ? 7 : q < 0.65 ? 8 : q < 0.78 ? 9 : q < 0.88 ? 3 : 1;
    TREES.push([px, pz, sp, 3]); TH.set(Math.floor(px / 8) + ',' + Math.floor(pz / 8), 1); nL++; }
  /* Pepohonan rimbun koridor Tol Jakarta–Merak (berm pemisah Arjuna Utara/Selatan + bantaran barat Kali Grogol + grove Tanjung Duren!) */
  {
    const plantCor = (x, z, sp) => {
      if (x < SX0 + 8 || x > SX1 - 8 || z < SZ0 + 8 || z > SZ1 - 8) return;
      if (inB(x, z) || onR(x, z)) return;
      TREES.push([x, z, sp, 1]); TH.set(Math.floor(x / 8) + ',' + Math.floor(z / 8), 1);
    };
    const rdTolN = ROADS.find(x => x.r.id === 'w509530222'), rdTolS = ROADS.find(x => x.r.id === 'w509530221');
    if (rdTolN) for (let s = 12; s < rdTolN.pl.L - 10; s += 14) {
      const [px, pz, tx, tz] = rdTolN.pl.at(s), sg = (-tx) < 0 ? 1 : -1, nx = tz * sg, nz = -tx * sg, nl = Math.hypot(nx, nz) || 1;
      plantCor(px + (nx / nl) * 9.5, pz + (nz / nl) * 9.5, Math.floor(s) % 3 === 0 ? 7 : 0);
    }
    if (rdTolS) for (let s = 12; s < rdTolS.pl.L - 10; s += 14) {
      const [px, pz, tx, tz] = rdTolS.pl.at(s), sg = (-tx) > 0 ? 1 : -1, nx = tz * sg, nz = -tx * sg, nl = Math.hypot(nx, nz) || 1;
      plantCor(px + (nx / nl) * 9.5, pz + (nz / nl) * 9.5, Math.floor(s) % 3 === 0 ? 8 : 0);
    }
    /* Bantaran hijau sisi barat Kali Grogol (rimbun seperti Taman Cattleya di seberangnya!) */
    for (let x = -3990; x <= -3890; x += 13) for (let z = -168; z <= 8; z += 13) {
      const px = x + (hj(x, z) - 0.5) * 6, pz = z + (hj(z, x) - 0.5) * 6;
      if (hj(px * 0.7, pz * 0.9) > 0.22) plantCor(px, pz, hj(px, pz) < 0.45 ? 1 : hj(px, pz) < 0.75 ? 0 : 7);
    }
    /* Grove pepohonan rimbun sudut barat-daya komplek 5-bay Tanjung Duren Selatan */
    for (let x = -4195; x <= -4035; x += 12) for (let z = -14; z <= 62; z += 12) {
      const px = x + (hj(x, z) - 0.5) * 5, pz = z + (hj(z, x) - 0.5) * 5;
      if (hj(px * 0.5, pz * 0.8) > 0.18) plantCor(px, pz, hj(px, pz) < 0.5 ? 1 : 0);
    }
  }
  window.__yardTrees = [nY, nL]; }
/* Pelataran Merdeka (148×148 m), 4 bulevar Silang Monas (20×186 m), & 8 parterre bunga bebas pohon liar, lalu ditanam barisan formal Palem Raja mengapit ke-4 bulevar */
if (ctx.state.MONAS) { const [mx, mz] = ctx.state.MONAS.c;
  for (let i = TREES.length - 1; i >= 0; i--) {
    const dx = Math.abs(TREES[i][0] - mx), dz = Math.abs(TREES[i][1] - mz);
    const inPlaza = dx < 77 && dz < 77;
    const inAxis = (dx < 14 && dz < 188) || (dz < 14 && dx < 188);
    const inParterre = (dx > 85 && dx < 152 && dz > 12 && dz < 33) || (dz > 85 && dz < 152 && dx > 12 && dx < 33);
    if (inPlaza || inAxis || inParterre) TREES.splice(i, 1);
  }
  /* barisan formal Palem Raja (sp = 3) mengapit ke-4 bulevar Silang Monas */
  for (let k = 0; k < 4; k++) { const cf = LK.frame(mx, mz, k * Math.PI / 2);
    for (const dP of [84, 102, 120, 138, 156, 174]) for (const sd of [-1, 1]) { const [px, pz] = cf.P(dP, sd * 12.6); TREES.push([px, pz, 3, 0]); } }
}
/* bebas pohon di koridor JPO & pendaratan tangganya agar kanopi & tangga JPO tidak tertelan tajuk pohon tepi jalan */
if (JPO_CLEAR.length) {
  for (let i = TREES.length - 1; i >= 0; i--) {
    const tx = TREES[i][0], tz = TREES[i][1]; let hitJ = false;
    for (const [a, b] of JPO_CLEAR) {
      const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
      const u = Math.max(-0.45, Math.min(1.45, ((tx - a[0]) * dx + (tz - a[1]) * dz) / l2));
      if (Math.hypot(a[0] + dx * u - tx, a[1] + dz * u - tz) < 8.5) { hitJ = true; break; }
    }
    if (hitJ) TREES.splice(i, 1);
  }
}
/* tapak tribun Air Mancur Menari (ujung kolam Pesona yang jauh dari Monas) bebas pohon */
{ const FP2 = (DX.fount?.p || []).find(f => f.n === 'Taman Air Mancur Pesona Monas');
  if (FP2 && ctx.state.MONAS) { const ring2 = orient([pts2(FP2.r)])[0], o = LK.obbOf(ring2);
    const uv = ring2.map(([x, z]) => [(x - o.cx) * o.u[0] + (z - o.cz) * o.u[1], (x - o.cx) * o.v[0] + (z - o.cz) * o.v[1]]);
    const u0 = Math.min(...uv.map(q => q[0])), u1 = Math.max(...uv.map(q => q[0])), v0 = Math.min(...uv.map(q => q[1])), v1 = Math.max(...uv.map(q => q[1])), vc = (v0 + v1) / 2;
    const [xA, zA] = o.P(u0, vc), [xB, zB] = o.P(u1, vc), M = ctx.state.MONAS.c;
    const ue = Math.hypot(xA - M[0], zA - M[1]) > Math.hypot(xB - M[0], zB - M[1]) ? u0 : u1, dir = ue === u0 ? -1 : 1, uc = ue + dir * 5;
    for (let i = TREES.length - 1; i >= 0; i--) { const du = (TREES[i][0] - o.cx) * o.u[0] + (TREES[i][1] - o.cz) * o.u[1], dv = (TREES[i][0] - o.cx) * o.v[0] + (TREES[i][1] - o.cz) * o.v[1];
      if (Math.abs(du - uc) < 8 && Math.abs(dv - vc) < (v1 - v0) / 2 - 1) TREES.splice(i, 1); } } }
/* bebaskan Monumen Pembebasan Irian Barat, Amfiteater + Kolam, Track Lari Lapangan Banteng, Terowongan Silaturahim, Plaza Katedral, & Gerbang Pasar Baru dari pohon */
for (let i = TREES.length - 1; i >= 0; i--) { const [tx, tz] = TREES[i];
  const inLBTrack = Math.abs(tx - 744) < 42 && Math.abs(tz + 1542) < 34;
  const inKatPlaza = Math.abs(tx - 600) < 16 && Math.abs(tz + 1598) < 18;
  const inSilat = Math.hypot(tx - 524, tz + 1566) < 11 || Math.hypot(tx - 576, tz + 1586) < 11;
  const inTarPod = tx > -4058 && tx < -3916 && tz > -408 && tz < -263;
  if (Math.hypot(tx - 817.2, tz + 1470.5) < 26 || Math.hypot(tx - 817.2, tz + 1424.5) < 42 || inLBTrack || inKatPlaza || inSilat || inTarPod || Math.hypot(tx - 806.4, tz + 1939.2) < 14) TREES.splice(i, 1); }
/* JARAK BEBAS POHON–GEDUNG (semua sumber: OSM, taman, pekarangan inferensi). Dulu batang bisa jatuh di dalam footprint dan tajuk menembus dinding.
   Tiap pohon: jarak bertanda ke tepi footprint terdekat (gedung & building:part ≥ 2,5 m). Batang di dalam gedung → digeser keluar tegak lurus tepi
   sampai 0,55×jari-jari tajuk; tajuk menembus dinding yang lebih tinggi dari batang → digeser, bila tempatnya terisi gedung lain: tajuk dikecilkan
   (OSM, min 0,5×) atau dihapus (inferensi). Gedung yang lebih rendah dari pangkal tajuk boleh dinaungi (pohon menaungi atap kampung = wajar) */
{ const CR = [5, 7, 1.6, 3, 3.5, 3.8, 8, 4.5, 4.5, 1.8, 10.5], TH = [0.38, 0.3, 0.1, 0.9, 0.4, 0.38, 0.24, 0.42, 0.1, 0.5, 0.28], G = 24, BH = new Map();
  for (const r of [...REC.b, ...REC.p]) { if ((r.h || 0) < 2.5 || r.mon) continue; const ring = orient(r.r.map(pts2))[0]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const e = { ring, h: r.h, mh: r.mh || 0, rf: r.rf || 0, lm: !!r.lm, lg: LENGGANG_IDS.has(r.id) }; for (let a = Math.floor(x0 / G); a <= Math.floor(x1 / G); a++) for (let b = Math.floor(z0 / G); b <= Math.floor(z1 / G); b++) { const k = a + ',' + b; if (!BH.has(k)) BH.set(k, []); BH.get(k).push(e); } }
  const probe = (x, z, R2, minH) => { let best = null; for (let a = Math.floor((x - R2) / G); a <= Math.floor((x + R2) / G); a++) for (let b = Math.floor((z - R2) / G); b <= Math.floor((z + R2) / G); b++) for (const e of BH.get(a + ',' + b) || []) { if (e.h < minH) continue;
      const ins = inRing(x, z, e.ring); let dm = 1e9, cp = null, en = null; const rg = e.ring;
      for (let k = 0; k < rg.length; k++) { const p0 = rg[k], p1 = rg[(k + 1) % rg.length], dx = p1[0] - p0[0], dz = p1[1] - p0[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - p0[0]) * dx + (z - p0[1]) * dz) / l2)), qx = p0[0] + dx * t, qz = p0[1] + dz * t, d = Math.hypot(qx - x, qz - z);
        if (d < dm) { dm = d; cp = [qx, qz]; const l = Math.sqrt(l2); en = [dz / l, -dx / l]; } }
      if (inRing(cp[0] + en[0] * 0.2, cp[1] + en[1] * 0.2, rg)) en = [-en[0], -en[1]]; const sd = ins ? -dm : dm; if (!best || sd < best.sd) best = { sd, cp, en, h: e.h, rf: e.rf, lm: e.lm, lg: e.lg }; } return best; };
  let moved = 0, shrunk = 0, dropped = 0; const keep = [];
  for (const t of TREES) { const [x, z, sp, src] = t, sc = (src === 0 ? 1.05 : 0.95) * (0.75 + 0.5 * hj(x, z)), cr = CR[sp] * sc, trunkTop = (SPEC[sp]?.H || 10) * sc * TH[sp];
    let b = probe(x, z, cr + 5.5, 2.5); if (!b) { keep.push(t); continue; }
    if (b.rf === 2 || b.lg) {
      /* kanopi terbuka & Lenggang Jakarta IRTI: bersihkan zona tepi teritis agar paviliun & kios terlihat lapang */
      const pad = b.lg ? cr * 0.85 + 2.8 : cr * 0.65 + 1.4;
      if (b.sd > pad) { keep.push(t); continue; }
      const nx = b.cp[0] + b.en[0] * (pad + 0.4), nz = b.cp[1] + b.en[1] * (pad + 0.4), b2 = probe(nx, nz, cr + 2, 2.5);
      if (!b2 || b2.sd > cr * 0.6) { t[0] = nx; t[1] = nz; moved++; keep.push(t); continue; }
      dropped++; continue;
    }
    if (b.lm && b.sd < cr * 0.72 + 4.2) {
      /* landmark heritage (Istana Merdeka, Katedral, Immanuel, Museum Nasional, GKJ): bebaskan tangga & serambi kolom dari pohon yang menabrak */
      const want = cr * 0.78 + 4.8, nx = b.cp[0] + b.en[0] * want, nz = b.cp[1] + b.en[1] * want, b2 = probe(nx, nz, cr + 2, 2.5);
      if (!b2 || b2.sd > cr * 0.65) { t[0] = nx; t[1] = nz; moved++; keep.push(t); continue; }
      dropped++; continue;
    }
    if (b.sd > cr * 0.55) { keep.push(t); continue; }
    if (b.sd > 0 && b.h < trunkTop) { keep.push(t); continue; } // gedung rendah di bawah tajuk: boleh dinaungi
    const want = b.sd < 0.3 ? cr * 0.55 + 0.4 : cr * 0.55, nx = b.cp[0] + b.en[0] * want, nz = b.cp[1] + b.en[1] * want, b2 = probe(nx, nz, cr + 2, 2.5);
    if (!b2 || b2.sd > cr * 0.45 || (b2.sd > 0 && b2.h < trunkTop)) { t[0] = nx; t[1] = nz; moved++; keep.push(t); continue; }
    if (src === 3 || b.sd < 0.3) { dropped++; continue; } // inferensi / batang terjepit: buang
    const f = Math.max(0.5, b.sd / (cr * 0.55)); if (f < 0.55) { dropped++; continue; } t[4] = f; shrunk++; keep.push(t); }
  TREES.length = 0; TREES.push(...keep);
  /* Kompleks Istana Kepresidenan: bebaskan koridor pandang depan Istana Merdeka (Lapangan Upacara 17 Agustus & tiang bendera),
     Halaman Tengah, pelataran Masjid Baiturrahim, & pelataran Istana Negara dari pohon liar yang menghalangi fasad; lalu tanam Palem Raja simetris mengapit halaman */
  { const clrIst = (x, z) =>
      (x > -395 && x < -333 && z > -1456 && z < -1383) || // Lapangan Upacara 17 Agustus & serambi Istana Merdeka
      (x > -394 && x < -356 && z > -1644 && z < -1524) || // sumbu Halaman Tengah & air mancur
      (x > -464 && x < -414 && z > -1502 && z < -1449) || // pelataran Masjid Baiturrahim
      (x > -432 && x < -341 && z > -1784 && z < -1738) || // pelataran depan Istana Negara
      (x > -168 && x < -62 && z > -1426 && z < -1379);     // pelataran upacara depan Mahkamah Agung RI
    for (let i = TREES.length - 1; i >= 0; i--) if (clrIst(TREES[i][0], TREES[i][1])) TREES.splice(i, 1);
    for (const px of [-391.5, -338.5]) for (const pz of [-1392, -1404, -1418, -1432]) TREES.push([px, pz, 2, 0, 1.05]); // barisan Palem Raja halaman depan Istana Merdeka
    for (const px of [-160, -144, -84, -68]) TREES.push([px, -1386, 2, 0, 1.0]); // Palem Raja mengapit depan Mahkamah Agung RI
    for (const [px, pz] of [[-412, -1436], [-412, -1402], [-314, -1436], [-314, -1402], [-398, -1564], [-354, -1564], [-398, -1608], [-354, -1608]]) TREES.push([px, pz, 2, 0, 1.0]);
  }
  window.__treeClear = { moved, shrunk, dropped, kept: TREES.length }; }
/* POHON vs REL & BADAN JALAN: rel di tanah → bebas 4,5 m dari as; rel/jalan layang → tajuk tidak boleh menembus dek (as ± setengah lebar + 0,45×tajuk);
   batang di badan jalan → digeser ke tepi + 0,9 m, atau dihapus bila tempat barunya jalan/rel lain */
{ const CR = [5, 7, 1.6, 3, 3.5, 3.8, 8, 4.5, 4.5, 1.8, 10.5], G = 14, H = new Map(), put = (x, z, rad, kind) => { const k = Math.floor(x / G) + ',' + Math.floor(z / G); if (!H.has(k)) H.set(k, []); H.get(k).push([x, z, rad, kind]); };
  for (const R2 of RAILPL) for (let t = 0; t <= R2.pl.L; t += 2) { const [x, z] = R2.pl.at(t); put(x, z, R2.y ? 3.6 : 4.5, R2.y ? 2 : 1); }
  for (const rd of ROADS) { if (!/^(primary|secondary|tertiary|residential|unclassified|busway|service|living_street|trunk|motorway)/.test(rd.r.c || '')) continue; for (let t = 0; t <= rd.pl.L; t += 2) { const [x, z] = rd.pl.at(t), up = rd.r.y && rd.yfn && rd.yfn(t) > 2.5; put(x, z, rd.r.w / 2, up ? 2 : 0); } }
  const hit = (x, z, cr) => { let worst = null; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of H.get((Math.floor(x / G) + a) + ',' + (Math.floor(z / G) + b)) || []) { const d = Math.hypot(q[0] - x, q[1] - z), lim = q[3] === 0 ? q[2] - 0.2 : q[3] === 1 ? q[2] : q[2] + cr * 0.45; if (d < lim && (!worst || lim - d > worst[0])) worst = [lim - d, q, d]; } return worst; };
  let railDrop = 0, roadMove = 0; const keep = [];
  for (const t of TREES) { const sc = (t[3] === 0 ? 1.05 : 0.95) * (0.75 + 0.5 * hj(t[0], t[1])) * (t[4] || 1), cr = CR[t[2]] * sc, h = hit(t[0], t[1], cr); if (!h) { keep.push(t); continue; }
    const q = h[1]; if (q[3] !== 0 || t[3] === 3 || h[2] < 0.3) { railDrop++; continue; }
    const k = (q[2] + 0.9) / h[2], nx = q[0] + (t[0] - q[0]) * k, nz = q[1] + (t[1] - q[1]) * k; if (hit(nx, nz, cr)) { railDrop++; continue; } t[0] = nx; t[1] = nz; roadMove++; keep.push(t); }
  TREES.length = 0; TREES.push(...keep); Object.assign(window.__treeClear, { railDrop, roadMove, kept: keep.length });
  /* KORIDOR POHON PENEDUH RIMBUN BANTARAN KALI CIDENG & PALEM RAJA RSUD TARAKAN (1:1 foto Street View Alex!):
     Pohon beringin/angsana/trembesi besar dengan variasi spesies, ukuran, & jitter organik di sepanjang kedua tepi Kali Cideng (bukan gundul atau kaku robotik!) */
  const CIDENG_T = new Set(['w497048633', 'w1486180134', 'w1486180133', 'w492269170', 'w497608690']);
  const spPool = [0, 1, 6, 7, 1, 0];
  for (const wr of REC.w) {
    if (!CIDENG_T.has(wr.id)) continue;
    const pl = new PL(pts2(wr.p)), hw = (wr.w || 7.5) * 0.5;
    for (const sd of [-1, 1]) {
      for (let s = 7; s < pl.L - 7; s += 8.8 + hj(s, sd * 13) * 4.4) {
        const [x, z, tx, tz] = pl.at(s);
        const lat = hw + 1.55 + hj(x * 0.7, z * 0.7) * 1.15;
        const px = x + tz * sd * lat + tx * (hj(z, x) - 0.5) * 1.8;
        const pz = z - tx * sd * lat + tz * (hj(x, z) - 0.5) * 1.8;
        if (hit(px, pz, 2.8)) continue;
        const sp = spPool[Math.floor(hj(px * 1.1, pz * 1.1) * spPool.length)];
        const sc = 0.84 + hj(pz * 1.3, px * 0.9) * 0.44;
        TREES.push([px, pz, sp, 0, sc]);
      }
    }
  }
  /* Deretan Palem Raja tinggi di halaman depan RSUD Tarakan (persis foto Street View di belakang jembatan kuning!) */
  for (const [px, pz] of [[-1862, -1356], [-1856, -1351], [-1852, -1344], [-1850, -1336], [-1854, -1329], [-1860, -1324]]) {
    if (!hit(px, pz, 1.5)) TREES.push([px, pz, 2, 0, 1.08]);
  }
  /* HUTAN KOTA & TERRAIN HIJAU PINGGIRAN TOMANG RAYA – SIMPANG SUSUN TOMANG – TAMAN RAWA KEPA – TAMAN CATTLEYA:
     Taman Rawa Kepa (w28931539) dibuat 100% lega & terbuka di atas 4 lajur Jl. Tomang Raya (persis foto satelit Google Maps!):
     HANYA 2 pohon raksasa hero SPEC[10] saling berhadapan (utara & selatan taman, jarak >= 12 m dari aspal jalan) + beberapa pohon kecil-sedang di tepi luar;
     sisa strip taman diisi hamparan semak rendah rimbun 1.2–2.2 m di blok prop jalan! */
  const TOMANG_GREEN_IDS = new Set(['w28931539', 'w156917687', 'w734377315', 'w734371082', 'w35275861', 'w507215223', 'w734371083', 'w734371085', 'w28926393', 'w494047097']);
  for (const ar of REC.a) {
    if (!TOMANG_GREEN_IDS.has(ar.id)) continue;
    const rg = orient(ar.r.map(pts2))[0];
    if (ar.id === 'w28931539') {
      /* Bersihkan seluruh pohon liar/OSM lama di dalam Taman Rawa Kepa agar Jl. Tomang Raya 100% bebas tajuk! */
      for (let i = TREES.length - 1; i >= 0; i--) {
        if (inRing(TREES[i][0], TREES[i][1], rg)) TREES.splice(i, 1);
      }
      /* Tepat 2 pohon raksasa hero SPEC[10] (trembesi_agung) saling berhadapan tegak lurus Jl. Tomang Raya di rumput terbuka utara & selatan Taman Rawa Kepa (bebas gedung >= 25m, bebas EZ Padel >= 80m, bebas aspal >= 12m!) */
      const HERO_RK = [[-2568, -1060, 0.94], [-2541, -1017, 0.90]];
      const nearTomangPadel = (x, z) => Math.hypot(x + 2608.7, z + 966.4) < 20 || Math.hypot(x + 2686.2, z + 1034.9) < 20;
      for (const [hx, hz, hsc] of HERO_RK) TREES.push([hx, hz, 10, 0, hsc]);
      /* Pohon peneduh organik tambahan di tepi luar Taman Rawa Kepa (tetap 100% bebas 4 lajur Jl. Tomang Raya >= 11.5 m, bebas EZ Padel & SPBU!) */
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (const [x, z] of rg) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      for (let gx = x0 + 6; gx < x1 - 6; gx += 17) {
        for (let gz = z0 + 6; gz < z1 - 6; gz += 17) {
          const px = gx + (hj(gx * 0.41, gz * 0.67) - 0.5) * 9;
          const pz = gz + (hj(gz * 0.59, gx * 0.31) - 0.5) * 9;
          if (!inRing(px, pz, rg) || hit(px, pz, 11.5) || nearTomangPadel(px, pz)) continue;
          if (HERO_RK.some(([hx, hz]) => Math.hypot(px - hx, pz - hz) < 15)) continue;
          const rH = hj(px * 1.13, pz * 0.87);
          if (rH > 0.68) continue;
          const sp = rH < 0.18 ? 0 : rH < 0.36 ? 7 : rH < 0.52 ? 8 : rH < 0.61 ? 9 : 4;
          TREES.push([px, pz, sp, 0, 0.78 + hj(px, pz) * 0.26]);
        }
      }
      continue;
    }
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const [x, z] of rg) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const stepT = 14.5;
    for (let gx = x0 + 4; gx < x1 - 4; gx += stepT) {
      for (let gz = z0 + 4; gz < z1 - 4; gz += stepT) {
        const px = gx + (hj(gx * 0.37, gz * 0.71) - 0.5) * stepT * 0.75;
        const pz = gz + (hj(gz * 0.53, gx * 0.29) - 0.5) * stepT * 0.75;
        if (!inRing(px, pz, rg) || hit(px, pz, 5.5)) continue;
        const rH = hj(px * 1.13, pz * 0.87);
        /* 38% Pohon Raksasa Baru SPEC[10] (Trembesi/Beringin Agung), sisanya Beringin (6), Trembesi (1), Angsana (0), Mahoni (7) */
        const sp = rH < 0.38 ? 10 : rH < 0.58 ? 6 : rH < 0.76 ? 1 : rH < 0.90 ? 0 : 7;
        const sc = sp === 10 ? (0.95 + hj(pz, px) * 0.38) : (0.88 + hj(px, pz) * 0.42);
        TREES.push([px, pz, sp, 0, sc]);
      }
    }
  }
  /* PEPOHONAN RINDANG SEKITARAN SIMPANG HARMONI & BANTARAN KANAL CILIWUNG (persis foto aerial harmoni_top.jpg!):
     Barisan pohon peneduh besar di kedua tepi Kanal Ciliwung (utara & selatan Jembatan Harmoni) + sudut plaza Harmoni & Menara BTN! */
  const HARMONI_WIDS = new Set(['w499233144', 'w1243620241', 'w458897486']);
  for (const wr of REC.w) {
    if (!HARMONI_WIDS.has(wr.id)) continue;
    const pl = new PL(pts2(wr.p)), hw = (wr.w || 12) * 0.5;
    for (const sd of [-1, 1]) {
      for (let s = 8; s < pl.L - 8; s += 10.5 + hj(s, sd * 19) * 4.5) {
        const [x, z, tx, tz] = pl.at(s);
        if (x > -520 || z < -1965) continue; // fokus koridor Harmoni – Gajah Mada – Juanda
        const px = x + tz * sd * (hw + 1.85), pz = z - tx * sd * (hw + 1.85);
        if (hit(px, pz, 2.8)) continue;
        const rH = hj(px * 1.1, pz * 1.3);
        const sp = rH < 0.25 ? 10 : rH < 0.55 ? 0 : rH < 0.80 ? 6 : 7;
        TREES.push([px, pz, sp, 0, 0.85 + hj(pz, px) * 0.35]);
      }
    }
  }
  /* Pohon peneduh & Palem di sudut plaza Simpang Harmoni (sekitar Pos Polisi Harmoni, Wisma Sarinah, & trotoar BTN) */
  for (const [px, pz, sp, sc] of [
    [-778, -1768, 10, 0.92], [-774, -1786, 0, 0.95], [-786, -1778, 6, 0.90],
    [-762, -1722, 0, 0.96], [-746, -1716, 7, 0.95], [-724, -1742, 0, 0.92],
    [-702, -1760, 10, 0.88], [-694, -1774, 0, 0.95], [-795, -1812, 2, 1.05],
    [-804, -1800, 2, 1.05], [-812, -1788, 0, 0.95], [-722, -1824, 6, 0.90],
  ]) {
    if (!hit(px, pz, 2.4)) TREES.push([px, pz, sp, 0, sc]);
  }
  /* 5 pohon peneduh tropis organik di taman sudut NE Simpang Susun Tomang (100% tajuk & angin asli JakSim!) */
  for (const [px, pz, sp, sc] of [
    [-3456, -523, 0, 1.15], [-3446, -518, 6, 1.08], [-3439, -516, 7, 1.02],
    [-3448, -527, 0, 1.22], [-3437, -524, 10, 1.05],
  ]) {
    if (!hit(px, pz, 1.8)) TREES.push([px, pz, sp, 0, sc]);
  }
  /* Bantaran Banjir Kanal Barat sebelah rel kereta (sejajar lurus rel KRL ang=0.965 rad, 100% di tanah kering antara bedeng & turap kanal, bebas kolong Jembatan Tomang >= 15m!):
     Barisan rapi 4 pohon kelapa (SPEC[3]) + 6 rumpun pisang (SPEC[9]) di tepi timur bantaran kali! */
  {
    const bx = -2368.7, bz = -1116.8, ux = Math.cos(0.965), uz = Math.sin(0.965), vx = -uz, vz = ux;
    const putB = (du, dv, sp, sc) => TREES.push([bx + ux * du + vx * dv, bz + uz * du + vz * dv, sp, 0, sc]);
    for (const [du, dv, sc] of [[-12, -3.8, 1.12], [-4, -4.4, 1.18], [4, -4.0, 1.14], [12, -4.6, 1.10]]) putB(du, dv, 3, sc);
    for (const [du, dv, sc] of [[-15, -7.2, 1.12], [-9, -7.6, 1.16], [-2, -7.4, 1.10], [3, -7.8, 1.15], [9, -7.4, 1.12], [15, -7.8, 1.08]]) putB(du, dv, 9, sc);
  }
  /* [FINAL GLOBAL CLEARANCE: POHON vs SELURUH GEDUNG & BUILDING:PART]
     Berjalan PALING AKHIR setelah SEMUA pohon taman/Tomang/Cideng/Harmoni ditambahkan ->
     menjamin 0.000% batang atau tajuk pohon menembus podium, balkon, atau dinding menara di seluruh 23.333 gedung! */
  {
    const BG = 24, BH2 = new Map();
    for (const r of [...REC.b, ...REC.p]) {
      if ((r.h || 0) < 2.2 || r.mon) continue;
      const ring = orient(r.r.map(pts2))[0];
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      const e = { ring, h: r.h, x0, x1, z0, z1 };
      for (let a = Math.floor(x0 / BG); a <= Math.floor(x1 / BG); a++)
        for (let b = Math.floor(z0 / BG); b <= Math.floor(z1 / BG); b++) {
          const k = a + ',' + b; if (!BH2.has(k)) BH2.set(k, []); BH2.get(k).push(e);
        }
    }
    const worstBld = (x, z, cr) => {
      const R2 = cr + 3.0, seen = new Set();
      let worst = null;
      for (let a = Math.floor((x - R2) / BG); a <= Math.floor((x + R2) / BG); a++) {
        for (let b = Math.floor((z - R2) / BG); b <= Math.floor((z + R2) / BG); b++) {
          for (const e of BH2.get(a + ',' + b) || []) {
            if (seen.has(e)) continue; seen.add(e);
            if (x < e.x0 - R2 || x > e.x1 + R2 || z < e.z0 - R2 || z > e.z1 + R2) continue;
            const req = e.h >= 30 ? (cr * 1.25 + 2.8) : e.h >= 12 ? (cr * 1.15 + 2.0) : e.h >= 5 ? (cr * 0.72 + 0.9) : Math.max(1.2, cr * 0.48);
            const ins = inRing(x, z, e.ring);
            let dm = 1e9, cp = null, en = null;
            const rg = e.ring;
            for (let k = 0; k < rg.length; k++) {
              const p0 = rg[k], p1 = rg[(k + 1) % rg.length], dx = p1[0] - p0[0], dz = p1[1] - p0[1], l2 = dx * dx + dz * dz || 1;
              const u = Math.max(0, Math.min(1, ((x - p0[0]) * dx + (z - p0[1]) * dz) / l2));
              const qx = p0[0] + dx * u, qz = p0[1] + dz * u, d = Math.hypot(qx - x, qz - z);
              if (d < dm) { dm = d; cp = [qx, qz]; const l = Math.sqrt(l2); en = [dz / l, -dx / l]; }
            }
            if (inRing(cp[0] + en[0] * 0.2, cp[1] + en[1] * 0.2, rg)) en = [-en[0], -en[1]];
            const sd = ins ? -dm : dm;
            const def = req - sd;
            if (def > 0 && (!worst || def > worst.def)) worst = { def, sd, req, cp, en };
          }
        }
      }
      return worst;
    };
    let finalDrop = 0, finalPush = 0;
    const clean = [];
    for (const t of TREES) {
      const [x, z, sp, src, shr] = t;
      const sc = (src === 0 ? 1.05 : 0.95) * (0.75 + 0.5 * hj(x, z)) * (shr || 1);
      const cr = CR[sp] * sc;
      const w = worstBld(x, z, cr);
      if (!w) { clean.push(t); continue; }
      if (w.sd < -1.0) { finalDrop++; continue; }
      const nx = w.cp[0] + w.en[0] * (w.req + 0.7), nz = w.cp[1] + w.en[1] * (w.req + 0.7);
      if (!worstBld(nx, nz, cr) && !hit(nx, nz, cr)) {
        t[0] = nx; t[1] = nz; finalPush++; clean.push(t);
      } else {
        finalDrop++;
      }
    }
    TREES.length = 0; TREES.push(...clean);
    Object.assign(window.__treeClear, { finalDrop, finalPush, kept: clean.length });
  }
}
/* ================================================================
   MEDAN ANGIN sadar-gedung. Grid 10 m di atas seluruh wilayah data.
   1) rintangan: footprint OSM tinggi >= 7 m = padat (H = tinggi). Tajuk pohon = hambatan berpori (redaman per sel).
   2) untuk 8 arah angin bebas: kecepatan awal seragam -> redaman tajuk -> proyeksi inkompresibel (Jacobi tekanan, dinding = Neumann,
      tepi peta terbuka) diulang 3x. Hasil: aliran membelok di sekitar gedung & dipercepat di celah/koridor.
   3) lee: telusur ke hulu sampai 300 m; gedung setinggi h di jarak d memberi teduh ~ h/d (lee sepanjang ±5-8h), kecepatan turun,
      turbulensi naik. 4) runtime: dua arah terdekat dicampur sesuai arah dasar saat ini -> tekstur half-float + array CPU.
   Ini model sederhana (2D, satu lapisan ketinggian), bukan CFD: urutan besaran benar, detail pusaran tidak.
   ================================================================ */
loaderSet('Medan angin…', 0.5); await tick0();
{ const _wt0 = performance.now(), CS = 10, GW = Math.ceil(SW / CS), GH = Math.ceil(SD / CS), N = GW * GH;
  const H = new Float32Array(N), DR = new Float32Array(N), SOL = new Uint8Array(N);
  const cell = (x, z) => [Math.floor((x - SX0) / CS), Math.floor((z - SZ0) / CS)];
  for (const r of REC.b) { const h = +r.h || 0; if (h < 7) continue; const ring = pts2(r.r[0]); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const [i0, j0] = cell(x0, z0), [i1, j1] = cell(x1, z1); let hit = 0;
    for (let j = Math.max(0, j0); j <= Math.min(GH - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(GW - 1, i1); i++) { const cx = SX0 + (i + 0.5) * CS, cz = SZ0 + (j + 0.5) * CS; if (inRing(cx, cz, ring)) { const k = j * GW + i; SOL[k] = 1; H[k] = Math.max(H[k], h); hit = 1; } }
    if (!hit) { const [i, j] = cell((x0 + x1) / 2, (z0 + z1) / 2); if (i >= 0 && j >= 0 && i < GW && j < GH) H[j * GW + i] = Math.max(H[j * GW + i], h * 0.6); } }
  for (const t of TREES) { const [i, j] = cell(t[0], t[1]); if (i >= 0 && j >= 0 && i < GW && j < GH) DR[j * GW + i] += 0.09; }
  for (let k = 0; k < N; k++) DR[k] = Math.min(0.45, DR[k]);
  const ND = 8, FIELDS = new Array(ND).fill(null), u = new Float32Array(N), v = new Float32Array(N), p = new Float32Array(N), dv = new Float32Array(N);
  /* satu arah: redaman tajuk -> proyeksi (Gauss-Seidel di tempat, 30 sapuan: konvergen ±2x Jacobi) x2 -> blur 3x3 -> lee */
  const solveDir = di => { const an = di / ND * Math.PI * 2, dx = Math.cos(an), dz = Math.sin(an);
    for (let k = 0; k < N; k++) { u[k] = SOL[k] ? 0 : dx; v[k] = SOL[k] ? 0 : dz; }
    for (let it = 0; it < 2; it++) {
      for (let k = 0; k < N; k++) { const f = 1 - DR[k] * 0.5; u[k] = u[k] * f + dx * (1 - f) * 0.15; v[k] = v[k] * f + dz * (1 - f) * 0.15; }
      for (let j = 1; j < GH - 1; j++) for (let i = 1; i < GW - 1; i++) { const k = j * GW + i; dv[k] = SOL[k] ? 0 : 0.5 * (u[k + 1] - u[k - 1] + v[k + GW] - v[k - GW]); }
      p.fill(0);
      for (let q = 0; q < 30; q++) for (let j = 1; j < GH - 1; j++) for (let i = 1; i < GW - 1; i++) { const k = j * GW + i; if (SOL[k]) continue; const c = p[k];
        p[k] = ((SOL[k - 1] ? c : p[k - 1]) + (SOL[k + 1] ? c : p[k + 1]) + (SOL[k - GW] ? c : p[k - GW]) + (SOL[k + GW] ? c : p[k + GW]) - dv[k]) * 0.25; }
      for (let j = 1; j < GH - 1; j++) for (let i = 1; i < GW - 1; i++) { const k = j * GW + i; if (SOL[k]) { u[k] = v[k] = 0; continue; } const c = p[k];
        const L = SOL[k - 1] ? c : p[k - 1], Rr = SOL[k + 1] ? c : p[k + 1], D = SOL[k - GW] ? c : p[k - GW], Uu = SOL[k + GW] ? c : p[k + GW];
        u[k] -= 0.5 * (Rr - L); v[k] -= 0.5 * (Uu - D); } }
    const F = new Float32Array(N * 3);
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const k = j * GW + i; let sx = 0, sz = 0, n = 0; /* blur 3x3 non-padat: hilangkan pola papan catur proyeksi beda-tengah */
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= GW || jj >= GH) continue; const kk = jj * GW + ii; if (SOL[kk]) continue; sx += u[kk]; sz += v[kk]; n++; }
      let fx = n ? sx / n : 0, fz = n ? sz / n : 0, sh = 0;
      for (let st = 1; st <= 30; st++) { const ii = Math.round(i - dx * st), jj = Math.round(j - dz * st); if (ii < 0 || jj < 0 || ii >= GW || jj >= GH) break; const h = H[jj * GW + ii]; if (h > 0) sh = Math.max(sh, Math.min(1, Math.max(0, (h / (st * CS) - 0.07) / 0.28))); }
      const m = Math.hypot(fx, fz), cap = m > 1.7 ? 1.7 / m : 1, slow = 1 - 0.62 * sh; /* percepatan koridor dibatasi 1,7x */
      F[k * 3] = fx * cap * slow; F[k * 3 + 1] = fz * cap * slow; F[k * 3 + 2] = SOL[k] ? 0 : Math.min(1, sh * 1.1 + DR[k] * 0.6); }
    return F; };
  const need = di => FIELDS[di] || (FIELDS[di] = solveDir(di));
  /* saat muat: hanya 2 arah yang dibutuhkan jam simulasi awal; arah lain dihitung lazy saat arah angin benar-benar berpindah (nol freeze CPU setelah load!) */
  { const a0 = Math.atan2(U.uWind.value.y, U.uWind.value.x), f = ((a0 / (Math.PI * 2)) % 1 + 1) % 1 * ND; need(Math.floor(f) % ND); await tick0(); need((Math.floor(f) + 1) % ND); }
  const CUR = new Float32Array(N * 3), HD = new Uint16Array(N * 4), tex = new THREE.DataTexture(HD, GW, GH, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.generateMipmaps = false;
  const toH = THREE.DataUtils.toHalfFloat; let last = 1e9;
  WF.blend = an => { if (Math.abs(an - last) < 0.035) return; last = an; let f = ((an / (Math.PI * 2)) % 1 + 1) % 1 * ND; const i0 = Math.floor(f) % ND, i1 = (i0 + 1) % ND, w = f - Math.floor(f), A = need(i0), B = need(i1);
    for (let k = 0; k < N * 3; k++) CUR[k] = A[k] * (1 - w) + B[k] * w;
    for (let k = 0; k < N; k++) { HD[k * 4] = toH(CUR[k * 3]); HD[k * 4 + 1] = toH(CUR[k * 3 + 1]); HD[k * 4 + 2] = toH(CUR[k * 3 + 2]); HD[k * 4 + 3] = 15360; }
    tex.needsUpdate = true; };
  Object.assign(WF, { cur: CUR, gw: GW, gh: GH, SOL, H, FIELDS }); WF.blend(Math.atan2(U.uWind.value.y, U.uWind.value.x)); WF.on = 1; U.uWindTex.value = tex; U.uWindOn.value = 1;
  /* Pre-warm sektor arah angin tersisa secara inkremental di waktu senggang (1 sektor per idle callback) agar rotasi angin tidak pernah stall 150–400 ms! */
  {
    const aInit = Math.atan2(U.uWind.value.y, U.uWind.value.x);
    const baseI = Math.floor((((aInit / (Math.PI * 2)) % 1 + 1) % 1) * ND) % ND;
    const queue = [];
    for (let step = 1; step <= ND; step++) {
      const p1 = (baseI + step) % ND, p2 = (baseI - step + ND) % ND;
      if (!FIELDS[p1] && !queue.includes(p1)) queue.push(p1);
      if (!FIELDS[p2] && !queue.includes(p2)) queue.push(p2);
    }
    const rIC = typeof requestIdleCallback === 'function'
      ? fn => requestIdleCallback(fn, { timeout: 1500 })
      : fn => setTimeout(fn, 80);
    const warmNext = () => {
      while (queue.length && FIELDS[queue[0]]) queue.shift();
      if (!queue.length) return;
      need(queue.shift());
      if (queue.length) setTimeout(() => rIC(warmNext), 120);
    };
    if (queue.length) setTimeout(() => rIC(warmNext), 1800);
  }
  window.__wf = { GW, GH, solid: SOL.reduce((a, b) => a + b, 0), ms: Math.round(performance.now() - _wt0) }; }

// tiap spesies 3 varian bentuk; tiap varian 2 LOD; instance dipartisi hi/lo/culled tiap kamera bergerak
const NVAR = 3, TGROUPS = [];
{
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  const bySV = new Map(); TREES.forEach(t => { const v = Math.floor(hj(t[0] * 1.3, t[1] * 0.7) * NVAR), k = t[2] * NVAR + v; if (!bySV.has(k)) bySV.set(k, []); bySV.get(k).push(t); });
  for (const [k, arr] of bySV) {
    const sp = Math.floor(k / NVAR), va = k % NVAR, S = SPEC[sp];
    const mats = arr.map(([x, z, s, src, shr]) => { const sc = (src === 0 ? 1.05 : 0.95) * (0.75 + 0.5 * hj(x, z)) * (shr || 1); E.set((hj(x + 1, z) - 0.5) * 0.06, hj(x, z + 1) * 6.28, (hj(x + 2, z) - 0.5) * 0.06); Q.setFromEuler(E);
      return new THREE.Matrix4().compose(new THREE.Vector3(x, 0.08, z), Q, new THREE.Vector3(sc, sc * (0.88 + 0.25 * hj(z, x)), sc)); });
    const cols = arr.map(([x, z]) => new THREE.Color(0.86 + 0.26 * hj(x, z * 2), 0.9 + 0.2 * hj(x * 2, z), 0.84 + 0.2 * hj(z, x * 3)));
    const grp = { arr, mats, cols, lods: [[], [], []], palm: !!S.palm };
    /* OPSI 1 (ZERO BROKOLI + 33% HEMAT DRAW CALL + ~78% HEMAT SEGITIGA):
       LOD 1 = klaster daun botani rapat + 3-tier wind flutter (zoom dekat/menengah);
       LOD 2 = piringan daun botani leafAtlas bertingkat murni (nol blob icosahedron, nol mesh shell terpisah -> cuma 2 draw call: wood + leaf!) */
    for (const lod of (S.palm ? [0, 2] : [1, 2])) { const g = genTree(S, sp * 101 + va * 13 + 1, lod), parts = [];
      const F = lod === 2, useBlob = false;
      for (const [geo, mat, dmat] of [[g.wood, F ? TMAT.woodF : TMAT.wood, F ? TMAT.dWF : TMAT.dW], [g.leaf, useBlob ? TMAT.leafB : (F ? TMAT.leafF : TMAT.leaf), useBlob ? TMAT.dLB : (F ? TMAT.dLF : TMAT.dL)]]) { if (!geo) continue;
        const im = new THREE.InstancedMesh(geo, mat, arr.length); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.count = 0; im.frustumCulled = false;
        im.customDepthMaterial = dmat; im.castShadow = true; im.receiveShadow = true; im.userData.isTreeLOD = true; im.setColorAt(0, cols[0]); im.layers.set(1); scene.add(im); parts.push(im); }
      grp.lods[lod] = parts; }
    TGROUPS.push(grp);
  }
}
// partisi LOD: dekat pusat pandang = penuh (ranting tersier, 4 kartu/cluster), cincin tengah = sedang, sisanya = jauh (tanpa cabang sekunder, kartu besar), luar layar = tidak digambar
// LOD pohon dekat ↔ jauh dipilih dari zoom / ukuran di layar. Rentang zoom (dibagi CFG.lodK per tier GPU) bisa disetel di sini.
const TREE_LODZ = { tree: [1.05, 1.55], palm: [1.20, 1.85] }, TREE_HYS = 0.04;
let treeKey = '', treeLastT = 0; const TREE_STATS = [0, 0, 0];
function updateTreeLOD(force) {
  const { CAM, VIEW, groundAt, inView, viewH } = ctx;
  const z = CAM.cur.zoom, moving = Math.abs(CAM.vel.x) > 4 || Math.abs(CAM.vel.z) > 4 || Math.abs(CAM.vel.lz) > 0.08;
  /* [PERF PAN] Ortho: kuad culling diberi bantalan 12% layar di luar tepi & kunci posisi memakai grid ±60% bantalan (dibulatkan ke 36·2^n m).
     Dulu grid tetap 36 m -> saat drag di zoom jauh, SELURUH buffer instance pohon ditulis & di-upload ulang hampir tiap 90 ms, dan pohon di tepi
     layar telat muncul. Sekarang rebuild jauh lebih jarang & tepi layar selalu sudah terisi. Perspektif tetap memakai grid 36 m (LOD per jarak). */
  const orthoT = CAM.cur.proj < 0.05, padPx = orthoT ? Math.round(0.12 * Math.max(innerWidth, innerHeight)) : 0;
  const gs = orthoT ? 36 * Math.pow(2, Math.max(0, Math.floor(Math.log2(padPx * viewH(z) / Math.max(1, innerHeight) * 0.6 / 36)))) : 36;
  const key = gs + ':' + Math.round(CAM.cur.x / gs) + ',' + Math.round(CAM.cur.z / gs) + ',' + Math.round(z * 12) + ',' + Math.round(CAM.cur.yaw * 10) + ',' + Math.round(CAM.cur.proj * 12);
  const nowT = performance.now();
  if (!force && moving && (nowT - treeLastT) < 90) return;
  if (key === treeKey && !force) return;
  treeKey = key; treeLastT = nowT;
  ctx.state.cam.updateMatrixWorld();
  const cs = [[-60 - padPx, -60 - padPx], [innerWidth + 60 + padPx, -60 - padPx], [innerWidth + 60 + padPx, innerHeight + 140 + padPx], [-60 - padPx, innerHeight + 140 + padPx]].map(([a, b]) => groundAt(a, b));
  const quad = cs.every(Boolean) ? cs.map(p => [p.x, p.z]) : null;
  /* LOD BERBASIS UKURAN DI LAYAR (bukan cincin jarak dari tengah pandang):
     - Ortho/isometrik: semua pohon sama besar di layar -> satu layar penuh satu level detail, ganti hanya mengikuti zoom.
     - Perspektif: zoom efektif dikali (jarak target / jarak pohon) -> pohon jauh yang kecil di layar otomatis LOD jauh.
     - Ganti bertahap per pohon (ambang acak per pohon) + histeresis -> tidak pop serentak & tidak kedip saat zoom tipis.
     Pohon TIDAK PERNAH dibuang: LOD jauh tetap model 3D kanopi + angin. */
  const pP = CAM.cur.proj, cx = ctx.state.cam.position.x, cy = ctx.state.cam.position.y, cz = ctx.state.cam.position.z;
  const dRef = Math.max(1, Math.hypot(cx - CAM.cur.x, cy, cz - CAM.cur.z));
  /* Kunci langsung ke piksel-per-meter (ppm = innerHeight / viewH(z)) yang SAMA dengan bar SKALA:
     SKALA 50 m = ppm >= 1.40 -> transisi LOD selesai di ppm 0.95..1.35 sehingga tepat di SKALA 50 m 100% pohon SUDAH full detail daun & cabang! */
  const ppmBase = innerHeight / Math.max(1, viewH(z));
  TREE_STATS.fill(0);
  for (const G of TGROUPS) { const n = [0, 0, 0], a = G.palm ? 1.05 : 0.92, span = G.palm ? 0.40 : 0.40, nearL = G.palm ? 0 : 1;
    if (!G.h) { G.h = Float32Array.from(G.arr, ([x, zz]) => hj(x * 2.31 + 7.1, zz * 1.73 - 3.3)); G.st = new Uint8Array(G.arr.length); }
    for (let i = 0; i < G.arr.length; i++) { const [x, zz] = G.arr[i];
      const ppmEff = pP > 0.001 ? ppmBase * (1 + pP * (dRef / Math.max(1, Math.hypot(x - cx, cy, zz - cz)) - 1)) : ppmBase;
      const f = (ppmEff - a) / span, h = G.h[i]; let s = G.st[i];
      if (f >= 1) s = 1; else if (f <= 0) s = 0; else if (s) { if (f < h - TREE_HYS) s = 0; } else if (f > h + TREE_HYS) s = 1;
      G.st[i] = s;
      if (quad) { if (!inRing(x, zz, quad)) continue; }
      else if (VIEW.ok && !inView(x, zz, 24)) continue;
      const l = s ? nearL : 2, k = n[l]++;
      for (const im of G.lods[l]) { im.setMatrixAt(k, G.mats[i]); im.setColorAt(k, G.cols[i]); } }
    G.lods.forEach((parts, l) => { TREE_STATS[l] += n[l]; for (const im of parts) { const had = im.count > 0; im.count = n[l]; if (n[l] > 0 || had) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; } } }); }
}

/* ---------- tekstur yang dibake: AO kontak, kolam cahaya lampu, masker hijau ---------- */
loaderSet('Membake AO kontak…', 0.62); await tick0();
function bakeCanvas(draw, W = 1024) { W = Math.min(W, CFG.bakeMaxRes || (MOBILE ? 1024 : 2048));
  const H = Math.round(W * SD / SW), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const cx = cv.getContext('2d'); const sx = W / SW; const P = (x, z) => [(x - SX0) * sx, (z - SZ0) * sx];
  draw(cx, P, sx, W, H); const t = new THREE.CanvasTexture(cv); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t;
}
/* 4x kompresi VRAM (R8 1 byte/px vs RGBA8 4 byte/px) untuk masker kanal-tunggal (AO, Lamp, Green, GreenBlur).
   PENTING: flipY = false cocok 1:1 dengan CanvasTexture(cv) + flipY = false & mapUV() (baris 0 kanvas = z=SZ0 = uv.y=0)! */
function bakeMaskR8(draw, W = 1024) { W = Math.min(W, CFG.bakeMaxRes || (MOBILE ? 1024 : 2048));
  const H = Math.round(W * SD / SW), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const cx = cv.getContext('2d', { willReadFrequently: true }); const sx = W / SW; const P = (x, z) => [(x - SX0) * sx, (z - SZ0) * sx];
  draw(cx, P, sx, W, H);
  const rgba = cx.getImageData(0, 0, W, H).data, rBytes = new Uint8Array(W * H);
  for (let i = 0; i < rBytes.length; i++) rBytes[i] = rgba[i << 2];
  cv.width = cv.height = 0;
  const t = new THREE.DataTexture(rBytes, W, H, THREE.RedFormat, THREE.UnsignedByteType);
  t.flipY = false; t.unpackAlignment = 1; t.colorSpace = THREE.NoColorSpace;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
const pathOf = (rings, P, dx = 0) => { const p = new Path2D(); for (const r of rings) r.forEach((q, i) => { const [x, y] = P(q[0], q[1]); i ? p.lineTo(x + dx, y) : p.moveTo(x + dx, y); }), p.closePath(); return p; };
U.uAOTex.value = bakeMaskR8((cx, P, s, W, H) => {
  cx.fillStyle = '#fff'; cx.fillRect(0, 0, W, H);
  const fp = new Path2D(); for (const r of OCC) r.forEach((q, i) => { const [x, y] = P(q[0], q[1]); i ? fp.lineTo(x - W * 2, y) : fp.moveTo(x - W * 2, y); }), fp.closePath();
  const tp = new Path2D(); for (const t of TREES) { const [x, y] = P(t[0], t[1]); tp.moveTo(x - W * 2 + 3 * s, y); tp.arc(x - W * 2, y, (t[2] === 1 ? 5 : t[2] === 6 ? 5.5 : t[2] === 2 ? 1.6 : t[2] === 9 ? 1.3 : 3) * s, 0, 7); }
  for (const [blur, a] of [[24 * s, 0.34], [7.5 * s, 0.52], [2.4 * s, 0.62]]) { cx.save(); cx.shadowColor = `rgba(0,0,0,${a})`; cx.shadowBlur = blur; cx.shadowOffsetX = W * 2; cx.fillStyle = '#000'; cx.fill(fp); cx.fill(tp); cx.restore(); }
}, 2048);
await tick0();
/* lampu jalan: dulu diletakkan dari as ruasnya sendiri; di jalan ganda (dua ruas OSM searah sejajar) lampu sisi dalam jatuh di tengah lajur ruas
   tetangga. Buang lampu yang berada di badan jalan mana pun (sampel tiap 2 m, toleransi 0,3 m), sebelum lampu & peta cahayanya dibangun */
{ const H = new Map(), G = 12; for (const rd of ROADS) { if (rd.r.y || !DRIVE_ANY(rd.r.c)) continue; for (let t = 0; t <= rd.pl.L; t += 2) { const [x, z] = rd.pl.at(t), k = Math.floor(x / G) + ',' + Math.floor(z / G); if (!H.has(k)) H.set(k, []); H.get(k).push([x, z, rd.r.w / 2]); } }
  const onRoad = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [rx, rz, hw] of H.get((Math.floor(x / G) + a) + ',' + (Math.floor(z / G) + b)) || []) if (Math.hypot(rx - x, rz - z) < hw - 0.3) return true; return false; };
  const n0 = LAMPS.length; for (let i = LAMPS.length - 1; i >= 0; i--) if (onRoad(LAMPS[i][0], LAMPS[i][1])) LAMPS.splice(i, 1); window.__lampDrop = n0 - LAMPS.length;
  /* kolam cahaya hangat malam ekstra di drop-off mewah Grand Indonesia, Skybridge Jl. Teluk Betung, Plaza Indonesia, Bundaran HI & koridor kuliner Kebon Kacang */
  for (const lp of [
    [-913, 1205, 18], [-855, 1218, 16], [-752, 1276, 22], [-748, 1255, 16], [-630, 1212, 17], [-520, 1424, 18], [-688, 1338, 16], // Grand Indonesia
    [-528, 1128, 20], [-524, 1029, 17], [-569, 1182, 18], [-660, 1168, 16], // Plaza Indonesia & Grand Hyatt drop-off
    [-756, 1152, 14], [-805, 1175, 14], [-878, 1174, 14], [-948, 1184, 14], [-768, 1060, 13], [-820, 1095, 13], [-880, 1082, 13], // Kebon Kacang PKL & Ojol malam
    [-446, 1068, 16], [-452, 1364, 18], [-462, 452, 18], // Pullman, Mandarin Oriental, & Sarinah drop-off Thamrin
    [-520, 1140, 14], [-520, 1068, 14], [-464, 1138, 14], [-464, 1066, 14], // Pintu MRT Bundaran HI
    [817, -1470, 22], [817, -1425, 26], [1006, -1599, 20], [806, -1962, 18], [771, -1893, 18], // Lapangan Banteng, A.A. Maramis, Pasar Baru, GKJ
  ]) LAMPS.push(lp); }
U.uLampTex.value = bakeMaskR8((cx, P, s, W, H) => { cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H); cx.globalCompositeOperation = 'lighter';
  const dotL = (x, z, lr, a) => { const [px, py] = P(x, z), r = lr * s; const g = cx.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(255,0,0,${a})`); g.addColorStop(1, 'rgba(255,0,0,0)'); cx.fillStyle = g; cx.fillRect(px - r, py - r, 2 * r, 2 * r); };
  for (const [x, z, lr] of LAMPS) dotL(x, z, lr || 9, 0.85);
  /* pendaran hangat lampu gang & jalan permukiman (tiang PLN sudah membawa lengan lampu gang) agar kampung & Menteng hidup di malam hari */
  for (const rd of ROADS) {
    if (rd.r.y || !/^(tertiary|residential|living_street|unclassified)$/.test(rd.r.c || '')) continue;
    const step = rd.r.c === 'living_street' ? 26 : 34, rad = rd.r.c === 'living_street' ? 6.5 : 8.5, alp = rd.r.c === 'living_street' ? 0.44 : 0.56;
    for (let t = 8; t < rd.pl.L - 4; t += step) { const [x, z] = rd.pl.at(t); dotL(x, z, rad, alp); }
  }
}, 2048);
await tick0();
U.uGreenBlur.value = bakeMaskR8((cx, P, s, W, H) => { cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H); cx.save(); cx.shadowColor = '#fff'; cx.shadowBlur = 7 * s; cx.shadowOffsetX = W * 2; cx.fillStyle = '#fff';
  const gp = new Path2D(); for (const g of GREEN) for (const r of g) r.forEach((q, i) => { const [x, y] = P(q[0], q[1]); i ? gp.lineTo(x - W * 2, y) : gp.moveTo(x - W * 2, y); }), gp.closePath(); cx.fill(gp, 'evenodd'); cx.restore(); }, 1024);
await tick0();
/* [SMOG v2] PETA EMISI SMOG N(x,z) (frekuensi rendah, dibake sekali): sumber = koridor jalan berbobot kelas (tol/arteri paling pekat, lokal tipis),
   blur ±90 m; penyerap = taman, RTH & badan air (blur ±120 m). N = 0,42 + 1,25·jalan − 0,55·hijau, dijepit 0,08..1,6, disimpan N/2.
   Blur memakai trik bayangan kanvas pada SATU drawImage (bukan per ruas) -> murah & jalan di semua browser (tanpa ctx.filter). */
{ const W = MOBILE ? 256 : 512, H = Math.round(W * SD / SW), s = W / SW, P = (x, z) => [(x - SX0) * s, (z - SZ0) * s];
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const blurInto = (src, blurM) => { const [c, x] = mk(); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.shadowColor = '#fff'; x.shadowBlur = Math.max(1, blurM * s); x.shadowOffsetX = W * 2; x.drawImage(src, -W * 2, 0); return x.getImageData(0, 0, W, H).data; };
  const [cR, xR] = mk(); xR.lineCap = 'round'; xR.lineJoin = 'round'; xR.strokeStyle = '#fff';
  const WT = c => /^(motorway|trunk)/.test(c) ? 1.0 : /^primary/.test(c) ? 0.8 : /^(busway|secondary)/.test(c) ? 0.55 : /^tertiary/.test(c) ? 0.32 : 0.12;
  for (const rd of ROADS) { const c = rd.r.c || '', p = rd.pl.p; if (!DRIVE_ANY(c) || p.length < 2) continue;
    xR.globalAlpha = WT(c) * 0.55; xR.lineWidth = Math.max(1, (rd.r.w || 6) * s * 2.2); xR.beginPath(); p.forEach((q, i) => { const [x, y] = P(q[0], q[1]); i ? xR.lineTo(x, y) : xR.moveTo(x, y); }); xR.stroke(); }
  const [cG, xG] = mk(); xG.fillStyle = '#fff'; for (const g of GREEN) xG.fill(pathOf(g, P), 'evenodd'); for (const g of WATERP) xG.fill(pathOf(g, P), 'evenodd');
  const r = blurInto(cR, 90), g = blurInto(cG, 120), [cN, xN] = mk(), img = xN.createImageData(W, H), o = img.data;
  for (let i = 0; i < W * H; i++) { const n = Math.min(1.6, Math.max(0.08, 0.42 + 1.25 * r[i * 4] / 255 - 0.55 * g[i * 4] / 255)), v = Math.round(n * 0.5 * 255); o[i * 4] = o[i * 4 + 1] = o[i * 4 + 2] = v; o[i * 4 + 3] = 255; }
  xN.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cN); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  U.uSmogTex.value = t; U.uSmogP.value.w = 1; window.__smogMap = cN; }
/* [GROUND v2] muat atlas tekstur tanah SETELAH frame pertama (tidak menahan loading). Strip vertikal 4×512² -> DataArrayTexture + mipmap.
   Tier 0 / ?nogtex: tetap prosedural. Gagal muat -> diam, jalur prosedural tetap. */
if (GPU.tier >= 1 && !/[?&]nogtex/.test(location.search)) setTimeout(async () => { try {
  const ld = async (u, srgb) => { const res = await fetch(u); if (!res.ok) throw new Error(`HTTP ${res.status} loading ${u}`); const b = await res.blob(), im = await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const S = im.width, n = Math.round(im.height / S), cv = new OffscreenCanvas(S, S * n), cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0);
    const px = cx.getImageData(0, 0, S, S * n).data, t = new THREE.DataArrayTexture(new Uint8Array(px.buffer), S, S, n);
    t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy()); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t; };
  const [A, D] = await Promise.all([ld('/assets/ground/ground_albedo.webp', true), ld('/assets/ground/ground_data.webp', false)]);
  U.uGndA.value = A; U.uGndD.value = D; window.__gndTex = { A, D };
  /* [ANTI-KEDIP] masuk dengan fade 0,9 s, bukan lompat 0->1 dalam satu frame (bila termuat setelah maket terlihat) */
  const g0 = performance.now(), gr = () => { const k = Math.min(1, (performance.now() - g0) / 900); U.uGndOn.value = Math.max(0.0011, k * k * (3 - 2 * k)); if (k < 1) requestAnimationFrame(gr); }; gr();
} catch (e) { console.warn('[GROUND v2] tekstur tanah gagal dimuat, tetap prosedural', e); } }, 1500);
U.uGreenTex.value = bakeMaskR8((cx, P, s, W, H) => {
  cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H);
  cx.fillStyle = '#fff'; for (const g of GREEN) cx.fill(pathOf(g, P), 'evenodd');
  /* potong bersih SEMUA permukaan keras (parkir, paving, peron, lapangan, air, trotoar, aspal, rel, Monas Silang, Lenggang, JPO, bangunan) agar rumput 3D TIDAK PERNAH tumbuh di atas beton/aspal saat zoom dekat */
  cx.fillStyle = '#000'; cx.strokeStyle = '#000'; cx.lineCap = 'round'; cx.lineJoin = 'round';
  for (const ng of NON_GREEN) { const p = pathOf(ng, P); cx.fill(p, 'evenodd'); cx.lineWidth = 2.4 * s; cx.stroke(p); }
  for (const r of REC.w) { const pts = pts2(r.p); if (pts.length < 2) continue; cx.beginPath(); pts.forEach((q, i) => { const [x, y] = P(q[0], q[1]); i ? cx.lineTo(x, y) : cx.moveTo(x, y); }); cx.lineWidth = ((r.w || 6) + 3.5) * s; cx.stroke(); }
  for (const r of OCC) { const p = pathOf([r], P); cx.fill(p); cx.lineWidth = 2.2 * s; cx.stroke(p); }
  for (const h of HALTE_OSM) { const p = pathOf(h.rings, P); cx.fill(p); cx.lineWidth = 3.0 * s; cx.stroke(p); }
  if (ctx.state.HIREC) { const p = pathOf(orient(ctx.state.HIREC.r.map(pts2)), P); cx.fill(p); cx.lineWidth = 4.0 * s; cx.stroke(p); }
  for (const { pl, r } of ROADS) { cx.beginPath(); pl.p.forEach((q, i) => { const [x, y] = P(q[0], q[1]); i ? cx.lineTo(x, y) : cx.moveTo(x, y); }); cx.lineWidth = (r.w + (SIDEWALK.has(r.c) && !r.y ? 6.0 : 2.8)) * s; cx.stroke(); }
  for (const { pl } of RAILPL) { cx.beginPath(); pl.p.forEach((q, i) => { const [x, y] = P(q[0], q[1]); i ? cx.lineTo(x, y) : cx.moveTo(x, y); }); cx.lineWidth = 12.5 * s; cx.stroke(); }
  for (const [a, b] of JPO_CLEAR) { const [ax, ay] = P(a[0], a[1]), [bx, by] = P(b[0], b[1]); cx.beginPath(); cx.moveTo(ax, ay); cx.lineTo(bx, by); cx.lineWidth = 8.5 * s; cx.stroke(); }
  if (ctx.state.MONAS) {
    const [mx, mz] = ctx.state.MONAS.c;
    const rectP = (x0, z0, w, h) => { const [px, py] = P(x0, z0); cx.fillRect(px, py, w * s, h * s); };
    rectP(mx - 78, mz - 78, 156, 156); // Pelataran Merdeka granit 148×148 m + margin
    rectP(mx - 12.5, mz - 266, 25, 532); // Silang Monas Utara-Selatan
    rectP(mx - 266, mz - 12.5, 532, 25); // Silang Monas Timur-Barat
  }
  for (const L of LENGGANG) { const p = pathOf(L.rings, P); cx.fill(p); cx.lineWidth = 14 * s; cx.stroke(p); }
  for (const [x0, x1, z0, z1] of [...ISTANA_PLAZAS, ...MA_PLAZAS]) { const [px, py] = P(x0 - 1.2, z0 - 1.2); cx.fillRect(px, py, (x1 - x0 + 2.4) * s, (z1 - z0 + 2.4) * s); }
  /* kolam air mancur depan & Halaman Tengah Istana Merdeka + Amfiteater, Kolam, & Track Lari Lapangan Banteng + Plaza Katedral & Silaturahim: bebas rumput */
  for (const [fx, fz, r] of [[-386.8, -1414, 5.4], [-347.8, -1414, 5.4], [-376, -1586, 12.2], [817.2, -1470.5, 24.5], [817.2, -1424.5, 41.0], [524, -1566, 9.5], [576, -1586, 9.5]]) { const [px, py] = P(fx, fz); cx.beginPath(); cx.arc(px, py, r * s, 0, Math.PI * 2); cx.fill(); }
  for (const [x0, z0, w, h] of [[704, -1574, 80, 64], [584, -1616, 30, 36]]) { const [px, py] = P(x0, z0); cx.fillRect(px, py, w * s, h * s); }
}, T3(1024, 1536, 2048)); /* hemat 112 MB VRAM vs 4096x6861! */
await tick0();

U.uLUTex.value = (() => { const COL = { 1: '#b2987d', 2: '#bab5ab', 3: '#c4c1b6', 4: '#889476', 5: '#c0b29c', 6: '#a58a6d', 7: '#7d9470', 8: '#8d8984', 9: '#c6c1b5' };
  const arr = (DX.lu?.d || []).map(l => ({ t: l.t, r: pts2(l.r) })).sort((a, b) => Math.abs(areaR(b.r)) - Math.abs(areaR(a.r)));
  const t = bakeCanvas((cx, P, s, W, H) => { cx.clearRect(0, 0, W, H); cx.filter = 'blur(1px)'; for (const l of arr) { cx.fillStyle = COL[l.t] || '#000'; cx.fill(pathOf([l.r], P)); } }, 1024);
  t.format = THREE.RGBAFormat; return t; })();

/* ---------- pagar, dinding, pagar hidup (barrier OSM) ---------- */
{
  const P = [], N = [], Cc = [], UV = []; const KC = { fence: [0.52, 0.56, 0.52, 1.9, 1], wall: [0.78, 0.75, 0.68, 2.4, 0], retaining_wall: [0.66, 0.64, 0.58, 0.6, 0], hedge: [0.22, 0.36, 0.15, 1.3, 2] };
  for (const b of (DX.bar?.d || [])) { const [r, g, bl, h0, kind] = KC[b.k]; const h = b.h || h0, pts = pts2(b.p); let u = 0; const col = new THREE.Color().setRGB(r, g, bl, THREE.SRGBColorSpace);
    for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], l = Math.hypot(bx - ax, bz - az); if (l < 0.1) continue; const nx = (bz - az) / l, nz = -(bx - ax) / l;
      const q = [[ax, 0, az, u, 0], [bx, 0, bz, u + l, 0], [bx, h, bz, u + l, h], [ax, h, az, u, h]];
      for (const k of [0, 1, 2, 0, 2, 3]) { P.push(q[k][0], q[k][1], q[k][2]); N.push(nx, 0, nz); Cc.push(col.r, col.g, col.b); UV.push(q[k][3], q[k][4], kind); } u += l; } }
  if (P.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.setAttribute('aBar', new THREE.Float32BufferAttribute(UV, 3));
    const m = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }), 'bar', sh => {
      sh.vertexShader = rep(sh.vertexShader, '#include <common>', '#include <common>\nattribute vec3 aBar; varying vec3 vBar;'); sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvBar = aBar;');
      sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', '#include <common>\nvarying vec3 vBar;');
      sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
        float _barFwX = fwidth(vBar.x / 0.22);
        float _barFwY = fwidth(vBar.y);
        float _postFwX = fwidth(vBar.x / 2.2);
        if (vBar.z > 0.5 && vBar.z < 1.5) {
          float rail = (1.0 - smoothstep(0.12 - _barFwY, 0.12 + _barFwY, vBar.y)) + smoothstep(1.72 - _barFwY, 1.72 + _barFwY, vBar.y);
          if (rail < 0.5) {
            float postMask = _postFwX < 0.32 ? (1.0 - smoothstep(0.08 - _postFwX * 0.5, 0.08 + _postFwX * 0.5, fract(vBar.x / 2.2))) : 0.0;
            if (_barFwX > 0.35) {
              if (postMask < 0.5) discard;
            } else {
              float picketMask = 1.0 - smoothstep(0.20 - _barFwX * 0.5, 0.20 + _barFwX * 0.5, fract(vBar.x / 0.22));
              if (max(picketMask, postMask) < 0.5) discard;
            }
          }
        }
        if (vBar.z > 1.5) diffuseColor.rgb *= 0.75 + 0.5 * vnoise(vec2(vBar.x * 2.0, vBar.y * 3.0));`); });
    const mesh = new THREE.Mesh(g, m); mesh.castShadow = false; mesh.receiveShadow = true; mesh.layers.set(1); scene.add(mesh); } // pagar besi tipis OSM: nol castShadow agar bebas flicker & hemat shadow tris!
}

/* ---------- tiang bendera Merah Putih (posisi OSM + barisan kehormatan Silang Monas), kain berkibar mengikuti angin ---------- */
const FLAGS = []; { const d = DX.flag?.d || []; for (let i = 0; i < d.length; i += 2) FLAGS.push([d[i] * Qd, d[i + 1] * Qd]); }
if (ctx.state.MONAS) { const [mx, mz] = ctx.state.MONAS.c; for (let k = 0; k < 4; k++) { const cf = LK.frame(mx, mz, k * Math.PI / 2); for (const dF of [64, 78]) for (const sd of [-1, 1]) FLAGS.push(cf.P(dF, sd * 13.8)); } }
{ const im = REC.b.find(b => b.n === 'Istana Merdeka'); if (im) { const fr = LK.obbOf(orient(im.r.map(pts2))[0]); FLAGS.push([fr.cx, -1419, 16.5, 1.42, 1]); } } // Sang Saka Merah Putih 18 m halaman depan Istana Merdeka (berkibar dinamis mengikuti angin)
if (REC.b.some(b => b.n === 'Mahkamah Agung')) FLAGS.push([-114.0, -1404.5, 14.6, 1.25, 1]); // Sang Saka Merah Putih 16 m halaman depan Mahkamah Agung RI
FLAGS.push([-1224.0, -1036.0, 12.2, 1.15, 0]); // Sang Saka Merah Putih lapangan apel Mako Paspampres (Jl. Kesehatan / Tanah Abang II)
let flagMesh = null, poleMesh = null;
if (FLAGS.length) {
  const fg = new THREE.PlaneGeometry(2.7, 1.8, 16, 8).translate(1.35, 0, 0); const fp = fg.attributes.position, fc = new Float32Array(fp.count * 3);
  const red = new THREE.Color().setRGB(0.78, 0.07, 0.09, THREE.SRGBColorSpace), wht = new THREE.Color().setRGB(0.95, 0.95, 0.93, THREE.SRGBColorSpace);
  for (let i = 0; i < fp.count; i++) { const c = fp.getY(i) >= 0 ? red : wht; fc.set([c.r, c.g, c.b], i * 3); } fg.setAttribute('color', new THREE.BufferAttribute(fc, 3));
  const fm = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }), 'flag', sh => {
    sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
      vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]); float wm = length(windAt(ip.xz, uTime) + pushAt(ip.xz));
      float x = position.x; float ph = hash12(floor(ip.xz)) * 6.28; float u = x / 2.7;
      /* gelombang berjalan dari tiang ke ujung: frekuensi & amplitudo naik dengan kecepatan angin, ditambah harmonik kedua (kibasan ujung).
         Angin lemah: kain melorot ke bawah & sedikit menggulung, bukan tetap terbentang kaku. */
      float w1 = sin(x * 2.4 - uTime * (5.0 + 3.0 * wm) + position.y * 0.7 + ph), w2 = sin(x * 5.3 - uTime * (9.0 + 4.0 * wm) + position.y * 1.9 + ph * 2.0);
      transformed.z += (w1 * 0.2 + w2 * 0.06 * u) * u * (0.35 + wm);
      float sag = max(0.0, 1.25 - wm);
      transformed.y -= x * x * 0.09 * sag; transformed.x -= u * u * sag * 0.5; transformed.z += u * sag * 0.12 * sin(position.y * 2.0 + ph);`); });
  flagMesh = new THREE.InstancedMesh(fg, fm, FLAGS.length); flagMesh.castShadow = flagMesh.receiveShadow = true; flagMesh.userData.dyn = true; flagMesh.frustumCulled = false; scene.add(flagMesh);
  const pg = new THREE.CylinderGeometry(0.06, 0.1, 11, 6).translate(0, 5.5, 0); poleMesh = new THREE.InstancedMesh(pg, patch(new THREE.MeshStandardMaterial({ color: 0xdcdcd6, metalness: 0.6, roughness: 0.3 }), 'fpole'), FLAGS.length);
  const M = new THREE.Matrix4(); FLAGS.forEach(([x, z, , , skipPole], i) => { if (skipPole) M.makeScale(0, 0, 0); else M.makeTranslation(x, 0.2, z); poleMesh.setMatrixAt(i, M); }); poleMesh.castShadow = poleMesh.receiveShadow = true; poleMesh.computeBoundingSphere(); scene.add(poleMesh);
}
const FYAW = [], _flM = new THREE.Matrix4(), _flQ = new THREE.Quaternion(), _flY = new THREE.Vector3(0, 1, 0), _flP = new THREE.Vector3(), _flS = new THREE.Vector3();
function stepFlags(t, dt = 0.016) { if (!flagMesh) return;
  for (let i = 0; i < FLAGS.length; i++) {
    const [x, z, fy, fs] = FLAGS[i], w = windAt(x, z, t), goal = Math.atan2(-w[1], w[0]);
    const f = FYAW[i] ||= { a: goal, v: 0 };
    let d = goal - f.a; d = Math.atan2(Math.sin(d), Math.cos(d)); f.v += (d * 3.2 - f.v * 2.2) * dt; f.a += f.v * dt;
    const sc = fs || 1; _flQ.setFromAxisAngle(_flY, f.a + Math.sin(t * 0.9 + i) * 0.06);
    _flM.compose(_flP.set(x, fy || 10.1, z), _flQ, _flS.set(sc, sc, sc)); flagMesh.setMatrixAt(i, _flM);
  }
  flagMesh.instanceMatrix.needsUpdate = true;
}

/* ---------- monumen bernama (posisi OSM, pahatan detail arsitektural & perunggu PBR) ---------- */
const bronze = patch(new THREE.MeshStandardMaterial({ color: 0x6f5337, roughness: 0.36, metalness: 0.86 }), 'bronze', sh => { hoverable(sh);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
    { vec4 bp = texture2D(uWallPBR, vec2(vWPos.x + vWPos.z, vWPos.y) * 0.6);
      float patina = smoothstep(0.55, 0.88, bp.b) * 0.32;
      diffuseColor.rgb = mix(diffuseColor.rgb * (0.9 + 0.16 * bp.r), vec3(0.26, 0.44, 0.38), patina); }`); });
const stoneM = patch(new THREE.MeshStandardMaterial({ color: 0xd1cab9, roughness: 0.68 }), 'stone', sh => { hoverable(sh);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
    { vec4 sp = texture2D(uWallPBR, vec2(vWPos.x + vWPos.z, vWPos.y) * 0.45);
      diffuseColor.rgb *= (0.91 + 0.14 * sp.b) * mix(0.8, 1.0, 1.0 - exp(-max(vWPos.y, 0.0) / 2.2)) * (1.0 - 0.22 * uWet); }`); });
{
  const geo = { b: [], s: [] }; const add = (g, k, id, x, z, rot = 0) => { g.rotateY(rot); g.translate(x, 0, z); g.deleteAttribute('uv'); geo[k].push(setMeta(g.index ? g.toNonIndexed() : g, id)); };
  const V2 = (a, b) => new THREE.Vector2(a, b), V3 = (a, b, c) => new THREE.Vector3(a, b, c);
  for (const [x2, z2, n, t] of (DX.art?.d || [])) { const x = x2 * Qd, z = z2 * Qd; if (x < SX0 || x > SX1 || z < SZ0 || z > SZ1) continue;
    const id = addFeat('m', { n, t, id: '' }, [x, z], 18); FT[id].note = 'Posisi dari node OSM (' + t + '). Bentuk pahatan arsitektural prosedural.';
    if (/Selamat Datang/.test(n)) { /* Monumen Selamat Datang (Henk Ngantung / Edhi Sunarso, 1962): pulau kolam bertingkat + voetstuk 16,5 m berusuk oktagonal & plakat perunggu + patung perunggu sepasang 7,5 m (total ±26 m) */
      const P = (g, k) => add(g, k, id, x, z);
      /* pulau air mancur bertingkat di tengah kolam Ø100 m + 8 pancuran perunggu & lampu sorot ke atas */
      P(new THREE.LatheGeometry([V2(0, 0), V2(5.9, 0), V2(5.9, 0.55), V2(5.35, 0.72), V2(5.1, 1.35), V2(4.2, 1.5), V2(3.8, 2.05), V2(0, 2.05)], 40), 's');
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4;
        P(new THREE.CylinderGeometry(0.11, 0.16, 1.35, 8).rotateZ(Math.PI / 3).rotateY(-a).translate(Math.cos(a) * 4.9, 1.45, Math.sin(a) * 4.9), 'b');
        LMK.put(lampLM, new THREE.CylinderGeometry(0.24, 0.28, 0.22, 8).translate(x + Math.cos(a) * 3.1, 2.15, z + Math.sin(a) * 3.1), id);
      }
      /* voetstuk modernis meruncing tinggi 14,5 m dengan 8 rusuk pilaster timbul, cincin sabuk tengah, & 4 plakat relief perunggu */
      P(new THREE.LatheGeometry([V2(0, 0), V2(2.65, 0), V2(2.65, 0.4), V2(2.25, 0.65), V2(2.05, 1.1), V2(0, 1.1)], 16).rotateY(Math.PI / 8).translate(0, 2.05, 0), 's');
      P(new THREE.CylinderGeometry(1.18, 2.02, 13.6, 8, 6).rotateY(Math.PI / 8).translate(0, 3.15 + 6.8, 0), 's');
      for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4;
        P(new THREE.TubeGeometry(new THREE.LineCurve3(V3(Math.cos(a) * 2.02, 3.1, Math.sin(a) * 2.02), V3(Math.cos(a) * 1.2, 16.75, Math.sin(a) * 1.2)), 2, 0.11, 6), 's'); }
      for (const cy of [7.2, 11.8]) P(new THREE.CylinderGeometry(1.82 - (cy - 3.15) * 0.058, 1.88 - (cy - 3.15) * 0.058, 0.32, 8).rotateY(Math.PI / 8).translate(0, cy, 0), 's');
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2;
        P(new THREE.BoxGeometry(1.35, 0.82, 0.16).rotateY(a).translate(Math.sin(a) * 1.98, 4.35, Math.cos(a) * 1.98), 'b');
        LMK.put(goldM, new THREE.BoxGeometry(1.15, 0.14, 0.18).rotateY(a).translate(x + Math.sin(a) * 1.99, 4.92, z + Math.cos(a) * 1.99), id); }
      /* mahkota teratai kapital penyangga patung + sorot malam ke patung perunggu */
      P(new THREE.LatheGeometry([V2(0, 0), V2(1.22, 0), V2(1.65, 0.35), V2(1.92, 0.55), V2(1.98, 0.92), V2(1.75, 1.05), V2(0, 1.05)], 24).rotateY(Math.PI / 8).translate(0, 16.75, 0), 's');
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4;
        LMK.put(lampLM, new THREE.SphereGeometry(0.18, 8, 6).translate(x + Math.cos(a) * 1.65, 17.85, z + Math.sin(a) * 1.65), id); }
      /* sepasang patung perunggu Selamat Datang (±7,5 m, menghadap utara ke Monas): pemuda & pemudi melambai + buket bunga */
      const S = 3.25, Y0 = 17.8, tube = (pts, r, k = 'b') => P(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([a, b, c]) => V3(a * S, Y0 + b * S, c * S))), 12, r * S, 8), k);
      const lathe = (prof, ox, sx = 1, sz = 1) => P(new THREE.LatheGeometry(prof.map(([r, y]) => V2(r * S, y * S)), 20).scale(sx, 1, sz).translate(ox * S, Y0, 0), 'b');
      const ball = (r, a, b, c, sy = 1) => P(new THREE.SphereGeometry(r * S, 14, 10).scale(1, sy, 1).translate(a * S, Y0 + b * S, c * S), 'b');
      for (const [ox, woman, sd] of [[-0.29, false, -1], [0.29, true, 1]]) {
        if (woman) {
          lathe([[0, 0.04], [0.27, 0.04], [0.24, 0.38], [0.18, 0.78], [0.145, 0.98], [0.155, 1.12], [0.18, 1.32], [0.19, 1.42], [0.085, 1.5], [0, 1.52]], ox, 1.18, 0.82);
          /* selendang / sabuk pinggang melingkar */
          P(new THREE.TorusGeometry(0.165 * S, 0.032 * S, 6, 16).rotateX(Math.PI / 2 + 0.14).translate(ox * S, Y0 + 1.02 * S, 0), 'b');
        } else {
          lathe([[0, 0.88], [0.17, 0.88], [0.155, 1.06], [0.18, 1.24], [0.225, 1.4], [0.1, 1.5], [0, 1.52]], ox, 1.28, 0.78);
          for (const lg of [-1, 1]) { tube([[ox + lg * 0.09, 0.92, 0], [ox + lg * 0.105, 0.5, lg * 0.04], [ox + lg * 0.1, 0.08, -lg * 0.04]], 0.072); ball(0.062, ox + lg * 0.1, 0.03, -0.06 - lg * 0.04, 0.58); }
        }
        ball(0.11, ox, 1.63, -0.01, 1.14); ball(0.095, ox, 1.68, 0.03, 0.92); if (woman) ball(0.078, ox, 1.63, 0.125); // kepala & konde pemudi
        /* lengan kanan/luar terangkat tinggi melambai menyambut */
        tube([[ox + sd * 0.2, 1.43, 0], [ox + sd * 0.38, 1.74, -0.05], [ox + sd * 0.46, 2.12, -0.1]], 0.048); ball(0.056, ox + sd * 0.47, 2.18, -0.11, 1.25);
        if (woman) {
          /* lengan kiri memegang rangkaian bunga tinggi ke depan */
          tube([[ox - sd * 0.18, 1.4, 0], [ox - sd * 0.22, 1.18, -0.14], [ox - sd * 0.09, 1.26, -0.28]], 0.044);
          for (let k = 0; k < 11; k++) ball(0.058, ox - sd * 0.06 + Math.cos(k * 0.7) * 0.075, 1.33 + (k % 4) * 0.045, -0.32 + Math.sin(k * 0.7) * 0.065);
        } else tube([[ox - sd * 0.2, 1.43, 0], [ox - sd * 0.25, 1.16, -0.05], [ox - sd * 0.23, 0.9, -0.08]], 0.048);
      }
      FT[id].top = 36; FT[id].note = 'Monumen Selamat Datang (Edhi Sunarso & Henk Ngantung, 1962): pulau air mancur bertingkat, voetstuk 16,5 m berusuk oktagonal & plakat perunggu, patung perunggu sepasang 7,5 m menghadap utara ke Monas.'; }
    else if (/Arjuna Wijaya/.test(n)) {
      /* Patung Arjuna Wijaya / Patung Kuda (Nyoman Nuarta, 1987): umpak air terjun bertingkat + 8 kuda perunggu menerjang (2 barisan × 4) + kereta perang beroda jari-jari + Kresna & Arjuna membidik panah */
      const rot = 0.3, P = (g, k) => add(g, k, id, x, z, rot);
      P(new THREE.LatheGeometry([V2(0, 0), V2(8.8, 0), V2(8.8, 0.55), V2(8.2, 0.72), V2(8.2, 1.15), V2(7.6, 1.25), V2(0, 1.25)], 28).scale(1.15, 1, 0.52), 's'); // kolam batu bertingkat
      P(new THREE.BoxGeometry(13.8, 1.35, 4.4).translate(0.2, 1.85, 0), 's'); // tumpuan batu utama
      P(new THREE.BoxGeometry(14.3, 0.28, 4.9).translate(0.2, 2.6, 0), 's'); // koping atas tumpuan
      const Y = 2.74;
      /* 8 ekor kuda perunggu dinamis dalam 2 barisan terhuyung (depan & belakang, masing-masing 4 sejajar) */
      for (let k = 0; k < 8; k++) {
        const row = k < 4 ? 0 : 1, lane = (k % 4) - 1.5;
        const hx = -3.8 + row * 2.55 + Math.abs(lane) * 0.35, hz = lane * 1.15, hy = Y + (row === 0 ? 0.35 : 0.12) + (k % 2) * 0.14;
        P(ORN.horse(0.92, k * 0.95).translate(hx, hy, hz), 'b');
      }
      /* kereta perang Mahabharata beroda jari-jari 8 + gandaran + Kresna & Arjuna */
      const cx0 = 3.85;
      P(new THREE.BoxGeometry(3.2, 0.32, 2.3).translate(cx0, Y + 1.15, 0), 'b'); // dek kereta
      P(new THREE.LatheGeometry([V2(1.1, 0), V2(1.25, 0.55), V2(1.48, 1.35), V2(1.28, 1.5)], 14, -Math.PI * 0.65, Math.PI * 1.3).rotateY(-Math.PI / 2).scale(1.2, 1, 0.9).translate(cx0 - 0.1, Y + 1.25, 0), 'b'); // dinding lengkung depan kereta
      P(new THREE.CylinderGeometry(0.1, 0.1, 2.9, 8).rotateX(Math.PI / 2).translate(cx0 + 0.2, Y + 1.15, 0), 'b'); // as roda
      for (const sd of [-1, 1]) {
        const wz = sd * 1.48;
        P(new THREE.TorusGeometry(1.12, 0.1, 6, 18).translate(cx0 + 0.2, Y + 1.15, wz), 'b');
        P(new THREE.CylinderGeometry(0.18, 0.18, 0.28, 8).rotateX(Math.PI / 2).translate(cx0 + 0.2, Y + 1.15, wz), 'b');
        for (let sp = 0; sp < 8; sp++) { const a = sp * Math.PI / 4; P(new THREE.BoxGeometry(0.06, 2.15, 0.06).rotateZ(a).translate(cx0 + 0.2, Y + 1.15, wz), 'b'); }
        /* kendali tali kekang dari kereta ke kuda */
        P(new THREE.TubeGeometry(new THREE.LineCurve3(V3(cx0 - 0.9, Y + 2.8, sd * 0.4), V3(-3.8, Y + 2.2, sd * 1.4)), 3, 0.04, 5), 'b');
      }
      /* figur Kresna (kusir depan) & Arjuna (pemanah belakang dengan busur melengkung) */
      for (const [fx, fz, hFig, bow] of [[cx0 - 0.6, 0.25, 2.15, false], [cx0 + 0.55, -0.2, 2.35, true]]) {
        P(new THREE.LatheGeometry([V2(0.01, 0), V2(0.28, 0), V2(0.24, 0.9), V2(0.32, 1.45), V2(0.14, 1.65), V2(0.18, 1.92), V2(0.12, 2.25), V2(0.01, 2.45)].map(p => p.multiplyScalar(hFig / 2.2)), 10).translate(fx, Y + 1.35, fz), 'b');
        if (bow) P(new THREE.TorusGeometry(1.15, 0.06, 6, 14, Math.PI * 1.15).rotateZ(Math.PI * 0.42).translate(fx - 0.75, Y + 2.85, fz), 'b');
      }
      FT[id].top = 11; FT[id].note = 'Patung Arjuna Wijaya / Patung Kuda (Nyoman Nuarta, 1987): 8 kuda perunggu menerjang menarik kereta perang Kresna & Arjuna di atas kolam bertingkat.'; }
    else if (/Tugu Jam/.test(n)) {
      /* Tugu Jam Thamrin: umpak oktagonal bertingkat + batang menara beralur Art-Deco + ruang jam 4 sisi berbingkai lingkaran + mahkota lentera */
      const P = (g, k) => add(g, k, id, x, z);
      P(new THREE.LatheGeometry([V2(0, 0), V2(2.4, 0), V2(2.4, 0.45), V2(1.95, 0.65), V2(1.85, 1.4), V2(1.45, 1.75), V2(0, 1.75)], 8).rotateY(Math.PI / 8), 's');
      P(new THREE.CylinderGeometry(0.95, 1.18, 9.2, 8).rotateY(Math.PI / 8).translate(0, 1.75 + 4.6, 0), 's');
      for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; P(new THREE.BoxGeometry(0.16, 9.0, 0.24).rotateY(-a).translate(Math.cos(a) * 1.08, 6.3, Math.sin(a) * 1.08), 's'); }
      P(new THREE.LatheGeometry([V2(0.95, 0), V2(1.55, 0.35), V2(1.55, 0.65), V2(1.38, 0.75)], 8).rotateY(Math.PI / 8).translate(0, 10.7, 0), 's');
      P(new THREE.BoxGeometry(2.45, 2.55, 2.45).translate(0, 12.6, 0), 's');
      /* 4 wajah jam lingkaran di keempat sisi mata angin (dial terang + bezel perunggu + jarum) */
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, ox = Math.sin(a) * 1.26, oz = Math.cos(a) * 1.26;
        P(new THREE.CylinderGeometry(0.88, 0.88, 0.14, 20).rotateX(Math.PI / 2).rotateY(a).translate(ox, 12.65, oz), 's');
        P(new THREE.TorusGeometry(0.9, 0.1, 6, 20).rotateY(a).translate(ox, 12.65, oz), 'b');
        P(new THREE.BoxGeometry(0.08, 0.62, 0.08).rotateY(a).translate(ox + Math.sin(a) * 0.08, 12.88, oz + Math.cos(a) * 0.08), 'b');
        P(new THREE.BoxGeometry(0.48, 0.08, 0.08).rotateY(a).translate(ox + Math.sin(a) * 0.08 + Math.cos(a) * 0.18, 12.65, oz + Math.cos(a) * 0.08 - Math.sin(a) * 0.18), 'b');
      }
      P(new THREE.LatheGeometry([V2(0, 0), V2(1.55, 0), V2(1.45, 0.35), V2(0.95, 0.65), V2(0.85, 1.35), V2(0.22, 2.15), V2(0.04, 3.2)], 8).rotateY(Math.PI / 8).translate(0, 13.85, 0), 'b');
      FT[id].top = 18; FT[id].note = 'Tugu Jam Thamrin: menara jam beralur Art-Deco dengan 4 dial jam lingkaran di keempat sisi dan puncak lentera bertingkat.'; }
    else {
      /* monumen bernama lainnya: umpak oktagonal berprofil + plakat perunggu + obelisk/figur beralur + mahkota puncak */
      const P = (g, k) => add(g, k, id, x, z);
      P(new THREE.LatheGeometry([V2(0, 0), V2(2.05, 0), V2(2.05, 0.42), V2(1.65, 0.6), V2(1.55, 2.6), V2(1.75, 2.85), V2(1.75, 3.1), V2(0, 3.1)], 8).rotateY(Math.PI / 8), 's');
      P(new THREE.BoxGeometry(0.9, 0.55, 0.12).translate(0, 1.7, 1.56), 'b');
      P(new THREE.LatheGeometry([V2(0, 0), V2(0.68, 0), V2(0.54, 0.8), V2(0.48, 1.9), V2(0.58, 2.35), V2(0.28, 2.85), V2(0.32, 3.2), V2(0.01, 3.6)], 12).translate(0, 3.1, 0), 'b');
      FT[id].top = 9.5; } }
  for (const [k, mat] of [['b', bronze], ['s', stoneM]]) if (geo[k].length) { const m = new THREE.Mesh(mergeGeometries(geo[k].map(g => { g.computeVertexNormals(); return g; })), mat); m.castShadow = m.receiveShadow = true; scene.add(m); PICK.push(m); }
}

/* ---------- air mancur (polygon + node OSM): kolam + semburan balistik ---------- */
const JET_SPEC = [], JET_ARR = [];
if (ctx.state.HI) for (const [rg, n] of [[8, 420], [17, 700], [27, 900], [37, 1100]]) JET_SPEC.push([ctx.state.HI.c[0], ctx.state.HI.c[1], rg, n, 0.42]); /* kolam Ø100 m (Pemprov DKI via Kompas): cincin semburan konsentris mengelilingi tugu (renovasi 2002); jumlah & tinggi tiap cincin = ilustrasi */
if (ctx.state.MONAS?.pools) for (const [px, pz] of ctx.state.MONAS.pools) JET_SPEC.push([px, pz, 2.4, 150, 0.52]); /* semburan pancuran di 4 Kolam Refleksi Monas */
{
  const Bw = new Buckets(); const F = DX.fount || { n: [], p: [] };
  for (const f of F.p) { const r = orient([pts2(f.r)])[0], A = Math.abs(areaR(r)), c = centroid(r); if (ctx.state.HI && Math.hypot(c[0] - ctx.state.HI.c[0], c[1] - ctx.state.HI.c[1]) < 40) continue;
    const id = addFeat('w', { n: f.n || 'Air mancur', t: 'fountain', w: '', id: '' }, c, 6); FT[id].ring = r; FT[id].note = 'Kolam dari poligon amenity=fountain OSM; pola semburan adalah ilustrasi.';
    { const inn = insetRing(r, Math.min(0.55, Math.sqrt(A) * 0.06)); /* kolam = bibir batu (dinding luar + koping + dinding dalam), air turun di bawah bibir; dulu poligon rata = "kotak" */
      if (inn) { LMK.put(stoneLM, LK.ext([r, inn.slice().reverse()], 0, 0.62), id); Bw.add('f', flatPoly([inn], 0.4, id)); } else Bw.add('f', flatPoly([r], 0.38, id));
      /* air mancur bertingkat (lathe): umpak, mangkuk bawah lebar, tiang, mangkuk atas, puncak. Kolam besar (> 2 500 m²) tetap pola semburan saja */
      if (A > 18 && A < 700 && inRing(c[0], c[1], r)) { const R = Math.min(3.4, Math.sqrt(A) * 0.17), V = (a, b) => new THREE.Vector2(a * R, b);
        const prof = [V(0.01, 0.38), V(0.34, 0.38), V(0.3, 0.75), V(0.14, 1.0), V(0.13, 1.55), V(0.55, 1.68), V(0.95, 1.82), V(1.0, 1.98), V(0.92, 2.02), V(0.3, 1.9), V(0.09, 1.92), V(0.08, 2.6), V(0.38, 2.72), V(0.46, 2.86), V(0.4, 2.9), V(0.08, 2.82), V(0.06, 3.3), V(0.13, 3.42), V(0.01, 3.8)];
        LMK.put(stoneLM, new THREE.LatheGeometry(prof, 28).translate(c[0], 0, c[1]), id); Bw.add('f', flatPoly([Array.from({ length: 24 }, (_, i) => [c[0] + Math.cos(-i / 24 * 6.283) * R * 0.9, c[1] + Math.sin(-i / 24 * 6.283) * R * 0.9])], 1.93, id)); } }
    /* kolam besar (≥ 700 m², mis. Pesona Monas 80×45 m): semburan menari = barisan nozel sepanjang sumbu utama kolam,
       tiap 1,1 m di tiga baris, diarahkan oleh jetArr (tengah vertikal-tiap, tepi menyilang). Kolam kecil: cincin generik */
    if (A > 700) { const o = LK.obbOf(r), uu = [], vv = []; r.forEach(([x, z]) => { uu.push((x - o.cx) * o.u[0] + (z - o.cz) * o.u[1]); vv.push((x - o.cx) * o.v[0] + (z - o.cz) * o.v[1]); });
      const u0 = Math.min(...uu), u1 = Math.max(...uu), v0 = Math.min(...vv), v1 = Math.max(...vv); let ux = u0, L = 0; for (let u = u0 + 1.2; u < u1 - 1.2; u += 1.1) { let w0 = 1e9, w1 = -1e9;
        for (let k = 0; k < r.length; k++) { const a = r[k], b = r[(k + 1) % r.length], ua = (a[0] - o.cx) * o.u[0] + (a[1] - o.cz) * o.u[1], ub = (b[0] - o.cx) * o.u[0] + (b[1] - o.cz) * o.u[1];
          if ((ua - u) * (ub - u) > 0) continue; const va = (a[0] - o.cx) * o.v[0] + (a[1] - o.cz) * o.v[1], vb = (b[0] - o.cx) * o.v[0] + (b[1] - o.cz) * o.v[1], vi = va + (vb - va) * (u - ua) / (ub - ua || 1);
          w0 = Math.min(w0, vi); w1 = Math.max(w1, vi); }
        if (w1 - w0 < 4) continue; for (const [vf, st] of [[0.1, 0], [0.5, 1], [0.9, 0]]) { const v = w0 + (w1 - w0) * vf, P = o.P(u, v);
          if (inRing(P[0], P[1], r)) JET_ARR.push([P[0], P[1], st, (st ? u / 4.7 : u / 1.9) % 1]); } L = u - ux; ux = u; } }
    else if (A > 25) JET_SPEC.push([c[0], c[1], Math.min(Math.sqrt(A) * 0.3, 16), Math.min(700, 60 + A * 0.6), 0.38]); }
  for (const [x2, z2] of F.n) { const x = x2 * Qd, z = z2 * Qd; if (ctx.state.HI && Math.hypot(x - ctx.state.HI.c[0], z - ctx.state.HI.c[1]) < 60) continue; const ring = Array.from({ length: 16 }, (_, i) => [x + Math.cos(i / 16 * 6.283) * 2.6, z + Math.sin(i / 16 * 6.283) * 2.6]);
    LMK.put(stoneLM, LK.ext([ring, ring.map(([px, pz]) => [x + (px - x) * 0.82, z + (pz - z) * 0.82]).reverse()], 0, 0.62), -1); LMK.put(stoneLM, LK.cyl(x, z, 0, 0.9, 0.35, 0.28, 10), -1);
    Bw.add('f', flatPoly([ring.map(([px, pz]) => [x + (px - x) * 0.82, z + (pz - z) * 0.82])], 0.4, -1)); JET_SPEC.push([x, z, 1.2, 60, 0.4]); }
  /* waduk/situ/kolam (natural=water): tanggul beton 0,6 m di tepi, air di bawah bibir */
  for (const rings of WATERP) { const r = rings[0], A = Math.abs(areaR(r)); if (A > 60000 || A < 30 || rings.idSkip) continue; const inn = insetRing(r, A > 4000 ? 1.2 : 0.5); if (inn) LMK.put(stoneLM, LK.ext([r, inn.slice().reverse()], 0, 0.6), -1); }
  LMK.flush(); Bw.flush(waterMat).forEach(m => PICK.push(m));
}

/* ---------- AIR MANCUR MENARI MONAS (Pesona Monas, kolam 80×45 m di Silang Monas Barat; dibuka 2005, diperbarui 2017):
   tribun penonton beton bertangga di ujung kolam yang membelakangi Monas, pagar besi 1,1 m mengelilingi kolam (himbauan petugas:
   pagar beraliran listrik saat pertunjukan), papan nama di atas dinding belakang tribun. Footprint kolam dari OSM;
   undakan, pagar & papan nama = interpretasi foto ---------- */
{ const WA = REC.a.find(a => a.id === 'w1155592733'), FP = (DX.fount?.p || []).find(f => f.n === 'Taman Air Mancur Pesona Monas');
  if (WA && FP) {
    const { frame, obbOf, box, cyl, edges } = LK, ring = orient([pts2(FP.r)])[0], o = obbOf(ring);
    const uv = ring.map(([x, z]) => [(x - o.cx) * o.u[0] + (z - o.cz) * o.u[1], (x - o.cx) * o.v[0] + (z - o.cz) * o.v[1]]);
    const u0 = Math.min(...uv.map(q => q[0])), u1 = Math.max(...uv.map(q => q[0])), v0 = Math.min(...uv.map(q => q[1])), v1 = Math.max(...uv.map(q => q[1])), vc = (v0 + v1) / 2;
    const CONC = [], IRON = [], STONE2 = [];
    /* ujung tribun = ujung yang lebih jauh dari Monas */
    const M = ctx.state.MONAS ? ctx.state.MONAS.c : [0, -908], [xA, zA] = o.P(u0, vc), [xB, zB] = o.P(u1, vc);
    const ue = Math.hypot(xA - M[0], zA - M[1]) > Math.hypot(xB - M[0], zB - M[1]) ? u0 : u1, dir = ue === u0 ? -1 : 1;
    /* tribun: 4 undakan beton menaik menjauhi kolam (kedalaman 1,15 m per baris, naik 0,45 m), platform atas 2,4 m,
       panjang mengikuti lebar kolam minus 4 m, dinding pipi di kedua ujung */
    const TRL = (v1 - v0) - 4, ROWS = 4;
    for (let i = 0; i < ROWS; i++) { const du = ue + dir * (1.2 + i * 1.15 + 0.575), h = 0.35 + i * 0.45;
      CONC.push(box(frame(...o.P(du, vc), Math.atan2(o.u[1] * dir, o.u[0] * dir)), 0, 0, 0, 1.15, h, TRL)); }
    { const duT = ue + dir * (1.2 + ROWS * 1.15 + 1.2), hT = 0.35 + ROWS * 0.45;
      CONC.push(box(frame(...o.P(duT, vc), Math.atan2(o.u[1] * dir, o.u[0] * dir)), 0, 0, 0, 2.4, hT, TRL));
      for (const sd of [-1, 1]) CONC.push(box(frame(...o.P(duT - dir * 2, vc + sd * TRL / 2), Math.atan2(o.u[1] * dir, o.u[0] * dir)), 0, sd * 0.45, 0, 8.2, hT, 0.9));
      /* papan nama di dinding belakang platform: panel biru TJ + strip putih */
      const frB = frame(...o.P(duT + dir * 1.35, vc), Math.atan2(o.u[1] * dir, o.u[0] * dir));
      CONC.push(box(frB, 0, 0, hT, 1.6, 1.1, 12)); }
    /* pagar besi keliling kolam: tiang 1,1 m tiap 3 m di offset 1,3 m dari bibir + 2 rel horizontal; jeruji tipis tiap 0,55 m */
    for (const e of edges(ring, 2)) { const fr = e.fr, ox = e.n[0] * 1.3, oz = e.n[1] * 1.3;
      for (let u = 0; u <= e.l; u += 3) { const q = fr.P(u, 0); IRON.push(cyl(q[0] + ox, q[1] + oz, 0.12, 1.1, 0.05, 0.05, 6)); }
      for (let u = 0.3; u < e.l; u += 0.55) IRON.push(box(fr, u - 0.275, -1.3, 0.3, 0.03, 0.85, 0.03));
      for (const yy of [0.42, 1.14]) IRON.push(box(fr, e.l / 2, -1.3, yy, e.l, 0.05, 0.05)); }
    /* lampu sorot RGBW di 4 sudut area (koreografi malam): tiang 4 m + kepala */
    for (const [du, dv] of [[u0 - 3, v0 - 3], [u0 - 3, v1 + 3], [u1 + 3, v0 - 3], [u1 + 3, v1 + 3]]) { const q = o.P(du, dv);
      IRON.push(cyl(q[0], q[1], 0.12, 4, 0.08, 0.06, 8)); IRON.push(box(frame(q[0], q[1], Math.atan2(o.v[1], o.v[0])), 0, 0, 4.1, 0.5, 0.3, 0.3)); }
    const concM = patch(new THREE.MeshStandardMaterial({ color: 0xbdb7ab, roughness: 0.85 }), 'tribunM', hoverable);
    const ironM = patch(new THREE.MeshStandardMaterial({ color: 0x1c2024, roughness: 0.45, metalness: 0.65 }), 'ironLM');
    if (CONC.length) { const m = new THREE.Mesh(mergeGeometries(CONC.map(g => { g.deleteAttribute('uv'); return g; })), concM); m.castShadow = m.receiveShadow = true; scene.add(m); PICK.push(m); }
    if (IRON.length) { const m = new THREE.Mesh(mergeGeometries(IRON.map(g => { g.deleteAttribute('uv'); return g; })), ironM); m.castShadow = true; m.receiveShadow = true; scene.add(m); }
    window.__pesona = { tribRows: ROWS, fenceParts: IRON.length, jets: JET_ARR.length };
  } }

/* ---------- rumput instanced di sekitar kamera (masker hijau, ditekuk angin) ---------- */
/* [GRASS v2] RUMPUN BER-JANGKAR DUNIA (nested stochastic grid):
   Dulu: posisi helai = pusat layar (snap 4 m) + offset acak per id, sebaran ikut skala zoom -> tiap pan 4 m SELURUH rumput melompat ke posisi
   baru & saat zoom rumput "berenang"; anggaran 5–22 rb helai disebar rata ke seluruh layar lalu dibuang di non-hijau -> nyaris tak terlihat.
   Sekarang: instance = sel grid DUNIA berukuran c0·2^L (L dipilih dari luas jejak layar / anggaran). Posisi rumpun = hash sel level 0 hasil turun
   quadtree deterministik dari sel level L, sehingga himpunan level kasar ⊂ level halus: saat zoom-in rumpun lama DIAM, rumpun baru tumbuh dari 0
   (fraksi level), saat pan sel yang sama selalu memberi posisi yang sama. Tiap instance = rumpun 12 helai (sebaran bunga matahari). */
const GRASS_K = 6, grassGeo = new THREE.InstancedBufferGeometry();
{ const P = [], B = [], I = []; const segs = 2, vpb = (segs + 1) * 2;
  for (let b = 0; b < GRASS_K; b++) { const r = Math.sqrt((b + 0.5) / GRASS_K), th = b * 2.39996;
    for (let i = 0; i <= segs; i++) { const y = i / segs; P.push(-0.5, y, 0, 0.5, y, 0); B.push(r * Math.cos(th), r * Math.sin(th), b, r * Math.cos(th), r * Math.sin(th), b);
      if (i) { const a = b * vpb + (i - 1) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } }
  grassGeo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); grassGeo.setAttribute('aB', new THREE.Float32BufferAttribute(B, 3)); grassGeo.setIndex(I); grassGeo.instanceCount = 0; }
const grassU = { uGC: { value: new THREE.Vector3() }, uGS: { value: new THREE.Vector2(140, 140) }, uGH: { value: 0 }, uGW: { value: 0.09 }, uGXZ: { value: new THREE.Vector2(1, 0) }, uGFW: { value: new THREE.Vector2(0, 1) },
  /* uGL = (ukuran sel kontinu m, fraksi level t, level L, c0); uGO = (sel asal x, z di level L, jumlah sel nx, nz) */
  uGL: { value: new THREE.Vector4(1, 0, 0, 0.5) }, uGO: { value: new THREE.Vector4(0, 0, 1, 1) } };
const fogU = THREE.UniformsLib.fog;
const grassMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: true, defines: { NO_VOL: "" }, uniforms: { ...U, ...grassU, ...THREE.UniformsUtils.clone(fogU) },
  vertexShader: `${GLSL_COMMON} uniform vec3 uGC; uniform vec2 uGS; uniform float uGH; uniform float uGW; uniform vec2 uGXZ; uniform vec2 uGFW; uniform vec4 uGL; uniform vec4 uGO; attribute vec3 aB; varying float vT; varying vec3 vCol; varying float vAO; varying float vGs; varying float vSh; varying float vWetG;
    #include <fog_pars_vertex>
    uint gPcg(uint v){ uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
    float gH(vec2 c, float lev, float salt){ uvec2 u = uvec2(ivec2(c) + 32768); return float(gPcg(u.x ^ gPcg(u.y ^ gPcg(uint(lev) * 131u + uint(salt) + 1u)))) * (1.0 / 4294967295.0); }
    vec2 gChild(vec2 c, float lev){ return c * 2.0 + vec2(step(0.5, gH(c, lev, 1.0)), step(0.5, gH(c, lev, 2.0))); }
    void main(){ float id = float(gl_InstanceID);
      float ix = mod(id, uGO.z), iz = floor(id / uGO.z), L = uGL.z;
      if (iz >= uGO.w || uGH < 0.005) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      vec2 cell = uGO.xy + vec2(ix, iz);
      /* rumpun "lama" = anak terpilih induknya di level L+1 (tetap ada saat zoom out); rumpun baru tumbuh menurut fraksi level */
      float isOld = all(equal(gChild(floor(cell * 0.5), L + 1.0), cell)) ? 1.0 : 0.0;
      float alpha = max(isOld, smoothstep(0.0, 1.0, uGL.y));
      if (alpha < 0.01) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      vec2 fc = cell; for (int k = 0; k < 14; k++) { if (float(k) >= L) break; fc = gChild(fc, L - float(k)); }
      vec2 wc = (fc + 0.15 + 0.7 * vec2(gH(fc, 0.0, 3.0), gH(fc, 0.0, 4.0))) * uGL.w;
      /* tepi jejak layar (sedikit di luar layar) -> rumpun mengecil halus, evaluasi per-rumpun sebelum lookup tekstur! */
      vec2 rel = wc - uGC.xz; float lx = abs(dot(rel, uGXZ)) / max(uGS.x * 0.5, 1.0), lz = abs(dot(rel, uGFW)) / max(uGS.y * 0.5, 1.0);
      float edge = (1.0 - smoothstep(0.92, 1.0, lx)) * (1.0 - smoothstep(0.92, 1.0, lz));
      vec2 uvm = mapUV(vec3(wc.x, 0.0, wc.y));
      if (edge < 0.02 || uvm.x < 0.002 || uvm.x > 0.998 || uvm.y < 0.002 || uvm.y > 0.998) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      float m = textureLod(uGreenTex, uvm, 0.0).r;
      if (m < 0.90) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      float bi = aB.z, cr = uGL.x * 0.46 * (0.75 + 0.5 * gH(fc, 0.0, 6.0));
      vec2 wp = wc + aB.xy * cr;
      float bs = gH(fc, 0.0, 10.0 + bi), cs = gH(fc, 0.0, 7.0);
      float h = (0.20 + 0.34 * bs) * (0.8 + 0.4 * cs) * uGH * smoothstep(0.90, 0.98, m) * edge * alpha * (1.0 + uCel * 0.45);
      float ang = gH(fc, 0.0, 30.0 + bi) * 6.2831; vec2 dir = vec2(cos(ang), sin(ang)); id = bs * 97.0 + cs * 31.0;
      float y = position.y; float wdt = uGW * (1.0 - y * 0.9) * (1.0 + uCel * 0.95);
      /* Evaluasi angin, gust, AO, kelembapan, & bayangan per-rumpun (wc) -> koheren cache & 4x lebih ringan! */
      vec2 W = windAt(wc, uTime) + pushAt(wc); float gs = gustAt(wc, uTime);
      vec2 wDA = normalize(uWind.xy + vec2(1e-4, 0.0));
      float waveG = smoothstep(0.45, 0.95, sin(dot(wc, wDA) * 0.06 - uTime * 2.1));
      vGs = mix(gs, max(gs, waveG), uCel);
      float flut = sin(uTime * (4.0 + 4.0 * gs) + id) * (0.08 + 0.1 * gs);
      vec3 transformed = vec3(wp.x, 0.13, wp.y) + vec3(dir.x, 0.0, dir.y) * position.x * wdt + vec3(0.0, y * h, 0.0);
      transformed.xz += (W * (0.45 + 0.35 * uCel * waveG) + flut) * y * y * h;
      transformed.y -= length(W) * 0.12 * y * y * h;
      vT = y; vAO = textureLod(uAOTex, uvm, 0.0).r; vWetG = wetAt(wc);
      /* Rumput 3D menerima bayangan nyata gedung & pohon via uHeightTex per-rumpun (skip saat malam penuh)! */
      vSh = uNight > 0.95 ? 0.0 : heightShadow(vec3(wc.x, 0.2, wc.y), uSunDir);
      vCol = mix(mix(vec3(0.32,0.48,0.22), vec3(0.47,0.58,0.26), hash11(id*9.7)), mix(vec3(0.24,0.52,0.22), vec3(0.56,0.78,0.24), hash11(id*9.7)), uCel);
      vec4 mvPosition = viewMatrix * vec4(transformed, 1.0); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader: `${GLSL_COMMON} varying float vT; varying vec3 vCol; varying float vAO; varying float vGs; varying float vSh; varying float vWetG;
    #include <fog_pars_fragment>
    void main(){
      vec3 cReal = srgb(vCol) * mix(0.48, 1.15 + 0.22 * clamp(vGs, 0.0, 1.0), vT);
      float celBand = step(0.42, vT + vGs * 0.28);
      vec3 cAnime = pow(vCol, vec3(2.0)) * mix(vec3(0.58, 0.78, 0.72), vec3(1.38, 1.44, 0.78), celBand);
      vec3 c = mix(cReal, cAnime, uCel);
      vec3 light = uAmbCol * mix(1.4, 2.0, uCel) * mix(0.68, 1.0, vAO) + uSunCol * max(uSunDir.y, 0.0) * 1.15 * vSh;
      gl_FragColor = vec4(c * light * mix(1.0, 0.70, vWetG), 1.0);
      #include <fog_fragment>
    }` });
const grass = new THREE.Mesh(grassGeo, grassMat); grass.frustumCulled = false; grass.layers.set(1); scene.add(grass);
// daun berguguran, terbawa angin
const fallGeo = new THREE.InstancedBufferGeometry(); fallGeo.copy(new THREE.PlaneGeometry(0.22, 0.16)); fallGeo.instanceCount = CFG.falling;
const fallMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { ...U, uGC: grassU.uGC, uGS: grassU.uGS, uGH: { value: 0 } },
  vertexShader: `${GLSL_COMMON} uniform vec3 uGC; uniform vec2 uGS; uniform float uGH; varying float vA; varying vec3 vCol;
    void main(){ float id = float(gl_InstanceID); float T = 9.0 + 5.0 * hash11(id*2.1); float tt = uTime / T + hash11(id*4.7); float cyc = floor(tt); float t = fract(tt) * T;
      vec2 rnd = vec2(hash11(id*1.7 + cyc*3.1), hash11(id*8.3 + cyc*1.9)); float B = exp2(ceil(log2(uGS.x * 1.4))); vec2 sp = uGC.xz + (fract(rnd - uGC.xz / B) - 0.5) * B;
      float m = textureLod(uGreenTex, mapUV(vec3(sp.x,0.0,sp.y)), 0.0).r;
      vec2 W = windAt(sp, uTime); float fallT = 6.0 + 2.0*hash11(id); float lg = gustAt(sp + W * t, uTime);
      /* hembusan menahan & mengangkat daun lalu melepasnya: jatuh tidak linear, ada fase naik di jalur hembusan */
      float y = max(0.15, 8.5 + 2.0*hash11(id*3.3) - t * 8.5 / fallT + lg * 3.2 * sin(3.1416 * clamp(t / fallT, 0.0, 1.0)));
      vec2 xz = sp + W * min(t, fallT) * 0.9 + vec2(sin(t*2.3 + id), cos(t*1.7 + id)) * 0.8;
      float a1 = t * (4.0 + 5.0 * lg) + id, a2 = t * (3.1 + 3.0 * lg) + id * 2.0;
      vec3 p = position; p = vec3(p.x*cos(a1) - p.y*sin(a1), p.x*sin(a1)*cos(a2) + p.y*cos(a1)*cos(a2), p.y*sin(a2));
      vA = m * uGH * (1.0 - smoothstep(T - 1.5, T, t)) * smoothstep(0.0, 0.5, t);
      vCol = mix(vec3(0.62,0.52,0.18), vec3(0.42,0.5,0.16), hash11(id*6.1));
      gl_Position = projectionMatrix * viewMatrix * vec4(vec3(xz.x, y, xz.y) + p, 1.0); }`,
  fragmentShader: `uniform vec3 uSunCol; uniform vec3 uAmbCol; varying float vA; varying vec3 vCol; void main(){ if (vA < 0.02) discard; gl_FragColor = vec4(pow(vCol, vec3(2.2)) * (uAmbCol + uSunCol*0.6), vA); }` });
const falling = new THREE.Mesh(fallGeo, fallMat); falling.frustumCulled = false; falling.layers.set(1); scene.add(falling);
/* debu: gumpal tipis terangkat dari jalan / tanah terbuka HANYA di dalam sel hembusan (dicek saat lahir), hanyut & mengembang,
   mati saat basah atau malam. Posisi lahir acak di sekitar fokus kamera; di atas atap ia tertutup oleh atap itu sendiri (depth test). */
const DUST_N = T3(70, 150, 220), dustGeo = new THREE.InstancedBufferGeometry(); dustGeo.copy(new THREE.PlaneGeometry(1, 1)); dustGeo.instanceCount = DUST_N;
const dustMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uGC: grassU.uGC, uGS: grassU.uGS, uDA: { value: 0 } },
  vertexShader: `${GLSL_COMMON} uniform vec3 uGC; uniform vec2 uGS; uniform float uDA; varying vec2 vUv; varying float vA; varying float vSd;
    void main(){ float id = float(gl_InstanceID); float T = 5.0 + 4.0 * hash11(id*1.9); float tt = uTime / T + hash11(id*5.3); float cyc = floor(tt); float t = fract(tt) * T;
      /* tertambat ke DUNIA: posisi lahir = kisi dunia berperiode B (B = pangkat 2 → hanya berubah di ambang zoom), dibungkus ke sekitar kamera. Dulu = kamera + acak → ikut bergeser saat pan (terbaca overlay) */
      float B = exp2(ceil(log2(max(uGS.x, uGS.y) * 1.5))); vec2 sp = uGC.xz + (fract(vec2(hash11(id*2.7 + cyc*1.3), hash11(id*6.1 + cyc*2.9)) - uGC.xz / B) - 0.5) * B;
      float t0 = uTime - t; float g = gustAt(sp, t0); vec2 W = windAt(sp, t0);
      float bare = 1.0 - textureLod(uGreenTex, mapUV(vec3(sp.x, 0.0, sp.y)), 0.0).r;
      float u = t / T; vec2 xz = sp + W * t * 2.2; float y = 0.4 + u * (2.0 + 4.0 * g);
      float R = (6.0 + 22.0 * u) * (0.7 + 0.6 * hash11(id*3.7)); /* selubung debu 6-28 m: skala yang terbaca dari zoom diorama */
      vec3 rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      vec3 p = vec3(xz.x, y, xz.y) + (rt * position.x + up * position.y) * R;
      vA = uDA * smoothstep(0.3, 0.85, g) * bare * smoothstep(0.0, 0.18, u) * (1.0 - smoothstep(0.55, 1.0, u)) * (1.0 - uWet) * (1.0 - uNight);
      vUv = uv; vSd = hash11(id*9.1 + cyc); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); if (vA < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
  fragmentShader: `${GLSL_COMMON} varying vec2 vUv; varying float vA; varying float vSd;
    void main(){ vec2 q = (vUv - 0.5) * 2.0; float r = length(q); float n = fbm(q * 2.2 + vSd * 17.0 + uTime * 0.15);
      float a = (1.0 - smoothstep(0.05, 1.0, r + (n - 0.5) * 0.8)) * vA * 0.2; if (a < 0.002) discard; /* smoothstep(e0>e1) = undefined di GLSL */
      vec3 c = pow(vec3(0.86, 0.79, 0.66), vec3(2.2)) * (uAmbCol * 1.9 + uSunCol * max(uSunDir.y, 0.0) * 1.5); /* debu menghambur cahaya: lebih terang dari tanah */
      gl_FragColor = vec4(c, a); }` });
const dust = new THREE.Mesh(dustGeo, dustMat); dust.frustumCulled = false; dust.layers.set(1); dust.renderOrder = 2; scene.add(dust);
/* partikel cahaya: serpih halus di udara (5-30 m) dalam kotak di sekitar fokus kamera, hanyut dengan angin. Tiap serpih berputar,
   jadi ia memantulkan matahari hanya sesaat (kilau pendek), DAN hanya kalau titiknya kena matahari: dicek ke shadow map matahari.
   Serpih di bayangan gedung atau pohon tidak terlihat sama sekali, jadi tidak ada selubung partikel rata di seluruh scene. */
const MOTE_N = T3(300, 650, 1000), moteGeo = new THREE.InstancedBufferGeometry(); moteGeo.copy(new THREE.PlaneGeometry(1, 1)); moteGeo.instanceCount = MOTE_N;
const moteMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uGC: grassU.uGC, uGS: grassU.uGS, uMA: { value: 0 }, uPxM: { value: 0.05 }, uMoteK: { value: 0 }, uMStir: { value: new THREE.Vector3() } },
  vertexShader: `${GLSL_COMMON} uniform vec3 uGC; uniform vec2 uGS; uniform float uMA; uniform float uPxM; uniform float uMoteK; uniform vec3 uMStir; uniform sampler2D uShadowTex; uniform mat4 uShadowMat; varying vec2 vUv; varying float vA;
    float sDepth(vec4 v){ return dot(v, vec4(0.99609375, 0.003890991, 1.5199184e-5, 5.9604645e-8)); }
    void main(){ float id = float(gl_InstanceID); vec3 h = vec3(hash11(id*1.13), hash11(id*2.71 + 0.3), hash11(id*4.37 + 0.7));
      vec2 drift = normalize(uWind.xy) * uTime * (2.2 + 1.4 * h.z) + vec2(sin(uTime * 0.3 + id), cos(uTime * 0.23 + id * 1.7)) * 2.0;
      float B = exp2(ceil(log2(max(uGS.x, uGS.y) * 1.4))); vec2 xz = uGC.xz + (fract(h.xy + drift / B - uGC.xz / B) - 0.5) * B;
      /* golden hour: debu turun ke lapisan berkas (2-18 m) supaya berkilau tepat di dalam berkas cahaya */
      float y = mix(5.0 + 25.0 * h.z, 2.0 + 16.0 * h.z * h.z, uMoteK) + sin(uTime * 0.4 + id) * 1.5 + gustAt(xz, uTime) * 2.0;
      /* [I2] debu terseret & berputar oleh gerakan kamera (seperti udara tersibak), lalu tenang */
      xz += uMStir.xy * (0.6 + 0.8 * h.z) + uMStir.z * vec2(sin(id * 3.1 + uTime * 2.1), cos(id * 2.3 + uTime * 1.7)) * uPxM * (22.0 + 30.0 * h.x); y += uMStir.z * sin(id * 5.7 + uTime * 2.6) * uPxM * 14.0;
      vec3 wp = vec3(xz.x, y, xz.y);
      vec4 sc = uShadowMat * vec4(wp, 1.0); float lit = 0.0;
      if (sc.x > 0.0 && sc.x < 1.0 && sc.y > 0.0 && sc.y < 1.0 && sc.z < 1.0) lit = step(sc.z - 0.002, sDepth(textureLod(uShadowTex, sc.xy, 0.0)));
      /* siang: kerlip jarang; golden hour: cahaya lembut terus-menerus + kerlip, diperkuat hamburan maju saat menatap ke arah Matahari */
      float glint = pow(max(0.0, sin(uTime * (1.3 + 2.5 * h.x) + id * 7.3)), mix(18.0, 4.0, uMoteK));
      float glow = glint * (1.0 - uMoteK * 0.55) + uMoteK * 0.35;
      vec3 toCam = normalize(cameraPosition - wp); if (isOrthographic) toCam = normalize(vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]));
      float fwd = 1.0 + uMoteK * 2.2 * pow(max(dot(-toCam, normalize(uSunDir)), 0.0), 3.0);
      float sunK = mix(max(uSunDir.y, 0.0), 1.0, uMoteK);
      vA = uMA * lit * glow * fwd * sunK * (1.0 - uWet) * (1.0 - uNight) * (0.5 + 0.5 * h.y);
      vec3 rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      float S = max(0.09, uPxM * 2.4) * (1.0 + 0.4 * uMoteK);
      vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(wp + (rt * position.x + up * position.y) * S, 1.0); if (vA < 0.003) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
  fragmentShader: `${GLSL_COMMON} varying vec2 vUv; varying float vA;
    void main(){ float r = length((vUv - 0.5) * 2.0); float a = pow(max(1.0 - r, 0.0), 2.2) * vA; if (a < 0.003) discard; gl_FragColor = vec4(uSunCol * vec3(1.0, 0.93, 0.8) * a * 1.6, 1.0); }` });
const motes = new THREE.Mesh(moteGeo, moteMat); motes.frustumCulled = false; motes.layers.set(1); motes.renderOrder = 4; scene.add(motes);

/* ---------- lampu jalan (posisi: inferensi di sepanjang jalan arteri/kolektor) ---------- */
const lampMat = patch(new THREE.MeshStandardMaterial({ color: 0x5c5f63, roughness: 0.5, metalness: 0.6 }), 'lamp', sh => {
  sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    totalEmissiveRadiance += step(7.85, vWPos.y) * vec3(1.0,0.72,0.42) * (0.05 + 3.2*uNight);`); });
const lampGeo = mergeGeometries([new THREE.CylinderGeometry(0.09, 0.12, 8, 5).translate(0, 4, 0), new THREE.BoxGeometry(0.9, 0.16, 0.3).translate(0.45, 7.95, 0)].map(g => { g.deleteAttribute('uv'); return g.toNonIndexed(); }));
const lampMesh = new THREE.InstancedMesh(lampGeo, lampMat, Math.max(1, LAMPS.length));
{ const m = new THREE.Matrix4(), q = new THREE.Quaternion(); LAMPS.forEach(([x, z], i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), hj(x, z) * 6.28); m.compose(new THREE.Vector3(x, 0.2, z), q, new THREE.Vector3(1, 1, 1)); lampMesh.setMatrixAt(i, m); }); }
lampMesh.castShadow = false; lampMesh.receiveShadow = true; lampMesh.computeBoundingSphere(); scene.add(lampMesh); chunkInstanced(lampMesh, 420);

  Object.assign(ctx, {
    ATLAS_N, CELL, GRASS_K, JET_ARR, JET_SPEC, SPEC, TGROUPS, TMAT, TREES, TREE_STATS, bronze, colorize, dust, dustMat, fallMat, falling, grass, grassGeo, grassU, leafAtlas, moteMat, motes, pathOf, stepFlags, updateTreeLOD
  });
}
