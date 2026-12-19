/**
 * Venue Life, Outdoor Sports Courts & GBK Architectural Stadium Light Rig (`src/sim/events/venue-life-events.js`).
 *
 * Registers real outdoor sports/recreation affordance zones and GBK mega-events:
 *   - Lapangan Banteng (`575, -1020`), Borobudur Tennis (`845, -1195`), DITKESAD Basketball
 *     (`825, -985`), and GBK Stadium Ring courts around SUGBK (`-2754.98, 3836.22`).
 *   - Active morning (`06:00..09:30`) and evening (`16:00..21:00`) when `rain < 0.35`.
 *   - `gbk_match` / `gbk_concert`: sets `ctx.state._gbkEventSurge` OD demand surge AND drives
 *     a **16-fixture architectural stadium-mounted moving-head lighting rig** bolted flush onto
 *     exact `r9474954` SUGBK Temu Gelang roof geometry (`yRoofTop(th) = 30.8 + 3.8 * sin(th)^2`,
 *     8 inner oculus steel-ring fixtures + 8 outer crown-rim fixtures, zero floating, zero fascia
 *     clipping, 5-hue multi-color concert palette, 4-cue continuous choreography driven by `simT`,
 *     pure `THREE.ShaderMaterial` with ZERO shader-hook keys, properly tracked in `venueEvents` scope).
 *
 * Deterministic. Safe to import in headless Node tests (Three.js visuals lazily gated).
 */
import * as THREE from 'three';
import { EVENT_CLEARED } from './world-event-director.js';
import { EVENT_MODE_GBK_MATCH, EVENT_MODE_GBK_CONCERT } from '../world-context.js';
import { setCertifiedRegionActive } from '../pedestrian/spatial/regional-graph.js';

/* Exact r9474954 SUGBK OBB box center & Temu Gelang orientation matching getB('r9474954') / sugbk-stadium.test.mjs */
export const SUGBK_CENTER = Object.freeze({
  x: -2757.55,
  z: 3865.07,
  ang: -1.53273,
  ux: Math.cos(-1.53273),
  uz: Math.sin(-1.53273),
  innerRx: 97.6,
  innerRz: 67.6,
  outerRx: 155.5,
  outerRz: 129.5,
});

/** Exact Temu Gelang undulating roof top elevation matching senayan-gbk-dpr.js:3166. */
export function sugbkRoofTopY(th) {
  const s = Math.sin(th);
  return 30.8 + 3.8 * s * s;
}

/** Transform stadium local (u = N-S major axis, v = E-W minor axis) into world (x, z). */
export function sugbkLocalToWorld(u, v) {
  return [
    SUGBK_CENTER.x + u * SUGBK_CENTER.ux - v * SUGBK_CENTER.uz,
    SUGBK_CENTER.z + u * SUGBK_CENTER.uz + v * SUGBK_CENTER.ux,
  ];
}

export const OUTDOOR_SPORTS_COURTS = Object.freeze([
  { id: 'court_lapangan_banteng', name: 'Lapangan Banteng Sport Field', x: 575, z: -1020, kind: 'football', radiusM: 48 },
  { id: 'court_borobudur_tennis', name: 'Hotel Borobudur Tennis Courts', x: 845, z: -1195, kind: 'tennis', radiusM: 32 },
  { id: 'court_ditkesad_basket', name: 'DITKESAD Basketball Court', x: 825, z: -985, kind: 'basketball', radiusM: 22 },
  { id: 'court_gbk_basket_ad', name: 'GBK Lapangan Basket A-D', x: -2677, z: 3352, kind: 'basketball', radiusM: 46 },
  { id: 'court_gbk_soccer_a', name: 'GBK Lapangan Sepak Bola A', x: -2689, z: 3450, kind: 'football', radiusM: 52 },
  { id: 'court_gbk_tennis_barat', name: 'GBK Outdoor Tennis Courts', x: -2931, z: 3989, kind: 'tennis', radiusM: 38 },
]);

export function isCourtActiveWindow(hour, rainIntensity = 0) {
  if (rainIntensity >= 0.35) return false;
  return (hour >= 6.0 && hour <= 9.5) || (hour >= 16.0 && hour <= 21.0);
}

