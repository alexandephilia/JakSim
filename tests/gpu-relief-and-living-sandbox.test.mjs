import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  PORTAL_KIND,
  PORTAL_SOURCE,
  computeBuildingFrontPortal,
  hydrateCitywideBuildingPortals,
} from '../src/world/arch/parcel-portals.js';
import { createWorldSimRegistry } from '../src/world/arch/world-sim-registry.js';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function pointInPoly(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1];
    const xj = ring[j][0], zj = ring[j][1];
    const hit = ((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-12) + xi);
    if (hit) inside = !inside;
  }
  return inside;
}

test('computeBuildingFrontPortal guarantees outward normals for BOTH CW and CCW rings and honors canonical frontEdge', () => {
  const cwRect = [[0, 0], [30, 0], [30, 12], [0, 12]];
  const ccwRect = cwRect.slice().reverse();

  // Without canonical metadata: falls back to longest edge (length 30) and strictly faces outside!
  for (const [label, ring] of [['CW', cwRect], ['CCW', ccwRect]]) {
    const res = computeBuildingFrontPortal(ring, null, { typ: 'ruko', heightM: 12, baseY: 0.3 });
    assert.ok(res?.primary, `${label} must emit primary portal`);
    assert.equal(res.primary.source, PORTAL_SOURCE.FALLBACK_LONGEST_EDGE);
    assert.equal(res.primary.kind, PORTAL_KIND.RETAIL);
    assert.equal(pointInPoly(res.primary.outX, res.primary.outZ, ring), false, `${label} out point must be strictly OUTSIDE footprint`);
  }

  // With canonical frontEdge pointing at a shorter side edge (length 12) + corner secondary edge:
  const prCw = { frontEdge: 1, secondEdge: 0, frontClearM: 4.0, secondClearM: 3.0, frontConfidence: 0.92, isCorner: true, civicKind: 0 };
  const resCw = computeBuildingFrontPortal(cwRect, prCw, { typ: 'mall', heightM: 32, baseY: 0.24 });
  assert.equal(resCw.primary.source, PORTAL_SOURCE.CANONICAL_FRONT_EDGE);
  assert.equal(resCw.primary.kind, PORTAL_KIND.MALL_LOBBY);
  assert.equal(resCw.primary.edgeIdx, 1);
  assert.ok(resCw.primary.outX > 30.5, `CW edge 1 (east wall x=30) must step east, got outX=${resCw.primary.outX}`);
  assert.equal(pointInPoly(resCw.primary.outX, resCw.primary.outZ, cwRect), false);
  assert.ok(resCw.secondary, 'large corner mall must emit secondary corner portal');
  assert.equal(resCw.secondary.source, PORTAL_SOURCE.SECONDARY_CORNER);
  assert.equal(pointInPoly(resCw.secondary.outX, resCw.secondary.outZ, cwRect), false);

  // Reverse winding: ccwRect = [[0,12],[30,12],[30,0],[0,0]], so east wall [30,12]->[30,0] is edge 1 and north wall is edge 2.
  const prCcw = { ...prCw, frontEdge: 1, secondEdge: 2 };
  const resCcw = computeBuildingFrontPortal(ccwRect, prCcw, { typ: 'mall', heightM: 32, baseY: 0.24 });
  assert.ok(resCcw.primary.outX > 30.5, `CCW east wall must also step east, got outX=${resCcw.primary.outX}`);
  assert.equal(pointInPoly(resCcw.primary.outX, resCcw.primary.outZ, ccwRect), false);
});

