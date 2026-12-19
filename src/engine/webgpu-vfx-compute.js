import { Color, CustomBlending, DoubleSide, IcosahedronGeometry, IndirectStorageBufferAttribute, InstancedMesh,
  Matrix4, Mesh, NodeMaterial, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, Quaternion, Vector3, Vector4 } from 'three/webgpu';
import { Fn, If, Loop, atomicAdd, atomicLoad, atomicStore, cameraProjectionMatrix, cameraViewMatrix, float,
  instanceIndex, instancedArray, normalLocal, positionLocal, storage, uint, uniform, uv, varying, vec2, vec3, vec4, wgslFn } from 'three/tsl';
import { STEP } from '../disaster/meteor.js';
import { CROWN, DUST, FIREBALL, FLAME, SMOKE, SPRAY, WAKE, wakeRadius } from '../disaster/vfx-view.js';

const HALO = 9;
const FINES = 16;
const RING_SEGS = 64;
const MAX_PROJECTILES = 24;
const MAX_FRONTS = 12;
const CULLED = 0xffffffff;
const EMPTY = [];

const packBinRank = wgslFn(`
fn packBinRank(bin: u32, rank: u32) -> u32 {
  return (bin << 20u) | (rank & 0xfffffu);
}`);

const unpackBin = wgslFn(`
fn unpackBin(packed: u32) -> u32 {
  return packed >> 20u;
}`);

const unpackRank = wgslFn(`
fn unpackRank(packed: u32) -> u32 {
  return packed & 0xfffffu;
}`);

const evalDepthBin = wgslFn(`
fn evalDepthBin(depth: f32, farD: f32, invSpan: f32) -> u32 {
  let t = clamp((farD - depth) * invSpan, 0.0, 0.999999);
  return u32(t * 256.0);
}`);

const vfxBoundRadius = wgslFn(`
fn vfxBoundRadius(origin: vec4f, motion: vec4f, fx: vec4f, ppm: f32) -> f32 {
  let kind = i32(fx.x + 0.5);
  let r = origin.w;
  if (kind == 5) {
    let w = max(r, 0.57 / max(0.1, ppm));
    return w * 2.0 + length(motion.xyz) * 0.036;
  }
  if (kind == 3) {
    return r * sqrt(max(0.01, fx.y)) * 3.0;
  }
  if (kind == 0) {
    return r * (0.86 + 2.25 * sqrt(clamp(fx.z, 0.0, 1.0))) * 1.35;
  }
  if (kind == 1 || kind == 2 || kind == 10) {
    return r * (0.74 + 2.5 * sqrt(clamp(fx.z, 0.0, 1.0))) * 1.25;
  }
  return r * 1.25;
}`);

const computeAlphaBillboard = wgslFn(`
fn computeAlphaBillboard(
  q: vec2f,
  eyeCenter: vec3f,
  rIn: f32,
  motion: vec4f,
  fx: vec4f,
  camRight: vec3f,
  camUp: vec3f,
  ppm: f32,
  clock: f32
) -> vec4f {
  let kind = i32(fx.x + 0.5);
  var eye = eyeCenter;
  var r = rIn;
  if (kind == 9) {
    eye.x += q.x * r;
    eye.y += q.y * r;
    return vec4f(eye, r);
  }
  if (kind == 5) {
    let vel = vec2f(dot(camRight, motion.xyz), dot(camUp, motion.xyz));
    let speed = length(vel);
    var axis = vec2f(0.0, 1.0);
    if (speed > 0.001) { axis = vel / speed; }
    let width = max(r, 0.57 / max(0.1, ppm));
    let side = vec2f(axis.y, -axis.x);
    let off = side * (q.x * width) + axis * (q.y * width + (q.y - 1.0) * speed * 0.031);
    eye.x += off.x;
    eye.y += off.y;
    return vec4f(eye, width);
  }
  if (kind == 3) {
    let flicker = 0.88 + 0.12 * sin(clock * 8.0 + fx.w * 37.0);
    r *= sqrt(max(0.01, fx.y)) * flicker;
    let rise = vec3f(motion.x * 0.053, 1.37, motion.z * 0.053);
    let r2 = vec2f(dot(camRight, rise), dot(camUp, rise));
    let rLen = length(r2);
    var axis = vec2f(0.0, 1.0);
    if (rLen > 0.001) { axis = r2 / rLen; }
    let side = vec2f(axis.y, -axis.x);
    let off = r2 * (r * 0.7) + r * (side * q.x + axis * (q.y * (0.85 + rLen * 0.74)));
    eye.x += off.x;
    eye.y += off.y;
    return vec4f(eye, r);
  }
  if (kind == 0) {
    r = r * (0.86 + 2.25 * sqrt(clamp(fx.z, 0.0, 1.0)));
  } else if (kind == 1 || kind == 2 || kind == 10) {
    r = r * (0.74 + 2.5 * sqrt(clamp(fx.z, 0.0, 1.0)));
  }
  var p = q;
  if (kind == 0) {
    let drift = vec2f(dot(camRight, motion.xyz), dot(camUp, motion.xyz));
    let ds = length(drift);
    if (ds > 0.01) {
      let along = drift / ds;
      let smear = min(1.18, fx.z * 1.35) * clamp(ds * 0.26, 0.0, 1.0);
      p += along * dot(p, along) * smear;
    }
  }
  if (kind == 16) {
    p.y *= 0.56 + 0.34 * smoothstep(0.1, 0.6, fx.z);
  }
  eye.x += p.x * r;
  eye.y += p.y * r;
  eye.z = min(eye.z + r * 0.52, -0.5);
  return vec4f(eye, r);
}`);

