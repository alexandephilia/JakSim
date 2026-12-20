import * as THREE from 'three';
import { assetManager } from '../../core/asset-manager.js';

// Shared Nano Banana 3 botanical shrub/floral/karangan-bunga atlases & low-poly 3D cupped geometry builders.
// Fully deterministic, zero new literal patch() keys (reuses canonical 'plainMatteM').

const SHRUB_COLS = 4;
const SHRUB_ROWS = 4;
const SHRUB_PAD = 6 / (256 * SHRUB_COLS);
const KB_COLS = 2;
const KB_ROWS = 2;
const KB_PAD = 4 / (512 * KB_COLS);

const _ctxState = new WeakMap();

function getState(ctx) {
  let st = _ctxState.get(ctx);
  if (!st) {
    st = {
      shrubTex: null,
      shrubStarted: false,
      shrubTargets: [],
      kbTex: null,
      kbStarted: false,
      kbTargets: [],
      mats: null,
    };
    _ctxState.set(ctx, st);
  }
  return st;
}

function makeShrubFallbackTex() {
  const w = 16, h = 16;
  const data = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    data[i * 4] = 52;
    data[i * 4 + 1] = 74;
    data[i * 4 + 2] = 40;
    data[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = false;
  t.needsUpdate = true;
  return t;
}

function makeKbFallbackTex() {
  const w = 8, h = 8;
  const data = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    data[i * 4] = 24;
    data[i * 4 + 1] = 46;
    data[i * 4 + 2] = 104;
    data[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = false;
  t.needsUpdate = true;
  return t;
}

async function fetchAtlasBitmapTex(ctx, logicalPath) {
  const url = assetManager.resolveUrl(logicalPath);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} loading ${url}`);
  const blob = await res.blob();
  const bm = await createImageBitmap(blob, {
    colorSpaceConversion: 'none',
    premultiplyAlpha: 'none',
    imageOrientation: 'flipY',
  });
  const tex = new THREE.Texture(bm);
  tex.flipY = false;
  tex.premultiplyAlpha = false;
  tex.generateMipmaps = true;
  tex.colorSpace = THREE.SRGBColorSpace;
  const maxAniso = ctx?.renderer?.capabilities?.getMaxAnisotropy?.() || 4;
  tex.anisotropy = Math.min(ctx?.CFG?.anisotropy || (ctx?.CFG?.mobileLite ? 4 : 8), maxAniso);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  const origDispose = tex.dispose.bind(tex);
  tex.dispose = () => {
    bm.close?.();
    origDispose();
  };
  if (ctx?.CFG?.mobileLite) {
    tex.onUpdate = () => {
      bm.close?.();
      tex.image = null;
      tex.onUpdate = null;
    };
  }
  tex.needsUpdate = true;
  ctx?.resources?.markShared?.(tex);
  return tex;
}

export function loadShrubFloralAtlas(ctx) {
  const st = getState(ctx);
  if (!st.shrubTex) {
    st.shrubTex = makeShrubFallbackTex();
    ctx?.resources?.markShared?.(st.shrubTex);
  }
  if (!st.shrubStarted && typeof fetch === 'function' && typeof createImageBitmap === 'function' && typeof location !== 'undefined' && !/[?&]notreetex/.test(location.search || '')) {
    st.shrubStarted = true;
    (async () => {
      try {
        const tex = await fetchAtlasBitmapTex(ctx, 'assets/vegetation/shrub-floral-atlas.webp');
        const prev = st.shrubTex;
        st.shrubTex = tex;
        for (const m of st.shrubTargets) m.map = tex;
        if (prev && prev !== tex) prev.dispose?.();
      } catch (e) {
        console.warn('[FLORAL ATLAS] shrub-floral-atlas.webp gagal dimuat, fallback tetap aktif', e);
      }
    })();
  }
  return st.shrubTex;
}

export function bindShrubFloralMat(ctx, mat) {
  if (!mat) return mat;
  const st = getState(ctx);
  const tex = loadShrubFloralAtlas(ctx);
  mat.map = tex;
  st.shrubTargets.push(mat);
  return mat;
}

export function loadKaranganAtlas(ctx) {
  const st = getState(ctx);
  if (!st.kbTex) {
    st.kbTex = makeKbFallbackTex();
    ctx?.resources?.markShared?.(st.kbTex);
  }
  if (!st.kbStarted && typeof fetch === 'function' && typeof createImageBitmap === 'function' && typeof location !== 'undefined' && !/[?&]notreetex/.test(location.search || '')) {
    st.kbStarted = true;
    (async () => {
      try {
        const tex = await fetchAtlasBitmapTex(ctx, 'assets/vegetation/karangan-bunga-atlas.webp');
        const prev = st.kbTex;
        st.kbTex = tex;
        for (const m of st.kbTargets) m.map = tex;
        if (prev && prev !== tex) prev.dispose?.();
      } catch (e) {
        console.warn('[FLORAL ATLAS] karangan-bunga-atlas.webp gagal dimuat, fallback tetap aktif', e);
      }
    })();
  }
  return st.kbTex;
}

export function bindKaranganMat(ctx, mat) {
  if (!mat) return mat;
  const st = getState(ctx);
  const tex = loadKaranganAtlas(ctx);
  mat.map = tex;
  st.kbTargets.push(mat);
  return mat;
}

export function getFloralMats(ctx) {
  const st = getState(ctx);
  if (st.mats) return st.mats;
  const patchFn = typeof ctx?.patch === 'function' ? ctx.patch : null;
  const hov = ctx?.hoverable || null;
  const shrubTex = loadShrubFloralAtlas(ctx);
  const kbTex = loadKaranganAtlas(ctx);

  const bushMat = new THREE.MeshStandardMaterial({
    map: shrubTex,
    alphaTest: 0.42,
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.FrontSide,
  });
  const karanganMat = new THREE.MeshStandardMaterial({
    map: kbTex,
    roughness: 0.82,
    metalness: 0.0,
    side: THREE.FrontSide,
  });
  const frameMat = ctx?.woodLM || new THREE.MeshStandardMaterial({
    color: 0x6b4e2e,
    roughness: 0.84,
    metalness: 0.02,
  });

  if (patchFn) {
    // Reuse existing canonical 'plainMatteM' shader key -> 0 new literal patch() keys & damage=true!
    patchFn(bushMat, 'plainMatteM', hov);
    patchFn(karanganMat, 'plainMatteM', hov);
    if (!ctx?.woodLM) patchFn(frameMat, 'plainMatteM', hov);
  }
  bindShrubFloralMat(ctx, bushMat);
  bindKaranganMat(ctx, karanganMat);
  bushMat.userData.noMerge = true;
  karanganMat.userData.noMerge = true;
  st.mats = { bushMat, karanganMat, frameMat };
  return st.mats;
}

function hash01(seed) {
  let x = (Math.imul((seed | 0) ^ 0x9e3779b9, 0x85ebca6b) >>> 0);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

function shrubCellUV(cell, uu, vv) {
  const c = cell & 15;
  const col = c & 3;
  const row = c >> 2;
  const u0 = col / SHRUB_COLS + SHRUB_PAD;
  const u1 = (col + 1) / SHRUB_COLS - SHRUB_PAD;
  const v0 = 1 - (row + 1) / SHRUB_ROWS + SHRUB_PAD;
  const v1 = 1 - row / SHRUB_ROWS - SHRUB_PAD;
  return [u0 + (u1 - u0) * uu, v0 + (v1 - v0) * vv];
}

function kbCellUV(variant, uu, vv) {
  const c = variant & 3;
  const col = c & 1;
  const row = c >> 1;
  const u0 = col / KB_COLS + KB_PAD;
  const u1 = (col + 1) / KB_COLS - KB_PAD;
  const v0 = 1 - (row + 1) / KB_ROWS + KB_PAD;
  const v1 = 1 - row / KB_ROWS - KB_PAD;
  return [u0 + (u1 - u0) * uu, v0 + (v1 - v0) * vv];
}

function pushDoubleCuppedQuad(P, N, UV, C, cx, cy, cz, ta, tb, nOut, w, h, bend, cell, aoBot, aoTop, tint, flipU) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  // 2x1 gently arched cushion emitted front+back with shared upward-outward normal (zero dark backface under FrontSide!)
  const cols = [
    [-1, flipU ? 1 : 0, -bend, 0.93],
    [0, 0.5, 0, 1.03],
    [1, flipU ? 0 : 1, -bend, 0.93],
  ];
  const rows = [
    [-1, 0, aoBot],
    [1, 1, aoTop],
  ];
  const pts = [];
  for (let ci = 0; ci < 3; ci++) {
    const [u, uu, arch, edgeK] = cols[ci];
    for (let ri = 0; ri < 2; ri++) {
      const [v, vv, ao] = rows[ri];
      const px = cx + ta[0] * u * hw + tb[0] * v * hh + nOut[0] * arch;
      const py = cy + ta[1] * u * hw + tb[1] * v * hh + nOut[1] * arch;
      const pz = cz + ta[2] * u * hw + tb[2] * v * hh + nOut[2] * arch;
      const [tu, tv] = shrubCellUV(cell, uu, vv);
      const k = ao * edgeK;
      pts.push([px, py, pz, tu, tv, k * tint[0], k * tint[1], k * tint[2]]);
    }
  }
  const tris = [
    [0, 2, 3], [0, 3, 1],
    [2, 4, 5], [2, 5, 3],
    // Back faces reverse the horizontal normal and retain the upward fill.
    [0, 3, 2], [0, 1, 3],
    [2, 5, 4], [2, 3, 5],
  ];
  const nl = Math.hypot(nOut[0], nOut[1], nOut[2]) || 1;
  const nx = nOut[0] / nl, ny = nOut[1] / nl, nz = nOut[2] / nl;
  for (let i=0; i<tris.length; i++) {
    const [a,b,c] = tris[i], side = i<4 ? 1 : -1;
    for (const idx of [a, b, c]) {
      const q = pts[idx];
      P.push(q[0], q[1], q[2]);
      N.push(side*nx, ny, side*nz);
      UV.push(q[3], q[4]);
      C.push(q[5], q[6], q[7]);
    }
  }
}

function finalizeGeo(P, N, UV, C) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
}

function crossBasis(az, tilt) {
  const cy = Math.cos(az), sy = Math.sin(az);
  const ct = Math.cos(tilt), st = Math.sin(tilt);
  const ta = [cy, 0, -sy];
  const tb = [sy * st, ct, cy * st];
  const nOut = [
    ta[1] * tb[2] - ta[2] * tb[1],
    ta[2] * tb[0] - ta[0] * tb[2],
    ta[0] * tb[1] - ta[1] * tb[0],
  ];
  // Bias normal softly upward for natural sunlit foliage cushion shading
  nOut[1] = Math.abs(nOut[1]) * 0.65 + 0.55;
  const nl = Math.hypot(nOut[0], nOut[1], nOut[2]) || 1;
  return { ta, tb, nOut: [nOut[0] / nl, nOut[1] / nl, nOut[2] / nl] };
}

function appendBushTo(P, N, UV, C, cx, yBase, cz, rad, h, cellA, cellB, seed, tint = [1, 1, 1]) {
  const yaw0 = hash01(seed * 17 + 3) * Math.PI * 2;
  const w = rad * 2.08;
  const hh = Math.max(0.45, h * 1.16);
  const cy = yBase + hh * 0.44;
  // 3 intersecting cupped 3D cushions (front+back double-faced) -> full volume from 360° & top-down!
  for (let i = 0; i < 3; i++) {
    const az = yaw0 + i * 2.094395 + (hash01(seed * 31 + i) - 0.5) * 0.22;
    const tilt = i === 2 ? 0.52 : (0.18 + (i & 1) * 0.14);
    const { ta, tb, nOut } = crossBasis(az, tilt);
    const cell = (i === 1 && cellB !== undefined && cellB !== null) ? cellB : cellA;
    pushDoubleCuppedQuad(P, N, UV, C, cx, cy, cz, ta, tb, nOut, w, hh, rad * 0.24, cell, 0.78, 1.06, tint, (i & 1) === 1);
  }
}

export function makeBotanicalBushGeo(cx, y, cz, rad = 0.62, h = 0.92, cellA = 0, cellB = 4, seed = 1, tint = [1, 1, 1]) {
  const P = [], N = [], UV = [], C = [];
  appendBushTo(P, N, UV, C, cx, y, cz, rad, h, cellA, cellB, seed, tint);
  return finalizeGeo(P, N, UV, C);
}

export function makeFlowerBedGeo(fp, u, v, y, L, W, cellFol = 0, cellBloom = 4, seed = 1) {
  const P = [], N = [], UV = [], C = [];
  const nU = Math.max(2, Math.round(L / Math.max(0.85, Math.min(1.55, W * 0.72))));
  const nV = Math.max(1, Math.round(W / 1.15));
  const stepU = L / nU;
  const stepV = W / nV;
  const rad = Math.max(0.42, Math.min(0.95, Math.max(stepU, stepV) * 0.72));
  const blooms = Array.isArray(cellBloom) ? cellBloom : [cellBloom];
  for (let i = 0; i < nU; i++) {
    for (let j = 0; j < nV; j++) {
      const s = seed * 101 + i * 19 + j * 37;
      const jit = (hash01(s) - 0.5) * 0.24;
      const lu = u - L * 0.5 + (i + 0.5) * stepU + jit * stepU;
      const lv = v - W * 0.5 + (j + 0.5) * stepV + (hash01(s + 7) - 0.5) * 0.16 * stepV;
      const [wx, wz] = fp.P(lu, lv);
      const isBloom = ((i + j) & 1) === 0;
      const bCell = blooms[(i + j + (seed & 3)) % blooms.length];
      const h = (isBloom ? 0.88 : 0.76) * (0.86 + hash01(s + 13) * 0.28);
      appendBushTo(P, N, UV, C, wx, y, wz, rad * (0.90 + hash01(s + 5) * 0.20), h, isBloom ? bCell : cellFol, isBloom ? cellFol : bCell, s, [1, 1, 1]);
    }
  }
  return finalizeGeo(P, N, UV, C);
}

export function makeFloristBucketGeo(fp, u, dv, y, cellBouquet = 12, seed = 1) {
  const P = [], N = [], UV = [], C = [];
  const [wx, wz] = fp.P(u, dv);
  const yaw0 = hash01(seed * 29 + 5) * Math.PI * 2;
  const w = 0.56, h = 0.62;
  for (let i = 0; i < 2; i++) {
    const { ta, tb, nOut } = crossBasis(yaw0 + i * 1.5708, 0.10);
    pushDoubleCuppedQuad(P, N, UV, C, wx, y + h * 0.44, wz, ta, tb, nOut, w, h, 0.08, cellBouquet, 0.86, 1.08, [1, 1, 1], i === 1);
  }
  return finalizeGeo(P, N, UV, C);
}

export function putKaranganBunga(ctx, LMK, fp, u, v, y, variant = 0, fid = -1, opts = {}) {
  const { karanganMat, bushMat, frameMat } = getFloralMats(ctx);
  const w = opts.width ?? 1.95;
  const h = opts.height ?? 1.24;
  const legH = opts.legH ?? 0.68;
  const tilt = opts.tilt ?? 0.17; // leans backward ~10° on easel legs
  const [cx, cz] = fp.P(u, v);
  const frameFn = ctx?.LK?.frame || ctx?.frame;
  const fLocal = frameFn(cx, cz, (opts.yawOffset ?? 0) + Math.atan2(fp.u[1], fp.u[0]));

  // Bamboo/timber easel legs embedded -0.08 m into sidewalk/ground
  const legGeom = (lx, lzTop, lzBot, hTop) => {
    const dx = lzTop - lzBot;
    const dy = hTop + 0.08;
    const len = Math.hypot(dx, dy);
    const g = new THREE.BoxGeometry(0.055, len, 0.055);
    g.rotateX(Math.atan2(dx, dy));
    g.translate(lx, (hTop - 0.08) * 0.5, (lzTop + lzBot) * 0.5);
    const m = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(fLocal.u[0], 0, fLocal.u[1]),
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(fLocal.v[0], 0, fLocal.v[1])
    );
    m.setPosition(cx, y, cz);
    g.applyMatrix4(m);
    return g;
  };
  for (const sx of [-w * 0.38, w * 0.38]) {
    // Front legs supporting board
    LMK.put(frameMat, legGeom(sx, -0.08, 0.08, legH + h * 0.92), fid);
    // Rear prop leg splayed backward
    LMK.put(frameMat, legGeom(sx, -0.10, -0.68, legH + h * 0.72), fid);
  }
  // Horizontal brace bar
  const cross = new THREE.BoxGeometry(w * 0.88, 0.055, 0.05);
  const boardMatrix = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(fLocal.u[0], 0, fLocal.u[1]),
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(fLocal.v[0], 0, fLocal.v[1])
  );
  boardMatrix.setPosition(cx, y + legH + h * 0.5, cz);
  const tiltM = new THREE.Matrix4().makeRotationX(-tilt);
  const fullM = boardMatrix.clone().multiply(tiltM);

  cross.translate(0, -h * 0.42, -0.04);
  cross.applyMatrix4(fullM);
  LMK.put(frameMat, cross, fid);

  // Solid styrofoam/plywood backing board
  const back = new THREE.BoxGeometry(w, h, 0.05);
  back.applyMatrix4(fullM);
  LMK.put(frameMat, back, fid);

  // Front Karangan Bunga velvet + flower border quad mapped strictly to 2x2 atlas quadrant
  const [u0, v0] = kbCellUV(variant, 0, 0);
  const [u1, v1] = kbCellUV(variant, 1, 1);
  const face = new THREE.PlaneGeometry(w, h);
  const uv = face.attributes.uv;
  uv.setXY(0, u0, v1);
  uv.setXY(1, u1, v1);
  uv.setXY(2, u0, v0);
  uv.setXY(3, u1, v0);
  face.translate(0, 0, 0.028);
  face.applyMatrix4(fullM);
  LMK.put(karanganMat, face, fid);

  // 3D top floral garland swag (cell 15 of shrub-floral-atlas.webp) for tactile depth!
  const topPt = new THREE.Vector3(0, h * 0.52, 0.06).applyMatrix4(fullM);
  const P = [], N = [], UV = [], C = [];
  const ta = [fLocal.u[0], 0, fLocal.u[1]];
  const tb = [0, 1, 0];
  const nOut = [fLocal.v[0], 0.32, fLocal.v[1]];
  pushDoubleCuppedQuad(P, N, UV, C, topPt.x, topPt.y, topPt.z, ta, tb, nOut, w * 0.96, 0.54, 0.08, 15, 0.90, 1.08, [1, 1, 1], (variant & 1) === 1);
  LMK.put(bushMat, finalizeGeo(P, N, UV, C), fid);
}