/* Refined cinematic concert palette (5 distinct atmospheric hues, balanced saturation for Mie haze) */
const CONCERT_PALETTE = [
  [0.24, 0.86, 1.00], // Atmospheric Cyan
  [0.98, 0.32, 0.76], // Concert Magenta
  [0.58, 0.42, 1.00], // Indigo Violet
  [1.00, 0.82, 0.44], // Warm Tungsten Gold
  [0.26, 0.96, 0.72], // Emerald Teal
];

/* Match palette: crisp stadium white-gold + Garuda red-white ceremonial accents */
const MATCH_PALETTE = [
  [1.00, 0.95, 0.82], // Stadium Warm White
  [0.88, 0.94, 1.00], // Stadium Cool White
  [1.00, 0.26, 0.22], // Garuda Red Accent
  [1.00, 0.96, 0.90], // Garuda White Accent
];

function evalConcertCue(cueIdx, idx, isInner, th, simT) {
  const smoothBeat = 0.5 - 0.5 * Math.cos(simT * 0.78539816339); // 8 s period harmonic
  if (cueIdx === 0) {
    // Cue 0: Crown Convergence — all 16 beams lean inward to cross high above center pitch
    return [
      (isInner ? -0.34 : -0.44) + 0.10 * Math.sin(simT * 1.15 + idx * 0.4),
      0.18 * Math.sin(simT * 0.85 + (isInner ? 0 : Math.PI)),
      0.92 + 0.16 * smoothBeat,
    ];
  }
  if (cueIdx === 1) {
    // Cue 1: 360-degree Stadium Wave Chase around Temu Gelang ring
    const wavePhase = simT * 1.85 - th * 2.0;
    return [
      0.32 * Math.sin(wavePhase) - 0.08,
      0.24 * Math.cos(wavePhase),
      0.74 + 0.36 * (0.5 + 0.5 * Math.sin(wavePhase)),
    ];
  }
  if (cueIdx === 2) {
    // Cue 2: Inner vs Outer Counter-Rotating Scissors
    const dir = isInner ? 1 : -1;
    return [
      -0.16 + 0.22 * Math.sin(simT * 1.35 * dir + idx * 0.8),
      0.40 * Math.sin(simT * 1.15 * dir + th),
      0.86 + 0.20 * Math.abs(Math.cos(simT * 1.6 + idx * 0.5)),
    ];
  }
  // Cue 3: Skyward Celebratory Fan Burst
  return [
    (isInner ? -0.10 : 0.30) + 0.14 * Math.cos(simT * 1.55 + idx * 0.6),
    0.18 * Math.sin(simT * 1.25 + idx),
    0.88 + 0.22 * (0.5 + 0.5 * Math.sin(simT * 2.4 + idx * 1.1)),
  ];
}

/**
 * Compute deterministic C2-continuous looping 4-cue choreography pose & color for fixture `idx` (0..15).
 * Smooth 2.6 s quintic crossfade between adjacent cues guarantees ZERO sudden snaps or resets across
 * every cue boundary and full 32 s loop wrap!
 */
