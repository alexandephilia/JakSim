import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function initCloudsAviationPrecip(ctx) {
  const {
    GLSL_COMMON, JET_ARR, JET_SPEC, MOBILE, PL, R, REC, SLAB_CLIP, SX0, SX1, SZ0, SZ1, T3, U, _pedY, _xA, beamGeo, colorize, fillAttr, inView, patch, pick, pts2, rainAtSafe, rr, scene, toXZ, vehMat
  } = ctx;
const CLOUDS = [], CN = 12, CLOUD_SCALE_REF = 560;
{
  const Rc = () => Math.random(), rrc = (a, b) => a + Rc() * (b - a);
  const windBaseAng = 0.42;
  /* Skala awan prosedural Trio 0.25..0.40 -> radius dunia ~140..224 m (lebar visual ~280..480 m) tersebar seimbang di seluruh Jakarta Pusat */
  const scalePool = [0.40, 0.375, 0.355, 0.335, 0.315, 0.295, 0.275, 0.255];
  for (let i = scalePool.length - 1; i > 0; i--) { const j = Math.floor(Rc() * (i + 1)); [scalePool[i], scalePool[j]] = [scalePool[j], scalePool[i]]; }
  const anchors = [];
  const xMin = SX0 + 170, xMax = SX1 - 170, zMin = SZ0 + 170, zMax = SZ1 - 170;
  /* 8 awan utama tersebar organik Poisson-Disk di seluruh diorama dengan jarak minimal >= 420 m agar celah langit & godrays lega */
  for (let f = 0; f < 8; f++) {
    let bx = rrc(xMin, xMax), bz = rrc(zMin, zMax), bestScore = -1;
    const gx = f % 2, gz = Math.floor(f / 2);
    for (let tries = 0; tries < 32; tries++) {
      const tx = Math.max(xMin, Math.min(xMax, xMin + (xMax - xMin) * ((gx + rrc(0.12, 0.88)) / 2)));
      const tz = Math.max(zMin, Math.min(zMax, zMin + (zMax - zMin) * ((gz + rrc(0.12, 0.88)) / 4)));
      let md = 1e9;
      for (const a of anchors) md = Math.min(md, Math.hypot(tx - a[0], tz - a[1]));
      if (md > 420) { bx = tx; bz = tz; break; }
      if (md > bestScore) { bestScore = md; bx = tx; bz = tz; }
    }
    anchors.push([bx, bz]);
    const hScale = THREE.MathUtils.clamp(scalePool[f] + rrc(-0.012, 0.012), 0.25, 0.40);
    const hRad = hScale * CLOUD_SCALE_REF;
    const fSp = rrc(0.84, 1.16), fAng = windBaseAng + rrc(-0.55, 0.55);
    const flatTgt = rrc(0.70, 1.70);
    const densTgt = rrc(1.50, 2.00);
    const edgeTgt = rrc(1.25, 1.85);
    const detTgt  = rrc(0.85, 1.45);
    /* 6 hero clouds mulai matang variatif sementara 2 masih fase kondensasi awal (flatten 2.4, dens 0.45, edge 2.5) */
    const initSpawnP = f < 6 ? rrc(0.66, 0.98) : rrc(0.08, 0.36);
    const spawnDur = rrc(6.0, 9.2);
    const spawnEase = THREE.MathUtils.smoothstep(initSpawnP, 0.04, 1.0);
    const initFlat = THREE.MathUtils.lerp(2.40, flatTgt, spawnEase);
    const initDens = THREE.MathUtils.lerp(0.45, densTgt, spawnEase);
    const initEdge = THREE.MathUtils.lerp(2.50, edgeTgt, spawnEase);
    const initDet  = THREE.MathUtils.lerp(detTgt * 0.76, detTgt, spawnEase);
    const initAlpha = THREE.MathUtils.smoothstep(initSpawnP, 0.0, 0.48);
    CLOUDS.push({
      fam: f, role: 0, x: bx, z: bz, scaleBase: hScale, rad: hRad, effR: hRad, aspect: rrc(0.76, 1.24),
      curScale: hScale, velScale: 0, rainW: 0, stormW: 0, alpha: initAlpha,
      flatTarget: flatTgt, curFlat: initFlat,
      densTarget: densTgt, curDens: initDens,
      edgeTarget: edgeTgt, curEdge: initEdge,
      detTarget: detTgt, curDet: initDet,
      spawnT: initSpawnP * spawnDur, spawnDur,
      swayVar: rrc(0.55, 1.45), swayFreq: rrc(0.78, 1.24), swaySpd: rrc(0.75, 1.25),
      stormSeed: 3.1 + f * 7.43 + Rc() * 4.2,
      sp: fSp, windVar: THREE.MathUtils.clamp(1.22 - (hRad - 66) / 380, 0.78, 1.22) * rrc(0.92, 1.08),
      wOffX: 0, wOffZ: 0, upY: 0, swayPh: Rc() * 6.283,
      ph: Rc() * 6.283, per: rrc(115, 240), dirA: fAng,
      yOff: rrc(-8, 12), baseY: U.uClY.value,
      seed: f * 2.37 + Rc() * 1.4, mirror: Rc() < 0.5 ? 1 : -1,
      mPh: Rc() * 6.283, mAmp: rrc(-0.18, 0.18), wxDelay: rrc(0, 0.55)
    });
  }
  /* 4 awan pendamping skala 0.25..0.31 agar mudah mendekat & bergabung saat Badai tanpa bentrok AABB */
  const satFams = [...Array(8).keys()].sort((a, b) => CLOUDS[b].scaleBase - CLOUDS[a].scaleBase).slice(0, 4);
  for (let k = 0; k < 4; k++) {
    const f = satFams[k], hero = CLOUDS[f];
    const ang = hero.dirA + (k % 2 ? 1 : -1) * rrc(0.68, 1.58);
    const sScale = THREE.MathUtils.clamp(hero.scaleBase * rrc(0.68, 0.80), 0.25, 0.31);
    const sRad = sScale * CLOUD_SCALE_REF;
    const dist = (hero.rad + sRad) * rrc(1.24, 1.56);
    const flatTgt = rrc(0.75, 1.65);
    const densTgt = rrc(1.50, 2.00);
    const edgeTgt = rrc(1.25, 1.85);
    const detTgt  = rrc(0.85, 1.45);
    const initSpawnP = k < 2 ? rrc(0.60, 0.94) : rrc(0.10, 0.38);
    const spawnDur = rrc(5.5, 8.6);
    const spawnEase = THREE.MathUtils.smoothstep(initSpawnP, 0.04, 1.0);
    const initFlat = THREE.MathUtils.lerp(2.40, flatTgt, spawnEase);
    const initDens = THREE.MathUtils.lerp(0.45, densTgt, spawnEase);
    const initEdge = THREE.MathUtils.lerp(2.50, edgeTgt, spawnEase);
    const initDet  = THREE.MathUtils.lerp(detTgt * 0.76, detTgt, spawnEase);
    const initAlpha = THREE.MathUtils.smoothstep(initSpawnP, 0.0, 0.48);
    CLOUDS.push({
      fam: f, role: 1,
      x: hero.x + Math.cos(ang) * dist, z: hero.z + Math.sin(ang) * dist,
      offX: Math.cos(ang) * dist, offZ: Math.sin(ang) * dist,
      curOffX: Math.cos(ang) * dist, curOffZ: Math.sin(ang) * dist,
      scaleBase: sScale, rad: sRad, effR: sRad, aspect: rrc(0.78, 1.20),
      curScale: sScale, velScale: 0, rainW: 0, stormW: 0, alpha: initAlpha,
      flatTarget: flatTgt, curFlat: initFlat,
      densTarget: densTgt, curDens: initDens,
      edgeTarget: edgeTgt, curEdge: initEdge,
      detTarget: detTgt, curDet: initDet,
      spawnT: initSpawnP * spawnDur, spawnDur,
      swayVar: rrc(0.60, 1.48), swayFreq: rrc(0.80, 1.26), swaySpd: rrc(0.78, 1.28),
      stormSeed: 61.3 + k * 9.17 + Rc() * 5.0,
      sp: hero.sp, windVar: rrc(0.92, 1.24), wOffX: 0, wOffZ: 0, upY: 0, swayPh: Rc() * 6.283,
      ph: Rc() * 6.283, per: rrc(95, 210), dirA: hero.dirA + rrc(-0.38, 0.38),
      yOff: hero.yOff + rrc(4, 16), baseY: U.uClY.value,
      seed: 11.4 + k * 2.91 + Rc(), mirror: -hero.mirror,
      mPh: hero.mPh, mAmp: hero.mAmp, wxDelay: hero.wxDelay + 0.20
    });
  }
}
const CDBG = +(new URLSearchParams(location.search).get('cdbg') || 0);
/* Parameter live awan Style 02 + Badai Style 03 Night Anvil (window.__cloud):
   scale 0.25..0.40, spawn flatten 2.4 -> 0.7..1.7, density 0.45 -> 1.5..2.0, edgeSoftness 2.5 -> 1.2..1.8, detailFolds 0.9..1.9! */
const CLOUD_P = window.__cloud = {
  windSpeed: 0.24, windDir: null, turbulence: 0.32, sway: 0.24,
  scale: null, density: 1.75, edgeSoftness: 1.55, detailFolds: 1.15,
  sunAzimuth: null, sunElevation: null, sunIntensity: 1.0,
  moonAzimuth: null, moonElevation: null, moonIntensity: 1.0,
  nightExposure: 0.40, haze: 0.65,
  pointerMode: 'carve', pointerSize: 4.5, trailLife: 0.44,
  /* Pengaturan fisik Cirrostratus / Cirrus 2-lapis (live-tunable di window.__cloud) */
  cirrusOpacity: 0.92, cirrusDensity: 1.0, cirrusLength: 1.0,
  cirrusSpeed: 1.0, cirrusCycle: 1.0, cirrusCurl: 0.85, cirrusHalo: 0.90,
  _liveLight: { body: 'sun', azDeg: 0, elDeg: 45, intensity: 1.0, nightExposure: 0.40 },
  respawnAll() {
    for (const c of CLOUDS) {
      c.spawnT = 0;
      c.alpha = 0;
      c.scaleBase = c.role === 0 ? (0.25 + Math.random() * 0.15) : (0.25 + Math.random() * 0.06);
      c.rad = c.scaleBase * CLOUD_SCALE_REF;
      c.curFlat = 2.40;
      c.flatTarget = 0.70 + Math.random() * 1.00;
      c.curDens = 0.45;
      c.densTarget = 1.50 + Math.random() * 0.50;
      c.curEdge = 2.50;
      c.edgeTarget = 1.25 + Math.random() * 0.60;
      c.detTarget = 0.85 + Math.random() * 0.60;
      c.curDet = c.detTarget * 0.76;
      c.swayVar = 0.55 + Math.random() * 0.90;
    }
  },
  get cirrus() { return this.cirrusOpacity; }, set cirrus(v) { this.cirrusOpacity = +v; },
  get edge() { return this.edgeSoftness; }, set edge(v) { this.edgeSoftness = +v; },
  get folds() { return this.detailFolds; }, set folds(v) { this.detailFolds = +v; },
  get sunAz() { return this.sunAzimuth; }, set sunAz(v) { this.sunAzimuth = v == null ? null : +v; },
  get sunEl() { return this.sunElevation; }, set sunEl(v) { this.sunElevation = v == null ? null : +v; },
  get moonAz() { return this.moonAzimuth; }, set moonAz(v) { this.moonAzimuth = v == null ? null : +v; },
  get moonEl() { return this.moonElevation; }, set moonEl(v) { this.moonElevation = v == null ? null : +v; },
  get nightExp() { return this.nightExposure; }, set nightExp(v) { this.nightExposure = THREE.MathUtils.clamp(+v, 0.30, 0.50); },
  get pr() { return this.pointerSize; }, set pr(v) { this.pointerSize = +v; },
  get trail() { return this.trailLife; }, set trail(v) { this.trailLife = +v; }
};
const CLOUD_OVL_U = { tDepth: { value: null }, uOvlRes: { value: new THREE.Vector2(innerWidth, innerHeight) }, uIsOrtho: { value: 1 } };
const cloudU = {
  uCloudCol: { value: new THREE.Color(1, 1, 1) },
  uShadeCol: { value: new THREE.Color(0.46, 0.56, 0.74) },
  uOpacity: { value: 0.98 },
  uStormK: { value: 0 },
  uSunTrue: { value: new THREE.Vector3(0, 1, 0) },
  uMoonTrue: { value: new THREE.Vector3(0, 1, 0) },
  uTodPhase: { value: new THREE.Vector4(0, 0, 0, 0) },
  uClMeta: { value: CLOUDS.map(c => new THREE.Vector4(c.baseY, c.seed, Math.cos(c.dirA), Math.sin(c.dirA))) },
  uClState: { value: CLOUDS.map(c => new THREE.Vector4(0, 0, c.alpha, c.mirror * c.aspect)) },
  uClAnim: { value: CLOUDS.map(c => new THREE.Vector4(0, 0, 0, c.swayPh || 0)) },
  uClExtra: { value: CLOUDS.map(c => new THREE.Vector4(c.curFlat, c.swayVar, c.swayFreq, c.stormSeed)) },
  uClWOff: { value: new THREE.Vector3() },
  uClWindV: { value: new THREE.Vector3(0.91, 0.41, 0.40) },
  uClShapeP: { value: new THREE.Vector4(1.75, 1.50, 1.40, 0.48) },
  uClDynP: { value: new THREE.Vector4(0.68, 4.5, 1.0, 0.40) },
  uClLightP: { value: new THREE.Vector4(1.0, 0.65, 0.40, 0.0) },
  uClLCol: { value: new THREE.Vector3(1.6, 1.5, 1.35) },
  uClAmbT: { value: new THREE.Vector3(0.42, 0.58, 0.88) },
  uClAmbB: { value: new THREE.Vector3(0.46, 0.50, 0.56) },
  uClHazeCol: { value: new THREE.Vector3(0.62, 0.74, 0.92) },
  uFlashCol: { value: new THREE.Vector3(0.82, 0.94, 1.52) },
  uFlashP: { value: new THREE.Vector4(0.11, 1.0, 360.0, 0.0) },
  uFlash2: { value: 0 },
  uFlash2Pos: { value: new THREE.Vector3(0, 440, 0) },
  uFlash2Col: { value: new THREE.Vector3(0.72, 0.86, 1.45) },
  uFlash2P: { value: new THREE.Vector4(0.06, 0.8, 480.0, 0.0) },
  uClTrail: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 418, 0, 0)) }
};
const CL_PTR = { on: false, down: false, w: 0, clickPulse: 0, clickP: new THREE.Vector3(0, U.uClY.value + 32, 0), p: new THREE.Vector3(0, U.uClY.value + 32, 0), last: new THREE.Vector3(1e9, 0, 1e9), si: 0, stamps: Array.from({ length: 8 }, () => ({ p: new THREE.Vector3(), w: 0 })) };
const cloudMesh = new THREE.Object3D(); cloudMesh.visible = true;
const cloudVeilU = {
  uVeilK: { value: 1.0 },
  uVeilAdv: { value: new THREE.Vector2() },
  uVeilDiurnal: { value: 0.98 },
  uCirP1: { value: new THREE.Vector4(0.92, 1.0, 1.0, 1.0) },
  uCirP2: { value: new THREE.Vector4(1.0, 0.85, 0.90, 0.0) }
};
const cloudVeilMesh = new THREE.Object3D(); cloudVeilMesh.visible = true;

