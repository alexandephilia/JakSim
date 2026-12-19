import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(p, 'utf8');

test('1. SANE redundant full-res pass eliminated and IEEE NaN guard fused into sscsPass, KawaseBloomPass, and GRADE', () => {
  const pip = read('src/post/pipeline.js');
  assert.doesNotMatch(pip, /composer\.addPass\(SANE\)/, 'SANE pass must never be added to EffectComposer');
  assert.match(pip, /const SANE = \{ enabled: false, setSize\(\) \{\} \};/, 'SANE must stay a zero-pass no-op stub');
  assert.doesNotMatch(pip, /SANE\.enabled\s*=\s*!JIT\.on/, 'VolumetricPass must not re-enable SANE');
  assert.match(pip, /uvec3 _cb = floatBitsToUint\(col\) & 0x7f800000u;/, 'sscsPass must sanitize IEEE NaN/Inf');
  assert.match(pip, /uvec3 _rb = floatBitsToUint\(raw\) & 0x7f800000u;/, 'KawaseBloomPass.preMat must sanitize IEEE NaN/Inf');
  assert.match(pip, /bool _badF\(float x\)/, 'GRADE must keep IEEE NaN/Inf guard');
});

test('2. capabilities.js locks FPS-balanced MSAA, DPR, shadows, bokeh, clouds, grass, and fleet caps', () => {
  const cap = read('src/core/capabilities.js');
  assert.match(cap, /const msaaWant = mobileUltra \? 0 : 2;/);
  assert.match(cap, /const deskDprCap = T4\(0\.90, 0\.95, 1\.00, 1\.00\);/);
  assert.match(cap, /bokehMode: mobileUltra \? 'off' : \(mobileLite \? 'lite' : 'full'\),/);
  assert.match(cap, /shadow:.*T4\(1024, 1536, 2048, 3072\)/);
  assert.match(cap, /dynShadow:.*T4\(512, 512, 512, 768\)/);
  assert.match(cap, /cloudScale:.*T4\(0\.42, 0\.46, 0\.50, 0\.54\)/);
  assert.match(cap, /cirrusScale:.*T4\(0\.45, 0\.50, 0\.54, 0\.58\)/);
  assert.match(cap, /cloudSteps:.*T4\(22, 26, 28, 30\)/);
  assert.match(cap, /grass:.*T4\(2400, 4500, 6500, 8500\)/);

  // Sum Tier-3 desktop fleet caps and verify <= 6,000 total vehicles
  const vehSection = cap.slice(cap.indexOf('} : {'), cap.indexOf('peds:'));
  const t3Vals = [...vehSection.matchAll(/T4\(\d+,\s*\d+,\s*\d+,\s*(\d+)\)/g)].map(m => Number(m[1]));
  assert.equal(t3Vals.length, 10, 'Expected 10 desktop vehicle class T4 caps');
  const t3Sum = t3Vals.reduce((a, b) => a + b, 0);
  assert.ok(t3Sum <= 6000, `Desktop Tier-3 total vehicle cap too high: ${t3Sum}`);
  assert.ok(t3Sum >= 4000, `Desktop Tier-3 total vehicle cap too sparse: ${t3Sum}`);
});

test('3. frame-loop.js drops dead imports/calls, gates midday volPass/clouds/World-B, and caches FPS/SV DOM nodes', () => {
  const fl = read('src/loop/frame-loop.js');
  assert.doesNotMatch(fl, /citizen-journey\.js/, 'Dead citizen-journey.js static import must be removed');
  assert.doesNotMatch(fl, /stepSpbuSim|stepStationCommuters/, 'Dead legacy SPBU and station commuter calls must be removed');
  assert.match(fl, /const _fpsEl = \$\('#fps'\), _svEl = \$\('#sv'\);/);
  assert.match(fl, /const celLive = CEL\.cur > 0\.001 \|\| CEL\.on \|\| CEL\.loading \|\| CEL\.wipe > 0\.001;/);
  assert.match(fl, /const _skipCloudCpu = z > 3\.35/);
  assert.match(fl, /THREE\.MathUtils\.smoothstep\(sunY, 0\.38, 0\.56\)/);
});

test('4. SPBU dead tick loop purged (3D buildings intact), HUD uses zero-alloc numeric dirty checks, and ORCA boot alloc shrunk', () => {
  const spbu = read('src/world/landmarks/spbu-pertamina-sim.js');
  assert.match(spbu, /'w761841671'/);
  assert.doesNotMatch(spbu, /ctx\.stepSpbuSim\s*=/);
  assert.doesNotMatch(spbu, /window\.__spbuAudit/);

  const hud = read('src/ui/camera-picking-hud.js');
  assert.doesNotMatch(hud, /_lblKey|_miniKey|_hudKey/);

  const tpl = read('src/sim/trains-peds-life.js');
  assert.match(tpl, /maxAgents:\s*1,/);
  assert.ok(tpl.split('\n').length <= 520);
});
