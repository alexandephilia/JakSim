import * as THREE from 'three';
import { mk3DChannelMat } from './text-3d.js';
import { createSignAtlasBatcher } from './sign-atlas-batcher.js';

/**
 * Shared Stage-0 landmark PBR palette and architectural signage helpers.
 * Lives in `landmarks-core` so regional Stage-1 bundles (`landmarks-central`,
 * `landmarks-west`, `landmarks-south`) stay decoupled and independently code-splittable.
 */
export function initSharedLandmarkPalette(ctx) {
  const { archGlassPBR, archSolidPBR, getB, patch, renderer, rep, scene, w1PO } = ctx;

  const addDet = (id, fn) => { const b = getB(id); if (b) fn(b); };

  const spbuRed = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd92626, roughness: 0.36, metalness: 0.14 }), 'spbuRed', { scale: 0.48, wetK: 0.18 });
  const spbuYel = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xf4c425, roughness: 0.36, metalness: 0.14 }), 'spbuYel', { scale: 0.48, wetK: 0.18 });
  const spbuBlu = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1a56b8, roughness: 0.34, metalness: 0.16 }), 'spbuBlu', { scale: 0.48, wetK: 0.18 });
  const matWhiteClean = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe0ded6, roughness: 0.56, metalness: 0.04 }), 'matWhiteClean', { scale: 0.36, wetK: 0.22 });
  const matMaroon = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8e2c32, roughness: 0.60, metalness: 0.05 }), 'matMaroon', { scale: 0.36, wetK: 0.24 });
  const matAndesite = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x484c52, roughness: 0.78, metalness: 0.06 }), 'matAndesite', { scale: 0.42, wetK: 0.28, floodK: 0.65 });
  const matTerra = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xa84b36, roughness: 0.70, metalness: 0.04 }), 'matTerra', { scale: 0.44, wetK: 0.26 });
  const matCyanGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x246b82, roughness: 0.07, metalness: 0.10, ...w1PO }), 'matCyanGlass', { floorH: 3.8, bayW: 2.3, envBoost: 1.65, nightLit: 1.05 });
  const matBpGrn = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1f8a3b, roughness: 0.36, metalness: 0.12 }), 'matBpGrn', { scale: 0.48, wetK: 0.18 });
  const matSolar = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x14223a, roughness: 0.12, metalness: 0.14 }), 'matSolar', { floorH: 1.8, bayW: 1.4, envBoost: 1.35, nightLit: 0.0 });
  const matLeafD = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2a5a21, roughness: 0.82, metalness: 0.02 }), 'leafD', { scale: 0.65, wetK: 0.20, floodK: 0.40 });
  const matLeafL = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x457d2b, roughness: 0.80, metalness: 0.02 }), 'leafL', { scale: 0.65, wetK: 0.20, floodK: 0.45 });
  const matPadel = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1b7ea8, roughness: 0.76, metalness: 0.02 }), 'matPadel', { scale: 0.55, wetK: 0.26, floodK: 0.65 });
  const matBrassPBR = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc9a24b, roughness: 0.30, metalness: 0.72 }), 'matBrassPBR', { scale: 0.46, wetK: 0.14, floodK: 0.90 });

  const matHub3DBlue = mk3DChannelMat(patch, rep, 'hub3dBlue', 0x1e74ea, 'vec3(0.32, 0.72, 1.35)', { roughness: 0.20, metalness: 0.22, dayGlow: 0.18, nightGlow: 1.65 });
  const matAplGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x136a8a, roughness: 0.06, metalness: 0.12, ...w1PO }), 'aplGlass', { floorH: 3.8, bayW: 2.4, envBoost: 1.80, nightLit: 1.05 });
  const matSohoBladeGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x165285, roughness: 0.06, metalness: 0.14, ...w1PO }), 'sohoBladeG', { floorH: 3.5, bayW: 2.2, envBoost: 1.85, nightLit: 1.15 });
  const matPullmanTeal = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x3ea6ae, roughness: 0.06, metalness: 0.14, ...w1PO }), 'pullmanTeal', { floorH: 3.4, bayW: 2.2, envBoost: 1.95, nightLit: 1.50 });
  const matSohoVioletLed = patch(new THREE.MeshStandardMaterial({ color: 0x4c5eff, emissive: 0x3b4eff, emissiveIntensity: 1.35, roughness: 0.25, metalness: 0.15 }), 'sohoViolLed');
  const matCourtBlue = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2c6ca8, roughness: 0.72, metalness: 0.02 }), 'courtBlu', { scale: 0.45, wetK: 0.28 });
  const matCourtGreen = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2e6d4b, roughness: 0.74, metalness: 0.02 }), 'courtGrn', { scale: 0.45, wetK: 0.28 });
  const matCoolGrey = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8b929a, roughness: 0.56, metalness: 0.06 }), 'coolGry', { scale: 0.38, wetK: 0.22 });
  const matDarkCharc = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x383a3e, roughness: 0.60, metalness: 0.08 }), 'darkCharc', { scale: 0.38, wetK: 0.24 });

  const slopedPrism = (a, b, ya0, ya1, yb0, yb1, thick) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    if (l < 0.05) return null;
    const nx = (dz / l) * (thick * 0.5), nz = (-dx / l) * (thick * 0.5);
    const ax1 = a[0] + nx, az1 = a[1] + nz, ax2 = a[0] - nx, az2 = a[1] - nz;
    const bx1 = b[0] + nx, bz1 = b[1] + nz, bx2 = b[0] - nx, bz2 = b[1] - nz;
    const p = [];
    const q4 = (A, B, C, D) => { p.push(...A, ...B, ...C, ...A, ...C, ...D); };
    q4([ax1, ya0, az1], [ax1, ya1, az1], [bx1, yb1, bz1], [bx1, yb0, bz1]);
    q4([bx2, yb0, bz2], [bx2, yb1, bz2], [ax2, ya1, az2], [ax2, ya0, az2]);
    q4([ax1, ya1, az1], [ax2, ya1, az2], [bx2, yb1, bz2], [bx1, yb1, bz1]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    return g;
  };

  const signAtlas = createSignAtlasBatcher(ctx);
  ctx.signAtlas = signAtlas;
  ctx.flushSignAtlas = () => signAtlas.flush();
  if (typeof window !== 'undefined') window.__signAtlasStats = () => signAtlas.getStats();

  const mkCanvasPBR = (w, h, key, drawFn, opts = {}) => signAtlas.registerCanvasPBR(w, h, key, drawFn, opts);

  const addTexturedPanel = (mat, w, h, d, fr, du, dv, y0, rotYExtra = 0) => {
    const g = mat.alphaTest > 0
      ? new THREE.PlaneGeometry(d, h).rotateY(Math.PI * 0.5)
      : new THREE.BoxGeometry(w, h, d);
    if (rotYExtra) g.rotateY(rotYExtra);
    g.rotateY(fr.ry);
    const [px, pz] = fr.P(du, dv);
    g.translate(px, y0 + h * 0.5, pz);
    signAtlas.enqueueGeometry(mat, g, px, pz, 0.72);
  };

  const mkArchSign = (w, h, key, drawFn, emitCol = 'vec3(1.0, 0.98, 0.92)', nightGain = 1.65, alphaTest = 0) =>
    signAtlas.registerArchSign(w, h, key, drawFn, emitCol, nightGain, alphaTest);

  const putArchSign = (mat, w, h, fr, du, dv, yMid, rotYExtra = 0) => {
    const g = new THREE.PlaneGeometry(w, h);
    if (rotYExtra) g.rotateY(rotYExtra);
    g.rotateY(fr.ry);
    const [px, pz] = fr.P(du, dv);
    g.translate(px, yMid, pz);
    signAtlas.enqueueGeometry(mat, g, px, pz, 0.72);
  };

  const mkGlowSignMat = (w, h, key, drawFn, emitInt = 0.55, double = true) => {
    return mkCanvasPBR(w, h, key, drawFn, {
      alphaTest: 0.18, double, roughness: 0.26, metalness: 0.08,
      emissive: 0xffffff, emissiveIntensity: emitInt,
      polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6,
    });
  };

  const placeSignOnEdge = (e, cx, cz, yCenter, w, h, mat, off = 0.85) => {
    const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
    let nx = e.n[0], nz = e.n[1];
    if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
    const g = new THREE.PlaneGeometry(w, h);
    g.rotateY(Math.atan2(nx, nz));
    const px = mx + nx * off, pz = mz + nz * off;
    g.translate(px, yCenter, pz);
    const minZ = w >= 16 ? 0.58 : 0.72;
    return signAtlas.enqueueGeometry(mat, g, px, pz, minZ);
  };

  Object.assign(ctx, {
    addDet, slopedPrism,
    spbuRed, spbuYel, spbuBlu, matWhiteClean, matMaroon, matAndesite, matTerra,
    matCyanGlass, matBpGrn, matSolar, matLeafD, matLeafL, matPadel, matBrassPBR,
    matHub3DBlue, matAplGlass, matSohoBladeGlass, matPullmanTeal, matSohoVioletLed,
    matCourtBlue, matCourtGreen, matCoolGrey, matDarkCharc,
    mkCanvasPBR, addTexturedPanel, mkArchSign, putArchSign, mkGlowSignMat, placeSignOnEdge,
  });
}