/* ================================================================
   FASE 3: KEDALAMAN VERTIKAL (PESAWAT + CONTRAIL GOLDEN HOUR & HELIKOPTER) + KEHIDUPAN AIR (PERAHU / GETEK CILIWUNG & KANAL)
   ================================================================ */
/* 1. Pesawat Komersial Tinggi (y = 580..760 m) + Contrail Golden Hour (Layer 5 post-GTAO!) */
/* [JET v2] AIRLINER NARROWBODY 38 m (kelas 737/A320) + LIVERY PROSEDURAL MASKAPAI NUSANTARA:
   - Geometri: fuselage lathe (hidung membulat, ekor kerucut naik), sayap sapuan 25° + dihedral + winglet, stabilizer, sirip tegak sapuan,
     2 nacelle turbofan + pylon + inlet gelap. Satu InstancedMesh, satu material bertekstur atlas (3 maskapai × [fuselage kiri/kanan, sirip kiri/kanan, swatch]).
   - Livery digambar Canvas2D (bergaya, bukan salinan logo resmi): Garuda Indonesia (sirip navy→teal + burung bulu putih), AirAsia (sirip merah + wordmark
     putih, tulisan merah besar di badan), Lion Air (sirip merah + kepala singa bermane emas). Teks terbaca benar di kedua sisi (sisi kanan dicerminkan).
   - Malam: jendela kabin & lampu logo sirip menyala (emissiveMap), strobo/beacon tetap via vehMat.
   - Zoom in: TIDAK disembunyikan -> memudar real-time jadi transparan (lebih kuat bila menutupi tengah layar), contrail tetap ada. */
