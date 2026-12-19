import { AgXToneMapping, Color, DataTexture, DirectionalLight, DoubleSide, HemisphereLight, LinearFilter, Mesh,
  MeshStandardNodeMaterial, OrthographicCamera, PerspectiveCamera, PostProcessing, Scene, Vector3, Vector4,
  WebGPUCoordinateSystem } from 'three/webgpu';
import { attribute, attributeArray, ivec2, max, mix, normalWorld, pass, positionLocal, positionWorld, screenCoordinate, smoothstep, texture, uint,
  uniform, varying, vec2, vec3, vec4, viewportUV, wgslFn } from 'three/tsl';
import { standingHeight } from '../disaster/world-damage.js';
import { moteCapacity } from '../disaster/vfx-view.js';
import { BLOCK_SIZE, buildNativeBlock } from './webgpu-blocks.js';
import { createComputeRenderer } from './webgpu-motes.js';
import { createNativeSparks } from './webgpu-sparks.js';
import { createNativeVfx } from './webgpu-vfx-compute.js';
import { createNativeWorldCompute } from './webgpu-world-compute.js';
import { createNativeClouds } from './webgpu-clouds.js';

const EMPTY = [];
const INTACT = 1e6;
const MAX_CRATERS = 8;
const MAX_VOID = 2;

const evalCraterBowl = wgslFn(`
fn evalCraterBowl(xz: vec2f, cGeom: vec4f, cMeta: vec4f) -> vec4f {
  // cGeom = (cx, cz, invR, depth), cMeta = (rimH, waterFlag, age, phase)
  if (cGeom.z <= 0.0) { return vec4f(0.0); }
  let d = (xz - cGeom.xy) * cGeom.z;
  let r = length(d);
  if (r > 1.85) { return vec4f(0.0); }
  let rimNoise = 1.0 + 0.045 * sin(9.0 * d.x + 5.0 * d.y + cMeta.w) + 0.03 * sin(19.0 * d.y - 13.0 * d.x + cMeta.w);
  let rn = r * rimNoise;
  var dy = 0.0;
  var scorch = 0.0;
  var ember = 0.0;
  if (rn < 1.0) {
    let bowl = 1.0 - rn * rn;
    dy = -cGeom.w * bowl * (0.85 + 0.15 * bowl);
    scorch = 1.0 - smoothstep(0.25, 1.05, rn);
    ember = (1.0 - smoothstep(0.12, 0.92, rn)) * exp(-max(0.0, cMeta.z) * 0.085) * (1.0 - cMeta.y);
  } else if (rn < 1.65) {
    let u = (rn - 1.0) / 0.65;
    dy = cMeta.x * (1.0 - u) * (1.0 - u) * smoothstep(0.0, 0.18, u + 0.06);
    scorch = 0.55 * (1.0 - u) * (1.0 - u);
  }
  return vec4f(dy, scorch, ember, select(0.0, (1.0 - smoothstep(0.60, 0.92, rn)) * cMeta.y, rn < 0.92));
}`);

const evalBuildingVert = wgslFn(`
fn evalBuildingVert(
  pos: vec3f,
  owner: vec4f,
  cut: vec4f,
  qk: vec4f,
  v0Dome: vec4f,
  v0Param: vec4f,
  v1Dome: vec4f,
  v1Param: vec4f
) -> vec3f {
  let ceiling = cut.x;
  if (ceiling <= owner.y) { return vec3f(0.0); }
  var p = vec3f(pos.x, min(pos.y, ceiling), pos.z);
  let dmg = cut.y;
  if (dmg >= 2.0 && pos.y >= ceiling - 0.15) {
    let jag = sin(pos.x * 0.73 + owner.x * 1.7) * cos(pos.z * 0.69 - owner.x * 1.1) * 0.65;
    p.y = max(owner.y + 0.2, p.y + jag);
  }
  // Height-dependent seismic modal sway when earthquake wavefield is active.
  if (qk.w > 0.001) {
    let h = max(0.0, p.y - owner.y);
    let mode = clamp(h / 45.0, 0.0, 2.2);
    let phase = qk.z * (4.2 - 1.4 * clamp(mode * 0.5, 0.0, 1.0)) + owner.x * 0.37;
    let amp = min(1.8, mode * mode * 0.28 * qk.w);
    p.x += sin(phase) * amp;
    p.z += cos(phase * 0.87) * amp * 0.75;
  }
  // Subtle gravitational tidal pull toward active Alien singularity domes.
  if (v0Dome.w > 0.5 && v0Param.y > 0.01) {
    let toV = vec3f(v0Dome.x, v0Dome.y + v0Param.x * 0.4, v0Dome.z) - p;
    let dist = max(1.0, length(toV));
    let rIn0 = v0Dome.w * 0.9;
    let pull = (1.0 - smoothstep(rIn0, max(rIn0 + 1.0, v0Param.w), dist)) * min(1.0, v0Param.y);
    p += toV * (pull * pull * 0.48);
  }
  if (v1Dome.w > 0.5 && v1Param.y > 0.01) {
    let toV = vec3f(v1Dome.x, v1Dome.y + v1Param.x * 0.4, v1Dome.z) - p;
    let dist = max(1.0, length(toV));
    let rIn1 = v1Dome.w * 0.9;
    let pull = (1.0 - smoothstep(rIn1, max(rIn1 + 1.0, v1Param.w), dist)) * min(1.0, v1Param.y);
    p += toV * (pull * pull * 0.48);
  }
  return p;
}`);

