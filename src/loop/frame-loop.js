import * as THREE from 'three';
import { animate, stagger } from 'motion';

export async function initFrameLoop(ctx) {
  const {
    $, AIR_HELIS, AIR_JETS, ANIME, AQ, AVIATION_MESHES, BEACON, CAM, CEL, CELESTIAL, CEL_PASS, CFG, CITY_SCHED, CLOUDS, CLOUD_P, CL_PTR, CN, D, DYN, ENV, FT, GPU, GRADE, GRASS_K, JIT, LMAP, LMK_DETAIL, MOBILE, MODB, MODS, MOUSE, PICK, PITCH, PROF, RAIN_CELLS, REAL_BLDG, REAL_JETS, REDUCED, SA, SD, SH, SKY_UNI, STOPS, SW, SX0, SX1, SZ0, SZ1, TGROUPS, TILTS, TRAINS, TRAIN_MESHES, TREE_STATS, U, VMESH, VOL_ZREF, WF, WIND, _cTmp, _cVolMul, _invVP, _tgtV, _v4, airJetMesh, animeWorld, aoCam, applyCamera, applyQ, bloom, boatMesh, boltMesh, celWorldGeo, cfdBikeMesh, clock, clockEl, cloudMesh, cloudOvlPass, cloudU, cloudVeilMesh, cloudVeilU, composer, contrailMesh, depthCopy, drawMini, dust, dustMat, fallMat, falling, fillL, fitShadow, flashBeam, fmt, focus, getWibHour, gpuTimerBegin, gpuTimerEnd, grass, grassGeo, grassU, groundAt, gtao, gustAt, halton, heliBeamMesh, heliMesh, heliRotorMesh, hemi, jetGeo, jetLightGeo, loaderSet, moteMat, motes, ndc, ojolQueueMesh, ortho, pedMesh, persp, phaseEl, phaseOf, pklGlowMesh, placeRim, placeScrim, pm, project, ptrs, rain, rainMat, ray, renderCityShadow, renderDynShadow, renderer, resize, resolveHover, ribMesh, rimL, scene, sceneDepthTex, setCel, setOutline, setProj, shadowFrame, shadowFrameEnd, showTip, skyDome, smaa, sprayMesh, sscsPass, steamMesh, stepAQ, stepAirAndWater, stepBirds, stepFX, stepFlags, stepLivingCity, stepOutline, stepPeds, stepSnake, stepSweep, stepTraffic, stepTrain, stepWind, sun, taa, tick0, timeEl, tip, tipwrap, toXZ, toggleCel, toggleGray, umbMesh, unpin, updView, updateHUD, updateLabels, updateSignals, updateSky, updateTreeLOD, viewH, volPass, wakeMesh, windAt, windBase, worldBArch
  } = ctx;
const BENCH = window.__bench = { freeze: false, t: 0, cap: null };
let _rafId = 0, _lastRenderT = 0, _lastRafT = 0, _dispMs = 16.67, _dispN = 0, _airHiddenInCel = false, _wbIdleS = 0;
const _workSamples = [];
const _drawBufSz = new THREE.Vector2();
const _clRayPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -U.uClY.value);
const _clRayHit = new THREE.Vector3();
const _clRayTmp = new THREE.Vector3();
function raycastCloudAt(sx, sy) {
  if (!cloudMesh.visible || CLOUD_P.pointerMode === 'off') return null;
  const vpW = Math.max(1, innerWidth), vpH = Math.max(1, innerHeight);
  ndc.set(sx / vpW * 2 - 1, -(sy / vpH) * 2 + 1);
  ray.setFromCamera(ndc, ctx.state.cam);
  let planeY = U.uClY.value + 38, bestD = 1e9, hitIdx = -1, hitDirect = false;
  for (let i = 0; i < CN; i++) {
    const c = CLOUDS[i];
    if (c.alpha < 0.08) continue;
    const cy = c.baseY + c.effR * 0.24;
    _clRayTmp.set(c.x, cy, c.z);
    const dRay = ray.ray.distanceToPoint(_clRayTmp);
    if (dRay < c.effR * 1.38) {
      const camD = ray.ray.origin.distanceTo(_clRayTmp);
      if (camD < bestD) { bestD = camD; planeY = cy; hitIdx = i; hitDirect = (c.alpha > 0.15 && dRay < c.effR * 0.95); }
    }
  }
  _clRayPlane.constant = -planeY;
  if (!ray.ray.intersectPlane(_clRayPlane, _clRayHit)) return null;
  return { hit: _clRayHit, idx: hitIdx, direct: hitDirect };
}
function triggerCloudClickAt(sx, sy, isClickRelease) {
  const res = raycastCloudAt(sx, sy);
  if (!res || res.idx < 0 || !res.direct || cloudU.uOpacity.value <= 0.15) return false;
  CL_PTR.p.copy(res.hit);
  CL_PTR.clickP.copy(res.hit);
  CL_PTR.on = true;
  CL_PTR.idle = 0;
  CL_PTR.clickPulse = isClickRelease ? 1.0 : Math.max(CL_PTR.clickPulse || 0, 0.78);
  CL_PTR.w = Math.max(CL_PTR.w, isClickRelease ? 1.12 : 0.96);
  const st = CL_PTR.stamps[CL_PTR.si = (CL_PTR.si + 1) % 8];
  st.p.copy(res.hit);
  st.w = isClickRelease ? 1.15 : 0.96;
  CL_PTR.last.copy(res.hit);
  /* Klik langsung di awan badai aktif -> picu kilatan petir lokal interaktif di titik klik! */
  if (isClickRelease && res.idx >= 0) {
    const c = CLOUDS[res.idx];
    if (c && c.stormW > 0.30 && ctx.triggerStrikeAt) {
      ctx.triggerStrikeAt(c.fam, res.hit);
    }
  }
  return true;
}
ctx.onCloudPointerDown = (sx, sy) => triggerCloudClickAt(sx, sy, false);
ctx.onCloudClick = (sx, sy) => triggerCloudClickAt(sx, sy, true);
function freezeStaticMatrices() {
  const freezeObj = o => {
    if (!o || o.userData?.dyn || o.userData?.isTreeLOD) return;
    o.updateMatrixWorld(true);
    o.matrixAutoUpdate = false;
  };
  for (const m of REAL_BLDG) freezeObj(m);
  for (const m of MODS) freezeObj(m);
  for (const d of LMK_DETAIL) freezeObj(d.m);
  for (const m of PICK) freezeObj(m);
}
function scheduleNext() {
  if (ctx.state.__warming || ctx.state.contextLost || window.__pause || document.hidden) return;
  _rafId = requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (_rafId) { cancelAnimationFrame(_rafId); _rafId = 0; }
  } else if (!ctx.state.__warming && !ctx.state.contextLost && !window.__pause) {
    clock.getDelta();
    AQ.last = performance.now();
    _lastRenderT = 0;
    _lastRafT = 0;
    if (!_rafId) _rafId = requestAnimationFrame(tick);
  }
});
function tick(rafNow) {
  _rafId = 0;
  if (ctx.state.contextLost) return;
  /* Display-Hz-aware Adaptive FPS Cap: hanya aktif saat display refresh nyata jauh di atas fpsCap (mis. 120Hz ProMotion -> 60fps, atau SwiftShader -> 30fps). Nol drop frame di 60Hz/75Hz! */
  const nowP = typeof rafNow === 'number' ? rafNow : performance.now();
  if (_lastRafT > 0) {
    const rd = nowP - _lastRafT;
    if (rd > 3 && rd < 40 && _dispN < 24) {
      _dispMs = _dispN === 0 ? rd : (_dispMs * 0.8 + rd * 0.2);
      _dispN++;
    }
  }
  _lastRafT = nowP;
  if (!ctx.state.__warming && !BENCH.cap && CFG.fpsCap && CFG.fpsCap < 115) {
    const minMs = 1000 / CFG.fpsCap;
    const needCap = GPU.isSoftware || (_dispN >= 6 && _dispMs < (minMs - 2.5));
    if (needCap) {
      if (_lastRenderT && (nowP - _lastRenderT) < (minMs - 3.5)) {
        scheduleNext();
        return;
      }
      _lastRenderT = nowP;
    }
  }
  const _tWork0 = performance.now();
  if (PROF) ctx.state._pt = _tWork0;
  const dt = BENCH.freeze ? (clock.getDelta(), 0) : Math.min(0.05, clock.getDelta()), t = BENCH.freeze || BENCH.freezeT ? BENCH.t : clock.elapsedTime; ctx.state.frame++; /* freezeT: angin/air beku, kamera tetap berpegas seperti dipakai user */
  const vpW = Math.max(1, innerWidth), vpH = Math.max(1, innerHeight);
  const fullCel = CEL.cur > 0.99;
  U.uTime.value = t; ctx.state.simT += dt;
  if (ctx.state.PLAY) { ENV.hour = (ENV.hour + dt / 6) % 24; timeEl.value = ENV.hour; }
  CITY_SCHED.update(ENV.hour);
  { const ck = fmt(ENV.hour);
    const ph = phaseOf(ENV.hour);
    if (ck !== window.__lastCk) { clockEl.textContent = ck; window.__lastCk = ck; }
    if (ph !== window.__lastPh) { phaseEl.textContent = ph; window.__lastPh = ph; } }
  /* Integrasikan kamera & matriks proyeksi SEBELUM skyDome/CELESTIAL/orrery/lens-flare agar bebas 1-frame lag & Halton jitter lama! */
  { const w = REDUCED ? 60 : THREE.MathUtils.lerp(2.4, 9.5, THREE.MathUtils.smoothstep(t, 0.4, 3.4)), n = 3, h = dt / n;
    for (let s = 0; s < n; s++) for (const key of ['x', 'z', 'lz', 'yaw']) {
      const wk = key === 'lz' ? (REDUCED ? 60 : w * 0.74) : w; // zoom berpegas lebih halus seperti lensa sinema, pan tetap responsif
      const g = key === 'lz' ? Math.log(CAM.goal.zoom) : CAM.goal[key], c = key === 'lz' ? Math.log(CAM.cur.zoom) : CAM.cur[key];
      const v = CAM.vel[key] + (wk * wk * (g - c) - 2 * wk * CAM.vel[key]) * h; CAM.vel[key] = v; const nc = c + v * h;
      if (key === 'lz') CAM.cur.zoom = Math.exp(nc); else CAM.cur[key] = nc; }
    const dp = CAM.goal.proj - CAM.projLin;
    if (Math.abs(dp) > 1e-5) {
      const step = REDUCED ? 1 : dt / 0.48;
      CAM.projLin = Math.abs(dp) <= step ? CAM.goal.proj : CAM.projLin + Math.sign(dp) * step;
      const u = THREE.MathUtils.clamp(CAM.projLin, 0, 1);
      CAM.cur.proj = u * u * u * (u * (u * 6 - 15) + 10);
      CAM.vel.proj = dp;
    } else { CAM.projLin = CAM.goal.proj; CAM.cur.proj = CAM.goal.proj; CAM.vel.proj = 0; } }
  applyCamera();
  ctx.state.cam.updateMatrixWorld();
  const { L } = updateSky(dt);
  skyDome.position.copy(ctx.state.cam.position);
  const skyR = Math.max(500, ctx.state.cam.far * 0.86), orbDist = skyR * 0.92;
  /* CONSTANT ANGULAR SIZE di mode Perspektif: ukuran Matahari & Bulan di layar konstan (~4% tinggi layar) walau zoom in rapat ke jendela gedung! */
  const perspK = THREE.MathUtils.smoothstep(CAM.cur.proj, 0.15, 0.60);
  const orbScale = ctx.state.cam.isPerspectiveCamera
    ? orbDist * Math.tan(THREE.MathUtils.degToRad(Math.max(1.0, persp.fov) * 0.5)) * 0.088
    : orbDist * 0.036;
  skyDome.scale.setScalar(skyR);
  /* Infinite Skybox Sun & Moon (depth = 0.99999 di belakang seluruh kota, khusus Perspektif; di Ortho diserahkan ke Orrery macro!) */
  CELESTIAL.sunGroup.position.copy(ctx.state.cam.position).addScaledVector(CELESTIAL.sunDir, orbDist);
  CELESTIAL.sunGroup.scale.setScalar(orbScale);
  CELESTIAL.moonGroup.position.copy(ctx.state.cam.position).addScaledVector(CELESTIAL.moonDir, orbDist);
  CELESTIAL.moonGroup.scale.setScalar(orbScale);
  CELESTIAL.sunHalo.quaternion.copy(ctx.state.cam.quaternion);
  CELESTIAL.moonHalo.quaternion.copy(ctx.state.cam.quaternion);
  CELESTIAL.sunGroup.visible = perspK > 0.01 && CELESTIAL.sunCoreMat.uniforms.uVis.value > 0.01;
  CELESTIAL.moonGroup.visible = perspK > 0.01 && CELESTIAL.moonCoreMat.uniforms.uVis.value > 0.01;
  CELESTIAL.sunHaloMat.uniforms.uVis.value = CELESTIAL.sunCoreMat.uniforms.uVis.value * perspK;
  CELESTIAL.moonHaloMat.uniforms.uVis.value = CELESTIAL.moonCoreMat.uniforms.uVis.value * perspK;
  CELESTIAL.orrery.update({ sunDir: CELESTIAL.sunDir, moonDir: CELESTIAL.moonDir, warm: SKY_UNI.uWarmS.value, night: U.uNight.value, proj: CAM.cur.proj, zoom: CAM.cur.zoom, cam: ctx.state.cam });
  /* Proyeksikan posisi 3D Matahari & Bulan ke screen-UV memakai matriks kamera bersih frame ini! */
  { GRADE.uniforms.uAsp.value = vpW / vpH; GRADE.uniforms.uZoomG.value = CAM.cur.zoom;
    const projOrb = (grp, vis, warm, out) => {
      if (vis < 0.02) { out.set(-2, -2, 0, 0); return; }
      _v4.set(grp.position.x, grp.position.y, grp.position.z, 1).applyMatrix4(ctx.state.cam.matrixWorldInverse).applyMatrix4(ctx.state.cam.projectionMatrix);
      if (_v4.w <= 0) { out.set(-2, -2, 0, 0); return; }
      const sx = (_v4.x / _v4.w) * 0.5 + 0.5, sy = (_v4.y / _v4.w) * 0.5 + 0.5;
      const edgeF = THREE.MathUtils.smoothstep(1.35 - Math.max(Math.abs(sx - 0.5), Math.abs(sy - 0.5)), 0, 0.55);
      out.set(sx, sy, vis * edgeF, warm);
    };
    projOrb(CELESTIAL.sunGroup, CELESTIAL.sunCoreMat.uniforms.uVis.value, SKY_UNI.uWarmS.value, GRADE.uniforms.uSunScr.value);
    projOrb(CELESTIAL.moonGroup, CELESTIAL.moonCoreMat.uniforms.uVis.value, 0, GRADE.uniforms.uMoonScr.value); }
  /* titik asal berkas di layar dihitung di shaftAnchor() saat pass volumetrik di-render (matriks kamera final frame ini) */
  { const BU = volPass.blurMat.uniforms; BU.uJ.value = 0;
    const sy0 = CELESTIAL.sunDir.y; BU.uMix.value = (sy0 > 0 ? 1 - THREE.MathUtils.smoothstep(sy0, 0.10, 0.62) : 0) * (1 - U.uNight.value) * (1 - ENV.rainT * 0.7); }
  pm('sky+cam'); stepFX(dt); updView(); placeRim(); pm('applyCam/fx');
  { const p = CAM.cur.proj, camDist = ctx.state.cam === ortho ? D : persp.position.distanceTo(_tgtV.set(CAM.cur.x, 0, CAM.cur.z));
    const span = THREE.MathUtils.lerp(viewH(CAM.cur.zoom) * 0.707, Math.min(camDist * 0.55, viewH(CAM.cur.zoom) * 1.15), p);
    const fogK = THREE.MathUtils.lerp(1.0, 0.8, THREE.MathUtils.smoothstep(CAM.cur.zoom, 2.2, 16.0)); // fisika kabut kini sudah absolut (meter); ini cuma sentuhan artistik ringan, bukan lagi penentu
    U.uFogFar.value.x *= fogK; U.uFogFar.value.y *= fogK;
    U.uFogRef.value.set(camDist, span, 0); U.uFrameJ.value = (ctx.state.frame * 0.618034) % 1; }
  /* Volumetrik Crepuscular Shafts: tegas & rapi di Pagi (06:15-08:45) & Sore/Golden Hour (15:30-17:50), jernih tipis (14%) di siang, perak lembut di malam.
     Digerakkan oleh elevasi fisik asli Matahari (CELESTIAL.sunDir.y, bukan L.y yang dijepit >= 0.24!) & tidak pernah dimatikan AQ. */
  { const day = 1 - U.uNight.value;
    const sunY = CELESTIAL.sunDir.y;
    const horizK = THREE.MathUtils.smoothstep(sunY, -0.015, 0.045);
    const lowK = 1 - THREE.MathUtils.smoothstep(sunY, 0.04, 0.56);
    const goldenK = horizK * (0.25 + 0.75 * lowK) * (1 - THREE.MathUtils.smoothstep(sunY, 0.42, 0.66));
    const vk = Math.max(day * Math.max(goldenK, 0.14 * THREE.MathUtils.smoothstep(sunY, -0.015, 0.06)), U.uNight.value * 0.22) * (1 - ENV.rainT * 0.68) * (1 - U.uCel.value);
    AQ.volK += ((CFG.vol && !/novol/.test(location.search) ? 1 : 0) - AQ.volK) * (1 - Math.exp(-dt * 5)); if (AQ.volK < 0.005) AQ.volK = 0;
    U.uVolOn.value = !fullCel && U.uHeightTex.value && vk * AQ.volK > 0.02 ? 1 : 0;
    if (U.uSmogTex.value) U.uSmogP.value.w = GPU.tier >= 2 && U.uVolOn.value > 0.5 && AQ.lvl < 3 ? 2 : 1; /* [SMOG v2] stabil di AQ L0..L2 */
    U.uShadowBlend.value = 0;
    if (U.uVolOn.value) { U.uVolDir.value.copy(U.uCamBack.value).negate();
      const isPMv = THREE.MathUtils.smoothstep(ENV.hour, 11.5, 12.5);
      const volBase = U.uNight.value > 0.55 ? 0.45 * U.uNight.value : 1.60;
      /* Palet berkas bersih & cerah (champagne jernih pagi -> madu-ivory sore tanpa staining oranye-cokelat) */
      { const sc = sun.color, m = Math.max(sc.r, sc.g, sc.b, 1e-3), lk = lowK * lowK, hk = Math.pow(lowK, 3.0);
        const pr = 1.0;
        const pg = THREE.MathUtils.lerp(0.97 - 0.07 * lk, 0.95 - 0.13 * lk - 0.04 * hk, isPMv);
        const pb = THREE.MathUtils.lerp(0.92 - 0.14 * lk, 0.87 - 0.22 * lk + 0.04 * hk, isPMv);
        _cVolMul.setRGB(THREE.MathUtils.lerp(1, sc.r / m, 0.35) * pr, THREE.MathUtils.lerp(1, sc.g / m, 0.35) * pg, THREE.MathUtils.lerp(1, sc.b / m, 0.35) * Math.max(0.48, pb), THREE.SRGBColorSpace);
        U.uVolCol.value.set(m, m, m).multiplyScalar((1 - 0.62 * THREE.MathUtils.smoothstep(sunY, 0.38, 0.68)) * volBase * vk * AQ.volK * (0.88 + 0.38 * lowK * horizK)).multiply(_cVolMul); }
      { const ss = THREE.MathUtils.smoothstep, RU = volPass.rayMat.uniforms;
        const morning = (1 - isPMv) * horizK * (1 - ss(sunY, 0.06, 0.44)), evening = isPMv * horizK * (1 - ss(sunY, 0.04, 0.44));
        RU.uLowSunK.value = lowK * horizK * day;
        RU.uMist.value = (morning * 0.055 + evening * 0.038 + U.uSmog.value * 0.04) * (1 - ENV.rainT * 0.65) * (1 - U.uNight.value);
        RU.uVolN.value = CFG.volN || 20;
        /* Panjang raymarch proporsional terhadap tinggi gedung (95..250m) -> tidak menyapu langit kosong di atas atap */
        RU.uRayLen.value = THREE.MathUtils.clamp(viewH(Math.max(CAM.cur.zoom, VOL_ZREF)) * 0.68 * (1 + 0.18 * lowK), 95, 250);
        RU.uHRange.value = THREE.MathUtils.clamp(viewH(CAM.cur.zoom) * 0.75, 560, 2400);
        /* [C2] Lapisan haze celah awan aktif bersih saat ada awan */
        RU.uClHaze.value = (0.08 + 0.18 * goldenK + 0.04 * U.uSmog.value) * THREE.MathUtils.clamp(0.45 + CLOUD_P.haze * 0.75, 0.25, 1.35) * CLOUD_P.sunIntensity * (1 - U.uNight.value) * (1 - ENV.rainT * 0.42);
        /* [P3] udara semantik koridor jalan, tajuk pohon, & gang antar rumah -> mempertegas belahan berkas pagi & sore */
        RU.uSemK.value = (0.14 + 0.92 * goldenK) * (1 - U.uNight.value) * (1 - ENV.rainT * 0.6);
        const zScale = THREE.MathUtils.lerp(0.65, 1.0, THREE.MathUtils.smoothstep(CAM.cur.zoom, 0.35, 1.25));
        volPass.blurMat.uniforms.uLen.value = (0.024 + 0.032 * lowK * horizK) * zScale;
        moteMat.uniforms.uMoteK.value = THREE.MathUtils.clamp(goldenK * 1.3 + RU.uMist.value * 0.5, 0, 1);
        /* Ekstingsi ringan (0.042) -> menegaskan siluet berkas directional tanpa meredupkan kota */
        volPass.compMat.uniforms.uExtK.value = 0.042 * THREE.MathUtils.clamp(goldenK * 1.0 + RU.uMist.value * 0.4, 0.02, 1);
        const wv = U.uWind.value; RU.uMistOff.value.x += wv.x * dt * 0.03; RU.uMistOff.value.y += wv.y * dt * 0.03;
        const vhI = viewH(CAM.cur.zoom);
        RU.uVEye.value.set(CAM.cur.x, 0, CAM.cur.z).addScaledVector(U.uCamBack.value, vhI * 1.8);
        { const sp = Math.hypot(CAM.vel.x, CAM.vel.z) / Math.max(vhI, 1) + Math.abs(CAM.vel.lz) * 0.8 + Math.abs(CAM.vel.yaw || 0) * 0.5;
          const tgt = REDUCED ? 0 : THREE.MathUtils.clamp(sp * 1.6, 0, 1), st = RU.uStir.value;
          st.z += (tgt - st.z) * (1 - Math.exp(-dt * (tgt > st.z ? 6 : 0.8)));
          st.x += CAM.vel.x * dt * 0.009; st.y += CAM.vel.z * dt * 0.009;
          const dm = vhI * 0.08, clampM = v => THREE.MathUtils.clamp(v, -dm, dm);
          moteMat.uniforms.uMStir.value.set(clampM(-CAM.vel.x * 0.35 * st.z), clampM(-CAM.vel.z * 0.35 * st.z), st.z); }
        { let s = 0; const cs = U.uClSun.value, k = (U.uClY.value - 0) / Math.max(cs.y, 0.2), qx = CAM.cur.x + cs.x * k, qz = CAM.cur.z + cs.z * k, R0 = Math.max(vhI * 0.35, 60);
          for (const c of U.uCl.value) { if (c.w <= 0) continue; const d = Math.max(0, Math.hypot(qx - c.x, qz - c.y) - R0 * 0.5) / Math.max(c.z, 1); s = Math.max(s, c.w * (1 - THREE.MathUtils.smoothstep(d, 0.25, 1.0))); }
          SA.cov = (SA.cov ?? s) + (s - (SA.cov ?? s)) * (1 - Math.exp(-dt * 1.5));
          const cv = SA.cov, gain = (1 - 0.30 * cv) * (1 + 1.5 * cv * (1 - cv));
          U.uVolCol.value.multiplyScalar(gain); volPass.blurMat.uniforms.uLen.value *= 1 + 0.45 * cv * (1 - cv) * 4;
          { const FU = volPass.fanMat.uniforms, CU = volPass.compMat.uniforms, clOp = THREE.MathUtils.clamp(cloudU.uOpacity.value / 0.55, 0, 1) * (cloudMesh.visible ? 1 : 0);
            if (U.uFlash.value > 0.02) U.uVolCol.value.add(_cTmp.setRGB(0.55, 0.72, 1.15).multiplyScalar(U.uFlash.value * 0.42));
            const fanK = (0.14 + 0.18 * lowK * horizK) * (1 + 0.45 * cv * (1 - cv) * 4) * (1 + 0.28 * clOp);
            CU.uFanCol.value.copy(U.uVolCol.value).multiplyScalar(fanK);
            /* Matikan uGlow sudut layar di mode Ortho (tidak ada bola matahari di balik tepi layar ortho); sisakan khusus Perspektif! */
            const isPerspG = THREE.MathUtils.smoothstep(CAM.cur.proj, 0.15, 0.65);
            CU.uGlow.value = ((0.06 + 0.12 * lowK) * horizK * (1 - SA.pk * 0.85) * (1 - ENV.rainT * 0.6) + U.uNight.value * 0.10) * (1 - 0.55 * cv) * isPerspG;
            FU.uFanLen.value = THREE.MathUtils.lerp(0.085, 0.175, THREE.MathUtils.smoothstep(CAM.cur.zoom, 0.35, 1.35)) * (0.78 + 0.36 * lowK);
            FU.uClOp.value = clOp; FU.uFanN.value = GPU.tier === 0 || AQ.lvl >= 2 ? 12 : 16;
            const pxM = vpH * renderer.getPixelRatio() / Math.max(1, viewH(CAM.cur.zoom)), shK = day * (1 - ENV.rainT * 0.8);
            const giZ = THREE.MathUtils.smoothstep(CAM.cur.zoom, 0.45, 1.15);
            CU.uBR.value = THREE.MathUtils.clamp(7 * pxM, 6, 64); CU.uGIj.value = 0;
            CU.uGI.value = 0.055 * shK * (1 - 0.5 * cv) * giZ * (1 - U.uCel.value);
            CU.uShG.value = 0.14 * shK * (1 - 0.5 * cv) * giZ * (1 - U.uCel.value);
            CU.uShTint.value.setRGB(THREE.MathUtils.lerp(0.90, 0.88, lowK), THREE.MathUtils.lerp(0.95, 0.89, lowK), 1.06);
            CU.uRimCol.value.copy(sun.color).multiplyScalar(0.035 * (1 + 1.5 * lowK)); } } } } }
  const z = CAM.cur.zoom, pProj = CAM.cur.proj, ppmNow = vpH / Math.max(1, viewH(z));
  U.uZoom.value = z; U.uPpm.value = ppmNow;
  // LOD berbasis ukuran piksel nyata (ppm = px/m) & culling jarak kontinu saat transisi perspektif
  const inCelPre = CEL.cur > 0.35;
  pm('vol'); if (!inCelPre) updateTreeLOD(); pm('treeLOD');
  window.__roofDetail.forEach(m => m.visible = true); /* [FIX KONSISTENSI ZOOM] detail atap tidak padam di zoom terjauh */
  /* Sinkronkan uCamXZ & uCullR buat smooth radial fade di shader -> NOL pop kotak 420m saat pan/zoom + pangkas draw calls! */
  U.uCamXZ.value.set(CAM.cur.x, CAM.cur.z);
  { const vh0 = viewH(z), asp0 = vpW / vpH, vr = Math.max(240, vh0 * 3.2), p2 = pProj * pProj, closeR = Math.max(70, vh0 * 1.35);
    const orthoR = Math.hypot(vh0 * asp0 * 0.56, vh0 / Math.sin(PITCH) * 0.56) + 240;
    /* ortho: tepi dalam fade (uCullR × 0,78 di shader) selalu di LUAR pojok layar -> tidak ada lingkaran detail fasad saat zoom out */
    U.uCullR.value = THREE.MathUtils.lerp(orthoR / 0.74 + 40, vr + 160, p2);
    const modKey = Math.round(CAM.cur.x / 16) + ',' + Math.round(CAM.cur.z / 16) + ',' + Math.round(ppmNow * 24) + ',' + (inCelPre ? 1 : 0) + ',' + Math.round(pProj * 10);
    if (modKey !== window.__modKey) { window.__modKey = modKey;
      for (let i = 0; i < MODS.length; i++) { const m = MODS[i], d = m.userData; const dCam = Math.hypot(d.c[0] - CAM.cur.x, d.c[1] - CAM.cur.z);
        const hideInCel = inCelPre && d.bldgMod;
        const maxR = THREE.MathUtils.lerp(orthoR + d.cell * 0.72, vr + d.cell * 0.78 + (d.cell > 500 ? vr * 0.7 : 0), p2);
        const pMin = d.minZ * (GPU.tier ? 1 : 1.25);
        const vis = !hideInCel && (m.visible ? (ppmNow > pMin * 0.88 && dCam < maxR * 1.08) : (ppmNow > pMin && dCam < maxR));
        m.visible = vis;
        if (d.cast !== undefined) {
          const castOn = m.castShadow ? (ppmNow > d.castZ * 0.88) : (ppmNow > d.castZ);
          m.castShadow = vis && d.cast && castOn && (!d.closeCast || dCam < closeR + d.cell * 0.55);
        } }
      for (let i = 0; i < LMK_DETAIL.length; i++) {
        const d = LMK_DETAIL[i], m = d.m, dCam = Math.hypot(d.cx - CAM.cur.x, d.cz - CAM.cur.z);
        const maxR = THREE.MathUtils.lerp(orthoR + 520, vr + 560, p2);
        const pMin = d.minZ * (GPU.tier ? 1 : 1.25);
        const vis = !inCelPre && (m.visible ? (ppmNow > pMin * 0.90 && dCam < maxR * 1.08) : (ppmNow > pMin && dCam < maxR));
        m.visible = vis;
        m.castShadow = vis && (m.castShadow ? ppmNow > d.castZ * 0.90 : ppmNow > d.castZ);
      } } }
  for (const ST of ctx.state.ELEVST) if (ST.roof) { const o = 1 - 0.9 * THREE.MathUtils.smoothstep(z, 4.5, 6.5), m = ST.roof.material, tr = o < 0.99; m.opacity = o; m.depthWrite = o > 0.97; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } }
  grassU.uGH.value = THREE.MathUtils.smoothstep(z, 2.6, 5.8); grass.visible = !inCelPre && z > 2.6; falling.visible = !inCelPre && z > 2.2; dustMat.uniforms.uDA.value = 0; dust.visible = false; moteMat.uniforms.uMA.value = THREE.MathUtils.smoothstep(z, 1.6, 2.6); motes.visible = !inCelPre && z > 1.6 && U.uNight.value < 0.9; moteMat.uniforms.uPxM.value = viewH(z) / vpH; fallMat.uniforms.uGH.value = THREE.MathUtils.smoothstep(z, 2.2, 3.2);
  { /* rumpun menutup jejak layar di tanah (persegi sempit hasil proyeksi iso 35°), bukan cakram uGS 140 m yang kehilangan tepi saat zoom dekat.
         Lebar helai dikompensasi dengan kerapatan rumpun/m² supaya bentang tipis tidak terbaca renggang */
    const vh = viewH(z), asp = vpW / vpH, sp = Math.sin(PITCH), yaw = CAM.cur.yaw;
    grassU.uGXZ.value.set(Math.cos(yaw), -Math.sin(yaw)); grassU.uGFW.value.set(Math.sin(yaw), Math.cos(yaw));
    const W2 = vh * asp * 0.5 * 1.06 + 6, D2 = vh / sp * 0.5 * 1.06 + 6;
    grassU.uGS.value.set(W2 * 2, D2 * 2); const dens = CFG.grass * GRASS_K * 0.35 / Math.max(1, W2 * 2 * D2 * 2); /* 12 helai/rumpun, ±35% sel jatuh di hijau */
    grassU.uGW.value = Math.max(0.032, 0.09 * Math.min(2.6, Math.pow(Math.max(dens, 0.2) / 3.1, -0.55)));
    grassU.uGC.value.set(Math.round(CAM.cur.x / 4) * 4, 0, Math.round(CAM.cur.z / 4) * 4);
    /* [GRASS v2] level grid dunia: sel c0·2^L sehingga jumlah sel AABB jejak layar ≤ anggaran; t = fraksi level untuk rumpun yang tumbuh */
    if (grass.visible) {
      const c0 = 0.5, N = Math.max(1, CFG.grass || 1), gx = grassU.uGXZ.value, gf = grassU.uGFW.value;
      const hx = W2 * Math.abs(gx.x) + D2 * Math.abs(gf.x), hz = W2 * Math.abs(gx.y) + D2 * Math.abs(gf.y);
      const rawLf = Math.log2(Math.max(1e-6, Math.sqrt(Math.max(0, 4 * hx * hz) / (N * 0.8)) / c0));
      const Lf = Number.isFinite(rawLf) ? Math.max(0, Math.min(13, rawLf)) : 0;
      let Lv = Math.ceil(Lf - 1e-6), cL = c0, nx = 1, nz = 1;
      for (;;) {
        if (!Number.isFinite(Lv) || Lv > 13) { Lv = 13; cL = c0 * (2 ** Lv); nx = Math.max(1, Math.ceil(2 * hx / cL) + 2); nz = Math.max(1, Math.ceil(2 * hz / cL) + 2); break; }
        cL = c0 * (2 ** Lv);
        nx = Math.ceil(2 * hx / cL) + 2;
        nz = Math.ceil(2 * hz / cL) + 2;
        if (!Number.isFinite(nx) || !Number.isFinite(nz) || nx * nz <= N || Lv >= 13) break;
        Lv++;
      }
      const gCnt = Number.isFinite(nx * nz) ? Math.min(N, Math.max(0, nx * nz)) : 0;
      grassU.uGL.value.set(c0 * (2 ** Lf), Lv - Lf, Lv, c0); grassU.uGO.value.set(Math.floor((CAM.cur.x - hx) / cL) - 1, Math.floor((CAM.cur.z - hz) / cL) - 1, nx, nz);
      grassGeo.instanceCount = gCnt;
    } }
  // sim
  pm('mods/lod'); const nv = stepTraffic(dt); pm('traffic'); stepTrain(dt); pedMesh.visible = !inCelPre && z > 0.88; if (z > 0.85 && ctx.state.frame % 2 === 0) stepPeds(dt * 2);
  if (!fullCel) { stepLivingCity(dt); stepAirAndWater(dt, t); _airHiddenInCel = false; }
  else if (!_airHiddenInCel) { stepAirAndWater(0, t); _airHiddenInCel = true; }
  pm('train+peds'); if (ctx.state.frame % 2 === 0) { stepBirds(dt * 2, t); stepFlags(t, dt * 2); } U.uHazeT.value = t * 0.02; stepWind(dt, t); stepSnake(dt, t);
  if (BEACON.m) { const n = U.uNight.value, on = (t % 1.2) < 0.18; BEACON.m.visible = n > 0.3 || ENV.rainT > 0.5; BEACON.m.material.color.setRGB(on ? 1 : 0.25, on ? 0.16 : 0.03, on ? 0.1 : 0.02).multiplyScalar(on ? 3 : 1); } if (ctx.state.frame % 6 === 0) updateSignals();
  /* [STYLE 02 GOLDEN DECK + STYLE 03 NIGHT ANVIL: WIND CAP 0.3–0.5 MAKS, SPAWN FADE-IN + FLATTEN 2.25->1.05..1.50, PROCEDURAL SWAY!]: */
  { const P = CLOUD_P, W = U.uWind.value;
    const baseAn = P.windDir == null ? (Math.atan2(W.y, W.x) + 0.12 + U.uVeer.value * 0.35) : THREE.MathUtils.degToRad(P.windDir);
    const wCos = Math.cos(baseAn), wSin = Math.sin(baseAn);
    /* Kunci kecepatan angin awan tenang & monumental (0.12..0.32 maks, adveksi halus -> NOL angin ngebut / boiling!) */
    const rawSpd = Number.isFinite(P.windSpeed) ? P.windSpeed : 0.24;
    const effWindSpd = rawSpd <= 0.001 ? 0 : THREE.MathUtils.clamp(rawSpd, 0.12, 0.32);
    const worldBias = THREE.MathUtils.clamp((W.z - 0.5) * 0.04, -0.02, 0.04);
    const windMul = effWindSpd <= 0 ? 0 : THREE.MathUtils.clamp(effWindSpd + worldBias, 0.12, 0.32);
    const nightExp = THREE.MathUtils.clamp(Number.isFinite(P.nightExposure) ? P.nightExposure : 0.40, 0.30, 0.50);
    cloudU.uClWOff.value.x += wCos * windMul * 0.36 * dt;
    cloudU.uClWOff.value.z += wSin * windMul * 0.36 * dt;
    cloudU.uClWindV.value.set(wCos, wSin, windMul);
    /* Sinkronkan semua parameter Style 02/03 + angin tenang + nightExposure 0.3–0.5 */
    const pmInt = P.pointerMode === 'off' ? -1 : (P.pointerMode === 'pull' ? 0 : 1);
    cloudU.uClShapeP.value.set(P.density, P.edgeSoftness, Math.min(P.detailFolds, 1.45), P.turbulence);
    cloudU.uClDynP.value.set(P.sway * (0.68 + windMul * 0.35), P.pointerSize, pmInt, windMul);
    cloudU.uClLightP.value.set(P.sunIntensity, P.haze, nightExp, cloudU.uStormK.value);

    const padX = 80, padZ = 80, spanX = SW - padX * 2, spanZ = SD - padZ * 2;
    /* Gerakkan 8 awan utama (0..7) perlahan & monumental + reset spawn fade-in & detailFolds <= 1.45 saat wrap masuk slab */
    for (let f = 0; f < 8; f++) {
      const hero = CLOUDS[f], rcF = RAIN_CELLS[f];
      if (hero.anchorX == null) { hero.anchorX = hero.x; hero.anchorZ = hero.z; hero.mergeX = 0; hero.mergeZ = 0; hero.mergeTarget = -1; }
      const fAn = baseAn + Math.sin(t * 0.016 + hero.mPh) * hero.mAmp;
      const gustMod = 1.0 + 0.05 * Math.sin(t * 0.14 + hero.ph) + (rcF ? (rcF.str * 0.03 + (rcF.stK || 0) * 0.04) : 0);
      const heroSpd = effWindSpd <= 0 ? 0 : THREE.MathUtils.clamp(windMul * (hero.windVar || 1.0) * gustMod, 0.12, 0.32);
      const driftV = heroSpd * 3.0;
      const dx = Math.cos(fAn) * driftV * dt, dz = Math.sin(fAn) * driftV * dt;
      let wx = 0, wz = 0;
      if (hero.anchorX + dx > SX1 - padX) { wx = -spanX; wz = (Math.random() - 0.5) * 360; }
      else if (hero.anchorX + dx < SX0 + padX) { wx = spanX; wz = (Math.random() - 0.5) * 360; }
      if (hero.anchorZ + dz > SZ1 - padZ) { wz = -spanZ; wx += (Math.random() - 0.5) * 280; }
      else if (hero.anchorZ + dz < SZ0 + padZ) { wz = spanZ; wx += (Math.random() - 0.5) * 280; }
      const wrapped = (wx !== 0 || wz !== 0);
      const nHx = hero.anchorX + dx + wx, nHz = hero.anchorZ + dz + wz;
      if (nHx < SX0 + padX || nHx > SX1 - padX) wx = Math.max(SX0 + padX, Math.min(SX1 - padX, nHx)) - (hero.anchorX + dx);
      if (nHz < SZ0 + padZ || nHz > SZ1 - padZ) wz = Math.max(SZ0 + padZ, Math.min(SZ1 - padZ, nHz)) - (hero.anchorZ + dz);
      hero.anchorX += dx + wx;
      hero.anchorZ += dz + wz;
      if (wrapped) {
        /* Muncul baru di tepi masuk: skala 0.25..0.40, flatten 2.4 -> 0.7..1.7, density 0.45 -> 1.5..2.0, edge 2.5 -> 1.25..1.85, detail folds 0.85..1.45 */
        hero.mergeX = 0; hero.mergeZ = 0; hero.mergeTarget = -1;
        hero.spawnT = 0;
        hero.alpha = 0;
        hero.scaleBase = 0.25 + Math.random() * 0.15;
        hero.rad = hero.scaleBase * 560;
        hero.curScale = hero.scaleBase;
        hero.velScale = 0;
        hero.curFlat = 2.40;
        hero.flatTarget = 0.70 + Math.random() * 1.00;
        hero.curDens = 0.45;
        hero.densTarget = 1.50 + Math.random() * 0.50;
        hero.curEdge = 2.50;
        hero.edgeTarget = 1.25 + Math.random() * 0.60;
        hero.detTarget = 0.85 + Math.random() * 0.60;
        hero.curDet = hero.detTarget * 0.76;
        hero.swayVar = 0.55 + Math.random() * 0.90;
        hero.swayFreq = 0.78 + Math.random() * 0.46;
        hero.stormSeed = 3.0 + Math.random() * 90.0;
        for (let sIdx = 8; sIdx < CN; sIdx++) {
          if (CLOUDS[sIdx].fam === f) {
            const sat = CLOUDS[sIdx];
            sat.spawnT = 0; sat.alpha = 0;
            sat.curOffX = sat.offX; sat.curOffZ = sat.offZ;
            sat.scaleBase = 0.25 + Math.random() * 0.06;
            sat.rad = sat.scaleBase * 560;
            sat.curScale = sat.scaleBase; sat.velScale = 0;
            sat.curFlat = 2.40; sat.flatTarget = 0.75 + Math.random() * 0.90;
            sat.curDens = 0.45; sat.densTarget = 1.50 + Math.random() * 0.50;
            sat.curEdge = 2.50; sat.edgeTarget = 1.25 + Math.random() * 0.60;
            sat.detTarget = 0.85 + Math.random() * 0.60; sat.curDet = sat.detTarget * 0.76;
            sat.swayVar = 0.60 + Math.random() * 0.88;
          }
        }
      }
      hero.x = hero.anchorX + (hero.mergeX || 0);
      hero.z = hero.anchorZ + (hero.mergeZ || 0);
    }
    /* Badai attraction + koalesensi BERBATAS KECEPATAN FISIK (<= 5.5 m/s hero, <= 6.5 m/s satelit -> NOL awan meluncur/teleport saat menyatu!)
       + histeresis pasangan & jarak bahu-ke-bahu agar AABB tidak saling menabrak / flip depth! */
    for (let f = 0; f < 8; f++) {
      const hero = CLOUDS[f];
      let tgtMX = 0, tgtMZ = 0;
      const stPull = THREE.MathUtils.smoothstep(hero.stormW, 0.20, 0.95);
      if (stPull > 0.01) {
        let nearIdx = -1, nearD = 760;
        /* Histeresis: pertahankan target koalesensi aktif hingga menjauh > 880 m agar tidak bolak-balik ganti pasangan */
        if (hero.mergeTarget != null && hero.mergeTarget >= 0 && hero.mergeTarget !== f) {
          const prev = CLOUDS[hero.mergeTarget];
          if (prev && (prev.stormW || 0) > 0.15 && prev.alpha > 0.25) {
            const pd = Math.hypot(prev.anchorX - hero.anchorX, prev.anchorZ - hero.anchorZ);
            if (pd < 880) { nearIdx = hero.mergeTarget; nearD = pd; }
          }
        }
        if (nearIdx < 0) {
          for (let m = 0; m < 8; m++) {
            if (m === f) continue;
            const om = CLOUDS[m];
            if ((om.stormW || 0) < 0.20 || om.alpha < 0.25) continue;
            const d = Math.hypot(om.anchorX - hero.anchorX, om.anchorZ - hero.anchorZ);
            if (d < nearD && (om.scaleBase > hero.scaleBase || (om.scaleBase === hero.scaleBase && m < f))) {
              nearD = d; nearIdx = m;
            }
          }
        }
        hero.mergeTarget = nearIdx;
        if (nearIdx >= 0) {
          const nearC = CLOUDS[nearIdx];
          const minSep = ((hero.effR || hero.rad) + (nearC.effR || nearC.rad)) * 0.88;
          const excess = Math.max(0, nearD - minSep);
          const pullW = 0.42 * stPull * (1 - THREE.MathUtils.smoothstep(nearD, 280, 880) * 0.40);
          const moveD = Math.min(180, excess * pullW);
          const invD = nearD > 1e-3 ? (1 / nearD) : 0;
          tgtMX = (nearC.anchorX - hero.anchorX) * invD * moveD;
          tgtMZ = (nearC.anchorZ - hero.anchorZ) * invD * moveD;
        }
      } else {
        hero.mergeTarget = -1;
      }
      /* Velocity-capped exponential step: maksimal 5.5 m/s -> mendekat kalem & organik tanpa pernah melompat! */
      const dmx = tgtMX - (hero.mergeX || 0), dmz = tgtMZ - (hero.mergeZ || 0);
      const dmLen = Math.hypot(dmx, dmz);
      if (dmLen > 1e-4) {
        const easeStep = dmLen * Math.min(1, dt * 0.14);
        const capStep = Math.min(dmLen, Math.min(easeStep, 5.5 * dt));
        const scM = capStep / dmLen;
        hero.mergeX = (hero.mergeX || 0) + dmx * scM;
        hero.mergeZ = (hero.mergeZ || 0) + dmz * scM;
      }
      hero.x = hero.anchorX + (hero.mergeX || 0);
      hero.z = hero.anchorZ + (hero.mergeZ || 0);
    }
    for (let i = 8; i < CN; i++) {
      const c = CLOUDS[i], hero = CLOUDS[c.fam];
      if (c.curOffX == null) { c.curOffX = c.offX; c.curOffZ = c.offZ; }
      const origD = Math.max(1, Math.hypot(c.offX, c.offZ));
      const minSatD = Math.min(origD, ((hero.effR || hero.rad) + (c.effR || c.rad)) * 0.80);
      const stSat = THREE.MathUtils.smoothstep(hero.stormW, 0.15, 0.95);
      const tgtD = THREE.MathUtils.lerp(origD, Math.max(origD * 0.54, minSatD), stSat);
      const satRatio = tgtD / origD;
      const tgtOX = c.offX * satRatio, tgtOZ = c.offZ * satRatio;
      /* Velocity-capped satellite glide (<= 6.5 m/s): menyatu ke bahu induk dengan halus, BUKAN meluncur 150 m/s! */
      const sox = tgtOX - c.curOffX, soz = tgtOZ - c.curOffZ;
      const sLen = Math.hypot(sox, soz);
      if (sLen > 1e-4) {
        const sEase = sLen * Math.min(1, dt * 0.14);
        const sStep = Math.min(sLen, Math.min(sEase, 6.5 * dt));
        const scS = sStep / sLen;
        c.curOffX += sox * scS;
        c.curOffZ += soz * scS;
      }
      const swayK = THREE.MathUtils.lerp(1.0, 0.48, stSat);
      c.x = hero.x + c.curOffX + Math.sin(t * 0.022 + c.ph) * 14 * swayK;
      c.z = hero.z + c.curOffZ + Math.cos(t * 0.019 + c.ph) * 14 * swayK;
    }

    /* Animasi skala (Cerah 0.25..0.40 -> Hujan membesar dikit -> Badai lebih besar) + transisi kondensasi awal -> bentuk prosedural variatif */
    const h = ENV.hour;
    const todConv = THREE.MathUtils.smoothstep(h, 6.0, 14.5) * (1 - 0.28 * THREE.MathUtils.smoothstep(h, 18.5, 22.0));
    const todScale = 0.94 + 0.08 * todConv;
    const scaleOver = P.scale != null ? THREE.MathUtils.clamp(+P.scale, 0.25, 0.40) : null;
    const densMul = (Number.isFinite(P.density) ? P.density : 1.75) / 1.75;
    const edgeMul = (Number.isFinite(P.edgeSoftness) ? P.edgeSoftness : 1.50) / 1.50;
    const detMul  = Math.min(Number.isFinite(P.detailFolds) ? P.detailFolds : 1.15, 1.45) / 1.15;
    for (let i = 0; i < CN; i++) {
      const c = CLOUDS[i], hero = CLOUDS[c.fam], rcF = RAIN_CELLS[c.fam];
      const tgtR = Math.min(1, rcF ? rcF.str : 0);
      const tgtS = Math.min(1, rcF ? (rcF.stK || 0) : 0);
      /* Transisi cuaca tenang & bertahap per awan (~5-7 dtk tumbuh menjadi Night Anvil, NOL kejutan!) */
      const stagger = 1.0 / (1.0 + (c.wxDelay || 0) * 1.45);
      const wxSpd = (ENV.wxMode === 1 ? 0.42 : (ENV.wxMode !== 0 ? 0.26 : 0.18)) * stagger;
      c.rainW += (tgtR - c.rainW) * Math.min(1, dt * wxSpd);
      c.stormW += (tgtS - c.stormW) * Math.min(1, dt * (wxSpd * 0.85));

      /* Integrasi adveksi lipatan & sway SUPER TENANG & MONUMENTAL (0.10 local u/dtk -> NOL angin ngebut / boiling!) */
      const cSpd = effWindSpd <= 0 ? 0 : THREE.MathUtils.clamp(windMul * (c.windVar || 1.0) * (1.0 + 0.04 * c.rainW + 0.06 * c.stormW), 0.12, 0.32);
      const advRate = cSpd * 0.36;
      c.wOffX = ((c.wOffX || 0) + wCos * advRate * dt) % 4000;
      c.wOffZ = ((c.wOffZ || 0) + wSin * advRate * dt) % 4000;
      c.upY   = ((c.upY || 0) + (0.008 + 0.010 * c.rainW + 0.018 * c.stormW) * (0.7 + cSpd) * dt) % 4000;
      c.swayPh = ((c.swayPh || 0) + (0.08 + 0.06 * cSpd) * (c.swaySpd || 1.0) * dt) % 6283.185;

      const breathe = 0.96 + 0.06 * Math.sin(t / c.per * 6.283 + c.ph);
      const clearScale = THREE.MathUtils.clamp((scaleOver ?? (c.scaleBase || 0.32)) * todScale * breathe, 0.25, 0.40);
      const sFr = (c.seed * 1.73) % 1;
      const rainScale = THREE.MathUtils.clamp(clearScale * (1.0 + (0.12 + 0.06 * sFr) * THREE.MathUtils.smoothstep(c.rainW, 0.0, 0.90)), 0.25, 0.46);
      /* Badai Night Anvil (03): skala tepat 0.20..0.32 sesuai proporsi Trio Night Anvil (tinggi menjulang, padat tanpa bloat!) */
      const normBase = THREE.MathUtils.clamp(((c.scaleBase || 0.32) - 0.25) / 0.15, 0, 1);
      const stormScale = THREE.MathUtils.clamp((0.20 + 0.12 * normBase) * (0.97 + 0.06 * Math.sin(t / c.per * 6.283 + c.ph)), 0.20, 0.32);
      const stBlend = THREE.MathUtils.smoothstep(c.stormW, 0.0, 0.90);
      const tgtScale = THREE.MathUtils.lerp(rainScale, stormScale, stBlend);
      const omega = (ENV.wxMode === 1 ? 0.65 : 0.48) * stagger;
      const accS = omega * omega * (tgtScale - c.curScale) - 2.0 * omega * 0.98 * c.velScale;
      c.velScale += accS * dt;
      c.curScale = THREE.MathUtils.clamp(c.curScale + c.velScale * dt, 0.20, 0.48);

      c.rad = (scaleOver ?? c.scaleBase) * 560;
      c.effR = c.curScale * 560;
      c.baseY = U.uClY.value + c.yOff - c.rainW * 16.0 - c.stormW * 12.0;

      /* Siklus Muncul -> Matang Variatif:
         - Cerah/Hujan: Flatten 2.40 -> 0.70..1.70, Density 0.45 -> 1.50..2.00, Edge 2.50 -> 1.25..1.85, Detail 0.85..1.45
         - Badai Night Anvil: tinggi tegak 2-tingkat sq 0.86..1.08 & density padat 1.75..2.20, NOL gepeng / tipis di tepi peta! */
      c.spawnT = Math.min(c.spawnDur || 7.2, (c.spawnT || 0) + dt);
      const spawnP = c.spawnT / Math.max(c.spawnDur || 7.2, 0.5);
      const spawnAlpha = THREE.MathUtils.smoothstep(spawnP, 0.0, 0.48);
      const spawnMorph = THREE.MathUtils.smoothstep(spawnP, 0.04, 1.0);
      const baseFlatTgt = THREE.MathUtils.clamp(c.flatTarget || 1.18, 0.70, 1.70);
      const stormFlatTgt = THREE.MathUtils.clamp(0.86 + (baseFlatTgt - 0.70) * 0.22, 0.86, 1.08);
      const matureFlat = THREE.MathUtils.lerp(baseFlatTgt, stormFlatTgt, stBlend);
      const baseDensTgt = THREE.MathUtils.clamp(c.densTarget || 1.75, 1.50, 2.00);
      const matureDens = THREE.MathUtils.lerp(baseDensTgt, Math.max(1.75, baseDensTgt * 1.08), stBlend);

      /* Fade-out alpha lembut di bibir terluar peta TANPA pernah menggepengkan atau menipiskan bentuk awan (anti-shredding!) */
      const dE = Math.min(c.x - SX0, SX1 - c.x, c.z - SZ0, SZ1 - c.z);
      const edgeVis = THREE.MathUtils.smoothstep(dE, 55, 165);
      const fA = edgeVis * spawnAlpha;
      c.alpha += (fA - c.alpha) * Math.min(1, dt * (fA > c.alpha ? 2.4 : 2.0));

      const goalFlat = THREE.MathUtils.lerp(2.40, matureFlat, spawnMorph);
      const goalDens = THREE.MathUtils.lerp(0.45, matureDens, spawnMorph) * densMul;
      const goalEdge = THREE.MathUtils.lerp(2.50, THREE.MathUtils.clamp(c.edgeTarget || 1.50, 1.25, 1.85), spawnMorph) * edgeMul;
      const baseDet  = THREE.MathUtils.clamp(c.detTarget || 1.15, 0.85, 1.45);
      const goalDet  = THREE.MathUtils.clamp(THREE.MathUtils.lerp(baseDet * 0.76, baseDet, spawnMorph) * detMul, 0.50, 1.45);

      const smK = Math.min(1, dt * 1.45);
      c.curFlat = (c.curFlat ?? 2.40) + (goalFlat - (c.curFlat ?? 2.40)) * smK;
      c.curDens = (c.curDens ?? 0.45) + (goalDens - (c.curDens ?? 0.45)) * smK;
      c.curEdge = (c.curEdge ?? 2.50) + (goalEdge - (c.curEdge ?? 2.50)) * smK;
      c.curDet  = (c.curDet  ?? baseDet * 0.72) + (goalDet - (c.curDet ?? baseDet * 0.72)) * smK;

      /* Relaksasi aspect halus saat hujan/badai agar perut awan & tirai hujan elips menyatu sempurna */
      const liveAsp = THREE.MathUtils.lerp(c.aspect, THREE.MathUtils.clamp(c.aspect, 0.88, 1.16), Math.max(c.rainW, c.stormW));
      /* Bayangan awan bercahaya (siang kuat hangat-sejuk, malam halus saat bulan tinggi!) */
      const shW = (0.36 + c.rainW * 0.12 + c.stormW * 0.12) * (c.role === 0 ? 1.0 : 0.78);
      const moonSh = U.uNight.value * THREE.MathUtils.smoothstep(CELESTIAL.moonDir.y, 0.14, 0.65) * 0.12;
      U.uCl.value[i].set(c.x, c.z, c.effR, shW * Math.max(1 - U.uNight.value, moonSh) * c.alpha);
      cloudU.uClMeta.value[i].set(c.baseY, c.seed, Math.cos(c.dirA), Math.sin(c.dirA));
      cloudU.uClState.value[i].set(c.rainW, c.stormW, c.alpha, c.mirror * liveAsp);
      cloudU.uClAnim.value[i].set(c.wOffX, c.wOffZ, c.upY, c.swayPh);
      cloudU.uClExtra.value[i].set(c.curFlat, c.swayVar || 1.0, c.swayFreq || 1.0, c.stormSeed || c.seed);
    }
  }
  /* Tetap 100% solid di 500 m, 200 m, DAN 100 m zoom (hanya memudar halus saat masuk street-level <= 50 m!) */
  cloudU.uOpacity.value = 1 - THREE.MathUtils.smoothstep(z, 1.65, 2.75);
  { const A = cloudVeilU.uVeilAdv.value, dtV = Math.min(0.1, dt || 0), P = CLOUD_P;
    const cSpd = Math.max(0.05, P.cirrusSpeed ?? 1.0);
    const vSpd = 1.9 * cSpd * (0.72 + U.uWind.value.z * 0.35 + ENV.stormT * 0.25);
    A.x = (A.x - 0.92 * vSpd * dtV) % 80000; A.y = (A.y + 0.39 * vSpd * dtV) % 80000;
    const hV = ENV.hour;
    const goldRise = THREE.MathUtils.smoothstep(hV, 15.5, 17.0) * (1 - THREE.MathUtils.smoothstep(hV, 18.8, 20.0));
    cloudVeilU.uVeilDiurnal.value = THREE.MathUtils.clamp(1.0 + goldRise * 0.22 - U.uNight.value * 0.10, 0.78, 1.25);
    cloudVeilU.uCirP1.value.set(Math.max(0, P.cirrusOpacity ?? 0.92), Math.max(0.1, P.cirrusDensity ?? 1.0), Math.max(0.3, P.cirrusLength ?? 1.0), cSpd);
    cloudVeilU.uCirP2.value.set(Math.max(0.1, P.cirrusCycle ?? 1.0), Math.max(0, P.cirrusCurl ?? 0.85), Math.max(0, P.cirrusHalo ?? 0.90), 0); }
  cloudVeilU.uVeilK.value = (1 - THREE.MathUtils.smoothstep(z, 0.92, 1.65)) * Math.max(0.55, 1 - ENV.rainT * 0.28 - ENV.stormT * 0.38) * Math.max(0, CLOUD_P.cirrusOpacity ?? 0.92);
  cloudMesh.visible = cloudU.uOpacity.value > 0.004;
  cloudVeilMesh.visible = cloudVeilU.uVeilK.value > 0.02;
  steamMesh.visible = false;
  U.uRainC.value.set(CAM.cur.x, 0, CAM.cur.z); const vh = viewH(z), rSpan = Math.max(vh * 2.2, vh * (vpW / vpH) * 1.45); U.uRainBox.value.set(rSpan, Math.max(140, vh * 0.38), rSpan);
  rainMat.uniforms.uLen.value = THREE.MathUtils.clamp(vh / 42, 6, 36); rainMat.uniforms.uPx.value = vh / vpH * THREE.MathUtils.lerp(1, 0.45, pProj);
  /* [INTERAKTIF POINTER MODE PART / CARVE + KLIK BURST + 8-STAMP TRAIL (size 4.5, trailLife 0.44)]
     Raycast presisi ke ketinggian pusat visual awan yang sedang dibidik -> ramping, tetap responsif untuk hover & klik interaktif! */
  { const P = CLOUD_P, active = cloudMesh.visible && MOUSE.in && MOUSE.x >= 0 && P.pointerMode !== 'off';
    let hitValid = false;
    if (active) {
      const res = raycastCloudAt(MOUSE.x, MOUSE.y);
      if (res) {
        const kC = 1 - Math.exp(-dt * 18);
        CL_PTR.p.lerp(res.hit, CL_PTR.on ? kC : 1);
        hitValid = true;
      }
    }
    CL_PTR.on = hitValid;
    CL_PTR.down = ptrs.size > 0 && ctx.state.dragMoved <= 4;
    CL_PTR.clickPulse = Math.max(0, (CL_PTR.clickPulse || 0) - dt * 1.55);
    /* Jika kursor diparkir diam (>1.3 dtk tanpa klik), lepaskan carve pelan biar kursor diam tak melubangi awan yang lewat! */
    const moved = Math.hypot(MOUSE.x - (CL_PTR.mx ?? MOUSE.x), MOUSE.y - (CL_PTR.my ?? MOUSE.y));
    CL_PTR.mx = MOUSE.x; CL_PTR.my = MOUSE.y;
    CL_PTR.idle = (!hitValid || moved > 0.8 || CL_PTR.down || CL_PTR.clickPulse > 0.05) ? 0 : Math.min(4, (CL_PTR.idle || 0) + dt);
    const idleKeep = 1 - THREE.MathUtils.smoothstep(CL_PTR.idle, 1.3, 2.2);
    const pulseW = CL_PTR.clickPulse > 0.01 ? Math.pow(CL_PTR.clickPulse, 0.72) * 1.12 : 0;
    const hoverW = hitValid ? (CL_PTR.down ? 1.06 : 0.72 * idleKeep) : 0;
    const tgtW = Math.max(hoverW, pulseW);
    if (!hitValid && pulseW > 0.01) CL_PTR.p.copy(CL_PTR.clickP);
    CL_PTR.w += (tgtW - CL_PTR.w) * Math.min(1, dt * (tgtW > CL_PTR.w ? 14 : 6.5));
    if (hitValid && P.trailLife > 0 && CL_PTR.p.distanceTo(CL_PTR.last) > 10) {
      const st = CL_PTR.stamps[CL_PTR.si = (CL_PTR.si + 1) % 8];
      st.p.copy(CL_PTR.p);
      st.w = CL_PTR.w;
      CL_PTR.last.copy(CL_PTR.p);
    }
    const decay = dt / Math.max(P.trailLife, 0.05) * 0.6;
    for (let k = 0; k < 8; k++) {
      const st = CL_PTR.stamps[k];
      st.w = Math.max(0, st.w - decay);
      cloudU.uClTrail.value[k].set(st.p.x, st.p.y, st.p.z, P.trailLife > 0 ? st.w : 0);
    }
    U.uClPtr.value.set(CL_PTR.p.x, CL_PTR.p.y, CL_PTR.p.z, CL_PTR.w);
    /* Radius carve di ruang dunia untuk cloudShade & godrays (tersinkron ramping dengan pointerSize 4.5!) */
    U.uClPtrRad.value = (0.80 + P.pointerSize * 0.60 * CL_PTR.w) * 7.6;
  }

  // sapuan angin kursor (pohon, rumput, air, pita angin pendek)
  stepSweep(dt, t, vh, z);
  pm('birds/flags/wind/clouds/mouse');
  // hover
  if ((MOUSE.dirty || ctx.state.candN > 0) && ptrs.size === 0 && ctx.state.frame % 2 === 0) { MOUSE.dirty = resolveHover(); }
  const active = ctx.state.pinnedF >= 0 ? ctx.state.pinnedF : ctx.state.hoverF; U.uHoverId.value = active; U.uHoverAmt.value = 0; U.uHoverAmt2.value = 0;
  setOutline(active); stepOutline(dt);
  U.uSrcMode.value += (ctx.state.SRC_GOAL - U.uSrcMode.value) * Math.min(1, dt * 6); GRADE.uniforms.uNight.value = U.uNight.value; GRADE.uniforms.uWet.value = U.uWet.value;
  animeWorld.update({
    t, dt, CEL, cam: ctx.state.cam, ortho, D, CAM, z, pProj, viewH,
    warm: GRADE.uniforms.uWarm.value, dpr: CFG.dpr, innerHeight: vpH
  });
  /* TRUE INDEPENDENT DUAL-WORLD SWAP: World A (Realism PBR) <-> World B (Independent Non-PBR Illustration Engine!) */
  {
    const inCel = CEL.cur > 0.35;
    for (const m of REAL_BLDG) m.visible = !inCel;
    if (window.__brandSigns) window.__brandSigns.visible = !inCel && ppmNow > 0.58;
    for (const G of TGROUPS) for (const parts of G.lods) for (const im of parts) im.visible = !inCel;
    for (const k in VMESH) VMESH[k].visible = !inCel;
    pedMesh.visible = !inCel && z > 0.88;
    if (inCel) {
      umbMesh.visible = cfdBikeMesh.visible = ojolQueueMesh.visible = pklGlowMesh.visible = sprayMesh.visible = boatMesh.visible = wakeMesh.visible = false;
      for (const m of AVIATION_MESHES) m.visible = false;
    }
    const tMs = TRAIN_MESHES || TRAINS.meshes || [];
    for (let i = 0; i < tMs.length; i++) tMs[i].visible = !inCel && tMs[i].count > 0;
    cloudMesh.visible = !inCel && cloudU.uOpacity.value > 0.004;
    cloudVeilMesh.visible = !inCel && cloudVeilU.uVeilK.value > 0.02;
    cloudOvlPass.enabled = cloudMesh.visible || cloudVeilMesh.visible || contrailMesh.visible || rain.visible || boltMesh.visible || flashBeam.visible;
    steamMesh.visible = !inCel && U.uSteam.value > 0.015;
    for (const j of REAL_JETS) j.visible = !inCel;
    worldBArch.update({ active: inCel, z });
    celWorldGeo.update({ active: inCel, dt, t, z, camX: CAM.cur.x, camZ: CAM.cur.z, camYaw: CAM.cur.yaw });
    /* Otomatis lepas VRAM World-B setelah 45 detik idle penuh di Realism */
    if (CEL.on || CEL.loading || CEL.cur > 0.001) {
      _wbIdleS = 0;
    } else if (ctx.worldB && CEL.cur < 0.001 && CEL.wipe === 0) {
      _wbIdleS += dt;
      if (_wbIdleS >= 45) {
        _wbIdleS = 0;
        ctx.disposeWorldB?.();
        DYN.scanF = -999;
        SH.needStatic = true;
      }
    }
  }
  /* Fit shadow cascade + whole-city bake + static/dynamic cache AFTER all LOD/visibility/sim updates and BEFORE TAA Halton jitter! */
  fitShadow(L);
  renderCityShadow(L, !!SH.needStatic);
  shadowFrame();
  { const SL = SH.A || sun;
    if (SL.shadow.map && (SH.refreshed || !U.uShadowTex.value)) {
      SL.updateMatrixWorld(); SL.target.updateMatrixWorld(); SL.shadow.updateMatrices(SL);
      U.uShadowTex.value = SL.shadow.map.texture; U.uShadowMat.value.copy(SL.shadow.matrix);
      U.uShadowTexel.value = 1 / Math.max(1024, CFG.shadow);
      U.uShadowNrmBias.value = Math.min(1.1, Math.max(0.18, (SH.SA / Math.max(1024, CFG.shadow)) * 0.75));
    } }
  pm('shadowfit');
  // [INTERACTIVE TILT-SHIFT v17 — RESTORED FULL f1fbb85 OPTICS + LIVE HOVER & 3D CLICK-TO-FOCUS!]
  focus.clickPulse = Math.max(0, (focus.clickPulse || 0) - dt * 1.8);
  if (focus.lockTimer > 0 && ctx.state.pinnedF < 0) {
    focus.lockTimer -= dt;
    if (focus.lockTimer <= 0) { focus.lockTimer = 0; focus.lockF = -1; focus.lockWorld = null; focus.lockY = null; }
  }
  const clampFocus = v => Number.isFinite(v) ? THREE.MathUtils.clamp(v, 0.08, 0.92) : 0.5;
  const focusF = active >= 0 ? active : ctx.state.rawHoverF;
  const fk = focusF >= 0 ? FT[focusF].kind : '';
  const hasLock = ctx.state.pinnedF >= 0 || focus.lockF >= 0 || !!focus.lockWorld || focus.lockY !== null;
  if (ctx.state.pinnedF >= 0) {
    const F = FT[ctx.state.pinnedF], [, sy] = project(F.c[0], F.top * 0.45, F.c[1]);
    focus.goal = clampFocus(1 - sy / vpH);
  } else if (focus.lockF >= 0) {
    const F = FT[focus.lockF], [, sy] = project(F.c[0], F.top * 0.45, F.c[1]);
    focus.goal = clampFocus(1 - sy / vpH);
  } else if (focus.lockWorld) {
    const [, sy] = project(focus.lockWorld.x, focus.lockWorld.y || 0, focus.lockWorld.z);
    focus.goal = clampFocus(1 - sy / vpH);
  } else if (focus.lockY !== null) {
    focus.goal = clampFocus(focus.lockY);
  } else if (focusF >= 0 && (fk === 'b' || fk === 'm' || fk === 'hi' || fk === 'l')) {
    const F = FT[focusF], [, sy] = project(F.c[0], F.top * 0.45, F.c[1]);
    focus.goal = clampFocus(1 - sy / vpH);
  } else if (MOUSE.in && MOUSE.type !== 'touch' && MOUSE.y >= 0) {
    focus.goal = clampFocus(1 - MOUSE.y / vpH);
  } else {
    focus.goal = 0.5;
  }
  if (!Number.isFinite(focus.cur)) focus.cur = 0.5;
  const focusSpd = focus.clickPulse > 0.05 ? 10.5 : 6.8;
  focus.cur += (focus.goal - focus.cur) * (REDUCED ? 1 : 1 - Math.exp(-focusSpd * dt));
  /* Diorama zooms (20m-100m) pertahankan tilt-shift optis penuh; overview 200m-500m tetap lembut sinematik tanpa blur kasar! */
  const farEase = THREE.MathUtils.lerp(0.32, 1.0, THREE.MathUtils.smoothstep(z, 0.28, 0.85));
  const str = THREE.MathUtils.clamp(THREE.MathUtils.mapLinear(z, 0.75, 3.6, 1.0, 0.18), 0.18, 1.0) * farEase * THREE.MathUtils.lerp(1.0, 0.68, pProj) * (1.0 - U.uCel.value * 0.85);
  const bandCur = Math.max(0.13, CFG.tilt.band + (hasLock || focusF >= 0 || (MOUSE.in && MOUSE.type !== 'touch') ? 0 : 0.045) + (1.0 - farEase) * 0.12 - focus.clickPulse * 0.025);
  const scrimVal = 1.0 - U.uCel.value * 0.5;
  if (GRADE.uniforms.uFocus) GRADE.uniforms.uFocus.value = focus.cur;
  if (GRADE.uniforms.uBand) GRADE.uniforms.uBand.value = bandCur;
  if (GRADE.uniforms.uPersp) GRADE.uniforms.uPersp.value = pProj;
  if (GRADE.uniforms.uStr) GRADE.uniforms.uStr.value = str;
  if (GRADE.uniforms.uScrim) GRADE.uniforms.uScrim.value = scrimVal;
  TILTS.forEach(p => {
    if (!p?.uniforms) return;
    if (p.uniforms.uFocus) p.uniforms.uFocus.value = focus.cur;
    if (p.uniforms.uStr) p.uniforms.uStr.value = str;
    if (p.uniforms.uScrim) p.uniforms.uScrim.value = scrimVal;
    if (p.uniforms.uBand) p.uniforms.uBand.value = bandCur;
  });
  if (ctx.state.tipF >= 0) { let tx, ty; if (ctx.state.tipF === ctx.state.pinnedF) { const F = FT[ctx.state.tipF], [ax, ay] = project(F.c[0], F.top, F.c[1]); tx = ax + 18; ty = ay - 20; } else { tx = MOUSE.x + 18; ty = MOUSE.y + 16; }
    tx = Math.max(12, Math.min(tx, vpW - 300)); ty = Math.max(110, Math.min(ty, vpH - (ctx.state.tipH || 180) - 12));
    ctx.state.tipPos[0] += (tx - ctx.state.tipPos[0]) * (REDUCED ? 1 : 0.35); ctx.state.tipPos[1] += (ty - ctx.state.tipPos[1]) * (REDUCED ? 1 : 0.35); tipwrap.style.transform = `translate(${ctx.state.tipPos[0].toFixed(1)}px,${ctx.state.tipPos[1].toFixed(1)}px)`; }
  pm('hover/outline/focus'); if (ctx.state.frame % 2 === 0) updateLabels(); if (ctx.state.frame % 2 === 0) updateHUD(); if (ctx.state.frame % 4 === 0) drawMini(); pm('labels/hud/mini');
  /* TAA aktif kontinu di ortho & perspektif: simpan projectionMatrix BERSIH (tanpa Halton jitter) untuk post-TAA CloudOverlayPass agar awan 100% anteng & nol goyang! */
  { const useT = JIT.on && !CFG.fastMobile; taa.enabled = useT;
    JIT.projClean.copy(ctx.state.cam.projectionMatrix);
    JIT.invProjClean.copy(ctx.state.cam.projectionMatrixInverse);
    if (useT) { ctx.state.cam.updateMatrixWorld(); JIT.vp.multiplyMatrices(ctx.state.cam.projectionMatrix, ctx.state.cam.matrixWorldInverse);
      if (volPass.unjitteredVP) volPass.unjitteredVP.copy(JIT.vp);
      if (JIT.had && Math.abs(JIT.vp.determinant()) > 1e-12) { taa.res.uniforms.uRe.value.multiplyMatrices(JIT.vpPrev, _invVP.copy(JIT.vp).invert()); const tp = _v4.set(CAM.cur.x, 0, CAM.cur.z, 1).applyMatrix4(JIT.vp); taa.res.uniforms.uZ.value = Math.abs(tp.w) > 1e-6 ? tp.z / tp.w : 0; } else taa.valid = false;
      const pAnim = Math.abs(CAM.projLin - CAM.goal.proj) > 1e-4;
      const rot = Math.abs(CAM.cur.yaw - JIT.yaw) > 2e-4, panMov = (ctx.state.cam === persp || U.uVolOn.value > 0.5) && (Math.abs(CAM.vel.x) > 0.6 || Math.abs(CAM.vel.z) > 0.6);
      const zVelK = rot || pAnim ? 0 : THREE.MathUtils.clamp(Math.abs(CAM.vel.lz) * 16.0, 0, 1);
      taa.res.uniforms.tDepth.value = sceneDepthTex; taa.res.uniforms.uDepthOn.value = BENCH.noDepth ? 0 : 1;
      taa.res.uniforms.uZoomVel.value = zVelK;
      taa.res.uniforms.uA.value = pAnim ? 0.62 : rot ? 0.2 : panMov ? 0.14 : 0.085;
      taa.out.uniforms.uK.value = 0.0; JIT.yaw = CAM.cur.yaw; JIT.vpPrev.copy(JIT.vp); JIT.had = true;
      const k = (JIT.k++ % 8) + 1, jScale = 1.0 - 0.50 * zVelK, jx = (halton(k, 2) - 0.5) * jScale, jy = (halton(k, 3) - 0.5) * jScale, e = ctx.state.cam.projectionMatrix.elements;
      renderer.getDrawingBufferSize(_drawBufSz);
      const jw = Number.isFinite(_drawBufSz.x) && _drawBufSz.x > 0 ? _drawBufSz.x : vpW;
      const jh = Number.isFinite(_drawBufSz.y) && _drawBufSz.y > 0 ? _drawBufSz.y : vpH;
      if (ctx.state.cam.isOrthographicCamera) { e[12] += 2 * jx / jw; e[13] += 2 * jy / jh; }
      else { e[8] += 2 * jx / jw; e[9] += 2 * jy / jh; }
      ctx.state.cam.projectionMatrixInverse.copy(ctx.state.cam.projectionMatrix).invert();
      aoCam.projectionMatrix.copy(ctx.state.cam.projectionMatrix); aoCam.projectionMatrixInverse.copy(ctx.state.cam.projectionMatrixInverse); }
    else { JIT.had = false; if (volPass.unjitteredVP) volPass.unjitteredVP.multiplyMatrices(ctx.state.cam.projectionMatrix, ctx.state.cam.matrixWorldInverse); } }
  if (!ctx.state.__warming) __liveF++;
  {
    sscsPass.enabled = AQ.lvl < 2 && GPU.tier > 0 && U.uCel.value < 0.99 && !CFG.fastMobile && (ctx.state.__warming || __liveF > 3);
    if (CEL_PASS) CEL_PASS.enabled = CEL.cur > 0.002 || CEL.wipe > 0.001;
    if (sscsPass.enabled) {
      const sDir = sun.userData.dir || U.uSunDir.value;
      sscsPass.uniforms.uSunView.value.copy(sDir).transformDirection(ctx.state.cam.matrixWorldInverse).normalize();
      sscsPass.uniforms.uProj.value.copy(ctx.state.cam.projectionMatrix);
      sscsPass.uniforms.uInvProj.value.copy(ctx.state.cam.projectionMatrixInverse);
    }
    if (U.uVolOn.value >= 0.5) {
      volPass.rayMat.uniforms.uInvProj.value.copy(ctx.state.cam.projectionMatrixInverse);
      volPass.rayMat.uniforms.uCamWorld.value.copy(ctx.state.cam.matrixWorld);
      volPass.rayMat.uniforms.uCamPos.value.copy(ctx.state.cam.position);
      volPass.rayMat.uniforms.uIsOrtho.value = ctx.state.cam.isOrthographicCamera ? 1 : 0;
    }
    GRADE.uniforms.uInvProj.value.copy(ctx.state.cam.projectionMatrixInverse); GRADE.uniforms.uCamWorldG.value.copy(ctx.state.cam.matrixWorld); /* [ATMOS v3] heat haze dunia */
  }
  if (gtao) {
    gtao.enabled = Boolean(CFG.ao && !CFG.fastMobile && U.uCel.value < 0.99 && AQ.aoK * (1 - U.uCel.value) > 0.005);
    if (gtao.enabled) {
      const aoRad = THREE.MathUtils.clamp(viewH(z) * 0.028, 2.6, 12.5);
      gtao.gtaoMaterial.uniforms.radius.value = aoRad;
      gtao.gtaoMaterial.uniforms.thickness.value = aoRad * 0.92;
      gtao.gtaoMaterial.uniforms.tDepth.value = sceneDepthTex;
      gtao.pdMaterial.uniforms.tDepth.value = sceneDepthTex;
    }
  }
  pm('taa'); renderDynShadow(); pm('dynsh');
  const _gpuTimed = !ctx.state.__warming && gpuTimerBegin?.();
  try { composer.render(); } finally { if (_gpuTimed) gpuTimerEnd?.(); }
  shadowFrameEnd(); if (BENCH.cap) BENCH.cap(); pm('composer');
  const _workMs = performance.now() - _tWork0;
  if (_workSamples.length < 32) _workSamples.push(_workMs);
  stepAQ(); ctx.state.fpsAcc += dt; ctx.state.fpsN++; if (ctx.state.fpsAcc > 0.5) { if ($('#fps')) $('#fps').textContent = Math.round(1000 / (AQ.real || 16.7)); /* fps nyata dari performance.now; dt simulasi di-clamp */ if ($('#sv')) $('#sv').textContent = nv.toLocaleString('id-ID'); ctx.state.fpsAcc = 0; ctx.state.fpsN = 0; }
  if (!ctx.state.__warming && !window.__pause) scheduleNext(); else if (window.__pause) window.__resume = () => { window.__pause = false; scheduleNext(); };
}