const JET_LIV = [
  { name: 'Garuda Indonesia', wing: '#cfd3d8', eng: '#eef0f2', acc: '#13808f', stab: '#e9ecef', belly: '#d9dde1' },
  { name: 'AirAsia', wing: '#cfd2d6', eng: '#f2f2f2', acc: '#e3101b', stab: '#eceef0', belly: '#eef0f2' },
  { name: 'Lion Air', wing: '#cdd1d6', eng: '#f0f1f2', acc: '#d7121b', stab: '#eaedf0', belly: '#dcdfe3' },
];
const JET_TEX = (() => {
  const W = 1024, BH = 512, SC = 0.5, cv = document.createElement('canvas'), ce = document.createElement('canvas');
  cv.width = ce.width = W * SC; cv.height = ce.height = BH * 3 * SC;
  const g = cv.getContext('2d'), e = ce.getContext('2d');
  g.scale(SC, SC); e.scale(SC, SC);
  e.fillStyle = '#000'; e.fillRect(0, 0, W, BH * 3);
  const FY = (side, th) => side * 160 + 4 + th * 152;                  /* baris fuselage: θ 0 (atas) .. 1 (perut) */
  const txt = (c, s, x, y, font, col, mir) => { c.save(); c.translate(x, y); if (mir) c.scale(-1, 1); c.font = font; c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, 0); c.restore(); };
  JET_LIV.forEach((L, li) => {
    g.save(); e.save(); g.translate(0, li * BH); e.translate(0, li * BH);
    for (const side of [0, 1]) { const mir = side === 1;
      g.fillStyle = '#f4f5f6'; g.fillRect(0, side * 160, W, 160);
      /* perut */
      const bg = g.createLinearGradient(0, FY(side, 0.55), 0, FY(side, 0.8)); bg.addColorStop(0, '#f4f5f6'); bg.addColorStop(1, L.belly);
      g.fillStyle = bg; g.fillRect(0, FY(side, 0.55), W, FY(side, 1) - FY(side, 0.55) + 4);
      /* warna sirip mengalir ke punggung ekor */
      if (li === 0) { const gg = g.createLinearGradient(0, 0, 150, 0); gg.addColorStop(0, '#0b2c52'); gg.addColorStop(1, 'rgba(19,128,143,0)'); g.fillStyle = gg; g.fillRect(0, FY(side, 0), 150, FY(side, 0.3) - FY(side, 0)); }
      if (li === 1) { g.fillStyle = L.acc; g.beginPath(); g.moveTo(0, FY(side, 0)); g.lineTo(130, FY(side, 0)); g.quadraticCurveTo(60, FY(side, 0.3), 0, FY(side, 0.62)); g.fill(); }
      if (li === 2) { for (const [k, c] of [[0, '#d7121b'], [1, '#f07a12'], [2, '#f6c21a']]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, FY(side, 0.02 + k * 0.1)); g.lineTo(150 - k * 30, FY(side, 0)); g.lineTo(170 - k * 30, FY(side, 0)); g.lineTo(0, FY(side, 0.1 + k * 0.1)); g.fill(); } }
      /* garis jendela kabin + pintu + kokpit */
      for (let a = 0.21; a < 0.84; a += 0.0135) { if (Math.abs(a - 0.5) < 0.012) continue;
        g.fillStyle = '#1f2833'; g.fillRect(a * W - 3, FY(side, 0.36), 6, 8);
        e.fillStyle = '#ffd69a'; e.fillRect(a * W - 3, FY(side, 0.36), 6, 8); }
      g.strokeStyle = 'rgba(70,80,90,0.55)'; g.lineWidth = 1.5;
      for (const a of [0.165, 0.5, 0.86]) g.strokeRect(a * W - 7, FY(side, 0.28), 14, FY(side, 0.62) - FY(side, 0.28));
      g.fillStyle = '#18202a'; g.beginPath(); g.moveTo(0.935 * W, FY(side, 0.30)); g.lineTo(0.968 * W, FY(side, 0.31)); g.lineTo(0.975 * W, FY(side, 0.40)); g.lineTo(0.935 * W, FY(side, 0.41)); g.fill();
      e.fillStyle = '#5a6a80'; e.fillRect(0.935 * W, FY(side, 0.31), 0.035 * W, FY(side, 0.40) - FY(side, 0.31));
      /* titel maskapai */
      if (li === 0) { txt(g, 'Garuda Indonesia', 0.6 * W, FY(side, 0.27), 'italic 600 30px Georgia, serif', '#0b2c52', mir); }
      if (li === 1) { txt(g, 'AirAsia', 0.52 * W, FY(side, 0.52), 'italic 900 58px "Arial Black", Arial, sans-serif', L.acc, mir); }
      if (li === 2) { txt(g, 'LION AIR', 0.6 * W, FY(side, 0.27), '900 30px Arial, sans-serif', L.acc, mir); }
    }
    /* SIRIP: region x [side*512 .. +512], y [320..480]; u 0 = ekor belakang, 1 = depan; v atas = puncak sirip */
    for (const side of [0, 1]) { const ox = side * 512, mir = side === 1, cx = ox + 0.38 * 512, cy = 320 + 0.52 * 160;
      if (li === 0) { const gg = g.createLinearGradient(0, 320, 0, 480); gg.addColorStop(0, '#0a2748'); gg.addColorStop(0.55, '#0f5a7a'); gg.addColorStop(1, '#16909b'); g.fillStyle = gg; }
      else g.fillStyle = L.acc;
      g.fillRect(ox, 320, 512, 160);
      e.fillStyle = '#2a2a2a'; e.fillRect(ox, 320, 512, 160);
      g.save(); g.translate(cx, cy); if (mir) g.scale(-1, 1);
      if (li === 0) { /* burung: 5 bulu sayap melengkung naik ke depan + kepala */
        g.strokeStyle = '#fff'; g.lineCap = 'round';
        for (let k = 0; k < 5; k++) { g.lineWidth = 9 - k; g.beginPath(); g.moveTo(-70 + k * 6, 46 - k * 4); g.quadraticCurveTo(-10 + k * 10, 10 - k * 14, 60 + k * 6, -30 - k * 9); g.stroke(); }
        g.fillStyle = '#fff'; g.beginPath(); g.arc(70, -10, 9, 0, 6.283); g.fill(); }
      if (li === 1) { g.rotate(-0.08); txt(g, 'AirAsia', 0, 0, 'italic 900 50px "Arial Black", Arial, sans-serif', '#fff', false); }
      if (li === 2) { /* kepala singa: mane emas berduri + wajah putih */
        g.fillStyle = '#f6c21a'; g.beginPath(); for (let k = 0; k < 28; k++) { const a = k / 28 * 6.283, rr = k % 2 ? 40 : 56; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.92); } g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.ellipse(4, 2, 30, 32, 0, 0, 6.283); g.fill();
        g.fillStyle = L.acc; g.beginPath(); g.arc(-6, -8, 4, 0, 6.283); g.arc(14, -8, 4, 0, 6.283); g.fill();
        g.beginPath(); g.moveTo(-2, 8); g.lineTo(10, 8); g.lineTo(4, 16); g.fill(); }
      g.restore();
    }
    /* swatch warna solid: 0 sayap, 1 nacelle, 2 aksen/winglet, 3 stabilizer, 4 inlet gelap, 5 perut */
    [L.wing, L.eng, L.acc, L.stab, '#20252b', L.belly].forEach((c, k) => { g.fillStyle = c; g.fillRect(k * 128, 484, 128, 28); });
    g.restore(); e.restore();
  });
  const mk = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };
  return { map: mk(cv, true), emi: mk(ce, true) };
})();
const jetGeo = (() => {
  const parts = [];
  /* helper: geometri non-indexed + UV dari fungsi (pos, centroid) -> [u, vBlok] */
  const fin = (geo, uvFn) => { const n = geo.index ? geo.toNonIndexed() : geo; n.deleteAttribute('uv'); const P = n.attributes.position, uv = new Float32Array(P.count * 2);
    for (let t = 0; t < P.count; t += 3) { const cz = (P.getZ(t) + P.getZ(t + 1) + P.getZ(t + 2)) / 3;
      for (let k = 0; k < 3; k++) { const r = uvFn(P.getX(t + k), P.getY(t + k), P.getZ(t + k), cz); uv[(t + k) * 2] = r[0]; uv[(t + k) * 2 + 1] = r[1]; } }
    n.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); n.computeVertexNormals(); parts.push(n); };
  const SW = k => () => [(k * 128 + 64) / 1024, 498 / 512];
  /* slab dari 4 sudut permukaan atas + vektor tebal (prisma) */
  const slab = (c, off) => { const pos = [], q = (a, b, cc, d) => pos.push(...a, ...b, ...cc, ...a, ...cc, ...d);
    const lo = c.map(v => [v[0] - off[0], v[1] - off[1], v[2] - off[2]]), hi = c.map(v => [v[0] + off[0], v[1] + off[1], v[2] + off[2]]);
    q(hi[0], hi[1], hi[2], hi[3]); q(lo[3], lo[2], lo[1], lo[0]);
    for (let k = 0; k < 4; k++) { const a = k, b = (k + 1) % 4; q(lo[a], lo[b], hi[b], hi[a]); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return geo; };
  /* FUSELAGE */
  const prof = [[-19.0, 0.22], [-17.6, 0.72], [-15.6, 1.25], [-13.0, 1.72], [-10.0, 1.95], [12.0, 1.95], [14.6, 1.84], [16.6, 1.52], [17.9, 1.08], [18.7, 0.55], [19.05, 0.0]];
  const lat = new THREE.LatheGeometry(prof.map(([x, r]) => new THREE.Vector2(r, x)), 22).rotateZ(-Math.PI / 2);
  { const P = lat.attributes.position; for (let k = 0; k < P.count; k++) { const x = P.getX(k); let dy = 0;
      if (x < -10) dy += Math.pow((-10 - x) / 9, 1.4) * 0.95; if (x > 14) dy -= Math.pow((x - 14) / 5, 2) * 0.3; P.setY(k, P.getY(k) + dy); } }
  const tailOff = x => (x < -10 ? Math.pow((-10 - x) / 9, 1.4) * 0.95 : 0) - (x > 14 ? Math.pow((x - 14) / 5, 2) * 0.3 : 0);
  fin(lat, (x, y, z, cz) => { const th = Math.atan2(Math.abs(z), y - tailOff(x)) / Math.PI, side = cz >= 0 ? 0 : 1;
    return [Math.min(0.999, Math.max(0.001, (x + 19.05) / 38.1)), (side * 160 + 4 + th * 152) / 512]; });
  /* SAYAP + winglet (sapuan, dihedral) */
  for (const sd of [-1, 1]) {
    fin(slab([[2.2, -0.9, sd * 1.7], [-5.2, -0.9, sd * 1.7], [-8.6, 0.25, sd * 17.2], [-6.9, 0.25, sd * 17.2]], [0, 0.2, 0]), SW(0));
    fin(slab([[-6.9, 0.25, sd * 17.2], [-8.6, 0.25, sd * 17.2], [-9.6, 2.6, sd * 17.45], [-8.7, 2.6, sd * 17.45]], [0, 0, sd * 0.08]), SW(2));
    fin(slab([[-13.6, 0.95, sd * 1.0], [-17.4, 0.95, sd * 1.0], [-19.0, 1.25, sd * 6.6], [-17.7, 1.25, sd * 6.6]], [0, 0.14, 0]), SW(3));
    /* nacelle + inlet + pylon */
    fin(new THREE.CylinderGeometry(0.98, 0.72, 4.4, 14, 1, true).rotateZ(Math.PI / 2).translate(0.7, -1.85, sd * 5.7), SW(1));
    fin(new THREE.CircleGeometry(0.9, 14).rotateY(Math.PI / 2).translate(2.88, -1.85, sd * 5.7), SW(4));
    fin(new THREE.CircleGeometry(0.66, 10).rotateY(-Math.PI / 2).translate(-1.48, -1.85, sd * 5.7), SW(4));
    fin(new THREE.BoxGeometry(3.2, 0.9, 0.3).translate(-0.6, -1.0, sd * 5.7), SW(0));
  }
  /* SIRIP TEGAK sapuan: UV planar ke region sirip per sisi */
  fin(slab([[-11.8, 1.4, 0], [-18.2, 1.4, 0], [-19.0, 10.0, 0], [-16.6, 10.0, 0]], [0, 0, 0.2]), (x, y, z, cz) => {
    const u = Math.min(0.995, Math.max(0.005, (x + 19.2) / 7.6)), v = Math.min(1, Math.max(0, (y - 1.4) / 8.6)), side = cz >= 0 ? 0 : 1;
    return [(side * 512 + u * 512) / 1024, (320 + 3 + (1 - v) * 154) / 512]; });
  return mergeGeometries(parts);
})();
/* lampu navigasi (hijau kanan / merah kiri) + beacon merah: tetap via vehMat (aLight/aBrake berkedip seperti sebelumnya) */
const jetLightGeo = (() => {
  const gs = [], addG = (gg, col, li) => { gg.deleteAttribute('uv'); const n = gg.index ? gg.toNonIndexed() : gg; colorize(n, () => col); fillAttr(n, 'aLight', 1, [li]); fillAttr(n, 'aPaint', 1, [0]); gs.push(n); };
  for (const sd of [-1, 1]) addG(new THREE.SphereGeometry(0.42, 6, 5).translate(-8.0, 0.3, sd * 17.3), sd > 0 ? [0.1, 0.95, 0.3] : [1.0, 0.12, 0.1], sd > 0 ? 1 : 2);
  addG(new THREE.SphereGeometry(0.36, 6, 5).translate(-2.0, 2.05, 0), [1.0, 0.12, 0.1], 2);
  addG(new THREE.SphereGeometry(0.36, 6, 5).translate(-2.0, -2.0, 0), [1.0, 0.12, 0.1], 2);
  return mergeGeometries(gs);
})();
/* Jalur pendekatan pesawat komersial (Garuda / Citilink / Batik) di bawah perut awan (y = 248..306 m, selalu di belakang awan & tirai hujan!) */
const AIR_JETS = [
  { x: -650,  z:  420, y: 312, ang:  0.42, baseAng:  0.42, bank: 0, v: 52, phase: 0.0, liv: 0 },
  { x:  520,  z: -380, y: 330, ang: -2.52, baseAng: -2.52, bank: 0, v: 56, phase: 1.8, liv: 1 },
  { x: -120,  z: 1180, y: 344, ang: -0.95, baseAng: -0.95, bank: 0, v: 48, phase: 3.6, liv: 2 },
  { x: -1480, z: -260, y: 320, ang:  0.18, baseAng:  0.18, bank: 0, v: 54, phase: 2.4, liv: 0 },
  { x:  880,  z:  760, y: 336, ang: -2.18, baseAng: -2.18, bank: 0, v: 50, phase: 4.9, liv: 1 },
];
for (const j of AIR_JETS) { j.fade = 1; j.cl = 620; }
const jetMat = patch(new THREE.MeshStandardMaterial({ map: JET_TEX.map, emissiveMap: JET_TEX.emi, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.3, metalness: 0.18, transparent: false, depthWrite: true, clippingPlanes: SLAB_CLIP }), 'jet', sh => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLiv; attribute float aFade; varying float vJF;')
    .replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv.y = (vMapUv.y + aLiv) / 3.0; vEmissiveMapUv.y = (vEmissiveMapUv.y + aLiv) / 3.0; vJF = aFade;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vJF;')
    .replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\n float _jR = rainAt(vWPos.xz); diffuseColor.rgb = mix(diffuseColor.rgb, uSkyHorCol * 0.62, clamp(_jR * 0.45, 0.0, 0.50)); if (vJF < 0.05) discard;');
});
jetMat.userData.hasArchPBR = true;
const airJetMesh = new THREE.InstancedMesh(jetGeo, jetMat, AIR_JETS.length);
const airJetLiv = new THREE.InstancedBufferAttribute(new Float32Array(AIR_JETS.map(j => j.liv)), 1), airJetFade = new THREE.InstancedBufferAttribute(new Float32Array(AIR_JETS.length).fill(1), 1);
airJetMesh.geometry.setAttribute('aLiv', airJetLiv); airJetMesh.geometry.setAttribute('aFade', airJetFade);
airJetMesh.frustumCulled = false; airJetMesh.castShadow = false; airJetMesh.receiveShadow = true; airJetMesh.layers.set(1); airJetMesh.renderOrder = 0; scene.add(airJetMesh);
const airJetLights = new THREE.InstancedMesh(jetLightGeo, vehMat, AIR_JETS.length);
const airJetBrake = new THREE.InstancedBufferAttribute(new Float32Array(AIR_JETS.length), 1);
airJetLights.geometry.setAttribute('aBrake', airJetBrake);
airJetLights.frustumCulled = false; airJetLights.castShadow = false; airJetLights.layers.set(1); scene.add(airJetLights);
const _jetNdc = new THREE.Vector3();

const contrailMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
  uniforms: { ...U, ...cloudU, ...CLOUD_OVL_U },
  vertexShader: `${GLSL_COMMON} varying vec2 vUv; varying vec3 vWPos;
    void main(){
      vUv = uv;
      vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
      vWPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }`,
  fragmentShader: `${GLSL_COMMON}
    uniform vec3 uCloudCol, uSunTrue, uMoonTrue; uniform vec4 uTodPhase; uniform float uOpacity;
    uniform sampler2D tDepth; uniform vec2 uOvlRes;
    varying vec2 vUv; varying vec3 vWPos;
    void main(){
      float sceneD = texture2D(tDepth, gl_FragCoord.xy / max(uOvlRes, vec2(1.0))).r;
      if (uRevZ > 0.5 ? (gl_FragCoord.z < sceneD - 1e-4) : (gl_FragCoord.z > sceneD + 1e-4)) discard;
      /* Klip lembut di tepi slab diorama -> contrail tak pernah menjuntai ke void luar */
      vec2 dEdge = min(vWPos.xz - uMapXf.xy, (uMapXf.xy + uMapXf.zw) - vWPos.xz);
      float inSlabC = smoothstep(10.0, 95.0, min(dEdge.x, dEdge.y));
      if (inSlabC < 0.01) discard;
      /* Interelasi Hujan & Badai: contrail buyar & terurai cepat di dalam curah hujan / downdraft badai! */
      float rLocC = rainAt(vWPos.xz);
      float rainDis = 1.0 - smoothstep(0.10, 0.72, rLocC) * 0.88;
      /* u = 1 di belakang mesin pesawat -> 0 di ujung ekor yang melebar & buyar organik ditiup angin */
      float u = vUv.x, y = abs(vUv.y - 0.5) * 2.0;
      float spread = mix(0.96, 0.22, pow(u, 0.65)) * (1.0 + 0.35 * rLocC);
      float nW = (vnoise(vec2(u * 26.0 - uTime * 0.35, vUv.y * 8.0 + uTime * 0.18)) - 0.35) * (0.18 + 0.25 * rLocC);
      float twin = (1.0 - smoothstep(0.05, spread * 0.55, abs(y - mix(0.28, 0.14, u)))) + 0.55 * (1.0 - smoothstep(0.0, spread, y));
      float lenFade = smoothstep(0.0, 0.58, u) * (1.0 - smoothstep(0.96, 1.0, u));
      float a = clamp((twin + nW) * lenFade * inSlabC * rainDis * mix(0.54, 0.22, uNight) * mix(1.0, 0.55, smoothstep(0.9, 2.4, uZoom)), 0.0, 0.64);
      if (a < 0.006) discard;
      /* Golden Hour Magic: contrail tinggi langsung menyala oranye-tembaga & rose-gold saat matahari rendah! */
      float lowSun = (1.0 - smoothstep(-0.02, 0.45, uSunTrue.y)) * smoothstep(-0.14, 0.01, uSunTrue.y);
      float amK = uTodPhase.x, pmK = uTodPhase.y, twK = uTodPhase.z;
      vec3 goldC = mix(vec3(1.18, 0.78, 0.52), vec3(1.42, 0.52, 0.22), clamp(pmK / max(amK + pmK, 1e-3), 0.0, 1.0));
      goldC = mix(goldC, vec3(1.08, 0.38, 0.56), twK * 0.55);
      vec3 col = mix(mix(vec3(0.96, 0.98, 1.02), uCloudCol * 1.12, 0.45), goldC, lowSun * 0.88);
      col = mix(col, vec3(0.44, 0.56, 0.82), uNight * 0.88);
      gl_FragColor = vec4(col, a);
    }`
});
const contrailMesh = new THREE.InstancedMesh(beamGeo, contrailMat, AIR_JETS.length);
contrailMesh.frustumCulled = false; contrailMesh.layers.set(5); contrailMesh.renderOrder = 12; scene.add(contrailMesh);