export function evaluateGbkChoreography(idx, isInner, th, simT, isConcert) {
  const pal = isConcert ? CONCERT_PALETTE : MATCH_PALETTE;
  const tSafe = Number.isFinite(simT) ? Math.max(0, simT) : 0;
  const cueCycleS = 8.0;
  const blendS = 2.6;
  const cycleFloor = Math.floor(tSafe / cueCycleS);
  const cueIdx = cycleFloor & 3;
  const nextCueIdx = (cueIdx + 1) & 3;
  const localT = tSafe - cycleFloor * cueCycleS;

  // Outward unit normal in world XZ around the ellipse
  const rx = isInner ? SUGBK_CENTER.innerRx : SUGBK_CENTER.outerRx;
  const rz = isInner ? SUGBK_CENTER.innerRz : SUGBK_CENTER.outerRz;
  const [wx, wz] = sugbkLocalToWorld(Math.cos(th) * rx, Math.sin(th) * rz);
  const dx = wx - SUGBK_CENTER.x;
  const dz = wz - SUGBK_CENTER.z;
  const dLen = Math.hypot(dx, dz) || 1;
  const outX = dx / dLen;
  const outZ = dz / dLen;
  const tanX = -outZ;
  const tanZ = outX;

  let radialTilt = 0.0;
  let tangTilt = 0.0;
  let pulseMul = 1.0;

  if (isConcert) {
    const [rA, tA, pA] = evalConcertCue(cueIdx, idx, isInner, th, tSafe);
    if (localT > cueCycleS - blendS) {
      const u = Math.min(1, Math.max(0, (localT - (cueCycleS - blendS)) / blendS));
      // C2 quintic smootherstep (zero velocity & acceleration discontinuity at cue handoff!)
      const w = u * u * u * (u * (u * 6 - 15) + 10);
      const [rB, tB, pB] = evalConcertCue(nextCueIdx, idx, isInner, th, tSafe);
      radialTilt = rA + (rB - rA) * w;
      tangTilt = tA + (tB - tA) * w;
      pulseMul = pA + (pB - pA) * w;
    } else {
      radialTilt = rA;
      tangTilt = tA;
      pulseMul = pA;
    }
  } else {
    // Match mode: stately slow continuous ceremonial sweeps over stadium bowl
    radialTilt = (isInner ? -0.22 : -0.30) + 0.12 * Math.sin(tSafe * 0.55 + idx * 0.7);
    tangTilt = 0.14 * Math.cos(tSafe * 0.45 + th);
    pulseMul = 0.90 + 0.12 * Math.sin(tSafe * 1.2 + idx);
  }

  // Smooth C1 continuous cyclic palette blend (zero color snaps on loop!)
  const colorShift = isConcert ? (tSafe * 0.16 + idx * 0.62 + (isInner ? 1.5 : 0)) : (idx * 0.5 + (isInner ? 0 : 2));
  const ci0 = Math.floor(colorShift) % pal.length;
  const ci1 = (ci0 + 1) % pal.length;
  const cfRaw = colorShift - Math.floor(colorShift);
  const cf = cfRaw * cfRaw * (3 - 2 * cfRaw);
  const c0 = pal[ci0], c1 = pal[ci1];
  const r = c0[0] + (c1[0] - c0[0]) * cf;
  const g = c0[1] + (c1[1] - c0[1]) * cf;
  const b = c0[2] + (c1[2] - c0[2]) * cf;

  // Build normalized 3D beam direction vector (always strongly upward +Y, never dipping into roof!)
  const dirX = outX * radialTilt + tanX * tangTilt;
  const dirY = 1.0;
  const dirZ = outZ * radialTilt + tanZ * tangTilt;
  const inv = 1 / Math.hypot(dirX, dirY, dirZ);

  return {
    dirX: dirX * inv,
    dirY: dirY * inv,
    dirZ: dirZ * inv,
    r, g, b,
    pulseMul,
    cueIdx,
  };
}

/**
 * Create 16 stadium-mounted moving-head fixtures bolted flush onto SUGBK's Temu Gelang roof ring
 * + 16 animated multi-color volumetric beams (pure THREE.ShaderMaterial, zero shader-hook keys!).
 */
