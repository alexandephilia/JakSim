import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('Ortho<->Persp camera switch keeps vehicles, trees, chunks, and mist continuously visible (Reverse-Z safe)', () => {
  const traffic = read('src/sim/traffic.js');
  const camHud = read('src/ui/camera-picking-hud.js');
  const trees = read('src/world/vegetation/trees-wind-bakes.js');
  const coldStore = read('src/world/geometry-cold-store.js');
  const renderer = read('src/engine/renderer.js');
  const loop = read('src/loop/frame-loop.js');

  // 1) Traffic inView in Perspective MUST measure distance from look-at target (VIEW.cx/cz), never VIEW.camX/camZ (60-100 km away during dolly-zoom!)
  const inViewBlock = traffic.slice(traffic.indexOf('const inView ='), traffic.indexOf('const inView =') + 650);
  assert.match(inViewBlock, /if\s*\(VIEW\.persp\)\s*\{[\s\S]*?x\s*-\s*VIEW\.cx[\s\S]*?z\s*-\s*VIEW\.cz/, 'inView() in Persp must cull radially around VIEW.cx/cz');
  assert.doesNotMatch(inViewBlock, /VIEW\.camX|VIEW\.camZ/, 'inView() must never measure radial distance from camera position during dolly-zoom');

  // 2) applyCamera must sync matrixWorld immediately and pad persp.near for full slab diagonal during dolly-zoom
  assert.match(camHud, /ortho\.updateMatrixWorld\(true\)/, 'applyCamera must sync ortho matrixWorld');
  assert.match(camHud, /persp\.updateMatrixWorld\(true\)/, 'applyCamera must sync persp matrixWorld');
  assert.match(camHud, /const pNearPad\s*=\s*Math\.max\(5800/, 'applyCamera must pad persp.near for full slab diagonal during dolly-zoom');

  // 3) Every frustum extraction must pass coordinateSystem + reversedDepth under WebGL2 Reverse-Z
  for (const [name, src] of [
    ['src/sim/traffic.js', traffic],
    ['src/world/vegetation/trees-wind-bakes.js', trees],
    ['src/world/geometry-cold-store.js', coldStore],
    ['src/loop/frame-loop.js', loop],
  ]) {
    const calls = [...src.matchAll(/\.setFromProjectionMatrix\(([^;]+)\);/g)];
    assert.ok(calls.length > 0, `${name} should contain setFromProjectionMatrix`);
    for (const m of calls) {
      assert.match(m[1], /reversedDepth/, `${name}: setFromProjectionMatrix(${m[1]}) must pass cam.reversedDepth`);
    }
  }

  // 4) Rain mist depth must never jump to raw cameraPosition distance during dolly-zoom
  assert.doesNotMatch(renderer, /distance\(cameraPosition,\s*vFogWorld\)/, 'fog_fragment rain mist must use continuous vFogDepth - uFogRef.x');
  assert.match(renderer, /float _dCam = max\(0\.0,\s*vFogDepth - uFogRef\.x\);/);
});

test('Perspective matches Ortho clean floating diorama style with strict outer-void atmosphere clipping', () => {
  const ground = read('src/world/ground.js');
  const pipeline = read('src/post/pipeline.js');
  const sky = read('src/atmosphere/sky-weather.js');

  // No outer horizon skirt or silhouette belt in ground.js (keeps clean floating diorama slab in both Ortho & Persp)
  assert.doesNotMatch(ground, /horizonRing|outerSilMesh|DIORAMA_EDGE/, 'ground.js must preserve the classic floating diorama slab in both Ortho and Perspective');

  // Strict diorama clip applies equally to Ortho AND Perspective in VolumetricPass (rayMat, compMat, fanMat) & cirrusMat
  assert.doesNotMatch(pipeline, /if \(uIsOrtho > 0\.5 && \(uRevZ > 0\.5 \? \(zRaw <= 0\.00004\)/, 'compMat must clip outer void in both Ortho and Perspective');
  assert.doesNotMatch(pipeline, /if \(isSkyV\(z\)\) return uIsOrtho > 0\.5 \? 0\.0 : 1\.0;/, 'fanMat sunMask must return 0.0 on outer void in both Ortho and Perspective');
  assert.doesNotMatch(pipeline, /if \(uIsOrtho > 0\.5 && isSkyV\(texture2D\(tDepth, vUv\)\.r\)\)/, 'fanMat main must skip outer void in both Ortho and Perspective');
  assert.match(pipeline, /if \(isSky\) \{ gl_FragColor = vec4\(0\.0\); return; \}/, 'cirrusMat must clip outer void pixels cleanly in both Ortho and Perspective');
  assert.match(pipeline, /slabFrame = smoothstep\(20\.0, 290\.0, min\(dEG\.x, dEG\.y\) \+ eNG\);/, 'cirrusMat must feather cirrus strictly inside diorama perimeter');
  assert.match(pipeline, /bool onDiorama = uRevZ > 0\.5 \? \(zHere > 0\.00005\)/, 'GRADE sun flare must not bleed onto outer diorama void at Pagi/Sore');
  assert.match(sky, /if \(uForPMREM > 0\.5 \|\| d\.y > -0\.02\)/, 'skyDome must keep downward diorama backdrop free of procedural skyline band');
});

test('Living 3-layer tropical atmosphere stays rich and consistent across Ortho, Perspective, Pagi, and Sore', () => {
  const pipeline = read('src/post/pipeline.js');
  const clouds = read('src/atmosphere/clouds-aviation-precip.js');
  const loop = read('src/loop/frame-loop.js');

  // Cirrus long-range Perspective continuity & boosted visibility
  assert.match(pipeline, /exp\(-max\(tVL - 4800\.0,\s*0\.0\) \/ 14000\.0\)/, 'cirrusMat must preserve cirrus over distant diorama blocks in Perspective');
  assert.match(pipeline, /mix\(mix\(0\.46,\s*0\.28,\s*midClearV\),\s*0\.26,\s*uNight\)/, 'cirrusMat must use balanced readable cirrus veil without midday whiteout');

  // Tropical cumulus scale pool, diorama edge evaporation, and morning/afternoon cirrus boost
  assert.match(clouds, /const scalePool = \[0\.52,\s*0\.48/, 'clouds-aviation-precip.js must use enlarged tropical cumulus scalePool');
  assert.match(loop, /MathUtils\.clamp\(\(scaleOver \?\? \(c\.scaleBase \|\| 0\.38\)\) \* todScale \* breathe,\s*0\.28,\s*0\.54\)/, 'frame-loop.js clearScale clamp must not crush enlarged cumulus clouds');
  assert.match(loop, /const eMin = Math\.max\(85,\s*c\.effR \* 0\.45\);/, 'frame-loop.js must evaporate cumulus smoothly before crossing diorama edge');
  assert.match(loop, /const mornRise = THREE\.MathUtils\.smoothstep\(hV,\s*5\.8,\s*7\.0\)/, 'frame-loop.js must boost morning and afternoon cirrus warmth');
  assert.match(loop, /cloudU\.uOpacity\.value = THREE\.MathUtils\.lerp\(/, 'frame-loop.js must keep cumulus visible deeper into Perspective zoom');
  assert.match(loop, /const cirZoomK = THREE\.MathUtils\.lerp\(/, 'frame-loop.js must keep cirrus visible deeper into Perspective zoom');
});

test('Cumulus and cirrostratus preserve high-resolution RT scales, full raymarch steps, and smooth 5-tap tent upsampling', () => {
  const cap = read('src/core/capabilities.js');
  const pipeline = read('src/post/pipeline.js');
  const aq = read('src/loop/shadows-wind-aq.js');

  assert.match(cap, /cloudScale:.*T4\(0\.42,\s*0\.46,\s*0\.50,\s*0\.54\)/, 'Desktop cloudScale must remain balanced (0.42..0.54x, never crushed below 0.38x)');
  assert.match(cap, /cirrusScale:.*T4\(0\.45,\s*0\.50,\s*0\.54,\s*0\.58\)/, 'Desktop cirrusScale must stay crisp without 1.0x native-res waste (0.45..0.58x)');
  assert.match(cap, /cloudSteps:.*T4\(22,\s*26,\s*28,\s*30\)/, 'Desktop cloudSteps must keep 22..30 volumetric raymarch steps');
  assert.match(pipeline, /bakeCloudNoise3D\(renderer,\s*CFG\.mobileLite \? 32 : 96\)/, 'Desktop 3D cloud noise must stay at 96^3');
  assert.doesNotMatch(pipeline, /Math\.min\(CFG\.cloudScale[^)]*0\.38\)/, 'CloudOverlayPass must not hard-clamp cloudScale to 0.38');
  assert.doesNotMatch(pipeline, /Math\.min\(CFG\.cloudSteps \|\| 24,\s*aqHi \? 18 : 24\)/, 'CloudOverlayPass must not chop desktop raymarch steps to 18..24');
  assert.match(pipeline, /vec4 sampleCloudSmooth\(sampler2D tex, vec2 uv, vec2 texel\)/, 'blitMat and GRADE must smooth cumulus RT with 5-tap tent upsampling');
  assert.match(pipeline, /sampleCloudSmooth\(tFuseCloud,/, 'GRADE dry-frame fusion must use sampleCloudSmooth');
  assert.match(aq, /CFG\.cirrusLayers = \(CFG\.mobileLite && l >= 2\) \? 1 : AQ\.base\.cirrusLayers;/, 'AQ must keep both cirrostratus layers active on desktop');
});