const hash21 = wgslFn(`
fn hash21(pIn: vec2f) -> f32 {
  var p = fract(pIn * vec2f(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}`);

const evalFacadeColor = wgslFn(`
fn evalFacadeColor(
  wPos: vec3f,
  wNorm: vec3f,
  baseCol: vec3f,
  owner: vec4f,
  cut: vec4f,
  skyZen: vec3f,
  envMeta: vec4f
) -> vec4f {
  // Returns (r, g, b, roughness). envMeta = (night, wet, time, fogDensity)
  let isWall = abs(wNorm.y) < 0.35;
  let style = i32(owner.w + 0.5);
  var col = baseCol;
  var rough = 0.84;

  if (style == 5) {
    return vec4f(vec3f(0.92, 0.66, 0.14), 0.22);
  }

  if (isWall && style <= 3) {
    var floorH = 3.2;
    var bayW = 2.6;
    var winFracX = 0.62;
    var winFracY = 0.54;
    if (style == 0) {
      floorH = 3.75; bayW = 2.2; winFracX = 0.82; winFracY = 0.68;
    } else if (style == 1) {
      floorH = 4.1; bayW = 3.2; winFracX = 0.52; winFracY = 0.56;
    } else if (style == 3) {
      floorH = 3.0; bayW = 2.8; winFracX = 0.46; winFracY = 0.44;
    }
    let uCoord = select(wPos.z, wPos.x, abs(wNorm.z) > abs(wNorm.x));
    let fy = fract((wPos.y - owner.y) / floorH);
    let fx = fract(uCoord / bayW);
    let inWin = (abs(fx - 0.5) < winFracX * 0.5) && (abs(fy - 0.52) < winFracY * 0.5) && ((wPos.y - owner.y) > 2.2);
    let floorIdx = floor((wPos.y - owner.y) / floorH);
    let bayIdx = floor(uCoord / bayW);
    if (inWin) {
      let glassTint = mix(vec3f(0.06, 0.10, 0.15), skyZen * 0.34, 0.52);
      let blind = 0.78 + 0.22 * hash21(vec2f(bayIdx + owner.x * 0.13, floorIdx * 1.7));
      col = mix(baseCol * 0.24, glassTint * blind, select(0.72, 0.88, style == 0));
      rough = select(0.24, 0.14, style == 0);
    } else {
      // Subtle floor spandrel ambient occlusion band.
      let band = 0.90 + 0.10 * smoothstep(0.0, 0.22, fy);
      col *= band;
      rough = select(0.84, 0.48, style == 0);
    }
    // Subtle ground-to-wall canyon darkening near street level.
    let hAO = mix(0.76, 1.0, smoothstep(0.0, 10.0, wPos.y - owner.y));
    col *= hAO;
  } else if (!isWall) {
    // Roof parapet & slight weathering variation.
    let tile = 0.94 + 0.06 * sin(wPos.x * 0.35) * cos(wPos.z * 0.35);
    col *= tile;
    rough = mix(0.88, 0.36, envMeta.y);
  }

  // Blast thermal soot darkening on damaged structures.
  let charK = clamp(cut.z * 0.85, 0.0, 0.85);
  col = mix(col, vec3f(0.04, 0.036, 0.033), charK);
  if (cut.y >= 2.0) {
    let topProx = 1.0 - smoothstep(0.0, 3.5, cut.x - wPos.y);
    col = mix(col, vec3f(0.08, 0.072, 0.066), topProx * 0.85);
  }

  return vec4f(col, rough);
}`, [hash21]);

