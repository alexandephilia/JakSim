import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { BoxGeometry, InstancedMesh, MeshStandardMaterial, Scene } from 'three';
import { createShaderWarmup } from '../src/engine/shader-warmup.js';

const webgl = { skip: !process.env.JAKSIM_DAMAGE_CHROME };

async function shaderPage(t) {
  const browser = await chromium.launch({ executablePath: process.env.JAKSIM_DAMAGE_CHROME });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route('**/*', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({ contentType: 'text/html', body:
      '<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>' });
    if (!/^\/(src\/engine\/shader-warmup|node_modules\/three\/build\/three\.(core|module))\.js$/.test(path)) return route.abort();
    return route.fulfill({ contentType: 'text/javascript', body: await readFile(new URL('..' + path, import.meta.url)) });
  });
  await page.goto('https://jaksim.invalid/');
  t.after(() => assert.deepEqual(errors, []));
  return page;
}

test('WebGL2 first draw reuses warmed programs for both slab-clipped and ordinary meshes', webgl, async t => {
  const page = await shaderPage(t);
  const result = await page.evaluate(async () => {
    const T = await import('three');
    const { compileBatch } = await import('/src/engine/shader-warmup.js');
    const renderer = new T.WebGLRenderer();
    renderer.localClippingEnabled = true;
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(), rt = new T.WebGLRenderTarget(8, 8);
    camera.position.z = 5;
    const meshes = [0, 4].map(count => new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial({
      clippingPlanes: Array.from({length:count}, () => new T.Plane(new T.Vector3(1,0,0), 0)),
    })));
    scene.add(...meshes, new T.DirectionalLight());
    await compileBatch(renderer, meshes, camera, scene, rt);
    const before = renderer.info.programs.length;
    const restored = renderer.autoClear && renderer.clippingPlanes.length === 0 && !renderer.getRenderTarget();
    renderer.setRenderTarget(rt);
    renderer.render(scene, camera);
    return { before, after: renderer.info.programs.length, calls: renderer.info.render.calls, restored };
  });
  assert.deepEqual(result, { before: 2, after: 2, calls: 2, restored: true });
});

test('first sun pass links no new programs for hidden foliage and shared clipped casters', webgl, async t => {
  const page = await shaderPage(t);
  const result = await page.evaluate(async () => {
    const T = await import('three');
    const { createShaderWarmup } = await import('/src/engine/shader-warmup.js');
    const renderer = new T.WebGLRenderer(), gl = renderer.getContext();
    renderer.localClippingEnabled = renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(), rt = new T.WebGLRenderTarget(8, 8);
    const sun = new T.DirectionalLight(), group = new T.Group();
    sun.castShadow = true;
    sun.shadow.mapSize.set(16, 16);
    scene.fog = new T.Fog(0xffffff, 1, 20);
    scene.add(group, sun, new T.HemisphereLight());
    camera.position.z = 5;
    const shared = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.BackSide });
    for (const count of [0, 4]) {
      const mesh = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial({
        clipShadows: true, clippingPlanes: Array.from({length: count}, () => new T.Plane(new T.Vector3(1,0,0), 0)),
      }));
      mesh.castShadow = true;
      mesh.customDepthMaterial = shared;
      group.add(mesh);
    }
    const tree = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial({
      side: T.DoubleSide, map: new T.DataTexture(new Uint8Array([255,255,255,255]), 1, 1), alphaTest: .5,
    }), 1);
    tree.setColorAt(0, new T.Color());
    tree.castShadow = tree.userData.isTreeLOD = true;
    tree.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
    tree.customDepthMaterial.customProgramCacheKey = () => 'test-foliage';
    group.add(tree);
    group.visible = false;
    const warm = createShaderWarmup({renderer, scene, state: {cam:camera, presentationReady:false}, CFG:{}, JIT:{}, renderPass:{rt}}, new Set());
    warm.enqueue();
    await warm.pump();
    const untouched = !group.visible && !tree.customDepthMaterial.map && shared.clippingPlanes === null;
    group.visible = true;
    renderer.setRenderTarget(rt);
    const link = gl.linkProgram, late = [];
    gl.linkProgram = function (p) { late.push(p); link.call(this, p); };
    renderer.render(scene, camera);
    const programs = renderer.info.programs;
    return { untouched, calls: renderer.info.render.calls, depth: programs.filter(p=>p.cacheKey.startsWith('depth,')).length,
      late: programs.filter(p=>late.includes(p.program)).map(p=>p.cacheKey) };
  });
  assert.deepEqual(result, { untouched:true, calls:3, depth:3, late:[] });
});

test('empty fleet pools warm once without touching their parent, visibility, or target', async () => {
  const scene = new Scene(), previous = {}, rt = {};
  const batches = [];
  const ctx = { scene, CFG: {}, state: {}, JIT: { stillF: 10 }, renderPass: {rt},
    renderer: {
      target: previous, getRenderTarget() { return this.target; }, setRenderTarget(t) { this.target = t; },
      async compileAsync(group, camera, lights) {
        assert.equal(lights, scene);
        assert.equal(this.target, rt);
        const items = [];
        group.traverse(o => { if (o.isMesh) items.push(o); });
        batches.push(items);
      }
    } };
  const pool = key => {
    const m = new InstancedMesh(new BoxGeometry(), new MeshStandardMaterial(), 1);
    m.material.customProgramCacheKey = () => key;
    m.count = 0;
    m.userData.dyn = true;
    m.visible = false;
    scene.add(m);
    return m;
  };
  const bus = pool('bus'), rail = pool('rail');
  pool('bus');
  const warm = createShaderWarmup(ctx, new Set());
  assert.equal(warm.enqueue(), 2);
  warm.pump();
  assert.equal(batches.length, 1);
  assert.deepEqual(batches[0], [bus, rail]);
  assert.equal(ctx.renderer.target, previous);
  assert.equal(bus.parent, scene);
  assert.equal(bus.visible, false);
  assert.equal(bus.count, 0);
  ctx.state.presentationReady = true;
  pool('transient');
  assert.equal(warm.enqueue(), 0);
});
