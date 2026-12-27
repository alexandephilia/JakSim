import { BackSide, DoubleSide, FrontSide, Group, MeshDepthMaterial, RGBADepthPacking, Scene } from 'three';

const empty = new Scene();
const sides = [BackSide, FrontSide, DoubleSide];
export const shadowSideFor = m => m?.shadowSide ?? sides[m?.side] ?? BackSide;

export function shaderVariant(o, m) {
  const ga = o.geometry?.attributes;
  if (!ga || !m) return '';
  return [m.type, m.customProgramCacheKey?.(), m.side, +!!m.transparent, +!!m.vertexColors, ga.color?.itemSize || 0,
    +!!ga.uv, +!!ga.tangent, +!!m.map, +!!m.normalMap, +!!m.emissiveMap, +!!m.roughnessMap, +!!m.metalnessMap,
    +!!m.alphaMap, +!!m.aoMap, +!!m.envMap, +(m.alphaTest > 0), +!!m.flatShading, +!!m.fog, +!!m.wireframe,
    +!!o.isInstancedMesh, +!!(o.isInstancedMesh && o.instanceColor), +!!o.receiveShadow,
    m.clippingPlanes?.length || 0, +!!m.clipIntersection, m.defines ? JSON.stringify(m.defines) : '',
    m.isShaderMaterial ? m.vertexShader : '', m.isShaderMaterial ? m.fragmentShader : ''].join('|');
}

// r180 compile() reads the last draw's clipping state, unlike render(), which
// projects the local planes per material. Prime that count with an empty pass.
function primeClipping(renderer, camera, planes) {
  renderer.setRenderTarget(null);
  renderer.autoClear = false;
  renderer.clippingPlanes = planes;
  renderer.render(empty, camera);
}

export function compileBatch(renderer, objects, camera, scene, target) {
  const groups = new Map();
  for (const o of objects) {
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    const planes = renderer.localClippingEnabled && m?.clippingPlanes;
    const count = planes?.length || 0;
    if (!groups.has(count)) groups.set(count, { planes, batch: new Group() });
    groups.get(count).batch.children.push(o);
  }
  const previous = renderer.getRenderTarget();
  const { clippingPlanes, autoClear } = renderer;
  const pending = [];
  try {
    for (const { planes, batch } of groups.values()) {
      if (renderer.localClippingEnabled) primeClipping(renderer, camera, planes?.length ? clippingPlanes.concat(planes) : clippingPlanes);
      renderer.setRenderTarget(target);
      pending.push(renderer.compileAsync(batch, camera, scene));
    }
    return Promise.all(pending);
  } finally {
    renderer.clippingPlanes = clippingPlanes;
    renderer.autoClear = autoClear;
    renderer.setRenderTarget(previous);
  }
}

export function createShaderWarmup(ctx, compiled) {
  const { renderer, scene, CFG, JIT } = ctx;
  const queued = new Map();
  const sunScene = new Scene();
  const scope = ctx.resources?.createScope('shadow-warmup');
  let inFlight = 0;

  // WebGLShadowMap draws with no scene fog, copying the colour material's
  // map, clipping and winding onto a depth material shared across casters.
  function queueShadow(o, m) {
    const src = ctx.shadowRegistry?.staticDepthFor(o) ?? o.customDepthMaterial;
    if (src && !src.isMeshDepthMaterial) return;
    const side = shadowSideFor(m), planes = m.clipShadows ? m.clippingPlanes : null;
    const key = ['sun', src?.customProgramCacheKey(), src?.depthPacking, side, m.map?.channel, m.alphaMap?.channel,
      m.alphaTest > 0 || m.alphaToCoverage, planes?.length || 0, !!m.clipIntersection,
      !!o.isInstancedMesh, !!o.instanceColor].join('|');
    if (compiled.has(key) || queued.has(key)) return;
    const depth = new MeshDepthMaterial({
      depthPacking: src?.depthPacking ?? RGBADepthPacking, side, map: m.map, alphaMap: m.alphaMap,
      alphaTest: m.alphaToCoverage ? 0.5 : m.alphaTest, clippingPlanes: planes, clipIntersection: m.clipIntersection,
    });
    if (src) {
      depth.defines = src.defines;
      depth.onBeforeCompile = src.onBeforeCompile;
      depth.customProgramCacheKey = src.customProgramCacheKey;
    }
    scope?.trackMaterial(depth);
    // Compile only this leaf, without reparenting or uploading geometry.
    const proxy = Object.create(o);
    proxy.children = [];
    proxy.material = depth;
    queued.set(key, proxy);
  }

  function visit(o) {
    if (!o || o.name === 'ArchGeoAuditOverlay' || o.name === 'celWorldRoot' || o.name === 'worldBRoot'
        || o.name.startsWith('disaster')) return;
    // Stage-1 fleet and pedestrian pools are persistent even at count zero.
    // Runtime debris can dispose a material while Three is polling its program.
    if (o.userData.dyn && ctx.state.presentationReady) return;
    if ((o.isMesh || o.isPoints || o.isLine) && o.material && o.geometry) {
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!ctx.state.presentationReady && renderer.shadowMap?.enabled && (o.castShadow || o.userData._canCast) && o.isMesh &&
            !o.userData.dyn && !o.isSkinnedMesh && !o.isBatchedMesh && !m.displacementMap) queueShadow(o, m);
        const key = shaderVariant(o, m);
        if (key && !compiled.has(key) && !queued.has(key)) queued.set(key, o);
      }
    }
    for (const child of o.children) visit(child);
  }

  function enqueue(roots) {
    if (!renderer.compileAsync) return 0;
    const before = queued.size;
    if (!ctx.state.presentationReady) {
      sunScene.children.length = 0;
      for (const o of scene.children) if (o.isLight) sunScene.children.push(o);
    }
    if (!roots) visit(scene);
    else for (const root of roots) if (root.parent === scene) visit(root);
    return queued.size - before;
  }

  function pump(workMs = 0) {
    const cap = ctx.state.presentationReady ? 2 : CFG.mobileLite ? 4 : 8;
    if (!queued.size || inFlight >= cap || ctx.state.contextLost) return;
    const moving = ctx.state.presentationReady && (JIT.stillF || 0) < 4;
    if (moving && (workMs > 6.5 || (ctx.state.frame & 1))) return;
    const limit = moving || (CFG.mobileLite && ctx.state.presentationReady) ? 1 : cap - inFlight;
    const batch = [], shadows = [], keys = [];
    for (const [key, o] of queued) {
      queued.delete(key);
      if (compiled.has(key) || !o.parent || !o.geometry || !o.material) continue;
      keys.push(key);
      if (key.startsWith('sun|')) shadows.push(o);
      else if (!batch.includes(o)) batch.push(o);
      if (batch.length + shadows.length === limit) break;
    }
    const count = batch.length + shadows.length;
    if (!count) return;
    const rt = ctx.renderPass?.rt || null;
    const pending = Promise.all([compileBatch(renderer, batch, ctx.state.cam, scene, rt),
      compileBatch(renderer, shadows, ctx.state.cam, sunScene, rt)]);
    inFlight += count;
    for (const key of keys) compiled.add(key);
    return pending.catch(() => {
      for (const key of keys) compiled.delete(key);
    }).finally(() => { inFlight -= count; });
  }

  return { enqueue, pump };
}