const hash31 = wgslFn(`
fn hash31(pIn: vec3f) -> f32 {
  var p = fract(pIn * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}`);

const noise3 = wgslFn(`
fn noise3(p: vec3f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(
      mix(hash31(i + vec3f(0.0, 0.0, 0.0)), hash31(i + vec3f(1.0, 0.0, 0.0)), u.x),
      mix(hash31(i + vec3f(0.0, 1.0, 0.0)), hash31(i + vec3f(1.0, 1.0, 0.0)), u.x),
      u.y
    ),
    mix(
      mix(hash31(i + vec3f(0.0, 0.0, 1.0)), hash31(i + vec3f(1.0, 0.0, 1.0)), u.x),
      mix(hash31(i + vec3f(0.0, 1.0, 1.0)), hash31(i + vec3f(1.0, 1.0, 1.0)), u.x),
      u.y
    ),
    u.z
  );
}`, [hash31]);

const fbm3 = wgslFn(`
fn fbm3(p: vec3f) -> f32 {
  return noise3(p) * 0.62 + noise3(p * 2.07 + vec3f(11.3, 4.7, 8.1)) * 0.38;
}`, [noise3]);

const shadeAlphaVfx = wgslFn(`
fn shadeAlphaVfx(
  q: vec2f,
  wPos: vec3f,
  motion: vec4f,
  fx: vec4f,
  sunDir: vec3f,
  sunCol: vec3f,
  skyCol: vec3f,
  flash: vec4f,
  clock: f32
) -> vec4f {
  let r2 = dot(q, q);
  if (r2 >= 1.0) { return vec4f(0.0); }
  let radial = 1.0 - r2;
  let kind = i32(fx.x + 0.5);
  let intensity = fx.y;
  let t = clamp(fx.z, 0.0, 1.0);
  let seed = fx.w;

  // Premultiplied additive flash halo.
  if (kind == 9) {
    let falloff = radial * radial / (1.0 + 22.0 * (1.0 - radial));
    let glow = mix(vec3f(2.6, 0.69, 0.11), vec3f(3.1, 2.28, 1.47), t);
    return vec4f(glow * intensity * falloff, 0.0);
  }

  // Water spray streak, physically lit by sky + sun so night spray never glows neon.
  if (kind == 5) {
    let a = radial * radial * (1.0 - t) * intensity;
    let lit = (skyCol + sunCol * 0.45) * vec3f(0.46, 0.72, 0.96);
    return vec4f(lit * a, a * 0.8);
  }

  // Buoyant urban / vehicle / canopy flame.
  if (kind == 3) {
    let p = vec3f(q * vec2f(2.4, 1.61), seed * 22.0) - vec3f(0.0, clock * 4.6, 0.0);
    let n = fbm3(p);
    let y = q.y + 0.23;
    let width = max(0.18, 1.0 - 0.36 * y);
    let fuel = 0.85 + (n - 0.5) * 1.18 - abs(q.x + 0.1 * sin(p.y * 3.1) * y) / width - y * y * 0.61;
    let a = smoothstep(0.04, 0.53, fuel) * (1.0 - smoothstep(0.4, 1.0, r2)) * intensity;
    let c = vec3f(3.8, 0.29, 0.017) + vec3f(3.2, 2.4, 0.65) * smoothstep(0.34, 1.02, fuel);
    return vec4f(c * a, a * 0.73);
  }

  // Volumetric smoke / dust / wake / crown / fireball.
  let chord = sqrt(radial);
  let sphN = normalize(vec3f(q.x, q.y + 0.22, chord));
  var freq = 0.085;
  if (kind == 14) { freq = 0.032; }
  else if (kind == 0) { freq = 0.095; }
  else if (kind == 11 || kind == 12 || kind == 16) { freq = 0.11; }
  let flow = wPos * freq + vec3f(seed * 19.7, -motion.w * 0.22 - clock * 0.18, seed * 11.3);
  let d0 = fbm3(flow + sphN * 0.45);
  let d1 = fbm3(flow * 1.85 + sunDir * 0.65 + vec3f(2.1, -clock * 0.25, 0.7));
  let edge = smoothstep(0.16, 0.84, d0 + (chord - 0.45) * 0.72);
  let env = pow(radial, 0.62) * smoothstep(0.0, 0.08, t + 0.05) * (1.0 - smoothstep(0.72, 1.0, t));
  var alpha = clamp(edge * env * intensity * 0.92, 0.0, 0.96);

  let ndl = clamp(dot(sphN, sunDir) * 0.55 + 0.45, 0.0, 1.0);
  let selfSh = clamp(1.0 - (d1 - d0) * 1.65, 0.28, 1.15);
  let sunLit = ndl * selfSh;
  let lift = clamp(q.y * 0.5 + 0.5, 0.0, 1.0);

  var albedo = vec3f(0.18, 0.17, 0.16);
  if (kind == 1 || kind == 12 || kind == 16) {
    albedo = mix(vec3f(0.24, 0.20, 0.16), vec3f(0.56, 0.48, 0.39), sunLit * 0.85 + lift * 0.15);
  } else if (kind == 2) {
    albedo = vec3f(0.54, 0.60, 0.66);
    alpha *= 0.62;
  } else if (kind == 11) {
    albedo = mix(vec3f(0.28, 0.27, 0.28), vec3f(0.68, 0.66, 0.64), smoothstep(0.1, 0.7, t));
  } else if (kind == 14) {
    albedo = mix(vec3f(0.08, 0.07, 0.07), vec3f(0.62, 0.54, 0.45), pow(sunLit, 1.35));
    alpha = min(0.98, alpha * 1.35);
  } else {
    albedo = mix(vec3f(0.06, 0.055, 0.055), vec3f(0.32, 0.29, 0.27), sunLit * 0.78 + lift * 0.22);
    alpha = 1.0 - pow(max(0.0, 1.0 - alpha), 1.32);
  }

  var colour = albedo * (skyCol * 0.72 + sunCol * sunLit * 0.92 + vec3f(0.03));

  if (kind == 10) {
    let fire = exp(-t * 3.8) * intensity * (0.45 + 0.55 * d0);
    colour += (vec3f(5.4, 0.83, 0.066) + vec3f(5.2, 4.1, 1.6) * fire) * fire;
  } else if (kind == 14) {
    let heat = max(0.0, motion.y);
    let fireC = mix(vec3f(1.8, 0.22, 0.02), vec3f(4.6, 2.8, 1.3), smoothstep(0.5, 1.6, heat));
    colour += fireC * min(2.4, heat * heat) * (0.35 + 0.65 * (1.0 - d1));
  }

  if (flash.w > 0.001) {
    let df = wPos - flash.xyz;
    let atten = 12000.0 / (12000.0 + dot(df, df));
    colour += vec3f(1.0, 0.84, 0.62) * (flash.w * atten * 0.85);
  }

  return vec4f(colour * alpha, alpha);
}`, [fbm3]);

