/**
 * Pure Read-Only Pedestrian Visual Presenter (`pedestrian/rendering/presenter.js`).
 *
 * Strictly zero simulation mutation: reads interpolated snapshots from the pedestrian
 * engine and drives the 22-bone GPU BAT rig (`human-rig-bat.js`), all 13 bone-socketed
 * prop meshes (including zero-float crossbody sling bags, over-shoulder work bags,
 * briefcases, canvas totes, shopping bags, rolling suitcases, iced coffee, phones,
 * GoFood thermal bags, courier parcels, serving trays, guitars), hand-anchored umbrellas,
 * and soft contact shadows.
 *
 * Zero new literal `patch()` keys, zero hot-loop allocations, `pedMacroMesh` permanently off.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { HumanInterpPool } from '../../unified-agent-kernel.js';
import {
  createHumanGeometry,
  createMesoHumanGeometry,
  createHumanMaterials,
  createHumanPropGeometries,
  createPedContactShadowResources,
  packFreqCharAsh,
} from '../../human-rig-bat.js';
import {
  PROP_NONE,
  PROP_HANDBAG,
  PROP_TRAY,
  PROP_GUITAR,
  PROP_SHOPPING,
  PROP_TOTE,
  PROP_BRIEFCASE,
  PROP_SUITCASE,
  PROP_COFFEE,
  PROP_PHONE,
  PROP_THERMAL,
  PROP_PARCEL,
  PROP_SLING,
  PROP_SHOULDER_BAG,
} from '../contracts/states.js';
import { composePropWorldMatrix, composeUmbrellaWorldMatrix } from './prop-sockets.js';

function _uploadRange(attr, count) {
  if (!attr || !(count > 0)) return;
  const n = count * attr.itemSize;
  if (typeof attr.clearUpdateRanges === 'function' && typeof attr.addUpdateRange === 'function') {
    attr.clearUpdateRanges();
    attr.addUpdateRange(0, n);
  }
  attr.needsUpdate = true;
}

function _lerpPhase01(a, b, alpha) {
  let d = b - a;
  if (d < -0.5) d += 1.0;
  else if (d > 0.5) d -= 1.0;
  const r = a + d * alpha;
  return r < 0 ? r + 1.0 : (r >= 1.0 ? r - 1.0 : r);
}

export function createHumanPresenter(ctx, opts = {}) {
  const { CFG, SLAB_CLIP, U, colorize, inView, patch, rep, scene } = ctx;
  const maxPeds = opts.maxPeds ?? (CFG?.mobileLite ? 640 : 1600);

  const pedGeo = createHumanGeometry();
  const pedGeoLo = createMesoHumanGeometry();
  const pedMesoGeo = pedGeoLo.clone();
  const humanMats = createHumanMaterials(patch, { uTime: U.uTime, uZoom: U.uZoom }, { clippingPlanes: SLAB_CLIP, rep });
  const { pedMat, pedDepthMat, umbMat } = humanMats;
  ctx.humanRigBat = true;
  if (ctx.state) ctx.state.humanRigBat = true;

  /* 1) High-detail 22-bone BAT InstancedMesh */
  const pedMesh = new THREE.InstancedMesh(pedGeo, pedMat, maxPeds);
  pedMesh.name = 'pedUnifiedClean';
  pedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const pedAnim0Attr = new THREE.InstancedBufferAttribute(new Float32Array(maxPeds * 4), 4);
  const pedAnim1Attr = new THREE.InstancedBufferAttribute(new Float32Array(maxPeds * 4), 4);
  const pedMetaAttr  = new THREE.InstancedBufferAttribute(new Float32Array(maxPeds * 4), 4);
  pedAnim0Attr.setUsage(THREE.DynamicDrawUsage);
  pedAnim1Attr.setUsage(THREE.DynamicDrawUsage);
  pedMetaAttr.setUsage(THREE.DynamicDrawUsage);
  pedMesh.geometry.setAttribute('aAnim0', pedAnim0Attr);
  pedMesh.geometry.setAttribute('aAnim1', pedAnim1Attr);
  pedMesh.geometry.setAttribute('aMeta', pedMetaAttr);
  pedGeoLo.setAttribute('aAnim0', pedAnim0Attr);
  pedGeoLo.setAttribute('aAnim1', pedAnim1Attr);
  pedGeoLo.setAttribute('aMeta', pedMetaAttr);
  pedMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(maxPeds * 3), 3);
  pedMesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  pedMesh.customDepthMaterial = pedDepthMat;
  pedMesh.castShadow = true;
  pedMesh.receiveShadow = true;
  pedMesh.frustumCulled = false;
  pedMesh.userData.dyn = true;
  pedMesh.userData.geoLo = pedGeoLo;
  pedMesh.layers.set(1);
  pedMesh.count = 0;
  scene.add(pedMesh);

  /* 2) Meso 1-bone LOD InstancedMesh (identical citizen identities beyond 240 m) */
  const pedMesoAnim0Attr = new THREE.InstancedBufferAttribute(new Float32Array(maxPeds * 4), 4);
  const pedMesoAnim1Attr = new THREE.InstancedBufferAttribute(new Float32Array(maxPeds * 4), 4);
  const pedMesoMetaAttr  = new THREE.InstancedBufferAttribute(new Float32Array(maxPeds * 4), 4);
  pedMesoAnim0Attr.setUsage(THREE.DynamicDrawUsage);
  pedMesoAnim1Attr.setUsage(THREE.DynamicDrawUsage);
  pedMesoMetaAttr.setUsage(THREE.DynamicDrawUsage);
  pedMesoGeo.setAttribute('aAnim0', pedMesoAnim0Attr);
  pedMesoGeo.setAttribute('aAnim1', pedMesoAnim1Attr);
  pedMesoGeo.setAttribute('aMeta', pedMesoMetaAttr);
  const pedMesoMesh = new THREE.InstancedMesh(pedMesoGeo, pedMat, maxPeds);
  pedMesoMesh.name = 'pedMesoUnifiedLod';
  pedMesoMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  pedMesoMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(maxPeds * 3), 3);
  pedMesoMesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  pedMesoMesh.customDepthMaterial = pedDepthMat;
  pedMesoMesh.castShadow = true;
  pedMesoMesh.receiveShadow = true;
  pedMesoMesh.frustumCulled = false;
  pedMesoMesh.userData.dyn = true;
  pedMesoMesh.layers.set(1);
  pedMesoMesh.count = 0;
  scene.add(pedMesoMesh);

  /* 3) Soft contact shadows */
  const pedShadowRes = createPedContactShadowResources(maxPeds, SLAB_CLIP);
  const pedShadowMesh = pedShadowRes.mesh;
  pedShadowMesh.count = 0;
  scene.add(pedShadowMesh);

  /* 4) Permanently disabled Macro Impostor placeholder (ZERO legacy fake cylinders!) */
  const pedMacroMesh = { visible: false, count: 0, name: 'pedMacroDisabled' };
  ctx.pedMacroMesh = pedMacroMesh;

  /* 5) Hand-Anchored Umbrellas & 13 Bone-Socketed Prop Meshes (0 new patch keys!) */
  const umbGeo = (() => {
    const g1 = new THREE.ConeGeometry(0.58, 0.22, 8, 1, true).translate(0, 0.11, 0).toNonIndexed();
    colorize(g1, () => [1, 1, 1]);
    const g2 = new THREE.CylinderGeometry(0.016, 0.016, 0.68, 5).translate(0, -0.24, 0).toNonIndexed();
    colorize(g2, () => [0.22, 0.22, 0.24]);
    return mergeGeometries([g1, g2]);
  })();
  const umbMesh = new THREE.InstancedMesh(umbGeo, umbMat, maxPeds);
  umbMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  umbMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(maxPeds * 3), 3);
  umbMesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  umbMesh.frustumCulled = false;
  umbMesh.castShadow = false;
  umbMesh.receiveShadow = true;
  umbMesh.layers.set(1);
  umbMesh.count = 0;
  umbMesh.visible = false;
  scene.add(umbMesh);

  const propGeos = createHumanPropGeometries();
  const PROP_CAP = Math.min(480, maxPeds);
  const _mkProp = (geo) => {
    const m = new THREE.InstancedMesh(geo, umbMat, PROP_CAP);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(PROP_CAP * 3), 3);
    m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true;
    m.layers.set(1); m.count = 0; m.visible = false;
    scene.add(m);
    return m;
  };
  const pedBagMesh = _mkProp(propGeos.bagGeo), pedTrayMesh = _mkProp(propGeos.trayGeo),
    pedGearMesh = _mkProp(propGeos.gearGeo), pedShoppingMesh = _mkProp(propGeos.shoppingGeo),
    pedToteMesh = _mkProp(propGeos.toteGeo), pedBriefcaseMesh = _mkProp(propGeos.briefcaseGeo),
    pedSuitcaseMesh = _mkProp(propGeos.suitcaseGeo), pedCoffeeMesh = _mkProp(propGeos.coffeeGeo),
    pedPhoneMesh = _mkProp(propGeos.phoneGeo), pedThermalMesh = _mkProp(propGeos.thermalGeo),
    pedParcelMesh = _mkProp(propGeos.parcelGeo), pedSlingMesh = _mkProp(propGeos.slingGeo),
    pedShoulderBagMesh = _mkProp(propGeos.shoulderBagGeo);
  const propByType = [
    null, pedBagMesh, pedTrayMesh, pedGearMesh, pedShoppingMesh, pedToteMesh, pedBriefcaseMesh,
    pedSuitcaseMesh, pedCoffeeMesh, pedPhoneMesh, pedThermalMesh, pedParcelMesh, pedSlingMesh, pedShoulderBagMesh,
  ];
  const allPropMeshes = propByType.filter(Boolean);
  const propCounts = new Int32Array(propByType.length);

  /* Zero-GC Interpolation Pool & Per-Slot Buffers */
  const pool = new HumanInterpPool(maxPeds);
  const pAnim0     = new Float32Array(maxPeds * 4);
  const pAnim1     = new Float32Array(maxPeds * 4);
  const pMeta      = new Float32Array(maxPeds * 4);
  const pPhPrev    = new Float32Array(maxPeds);
  const pPhCurr    = new Float32Array(maxPeds);
  const pUpperW    = new Float32Array(maxPeds);
  const pScaleX    = new Float32Array(maxPeds).fill(1);
  const pScaleY    = new Float32Array(maxPeds).fill(1);
  const pScaleZ    = new Float32Array(maxPeds).fill(1);
  const pPropType  = new Uint8Array(maxPeds);
  const pPropR     = new Float32Array(maxPeds);
  const pPropG     = new Float32Array(maxPeds);
  const pPropB     = new Float32Array(maxPeds);
  const pTumbleP   = new Float32Array(maxPeds);
  const pTumbleR   = new Float32Array(maxPeds);

  const _sample = { x: 0, y: 0, z: 0, yaw: 0, mv: 0, stride: 0, sit: 0, umb: 0, scale: 1 };
  const _M = new THREE.Matrix4(), _Q = new THREE.Quaternion();
  const _Eul = new THREE.Euler(0, 0, 0, 'YXZ');
  const _P = new THREE.Vector3(), _S = new THREE.Vector3();
  const _col = new THREE.Color();
  const _batHalf = humanMats.bat?.halfData || null;
  let lastAlpha = 1.0;

  function beginFrame() {
    pool.reset();
  }

  function pushHuman(h) {
    const idx = pool.count;
    if (idx >= maxPeds) return -1;
    const sc = 1.05 * (Number.isFinite(h._disScale) ? h._disScale : 1.0);
    pool.push(
      h.prevX, h.prevY, h.prevZ, h.prevYaw, h.prevMv, h.prevStride, h.prevSit, h.prevUmb, 0, sc,
      h.x, h.y, h.z, h.yaw, h.mv, h.stride, h.sit, h.umb, 0, sc,
      h.phase, 0, 0,
      h.colR, h.colG, h.colB, h.umbR, h.umbG, h.umbB
    );
    const o4 = idx * 4;
    pAnim0[o4]     = h.clipA;
    pAnim0[o4 + 1] = h.animPhase;
    pAnim0[o4 + 2] = h.clipB;
    pAnim0[o4 + 3] = h.clipBlend;
    pAnim1[o4]     = h.upperClip;
    pAnim1[o4 + 1] = h.upperWeight;
    pAnim1[o4 + 2] = h.turnLean || 0;
    pAnim1[o4 + 3] = h.slopePitch || 0;
    pMeta[o4]      = h.seed24;
    pMeta[o4 + 1]  = h.ageBuildRain;
    pMeta[o4 + 2]  = h.traitWord;
    pMeta[o4 + 3]  = packFreqCharAsh(h.freqJitter || 1.0, h._charAmt || 0, h._ashAmt || 0);
    pPhPrev[idx]   = h.prevAnimPhase;
    pPhCurr[idx]   = h.animPhase;
    pUpperW[idx]   = h.upperWeight;
    pScaleX[idx]   = h.scaleX;
    pScaleY[idx]   = h.scaleY;
    pScaleZ[idx]   = h.scaleZ;
    pPropType[idx] = h.propType;
    pPropR[idx]    = h.propR;
    pPropG[idx]    = h.propG;
    pPropB[idx]    = h.propB;
    pTumbleP[idx]  = h.tumblePitch || 0;
    pTumbleR[idx]  = h.tumbleRoll || 0;
    return idx;
  }

  const _writeInstMat = (dst, mO, tp, tr, sx, sy, sz, cy, syaw) => {
    if (Math.abs(tp) > 0.005 || Math.abs(tr) > 0.005) {
      _Eul.set(tr, _sample.yaw, tp, 'YXZ'); _Q.setFromEuler(_Eul);
      _M.compose(_P.set(_sample.x, _sample.y + 0.90 * sy, _sample.z), _Q, _S.set(sx, sy, sz));
      const me = _M.elements;
      me[12] -= me[4] * 0.90; me[13] -= me[5] * 0.90; me[14] -= me[6] * 0.90;
      for (let mi = 0; mi < 16; mi++) dst[mO + mi] = me[mi];
    } else {
      dst[mO] = cy * sx; dst[mO + 1] = 0; dst[mO + 2] = -syaw * sx; dst[mO + 3] = 0;
      dst[mO + 4] = 0; dst[mO + 5] = sy; dst[mO + 6] = 0; dst[mO + 7] = 0;
      dst[mO + 8] = syaw * sz; dst[mO + 9] = 0; dst[mO + 10] = cy * sz; dst[mO + 11] = 0;
      dst[mO + 12] = _sample.x; dst[mO + 13] = _sample.y; dst[mO + 14] = _sample.z; dst[mO + 15] = 1;
    }
  };

  function interpolate(alpha = 1.0) {
    lastAlpha = alpha;
    const n = pool.count;
    const camX = ctx.CAM?.cur?.x ?? 0;
    const camZ = ctx.CAM?.cur?.z ?? 0;
    const uTimeVal = U?.uTime?.value ?? 0;
    const nearR2 = 240 * 240;

    const ma  = pedMesh.instanceMatrix.array;
    const mc  = pedMesh.instanceColor.array;
    const a0  = pedAnim0Attr.array;
    const a1  = pedAnim1Attr.array;
    const aM  = pedMetaAttr.array;
    const mMa = pedMesoMesh.instanceMatrix.array;
    const mMc = pedMesoMesh.instanceColor.array;
    const mA0 = pedMesoAnim0Attr.array;
    const mA1 = pedMesoAnim1Attr.array;
    const mAM = pedMesoMetaAttr.array;
    const sMa = pedShadowMesh.instanceMatrix.array;

    let visHi = 0, visLo = 0, nShad = 0, nUmb = 0;
    propCounts.fill(0);

    for (let i = 0; i < n; i++) {
      pool.sampleInto(i, alpha, _sample);
      if (_sample.scale <= 0.05) continue;
      if (inView && !inView(_sample.x, _sample.z, 18)) continue;

      const dxC = _sample.x - camX, dzC = _sample.z - camZ;
      const isNear = (dxC * dxC + dzC * dzC) <= nearR2;
      const sx = pScaleX[i] * _sample.scale;
      const sy = pScaleY[i] * _sample.scale;
      const sz = pScaleZ[i] * _sample.scale;
      const cy = Math.cos(_sample.yaw);
      const syaw = Math.sin(_sample.yaw);
      const srcO = i * 4;
      const clipA = pAnim0[srcO];
      const clipB = pAnim0[srcO + 2];
      const clipBlend = pAnim0[srcO + 3];
      const phNow = _lerpPhase01(pPhPrev[i], pPhCurr[i], alpha);
      const upperClip = pAnim1[srcO] | 0;
      const upperW = pUpperW[i];
      const turnLean = pAnim1[srcO + 2];
      const slopePitch = pAnim1[srcO + 3];
      const seed24 = pMeta[srcO];
      const ageBuildRain = pMeta[srcO + 1];
      const traitWord = pMeta[srcO + 2];
      const freqJ = pMeta[srcO + 3];
      const rawFreqJ = freqJ >= 16.0 ? (0.80 + (freqJ - Math.floor(freqJ)) * 0.45) : freqJ;
      const tp = pTumbleP[i], tr = pTumbleR[i];
      const suppressGear = Math.abs(tp) > 0.25 || Math.abs(tr) > 0.25 || _sample.scale < 0.7;

      if (isNear && visHi < maxPeds) {
        const k = visHi++;
        _writeInstMat(ma, k * 16, tp, tr, sx, sy, sz, cy, syaw);
        const cO = k * 3;
        mc[cO] = pool.colR[i]; mc[cO + 1] = pool.colG[i]; mc[cO + 2] = pool.colB[i];
        const dstO = k * 4;
        a0[dstO] = clipA; a0[dstO + 1] = phNow; a0[dstO + 2] = clipB; a0[dstO + 3] = clipBlend;
        a1[dstO] = upperClip; a1[dstO + 1] = upperW; a1[dstO + 2] = turnLean; a1[dstO + 3] = slopePitch;
        aM[dstO] = seed24; aM[dstO + 1] = ageBuildRain; aM[dstO + 2] = traitWord; aM[dstO + 3] = freqJ;

        // 1) Hand-anchored umbrella (tracks raised right hand!)
        if (!suppressGear && _sample.umb > 0.04 && nUmb < maxPeds && _batHalf) {
          composeUmbrellaWorldMatrix(
            _batHalf, clipA | 0, phNow, clipB | 0, clipBlend,
            upperClip, upperW, uTimeVal, rawFreqJ, seed24, traitWord, ageBuildRain, slopePitch,
            _sample.x, _sample.y, _sample.z, _sample.yaw, sx, sy, sz, _sample.umb, _sample.sit,
            _P, _Q, _S, _M, turnLean
          );
          umbMesh.setMatrixAt(nUmb, _M);
          _col.setRGB(pool.umbR[i], pool.umbG[i], pool.umbB[i]);
          umbMesh.setColorAt(nUmb++, _col);
        }

        // 2) Exact GPU-parity Bone-Socketed Bags & Props (torso slings & strapped guitars stay flush!)
        const pType = pPropType[i];
        const isTorsoBag = pType === PROP_SLING || pType === PROP_SHOULDER_BAG || pType === PROP_GUITAR;
        const showProp = !suppressGear && pType > PROP_NONE && _batHalf
          && (isTorsoBag ? (_sample.sit < 0.85) : (_sample.umb < 0.25 && _sample.sit < 0.30));
        if (showProp) {
          const targetMesh = propByType[pType];
          const pSlot = propCounts[pType];
          if (targetMesh && pSlot < PROP_CAP) {
            composePropWorldMatrix(
              _batHalf, pType, clipA | 0, phNow, clipB | 0, clipBlend,
              upperClip, upperW, uTimeVal, rawFreqJ, seed24, traitWord, ageBuildRain, slopePitch,
              _sample.x, _sample.y, _sample.z, _sample.yaw, sx, sy, sz, _sample.mv,
              _P, _Q, _S, _M, turnLean
            );
            targetMesh.setMatrixAt(pSlot, _M);
            _col.setRGB(pPropR[i], pPropG[i], pPropB[i]);
            targetMesh.setColorAt(pSlot, _col);
            propCounts[pType] = pSlot + 1;
          }
        }
      } else if (visLo < maxPeds) {
        const k = visLo++;
        _writeInstMat(mMa, k * 16, tp, tr, sx, sy, sz, cy, syaw);
        const cO = k * 3;
        mMc[cO] = pool.colR[i]; mMc[cO + 1] = pool.colG[i]; mMc[cO + 2] = pool.colB[i];
        const dstO = k * 4;
        mA0[dstO] = clipA; mA0[dstO + 1] = phNow; mA0[dstO + 2] = clipB; mA0[dstO + 3] = clipBlend;
        mA1[dstO] = upperClip; mA1[dstO + 1] = upperW; mA1[dstO + 2] = turnLean; mA1[dstO + 3] = slopePitch;
        mAM[dstO] = seed24; mAM[dstO + 1] = ageBuildRain; mAM[dstO + 2] = traitWord; mAM[dstO + 3] = freqJ;
      }

      if (!suppressGear && nShad < maxPeds) {
        const sr = 0.42 * sx;
        const so = nShad++ * 16;
        sMa[so] = sr; sMa[so + 1] = 0; sMa[so + 2] = 0; sMa[so + 3] = 0;
        sMa[so + 4] = 0; sMa[so + 5] = 1; sMa[so + 6] = 0; sMa[so + 7] = 0;
        sMa[so + 8] = 0; sMa[so + 9] = 0; sMa[so + 10] = sr; sMa[so + 11] = 0;
        sMa[so + 12] = _sample.x; sMa[so + 13] = _sample.y + 0.025; sMa[so + 14] = _sample.z; sMa[so + 15] = 1;
      }
    }

    pedMesh.count = visHi;
    pedMesh.visible = visHi > 0;
    if (visHi > 0) {
      _uploadRange(pedMesh.instanceMatrix, visHi);
      _uploadRange(pedMesh.instanceColor, visHi);
      _uploadRange(pedAnim0Attr, visHi);
      _uploadRange(pedAnim1Attr, visHi);
      _uploadRange(pedMetaAttr, visHi);
    }

    pedMesoMesh.count = visLo;
    pedMesoMesh.visible = visLo > 0;
    if (visLo > 0) {
      _uploadRange(pedMesoMesh.instanceMatrix, visLo);
      _uploadRange(pedMesoMesh.instanceColor, visLo);
      _uploadRange(pedMesoAnim0Attr, visLo);
      _uploadRange(pedMesoAnim1Attr, visLo);
      _uploadRange(pedMesoMetaAttr, visLo);
    }

    pedShadowMesh.count = nShad;
    pedShadowMesh.visible = nShad > 0;
    if (nShad > 0) _uploadRange(pedShadowMesh.instanceMatrix, nShad);

    umbMesh.count = nUmb;
    umbMesh.visible = nUmb > 0;
    if (nUmb > 0) { _uploadRange(umbMesh.instanceMatrix, nUmb); _uploadRange(umbMesh.instanceColor, nUmb); }

    for (let t = 1; t < propByType.length; t++) {
      const m = propByType[t];
      if (!m) continue;
      const cnt = propCounts[t];
      m.count = cnt;
      m.visible = cnt > 0;
      if (cnt > 0) { _uploadRange(m.instanceMatrix, cnt); _uploadRange(m.instanceColor, cnt); }
    }
  }

  function dispose() {
    humanMats.dispose();
    pedGeo.dispose();
    pedGeoLo.dispose();
    pedMesoGeo.dispose();
    pedShadowRes.dispose();
    umbGeo.dispose();
    for (const g of Object.values(propGeos)) g?.dispose?.();
  }

  return {
    pedMesh,
    pedMesoMesh,
    pedShadowMesh,
    pedMacroMesh,
    umbMesh,
    umbMat,
    pedBagMesh,
    pedTrayMesh,
    pedGearMesh,
    pedSlingMesh,
    pedShoulderBagMesh,
    allPropMeshes,
    propCounts,
    beginFrame,
    pushHuman,
    interpolate,
    dispose,
    getStats: () => ({
      poolCount: pool.count,
      visHi: pedMesh.count,
      visLo: pedMesoMesh.count,
      umbCount: umbMesh.count,
      slingCount: propCounts[PROP_SLING],
      shoulderCount: propCounts[PROP_SHOULDER_BAG],
      lastAlpha,
    }),
  };
}
