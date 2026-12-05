import * as THREE from 'three';
import { clamp, smoothstep, lerp } from './event-director.js';

/**
 * JakSim Spatial Surround Soundscape v5 — True 3D Camera-Ray Frustum Truth & SimCity 4-Stratum Zoom Physics.
 *
 * Fixes over v4:
 *   1. Zoom normalization matches actual CFG.zoom [0.18 .. 36.0] (zero dead flat zones at extremes).
 *   2. Exact Camera-Ray Elevation Compensation: projects screen-center ray onto entity elevation `wy`,
 *      fixing the 467 m jet & 255 m helicopter isometric ground-offset bug so Doppler & peak volume align 1:1 with visuals.
 *   3. True 3D Virtual-Ear Distance `dist3D` (10 m micro .. 2400 m satellite) -> guarantees monotonic zoom-in presence
 *      and hard zero helicopters/micro sounds at macro overview.
 *   4. Continuous Closest-Point Train Consist Projection + local track curvature estimation (fixes 36 m blind spots & enables curve squeal).
 */

export const ZOOM_MIN = 0.18;
export const ZOOM_MAX = 36.0;
export const LOG_Z_MIN = Math.log2(ZOOM_MIN);
export const LOG_Z_SPAN = Math.log2(ZOOM_MAX / ZOOM_MIN);

/** Compute normalized, zero-double-peak 4-stratum SimCity zoom weights + monotonic air absorption. */
export function computeZoomStrata(zoom) {
  const z = clamp(zoom || 1.5, ZOOM_MIN, ZOOM_MAX);
  const zNorm = clamp((Math.log2(z) - LOG_Z_MIN) / LOG_Z_SPAN, 0, 1);

  // Virtual ear altitude: 2400m at full-city satellite zoom (0.18) down to 10m at micro street zoom (36.0)
  const earY = clamp(2400 * Math.pow(10 / 2400, zNorm), 10, 2400);

  // 1) Macro Overview (0.18..0.55): calm urban basin + sky wind; zero helicopters/micro detail
  const macroK = 1 - smoothstep(0.14, 0.42, zNorm);

  // 2) Skyline / Aviation Band (0.55..3.5): peaks where jets & helicopters live visually
  const skyK = smoothstep(0.16, 0.34, zNorm) * (1 - smoothstep(0.56, 0.80, zNorm));

  // 3) Corridor & Street Presence (MONOTONICALLY RISING from zoom ~0.9 -> 3.2 and stays 1.0 to 36x!)
  const corridorK = smoothstep(0.28, 0.54, zNorm);

  // 4) Micro Street Diorama Detail (MONOTONICALLY RISING from zoom ~3.5 -> 18..36x!)
  const microK = smoothstep(0.54, 0.86, zNorm);

  // Monotonic combined ground-level energy (NEVER drops at mid-zoom like old skyK+streetK!)
  const groundPresence = clamp(corridorK * 0.76 + microK * 0.44, 0, 1.20);

  // Strict aviation altitude gates:
  // - Helicopters: HARD 0 at macro (<0.50), full 1.0 in skyline/corridor (1.0..6.5), soft overhead-only (0.24) in deep micro (>15)
  const heliZoomGate = smoothstep(0.20, 0.34, zNorm) * lerp(1.0, 0.24, smoothstep(0.68, 0.90, zNorm));
  // - Commercial Jets: whisper-quiet distant atmospheric trail (0.06) at macro, full 1.0 in skyline/corridor, soft high overhead (0.28) in micro
  const jetZoomGate = lerp(0.06, 1.0, smoothstep(0.14, 0.34, zNorm)) * lerp(1.0, 0.28, smoothstep(0.66, 0.92, zNorm));
  // - Trains: HARD 0 at macro (<0.52), commanding presence across corridor (2..6x) into vivid micro-zoom (1.58)
  const trainZoomGate = smoothstep(0.21, 0.40, zNorm) * lerp(0.68, 1.58, smoothstep(0.32, 0.80, zNorm));

  // Monotonic atmospheric air absorption low-pass cutoff (Hz)
  const airLPF = lerp(620, 19500, Math.pow(zNorm, 1.38));

  return {
    zoom: z,
    zNorm,
    earY,
    macroK,
    skyK,
    streetK: corridorK, // backwards-compatible alias
    corridorK,
    microK,
    groundPresence,
    heliZoomGate,
    jetZoomGate,
    trainZoomGate,
    airLPF,
  };
}