const shadeMeteor = wgslFn(`
fn shadeMeteor(nIn: vec3f, pIn: vec3f, sunDir: vec3f, sunCol: vec3f, skyCol: vec3f, clock: f32) -> vec4f {
  let n = normalize(nIn);
  let p = pIn * 4.5;
  let vein = abs(sin(p.x * 2.1 + sin(p.y * 2.7)) * cos(p.z * 2.4 - cos(p.x * 1.9)) - 0.12);
  let crack = 1.0 - smoothstep(0.02, 0.14, vein);
  let pulse = 0.65 + 0.35 * sin(clock * 9.0 + p.y * 3.0);
  var rock = vec3f(0.11, 0.08, 0.07) * (skyCol + sunCol * max(0.0, dot(n, sunDir)) + vec3f(0.04));
  rock += vec3f(3.8, 0.45, 0.04) * (0.35 + 0.45 * pulse);
  rock += vec3f(6.8, 2.6, 0.45) * crack * (0.85 + 0.45 * pulse);
  return vec4f(rock, 1.0);
}`);

const shadePlasma = wgslFn(`
fn shadePlasma(uvIn: vec2f, nIn: vec3f, clock: f32) -> vec4f {
  let flow = 0.5 + 0.5 * sin(uvIn.y * 18.0 - clock * 14.0 + sin(uvIn.x * 12.0));
  let rim = pow(max(0.0, 1.0 - abs(nIn.z)), 1.4);
  let col = mix(vec3f(3.8, 0.35, 0.04), vec3f(8.2, 5.2, 2.4), flow) * (0.35 + 0.65 * rim);
  return vec4f(col, 0.0);
}`);