function createGbkStadiumLightRig(ctx) {
  const scene = ctx?.scene;
  if (!scene) return null;

  const group = new THREE.Group();
  group.name = 'gbk_event_searchlights';
  group.visible = false;

  const COUNT = 16;
  const baseGeo = new THREE.CylinderGeometry(1.65, 2.15, 1.45, 12);
  baseGeo.translate(0, 0.65, 0);
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.45, metalness: 0.8 });

  const headGeo = new THREE.CylinderGeometry(1.30, 1.05, 2.0, 12);
  headGeo.translate(0, 1.30, 0);
  const headMat = new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.35, metalness: 0.85 });

  const lensGeo = new THREE.CylinderGeometry(1.24, 1.24, 0.26, 14);
  lensGeo.translate(0, 2.28, 0);
  const lensMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });

  // Stadium-scale xenon sky-tracker volume: 1.35 m lens throat flaring to 18.0 m invisible-skirt haze cone over 240 m
  // Luminous Gaussian body stays bold (~7-10 m wide in mid-air) while outer 45% skirt feathers cleanly to 0.000!
  const coneGeo = new THREE.CylinderGeometry(18.0, 1.35, 240, 28, 1, true);
  coneGeo.translate(0, 120.0, 0);

  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vAxisW;
      varying vec3 vViewW;
      varying vec3 vWorldPos;
      varying vec3 vCol;
      void main() {
        vUv = uv;
        #ifdef USE_INSTANCING_COLOR
          vCol = instanceColor;
        #else
          vCol = vec3(1.0);
        #endif
        mat4 instM = modelMatrix;
        #ifdef USE_INSTANCING
          instM = modelMatrix * instanceMatrix;
        #endif
        vec4 wp = instM * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        mat3 rotM = mat3(instM);
        vNormalW = normalize(rotM * normal);
        vAxisW = normalize(rotM * vec3(0.0, 1.0, 0.0));
        // Exact camera ray for both Orthographic (diorama) and Perspective cameras
        vViewW = projectionMatrix[3][3] > 0.5
          ? normalize(vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]))
          : normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vAxisW;
      varying vec3 vViewW;
      varying vec3 vWorldPos;
      varying vec3 vCol;
      void main() {
        // CylinderGeometry (non-rotated): d = 0.0 at lens emitter, 1.0 at +220 m upper sky
        float d = clamp(vUv.y, 0.0, 1.0);
        vec3 A = normalize(vAxisW);
        vec3 V = normalize(vViewW);
        vec3 N = normalize(vNormalW);

        // Project N & V onto the plane perpendicular to beam axis A so center is ALWAYS 1.0 and edge is ALWAYS 0.0
        // regardless of diorama camera pitch or fixture choreography tilt!
        vec3 Vp = V - A * dot(V, A);
        float sinView = length(Vp);
        vec3 Np = N - A * dot(N, A);
        float nLen = length(Np);
        if (sinView < 0.08 || nLen < 0.001) discard;
        float ndvPerp = max(0.0, dot(Np / nLen, Vp / sinView));
        float r2 = clamp(1.0 - ndvPerp * ndvPerp, 0.0, 1.0);

        // Soft entry bloom right out of the glowing lens + guaranteed extinction well before mesh tip
        float baseSoft = smoothstep(0.0, 0.014, d);
        float topGuard = 1.0 - smoothstep(0.62, 1.0, d);
        float viewFade = smoothstep(0.08, 0.35, sinView);

        // True Gaussian radial beam irradiance: bold lush Mie atmospheric veil + strong glowing inner shaft (0.000 at edge!)
        float outerRadial = exp(-r2 * 3.10) * (1.0 - smoothstep(0.28, 1.0, r2));
        float innerRadial = exp(-r2 * 9.50) * (1.0 - smoothstep(0.18, 1.0, r2));

        // True Beer-Lambert exponential + inverse-square sky extinction (long dramatic fade dissolving seamlessly into night sky)
        float outerLong = exp(-d * 2.35) * pow(1.0 - d, 1.85) * topGuard;
        float innerLong = exp(-d * 4.10) * pow(1.0 - d, 1.35) * topGuard;

        // 3D world-space humid Jakarta night-air mist eddies drifting slowly through the light shaft
        vec3 p = vWorldPos * 0.022 + vec3(uTime * 0.12, -uTime * 0.20, uTime * 0.08);
        float m1 = sin(p.x * 1.7 + cos(p.y * 1.3 + p.z * 1.1));
        float m2 = sin(p.y * 2.8 - p.z * 2.0 + uTime * 0.30 + cos(p.x * 2.3));
        float m3 = cos(p.z * 4.1 + p.x * 3.5 - p.y * 2.9);
        float mist = 0.76 + 0.24 * (0.50 * m1 + 0.32 * m2 + 0.18 * m3);

        float coreEnergy = innerRadial * innerLong * 0.62;
        float hazeEnergy = outerRadial * outerLong * mist * 0.44;
        float alpha = (coreEnergy + hazeEnergy) * baseSoft * viewFade * uIntensity;
        if (alpha < 0.0015) discard;

        // Hot incandescent white-tinted throat near fixture, rich atmospheric hue out in the mist
        float hotMix = clamp(coreEnergy / max(0.001, coreEnergy + hazeEnergy), 0.0, 1.0) * exp(-d * 3.8);
        vec3 col = mix(vCol, vec3(1.0, 0.98, 0.94), hotMix * 0.62) * (1.08 + 0.42 * uIntensity);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  // Grounded stadium roof-spill & emitter corona: softly illuminates SUGBK's Temu Gelang membrane under each fixture
  const spillGeo = new THREE.PlaneGeometry(28, 28);
  spillGeo.rotateX(-Math.PI / 2);
  spillGeo.translate(0, 0.24, 0);
  const spillMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
    uniforms: { uIntensity: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vCol;
      void main() {
        vUv = uv;
        #ifdef USE_INSTANCING_COLOR
          vCol = instanceColor;
        #else
          vCol = vec3(1.0);
        #endif
        mat4 instM = modelMatrix;
        #ifdef USE_INSTANCING
          instM = modelMatrix * instanceMatrix;
        #endif
        gl_Position = projectionMatrix * viewMatrix * instM * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vCol;
      void main() {
        vec2 c = vUv * 2.0 - 1.0;
        float r2 = dot(c, c);
        if (r2 >= 1.0) discard;
        float glow = exp(-r2 * 5.2) * (1.0 - r2);
        float core = exp(-r2 * 22.0);
        float a = (glow * 0.28 + core * 0.42) * uIntensity;
        if (a < 0.002) discard;
        vec3 col = mix(vCol, vec3(1.0), core * 0.75);
        gl_FragColor = vec4(col, a);
      }
    `,
  });

  const baseMesh = new THREE.InstancedMesh(baseGeo, baseMat, COUNT);
  const headMesh = new THREE.InstancedMesh(headGeo, headMat, COUNT);
  const lensMesh = new THREE.InstancedMesh(lensGeo, lensMat, COUNT);
  const beamMesh = new THREE.InstancedMesh(coneGeo, beamMat, COUNT);
  const spillMesh = new THREE.InstancedMesh(spillGeo, spillMat, COUNT);

  for (const m of [baseMesh, headMesh, lensMesh, beamMesh, spillMesh]) {
    m.frustumCulled = false;
    m.userData.noCold = true;
    m.userData.noSplit = true;
    group.add(m);
  }

  // Precompute all 16 roof-bolted anchor mounts (8 inner oculus tension ring + 8 outer crown rim)
  const mounts = [];
  const _m4 = new THREE.Matrix4();
  const _q = new THREE.Quaternion();
  const _pos = new THREE.Vector3();
  const _scl = new THREE.Vector3(1, 1, 1);
  const _up = new THREE.Vector3(0, 1, 0);
  const _dir = new THREE.Vector3();
  const _col = new THREE.Color();

  // Resolve exact live r9474954 OBB frame when landmark registry is mounted, else canonical constants
  const liveB = typeof ctx?.getB === 'function' ? ctx.getB('r9474954') : null;
  const cx = liveB ? liveB.cx : SUGBK_CENTER.x;
  const cz = liveB ? liveB.cz : SUGBK_CENTER.z;
  const ang = liveB?.o ? liveB.o.a : SUGBK_CENTER.ang;
  const ux = Math.cos(ang), uz = Math.sin(ang);

  for (let i = 0; i < COUNT; i++) {
    const isInner = i < 8;
    const k = i & 7;
    const th = ((k + (isInner ? 0 : 0.5)) / 8) * Math.PI * 2;
    const rx = isInner ? SUGBK_CENTER.innerRx : SUGBK_CENTER.outerRx;
    const rz = isInner ? SUGBK_CENTER.innerRz : SUGBK_CENTER.outerRz;
    const u = Math.cos(th) * rx;
    const v = Math.sin(th) * rz;
    const wx = cx + u * ux - v * uz;
    const wz = cz + u * uz + v * ux;
    // Seated flush directly onto SUGBK's undulating Temu Gelang roof surface / inner tension ring!
    const wy = sugbkRoofTopY(th) + (isInner ? 0.18 : -0.04);
    mounts.push({ idx: i, isInner, th, x: wx, y: wy, z: wz });

    // Static grounded roof pedestal base
    _pos.set(wx, wy, wz);
    _q.identity();
    _m4.compose(_pos, _q, _scl);
    baseMesh.setMatrixAt(i, _m4);
    headMesh.setMatrixAt(i, _m4);
    lensMesh.setMatrixAt(i, _m4);
    beamMesh.setMatrixAt(i, _m4);
    spillMesh.setMatrixAt(i, _m4);
    _col.setRGB(1, 1, 1);
    lensMesh.setColorAt(i, _col);
    beamMesh.setColorAt(i, _col);
    spillMesh.setColorAt(i, _col);
  }
  baseMesh.instanceMatrix.needsUpdate = true;
  spillMesh.instanceMatrix.needsUpdate = true;
  if (lensMesh.instanceColor) lensMesh.instanceColor.needsUpdate = true;
  if (beamMesh.instanceColor) beamMesh.instanceColor.needsUpdate = true;
  if (spillMesh.instanceColor) spillMesh.instanceColor.needsUpdate = true;

  scene.add(group);

  const scope = ctx.resources?.createScope?.('venueEvents');
  if (scope) {
    scope.trackGeometry(baseGeo);
    scope.trackGeometry(headGeo);
    scope.trackGeometry(lensGeo);
    scope.trackGeometry(coneGeo);
    scope.trackGeometry(spillGeo);
    scope.trackMaterial(baseMat);
    scope.trackMaterial(headMat);
    scope.trackMaterial(lensMat);
    scope.trackMaterial(beamMat);
    scope.trackMaterial(spillMat);
  }

  return {
    group,
    mounts,
    baseMesh,
    headMesh,
    lensMesh,
    beamMesh,
    spillMesh,
    beamMat,
    update(simT, intensity, isConcert) {
      group.visible = intensity > 0.02;
      if (!group.visible) return;
      beamMat.uniforms.uTime.value = simT;
      beamMat.uniforms.uIntensity.value = intensity;
      spillMat.uniforms.uIntensity.value = intensity;

      for (let i = 0; i < mounts.length; i++) {
        const m = mounts[i];
        const pose = evaluateGbkChoreography(i, m.isInner, m.th, simT, isConcert);
        _pos.set(m.x, m.y, m.z);
        _dir.set(pose.dirX, pose.dirY, pose.dirZ);
        _q.setFromUnitVectors(_up, _dir);
        _scl.set(1, 1, 1);
        _m4.compose(_pos, _q, _scl);
        headMesh.setMatrixAt(i, _m4);
        lensMesh.setMatrixAt(i, _m4);

        // Anchor beam origin directly at the tilted glowing lens aperture (zero gap when pulse scaling!)
        _pos.set(m.x + pose.dirX * 2.28, m.y + pose.dirY * 2.28, m.z + pose.dirZ * 2.28);
        _scl.set(1, 0.88 + 0.18 * pose.pulseMul, 1);
        _m4.compose(_pos, _q, _scl);
        beamMesh.setMatrixAt(i, _m4);

        _col.setRGB(pose.r * pose.pulseMul, pose.g * pose.pulseMul, pose.b * pose.pulseMul);
        lensMesh.setColorAt(i, _col);
        beamMesh.setColorAt(i, _col);
        spillMesh.setColorAt(i, _col);
      }
      headMesh.instanceMatrix.needsUpdate = true;
      lensMesh.instanceMatrix.needsUpdate = true;
      beamMesh.instanceMatrix.needsUpdate = true;
      if (lensMesh.instanceColor) lensMesh.instanceColor.needsUpdate = true;
      if (beamMesh.instanceColor) beamMesh.instanceColor.needsUpdate = true;
      if (spillMesh.instanceColor) spillMesh.instanceColor.needsUpdate = true;
    },
    dispose() {
      group.visible = false;
      if (group.parent) group.parent.remove(group);
      if (scope) scope.dispose();
      else {
        baseGeo.dispose(); headGeo.dispose(); lensGeo.dispose(); coneGeo.dispose(); spillGeo.dispose();
        baseMat.dispose(); headMat.dispose(); lensMat.dispose(); beamMat.dispose(); spillMat.dispose();
      }
    },
  };
}

export function registerVenueLifeHandlers(director, ctx) {
  let _rig = null;
  const _ensureRig = () => {
    if (!_rig && ctx?.scene) {
      _rig = createGbkStadiumLightRig(ctx);
    }
    return _rig;
  };

  /* 1) Outdoor Sports Court Activity Zones */
  director.registerEventHandler({
    id: 'sports_court_activity',
    defaultCooldownS: 30,
    canTrigger: ({ ctx: c, wCtx, active }) => {
      if (active.some((e) => e.type === 'sports_court_activity')) return false;
      const hour = c?.ENV?.hour ?? wCtx?.hour ?? 10;
      const rain = wCtx?.rainIntensity ?? (c?.ENV?.anyRain ?? 0);
      return isCourtActiveWindow(hour, rain);
    },
    start: (ev, { rng, params }) => {
      const court = params.court || OUTDOOR_SPORTS_COURTS[Math.floor(rng() * OUTDOOR_SPORTS_COURTS.length)];
      ev.x = court.x;
      ev.z = court.z;
      ev.radiusM = court.radiusM;
      ev.durationS = params.durationS ?? 90;
      ev.data = { courtId: court.id, courtName: court.name, kind: court.kind };
      return true;
    },
    step: (ev, _dt, { ctx: c, wCtx, ageS }) => {
      const hour = c?.ENV?.hour ?? wCtx?.hour ?? 10;
      const rain = wCtx?.rainIntensity ?? (c?.ENV?.anyRain ?? 0);
      if (!isCourtActiveWindow(hour, rain) || ageS >= ev.durationS) return EVENT_CLEARED;
      return null;
    },
    getAffordances: (ev) => [{
      id: `aff_court_${ev.id}`,
      eventId: ev.id,
      kind: `play_${ev.data.kind}`,
      x: ev.x,
      z: ev.z,
      radiusM: ev.radiusM,
    }],
    resolve: () => {},
  });

  /* 2) GBK Mega-Event (Match / Concert) with OD surge + 16 Roof-Mounted Choreographed Beams */
  function registerGbkHandler(id, modeName, isConcert) {
    director.registerEventHandler({
      id,
      autoRoll: false,
      defaultCooldownS: 120,
      start: (ev, { ctx: c, params }) => {
        ev.x = SUGBK_CENTER.x;
        ev.z = SUGBK_CENTER.z;
        ev.radiusM = 360;
        ev.durationS = params.durationS ?? 600;
        if (c?.state) {
          c.state._gbkEventSurge = {
            active: true,
            mode: modeName,
            x: SUGBK_CENTER.x,
            z: SUGBK_CENTER.z,
            strength: isConcert ? 1.0 : 0.85,
          };
        }
        setCertifiedRegionActive('senayan_scbd', true);
        ev.data = { mode: modeName, isConcert, fixtureCount: 16, intensity: 1.0, cueIdx: 0 };
        const rig = _ensureRig();
        if (rig) rig.update(c?.state?.simT ?? 0, 1.0, isConcert);
        return true;
      },
      step: (ev, _dt, { ctx: c, simTimeS, ageS }) => {
        const hour = c?.ENV?.hour ?? 20;
        const nightBoost = (hour >= 17.5 || hour <= 5.5) ? 1.0 : 0.35;
        const surgeFade = ageS > ev.durationS - 20 ? Math.max(0, (ev.durationS - ageS) / 20) : 1.0;
        const intensity = nightBoost * surgeFade;
        const tAnim = c?.state?.simT ?? simTimeS;
        ev.data.intensity = +intensity.toFixed(2);
        ev.data.cueIdx = Math.floor(tAnim / 8.0) & 3;
        const rig = _ensureRig();
        if (rig) rig.update(tAnim, intensity, isConcert);
        if (ageS >= ev.durationS) return EVENT_CLEARED;
        return null;
      },
      getAffordances: (ev) => [{
        id: `aff_gbk_${ev.id}`,
        eventId: ev.id,
        kind: isConcert ? 'attend_concert' : 'attend_match',
        x: SUGBK_CENTER.x + 150,
        z: SUGBK_CENTER.z,
        radiusM: 280,
      }],
      resolve: (_ev, { ctx: c }) => {
        if (c?.state) c.state._gbkEventSurge = null;
        if (_rig) _rig.update(0, 0, isConcert);
      },
    });
  }

  registerGbkHandler(EVENT_MODE_GBK_MATCH, EVENT_MODE_GBK_MATCH, false);
  registerGbkHandler(EVENT_MODE_GBK_CONCERT, EVENT_MODE_GBK_CONCERT, true);

  return {
    getSearchlightGroup: () => _rig?.group || null,
    getRig: () => _rig,
    syncEventMode(eventMode) {
      const hasMatch = director.getActiveByType(EVENT_MODE_GBK_MATCH).length > 0;
      const hasConcert = director.getActiveByType(EVENT_MODE_GBK_CONCERT).length > 0;
      if (eventMode === EVENT_MODE_GBK_CONCERT && !hasConcert) {
        director.triggerEvent(EVENT_MODE_GBK_CONCERT, { force: true, ignoreCooldown: true });
      } else if (eventMode === EVENT_MODE_GBK_MATCH && !hasMatch) {
        director.triggerEvent(EVENT_MODE_GBK_MATCH, { force: true, ignoreCooldown: true });
      }
    },
    dispose() {
      if (_rig) {
        _rig.dispose();
        _rig = null;
      }
    },
  };
}
