import { BufferGeometry, BoxGeometry, Float32BufferAttribute, IndirectStorageBufferAttribute, Matrix4,
  Mesh, MeshStandardNodeMaterial, Vector4 } from 'three/webgpu';
import { Fn, If, atomicAdd, atomicStore, attribute, float, instanceIndex, instancedArray,
  positionLocal, sin, storage, uint, uniform, varying, vec3, vec4, wgslFn } from 'three/tsl';
import { STEP } from '../disaster/meteor.js';
import { hash01 } from './webgpu-blocks.js';

const MAX_CRATERS = 8;

const evalFrustumVisible = wgslFn(`
fn evalFrustumVisible(pos: vec3f, radius: f32, viewMat: mat4x4f, projInfo: vec4f, maxDist: f32) -> bool {
  let eye = viewMat * vec4f(pos, 1.0);
  let depth = -eye.z;
  if (depth + radius < projInfo.z) { return false; }
  if (projInfo.w < 0.5 && depth - radius > maxDist) { return false; }
  let dSafe = max(depth, 0.01);
  var halfX = dSafe * projInfo.x;
  var halfY = dSafe * projInfo.y;
  if (projInfo.w > 0.5) {
    halfX = projInfo.x;
    halfY = projInfo.y;
  }
  return abs(eye.x) <= halfX + radius && abs(eye.y) <= halfY + radius;
}`);

const treeCanopyColor = wgslFn(`
fn treeCanopyColor(seed: f32, charAmt: f32, isBark: f32, night: f32) -> vec3f {
  if (isBark > 0.5) {
    return mix(vec3f(0.14, 0.10, 0.07), vec3f(0.03, 0.025, 0.02), charAmt);
  }
  let g0 = vec3f(0.055, 0.145, 0.042);
  let g1 = vec3f(0.095, 0.195, 0.052);
  let g2 = vec3f(0.042, 0.115, 0.055);
  var col = mix(g0, g1, seed);
  col = mix(col, g2, fract(seed * 3.7));
  col = mix(col, vec3f(0.09, 0.06, 0.035), charAmt);
  return col * mix(1.0, 0.85, night);
}`);

const deformTreeVertex = wgslFn(`
fn deformTreeVertex(localPos: vec3f, part: f32, posCrown: vec4f, hTilt: vec4f, windPhase: f32) -> vec3f {
  let height = hTilt.x;
  let crownR = posCrown.w;
  var p = localPos;
  if (part > 0.5) {
    // Tapered trunk: y in [0, 0.45 * height]
    let r = max(0.16, crownR * 0.13);
    p.x *= r;
    p.z *= r;
    p.y *= height * 0.48;
  } else {
    // Multi-lobe crown sitting at [0.38 * height, height]
    p.x *= crownR;
    p.z *= crownR;
    p.y = height * 0.66 + p.y * (height * 0.34);
  }
  let hNorm = clamp(p.y / max(1.0, height), 0.0, 1.0);
  let sway = sin(windPhase + posCrown.x * 0.09 + posCrown.z * 0.07) * 0.18 * hNorm * hNorm;
  // hTilt.yz stores felled/blast tilt vector (dx, dz); hTilt.w stores tilt angle 0..1.45.
  let tiltAmt = hTilt.w;
  if (tiltAmt > 0.001) {
    let dir = hTilt.yz;
    let ang = tiltAmt;
    let ca = cos(ang);
    let sa = sin(ang);
    let along = dot(dir, p.xz);
    let newY = ca * p.y - sa * along;
    let newAlong = sa * p.y + ca * along;
    p.x += dir.x * (newAlong - along);
    p.z += dir.y * (newAlong - along);
    p.y = newY;
  } else {
    p.x += sway;
    p.z += sway * 0.55;
  }
  return p + posCrown.xyz;
}`);

const transformOrientedBox = wgslFn(`
fn transformOrientedBox(localPos: vec3f, posYaw: vec4f, scalePitch: vec4f) -> vec3f {
  var p = localPos * scalePitch.xyz;
  let pitch = scalePitch.w;
  if (abs(pitch) > 0.001) {
    let cp = cos(pitch);
    let sp = sin(pitch);
    let ny = p.y * cp - p.z * sp;
    let nz = p.y * sp + p.z * cp;
    p.y = ny;
    p.z = nz;
  }
  let yaw = posYaw.w;
  let cy = cos(yaw);
  let sy = sin(yaw);
  let rx = p.x * cy + p.z * sy;
  let rz = -p.x * sy + p.z * cy;
  return vec3f(rx, p.y, rz) + posYaw.xyz;
}`);