/* 2. Helikopter Patroli / VIP (y = 148..205 m) melintas koridor Monas - Sudirman - Bundaran HI - Gambir */
const heliGeo = (() => {
  const gs = [], addG = (g, col, li = 0) => { g.deleteAttribute('uv'); const n = g.index ? g.toNonIndexed() : g; colorize(n, () => col); fillAttr(n, 'aLight', 1, [li]); fillAttr(n, 'aPaint', 1, [0]); gs.push(n); };
  addG(new THREE.CapsuleGeometry(1.15, 3.6, 3, 8).rotateZ(Math.PI / 2).scale(1, 0.95, 0.88), [0.16, 0.24, 0.36]); /* bodi biru gelap VIP/Patroli */
  addG(new THREE.BoxGeometry(2.2, 0.92, 1.65).translate(1.5, 0.2, 0), [0.10, 0.16, 0.24]); /* kaca kokpit */
  addG(new THREE.BoxGeometry(5.2, 0.46, 0.42).translate(-4.4, 0.28, 0), [0.88, 0.90, 0.92]); /* tail boom putih */
  addG(new THREE.BoxGeometry(0.9, 1.85, 0.18).translate(-6.8, 0.92, 0), [0.86, 0.20, 0.18]); /* sirip ekor merah */
  addG(new THREE.CylinderGeometry(0.14, 0.16, 0.72, 6).translate(0, 1.25, 0), [0.22, 0.22, 0.25]); /* mast rotor */
  for (const sd of [-1, 1]) addG(new THREE.BoxGeometry(3.8, 0.12, 0.14).translate(0.2, -1.25, sd * 1.05), [0.22, 0.22, 0.25]); /* skid */
  addG(new THREE.SphereGeometry(0.24, 6, 5).translate(-6.8, 1.95, 0), [1.0, 0.12, 0.08], 2); /* beacon merah ekor */
  addG(new THREE.SphereGeometry(0.26, 6, 5).translate(2.6, -0.35, 0), [1.0, 0.96, 0.85], 1); /* lampu sorot depan */
  return mergeGeometries(gs);
})();
const heliRotorGeo = (() => {
  const gs = [], addG = (g, col) => { g.deleteAttribute('uv'); const n = g.index ? g.toNonIndexed() : g; colorize(n, () => col); gs.push(n); };
  addG(new THREE.BoxGeometry(10.8, 0.06, 0.34), [0.14, 0.15, 0.17]);
  addG(new THREE.BoxGeometry(0.34, 0.06, 10.8).translate(0, 0.03, 0), [0.14, 0.15, 0.17]);
  addG(new THREE.CylinderGeometry(5.4, 5.4, 0.03, 18).translate(0, 0.06, 0), [0.35, 0.38, 0.42]);
  return mergeGeometries(gs);
})();
const heliRotorMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.48, depthWrite: false });
const heliBeamGeo = new THREE.ConeGeometry(16, 120, 14, 1, true).translate(0, -60, 0);
const heliBeamMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { uNight: U.uNight, uOvercast: U.uOvercast, uRainOn: U.uRainOn },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float uNight, uOvercast, uRainOn; varying vec2 vUv;
    void main(){ float vis = max(uNight, clamp(uRainOn * 0.55, 0.0, 0.55));
      float a = pow(vUv.y, 1.6) * (1.0 - smoothstep(0.88, 1.0, vUv.y)) * vis * (0.16 + 0.14 * uOvercast);
      if (a < 0.004) discard; gl_FragColor = vec4(vec3(0.96, 0.98, 1.0) * a, 1.0); }`
});
const _MON_C = toXZ(106.82714, -6.17539), _HI_C = toXZ(106.82300, -6.19498);
const AIR_HELIS = [
  { cx: (_MON_C[0] + _HI_C[0]) * 0.5, cz: (_MON_C[1] + _HI_C[1]) * 0.5, rx: 560, rz: 1050, y: 162, w: 0.048, ph: 0.4 },
  { cx: _MON_C[0] - 420, cz: _MON_C[1] + 220, rx: 780, rz: 640, y: 204, w: -0.036, ph: 3.1 },
];
const heliMesh = new THREE.InstancedMesh(heliGeo, vehMat, AIR_HELIS.length);
const heliBrake = new THREE.InstancedBufferAttribute(new Float32Array(AIR_HELIS.length), 1);
heliMesh.geometry.setAttribute('aBrake', heliBrake);
const heliRotorMesh = new THREE.InstancedMesh(heliRotorGeo, heliRotorMat, AIR_HELIS.length);
const heliBeamMesh = new THREE.InstancedMesh(heliBeamGeo, heliBeamMat, AIR_HELIS.length);
for (const m of [heliMesh, heliRotorMesh, heliBeamMesh]) { m.frustumCulled = false; m.layers.set(1); scene.add(m); }
heliMesh.castShadow = true; heliMesh.receiveShadow = true; heliMesh.userData.dyn = true;

/* 3. Kehidupan Air: 16 Perahu / Getek Kayu + Riak Arus & Pantulan di Sungai Ciliwung & Banjir Kanal Barat! */
const RIVER_PATHS = [];
for (const wr of REC.w) {
  if ((wr.w || 0) < 7.0 || !wr.p || wr.p.length < 2) continue;
  const pl = new PL(pts2(wr.p));
  if (pl.L >= 75) RIVER_PATHS.push({ pl, w: wr.w });
}
const boatGeo = (() => {
  const gs = [], addG = (g, col, pt = 0) => { g.deleteAttribute('uv'); const n = g.index ? g.toNonIndexed() : g; colorize(n, () => col); fillAttr(n, 'aLight', 1, [0]); fillAttr(n, 'aPaint', 1, [pt]); gs.push(n); };
  /* Lambung perahu kayu / getek bambu khas Ciliwung (panjang 4.6 m, lebar 1.45 m) + pendayung + atap terpal kecil */
  addG(new THREE.BoxGeometry(4.2, 0.42, 1.38).translate(0, 0.22, 0), [0.46, 0.31, 0.18]);
  addG(new THREE.ConeGeometry(0.76, 1.15, 4).rotateZ(-Math.PI / 2).rotateX(Math.PI / 4).translate(2.55, 0.24, 0), [0.42, 0.28, 0.16]); /* haluan */
  addG(new THREE.BoxGeometry(3.8, 0.12, 1.48).translate(0, 0.45, 0), [0.22, 0.46, 0.56], 1); /* lis warna perahu */
  addG(new THREE.BoxGeometry(1.4, 0.08, 1.25).translate(0.1, 0.44, 0), [0.68, 0.56, 0.36]); /* papan bambu */
  addG(new THREE.CapsuleGeometry(0.16, 0.52, 2, 6).translate(-0.75, 0.96, 0.15), [0.88, 0.84, 0.76], 1); /* tukang perahu */
  addG(new THREE.ConeGeometry(0.28, 0.15, 7).translate(-0.75, 1.44, 0.15), [0.76, 0.64, 0.38]); /* caping bambu */
  addG(new THREE.BoxGeometry(0.06, 2.2, 0.06).rotateZ(0.32).translate(-0.55, 0.98, 0.42), [0.52, 0.40, 0.22]); /* galah bambu */
  return mergeGeometries(gs);
})();
const BOAT_PAL = ['#1d6b87', '#b5462a', '#2e7d52', '#c88d28', '#3c5a78', '#8d4b32'];
const BOATS = [];
if (RIVER_PATHS.length) {
  const totRL = RIVER_PATHS.reduce((s, r) => s + r.pl.L, 0);
  for (let i = 0; i < 16; i++) {
    let t = (i + 0.5) / 16 * totRL, rp = RIVER_PATHS[0];
    for (const r of RIVER_PATHS) { t -= r.pl.L; if (t <= 0) { rp = r; break; } }
    BOATS.push({ rp, s: R() * rp.pl.L, d: R() < 0.5 ? 1 : -1, v: rr(1.35, 2.65), lat: rr(-0.22, 0.22) * Math.max(2.0, rp.w - 3.5), ph: R() * 6.28, col: new THREE.Color(pick(BOAT_PAL, BOAT_PAL.map(() => 1))) });
  }
}
const boatMesh = new THREE.InstancedMesh(boatGeo, vehMat, Math.max(1, BOATS.length));
const boatBrake = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, BOATS.length)), 1);
boatMesh.geometry.setAttribute('aBrake', boatBrake);
boatMesh.frustumCulled = false; boatMesh.castShadow = true; boatMesh.userData.dyn = true; boatMesh.receiveShadow = true; boatMesh.layers.set(1); boatMesh.count = 0; scene.add(boatMesh);

const wakeMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
  uniforms: { uTime: U.uTime, uSunCol: U.uSunCol, uAmbCol: U.uAmbCol, uNight: U.uNight, uMapXf: U.uMapXf },
  vertexShader: `varying vec2 vUv; varying vec3 vWPos; void main(){ vUv = uv; vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0); vWPos = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
  fragmentShader: `uniform float uTime, uNight; uniform vec3 uSunCol, uAmbCol; uniform vec4 uMapXf; varying vec2 vUv; varying vec3 vWPos;
    void main(){
      vec2 dEdge = min(vWPos.xz - uMapXf.xy, (uMapXf.xy + uMapXf.zw) - vWPos.xz);
      float inS = smoothstep(0.0, 5.0, min(dEdge.x, dEdge.y));
      if (inS < 0.01) discard;
      /* Kelvin V-wake: u=1 di buritan perahu -> u=0 melebar & meluruh mengikuti arus sungai */
      float u = 1.0 - vUv.x, y = abs(vUv.y - 0.5) * 2.0;
      float armPos = 0.14 + 0.72 * u;
      float vArm = 1.0 - smoothstep(0.03, 0.16 + 0.08 * u, abs(y - armPos));
      float ripple = 0.55 + 0.45 * sin(u * 26.0 - uTime * 8.5) * cos(y * 12.0);
      float trail = (1.0 - smoothstep(0.0, 0.25 + 0.35 * u, y)) * 0.32;
      float fade = smoothstep(0.0, 0.10, u) * pow(max(1.0 - u, 0.0), 1.35);
      float a = clamp((vArm * ripple + trail) * fade * inS * mix(0.68, 0.42, uNight), 0.0, 0.72);
      if (a < 0.01) discard;
      vec3 c = mix(vec3(0.84, 0.90, 0.92) * (0.45 + 0.55 * length(uSunCol * 0.5 + uAmbCol)), vec3(0.48, 0.58, 0.68), uNight);
      gl_FragColor = vec4(c, a);
    }`
});
const wakeMesh = new THREE.InstancedMesh(beamGeo, wakeMat, Math.max(1, BOATS.length));
wakeMesh.frustumCulled = false; wakeMesh.layers.set(1); wakeMesh.renderOrder = 2; wakeMesh.count = 0; scene.add(wakeMesh);