export function createSpatialFrustum(ctx) {
  const _mVP = new THREE.Matrix4();
  const _v4 = new THREE.Vector4();
  const _vFwd = new THREE.Vector3();
  const _vRight = new THREE.Vector3();
  const _vUp = new THREE.Vector3();
  const _camPos = new THREE.Vector3();
  const _camQuat = new THREE.Quaternion();
  const _trTmpA = [0, 0, 0, 0];
  const _trTmpB = [0, 0, 0, 0];

  const _projOut = {
    ndcX: 0, ndcY: 0, inFront: true,
    outsideNdc: 0, frustumVis: 0, focusW: 0,
    rx: 0, rz: 0, horizDist: 0,
    rayRx: 0, rayRz: 0, rayDist: 0,
    dist3D: 0,
    hrtfX: 0, hrtfY: 0, hrtfZ: -10,
  };

  /**
   * Capture a consistent camera snapshot once per 30 Hz audio tick.
   * Called after applyCamera() and BEFORE TAA Halton jitter so projectionMatrix is 100% clean.
   */
  function captureCamFrame(zoomDirVel) {
    const { CAM, viewH, U } = ctx;
    const cam = ctx.state.cam;
    const camX = CAM.cur.x;
    const camZ = CAM.cur.z;
    const strata = computeZoomStrata(CAM.cur.zoom);
    const { zoom, zNorm, earY } = strata;
    const vh = viewH(zoom);
    const aspect = Math.max(0.5, (typeof innerWidth === 'number' ? innerWidth : 1280) / Math.max(1, typeof innerHeight === 'number' ? innerHeight : 800));
    const vw = vh * aspect;
    const yaw = CAM.cur.yaw;
    const isPersp = !!(cam && cam.isPerspectiveCamera);

    if (cam) {
      cam.getWorldPosition(_camPos);
      cam.getWorldQuaternion(_camQuat);
      _vFwd.set(0, 0, -1).applyQuaternion(_camQuat).normalize();
      _vRight.set(1, 0, 0).applyQuaternion(_camQuat).normalize();
      _vUp.set(0, 1, 0).applyQuaternion(_camQuat).normalize();
      _mVP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    } else {
      const sy = Math.sin(yaw), cy = Math.cos(yaw);
      _vRight.set(cy, 0, -sy);
      _vFwd.set(-sy * 0.816, -0.577, -cy * 0.816);
      _vUp.set(-sy * 0.577, 0.816, -cy * 0.577);
      _camPos.set(camX + sy * 800, 600, camZ + cy * 800);
      _mVP.identity();
    }

    let rX = _vRight.x, rZ = _vRight.z;
    const rLen = Math.hypot(rX, rZ) || 1;
    rX /= rLen; rZ /= rLen;

    let fX = _vFwd.x, fZ = _vFwd.z;
    const fLen = Math.hypot(fX, fZ) || 1;
    fX /= fLen; fZ /= fLen;

    // Normalized vector from ground target (camX,0,camZ) back toward camera (for exact isometric elevation ray-shift!)
    const cb = U.uCamBack?.value;
    let backX = cb ? cb.x : -_vFwd.x;
    let backY = cb ? cb.y : -_vFwd.y;
    let backZ = cb ? cb.z : -_vFwd.z;
    const bLen = Math.hypot(backX, backY, backZ) || 1;
    backX /= bLen; backY = Math.max(0.20, backY / bLen); backZ /= bLen;

    const springLzVel = CAM.vel?.lz || 0;
    const signedZoomVel = clamp(springLzVel * 0.58 + (zoomDirVel || 0) * 0.42, -1.5, 1.5);
    const diveVel = Math.max(0, signedZoomVel);
    const ascendVel = Math.max(0, -signedZoomVel);

    // Tight frustum soft edge so off-screen entities don't bleed into close views, while still allowing smooth flyby lead-in
    const frustumSoftEdge = lerp(0.42, 0.18, smoothstep(0.18, 0.72, zNorm));

    return {
      cam, isPersp,
      camX, camZ, vh, vw, aspect, yaw,
      ...strata,
      cosY: Math.cos(yaw), sinY: Math.sin(yaw),
      rightX: rX, rightZ: rZ,
      fwdX: fX, fwdZ: fZ,
      backX, backY, backZ,
      camPosX: _camPos.x, camPosY: _camPos.y, camPosZ: _camPos.z,
      signedZoomVel, diveVel, ascendVel,
      frustumSoftEdge,
      celK: U.uCel.value,
      hasMatrix: !!cam,
    };
  }

  /**
   * Project any 3D world point (wx, wy, wz) onto camera frustum, exact elevation-compensated camera ray,
   * and canonical 3D HRTF surround sphere.
   */
  function projectEntity(wx, wy, wz, camFrame, entityRadiusM = 12, extraMarginMul = 1.0, out = _projOut) {
    let ndcX = 0, ndcY = 0, inFront = true;
    if (camFrame.hasMatrix) {
      _v4.set(wx, wy, wz, 1.0).applyMatrix4(_mVP);
      const w = _v4.w;
      if (camFrame.isPersp && w <= 0.05) {
        inFront = false;
        const dx0 = wx - camFrame.camX, dz0 = wz - camFrame.camZ;
        const r0 = dx0 * camFrame.rightX + dz0 * camFrame.rightZ;
        ndcX = r0 >= 0 ? 4.0 : -4.0;
        ndcY = -4.0;
      } else {
        const invW = Math.abs(w) > 1e-5 ? (1.0 / w) : 1.0;
        ndcX = _v4.x * invW;
        ndcY = _v4.y * invW;
      }
    } else {
      const dx = wx - camFrame.camX, dz = wz - camFrame.camZ;
      const rx0 = dx * camFrame.rightX + dz * camFrame.rightZ;
      const fz0 = dx * camFrame.fwdX + dz * camFrame.fwdZ;
      ndcX = rx0 / Math.max(camFrame.vw * 0.5, 10);
      ndcY = fz0 / Math.max(camFrame.vh * 0.5, 10);
    }

    // 1) Raw ground-plane offset from target (camX, 0, camZ)
    const dxG = wx - camFrame.camX;
    const dzG = wz - camFrame.camZ;
    const rx = dxG * camFrame.rightX + dzG * camFrame.rightZ;
    const fwd = dxG * camFrame.fwdX + dzG * camFrame.fwdZ;
    const rz = -fwd;
    const horizDist = Math.hypot(rx, rz);

    // 2) Exact Elevation-Compensated Camera-Ray offset on plane y = wy!
    //    Point (rayRefX, wy, rayRefZ) lies dead-center on the camera center ray (ndc = 0,0).
    //    Eliminates the 467m jet / 255m heli isometric ground shift -> Doppler & proximity lock 1:1 with visuals!
    const yShift = wy / camFrame.backY;
    const rayRefX = camFrame.camX + camFrame.backX * yShift;
    const rayRefZ = camFrame.camZ + camFrame.backZ * yShift;
    const dxR = wx - rayRefX;
    const dzR = wz - rayRefZ;
    const rayRx = dxR * camFrame.rightX + dzR * camFrame.rightZ;
    const rayFwd = dxR * camFrame.fwdX + dzR * camFrame.fwdZ;
    const rayRz = -rayFwd;
    const rayDist = Math.hypot(rayRx, rayRz);

    // True 3D acoustic distance combining camera-ray lateral offset & virtual ear elevation difference
    const dyEar = wy - camFrame.earY;
    const dist3D = Math.hypot(rayDist, dyEar);

    // Pad NDC footprint by entity radius so wide objects (planes/trains) don't prematurely clip at screen edge
    const padX = clamp(entityRadiusM / Math.max(camFrame.vw * 0.5, 16), 0.02, 0.45);
    const padY = clamp(entityRadiusM / Math.max(camFrame.vh * 0.5, 16), 0.02, 0.45);
    const outX = Math.max(0, Math.abs(ndcX) - (1.0 + padX));
    const outY = Math.max(0, Math.abs(ndcY) - (1.0 + padY));
    const outsideNdc = inFront ? Math.hypot(outX, outY) : 4.0;

    const softEdge = Math.max(0.08, camFrame.frustumSoftEdge * extraMarginMul);
    const frustumVis = inFront ? (1.0 - smoothstep(0.0, softEdge, outsideNdc)) : 0.0;

    // Screen-center spotlight weighting (SimCity focal lens: tightens naturally as you zoom in!)
    const ndcRad = Math.hypot(ndcX * 0.82, ndcY);
    const spotStrength = lerp(0.32, 0.72, smoothstep(0.28, 0.84, camFrame.zNorm));
    const focusW = 1.0 - smoothstep(0.16, 1.25, ndcRad) * spotStrength;

    // True 3D HRTF Surround Direction on a 10m sphere around canonical listener (0,0,0) facing (0,0,-1)
    const sx = clamp(ndcX * 1.18, -1.85, 1.85);
    const sz = clamp(-0.42 - ndcY * 1.05, -1.65, 1.15);
    const elevScale = Math.max(55, camFrame.earY * 1.05);
    const sy = clamp(dyEar / elevScale, -0.58, 0.94);

    const mag = Math.hypot(sx, sy, sz) || 1;
    const R = 10.0;
    out.ndcX = ndcX;
    out.ndcY = ndcY;
    out.inFront = inFront;
    out.outsideNdc = outsideNdc;
    out.frustumVis = frustumVis;
    out.focusW = focusW;
    out.rx = rx;
    out.rz = rz;
    out.horizDist = horizDist;
    out.rayRx = rayRx;
    out.rayRz = rayRz;
    out.rayDist = rayDist;
    out.dist3D = dist3D;
    out.hrtfX = (sx / mag) * R;
    out.hrtfY = (sy / mag) * R;
    out.hrtfZ = (sz / mag) * R;
    return out;
  }

  /**
   * Continuous closest-point projection along a full train consist [tailS .. headS].
   * Eliminates 36 m blind spots on micro-zoom and computes local track curvature for flange squeal.
   */
  function projectConsistClosest(T, camFrame, pitch = 20.5) {
    const pl = T.c.pl;
    const dir = T.dir;
    const nCars = T.nCars || 8;
    const tLen = nCars * pitch;
    const defaultY = T.c.isElev ? 9.5 : 1.8;

    const sHead = clamp(T.h, 0, pl.L);
    const sTail = clamp(T.h - dir * tLen, 0, pl.L);
    const sMin = Math.min(sHead, sTail);
    const sMax = Math.max(sHead, sTail);
    const span = Math.max(1, sMax - sMin);

    // Coarse scan (~16m steps, 9..11 samples) followed by local refinement around best sample
    const nSamples = clamp(Math.ceil(span / 16) + 1, 5, 13);
    let bestS = sHead;
    let bestRayDist = 1e9;
    let bestVisScore = -1;

    for (let k = 0; k < nSamples; k++) {
      const s = sMin + (span * k) / (nSamples - 1);
      pl.atInto(s, _trTmpA);
      const ty = T.c.yAt ? (T.c.yAt(s) + 1.8) : defaultY;
      const pr = projectEntity(_trTmpA[0], ty, _trTmpA[1], camFrame, 18, 1.12);
      const sc = pr.frustumVis * pr.focusW / (1 + pr.rayDist * 0.008);
      if (sc > bestVisScore || (bestVisScore <= 0 && pr.rayDist < bestRayDist)) {
        bestVisScore = sc;
        bestRayDist = pr.rayDist;
        bestS = s;
      }
    }

    // Refine +/- 8m around bestS in 3 steps for sub-4m precision at 36x micro-zoom
    const stepRef = Math.min(10, span / Math.max(2, nSamples - 1));
    for (let r = -1; r <= 1; r += 2) {
      const s = clamp(bestS + r * stepRef * 0.5, sMin, sMax);
      pl.atInto(s, _trTmpA);
      const ty = T.c.yAt ? (T.c.yAt(s) + 1.8) : defaultY;
      const pr = projectEntity(_trTmpA[0], ty, _trTmpA[1], camFrame, 18, 1.12);
      const sc = pr.frustumVis * pr.focusW / (1 + pr.rayDist * 0.008);
      if (sc > bestVisScore) {
        bestVisScore = sc;
        bestS = s;
      }
    }

    pl.atInto(bestS, _trTmpA);
    const wy = T.c.yAt ? (T.c.yAt(bestS) + 1.8) : defaultY;
    const pr = projectEntity(_trTmpA[0], wy, _trTmpA[1], camFrame, 20, 1.12, {});
    const dirX = _trTmpA[2] * dir;
    const dirZ = _trTmpA[3] * dir;

    // Estimate track curvature around bestS over +/- 14m window for realistic curve flange squeal
    const sA = clamp(bestS - 14, 0, pl.L);
    const sB = clamp(bestS + 14, 0, pl.L);
    pl.atInto(sA, _trTmpA);
    pl.atInto(sB, _trTmpB);
    const cross = Math.abs(_trTmpA[2] * _trTmpB[3] - _trTmpA[3] * _trTmpB[2]);
    const curvature = clamp(cross / Math.max(8, sB - sA) * 28, 0, 1);

    // Re-read exact bestS position after curvature check
    pl.atInto(bestS, _trTmpA);
    return {
      pr,
      wx: _trTmpA[0],
      wy,
      wz: _trTmpA[1],
      dirX,
      dirZ,
      bestS,
      curvature,
      score: bestVisScore,
    };
  }

  /** 3-tap building heightfield occlusion between entity (wx, wy, wz) and camera focus (camX, camZ). */
  function sampleBuildingOcclusion(wx, wy, wz, camFrame) {
    const WF = ctx.WF;
    if (!WF || !WF.H || !WF.gw || !WF.gh || wy > 95) return 0;
    const { SX0, SZ0, SW, SD } = ctx;
    const gw = WF.gw, gh = WF.gh, H = WF.H;
    let occ = 0;
    const srcH = Math.max(wy, 2.0);
    for (let k = 1; k <= 3; k++) {
      const f = k * 0.25;
      const px = wx + (camFrame.camX - wx) * f;
      const pz = wz + (camFrame.camZ - wz) * f;
      const ix = clamp(Math.floor(((px - SX0) / SW) * gw), 0, gw - 1);
      const iz = clamp(Math.floor(((pz - SZ0) / SD) * gh), 0, gh - 1);
      const bh = H[iz * gw + ix];
      if (bh > srcH + 8) {
        const excess = clamp((bh - (srcH + 8)) / 42, 0, 1);
        if (excess > occ) occ = excess;
      }
    }
    return occ * smoothstep(0.28, 0.70, camFrame.zNorm);
  }

  /** Sample surrounding skyscraper canyon height for urban reverb & Venturi wind. */
  function sampleCanyonHeight(x, z) {
    const WF = ctx.WF;
    if (!WF || !WF.H || !WF.gw || !WF.gh) return 12;
    const { SX0, SZ0, SW, SD } = ctx;
    const ix0 = Math.floor(((x - SX0) / SW) * WF.gw);
    const iz0 = Math.floor(((z - SZ0) / SD) * WF.gh);
    let sum = 0, maxH = 0, cnt = 0;
    for (let dz = -4; dz <= 4; dz += 2) {
      const iz = iz0 + dz; if (iz < 0 || iz >= WF.gh) continue;
      for (let dx = -4; dx <= 4; dx += 2) {
        const ix = ix0 + dx; if (ix < 0 || ix >= WF.gw) continue;
        const h = WF.H[iz * WF.gw + ix];
        sum += h; if (h > maxH) maxH = h; cnt++;
      }
    }
    if (!cnt) return 12;
    return (sum / cnt) * 0.6 + maxH * 0.28;
  }

  /** Physical Direct-to-Reverb ratio: close focal micro objects stay dry/crisp, distant/occluded sounds carry canyon tail. */
  function computeReverbSend(normDist, occlusion, canyonH, isNight) {
    const canyonK = clamp((canyonH - 12) / 55, 0, 1);
    const base = lerp(0.09, 0.54, clamp(normDist * 0.72 + occlusion * 0.45, 0, 1));
    return clamp(base * (0.75 + canyonK * 0.55) + (isNight ? 0.12 : 0), 0.08, 0.78);
  }

  return {
    captureCamFrame,
    projectEntity,
    projectConsistClosest,
    sampleBuildingOcclusion,
    sampleCanyonHeight,
    computeReverbSend,
  };
}