const buildTreeGeometry = () => {
  const pos = [], norm = [], part = [], idx = [];
  let vOff = 0;
  // 5-sided tapered trunk (part = 1).
  const tSegs = 5;
  for (let i = 0; i < tSegs; i++) {
    const a0 = (i / tSegs) * Math.PI * 2;
    const a1 = ((i + 1) / tSegs) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0);
    const c1 = Math.cos(a1), s1 = Math.sin(a1);
    pos.push(c0, 0, s0, c1, 0, s1, c1 * 0.65, 1, s1 * 0.65, c0 * 0.65, 1, s0 * 0.65);
    norm.push(c0, 0.1, s0, c1, 0.1, s1, c1, 0.1, s1, c0, 0.1, s0);
    part.push(1, 1, 1, 1);
    idx.push(vOff, vOff + 1, vOff + 2, vOff, vOff + 2, vOff + 3);
    vOff += 4;
  }
  // Low-poly 2-tier octahedral tropical crown (part = 0).
  const cSegs = 6;
  const topV = vOff++;
  pos.push(0, 1.0, 0); norm.push(0, 1, 0); part.push(0);
  const botV = vOff++;
  pos.push(0, -0.78, 0); norm.push(0, -1, 0); part.push(0);
  const upperStart = vOff;
  for (let i = 0; i < cSegs; i++) {
    const a = (i / cSegs) * Math.PI * 2;
    const r = 0.78;
    const c = Math.cos(a), s = Math.sin(a);
    pos.push(c * r, 0.36, s * r); norm.push(c * 0.85, 0.52, s * 0.85); part.push(0);
    vOff++;
  }
  const lowerStart = vOff;
  for (let i = 0; i < cSegs; i++) {
    const a = ((i + 0.5) / cSegs) * Math.PI * 2;
    const r = 1.0;
    const c = Math.cos(a), s = Math.sin(a);
    pos.push(c * r, -0.22, s * r); norm.push(c * 0.94, -0.32, s * 0.94); part.push(0);
    vOff++;
  }
  for (let i = 0; i < cSegs; i++) {
    const ni = (i + 1) % cSegs;
    const u0 = upperStart + i, u1 = upperStart + ni;
    const l0 = lowerStart + i, l1 = lowerStart + ni;
    idx.push(topV, u1, u0);
    idx.push(u0, u1, l0);
    idx.push(u1, l1, l0);
    idx.push(l0, l1, botV);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(norm, 3));
  g.setAttribute('treePart', new Float32BufferAttribute(part, 1));
  g.setIndex(idx);
  return g;
};

const buildVehicleGeometry = () => {
  const g = new BoxGeometry(1, 0.62, 1);
  g.translate(0, 0.36, 0);
  return g;
};

const buildCitizenGeometry = () => {
  const g = new BoxGeometry(0.46, 1.62, 0.34);
  g.translate(0, 0.84, 0);
  return g;
};

const buildShardGeometry = () => new BoxGeometry(1, 1, 1);