const _airM = new THREE.Matrix4(), _airQ = new THREE.Quaternion(), _airQ2 = new THREE.Quaternion(), _airQ3 = new THREE.Quaternion(), _airP = new THREE.Vector3(), _airS = new THREE.Vector3(), _boatAt = [0, 0, 0, 0];
function stepAirAndWater(dt, t) {
  const { CAM, ENV, RAIN_CELLS } = ctx;
  const inCel = U.uCel.value > 0.35;
  /* 1. Pesawat komersial + contrail golden hour dengan WEATHER RADAR AVOIDANCE (menghindari inti badai, turbulensi hujan, & lampu strobo!) */
  const minX = Math.max(SX0 - 80, -2300), maxX = Math.min(SX1 + 80, 1700), minZ = Math.max(SZ0 - 80, -1800), maxZ = Math.min(SZ1 + 80, 2100), zz = CAM.cur.zoom;
  const hasAnyRain = (ENV.anyRain || 0) > 0.04;
  for (let i = 0; i < AIR_JETS.length; i++) {
    const j = AIR_JETS[i];
    let tx = Math.cos(j.ang), tz = Math.sin(j.ang);
    /* Weather Radar Detour: saat mendeteksi sel badai di depan jalur, pesawat membelok (bank) lembut mengitari inti badai! */
    let steer = 0;
    if (hasAnyRain) {
      for (let c = 0; c < 8; c++) {
        const rc = U.uRainCell.value[c], rObj = RAIN_CELLS[c];
        if (rc.w < 0.35 || !(rObj && (rObj.stK > 0.22 || ENV.wxMode === 3))) continue;
        const dx = rc.x - j.x, dz = rc.y - j.z, dist = Math.hypot(dx, dz), avoidR = rc.z * 2.15 + 90;
        if (dist < avoidR && dist > 1) {
          const fwd = (dx * tx + dz * tz) / dist;
          if (fwd > -0.15) {
            const cross = tx * dz - tz * dx; /* >0: badai di kanan -> belok kiri (-), <0: belok kanan (+) */
            const urg = (1 - dist / avoidR) * Math.min(1.2, rc.w);
            steer += (cross >= 0 ? -1 : 1) * urg * 0.58;
          }
        }
      }
    }
    /* Kembali mulus ke rute dasar (baseAng) setelah lewat inti badai */
    let dAng = (j.baseAng ?? j.ang) - j.ang;
    dAng -= Math.round(dAng / 6.283185) * 6.283185;
    const turnRate = THREE.MathUtils.clamp(steer + dAng * 0.32, -0.14, 0.14);
    j.ang += turnRate * dt;
    tx = Math.cos(j.ang); tz = Math.sin(j.ang);
    const locR = hasAnyRain ? rainAtSafe(j.x, j.z) : 0;
    /* Turbulensi halus & variasi kecepatan saat menembus hujan */
    const spdEff = j.v * (1 - 0.14 * Math.min(1, locR));
    j.x += tx * spdEff * dt; j.z += tz * spdEff * dt;
    let wr = false;
    if (j.x > maxX) { j.x = minX; wr = true; } else if (j.x < minX) { j.x = maxX; wr = true; }
    if (j.z > maxZ) { j.z = minZ; wr = true; } else if (j.z < minZ) { j.z = maxZ; wr = true; }
    if (wr) { j.ang = j.baseAng ?? j.ang; j.bank = 0; }
    /* Contrail tumbuh pas Cerah & otomatis memendek/buyar saat kena hujan/badai! */
    const maxCL = Math.max(85, 620 * (1 - Math.min(0.86, locR * 0.78 + (ENV.stormT || 0) * 0.38)));
    j.cl = wr ? 0 : (j.cl < maxCL ? Math.min(maxCL, j.cl + spdEff * dt) : Math.max(maxCL, j.cl - spdEff * 1.45 * dt));
    const turbRoll = locR > 0.16 ? Math.sin(t * 2.8 + i * 3.1) * 0.04 * Math.min(1, locR) : 0;
    const turbY = locR > 0.16 ? Math.sin(t * 2.1 + i * 2.3) * 0.55 * Math.min(1, locR) : 0;
    const tgtBank = THREE.MathUtils.clamp(-turnRate * 0.85, -0.26, 0.26) + turbRoll;
    j.bank = (j.bank || 0) + (tgtBank - (j.bank || 0)) * Math.min(1, dt * 4.5);
    const yaw = Math.atan2(-tz, tx);
    _airQ.setFromAxisAngle(_pedY, yaw);
    _airQ2.setFromAxisAngle(_xA, j.bank);
    _airQ3.copy(_airQ).multiply(_airQ2);
    _airM.compose(_airP.set(j.x, j.y + turbY, j.z), _airQ3, _airS.setScalar(1));
    airJetMesh.setMatrixAt(i, _airM); airJetLights.setMatrixAt(i, _airM);
    /* Lampu strobo berkedip lebih rapat & terang saat hujan/badai! */
    const stPer = locR > 0.18 ? 0.78 : 1.35;
    airJetBrake.array[i] = ((t + j.phase) % stPer) < (locR > 0.18 ? 0.20 : 0.14) ? 1.0 : 0.0;
    /* [JET v2] pudar real-time saat zoom in + meredup halus saat terselimuti hujan deras */
    _jetNdc.set(j.x, j.y, j.z).project(ctx.state.cam);
    const dC = Math.hypot(_jetNdc.x, _jetNdc.y), zk = THREE.MathUtils.smoothstep(zz, 1.0, 2.4);
    const goal = Math.min(1 - 0.4 * zk, 1 - 0.68 * zk * (1 - THREE.MathUtils.smoothstep(dC, 0.15, 0.7))) * (1 - Math.min(0.45, locR * 0.38));
    j.fade += (goal - j.fade) * Math.min(1, dt * 3.5); airJetFade.array[i] = j.fade;
    /* Contrail stabil di ketinggian jalur pesawat (bebas goyang vertikal turbY, dirender post-TAA via JIT.projClean) */
    const cLen = Math.max(1, j.cl);
    _airM.compose(_airP.set(j.x - tx * (cLen * 0.5 + 14), j.y - 1.5, j.z - tz * (cLen * 0.5 + 14)), _airQ, _airS.set(cLen, 1, 24));
    contrailMesh.setMatrixAt(i, _airM);
  }
  airJetMesh.visible = airJetLights.visible = !inCel; airJetMesh.instanceMatrix.needsUpdate = true; airJetLights.instanceMatrix.needsUpdate = true; airJetBrake.needsUpdate = true; airJetFade.needsUpdate = true;
  jetMat.emissiveIntensity = Math.max(U.uNight.value * 1.1, (ENV.anyRain || 0) * 0.55);
  contrailMesh.visible = !inCel; contrailMesh.instanceMatrix.needsUpdate = true;

  /* 2. Helikopter patroli / VIP (menjauh halus dari inti badai & menyalakan lampu sorot saat hujan!) */
  for (let i = 0; i < AIR_HELIS.length; i++) {
    const h = AIR_HELIS[i], a = t * h.w + h.ph;
    let hx = h.cx + Math.cos(a) * h.rx, hz = h.cz + Math.sin(a) * h.rz;
    const vx = -Math.sin(a) * h.rx * h.w, vz = Math.cos(a) * h.rz * h.w;
    const hRain = hasAnyRain ? rainAtSafe(hx, hz) : 0;
    const yaw = Math.atan2(-vz, vx);
    _airQ.setFromAxisAngle(_pedY, yaw);
    _airQ2.setFromAxisAngle(_xA, Math.sign(h.w) * 0.14 + (hRain > 0.15 ? Math.sin(t * 8.2 + i) * 0.08 * Math.min(1, hRain) : 0));
    _airQ.multiply(_airQ2);
    const hy = h.y + Math.sin(t * 0.7 + h.ph) * 4.5 - Math.min(24, hRain * 22);
    _airM.compose(_airP.set(hx, hy, hz), _airQ, _airS.setScalar(1));
    heliMesh.setMatrixAt(i, _airM);
    heliBrake.array[i] = ((t * 1.6 + i * 0.7) % 1.0) < (hRain > 0.18 ? 0.30 : 0.20) ? 1.0 : 0.0;
    _airQ2.setFromAxisAngle(_pedY, t * 28.0 + i);
    _airM.compose(_airP.set(hx, hy + 1.62, hz), _airQ3.copy(_airQ).multiply(_airQ2), _airS.setScalar(1));
    heliRotorMesh.setMatrixAt(i, _airM);
    _airM.compose(_airP.set(hx, hy - 0.8, hz), _airQ, _airS.setScalar(1));
    heliBeamMesh.setMatrixAt(i, _airM);
  }
  heliMesh.visible = heliRotorMesh.visible = !inCel;
  heliBeamMesh.visible = !inCel && (U.uNight.value > 0.22 || (ENV.anyRain || 0) > 0.28);
  heliMesh.instanceMatrix.needsUpdate = true; heliBrake.needsUpdate = true;
  heliRotorMesh.instanceMatrix.needsUpdate = true; heliBeamMesh.instanceMatrix.needsUpdate = true;

  /* 3. Perahu & Getek Ciliwung / Banjir Kanal Barat + Kelvin V-Wake */
  let nb = 0;
  if (!inCel && BOATS.length) {
    for (let i = 0; i < BOATS.length; i++) {
      const b = BOATS[i];
      b.s += b.v * b.d * dt;
      if (b.s > b.rp.pl.L - 8) { b.s = b.rp.pl.L - 8; b.d = -1; }
      else if (b.s < 8) { b.s = 8; b.d = 1; }
      b.rp.pl.atInto(b.s, _boatAt);
      const x = _boatAt[0], z = _boatAt[1], tx0 = _boatAt[2], tz0 = _boatAt[3];
      const tx = tx0 * b.d, tz = tz0 * b.d;
      const bx = x + tz0 * b.lat, bz = z - tx0 * b.lat;
      if (!inView(bx, bz, 55)) continue;
      const yaw = Math.atan2(-tz, tx);
      const bob = Math.sin(t * 2.4 + b.ph) * 0.045;
      _airQ.setFromAxisAngle(_pedY, yaw);
      _airQ2.setFromAxisAngle(_xA, Math.sin(t * 1.9 + b.ph) * 0.06);
      _airM.compose(_airP.set(bx, 0.175 + bob, bz), _airQ3.copy(_airQ).multiply(_airQ2), _airS.setScalar(1));
      boatMesh.setMatrixAt(nb, _airM); boatMesh.setColorAt(nb, b.col);
      /* Riak V-wake memanjang 16 m di belakang buritan perahu */
      _airM.compose(_airP.set(bx - tx * 10.2, 0.215, bz - tz * 10.2), _airQ, _airS.set(16.5, 1, 5.2));
      wakeMesh.setMatrixAt(nb++, _airM);
    }
  }
  boatMesh.visible = wakeMesh.visible = nb > 0;
  boatMesh.count = wakeMesh.count = nb;
  if (nb > 0) { boatMesh.instanceMatrix.needsUpdate = true; if (boatMesh.instanceColor) boatMesh.instanceColor.needsUpdate = true; wakeMesh.instanceMatrix.needsUpdate = true; }
}