const evalFacadeEmissive = wgslFn(`
fn evalFacadeEmissive(
  wPos: vec3f,
  wNorm: vec3f,
  owner: vec4f,
  cut: vec4f,
  envMeta: vec4f,
  fireLight: vec4f
) -> vec3f {
  let night = envMeta.x;
  let style = i32(owner.w + 0.5);
  var em = vec3f(0.0);

  if (style == 5) {
    return vec3f(0.95, 0.68, 0.14) * (0.15 + 1.15 * night);
  }

  // Interior night windows; extinguished automatically when damaged (state >= 2).
  if (night > 0.02 && cut.y < 1.5 && abs(wNorm.y) < 0.35 && style <= 3) {
    var floorH = 3.2;
    var bayW = 2.6;
    var winFracX = 0.62;
    var winFracY = 0.54;
    if (style == 0) { floorH = 3.75; bayW = 2.2; winFracX = 0.82; winFracY = 0.68; }
    else if (style == 1) { floorH = 4.1; bayW = 3.2; winFracX = 0.52; winFracY = 0.56; }
    else if (style == 3) { floorH = 3.0; bayW = 2.8; winFracX = 0.46; winFracY = 0.44; }
    let uCoord = select(wPos.z, wPos.x, abs(wNorm.z) > abs(wNorm.x));
    let fy = fract((wPos.y - owner.y) / floorH);
    let fx = fract(uCoord / bayW);
    let inWin = (abs(fx - 0.5) < winFracX * 0.5) && (abs(fy - 0.52) < winFracY * 0.5) && ((wPos.y - owner.y) > 2.2);
    if (inWin) {
      let cell = vec2f(floor(uCoord / bayW) + owner.x * 0.31, floor((wPos.y - owner.y) / floorH));
      let rnd = hash21(cell);
      let occ = select(0.32, 0.48, style == 0 || style == 2);
      if (rnd > (1.0 - occ)) {
        let warm = hash21(cell + vec2f(17.3, 9.1));
        let lamp = mix(vec3f(1.0, 0.72, 0.36), vec3f(0.76, 0.88, 1.0), smoothstep(0.55, 0.92, warm));
        let gain = (0.38 + 0.62 * fract(rnd * 13.7)) * night * (1.0 - cut.z * 0.8);
        em += lamp * gain * select(0.95, 1.35, style == 0);
      }
    }
  }

  // Dynamic bounce from nearest active disaster fire light.
  if (fireLight.w > 0.01) {
    let d = wPos - fireLight.xyz;
    let r2 = fireLight.w * fireLight.w * 2.2;
    let atten = r2 / (r2 + dot(d, d));
    em += vec3f(1.8, 0.55, 0.12) * atten * 0.75;
  }

  return em;
}`, [hash21]);