export function createNativeWorldCompute(ctx, lite) {
  const treeCap = lite ? 8192 : 32768;
  const debrisCap = lite ? 1024 : 4096;
  const gpuShardCap = lite ? 512 : 2048;
  const rapierCap = debrisCap - gpuShardCap;
  const vehCap = lite ? 1024 : 4096;
  const pedCap = lite ? 1024 : 3072;

  const viewMatU = uniform(new Matrix4());
  const projInfoU = uniform(new Vector4(1, 1, 0.1, 0));
  const worldTimeU = uniform(new Vector4(0, 0, lite ? 780 : 1400, 0)); // (time, dt, maxTreeDist, night)
  const countsU = uniform(new Vector4(0, 0, 0, 0)); // (treeCount, rapierCount, vehCount, pedCount)
  const camCenterU = uniform(new Vector4(0, 0, 0, 0)); // (cx, cz, groundBaseY, reserved)

  // ---- 1. TREES (Persistent GPU buffer + frustum/crater cull + wind/blast deform) ----
  const treeInput = instancedArray(treeCap * 2, 'vec4').toReadOnly();
  const treeVisible = instancedArray(treeCap * 3, 'vec4');
  const treeRead = storage(treeVisible.value, 'vec4', treeCap * 3).toReadOnly();
  const treeGeo = buildTreeGeometry();
  const treeArgs = new IndirectStorageBufferAttribute(new Uint32Array([treeGeo.index.count, 0, 0, 0, 0]), 1);
  treeGeo.setIndirect(treeArgs);
  const treeCmd = storage(treeArgs, 'uint', 5).toAtomic();

  // ---- 2. DEBRIS (Persistent GPU ballistic shards + mirrored Rapier rigid bodies) ----
  const gpuShardPos = instancedArray(gpuShardCap, 'vec4'); // (x, y, z, radius)
  const gpuShardVel = instancedArray(gpuShardCap, 'vec4'); // (vx, vy, vz, life)
  const gpuShardCol = instancedArray(gpuShardCap, 'vec4').toReadOnly(); // (r, g, b, groundY)
  const rapierInput = instancedArray(rapierCap * 3, 'vec4').toReadOnly();
  const debrisVisible = instancedArray(debrisCap * 3, 'vec4');
  const debrisRead = storage(debrisVisible.value, 'vec4', debrisCap * 3).toReadOnly();
  const shardGeo = buildShardGeometry();
  const debrisArgs = new IndirectStorageBufferAttribute(new Uint32Array([shardGeo.index.count, 0, 0, 0, 0]), 1);
  shardGeo.setIndirect(debrisArgs);
  const debrisCmd = storage(debrisArgs, 'uint', 5).toAtomic();

  // ---- 3. VEHICLES (GPU frustum cull + indirect draw) ----
  const vehInput = instancedArray(vehCap * 3, 'vec4').toReadOnly();
  const vehVisible = instancedArray(vehCap * 3, 'vec4');
  const vehRead = storage(vehVisible.value, 'vec4', vehCap * 3).toReadOnly();
  const vehGeo = buildVehicleGeometry();
  const vehArgs = new IndirectStorageBufferAttribute(new Uint32Array([vehGeo.index.count, 0, 0, 0, 0]), 1);
  vehGeo.setIndirect(vehArgs);
  const vehCmd = storage(vehArgs, 'uint', 5).toAtomic();

  // ---- 4. CITIZENS (GPU frustum cull + procedural gait + indirect draw) ----
  const pedInput = instancedArray(pedCap * 3, 'vec4').toReadOnly();
  const pedVisible = instancedArray(pedCap * 3, 'vec4');
  const pedRead = storage(pedVisible.value, 'vec4', pedCap * 3).toReadOnly();
  const pedGeo = buildCitizenGeometry();
  const pedArgs = new IndirectStorageBufferAttribute(new Uint32Array([pedGeo.index.count, 0, 0, 0, 0]), 1);
  pedGeo.setIndirect(pedArgs);
  const pedCmd = storage(pedArgs, 'uint', 5).toAtomic();

  const clearArgsNode = Fn(() => {
    atomicStore(treeCmd.element(1), 0);
    atomicStore(debrisCmd.element(1), 0);
    atomicStore(vehCmd.element(1), 0);
    atomicStore(pedCmd.element(1), 0);
  })().compute(1);

  const treesNode = Fn(() => {
    If(instanceIndex.lessThan(uint(countsU.x)), () => {
      const i2 = instanceIndex.mul(2);
      const t0 = treeInput.element(i2); // (x, y, z, crownR)
      const t1 = treeInput.element(i2.add(1)); // (height, seed, tiltPackX, tiltPackZ)
      const alive = t0.w.greaterThan(0.05);
      const dxC = t0.x.sub(camCenterU.x);
      const dzC = t0.z.sub(camCenterU.y);
      const maxD = worldTimeU.z;
      const nearCam = dxC.mul(dxC).add(dzC.mul(dzC)).lessThanEqual(maxD.mul(maxD));
      const boundR = t0.w.max(t1.x.mul(0.6));
      const center = vec3(t0.x, t0.y.add(t1.x.mul(0.5)), t0.z);
      If(alive.and(nearCam).and(evalFrustumVisible(center, boundR, viewMatU, projInfoU, maxD)), () => {
        const j = atomicAdd(treeCmd.element(1), 1).mul(3).toVar();
        const tiltLen = vec3(t1.z, t1.w, 0).length();
        const dirX = tiltLen.greaterThan(0.001).select(t1.z.div(tiltLen), float(1));
        const dirZ = tiltLen.greaterThan(0.001).select(t1.w.div(tiltLen), float(0));
        const charAmt = tiltLen.greaterThan(0.25).select(float(0.65), float(0));
        treeVisible.element(j).assign(t0);
        treeVisible.element(j.add(1)).assign(vec4(t1.x, dirX, dirZ, tiltLen.min(1.42)));
        treeVisible.element(j.add(2)).assign(vec4(t1.y, charAmt, 0, 0));
      });
    });
  })().compute(treeCap);

  const gpuDebrisNode = Fn(() => {
    const p = gpuShardPos.element(instanceIndex).toVar();
    const v = gpuShardVel.element(instanceIndex).toVar();
    const c = gpuShardCol.element(instanceIndex);
    If(v.w.greaterThan(0), () => {
      const dt = worldTimeU.y;
      const life = v.w.sub(dt).toVar();
      If(life.greaterThan(0), () => {
        const vy = v.y.sub(float(9.81).mul(dt)).toVar();
        const nx = p.x.add(v.x.mul(dt)).toVar();
        const ny = p.y.add(vy.mul(dt)).toVar();
        const nz = p.z.add(v.z.mul(dt)).toVar();
        const floorY = c.w.add(p.w.mul(0.5));
        const vx = v.x.toVar();
        const vz = v.z.toVar();
        If(ny.lessThan(floorY), () => {
          ny.assign(floorY);
          vy.assign(vy.abs().mul(0.32));
          If(vy.lessThan(0.55), () => { vy.assign(0); });
          vx.mulAssign(0.74);
          vz.mulAssign(0.74);
        });
        gpuShardPos.element(instanceIndex).assign(vec4(nx, ny, nz, p.w));
        gpuShardVel.element(instanceIndex).assign(vec4(vx, vy, vz, life));
        If(evalFrustumVisible(vec3(nx, ny, nz), p.w.mul(1.8), viewMatU, projInfoU, worldTimeU.z), () => {
          const j = atomicAdd(debrisCmd.element(1), 1).mul(3).toVar();
          const spin = worldTimeU.x.mul(4.5).add(float(instanceIndex).mul(0.73));
          debrisVisible.element(j).assign(vec4(nx, ny, nz, spin));
          debrisVisible.element(j.add(1)).assign(vec4(p.w, p.w.mul(0.68), p.w.mul(1.25), spin.mul(0.7)));
          debrisVisible.element(j.add(2)).assign(vec4(c.rgb, 1));
        });
      }).Else(() => {
        gpuShardVel.element(instanceIndex).assign(vec4(0, 0, 0, 0));
      });
    });
  })().compute(gpuShardCap);

  const rapierDebrisNode = Fn(() => {
    If(instanceIndex.lessThan(uint(countsU.y)), () => {
      const i3 = instanceIndex.mul(3);
      const d0 = rapierInput.element(i3);
      const d1 = rapierInput.element(i3.add(1));
      const d2 = rapierInput.element(i3.add(2));
      const r = d1.x.max(d1.y).max(d1.z);
      If(r.greaterThan(0.05).and(evalFrustumVisible(d0.xyz, r, viewMatU, projInfoU, worldTimeU.z)), () => {
        const j = atomicAdd(debrisCmd.element(1), 1).mul(3).toVar();
        debrisVisible.element(j).assign(d0);
        debrisVisible.element(j.add(1)).assign(d1);
        debrisVisible.element(j.add(2)).assign(d2);
      });
    });
  })().compute(rapierCap);

  const vehiclesNode = Fn(() => {
    If(instanceIndex.lessThan(uint(countsU.z)), () => {
      const i3 = instanceIndex.mul(3);
      const v0 = vehInput.element(i3); // (x, y, z, yaw)
      const v1 = vehInput.element(i3.add(1)); // (sx, sy, sz, brake)
      const v2 = vehInput.element(i3.add(2)); // (r, g, b, nightHeadlight)
      const r = v1.x.max(v1.z).mul(0.75);
      If(r.greaterThan(0.2).and(evalFrustumVisible(v0.xyz, r, viewMatU, projInfoU, worldTimeU.z)), () => {
        const j = atomicAdd(vehCmd.element(1), 1).mul(3).toVar();
        vehVisible.element(j).assign(v0);
        vehVisible.element(j.add(1)).assign(v1);
        vehVisible.element(j.add(2)).assign(v2);
      });
    });
  })().compute(vehCap);

  const citizensNode = Fn(() => {
    If(instanceIndex.lessThan(uint(countsU.w)), () => {
      const i3 = instanceIndex.mul(3);
      const p0 = pedInput.element(i3); // (x, y, z, yaw)
      const p1 = pedInput.element(i3.add(1)); // (sx, sy, sz, phase)
      const p2 = pedInput.element(i3.add(2)); // (r, g, b, 1)
      If(p1.y.greaterThan(0.2).and(evalFrustumVisible(p0.xyz, float(1.4), viewMatU, projInfoU, worldTimeU.z.mul(0.65))), () => {
        const j = atomicAdd(pedCmd.element(1), 1).mul(3).toVar();
        pedVisible.element(j).assign(p0);
        pedVisible.element(j.add(1)).assign(p1);
        pedVisible.element(j.add(2)).assign(p2);
      });
    });
  })().compute(pedCap);

  // ---- Materials ----
  const treeMat = new MeshStandardNodeMaterial({ roughness: 0.88, metalness: 0.0 });
  const tBase = instanceIndex.mul(3);
  const tPosCrown = treeRead.element(tBase);
  const tHTilt = treeRead.element(tBase.add(1));
  const tMeta = treeRead.element(tBase.add(2));
  const tPart = attribute('treePart', 'float');
  treeMat.positionNode = deformTreeVertex(positionLocal, tPart, tPosCrown, tHTilt, worldTimeU.x.mul(1.8));
  treeMat.colorNode = treeCanopyColor(varying(tMeta.x), varying(tMeta.y), varying(tPart), worldTimeU.w);
  const treeMesh = new Mesh(treeGeo, treeMat);
  treeMesh.name = 'webgpu-native-trees';
  treeMesh.frustumCulled = false;
  treeMesh.castShadow = true;
  treeMesh.receiveShadow = true;
  treeMesh.visible = false;

  const debrisMat = new MeshStandardNodeMaterial({ roughness: 0.78, metalness: 0.14 });
  const dBase = instanceIndex.mul(3);
  debrisMat.positionNode = transformOrientedBox(positionLocal, debrisRead.element(dBase), debrisRead.element(dBase.add(1)));
  debrisMat.colorNode = varying(debrisRead.element(dBase.add(2)).rgb);
  const debrisMesh = new Mesh(shardGeo, debrisMat);
  debrisMesh.name = 'webgpu-native-debris';
  debrisMesh.frustumCulled = false;
  debrisMesh.castShadow = true;
  debrisMesh.receiveShadow = true;
  debrisMesh.visible = false;

  const vehMat = new MeshStandardNodeMaterial({ roughness: 0.34, metalness: 0.42 });
  const vBase = instanceIndex.mul(3);
  const vP0 = vehRead.element(vBase), vP1 = vehRead.element(vBase.add(1)), vP2 = vehRead.element(vBase.add(2));
  vehMat.positionNode = transformOrientedBox(positionLocal, vP0, vec4(vP1.xyz, 0));
  vehMat.colorNode = varying(vP2.rgb);
  const vLocal = varying(positionLocal);
  const vBrake = varying(vP1.w);
  const vHead = varying(vP2.w);
  const vCornerX = vLocal.x.abs().greaterThan(0.28);
  const vLowY = vLocal.y.lessThan(0.32);
  const isTail = vLocal.z.lessThan(-0.46).and(vCornerX).and(vLowY).and(vBrake.greaterThan(0.45));
  const isHead = vLocal.z.greaterThan(0.46).and(vCornerX).and(vLowY).and(vHead.greaterThan(0.3));
  vehMat.emissiveNode = isTail.select(vec3(1.15, 0.08, 0.04), isHead.select(vec3(1.85, 1.65, 1.3), vec3(0)));
  const vehMesh = new Mesh(vehGeo, vehMat);
  vehMesh.name = 'webgpu-native-vehicles';
  vehMesh.frustumCulled = false;
  vehMesh.castShadow = true;
  vehMesh.receiveShadow = true;
  vehMesh.visible = false;

  const pedMat = new MeshStandardNodeMaterial({ roughness: 0.84, metalness: 0.0 });
  const pBase = instanceIndex.mul(3);
  const pP0 = pedRead.element(pBase), pP1 = pedRead.element(pBase.add(1)), pP2 = pedRead.element(pBase.add(2));
  const bob = sin(pP1.w).abs().mul(0.06);
  const swayed = vec3(positionLocal.x, positionLocal.y.add(bob), positionLocal.z.add(sin(pP1.w).mul(0.08).mul(float(1).sub(positionLocal.y.clamp(0, 1)))));
  pedMat.positionNode = transformOrientedBox(swayed, pP0, vec4(pP1.xyz, 0));
  pedMat.colorNode = varying(pP2.rgb);
  const pedMesh = new Mesh(pedGeo, pedMat);
  pedMesh.name = 'webgpu-native-citizens';
  pedMesh.frustumCulled = false;
  pedMesh.castShadow = false;
  pedMesh.receiveShadow = true;
  pedMesh.visible = false;

  // ---- CPU Authoritative Ledger & Top-Level InstancedMesh Mirrors ----
  let treeCount = 0;
  let treeIndexed = 0;
  let lastTreeDamageSize = -1;
  const treeSlotByIndex = new Int32Array(131072).fill(-1);
  const damagedTreeSlots = new Set();

  let shardCursor = 0;
  let activeGpuShards = 0;
  let shardExpireAt = 0;
  let rapierCount = 0;
  let vehCount = 0;
  let pedCount = 0;
  let lastSceneChildCount = -1;
  const vehSources = [];
  const pedSources = [];
  const debrisSources = [];
  let hadWork = false;
  let lastSimTime = 0;

  const treeUpload = { start: 0, count: 0 };
  const rapierUpload = { start: 0, count: 0 };
  const vehUpload = { start: 0, count: 0 };
  const pedUpload = { start: 0, count: 0 };

  function refreshSceneSources() {
    const children = ctx.scene?.children;
    if (!children || children.length === lastSceneChildCount) return;
    lastSceneChildCount = children.length;
    vehSources.length = 0;
    pedSources.length = 0;
    debrisSources.length = 0;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj?.isInstancedMesh || !obj.geometry || !obj.instanceMatrix) continue;
      const attrs = obj.geometry.attributes;
      if (attrs?.aVehId && attrs?.aBrake) vehSources.push(obj);
      else if (attrs?.aAnim0) pedSources.push(obj);
      else if (typeof obj.name === 'string' && obj.name.startsWith('disaster-debris-')) debrisSources.push(obj);
    }
  }

  function syncTrees() {
    const trees = ctx.TREES;
    if (!Array.isArray(trees) || !trees.length) return;
    const culled = ctx.treeWind?.culled;
    const specs = ctx.SPEC;
    const arr = treeInput.value.array;
    let first = treeCap, last = -1;
    for (; treeIndexed < trees.length && treeCount < treeCap; treeIndexed++) {
      const t = trees[treeIndexed];
      if (!t || (culled && culled.has(t))) continue;
      const x = t[0], z = t[1], sp = t[2], base = t[6] ?? 0.08;
      if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
      const spec = specs?.[sp];
      const sc = Number.isFinite(t[3]) ? Math.max(0.55, Math.min(1.6, 0.8 + hash01(treeIndexed, 7) * 0.55)) : 1.0;
      const h = (spec?.h ?? 8.5) * sc;
      const crown = (spec?.r ? spec.r * 5.2 : 3.2) * sc;
      const y = (ctx.getGroundY ? ctx.getGroundY(x, z) : 0) + (base > 1 ? base : 0);
      const slot = treeCount++;
      if (treeIndexed < treeSlotByIndex.length) treeSlotByIndex[treeIndexed] = slot;
      const j = slot * 8;
      arr[j] = x; arr[j + 1] = y; arr[j + 2] = z; arr[j + 3] = crown;
      arr[j + 4] = h; arr[j + 5] = hash01(treeIndexed, 19); arr[j + 6] = 0; arr[j + 7] = 0;
      if (slot < first) first = slot;
      if (slot > last) last = slot;
    }

    const dmgMap = ctx.disaster?.ledger?.trees;
    if (dmgMap && dmgMap.size !== lastTreeDamageSize) {
      lastTreeDamageSize = dmgMap.size;
      for (const rec of dmgMap.values()) {
        if (!rec?.id) continue;
        const idx = Number(String(rec.id).slice(5));
        if (!Number.isInteger(idx) || idx < 0 || idx >= treeSlotByIndex.length) continue;
        const slot = treeSlotByIndex[idx];
        if (slot < 0) continue;
        const j = slot * 8;
        if (rec.absorbed) {
          arr[j + 3] = 0;
        } else if (rec.fallen) {
          arr[j + 6] = (rec.dx || 1) * 1.4;
          arr[j + 7] = (rec.dz || 0) * 1.4;
        } else if (rec.broken) {
          arr[j + 6] = (rec.dx || 1) * 0.45;
          arr[j + 7] = (rec.dz || 0) * 0.45;
        }
        damagedTreeSlots.add(slot);
        if (slot < first) first = slot;
        if (slot > last) last = slot;
      }
    }

    if (last >= first) {
      treeUpload.start = first * 8;
      treeUpload.count = (last - first + 1) * 8;
      treeInput.value.clearUpdateRanges();
      treeInput.value.updateRanges.push(treeUpload);
      treeInput.value.needsUpdate = true;
    }
  }

  function packInstancedSources(sources, dstAttr, dstCap, uploadObj, mode, night) {
    const arr = dstAttr.array;
    let out = 0;
    for (let s = 0; s < sources.length && out < dstCap; s++) {
      const mesh = sources[s];
      const count = mesh.count | 0;
      if (!mesh.visible || count <= 0) continue;
      const matArr = mesh.instanceMatrix.array;
      const colArr = mesh.instanceColor?.array;
      const brakeArr = mode === 1 ? mesh.geometry.attributes.aBrake?.array : null;
      const animArr = mode === 2 ? mesh.geometry.attributes.aAnim0?.array : null;
      const bbox = mesh.geometry.boundingBox;
      const bw = bbox ? Math.max(0.4, bbox.max.x - bbox.min.x) : 1.75;
      const bh = bbox ? Math.max(0.5, bbox.max.y - bbox.min.y) : 1.45;
      const bl = bbox ? Math.max(0.6, bbox.max.z - bbox.min.z) : 4.2;
      for (let i = 0; i < count && out < dstCap; i++) {
        const m = i * 16;
        const m0 = matArr[m], m1 = matArr[m + 1], m2 = matArr[m + 2];
        const m4 = matArr[m + 4], m5 = matArr[m + 5], m6 = matArr[m + 6];
        const m8 = matArr[m + 8], m9 = matArr[m + 9], m10 = matArr[m + 10];
        const sx = Math.hypot(m0, m1, m2);
        const sy = Math.hypot(m4, m5, m6);
        const sz = Math.hypot(m8, m9, m10);
        if (sy < 0.05 || (sx < 0.05 && sz < 0.05)) continue;
        const x = matArr[m + 12], y = matArr[m + 13], z = matArr[m + 14];
        const yaw = Math.atan2(m8, m10);
        const j = out * 12;
        arr[j] = x; arr[j + 1] = y; arr[j + 2] = z; arr[j + 3] = yaw;
        if (mode === 1) {
          arr[j + 4] = sx * bw; arr[j + 5] = sy * bh; arr[j + 6] = sz * bl;
          const br = brakeArr ? brakeArr[i] : 0;
          arr[j + 7] = br;
          arr[j + 11] = br >= 0 ? night : 0;
        } else if (mode === 2) {
          arr[j + 4] = sx; arr[j + 5] = sy; arr[j + 6] = sz;
          arr[j + 7] = animArr ? animArr[i * 4 + 1] * 6.28318 : 0;
          arr[j + 11] = 1;
        } else {
          arr[j + 4] = sx; arr[j + 5] = sy; arr[j + 6] = sz;
          arr[j + 7] = Math.atan2(-m9, Math.hypot(m8, m10));
          arr[j + 11] = 1;
        }
        if (colArr) {
          const c = i * 3;
          arr[j + 8] = colArr[c]; arr[j + 9] = colArr[c + 1]; arr[j + 10] = colArr[c + 2];
        } else {
          arr[j + 8] = 0.55; arr[j + 9] = 0.55; arr[j + 10] = 0.55;
        }
        out++;
      }
    }
    if (out > 0) {
      uploadObj.start = 0;
      uploadObj.count = out * 12;
      dstAttr.clearUpdateRanges();
      dstAttr.updateRanges.push(uploadObj);
      dstAttr.needsUpdate = true;
    }
    return out;
  }

  function emitDebris(burst) {
    if (!burst) return;
    const count = Math.min(48, Math.max(8, Math.round((burst.state || 2) * 10)));
    const pArr = gpuShardPos.value.array;
    const vArr = gpuShardVel.value.array;
    const cArr = gpuShardCol.value.array;
    const groundY = ctx.getGroundY ? ctx.getGroundY(burst.x, burst.z) : 0;
    const span = Math.max(4, Math.min(48, burst.span || 12)) * 0.45;
    const hSpan = Math.max(2, (burst.top || burst.y + 6) - burst.y);
    const seedBase = ((burst.seed || 1) * 104729) | 0;
    for (let i = 0; i < count; i++) {
      const slot = shardCursor;
      shardCursor = (shardCursor + 1) % gpuShardCap;
      const j = slot * 4;
      const ang = hash01(seedBase + i, 1) * Math.PI * 2;
      const rad = hash01(seedBase + i, 2) * span;
      const spd = (5 + hash01(seedBase + i, 3) * 18) * (0.6 + (burst.pressure || 0.5));
      const isGlass = hash01(seedBase + i, 4) > 0.62;
      pArr[j] = burst.x + Math.cos(ang) * rad;
      pArr[j + 1] = burst.y + hash01(seedBase + i, 5) * hSpan;
      pArr[j + 2] = burst.z + Math.sin(ang) * rad;
      pArr[j + 3] = isGlass ? 0.28 + hash01(seedBase + i, 6) * 0.35 : 0.42 + hash01(seedBase + i, 6) * 0.72;
      vArr[j] = Math.cos(ang) * spd;
      vArr[j + 1] = 3.5 + hash01(seedBase + i, 7) * 12;
      vArr[j + 2] = Math.sin(ang) * spd;
      vArr[j + 3] = 5.5 + hash01(seedBase + i, 8) * 6.5;
      if (isGlass) {
        cArr[j] = 0.52; cArr[j + 1] = 0.68; cArr[j + 2] = 0.78;
      } else {
        const shade = 0.22 + hash01(seedBase + i, 9) * 0.24;
        cArr[j] = shade * 1.04; cArr[j + 1] = shade; cArr[j + 2] = shade * 0.94;
      }
      cArr[j + 3] = groundY;
    }
    activeGpuShards = Math.min(gpuShardCap, activeGpuShards + count);
    shardExpireAt = lastSimTime + 13.0;
    gpuShardPos.value.needsUpdate = true;
    gpuShardVel.value.needsUpdate = true;
    gpuShardCol.value.needsUpdate = true;
  }

  function sync(camera, U, simTime) {
    const t = Number.isFinite(simTime) ? simTime : (U?.uTime?.value ?? 0);
    const dt = t > lastSimTime ? Math.min(0.05, t - lastSimTime) : STEP;
    lastSimTime = t;
    const night = U?.uNight?.value ?? 0;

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

    worldTimeU.value.set(t, dt, lite ? 780 : 1400, night);
    const cx = ctx.CAM?.cur?.x ?? camera.position.x;
    const cz = ctx.CAM?.cur?.z ?? camera.position.z;
    camCenterU.value.set(cx, cz, 0, Math.min(MAX_CRATERS, ctx.disaster?.ledger?.craters?.length ?? 0));

    syncTrees();
    refreshSceneSources();
    rapierCount = debrisSources.length ? packInstancedSources(debrisSources, rapierInput.value, rapierCap, rapierUpload, 0, night) : 0;
    vehCount = vehSources.length ? packInstancedSources(vehSources, vehInput.value, vehCap, vehUpload, 1, night) : 0;
    pedCount = pedSources.length ? packInstancedSources(pedSources, pedInput.value, pedCap, pedUpload, 2, night) : 0;
    countsU.value.set(treeCount, rapierCount, vehCount, pedCount);

    treeMesh.visible = treeCount > 0;
    debrisMesh.visible = activeGpuShards > 0 || rapierCount > 0;
    vehMesh.visible = vehCount > 0;
    pedMesh.visible = pedCount > 0;

    if (activeGpuShards > 0 && t > shardExpireAt) {
      activeGpuShards = 0;
      debrisMesh.visible = rapierCount > 0;
    }
  }

  function appendCompute(batch) {
    const any = treeCount > 0 || activeGpuShards > 0 || rapierCount > 0 || vehCount > 0 || pedCount > 0;
    if (!any) {
      if (hadWork) {
        hadWork = false;
        batch.push(clearArgsNode);
      }
      return;
    }
    hadWork = true;
    batch.push(clearArgsNode);
    if (treeCount > 0) batch.push(treesNode);
    if (activeGpuShards > 0) batch.push(gpuDebrisNode);
    if (rapierCount > 0) batch.push(rapierDebrisNode);
    if (vehCount > 0) batch.push(vehiclesNode);
    if (pedCount > 0) batch.push(citizensNode);
  }

  function reset() {
    activeGpuShards = 0;
    shardCursor = 0;
    gpuShardVel.value.array.fill(0);
    gpuShardVel.value.needsUpdate = true;
    rapierCount = 0;
    debrisMesh.visible = false;
    lastTreeDamageSize = -1;
    if (damagedTreeSlots.size > 0) {
      const arr = treeInput.value.array;
      for (const slot of damagedTreeSlots) {
        const j = slot * 8;
        arr[j + 6] = 0;
        arr[j + 7] = 0;
        if (arr[j + 3] <= 0.05) arr[j + 3] = 3.2;
      }
      damagedTreeSlots.clear();
      treeInput.value.clearUpdateRanges();
      treeInput.value.needsUpdate = true;
    }
  }

  function dispose() {
    clearArgsNode.dispose();
    treesNode.dispose();
    gpuDebrisNode.dispose();
    rapierDebrisNode.dispose();
    vehiclesNode.dispose();
    citizensNode.dispose();
    treeGeo.dispose(); treeMat.dispose();
    shardGeo.dispose(); debrisMat.dispose();
    vehGeo.dispose(); vehMat.dispose();
    pedGeo.dispose(); pedMat.dispose();
  }

  return {
    meshes: [treeMesh, debrisMesh, vehMesh, pedMesh],
    indirectArgs: { trees: treeArgs, debris: debrisArgs, vehicles: vehArgs, citizens: pedArgs },
    sync,
    emitDebris,
    appendCompute,
    reset,
    dispose,
    get treeCount() { return treeCount; },
    get debrisCount() { return activeGpuShards + rapierCount; },
    get vehicleCount() { return vehCount; },
    get citizenCount() { return pedCount; },
  };
}