/* ---------- HUJAN LOKAL DUAL-SCALE (55% tirai hujan regional di bawah 8 sel awan + 45% hujan jalanan rapat saat zoom dekat, NOL sub-pixel!) ---------- */
const RAIN_N = MOBILE ? 4800 : 9600, rainGeo = new THREE.InstancedBufferGeometry(); rainGeo.copy(new THREE.PlaneGeometry(0.18, 1));
const rseed = new Float32Array(RAIN_N * 3); for (let i = 0; i < rseed.length; i++) rseed[i] = R();
rainGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(rseed, 3)); rainGeo.instanceCount = RAIN_N;
const rainMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { ...U, ...CLOUD_OVL_U, uLen: { value: 12 }, uPx: { value: 1 }, uStormK: cloudU.uStormK },
  vertexShader: `${GLSL_COMMON} attribute vec3 aSeed; uniform vec3 uRainC; uniform vec3 uRainBox; uniform float uLen; uniform float uPx; uniform float uClY; uniform float uStormK; varying float vA; varying vec3 vRW; varying vec2 vRUv; varying float vSt;
    void main(){
      /* Bedakan kerapatan Hujan biasa (~58% tetes) vs Badai deras (100% seluruh 9,600 tetes aktif!) */
      bool isLocal = aSeed.x >= 0.55;
      float isStorm = clamp(uStormK, 0.0, 1.0);
      vec3 c; float intensity = 0.0; vec2 w = vec2(0.0); float fall = 40.0;
      if (!isLocal) {
        /* 55% TIRAI HUJAN REGIONAL: jatuh langsung dari perut 8 sel awan mendung uRainCell[0..7] -> jelas terlihat di overview! */
        int ci = int(min(7.0, floor((aSeed.x / 0.55) * 8.0)));
        vec4 rc = uRainCell[ci];
        if (rc.w < 0.04) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vA = 0.0; return; }
        isStorm = clamp(max(uStormK, smoothstep(1.06, 1.32, rc.w)), 0.0, 1.0);
        if (isStorm < 0.25 && hash11(aSeed.z * 73.1 + aSeed.y * 19.3) > 0.62) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vA = 0.0; return; }
        w = windAt(rc.xy, uTime) * mix(1.35, 4.35, isStorm);
        fall = mix(38.0, 74.0, isStorm);
        float topH = uClY - mix(34.0, 42.0, isStorm);
        float T = uTime * fall + aSeed.z * 213.0;
        float cyc = floor((aSeed.y * topH + T) / topH);
        float ang = hash11(cyc * 1.37 + aSeed.x * 91.7) * 6.2831853;
        float edgeJ = 0.80 + 0.24 * hash11(cyc * 2.13 + aSeed.z * 57.3);
        float rad = sqrt(fract(aSeed.z * 7.13 + hash11(cyc + aSeed.y * 19.0))) * rc.z * 0.72 * edgeJ;
        c.y = topH - mod(aSeed.y * topH + T, topH);
        float dropT = (topH - c.y) / fall;
        c.xz = rc.xy + vec2(cos(ang), sin(ang)) * rad + w * dropT * 0.62;
        vec2 rSuv = mapUV(c);
        float rSlab = smoothstep(0.015, 0.075, rSuv.x) * smoothstep(0.985, 0.925, rSuv.x) * smoothstep(0.015, 0.075, rSuv.y) * smoothstep(0.985, 0.925, rSuv.y);
        float topFade = smoothstep(topH, topH - 64.0, c.y);
        float radFade = 1.0 - smoothstep(rc.z * 0.40, rc.z * 0.82, length(c.xz - rc.xy - w * dropT * 0.36));
        /* Di overview, tirai hujan volumetrik 3D yang memimpin + jarum hujan halus tetap terbaca jelas di bawah awan! */
        intensity = clamp(rc.w, 0.0, 1.4) * rSlab * topFade * radFade * mix(1.0, 0.54, smoothstep(0.65, 1.85, uPx));
      } else {
        /* 45% HUJAN DEKAT KAMERA: terkonsentrasi di kotak sekitar kamera saat zoom in, KETAT digerbang rainAt(c.xz) -> nol hujan di daerah kering! */
        if (isStorm < 0.25 && hash11(aSeed.z * 59.7 + aSeed.x * 31.1) > 0.62) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vA = 0.0; return; }
        vec2 boxXZ = min(uRainBox.xz * 0.62, vec2(440.0));
        float boxY = min(uClY - 46.0, max(120.0, uRainBox.y * 0.85));
        w = windAt(uRainC.xz, uTime) * mix(1.35, 4.35, isStorm);
        fall = mix(38.0, 74.0, isStorm);
        float T = uTime * fall + aSeed.z * 173.0;
        float cyc = floor((aSeed.y * boxY + T) / boxY);
        vec2 normXZ = vec2(fract((aSeed.x - 0.55) / 0.45 + hash11(cyc + aSeed.z * 29.0)), fract(aSeed.z + hash11(cyc * 1.7 + aSeed.y * 41.0)));
        c.y = boxY - mod(aSeed.y * boxY + T, boxY);
        vec2 rawXZ = normXZ * boxXZ - w * ((boxY - c.y) / fall) * 0.85;
        c.xz = uRainC.xz + mod(rawXZ - uRainC.xz + boxXZ * 0.5, boxXZ) - boxXZ * 0.5;
        vec2 rSuv = mapUV(c);
        float rSlab = smoothstep(0.015, 0.075, rSuv.x) * smoothstep(0.985, 0.925, rSuv.x) * smoothstep(0.015, 0.075, rSuv.y) * smoothstep(0.985, 0.925, rSuv.y);
        float locR = rainAt(c.xz);
        isStorm = clamp(max(uStormK, smoothstep(1.06, 1.32, locR)), 0.0, 1.0);
        float boxCov = boxXZ.x / max(uRainBox.x * 0.62, 1.0);
        intensity = clamp(locR, 0.0, 1.4) * rSlab * smoothstep(boxY, boxY - 34.0, c.y) * smoothstep(0.55, 0.95, boxCov);
      }
      if (intensity <= 0.04) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vA = 0.0; return; }
      vec3 dir = normalize(vec3(-w.x, fall, -w.y)); vec3 side = normalize(cross(dir, uCamBack) + vec3(1e-5, 0.0, 0.0));
      /* Jarum hujan tipis halus (bukan batang tebal generik!), lebih panjang & miring tajam saat Badai */
      float thick = mix(5.0, 9.0, isStorm) * uPx * mix(1.0, 1.30, uCel);
      float len = uLen * mix(1.15, 2.25, isStorm) * mix(0.90, 1.30, uCel);
      vec3 p = c + side * position.x * thick + dir * position.y * len;
      vRW = p; vRUv = uv; vSt = isStorm;
      vA = intensity * mix(0.28, 0.50, isStorm) * (0.65 + 0.55 * aSeed.z);
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  fragmentShader: `${GLSL_COMMON} uniform sampler2D tDepth; uniform vec2 uOvlRes; uniform float uIsOrtho; varying float vA; varying vec3 vRW; varying vec2 vRUv; varying float vSt;
    void main(){
      if (vA < 0.01) discard;
      float scZ = texture2D(tDepth, gl_FragCoord.xy / max(uOvlRes, vec2(1.0))).r;
      bool scSky = uRevZ > 0.5 ? (scZ <= 0.00004) : (scZ >= 0.9992);
      if (uIsOrtho > 0.5 && scSky) discard;
      /* Soft-depth contact + ground fade: NOL garis hujan kepotong patah saat menyentuh atap gedung & aspal, dan tetap tampil di langit Perspektif! */
      float dGap = uRevZ > 0.5 ? (gl_FragCoord.z - scZ) : (scZ - gl_FragCoord.z);
      float depthSoft = scSky ? 1.0 : smoothstep(0.0, uIsOrtho > 0.5 ? 0.0038 : 0.00025, dGap);
      float gndSoft = smoothstep(0.0, 7.5, vRW.y);
      if (depthSoft * gndSoft < 0.01) discard;
      float needle = smoothstep(0.0, 0.24, vRUv.y) * smoothstep(1.0, 0.16, vRUv.y) * smoothstep(0.5, 0.08, abs(vRUv.x - 0.5));
      if (needle < 0.02) discard;
      float lampCatch = uNight > 0.02 ? texture2D(uLampTex, mapUV(vRW)).r * exp(-max(vRW.y, 0.0) / 48.0) * uNight : 0.0;
      vec3 baseC = mix(vec3(0.76, 0.84, 0.94), vec3(0.90, 0.98, 1.18), uCel);
      vec3 sunRim = uSunCol * (0.36 * (1.0 - uNight));
      vec3 lampGlow = vec3(1.0, 0.78, 0.44) * lampCatch * 1.9;
      vec3 flashGlow = vec3(0.92, 1.0, 1.50) * uFlash * 3.0;
      vec3 c = baseC * mix(0.92, 0.24, uNight) + sunRim + lampGlow + flashGlow;
      float alpha = min(vA * needle * depthSoft * gndSoft * mix(1.0, 0.74, uNight) * (1.0 + lampCatch * 1.1 + uFlash * 1.4), mix(0.48, 0.72, vSt));
      gl_FragColor = vec4(c, alpha); }` });
const rain = new THREE.Mesh(rainGeo, rainMat); rain.frustumCulled = false; rain.layers.set(5); rain.renderOrder = 6; rain.visible = false; scene.add(rain);

/* ---------- [GLSL VOLUMETRIC FORKED LIGHTNING + VOLUMETRIC FLASH COLUMN] ----------
   Bukan LineBasicMaterial 1px! Ribbon quad 3D ber-GLSL dengan inti plasma HDR (tembus Kawase Bloom!) + korona biru-violet + kolom cahaya volumetrik! */
const BOLT_SEGS = 44, boltGeo = new THREE.InstancedBufferGeometry();
boltGeo.copy(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0));
const boltB0 = new Float32Array(BOLT_SEGS * 3), boltB1 = new Float32Array(BOLT_SEGS * 3), boltBW = new Float32Array(BOLT_SEGS * 4);
const boltA0 = new THREE.InstancedBufferAttribute(boltB0, 3).setUsage(THREE.DynamicDrawUsage);
const boltA1 = new THREE.InstancedBufferAttribute(boltB1, 3).setUsage(THREE.DynamicDrawUsage);
const boltAW = new THREE.InstancedBufferAttribute(boltBW, 4).setUsage(THREE.DynamicDrawUsage);
boltGeo.setAttribute('aB0', boltA0); boltGeo.setAttribute('aB1', boltA1); boltGeo.setAttribute('aBW', boltAW);
boltGeo.instanceCount = BOLT_SEGS;
const boltMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { ...U, ...CLOUD_OVL_U, uBoltOp: { value: 0 } },
  vertexShader: `${GLSL_COMMON} attribute vec3 aB0; attribute vec3 aB1; attribute vec4 aBW; uniform float uBoltOp; varying vec2 vUv; varying float vBr; varying float vOp; varying float vSd;
    void main(){
      if (uBoltOp < 0.01 || aBW.x <= 0.01) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vOp = 0.0; return; }
      vec3 seg = aB1 - aB0; float len = max(length(seg), 0.01);
      vec3 dir = seg / len;
      vec3 mid = (aB0 + aB1) * 0.5;
      vec3 toEye = isOrthographic ? uCamBack : normalize(cameraPosition - mid);
      vec3 side = normalize(cross(dir, toEye) + vec3(1e-5, 0.0, 0.0));
      /* Lebar adaptif agar kilat tetap terbaca tegas dari overview maupun zoom in */
      float w = aBW.x * mix(1.55, 0.65, smoothstep(0.5, 2.2, uZoom));
      vec3 p = mix(aB0, aB1, position.y) + side * (position.x * w);
      vUv = uv; vBr = aBW.y; vOp = uBoltOp * aBW.z; vSd = aBW.w;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  fragmentShader: `${GLSL_COMMON} uniform sampler2D tDepth; uniform vec2 uOvlRes; varying vec2 vUv; varying float vBr; varying float vOp; varying float vSd;
    void main(){
      if (vOp < 0.01) discard;
      float scZ = texture2D(tDepth, gl_FragCoord.xy / max(uOvlRes, vec2(1.0))).r;
      if (uRevZ > 0.5 ? (gl_FragCoord.z < scZ) : (gl_FragCoord.z > scZ)) discard;
      /* Micro-jitter listrik di sepanjang inti petir */
      float zig = (fbm(vec2(vUv.y * 10.0 + vSd * 19.0, uTime * 35.0)) - 0.5) * 0.14;
      float dx = abs(vUv.x - 0.5 + zig);
      float core   = exp(-pow(dx * 11.5, 2.0));
      float inner  = exp(-pow(dx * 4.8, 2.0));
      float corona = exp(-pow(dx * 2.1, 2.0));
      float endSoft = smoothstep(0.0, 0.06, vUv.y) * smoothstep(1.0, 0.94, vUv.y);
      vec3 col = vec3(4.5, 5.2, 7.2) * core + vec3(1.2, 1.9, 3.8) * inner + vec3(0.42, 0.58, 1.45) * corona * 0.65;
      float a = clamp((core * 1.1 + corona * 0.55) * vOp * mix(1.0, 0.68, vBr) * endSoft, 0.0, 1.0);
      gl_FragColor = vec4(col * a, a); }`
});
const boltMesh = new THREE.Mesh(boltGeo, boltMat); boltMesh.frustumCulled = false; boltMesh.layers.set(5); boltMesh.renderOrder = 8; boltMesh.visible = false; scene.add(boltMesh);

