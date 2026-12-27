/**
 * Deterministic 4-Layer Hardscape Micro-PBR DataArrayTexture Synthesizer (`src/world/hardscape-pbr-tex.js`).
 *
 * Generates seamless tileable `256x256` (or `512x512` desktop) RGBA8 micro-detail maps for
 * urban hardscape materials with ZERO network fetch, ZERO external dependencies, and ZERO
 * unseeded PRNG:
 *   Layer 0: Hot-mix basalt asphalt aggregate (crushed mineral chips, bitumen pores, micro-relief)
 *   Layer 1: Architectural cast concrete (mineral sand specks, air-void pores, trowel micro-grain)
 *   Layer 2: Indonesian andesite conblock / stone paver micro-texture (porous stone + beveled pores)
 *   Layer 3: Crushed gravel / ballast & bunker mineral grain (angular pebbles + deep cavity AO)
 *
 * Outputs two `THREE.DataArrayTexture` maps matching `uGndA` / `uGndD` conventions:
 *   - `albedoTex` (`uHardA`, SRGB): ratio-neutral albedo variation centered around `0.78`
 *   - `dataTex`   (`uHardD`, Linear): `R = micro-height`, `G = roughness`, `B = cavity AO`, `A = pore/grit mask`
 */

import * as THREE from 'three';

function hash2D(ix, iy, seed) {
  let h = Math.imul(ix | 0, 374761393) + Math.imul(iy | 0, 668265263) + Math.imul(seed | 0, 1442695041);
  h = (h ^ (h >>> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** Seamless periodic 2D value noise on integer period `P`. */
function tileNoise(u, v, P, seed) {
  const x = u * P, y = v * P;
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const fx = x - x0, fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const ix0 = ((x0 % P) + P) % P, ix1 = (ix0 + 1) % P;
  const iy0 = ((y0 % P) + P) % P, iy1 = (iy0 + 1) % P;
  const a = hash2D(ix0, iy0, seed);
  const b = hash2D(ix1, iy0, seed);
  const c = hash2D(ix0, iy1, seed);
  const d = hash2D(ix1, iy1, seed);
  return (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy;
}

/** Seamless periodic Worley cellular distance (F1 & F2 - F1 edge metric) for crushed stone/gravel chips. */
function tileWorley(u, v, P, seed) {
  const x = u * P, y = v * P;
  const cx = Math.floor(x), cy = Math.floor(y);
  let f1 = 9, f2 = 9, cellId = 0;
  for (let oy = -1; oy <= 1; oy++) {
    const gy = (((cy + oy) % P) + P) % P;
    for (let ox = -1; ox <= 1; ox++) {
      const gx = (((cx + ox) % P) + P) % P;
      const rx = hash2D(gx, gy, seed + 11);
      const ry = hash2D(gx, gy, seed + 37);
      const dx = (cx + ox + rx) - x;
      const dy = (cy + oy + ry) - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < f1) {
        f2 = f1;
        f1 = d2;
        cellId = hash2D(gx, gy, seed + 73);
      } else if (d2 < f2) {
        f2 = d2;
      }
    }
  }
  const d1 = Math.sqrt(f1), d2 = Math.sqrt(f2);
  return { d1, edge: d2 - d1, id: cellId };
}

function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v * 255)));
}

/**
 * Pure CPU buffer synthesizer (also directly unit-testable in Node without WebGL!).
 * Returns `{ size, layers: 4, albedo: Uint8Array, data: Uint8Array }`.
 */