const shadeShockRing = wgslFn(`
fn shadeShockRing(uvIn: vec2f, progress: f32, sunCol: vec3f, skyCol: vec3f, clock: f32) -> vec4f {
  let lobe = smoothstep(0.0, 0.72, uvIn.y) * (1.0 - smoothstep(0.72, 1.0, uvIn.y));
  let crest = exp(-abs(uvIn.y - 0.80) * 24.0) * (1.0 - smoothstep(0.62, 1.0, progress));
  let ripple = 0.7 + 0.3 * sin(uvIn.x * 40.0 + clock * 6.0);
  let a = clamp((lobe * 0.24 * ripple + crest * 0.34) * (1.0 - smoothstep(0.72, 1.0, progress)), 0.0, 0.65);
  let col = vec3f(0.72, 0.68, 0.62) * (skyCol + sunCol * 0.65 + vec3f(0.12));
  return vec4f(col * a, a);
}`);

export function createNativeVfx(ctx, lite) {
  const alphaCap = lite ? 1536 : 6144;
  const rawParticles = instancedArray(alphaCap * 3, 'vec4').toReadOnly();
  const binCounts = instancedArray(256, 'uint').toAtomic();
  const binOffsets = instancedArray(256, 'uint');
  const binRank = instancedArray(alphaCap, 'uint');
  const sortedVfx = instancedArray(alphaCap * 3, 'vec4');
  const visibleVfx = storage(sortedVfx.value, 'vec4', alphaCap * 3).toReadOnly();

  const indirectArgs = new IndirectStorageBufferAttribute(new Uint32Array([6, 0, 0, 0, 0]), 1);
  const command = storage(indirectArgs, 'uint', 5).toAtomic();

  const viewMatU = uniform(new Matrix4());
  const projInfoU = uniform(new Vector4(1, 1, 0.1, 0)); // (halfXOrTanX, halfYOrTanY, near, isOrtho)
  const depthInfoU = uniform(new Vector4(0, 1000, 0.001, 0)); // (nearD, farD, invSpan, activeCount)
  const camRightU = uniform(new Vector4(1, 0, 0, 1)); // (rx, ry, rz, ppm)
  const camUpU = uniform(new Vector4(0, 1, 0, 0)); // (ux, uy, uz, clock)
  const sunDirU = uniform(new Vector3(0.4, 0.85, 0.3));
  const sunColU = uniform(new Color(1, 1, 1));
  const skyColU = uniform(new Color(0.3, 0.35, 0.42));
  const flashU = uniform(new Vector4(0, 0, 0, 0));
  const ringProgU = uniform(0);

  // Stage 1: clear 256 histogram bins + indirect instanceCount.
  const clearSortNode = Fn(() => {
    atomicStore(binCounts.element(instanceIndex), 0);
    If(instanceIndex.equal(0), () => {
      atomicStore(command.element(1), 0);
    });
  })().compute(256);

  // Stage 2: frustum cull + view-depth bucket histogram (bin 0 = farthest, 255 = nearest).
  const binNode = Fn(() => {
    const activeCount = uint(depthInfoU.w);
    If(instanceIndex.greaterThanEqual(activeCount), () => {
      binRank.element(instanceIndex).assign(uint(CULLED));
    }).Else(() => {
      const base = instanceIndex.mul(3);
      const origin = rawParticles.element(base);
      const motion = rawParticles.element(base.add(1));
      const fx = rawParticles.element(base.add(2));
      const eye = viewMatU.mul(vec4(origin.xyz, 1)).toVar();
      const depth = eye.z.negate().toVar();
      const boundR = vfxBoundRadius(origin, motion, fx, camRightU.w).toVar();
      const isOrtho = projInfoU.w.greaterThan(0.5);
      const depthSafe = depth.max(0.01);
      const halfX = isOrtho.select(projInfoU.x, depthSafe.mul(projInfoU.x)).add(boundR);
      const halfY = isOrtho.select(projInfoU.y, depthSafe.mul(projInfoU.y)).add(boundR);
      const inFront = depth.add(boundR).greaterThan(projInfoU.z);
      const inBounds = eye.x.abs().lessThanEqual(halfX).and(eye.y.abs().lessThanEqual(halfY));
      If(inFront.and(inBounds).and(fx.y.greaterThan(0.0005)), () => {
        const bin = evalDepthBin(depth, depthInfoU.y, depthInfoU.z).toVar();
        const rank = atomicAdd(binCounts.element(bin), 1).toVar();
        binRank.element(instanceIndex).assign(packBinRank(bin, rank));
      }).Else(() => {
        binRank.element(instanceIndex).assign(uint(CULLED));
      });
    });
  })().compute(alphaCap);

  // Stage 3: exclusive prefix sum over 256 bins (single thread in L1, < 0.5 us) + indirect count.
  const scanNode = Fn(() => {
    const acc = uint(0).toVar();
    Loop(256, ({ i }) => {
      const b = uint(i);
      binOffsets.element(b).assign(acc);
      acc.addAssign(atomicLoad(binCounts.element(b)));
    });
    atomicStore(command.element(1), acc);
  })().compute(1);

  // Stage 4: deterministic scatter into back-to-front sorted indirect buffer.
  const scatterNode = Fn(() => {
    const activeCount = uint(depthInfoU.w);
    If(instanceIndex.lessThan(activeCount), () => {
      const packed = binRank.element(instanceIndex).toVar();
      If(packed.notEqual(uint(CULLED)), () => {
        const bin = unpackBin(packed);
        const rank = unpackRank(packed);
        const dst = binOffsets.element(bin).add(rank).mul(3).toVar();
        const src = instanceIndex.mul(3);
        sortedVfx.element(dst).assign(rawParticles.element(src));
        sortedVfx.element(dst.add(1)).assign(rawParticles.element(src.add(1)));
        sortedVfx.element(dst.add(2)).assign(rawParticles.element(src.add(2)));
      });
    });
  })().compute(alphaCap);

  const sortNodes = [clearSortNode, binNode, scanNode, scatterNode];
  const clearOnlyNodes = [clearSortNode];

  const quadGeo = new PlaneGeometry(2, 2);
  quadGeo.setIndirect(indirectArgs);
  const alphaMat = new NodeMaterial();
  alphaMat.transparent = true;
  alphaMat.depthWrite = false;
  alphaMat.blending = CustomBlending;
  alphaMat.blendSrc = OneFactor;
  alphaMat.blendDst = OneMinusSrcAlphaFactor;

  const sBase = instanceIndex.mul(3);
  const sOrigin = visibleVfx.element(sBase);
  const sMotion = visibleVfx.element(sBase.add(1));
  const sFx = visibleVfx.element(sBase.add(2));
  const eyeCenter = cameraViewMatrix.mul(vec4(sOrigin.xyz, 1)).xyz;
  const placed = computeAlphaBillboard(
    positionLocal.xy,
    eyeCenter,
    sOrigin.w,
    sMotion,
    sFx,
    camRightU.xyz,
    camUpU.xyz,
    camRightU.w,
    camUpU.w
  );
  alphaMat.vertexNode = cameraProjectionMatrix.mul(vec4(placed.xyz, 1));
  alphaMat.fragmentNode = shadeAlphaVfx(
    varying(positionLocal.xy),
    varying(sOrigin.xyz),
    varying(sMotion),
    varying(sFx),
    sunDirU,
    sunColU,
    skyColU,
    flashU,
    camUpU.w
  );

  const alphaMesh = new Mesh(quadGeo, alphaMat);
  alphaMesh.name = 'webgpu-native-alpha-vfx';
  alphaMesh.frustumCulled = false;
  alphaMesh.renderOrder = 50;
  alphaMesh.visible = false;

  // Incoming meteor rocks + incandescent plasma sheaths.
  const rockGeo = new IcosahedronGeometry(1, 2);
  const rockMat = new NodeMaterial();
  rockMat.fragmentNode = shadeMeteor(varying(normalLocal), varying(positionLocal), sunDirU, sunColU, skyColU, camUpU.w);
  const rockMesh = new InstancedMesh(rockGeo, rockMat, MAX_PROJECTILES);
  rockMesh.count = 0;
  rockMesh.visible = false;
  rockMesh.frustumCulled = false;
  rockMesh.renderOrder = 48;

  const plasmaGeo = new IcosahedronGeometry(1.55, 2);
  const plasmaMat = new NodeMaterial();
  plasmaMat.transparent = true;
  plasmaMat.depthWrite = false;
  plasmaMat.blending = CustomBlending;
  plasmaMat.blendSrc = plasmaMat.blendDst = OneFactor;
  plasmaMat.fragmentNode = shadePlasma(varying(uv()), varying(normalLocal), camUpU.w);
  const plasmaMesh = new InstancedMesh(plasmaGeo, plasmaMat, MAX_PROJECTILES);
  plasmaMesh.count = 0;
  plasmaMesh.visible = false;
  plasmaMesh.frustumCulled = false;
  plasmaMesh.renderOrder = 49;

  // Ground-conforming expanding Mach shockwave ring segments.
  const ringGeo = new PlaneGeometry(1, 1);
  ringGeo.rotateX(-Math.PI * 0.5);
  const ringMat = new NodeMaterial();
  ringMat.transparent = true;
  ringMat.depthWrite = false;
  ringMat.side = DoubleSide;
  ringMat.blending = CustomBlending;
  ringMat.blendSrc = OneFactor;
  ringMat.blendDst = OneMinusSrcAlphaFactor;
  ringMat.fragmentNode = shadeShockRing(varying(uv()), ringProgU, sunColU, skyColU, camUpU.w);
  const ringMesh = new InstancedMesh(ringGeo, ringMat, MAX_FRONTS * RING_SEGS);
  ringMesh.count = 0;
  ringMesh.visible = false;
  ringMesh.frustumCulled = false;
  ringMesh.renderOrder = 49;

  const uploadRange = { start: 0, count: 0 };
  const tmpMat = new Matrix4();
  const tmpPos = new Vector3();
  const tmpQuat = new Quaternion();
  const tmpScale = new Vector3();
  const tmpAxis = new Vector3();
  const UP = new Vector3(0, 1, 0);

  let activeCount = 0;
  let hadActive = false;
  let projectileCount = 0;
  let ringCount = 0;

  function pushParticle(arr, idx, x, y, z, r, mx, my, mz, mw, kind, intensity, t, seed) {
    const j = idx * 12;
    arr[j] = x; arr[j + 1] = y; arr[j + 2] = z; arr[j + 3] = r;
    arr[j + 4] = mx; arr[j + 5] = my; arr[j + 6] = mz; arr[j + 7] = mw;
    arr[j + 8] = kind; arr[j + 9] = intensity; arr[j + 10] = t; arr[j + 11] = seed;
  }

  function sync(vfxFrame, motesFallback, camera, ppm, U, GRADE) {
    const motes = vfxFrame?.motes ?? motesFallback ?? EMPTY;
    const clouds = vfxFrame?.clouds ?? EMPTY;
    const fires = vfxFrame?.fires ?? EMPTY;
    const fronts = vfxFrame?.fronts ?? EMPTY;
    const projectiles = vfxFrame?.projectiles ?? EMPTY;
    const hideWake = Boolean(vfxFrame?.hideWake);
    const alpha = Number.isFinite(vfxFrame?.alpha) ? vfxFrame.alpha : 1;
    const simTime = Number.isFinite(vfxFrame?.simTime) ? vfxFrame.simTime : (U?.uTime?.value ?? 0);

    const m = camera.matrixWorldInverse.elements;
    camRightU.value.set(m[0], m[4], m[8], ppm);
    camUpU.value.set(m[1], m[5], m[9], simTime);
    viewMatU.value.copy(camera.matrixWorldInverse);
    if (camera.isOrthographicCamera) {
      projInfoU.value.set(
        Math.abs(camera.right - camera.left) * 0.5 / Math.max(1e-4, camera.zoom),
        Math.abs(camera.top - camera.bottom) * 0.5 / Math.max(1e-4, camera.zoom),
        camera.near,
        1
      );
    } else {
      const tanY = Math.tan((camera.fov * Math.PI) / 360) / Math.max(1e-4, camera.zoom);
      projInfoU.value.set(tanY * camera.aspect, tanY, camera.near, 0);
    }

    if (U?.uSunDir?.value) sunDirU.value.copy(U.uSunDir.value).normalize();
    if (U?.uSunCol?.value) sunColU.value.copy(U.uSunCol.value);
    if (U?.uAmbCol?.value) skyColU.value.copy(U.uAmbCol.value);
    const fl = GRADE?.uniforms?.uFlashLight?.value;
    const fk = GRADE?.uniforms?.uFlashK?.value ?? 0;
    if (fl && fk > 0) flashU.value.set(fl.x, fl.y, fl.z, fk);
    else flashU.value.w = 0;

    // 1. Pack clouds, fires, spray, and blast halos into rawParticles with tight depth bounds.
    const arr = rawParticles.value.array;
    let out = 0;
    let nearD = Infinity, farD = -Infinity;
    const trackDepth = (x, y, z) => {
      const d = -(m[2] * x + m[6] * y + m[10] * z + m[14]);
      if (d < nearD) nearD = d;
      if (d > farD) farD = d;
    };

    for (let i = 0; i < clouds.length && out < alphaCap; i++) {
      const p = clouds[i];
      if (!p || p.sheetFlash?.visual || p.sheet?.visual) continue;
      if (hideWake && p.kind === WAKE) continue;
      if (p.kind === CROWN && p.event?.column?.volume) continue;
      const t = p.life > 0 ? p.age / p.life : 0;
      const sheet = p.sheet;
      const r = sheet ? p.radius * sheet.scale : p.kind === WAKE ? wakeRadius(p) : p.radius;
      const kind = p.sweep ? FINES : p.kind;
      const intens = sheet ? p.intensity * sheet.density : p.intensity;
      pushParticle(
        arr, out++,
        p.x, p.y, p.z, r,
        p.kind === CROWN ? (p.heat || 0) : (p.vx || 0),
        p.kind === CROWN ? (p.heat || 0) : (p.vy || 0),
        p.kind === CROWN ? (p.haze || 0) : (p.vz || 0),
        p.age || 0,
        kind ?? SMOKE, intens || 0, sheet ? (sheet.phase || t) : t, p.seed || 0
      );
      trackDepth(p.x, p.y, p.z);
    }

    for (let i = 0; i < fires.length && out < alphaCap; i++) {
      const p = fires[i];
      if (!p) continue;
      const t = p.life > 0 ? p.age / p.life : 0;
      pushParticle(
        arr, out++,
        p.x, p.y, p.z, p.radius || 2,
        p.wx || 0, 0, p.wz || 0, p.age || 0,
        FLAME, p.intensity || 1, t, p.seed || 0
      );
      trackDepth(p.x, p.y, p.z);
    }

    for (let i = 0; i < motes.length && out < alphaCap; i++) {
      const p = motes[i];
      if (!p || p.kind !== SPRAY) continue;
      const t = p.life > 0 ? p.age / p.life : 0;
      pushParticle(
        arr, out++,
        p.x, p.y, p.z, p.radius || 0.2,
        p.vx || 0, p.vy || 0, p.vz || 0, p.age || 0,
        SPRAY, p.intensity ?? 1, t, p.seed || 0
      );
      trackDepth(p.x, p.y, p.z);
    }

    // Contact & projectile glow halos.
    for (let i = 0; i < projectiles.length && out < alphaCap; i++) {
      const p = projectiles[i];
      const x = (p.px ?? p.x) + alpha * (p.x - (p.px ?? p.x));
      const y = (p.py ?? p.y) + alpha * (p.y - (p.py ?? p.y));
      const z = (p.pz ?? p.z) + alpha * (p.z - (p.pz ?? p.z));
      const flare = p.flare || 0;
      pushParticle(
        arr, out++,
        x, y, z, (p.radius || 2) * (5.2 + 5 * flare),
        0, 0, 0, 0,
        HALO, (p.heat ?? 1) * (1.1 + 2.4 * flare), flare, 0
      );
      trackDepth(x, y, z);
    }

    activeCount = out;
    if (out > 0) {
      if (!Number.isFinite(nearD) || !Number.isFinite(farD)) { nearD = 0; farD = 1000; }
      const pad = 4;
      nearD -= pad;
      farD += pad;
      const span = Math.max(1, farD - nearD);
      depthInfoU.value.set(nearD, farD, 1 / span, out);
      uploadRange.start = 0;
      uploadRange.count = out * 12;
      rawParticles.value.clearUpdateRanges();
      rawParticles.value.updateRanges.push(uploadRange);
      rawParticles.value.needsUpdate = true;
      alphaMesh.visible = true;
    } else {
      depthInfoU.value.w = 0;
      alphaMesh.visible = false;
    }

    // 2. Projectiles (rock + plasma).
    let pOut = 0;
    for (let i = 0; i < projectiles.length && pOut < MAX_PROJECTILES; i++) {
      const p = projectiles[i];
      const x = (p.px ?? p.x) + alpha * (p.x - (p.px ?? p.x));
      const y = (p.py ?? p.y) + alpha * (p.y - (p.py ?? p.y));
      const z = (p.pz ?? p.z) + alpha * (p.z - (p.pz ?? p.z));
      const r = Math.max(0.5, p.radius || 2);
      const ang = (p.angle || 0) - (1 - alpha) * (p.spin || 0) * STEP;
      tmpPos.set(x, y, z);
      tmpAxis.set(Math.cos((p.seed || 1) * 31), 0.47, Math.sin((p.seed || 1) * 31)).normalize();
      tmpQuat.setFromAxisAngle(tmpAxis, ang);
      tmpScale.set(r, r, r);
      tmpMat.compose(tmpPos, tmpQuat, tmpScale);
      rockMesh.setMatrixAt(pOut, tmpMat);

      tmpAxis.set(p.vx || 0, p.vy || -1, p.vz || 0);
      if (tmpAxis.lengthSq() > 1e-4) tmpAxis.normalize();
      else tmpAxis.set(0, -1, 0);
      tmpQuat.setFromUnitVectors(UP, tmpAxis);
      tmpScale.set(r, r * 3.2, r);
      tmpMat.compose(tmpPos, tmpQuat, tmpScale);
      plasmaMesh.setMatrixAt(pOut, tmpMat);
      pOut++;
    }
    projectileCount = pOut;
    rockMesh.count = pOut;
    plasmaMesh.count = pOut;
    rockMesh.visible = pOut > 0;
    plasmaMesh.visible = pOut > 0;
    if (pOut > 0) {
      rockMesh.instanceMatrix.needsUpdate = true;
      plasmaMesh.instanceMatrix.needsUpdate = true;
    }

    // 3. Expanding shockwave rings.
    let rOut = 0;
    const waveFn = ctx.disaster?.wave;
    const getY = ctx.getGroundY;
    let firstProg = 0;
    for (let fIdx = 0; fIdx < fronts.length && fIdx < MAX_FRONTS; fIdx++) {
      const e = fronts[fIdx]?.event;
      if (!e || e.nuclear) continue;
      const radius = waveFn ? waveFn(e) : (fronts[fIdx].radius || 0);
      const reach = Math.max(1, e.reach || 100);
      if (!(radius > 0) || radius >= reach) continue;
      if (rOut === 0) firstProg = radius / reach;
      const width = Math.min(radius * 0.45, 4 + reach * 0.035);
      const arc = (Math.PI * 2) / RING_SEGS;
      const segLen = 2 * radius * Math.sin(arc * 0.5) * 1.08;
      for (let s = 0; s < RING_SEGS; s++) {
        const a = (s + 0.5) * arc;
        const ca = Math.cos(a), sa = Math.sin(a);
        const rx = e.x + ca * radius, rz = e.z + sa * radius;
        const ry = (getY ? getY(rx, rz) : 0) + 0.45;
        tmpPos.set(rx, ry, rz);
        tmpQuat.setFromAxisAngle(UP, -a + Math.PI * 0.5);
        tmpScale.set(segLen, 1, width);
        tmpMat.compose(tmpPos, tmpQuat, tmpScale);
        ringMesh.setMatrixAt(rOut++, tmpMat);
      }
    }
    ringCount = rOut;
    ringProgU.value = firstProg;
    ringMesh.count = rOut;
    ringMesh.visible = rOut > 0;
    if (rOut > 0) ringMesh.instanceMatrix.needsUpdate = true;
  }

  function appendCompute(batch) {
    if (activeCount > 0) {
      hadActive = true;
      for (let i = 0; i < sortNodes.length; i++) batch.push(sortNodes[i]);
    } else if (hadActive) {
      hadActive = false;
      batch.push(clearOnlyNodes[0]);
    }
  }

  function reset() {
    activeCount = 0;
    hadActive = false;
    projectileCount = 0;
    ringCount = 0;
    depthInfoU.value.w = 0;
    alphaMesh.visible = false;
    rockMesh.count = 0;
    rockMesh.visible = false;
    plasmaMesh.count = 0;
    plasmaMesh.visible = false;
    ringMesh.count = 0;
    ringMesh.visible = false;
  }

  function dispose() {
    clearSortNode.dispose();
    binNode.dispose();
    scanNode.dispose();
    scatterNode.dispose();
    quadGeo.dispose();
    alphaMat.dispose();
    rockGeo.dispose();
    rockMat.dispose();
    plasmaGeo.dispose();
    plasmaMat.dispose();
    ringGeo.dispose();
    ringMat.dispose();
  }

  return {
    meshes: [alphaMesh, rockMesh, plasmaMesh, ringMesh],
    indirectArgs,
    sync,
    appendCompute,
    reset,
    dispose,
    get activeCount() { return activeCount; },
    get projectileCount() { return projectileCount; },
    get ringCount() { return ringCount; },
  };
}