ctx.state.__warming = false; let __liveF = 0;
loaderSet('Menyiapkan pencahayaan, atmosfer & bayangan…', 0.94); await tick0();
if (/gray/.test(location.search)) toggleGray(true);
resize(); updateSky(1); applyCamera(); updView(); fitShadow(sun.userData.dir); placeRim(); updateTreeLOD(true);
freezeStaticMatrices();
/* [FAST COLD-BOOT] Pre-kompilasi HANYA material yang aktif di tampilan awal (tidak memaksa 400+ mesh tersembunyi/rain/LOD jauh),
   lalu beri 1 frame compositor breath agar ANGLE/Metal tidak pernah memblokir main thread! */
const __wt0 = performance.now();
try {
  if (renderer.compileAsync) {
    await Promise.race([renderer.compileAsync(scene, ortho), new Promise(r => setTimeout(r, 6000))]);
  } else {
    renderer.compile(scene, ortho);
  }
  loaderSet('Menyiapkan frame pertama…', 0.97);
  await new Promise(r => requestAnimationFrame(r));
  window.__compileMs = Math.round(performance.now() - __wt0); const __pu0 = performance.now();
  /* [PERF] pre-upload terukur 8–97 s di headless (sinkron finish() menahan loading) -> MATI default, hanya ?preup untuk eksperimen */
  if (/[?&]preup/.test(location.search)) { const fc = [], texs = new Set(), rtW = new THREE.WebGLRenderTarget(4, 4), prevRT = renderer.getRenderTarget(), sAU = renderer.shadowMap.autoUpdate, sNU = renderer.shadowMap.needsUpdate;
    const addT = v => { if (v && v.isTexture && !v.isRenderTargetTexture && !v.isVideoTexture) texs.add(v); };
    for (const k in U) addT(U[k] && U[k].value);
    const ic = [], dr = new Map();
    scene.traverse(o => { if (o.frustumCulled) { o.frustumCulled = false; fc.push(o); }
      if (o.isInstancedMesh && o.count > 1) { ic.push(o, o.count); o.count = 1; }
      const gm = o.geometry; if (gm && !dr.has(gm) && (o.isMesh || o.isLine || o.isPoints)) { dr.set(gm, [gm.drawRange.start, gm.drawRange.count]); gm.setDrawRange(0, o.isPoints ? 1 : o.isLine ? 2 : 3); }
      const ms = Array.isArray(o.material) ? o.material.slice() : o.material ? [o.material] : []; if (o.customDepthMaterial) ms.push(o.customDepthMaterial);
      for (const m of ms) { for (const k in m) addT(m[k]); if (m.uniforms) for (const k in m.uniforms) addT(m.uniforms[k] && m.uniforms[k].value); } });
    for (const t of texs) { try { renderer.initTexture(t); } catch (e) {} }
    renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false;
    try { renderer.setRenderTarget(rtW); renderer.render(scene, ortho); } finally { renderer.setRenderTarget(prevRT); renderer.shadowMap.autoUpdate = sAU; renderer.shadowMap.needsUpdate = sNU; rtW.dispose(); for (const o of fc) o.frustumCulled = true; for (let i = 0; i < ic.length; i += 2) ic[i].count = ic[i + 1]; for (const [gm, [a, b]] of dr) gm.setDrawRange(a, b); } renderer.getContext().finish(); }
  window.__preupMs = Math.round(performance.now() - __pu0);
} catch (e) { console.warn('[Boot compileAsync]', e); }
/* FULL-PIPELINE WARMUP GATE: render 1 frame senyap agar pass post-process siap sebelum #loader dibuka, dengan yield rAF */
ctx.state.__warming = true;
try {
  tick();
} catch (err) {
  console.error('[Warmup tick error]', err);
} finally {
  ctx.state.__warming = false;
}
await new Promise(r => requestAnimationFrame(r));
loaderSet('Menyiapkan tampilan…', 0.99); await tick0();
if (document.fonts && document.fonts.ready) { try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 700))]); } catch (e) {} }
await tick0();
loaderSet('Siap', 1);
{
  let _revealed = false;
  const finishReveal = () => {
    if (_revealed) return;
    _revealed = true;
    const ld = $('#loader');
    if (LMAP.redraw && ctx.state.cam.isOrthographicCamera) { try { LMAP.redraw(ctx.state.cam); } catch (e) {} }
    if (!REDUCED) {
      try {
        const r0 = performance.now(), cx = CAM.cur.x, cz = CAM.cur.z, R1 = viewH(CAM.cur.zoom) * Math.max(1, Math.max(1, innerWidth) / Math.max(1, innerHeight)) * 0.8 + 320, hasI = 'intensity' in sun.shadow, shI = hasI ? sun.shadow.intensity : 1;
        U.uRise.value.set(0, cx, cz, 260);
        const rise = () => { const k = Math.min(1, (performance.now() - r0) / 1700), e = 1 - Math.pow(1 - k, 3); U.uRise.value.x = e * R1; if (hasI) sun.shadow.intensity = shI * (0.25 + 0.75 * e);
          if (k < 1) requestAnimationFrame(rise); else { U.uRise.value.x = 1e9; if (hasI) sun.shadow.intensity = shI; } };
        requestAnimationFrame(rise);
      } catch (e) { U.uRise.value.x = 1e9; }
    }
    if (ld) { ld.classList.add('reveal'); setTimeout(() => { try { LMAP.dispose?.(); } catch (e) {} ld.remove(); }, REDUCED ? 0 : 1700); }
    try { animate('.ui', { opacity: [0, 1], scale: [REDUCED ? 1 : 0.92, 1] }, { delay: stagger(0.08, { startDelay: REDUCED ? 0.15 : 0.9 }), type: 'spring', stiffness: 420, damping: 22 }); } catch (e) { document.querySelectorAll('.ui').forEach(el => { el.style.opacity = '1'; }); }
    try { placeScrim(); } catch (e) {}
  };
  /* Hard failsafe: #loader tidak boleh pernah terkunci permanen di "OK" walau tab sempat throttled / backgrounded atau ada error pasca-warmup */
  const _revealFailsafe = setTimeout(() => {
    if (!_revealed) {
      console.warn('[JakSim] Loader reveal failsafe triggered after OK');
      if (!_rafId && !ctx.state.contextLost) { try { scheduleNext(); } catch (e) {} }
      finishReveal();
    }
  }, 3500);
  requestAnimationFrame(async () => {
    try {
      /* [LOADER v2] 1) GERBANG FRAME STABIL RINGKAS (maks 1.5s, 4 frame stabil -> boot jauh lebih responsif!) */
      _workSamples.length = 0;
      clock.getDelta();
      try { tick(); } catch (err) { console.error('[Reveal tick error]', err); }
      const ft = []; let wasHidden = document.hidden;
      { let last = performance.now(), ok = 0; const g0 = last;
        while (performance.now() - g0 < 1500) {
          await new Promise(r => requestAnimationFrame(r));
          if (document.hidden) wasHidden = true;
          const n = performance.now(), d = n - last; last = n; ft.push(d);
          if (ft.length > 3) { const sr = ft.slice(1).sort((x, y) => x - y), md = sr[sr.length >> 1]; if (d < Math.max(md * 1.5, 24)) { if (++ok >= 4) break; } else ok = 0; }
        }
      }
      /* 2) BENCHMARK NYATA berbasis WORK-TIME (bebas jebakan 60Hz VSync 16.7ms -> promosi & demosi perangkat akurat di Mac/iPhone/Android!) */
      const fs = ft.slice(1).sort((x, y) => x - y), med = fs.length ? fs[fs.length >> 1] : 16.7;
      const ws = _workSamples.slice(1).sort((x, y) => x - y), workMed = ws.length ? ws[ws.length >> 1] : med;
      window.__gateMs = { med: +med.toFixed(1), workMed: +workMed.toFixed(1), n: ft.length };
      if (!AQ.off && !wasHidden && !document.hidden) {
        try {
          const capMs = 1000 / Math.max(15, CFG.fpsCap || 60);
          if (med > Math.max(55, capMs * 1.85)) applyQ(3);
          else if (med > Math.max(40, capMs * 1.45)) applyQ(2);
          else if (med > Math.max(30, capMs * 1.20)) applyQ(1);
        } catch (err) { console.error('[Reveal applyQ error]', err); }
      }
      try { if (!/[?&]q=/.test(location.search) && !/[?&]tier=/.test(location.search)) { let pr = JSON.parse(localStorage.getItem(GPU.pk) || 'null');
          if (!pr || pr.base !== GPU.base) pr = { base: GPU.base, adj: 0, cap: GPU.cap ?? (MOBILE ? 1 : 3) };
          if (!wasHidden && !document.hidden) {
            if (med > 36 && GPU.tier > 0) { if ((pr.bad = (pr.bad || 0) + 1) >= 2) { pr.adj = GPU.tier - 1 - GPU.base; pr.cap = GPU.tier - 1; pr.bad = 0; } } else pr.bad = 0;
            if (workMed < 6.5 && med < 20 && GPU.tier < pr.cap && ws.length >= 4) pr.adj = GPU.tier + 1 - GPU.base;
          }
          pr.ms = +med.toFixed(1); pr.workMs = +workMed.toFixed(1); pr.at = Date.now(); localStorage.setItem(GPU.pk, JSON.stringify(pr)); } } catch (e) {}
      /* 3) REVEAL: animasi transisi cepat tanpa tidur buatan 800ms! */
      { const w = 220 - (performance.now() - (LMAP.doneAt || 0)); if (!REDUCED && w > 0) await new Promise(r => setTimeout(r, w)); }
      const tNow = performance.now();
      AQ.t0 = AQ.last = tNow; AQ.acc = AQ.n = AQ.bad = AQ.good = 0; AQ.real = 16.7; AQ.live = true;
    } catch (err) {
      console.error('[Reveal gate error]', err);
    } finally {
      clearTimeout(_revealFailsafe);
      finishReveal();
    }
  });
}
window.__dio = { AIR_JETS, AIR_HELIS, jetGeo, jetLightGeo, CLOUDS, cloudU, volPass, cloudVeilMesh, smaa, ribMesh, stepWind, WF, windBase, GAMBIR: ctx.state.GAMBIR, TRAINS, MODS, STOPS, WIND, dustMat, moteMat, dust, motes, gustAt, windAt, THREE, sun, fillL, rimL, hemi, taa, SH, bloom, GRADE, CEL, CELESTIAL, animeWorld, celWorldGeo, worldBArch, REAL_BLDG, CEL_PASS, ANIME, setCel, toggleCel, CFG, CAM, ENV, FT, TREE_STATS, TGROUPS, AQ, GPU, applyQ, updateTreeLOD, toggleGray, MODB, groundAt, scene, composer, renderer, U, get cam() { return ctx.state.cam; }, hov: () => ctx.state.hoverF, hovChanges: () => ctx.state.hovChanges, pin: re => { const fi = FT.findIndex(F => re.test(F.rec.n || '')); if (fi >= 0) { ctx.state.pinnedF = fi; ctx.state.tipF = -2; showTip(fi); } return fi; }, unpin,
  setRealTime: v => { ENV.realtime = !!v; if (v) { ctx.state.PLAY = false; $('#play')?.setAttribute('aria-pressed', 'false'); ENV.hour = getWibHour(); timeEl.value = ENV.hour; } },
  go: (lon, lat, z) => { const [x, zz] = toXZ(lon, lat); Object.assign(CAM.goal, { x, z: zz, zoom: z }); Object.assign(CAM.cur, { x, z: zz, zoom: z, yaw: CAM.goal.yaw }); for (const k in CAM.vel) CAM.vel[k] = 0; }, setProj, src: v => { ctx.state.SRC_GOAL = v; } };
}