export function buildHardscapePBRBuffers(size = 256) {
  const S = Math.max(32, size | 0);
  const layers = 4;
  const layerBytes = S * S * 4;
  const albedo = new Uint8Array(layerBytes * layers);
  const data = new Uint8Array(layerBytes * layers);

  for (let y = 0; y < S; y++) {
    const v = y / S;
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const pix = (y * S + x) * 4;

      // Layer 0: Hot-mix basalt asphalt aggregate (angular chips + bitumen binder voids)
      {
        const wCoarse = tileWorley(u, v, 32, 101);
        const wFine = tileWorley(u, v, 64, 211);
        const nSand = tileNoise(u, v, 96, 307);
        const chipMask = Math.min(1, Math.max(0, (wCoarse.edge - 0.04) * 3.2));
        const fineMask = Math.min(1, Math.max(0, (wFine.edge - 0.05) * 3.0));
        const h = Math.min(1, Math.max(0, 0.24 + 0.44 * chipMask * (0.65 + 0.35 * wCoarse.id) + 0.22 * fineMask + 0.10 * nSand));
        const pore = wCoarse.edge < 0.075 ? 1.0 - wCoarse.edge / 0.075 : 0.0;
        // Slight mineral salt-and-pepper variation around neutral 0.78
        const mineral = 0.64 + 0.26 * h + (wCoarse.id > 0.86 ? 0.10 * chipMask : 0.0) - 0.14 * pore;
        const rgh = Math.min(0.98, Math.max(0.55, 0.88 - 0.14 * chipMask * wCoarse.id + 0.10 * pore));
        const ao = Math.min(1, Math.max(0.35, 0.58 + 0.42 * h - 0.22 * pore));
        const o = pix;
        albedo[o] = clampByte(mineral * 0.99);
        albedo[o + 1] = clampByte(mineral * 1.00);
        albedo[o + 2] = clampByte(mineral * 1.02);
        albedo[o + 3] = 255;
        data[o] = clampByte(h);
        data[o + 1] = clampByte(rgh);
        data[o + 2] = clampByte(ao);
        data[o + 3] = clampByte(pore);
      }

      // Layer 1: Architectural cast concrete (mineral sand, subtle trowel streaks, micro air-void pores)
      {
        const nBroad = tileNoise(u, v, 8, 409);
        const nMid = tileNoise(u, v, 24, 521);
        const nGrain = tileNoise(u, v, 64, 631);
        const nPore = tileWorley(u, v, 40, 743);
        const airVoid = nPore.d1 < 0.14 && nPore.id > 0.78 ? (1.0 - nPore.d1 / 0.14) : 0.0;
        const trowel = tileNoise(u * 2.0, v * 0.5, 16, 853) * 0.5 + 0.5;
        const h = Math.min(1, Math.max(0, 0.46 + 0.20 * nMid + 0.18 * nGrain + 0.10 * trowel - 0.36 * airVoid));
        const lum = 0.72 + 0.14 * nBroad + 0.10 * nGrain - 0.18 * airVoid;
        const rgh = Math.min(0.96, Math.max(0.58, 0.82 + 0.10 * (1.0 - nBroad) + 0.12 * airVoid));
        const ao = Math.min(1, Math.max(0.40, 0.76 + 0.24 * h - 0.34 * airVoid));
        const o = layerBytes + pix;
        albedo[o] = clampByte(lum * 0.99);
        albedo[o + 1] = clampByte(lum * 1.00);
        albedo[o + 2] = clampByte(lum * 1.015);
        albedo[o + 3] = 255;
        data[o] = clampByte(h);
        data[o + 1] = clampByte(rgh);
        data[o + 2] = clampByte(ao);
        data[o + 3] = clampByte(airVoid);
      }

      // Layer 2: Andesite conblock / honed stone paver grain (tight mineral crystal + volcanic micro-pores)
      {
        const wCrys = tileWorley(u, v, 48, 919);
        const nFine = tileNoise(u, v, 72, 1031);
        const nVar = tileNoise(u, v, 12, 1153);
        const pit = wCrys.d1 < 0.16 && wCrys.id < 0.22 ? (1.0 - wCrys.d1 / 0.16) : 0.0;
        const h = Math.min(1, Math.max(0, 0.50 + 0.24 * nFine + 0.16 * wCrys.id - 0.32 * pit));
        const lum = 0.70 + 0.16 * nVar + 0.12 * nFine - 0.16 * pit;
        const rgh = Math.min(0.95, Math.max(0.50, 0.76 + 0.14 * (1.0 - nFine) + 0.14 * pit));
        const ao = Math.min(1, Math.max(0.42, 0.74 + 0.26 * h - 0.30 * pit));
        const o = layerBytes * 2 + pix;
        albedo[o] = clampByte(lum * 1.00);
        albedo[o + 1] = clampByte(lum * 1.00);
        albedo[o + 2] = clampByte(lum * 1.01);
        albedo[o + 3] = 255;
        data[o] = clampByte(h);
        data[o + 1] = clampByte(rgh);
        data[o + 2] = clampByte(ao);
        data[o + 3] = clampByte(pit);
      }

      // Layer 3: Crushed gravel / ballast / coarse mineral sand (distinct angular stones + deep cavities)
      {
        const wPeb = tileWorley(u, v, 24, 1277);
        const wGrit = tileWorley(u, v, 56, 1381);
        const pebH = Math.min(1, Math.max(0, (wPeb.edge - 0.02) * 2.6));
        const gritH = Math.min(1, Math.max(0, (wGrit.edge - 0.03) * 2.8));
        const h = Math.min(1, Math.max(0, 0.14 + 0.56 * pebH * (0.65 + 0.35 * wPeb.id) + 0.26 * gritH));
        const cavity = Math.max(0, 1.0 - pebH * 1.4);
        const lum = 0.62 + 0.32 * h * (0.85 + 0.30 * wPeb.id) - 0.18 * cavity;
        const rgh = Math.min(0.98, Math.max(0.70, 0.90 - 0.08 * pebH + 0.08 * cavity));
        const ao = Math.min(1, Math.max(0.28, 0.48 + 0.52 * h - 0.24 * cavity));
        const o = layerBytes * 3 + pix;
        albedo[o] = clampByte(lum * 1.01);
        albedo[o + 1] = clampByte(lum * 1.00);
        albedo[o + 2] = clampByte(lum * 0.98);
        albedo[o + 3] = 255;
        data[o] = clampByte(h);
        data[o + 1] = clampByte(rgh);
        data[o + 2] = clampByte(ao);
        data[o + 3] = clampByte(cavity);
      }
    }
  }

  return { size: S, layers, albedo, data };
}

