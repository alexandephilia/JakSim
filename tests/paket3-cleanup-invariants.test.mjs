import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = p => fs.readFileSync(p, 'utf8');

test('plaza-senayan-mark.js is detached from Stage-0 boot bundle (text-3d.js)', () => {
  const t3d = read('src/world/landmarks/text-3d.js');
  assert.doesNotMatch(t3d, /plaza-senayan-mark/, 'text-3d.js must not statically import South-region plaza-senayan-mark.js');
});

test('dead shTent9, dead gtao.blendMaterial shader, and hardcoded uClMaxHit>=3 floor are removed', () => {
  const ren = read('src/engine/renderer.js');
  const pip = read('src/post/pipeline.js');
  assert.doesNotMatch(ren, /float\s+shTent9\s*\(/, 'dead shTent9 must stay removed from GLSL_FRAG');
  assert.doesNotMatch(pip, /gtao\.blendMaterial\.fragmentShader\s*=/, 'dead gtao.blendMaterial shader override must stay removed');
  assert.match(pip, /int\s+maxDrawn\s*=\s*int\(clamp\(uClMaxHit,\s*1\.0,\s*6\.0\)\);/, 'uClMaxHit must honor CFG.cloudMaxPerPx=2');
});

test('banteng-wave1 archSolidPBR/archGlassPBR shaders stay synced with toolkit weather LUT & night gates', () => {
  const bw = read('src/world/landmarks/banteng-wave1.js');
  const gStart = bw.indexOf('const archGlassPBR =');
  const sStart = bw.indexOf('const archSolidPBR =');
  const sEnd = bw.indexOf('const w1Pool =', sStart);
  const gBody = bw.slice(gStart, sStart);
  const sBody = bw.slice(sStart, sEnd);
  assert.match(gBody, /sampleWeatherLUT\(vWPos\.xz\)/);
  assert.match(gBody, /if\s*\(uGlassP\.w > 0\.01 && \(uNight > 0\.01 \|\| uStormDark > 0\.05 \|\| _paneFade > 0\.02\)\)/);
  assert.match(sBody, /sampleWeatherLUT\(vWPos\.xz\)/);
  assert.match(sBody, /if\s*\(max\(uNight, uStormDark\) > 0\.01 && uArchP\.w > 0\.01\)/);
  assert.doesNotMatch(sBody, /const w1Champ = archSolidPBR\([^\n]*\.\.\.w1PO/, 'w1Champ must not carry legacy w1PO');
});

test('hot-loop GC churn guards (frame-loop _CAM_KEYS, fitShadow scratch arrays, O(1) _walkGrid)', () => {
  const fl = read('src/loop/frame-loop.js');
  const aq = read('src/loop/shadows-wind-aq.js');
  const ped = read('src/sim/trains-peds-life.js');
  assert.match(fl, /const _CAM_KEYS = \['x', 'z', 'lz', 'yaw'\]/);
  assert.doesNotMatch(fl, /for\s*\(const key of \['x', 'z', 'lz', 'yaw'\]\)/);
  assert.match(aq, /const _shCornerX = new Float64Array\(4\)/);
  assert.match(ped, /const _findNearestWalkSeg =/);
  assert.match(ped, /const _getCfdOuts =/);
});