// Never pass the live camera to a second renderer. Three changes its clip
// convention in-place, which would invalidate WebGL reverse depth and picking.
function syncCamera(camera, source) {
  camera.position.copy(source.position);
  camera.quaternion.copy(source.quaternion);
  camera.near = source.near;
  camera.far = source.far;
  camera.zoom = source.zoom;
  if (source.isOrthographicCamera) {
    camera.left = source.left; camera.right = source.right;
    camera.top = source.top; camera.bottom = source.bottom;
  } else {
    camera.fov = source.fov; camera.aspect = source.aspect;
  }
  camera.coordinateSystem = WebGPUCoordinateSystem;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

function makeBakeTexture(img) {
  if (!img?.data || !(img.width > 0) || !(img.height > 0)) return null;
  const map = new DataTexture(img.data, img.width, img.height);
  map.minFilter = map.magFilter = LinearFilter;
  map.flipY = false;
  map.onUpdate = () => { if (map.image) map.image.data = null; map.onUpdate = null; };
  map.needsUpdate = true;
  return map;
}

export async function createNativeCity(device, ctx, surface) {
  const lite = Boolean(ctx.CFG?.mobileLite);
  const radius = lite ? 1 : 3;
  const renderer = await createComputeRenderer(device, 1, 1, true);
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = 1.24;
  const canvas = renderer.domElement;
  canvas.id = 'webgpu-native';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none' });

  const scene = new Scene();
  const ortho = new OrthographicCamera();
  const perspective = new PerspectiveCamera();
  const sun = new DirectionalLight();
  const hemi = new HemisphereLight(0x88aadd, 0x3b352c, 1);
  scene.background = new Color(0.05, 0.1, 0.15);
  scene.add(sun, hemi, sun.target);

  renderer.shadowMap.enabled = true;
  sun.castShadow = true;
  const span = lite ? 600 : 1200;
  sun.shadow.mapSize.setScalar(lite ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 4 * span });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.65;
  sun.shadow.bias = -0.00012;

  // Shared geophysical & atmosphere uniforms.
  const clouds = createNativeClouds();
  const skyZenU = uniform(new Color(0.18, 0.45, 0.84));
  const skyHorU = uniform(new Color(0.55, 0.65, 0.78));
  const envMetaU = uniform(new Vector4(0, 0, 0, 0)); // (night, wet, time, overcast)
  const qkU = uniform(new Vector4(0, 0, 0, 0)); // (ex, ez, age, active)
  const fireLightU = uniform(new Vector4(0, 0, 0, 0)); // (x, y, z, radius)
  const void0DomeU = uniform(new Vector4(0, 0, 0, 0));
  const void0ParamU = uniform(new Vector4(0, 0, 0, 0));
  const void1DomeU = uniform(new Vector4(0, 0, 0, 0));
  const void1ParamU = uniform(new Vector4(0, 0, 0, 0));
  const craterGeom = Array.from({ length: MAX_CRATERS }, () => uniform(new Vector4(0, 0, 0, 0)));
  const craterMeta = Array.from({ length: MAX_CRATERS }, () => uniform(new Vector4(0, 0, 0, 0)));
  const craterCountU = uniform(0);

  // ---- Ground Material (env SDF + real land-use bake + crater bowls + wetness) ----
  const envImg = surface?.data ? surface : surface?.env;
  const luImg = surface?.lu;
  const envMap = makeBakeTexture(envImg);
  const luMap = makeBakeTexture(luImg);
  const ground = new MeshStandardNodeMaterial({ color: 0x3b4440, roughness: 0.88, metalness: 0.0 });

  let craterAcc = vec4(0, 0, 0, 0);
  for (let i = 0; i < MAX_CRATERS; i++) {
    const c = evalCraterBowl(positionWorld.xz, craterGeom[i], craterMeta[i]);
    craterAcc = vec4(
      craterAcc.x.add(c.x),
      craterAcc.y.max(c.y),
      craterAcc.z.max(c.z),
      craterAcc.w.max(c.w)
    );
  }
  ground.positionNode = vec3(positionLocal.x, positionLocal.y.add(craterAcc.x), positionLocal.z);
  const vCrater = varying(craterAcc);

  if (envMap && ctx.U?.uMapXf?.value) {
    const xf = vec4(ctx.U.uMapXf.value);
    const mapUv = positionWorld.xz.sub(xf.xy).div(xf.zw);
    const env = texture(envMap, mapUv);
    const park = smoothstep(-1.0, 1.5, env.g.sub(0.5).mul(48)).oneMinus();
    const road = smoothstep(0.1, 1.1, env.r.mul(32)).oneMinus();
    const water = smoothstep(0.1, 1.1, env.b.mul(32)).oneMinus();
    let baseLand = mix(vec3(0.28, 0.26, 0.23), vec3(0.46, 0.44, 0.40), env.a);
    if (luMap) {
      const lu = texture(luMap, mapUv);
      const luLin = lu.rgb.pow(vec3(2.2));
      baseLand = mix(baseLand, luLin, lu.a.mul(0.55));
    }
    const parkCol = vec3(0.085, 0.205, 0.055);
    const waterCol = vec3(0.028, 0.115, 0.155);
    const roadCol = vec3(0.058, 0.062, 0.070);
    let surf = mix(baseLand, parkCol, park);
    surf = mix(surf, waterCol, water);
    surf = mix(surf, roadCol, road);
    surf = mix(surf, vec3(0.045, 0.038, 0.034), vCrater.y.mul(0.88));
    surf = mix(surf, waterCol, vCrater.w);
    ground.colorNode = surf.mul(clouds.createShadowTransmittance(positionWorld));
    const roadRough = envMetaU.y.mul(0.52).oneMinus().mul(0.74).add(0.18);
    ground.roughnessNode = mix(mix(roadRough, 0.88, park), 0.12, water.max(vCrater.w));
  } else {
    ground.colorNode = mix(vec3(0.24, 0.27, 0.25), vec3(0.045, 0.038, 0.034), vCrater.y.mul(0.88)).mul(clouds.createShadowTransmittance(positionWorld));
  }
  ground.emissiveNode = vec3(3.2, 0.42, 0.04).mul(vCrater.z);

  // ---- Building Shells (architectural procedural facade + damage cuts + quake + void) ----
  const maxFeatures = Math.max(262144, (ctx.FT?.length || 0) * 2);
  const cuts = attributeArray(maxFeatures, 'vec4').toReadOnly();
  const cutsArr = cuts.value.array;
  for (let i = 0; i < maxFeatures; i++) {
    cutsArr[i * 4] = INTACT;
  }
  const owner = attribute('owner', 'vec4');
  const vtxCol = attribute('color', 'vec3');
  const cutVec = cuts.element(uint(owner.x));
  const vOwner = varying(owner);
  const vCut = varying(cutVec);
  const vCol = varying(vtxCol);

  const shells = new MeshStandardNodeMaterial({ side: DoubleSide, roughness: 0.82, metalness: 0.06 });
  shells.positionNode = evalBuildingVert(positionLocal, owner, cutVec, qkU, void0DomeU, void0ParamU, void1DomeU, void1ParamU);
  const facadeOut = evalFacadeColor(positionWorld, normalWorld, vCol, vOwner, vCut, skyZenU, envMetaU);
  shells.colorNode = facadeOut.rgb.mul(clouds.createShadowTransmittance(positionWorld));
  shells.roughnessNode = facadeOut.w;
  shells.metalnessNode = vOwner.w.greaterThan(4.5).select(0.82, vOwner.w.lessThan(0.5).select(0.32, 0.04));
  shells.emissiveNode = evalFacadeEmissive(positionWorld, normalWorld, vOwner, vCut, envMetaU, fireLightU);

  // ---- GPU Compute Subsystems ----
  const sparks = createNativeSparks(renderer, moteCapacity(lite));
  sparks.mesh.visible = false;
  scene.add(sparks.mesh);

  const vfx = createNativeVfx(ctx, lite);
  scene.add(...vfx.meshes);

  const world = createNativeWorldCompute(ctx, lite);
  scene.add(...world.meshes);

  // ---- Native HDR Post-Processing (thresholded HDR glow, bit-exact on LDR <= 1.35) ----
  const usePost = !lite;
  let postProcessing = null;
  let scenePass = null;
  if (usePost) {
    scenePass = pass(scene, ortho);
    const hdrTex = scenePass.getTextureNode('output');
    const depthTex = scenePass.getTextureNode('depth');
    const c = hdrTex.sample(viewportUV);
    const depthVal = depthTex.load(ivec2(screenCoordinate.xy)).r;
    const withAtmo = clouds.compose(c, depthVal, viewportUV);
    const tap = vec2(0.0022, 0.0022);
    const s0 = hdrTex.sample(viewportUV.add(vec2(tap.x, 0))).rgb;
    const s1 = hdrTex.sample(viewportUV.sub(vec2(tap.x, 0))).rgb;
    const s2 = hdrTex.sample(viewportUV.add(vec2(0, tap.y))).rgb;
    const s3 = hdrTex.sample(viewportUV.sub(vec2(0, tap.y))).rgb;
    const threshold = (rgb) => max(rgb.sub(vec3(1.35)), vec3(0.0));
    const glow = threshold(s0).add(threshold(s1)).add(threshold(s2)).add(threshold(s3)).mul(0.11);
    postProcessing = new PostProcessing(renderer);
    postProcessing.outputNode = vec4(withAtmo.rgb.add(glow), withAtmo.a);
  }

  // ---- Persistent Structural Damage Ledger Mirror ----
  const changed = new Set();
  function damage(record) {
    const fid = record?.fid;
    if (!Number.isInteger(fid) || fid < 0 || fid >= maxFeatures) return;
    const h = standingHeight(record);
    const j = fid * 4;
    cutsArr[j] = h === -Infinity ? -INTACT : h ?? INTACT;
    cutsArr[j + 1] = record.state ?? 0;
    cutsArr[j + 2] = Math.min(1, record.pressure ?? 0);
    cutsArr[j + 3] = record.seed ?? 0;
    cuts.value.addUpdateRange(j, 4);
    cuts.value.needsUpdate = true;
    changed.add(fid);
  }

  function restoreOwner(body) {
    const record = ctx.disaster?.worldDamage?.building?.(body.id);
    if (record) damage({ fid: body.fid, state: record.state, cutY: record.cutY, pressure: record.pressure, seed: record.seed });
  }

  // ---- Spatial Tile Streaming ----
  const blocks = new Map(), queue = [];
  let gridX, gridZ, indexed = ctx.FT?.length || 0;
  let buildings = 0, frames = 0, computeBatches = 0, activeSparks = 0, lastSplit = -1;
  let sparksHadActive = false;
  let cpuMsEMA = 0;
  const computeBatch = [];

  function release(block) {
    for (const mesh of block.meshes) {
      scene.remove(mesh);
      mesh.geometry.dispose();
    }
    buildings -= block.count;
    blocks.delete(block.key);
  }

  function stream() {
    const ftLen = ctx.FT?.length || 0;
    if (ftLen > maxFeatures) throw new Error('Native feature budget exceeded');
    const gx = Math.floor((ctx.CAM?.cur?.x ?? 0) / BLOCK_SIZE);
    const gz = Math.floor((ctx.CAM?.cur?.z ?? 0) / BLOCK_SIZE);
    let dirty = false;
    for (; indexed < ftLen; indexed++) {
      const f = ctx.FT[indexed];
      if (f?.kind !== 'b' && f?.kind !== 'm' && f?.kind !== 'hi') continue;
      const bb = f.rec?._bb;
      const x = bb ? (bb[0] + bb[2]) * 0.5 : f.c?.[0];
      const z = bb ? (bb[1] + bb[3]) * 0.5 : f.c?.[1];
      if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
      const b = blocks.get(`${Math.floor(x / BLOCK_SIZE)}:${Math.floor(z / BLOCK_SIZE)}`);
      if (b) dirty = b.dirty = true;
    }
    if (gx !== gridX || gz !== gridZ || dirty) {
      gridX = gx; gridZ = gz;
      for (const b of blocks.values()) {
        if (Math.abs(gx - b.x) > radius || Math.abs(gz - b.z) > radius) release(b);
      }
      queue.length = 0;
      for (let dz = -radius; dz <= radius; dz++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const x = gx + dx, z = gz + dz, key = `${x}:${z}`;
          const b = blocks.get(key);
          if (!b || b.dirty) queue.push({ x, z, key, dist: dx * dx + dz * dz });
        }
      }
      queue.sort((a, b) => b.dist - a.dist);
    }
    if (!queue.length) return;
    // Compile center tile immediately; up to 2 tiles per frame thereafter to avoid panning hitches.
    const budget = blocks.size === 0 ? 1 : 2;
    for (let k = 0; k < budget && queue.length; k++) {
      const block = queue.pop();
      const tile = buildNativeBlock(ctx, block.x, block.z, restoreOwner);
      const old = blocks.get(block.key);
      if (old) release(old);
      block.count = tile.count;
      buildings += tile.count;
      const gMesh = new Mesh(tile.ground, ground);
      gMesh.receiveShadow = true;
      block.meshes = [gMesh];
      if (tile.buildings.attributes.position.count > 0) {
        const bMesh = new Mesh(tile.buildings, shells);
        bMesh.receiveShadow = true;
        bMesh.castShadow = true;
        block.meshes.push(bMesh);
      } else {
        tile.buildings.dispose();
      }
      scene.add(...block.meshes);
      blocks.set(block.key, block);
    }
  }

  function syncGeophysics(vfxFrame) {
    const simTime = Number.isFinite(vfxFrame?.simTime) ? vfxFrame.simTime : (ctx.disaster?.time ?? 0);
    const craters = vfxFrame?.craters ?? ctx.disaster?.ledger?.craters ?? EMPTY;
    const cCount = Math.min(MAX_CRATERS, craters.length);
    craterCountU.value = cCount;
    for (let i = 0; i < MAX_CRATERS; i++) {
      if (i < cCount) {
        const c = craters[i];
        const r = Math.max(1, c.radius || 10);
        craterGeom[i].value.set(c.x, c.z, 1 / r, c.depth || r * 0.28);
        craterMeta[i].value.set(c.rim || r * 0.08, c.water ? 1 : 0, Math.max(0, simTime - (c.time || 0)), c.seed || i);
      } else {
        craterGeom[i].value.set(0, 0, 0, 0);
        craterMeta[i].value.set(0, 0, 0, 0);
      }
    }
    const cu = ctx.craterUniforms;
    if (cu?.uQk?.value) {
      const q = cu.uQk.value;
      qkU.value.set(q[0], q[1], q[2], q[3]);
    } else {
      qkU.value.w = 0;
    }
    if (cu?.uVoidCount?.value > 0 && cu.uVoidDome?.value && cu.uVoidParam?.value) {
      const vd = cu.uVoidDome.value, vp = cu.uVoidParam.value;
      void0DomeU.value.set(vd[0], vd[1], vd[2], vd[3]);
      void0ParamU.value.set(vp[0], vp[1], vp[2], vp[3]);
      if (cu.uVoidCount.value > 1 && MAX_VOID > 1) {
        void1DomeU.value.set(vd[4], vd[5], vd[6], vd[7]);
        void1ParamU.value.set(vp[4], vp[5], vp[6], vp[7]);
      } else {
        void1DomeU.value.w = 0;
      }
    } else {
      void0DomeU.value.w = 0;
      void1DomeU.value.w = 0;
    }
    const fl = ctx.GRADE?.uniforms?.uFireLights?.value?.[0];
    const fh = ctx.GRADE?.uniforms?.uFireHeat?.value?.[0] ?? 0;
    if (fl && fl.w > 0 && fh > 0.01) fireLightU.value.set(fl.x, fl.y, fl.z, fl.w * fh);
    else fireLightU.value.w = 0;
  }

  function present(motes, tick, split, vfxFrame) {
    if (lastSplit !== split) {
      canvas.style.clipPath = split >= 1 ? 'none' : `inset(0 0 0 ${(1 - split) * 100}%)`;
      lastSplit = split;
    }
    if (!split) return 0;
    const t0 = performance.now();
    const ref = ctx.renderer.domElement;
    const scale = Math.min(1, (lite ? 960 : 1920) / Math.max(1, ref.width, ref.height));
    const w = Math.max(1, Math.round(ref.width * scale));
    const h = Math.max(1, Math.round(ref.height * scale));
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);

    stream();
    const source = ctx.state.cam;
    const camera = source.isOrthographicCamera ? ortho : perspective;
    syncCamera(camera, source);

    const U = ctx.U;
    const cx = ctx.CAM?.cur?.x ?? 0, cz = ctx.CAM?.cur?.z ?? 0;
    sun.target.position.set(cx, 0, cz);
    sun.position.copy(U.uSunDir.value).normalize().multiplyScalar(2 * span).add(sun.target.position);
    sun.target.updateMatrixWorld(true);
    sun.updateMatrixWorld(true);
    sun.color.copy(U.uSunCol.value);
    sun.intensity = Math.PI;
    const night = U.uNight?.value ?? 0;
    const wet = U.uWet?.value ?? 0;
    const overcast = U.uOvercast?.value ?? 0;
    const time = U.uTime?.value ?? 0;
    envMetaU.value.set(night, wet, time, overcast);
    skyHorU.value.copy(U.uSkyHorCol.value);
    skyZenU.value.copy(U.uSkyZenCol?.value ?? U.uSkyHorCol.value);
    hemi.color.copy(U.uAmbCol.value);
    hemi.groundColor.copy(U.uAmbCol.value).multiplyScalar(0.85);
    hemi.intensity = Math.PI * 1.15;
    scene.background.copy(skyHorU.value);
    if (!source.isOrthographicCamera && U.uSkyZenCol?.value) {
      scene.background.lerp(skyZenU.value, 0.35);
    }

    syncGeophysics(vfxFrame);

    const ppm = (U.uPpm?.value ?? 1) * scale;
    const motesList = motes || EMPTY;
    activeSparks = sparks.sync(motesList, tick);
    sparks.mesh.visible = activeSparks > 0;
    if (activeSparks > 0) sparks.setView(tick, camera, ppm);

    vfx.sync(vfxFrame, motesList, camera, ppm, U, ctx.GRADE);
    world.sync(camera, U, vfxFrame?.simTime ?? ctx.disaster?.time ?? time);
    clouds.sync(camera, ctx, h);

    // Single-encoder unified compute graph submission for the whole frame.
    computeBatch.length = 0;
    if (activeSparks > 0) {
      sparksHadActive = true;
      computeBatch.push(sparks.nodes[0], sparks.nodes[1]);
    } else if (sparksHadActive) {
      sparksHadActive = false;
      computeBatch.push(sparks.nodes[0]);
    }
    vfx.appendCompute(computeBatch);
    world.appendCompute(computeBatch);

    // Advance Three r180's nodeFrame manually since createComputeRenderer stops the internal RAF loop.
    // Without this, NodeUpdateType.FRAME nodes (including PassNode in PostProcessing) freeze on frame 1.
    if (renderer._nodes?.nodeFrame) {
      if (renderer.info.autoReset) renderer.info.reset();
      renderer._nodes.nodeFrame.update();
      renderer.info.frame = renderer._nodes.nodeFrame.frameId;
    }

    let submissions = 0;
    if (computeBatch.length > 0) {
      renderer.compute(computeBatch);
      computeBatches++;
      submissions++;
    }

    if (postProcessing && scenePass) {
      scenePass.camera = camera;
      postProcessing.render();
    } else {
      renderer.render(scene, camera);
    }
    submissions++;

    if (!canvas.isConnected) ref.after(canvas);
    frames++;
    const dtCpu = performance.now() - t0;
    cpuMsEMA = frames === 1 ? dtCpu : cpuMsEMA * 0.9 + dtCpu * 0.1;
    return submissions;
  }

  function reset() {
    sparks.sync(EMPTY, 0);
    activeSparks = 0;
    vfx.reset();
    world.reset();
    for (const fid of changed) {
      const j = fid * 4;
      cutsArr[j] = INTACT;
      cutsArr[j + 1] = 0;
      cutsArr[j + 2] = 0;
      cutsArr[j + 3] = 0;
      cuts.value.addUpdateRange(j, 4);
    }
    if (changed.size) cuts.value.needsUpdate = true;
    changed.clear();
  }

  function emitDebris(burst) {
    world.emitDebris(burst);
  }

  async function readIndirectCounts() {
    const readOne = async (attr) => {
      const gpuBuf = renderer.backend.get(attr)?.buffer;
      if (!gpuBuf) return 0;
      const staging = device.createBuffer({ size: 20, usage: 0x0008 | 0x0001 }); // COPY_DST | MAP_READ
      const enc = device.createCommandEncoder();
      enc.copyBufferToBuffer(gpuBuf, 0, staging, 0, 20);
      device.queue.submit([enc.finish()]);
      await staging.mapAsync(1);
      const val = new Uint32Array(staging.getMappedRange())[1];
      staging.unmap();
      staging.destroy();
      return val;
    };
    return {
      trees: await readOne(world.indirectArgs.trees),
      debris: await readOne(world.indirectArgs.debris),
      vehicles: await readOne(world.indirectArgs.vehicles),
      citizens: await readOne(world.indirectArgs.citizens),
      alphaVfx: await readOne(vfx.indirectArgs),
    };
  }

  function dispose() {
    canvas.remove();
    for (const block of blocks.values()) release(block);
    sparks.dispose();
    vfx.dispose();
    world.dispose();
    shells.dispose();
    ground.dispose();
    envMap?.dispose();
    luMap?.dispose();
    sun.dispose();
    postProcessing?.dispose?.();
    renderer.dispose();
    canvas.getContext('webgpu')?.unconfigure();
  }

  const audit = () => ({
    frames,
    computeBatches,
    indirectDraws: (activeSparks > 0 ? 1 : 0) + (vfx.activeCount > 0 ? 1 : 0) +
      (world.treeCount > 0 ? 1 : 0) + (world.debrisCount > 0 ? 1 : 0) +
      (world.vehicleCount > 0 ? 1 : 0) + (world.citizenCount > 0 ? 1 : 0),
    buildings,
    tiles: blocks.size,
    queued: queue.length,
    trees: world.treeCount,
    vehicles: world.vehicleCount,
    citizens: world.citizenCount,
    activeSparks,
    activeAlphaVfx: vfx.activeCount,
    projectiles: vfx.projectileCount,
    activeDebris: world.debrisCount,
    craters: craterCountU.value,
    birthUpdates: sparks.updates,
    cuts: changed.size,
    split: lastSplit,
    exclusive: lastSplit >= 1,
    surface: Boolean(envMap),
    landUseBake: Boolean(luMap),
    postProcessing: Boolean(postProcessing),
    clouds: clouds.visibleClouds,
    cloudsActive: clouds.active,
    cpuMsEMA: +cpuMsEMA.toFixed(3),
  });

  // Pre-warm ground, shells, ShadowNode, and PostProcessing inside a validation scope so:
  // (1) Frame 1 already renders real shadows (no Frame-1 vs Frame-2 shadow pop), and
  // (2) any driver WGSL rejection fails cleanly during prepare() fallback.
  try {
    device.pushErrorScope('validation');
    const warmGeo = buildNativeBlock(
      {
        CFG: { mobileLite: true },
        FT: [{ kind: 'b', rec: { h: 2 } }],
        analyticalPicker: {
          buildingsInBox(_x0, _z0, _x1, _z1, _minY, cb) {
            cb({ id: '__warm', fid: 0, x0: 1, z0: 1, x1: 2, z1: 2, y0: 0, y1: 2, rings: [[[1, 1], [2, 1], [2, 2], [1, 2]]] });
          },
        },
        getGroundY: () => 0,
      },
      0,
      0,
      () => {}
    );
    const wGround = new Mesh(warmGeo.ground, ground);
    const wShell = new Mesh(warmGeo.buildings, shells);
    wGround.receiveShadow = true;
    wShell.castShadow = true;
    wShell.receiveShadow = true;
    scene.add(wGround, wShell);
    syncCamera(ortho, new OrthographicCamera(-8, 8, 8, -8, 1, 50));
    if (renderer._nodes?.nodeFrame) {
      renderer._nodes.nodeFrame.update();
      renderer.info.frame = renderer._nodes.nodeFrame.frameId;
    }
    if (postProcessing && scenePass) {
      scenePass.camera = ortho;
      postProcessing.render();
    } else {
      renderer.render(scene, ortho);
    }
    scene.remove(wGround, wShell);
    warmGeo.ground.dispose();
    warmGeo.buildings.dispose();
    const err = await device.popErrorScope();
    if (err) throw new Error(err.message);
  } catch (error) {
    dispose();
    throw error;
  }

  return { present, damage, emitDebris, reset, dispose, audit, readIndirectCounts };
}