/**
 * Create a unified 8-layer GPU `DataArrayTexture` pair (`uGndA`, `uGndD`) packing:
 *   - Layers 0..3: Softscape grass/soil (`softAlbedo`/`softData` if provided, else neutral mid-grey fallback)
 *   - Layers 4..7: Deterministic Hardscape Micro-PBR (4=asphalt, 5=concrete, 6=conblock, 7=gravel)
 * Keeps fragment shader texture sampler count strictly <= 16 across ALL WebGL2/ANGLE GPUs!
 */
export function createUnifiedGroundPBRTextures(renderer, cfg = {}, soft = null) {
  const size = soft?.size || (cfg.mobileLite ? 128 : 256);
  const baked = soft?.hard;
  const hard = baked?.albedo?.length === size * size * 16 && baked?.data?.length === size * size * 16
    ? baked : buildHardscapePBRBuffers(size);
  const layerBytes = size * size * 4;
  const totalLayers = 8;
  const albedoAll = new Uint8Array(layerBytes * totalLayers);
  const dataAll = new Uint8Array(layerBytes * totalLayers);

  if (soft?.albedo && soft?.data && soft.albedo.length >= layerBytes * 4) {
    albedoAll.set(soft.albedo.subarray(0, layerBytes * 4), 0);
    dataAll.set(soft.data.subarray(0, layerBytes * 4), 0);
  } else {
    // Neutral ratio-1 fallback for layers 0..3 until async WebP softscape finishes streaming
    for (let i = 0; i < layerBytes * 4; i += 4) {
      albedoAll[i] = albedoAll[i + 1] = albedoAll[i + 2] = 199;
      albedoAll[i + 3] = 255;
      dataAll[i] = 128; dataAll[i + 1] = 140; dataAll[i + 2] = 255; dataAll[i + 3] = 255;
    }
  }
  albedoAll.set(hard.albedo, layerBytes * 4);
  dataAll.set(hard.data, layerBytes * 4);

  const maxAniso = renderer?.capabilities?.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4;
  const aniso = Math.min(cfg.anisotropy || 8, maxAniso);

  const mkTex = (buf, srgb) => {
    const t = new THREE.DataArrayTexture(buf, size, size, totalLayers);
    t.format = THREE.RGBAFormat;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = aniso;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.onUpdate = () => { if (t.image?.data) t.image.data = null; t.onUpdate = null; };
    t.needsUpdate = true;
    return t;
  };

  return {
    albedoTex: mkTex(albedoAll, true),
    dataTex: mkTex(dataAll, false),
    size,
    layers: totalLayers,
  };
}

/** Backwards-compatible alias for unit tests. */
export const createHardscapePBRTextures = createUnifiedGroundPBRTextures;