test('hydrateCitywideBuildingPortals populates compact typed worldSimRegistry store with O(1) fid and 64m spatial lookup', () => {
  const reg = createWorldSimRegistry();
  const bid = new Map([['w1', 10], ['w2', 11], ['w3', 12]]);
  const ctx = { worldSimRegistry: reg, BID: bid, getGroundY: () => 0.24, CAM: { cur: { x: 15, z: 6 } } };
  const list = [
    { r: { id: 'w1', h: 42 }, ring: [[0, 0], [30, 0], [30, 20], [0, 20]], typ: 'kantor', mh: 0.24 },
    { r: { id: 'w2', h: 8 }, ring: [[100, 0], [112, 0], [112, 10], [100, 10]], typ: 'ruko', mh: 0.24 },
    { r: { id: 'w3', h: 5 }, ring: [[200, 0], [210, 0], [210, 10], [200, 10]], typ: 'kanopi', mh: 0.24 },
  ];
  const prMap = {
    w1: { frontEdge: 0, secondEdge: 1, frontClearM: 3.6, frontConfidence: 0.9, isCorner: true, civicKind: 0 },
  };
  const parcelStore = { readInto: (id, out) => (prMap[id] ? Object.assign(out, prMap[id]) : null) };
  const sum = hydrateCitywideBuildingPortals(ctx, list, parcelStore);
  assert.equal(sum.canonical, 1);
  assert.equal(sum.fallback, 1);
  assert.equal(sum.secondary, 1);
  assert.equal(sum.count, 3, 'kanopi skipped; w1 gets primary + secondary corner, w2 gets fallback primary');
  assert.equal(reg.getStats().buildingPortals, 3);
  assert.equal(reg.getBuildingPortal(10).kind, PORTAL_KIND.OFFICE_LOBBY);
  assert.equal(ctx.getBuildingEntrance('w2').kind, PORTAL_KIND.RETAIL);
  assert.equal(ctx.getBuildingEntrance('w3'), null);
  const near = reg.queryBuildingPortalsNear(15, 0, 25, []);
  assert.ok(near.length >= 1, 'spatial grid must locate w1 portal near (15,0)');
  const far = reg.queryBuildingPortalsNear(500, 500, 20, []);
  assert.equal(far.length, 0);
});