/* [VOLUMETRIC LIGHTNING FLASH SHAFT] Kolom cahaya volumetrik lembut menerangi tirai hujan & atmosfer di sekitar sambaran petir! */
const flashBeamGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
const flashBeamMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { ...U, ...CLOUD_OVL_U, uFlashCol: cloudU.uFlashCol, uFlashP: cloudU.uFlashP },
  vertexShader: `${GLSL_COMMON} uniform float uClY; uniform vec4 uFlashP; varying vec2 vUv;
    void main(){
      if (uFlash < 0.02) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      vec3 rt = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]) + vec3(1e-5, 0.0, 0.0));
      float w = clamp(uFlashP.z, 180.0, 680.0) + uFlash * 150.0;
      vec3 p = vec3(uFlashPos.x, 0.0, uFlashPos.z) + rt * (position.x * w) + vec3(0.0, position.y * (uClY - 12.0), 0.0);
      vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  fragmentShader: `${GLSL_COMMON} uniform sampler2D tDepth; uniform vec2 uOvlRes; uniform float uIsOrtho; uniform vec3 uFlashCol; varying vec2 vUv;
    void main(){
      if (uFlash < 0.02) discard;
      float scZ = texture2D(tDepth, gl_FragCoord.xy / max(uOvlRes, vec2(1.0))).r;
      bool scSky = uRevZ > 0.5 ? (scZ <= 0.00004) : (scZ >= 0.9992);
      if (uRevZ > 0.5 ? (gl_FragCoord.z < scZ) : (gl_FragCoord.z > scZ)) discard;
      float dGap = uRevZ > 0.5 ? (gl_FragCoord.z - scZ) : (scZ - gl_FragCoord.z);
      float depthSoft = scSky ? 1.0 : smoothstep(0.0, uIsOrtho > 0.5 ? 0.0045 : 0.0003, dGap);
      if (depthSoft < 0.005) discard;
      float xG = exp(-pow((vUv.x - 0.5) * 3.2, 2.0));
      float yG = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.45, vUv.y);
      float rays = 0.72 + 0.28 * fbm(vec2(vUv.x * 14.0, vUv.y * 2.5 - uTime * 3.0));
      float k = xG * yG * rays * uFlash * 0.36 * depthSoft;
      gl_FragColor = vec4(uFlashCol * 0.85 * k, k); }`
});
const flashBeam = new THREE.Mesh(flashBeamGeo, flashBeamMat); flashBeam.frustumCulled = false; flashBeam.layers.set(5); flashBeam.renderOrder = 7; flashBeam.visible = false; scene.add(flashBeam);
/* [OPSI A] Stiker asap/uap billboard jalanan dihapus — pasca-hujan cukup dari kilau aspal basah & pantulan genangan bersih! */
const steamMesh = { visible: false };
// percikan: cincin yang mengembang di tanah, juga ditambatkan ke dunia; tiap instance punya fase sendiri (di Anime: cincin ganda grafis 12 fps!)
const SPL_N = T3(700, 1500, 2600), splGeo = new THREE.InstancedBufferGeometry(); splGeo.copy(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
{ const a = new Float32Array(SPL_N * 3); for (let i = 0; i < a.length; i++) a[i] = R(); splGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(a, 3)); splGeo.instanceCount = SPL_N; }
const splMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U },
  vertexShader: `${GLSL_COMMON} attribute vec3 aSeed; uniform vec3 uRainC; uniform vec3 uRainBox; varying vec2 vUv; varying float vT; varying float vLocR;
    void main(){ float tS = mix(uTime, uCelT, uCel); float per = 0.55 + aSeed.z * 0.35, ph = tS / per + aSeed.x * 7.0, cyc = floor(ph); vT = fract(ph);
      vec2 tile = min(uRainBox.xz, vec2(220.0)); vec2 base = (vec2(hash11(cyc + aSeed.y * 13.0), hash11(cyc * 1.3 + aSeed.x * 29.0))) * tile;
      vec2 xz = uRainC.xz + mod(base - uRainC.xz + tile * 0.5, tile) - tile * 0.5; vUv = uv; float sz = (0.25 + vT * 0.9) * mix(1.0, 1.55, uCel);
      vLocR = rainAt(xz);
      gl_Position = vLocR > 0.02 ? projectionMatrix * viewMatrix * vec4(xz.x + position.x * sz, 0.615, xz.y + position.z * sz, 1.0) : vec4(2.0, 2.0, 2.0, 1.0); }`,
  fragmentShader: `uniform float uCel; varying vec2 vUv; varying float vT; varying float vLocR; void main(){ if (vLocR < 0.02) discard; float r = length(vUv - 0.5) * 2.0;
    float r1 = smoothstep(0.12, 0.0, abs(r - 0.8));
    float r2 = smoothstep(0.08, 0.0, abs(r - 0.45)) * uCel * 0.85;
    float ring = max(r1, r2) * (1.0 - vT);
    if (ring < 0.01) discard;
    vec3 col = mix(vec3(0.82, 0.87, 0.94), vec3(0.92, 1.02, 1.15), uCel);
    gl_FragColor = vec4(col, ring * min(vLocR, 1.2) * mix(0.55, 0.88, uCel)); }` });
const splash = new THREE.Mesh(splGeo, splMat); splash.frustumCulled = false; splash.layers.set(1); splash.visible = false; scene.add(splash);
const REAL_JETS = [];
for (const [cx, cz, ring, JN0, y0] of JET_SPEC) { const JN = Math.round(JN0 * 2.2);
  const jg = new THREE.InstancedBufferGeometry(); jg.copy(new THREE.IcosahedronGeometry(Math.max(0.07, ring * 0.0055), 0)); /* tetesan kecil, direntang searah kecepatan di shader → terbaca pancaran air, bukan gumpal kapas */
  const js = new Float32Array(JN * 2); for (let i = 0; i < JN; i++) { js[i * 2] = R(); js[i * 2 + 1] = R(); }
  jg.setAttribute('aJ', new THREE.InstancedBufferAttribute(js, 2)); jg.instanceCount = JN;
  const jm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uC: { value: new THREE.Vector3(cx, y0, cz) }, uRing: { value: ring } },
    vertexShader: `${GLSL_COMMON} attribute vec2 aJ; uniform vec3 uC; uniform float uRing; varying float vA;
      void main(){ float outer = step(aJ.x, 0.7); float ring = mix(uRing * 0.38, uRing, outer); float n = mix(8.0, 24.0, outer); float jet = floor(aJ.x * 1000.0); float an = (mod(jet, n) / n) * 6.2831;
        float k = clamp(uRing / 18.0, 0.25, 1.0); float T = 2.4 * sqrt(k); float t = fract(uTime / T + aJ.y) * T; vec2 dir = vec2(cos(an), sin(an));
        float up = mix(16.0, 11.0, outer) * k; float out_ = mix(1.2, -2.2, outer) * k;
        vec3 p = uC + vec3(dir.x*ring, 0.0, dir.y*ring) + vec3(dir.x*out_*t, up*t - 4.9*t*t, dir.y*out_*t); p.xz += windAt(uC.xz, uTime) * 0.12 * t * t;
        vA = (1.0 - t/T) * step(0.0, p.y - uC.y) * 0.5; vec3 vel = vec3(dir.x*out_, up - 9.8*t, dir.y*out_); vec3 vd = normalize(vel + vec3(1e-4)); float st = clamp(length(vel) * 0.07, 1.0, 3.2);
        vec3 q = position * (1.0 + t*0.9); q += vd * dot(q, vd) * (st - 1.0); /* rentang searah lintasan: pancaran kontinu */ gl_Position = projectionMatrix * viewMatrix * vec4(p + q, 1.0); }`,
    fragmentShader: `uniform float uNight; varying float vA; void main(){ gl_FragColor = vec4(mix(vec3(0.92,0.95,0.97), vec3(1.4,1.3,1.1), uNight), vA); }` });
  const jets = new THREE.Mesh(jg, jm); jets.frustumCulled = false; jets.layers.set(1); scene.add(jets); REAL_JETS.push(jets);
}
/* semburan menari (kolam besar): tiap nozzle = tabung air menengah vertikal yang bergelombang tinggi lewat lift & jatuh,
   busur menyilang dari baris tepi; sudut lift = gelombang sinus sepanjang barisan + sedikit hembusan angin */
if (JET_ARR.length) { const JN = JET_ARR.length;
  const jg = new THREE.InstancedBufferGeometry(); jg.copy(new THREE.IcosahedronGeometry(0.06, 0));
  const js = new Float32Array(JN * 4); JET_ARR.forEach(([x, z, st, ph], i) => { js[i * 4] = x; js[i * 4 + 1] = z; js[i * 4 + 2] = st; js[i * 4 + 3] = ph; });
  jg.setAttribute('aJ4', new THREE.InstancedBufferAttribute(js, 4)); jg.instanceCount = JN;
  const jm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U },
    vertexShader: `${GLSL_COMMON} attribute vec4 aJ4; varying float vA; varying float vL;
      void main(){ float st = aJ4.z, ph = aJ4.w, T = 2.4;
        float lift = 0.5 + 0.5 * sin(uTime * 1.1 + ph * 6.2831); /* gelombang koreografi sepanjang barisan */
        float up = st > 0.5 ? mix(6.0, 13.5, lift) : mix(3.2, 7.0, lift);
        vec3 base = vec3(aJ4.x, 0.42, aJ4.y);
        float tt = fract(uTime / T + ph) * T;
        vec3 p = base + vec3(0.0, up * tt - 4.9 * tt * tt, 0.0); vec3 vel = vec3(0.0, up - 9.8 * tt, 0.0);
        vec2 W = windAt(aJ4.xy, uTime); p.xz += W * 0.05 * tt * tt;
        vA = (1.0 - tt / T) * step(0.0, p.y - 0.42) * 0.42; vL = lift;
        vec3 vd = normalize(vel + vec3(1e-4, 0.0, 0.0)); float st2 = clamp(length(vel) * 0.07, 1.0, 3.0);
        vec3 q = position * (1.0 + tt * 0.8); q += vd * dot(q, vd) * (st2 - 1.0);
        gl_Position = projectionMatrix * viewMatrix * vec4(p + q, 1.0); }`,
    fragmentShader: `uniform float uNight; varying float vA; varying float vL; void main(){ gl_FragColor = vec4(mix(vec3(0.92,0.95,0.97), vec3(1.5,1.25,1.0), uNight) * (0.85 + 0.3 * vL), vA); }` });
  const jets = new THREE.Mesh(jg, jm); jets.frustumCulled = false; jets.layers.set(1); scene.add(jets); REAL_JETS.push(jets); }

  Object.assign(ctx, {
    AIR_JETS, BOLT_SEGS, CDBG, CLOUDS, CLOUD_OVL_U, CLOUD_P, CL_PTR, CN, REAL_JETS, airJetMesh, boatMesh, boltA0, boltA1, boltAW, boltB0, boltB1, boltBW, boltMat, boltMesh, cloudMesh, cloudU, cloudVeilMesh, cloudVeilU, contrailMesh, flashBeam, heliBeamMesh, heliMesh, heliRotorMesh, jetGeo, jetLightGeo, rain, rainMat, splash, steamMesh, stepAirAndWater, wakeMesh
  });
}