test('Opsi A GPU relief contracts: ground dry-weather fast path, volPass clear-sky bypass, shadow coalescing, and transit-decor culling', () => {
  const gnd = read('src/world/ground.js');
  assert.match(gnd, /\) > 0\.024\)/);
  assert.match(gnd, /vec4 _wlG0 = \(uRainOn >= 0\.005 \|\| uWet >= 0\.005 \|\| uOvercast >= 0\.02\) \? sampleWeatherLUT\(vWPos\.xz\) : vec4\(0\.0\);/);
  assert.match(gnd, /if \(wetMask > 0\.01 && \(_todAmt > 0\.02/);
  assert.match(gnd, /float _pjuStreakZ = smoothstep\(0\.32, 0\.95, uZoom\);/);
  assert.match(gnd, /for \(int i = 0; i < 4; i\+\+\)/);
  assert.doesNotMatch(gnd, /vec4 _wlG = \(uRainOn/);

  const fl = read('src/loop/frame-loop.js');
  assert.match(fl, /const clearHighSun = THREE\.MathUtils\.smoothstep\(sunY, 0\.48, 0\.72\)/);
  const pipe = read('src/post/pipeline.js');
  assert.match(pipe, /const idlePeriod = \(ctx\.AQ\?\.lvl \|\| 0\) >= 2 \? 4 : 3;/);

  const sh = read('src/loop/shadows-wind-aq.js');
  assert.match(sh, /if \(!SH\.needStatic && _shElapsed < 400\) return;/);

  const td = read('src/world/streetscape/transit-decor.js');
  assert.match(td, /new THREE\.SphereGeometry\(0\.24, 6, 4\)/);
  assert.match(td, /unit: 'parkLamp'/);
  assert.match(td, /ConeGeometry\(0\.055, 0\.2, 4\)/);
  assert.match(td, /SphereGeometry\(0\.075, 6, 4\)/);
  assert.match(td, /put\(M\.green, greenM, false, 1\.15\)/);
  assert.match(td, /mk\(F\.gold, goldM, false, 1\.65\); mk\(F\.lamp, lampLM, false, 1\.65\);/);
});

test('Opsi B living facades: ruko rolling doors, decor lights, and jktBrandSign couple to uBldgOccTex in vertex shader (0 extra fragment samplers)', () => {
  const bm = read('src/world/buildings/building-mat.js');
  assert.match(bm, /_rukoCloseProb = mix\(0\.92, mix\(0\.42, 0\.06, smoothstep\(0\.08, 0\.65, _rBusy\)\), _rAlive\);/);
  assert.match(bm, /float _decLiveK = uBldgOccOn > 0\.5/);

  const fm = read('src/world/buildings/facade-modules.js');
  assert.match(fm, /attribute vec2 aBrandCell; attribute float aBrandFid;/);
  assert.match(fm, /texelFetch\(uBldgOccTex, ivec2\(_bfid & 511, _bfid >> 9\), 0\)/);
  assert.match(fm, /float _brAb = floor\(clamp\(vBrandOcc\.a, 0\.0, 1\.0\) \* 255\.0 \+ 0\.5\);/);
  assert.match(fm, /float _brAlive = _brAb < 0\.5 \? 0\.0 : \(_brAb >= 64\.5 \? 1\.0 : 0\.28\);/);
  assert.match(fm, /float _brLive = _brAb < 254\.5 \? _brAlive \* mix\(0\.55, 1\.28, clamp\(vBrandOcc\.b, 0\.0, 1\.0\)\) : 1\.0;/);
  assert.doesNotMatch(fm, /jktBrandSign[\s\S]*fragmentShader[\s\S]*sampler2D uBldgOccTex/);
  assert.match(fm, /hydrateCitywideBuildingPortals\(ctx, LIST, parcelStore\)/);

  const ps = read('src/world/buildings/place-streamer.js');
  assert.match(ps, /this\.brandFids = new Int32Array\(16\)/);
  assert.match(ps, /bGeo\.setAttribute\('aBrandFid', bFidAttr\)/);
});

test('GLSL declaration lock: building-mat fragment declares uBldgOccOn and jktBrandSign keeps uBldgOcc vertex-only', () => {
  const bm = read('src/world/buildings/building-mat.js');
  const fragBlock = bm.slice(bm.indexOf('sh.fragmentShader = rep(sh.fragmentShader, \'#include <common>\''));
  assert.ok(fragBlock.length > 0, 'building-mat.js fragment #include <common> block must exist');
  const fragCommon = fragBlock.slice(0, fragBlock.indexOf('`);'));
  if (/uBldgOccOn/.test(fragBlock)) {
    assert.match(fragCommon, /\buniform\s+float\s+uBldgOccOn\s*;/, 'building-mat.js fragmentShader must declare uniform float uBldgOccOn');
  }

  const fm = read('src/world/buildings/facade-modules.js');
  const jktStart = fm.indexOf("'jktBrandSign'");
  assert.ok(jktStart > 0, 'jktBrandSign block must exist');
  const jktBlock = fm.slice(jktStart, fm.indexOf('\n    });', jktStart));
  const jktFragStart = jktBlock.indexOf("sh.fragmentShader = rep(sh.fragmentShader, '#include <common>'");
  assert.ok(jktFragStart > 0, 'jktBrandSign fragment #include <common> block must exist');
  const jktVert = jktBlock.slice(0, jktFragStart);
  const jktFrag = jktBlock.slice(jktFragStart);
  assert.match(jktVert, /(?:\\n|\s)flat\s+varying\s+vec4\s+vBrandOcc\s*;/);
  assert.match(jktFrag, /(?:\\n|\s)flat\s+varying\s+vec4\s+vBrandOcc\s*;/);
  assert.doesNotMatch(jktFrag, /\buBldgOcc(On|Tex)\b/, 'jktBrandSign fragmentShader must not reference vertex-only uBldgOcc uniforms');
});

test('WebGL2 ?debugShader compile gate: bld, gnd0, gnd1, gndLite compile with 0 errors and render pixels', {
  skip: !process.env.JAKSIM_DAMAGE_CHROME,
}, async t => {
  const { readFile } = await import('node:fs/promises');
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ executablePath: process.env.JAKSIM_DAMAGE_CHROME });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 64, height: 64 } });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  await page.route('**/*', async route => {
    const reqPath = new URL(route.request().url()).pathname;
    if (reqPath === '/') {
      return route.fulfill({
        contentType: 'text/html',
        body: '<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><canvas id="gl"></canvas>',
      });
    }
    if (!/^\/(src|node_modules\/three\/(build|examples\/jsm))\/.*\.js$/.test(reqPath)) return route.abort();
    return route.fulfill({ contentType: 'text/javascript', body: await readFile(new URL('..' + reqPath, import.meta.url)) });
  });
  await page.goto('https://jaksim.invalid/?debugShader');
  const result = await page.evaluate(async () => {
    const THREE = await import('three');
    const { initRenderer } = await import('/src/engine/renderer.js');
    const { initMath } = await import('/src/core/math.js');
    const { initGround } = await import('/src/world/ground.js');
    const { initBuildingMat } = await import('/src/world/buildings/building-mat.js');
    const { createResourceRegistry } = await import('/src/core/resource-registry.js');
    const ctx = {
      $: s => document.querySelector(s),
      state: {},
      GPU: {},
      resources: createResourceRegistry(),
      SX0: -256, SZ0: -256, SX1: 256, SZ1: 256, SW: 512, SD: 512,
      REC: { r: [], a: [], w: [], b: [] },
      Qd: 1, loaderSet() {}, tick0() {},
      CFG: { dpr: 1, wind: [0, 0, 0], shadow: 1024, mobileLite: false, mobileShader: false },
    };
    initMath(ctx);
    initRenderer(ctx);
    initBuildingMat(ctx);
    await initGround(ctx);

    const { renderer, scene, U } = ctx;
    const base = scene.children.find(m => m.material?.userData?.patchKey === 'gnd0' && m.userData.noCold);
    const attrs = Object.keys(base.geometry.attributes).sort();
    scene.clear();
    const sun = new THREE.DirectionalLight(0xffffff, 2.0);
    sun.position.set(30, 60, 20);
    scene.add(sun, new THREE.AmbientLight(0xffffff, 0.7));
    U.uZoom.value = 6.5;

    const N = 32;
    const target = new THREE.WebGLRenderTarget(N, N);
    const raw = new Uint8Array(N * N * 4);
    renderer.setRenderTarget(target);
    renderer.setClearColor(0, 0);

    function countOpaque(mesh, cam) {
      scene.add(mesh);
      renderer.clear();
      renderer.render(scene, cam);
      scene.remove(mesh);
      renderer.readRenderTargetPixels(target, 0, 0, N, N, raw);
      let n = 0;
      for (let i = 3; i < raw.length; i += 4) if (raw[i] > 0) n++;
      return n;
    }

    const pos = [-12, 0, 0, 12, 0, 0, 12, 24, 0, -12, 0, 0, 12, 24, 0, -12, 24, 0];
    const uv = [0, 0, 24, 0, 24, 24, 0, 0, 24, 24, 0, 24];
    const bGeo = new THREE.BufferGeometry();
    const fill = (v, k) => new THREE.BufferAttribute(new Float32Array(Array.from({ length: 6 }, () => v).flat()), k);
    bGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    bGeo.setAttribute('normal', fill([0, 0, 1], 3));
    bGeo.setAttribute('aUvW', new THREE.BufferAttribute(new Float32Array(uv), 2));
    bGeo.setAttribute('aTan', fill([1, 0, 0], 3));
    bGeo.setAttribute('aInfo', fill([11.3, 7.0, 0, 24], 4));
    bGeo.setAttribute('aFloor', fill([3.4], 1));
    bGeo.setAttribute('aMeta', fill([1, 0, -1, 0], 4));
    const bMesh = new THREE.Mesh(bGeo, ctx.buildingMat());
    const frontCam = new THREE.OrthographicCamera(-16, 16, 26, -2, 1, 100);
    frontCam.position.set(0, 12, 40);
    frontCam.lookAt(0, 12, 0);

    U.uHour.value = 13.5; U.uNight.value = 0; U.uBldgOccOn.value = 0;
    const bldDay = countOpaque(bMesh, frontCam);
    U.uHour.value = 20.5; U.uNight.value = 1; U.uBldgOccOn.value = 1;
    const bldNightOcc = countOpaque(bMesh, frontCam);
    bGeo.dispose();

    const gGeo = ctx.groundAttrs(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), -1);
    const topCam = new THREE.OrthographicCamera(-20, 20, 20, -20, 1, 100);
    topCam.position.set(0, 50, 0);
    topCam.up.set(0, 0, -1);
    topCam.lookAt(0, 0, 0);
    U.uHour.value = 13.5; U.uNight.value = 0;
    const gnd = {};
    const compact = new THREE.Mesh(new THREE.PlaneGeometry(80,80).rotateX(-Math.PI / 2), base.material);
    let mismatches = 0;
    for (const night of [0, 1]) {
      U.uHour.value = night ? 21 : 13.5;
      U.uNight.value = night;
      const original = new THREE.Mesh(gGeo, ctx.groundMat(0));
      countOpaque(original, topCam);
      const reference = raw.slice();
      countOpaque(compact, topCam);
      for (let i = 0; i < raw.length; i++) mismatches += raw[i] !== reference[i];
      original.material.dispose();
    }
    compact.geometry.dispose();
    U.uHour.value = 13.5; U.uNight.value = 0;
    for (const k of [0, 1, 4]) {
      const gm = new THREE.Mesh(gGeo, ctx.groundMat(k));
      gnd['gnd' + k] = countOpaque(gm, topCam);
      gm.material.dispose();
    }
    gGeo.dispose();
    target.dispose();
    return { bldDay, bldNightOcc, attrs, mismatches, ...gnd };
  });
  assert.deepEqual(errors, [], `WebGL2 shader compile errors: ${errors.join('\n')}`);
  assert.ok(result.bldDay > 0, `expected bldDay pixels > 0, got ${result.bldDay}`);
  assert.deepEqual(result.attrs, ['normal', 'position']);
  assert.equal(result.mismatches, 0);
  assert.ok(result.bldNightOcc > 0, `expected bldNightOcc pixels > 0, got ${result.bldNightOcc}`);
  assert.ok(result.gnd0 > 0 && result.gnd1 > 0 && result.gnd4 > 0, `expected ground pixels > 0, got ${JSON.stringify(result)}`);
});
