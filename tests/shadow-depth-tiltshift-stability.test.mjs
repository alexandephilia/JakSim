import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { OrthographicCamera, Vector2, Vector3, Vector4 } from 'three';
import { setOrthoDepth } from '../src/post/pipeline.js';

const read = (p) => fs.readFileSync(p, 'utf8');

test('all 4 overlay shaders preserve double-precision uOrthoDepth bias parity across 128 poses (std + Reverse-Z)', () => {
  const fm = read('src/world/buildings/facade-modules.js');
  const ren = read('src/engine/renderer.js');
  const tk = read('src/world/landmarks/toolkit.js');
  const ss = read('src/world/buildings/site-surface-mat.js');

  assert.match(fm, /if \(isOrthographic && uOrthoDepth\.w != 0\.0\) \{\s*\n\s*gl_Position\.z \+= uOrthoDepth\.w \* \$\{m\.toFixed\(3\)\};/);
  assert.match(ren, /else if \(isOrthographic && uOrthoDepth\.w != 0\.0\) \{\s*\n\s*gl_Position\.z \+= uOrthoDepth\.w \* 0\.036;/);
  assert.match(tk, /else if \(isOrthographic && uOrthoDepth\.w != 0\.0\) \{\s*\n\s*gl_Position\.z \+= uOrthoDepth\.w \* 0\.014;/);
  assert.match(ss, /if \(isOrthographic && uOrthoDepth\.w != 0\.0\) \{\s*\n\s*gl_Position\.z \+= uOrthoDepth\.w \* 0\.010;/);

  const f = Math.fround;
  const depth = new Vector4();
  const focus = new Vector2();
  const cam = new OrthographicCamera(-800, 800, 450, -450);
  const biases = [0.010, 0.014, 0.036, 0.042, 0.056, 0.070, 0.084, 0.098];

  for (const reversed of [false, true]) {
    cam._reversedDepth = reversed;
    for (let i = 0; i < 128; i++) {
      const ang = (i * Math.PI) / 64;
      focus.set(4200 * Math.cos(ang), 4400 * Math.sin(ang));
      cam.position.set(focus.x, 0, focus.y).addScaledVector(
        new Vector3(Math.sin(ang), Math.SQRT1_2, Math.cos(ang)).normalize(),
        9124,
      );
      cam.lookAt(focus.x, 0, focus.y);
      cam.near = 8300 + i * 2;
      cam.far = 9950 + i;
      cam.zoom = 1.5 + i / 12;
      cam.updateMatrixWorld();
      cam.updateProjectionMatrix();
      setOrthoDepth(depth, cam, focus);

      const v = cam.matrixWorldInverse.elements;
      const x = f(focus.x + 19);
      const z = f(focus.y - 13);
      const y = f(12.5);
      const dz = f(f(f(v[2]) * (x - f(depth.x))) + f(f(v[6]) * y) + f(f(v[10]) * (z - f(depth.y))));
      const baseZ = f(f(depth.z) + f(f(depth.w) * dz));
      let prev = baseZ;
      for (const b of biases) {
        const biasedZ = f(baseZ + f(f(depth.w) * f(b)));
        const dir = reversed ? 1 : -1;
        assert.ok((biasedZ - prev) * dir > 0, `bias ${b} lost strict ordering at pose ${i}, reversed=${reversed}`);
        prev = biasedZ;
      }
    }
  }
});

test('shadow receiverPlaneDepthBias quad guard, PCSS edge attenuation, deferZoomShadow & halfZ hysteresis, and deterministic SSCS', () => {
  const ren = read('src/engine/renderer.js');
  const sh = read('src/loop/shadows-wind-aq.js');
  const pip = read('src/post/pipeline.js');
  const cap = read('src/core/capabilities.js');

  assert.match(ren, /float areaRef = length\(dX\.xy\) \* length\(dY\.xy\);/);
  assert.match(ren, /float quadCond = smoothstep\(0\.06, 0\.22, abs\(det\) \/ areaRef\);/);
  assert.match(ren, /float _shNdL = abs\( dot\( nonPerturbedNormal, directLight\.direction \) \);/);
  assert.match(ren, /float slopeSafe = smoothstep\(0\.05, 0\.16, shNdL\) \* \(1\.0 - smoothstep\(2\.8, 5\.5, edgeJump\)\);/);
  assert.match(ren, /vec2 rpSlope = receiverPlaneDepthBias\(sc\) \* slopeSafe;/);
  assert.match(ren, /float maxTapDz = maxSlopeTx \* 1\.6;/);
  assert.match(ren, /clamp\(dot\(boff, rpSlope\), -maxTapDz \* 1\.25, maxTapDz \* 1\.25\)/);

  assert.match(cap, /shadow:.*T4\(1024, 1536, 2048, 3072\)/);
  assert.match(sh, /const needHalfZ = _shQuantHalfZ\(\(dMax - dMin\) \* 0\.5 \+ 96\);/);
  assert.match(sh, /else if \(F0 && panFast && needHalfZ < F0\.halfZ/);
  assert.match(sh, /&& \(nowMs - \(SH\._lastPanBakeMs \|\| 0\)\) < 95\s*\n\s*&& insideBaked/);
  assert.doesNotMatch(sh, /U\.uCityOn\.value > 0\.5 \|\| insideBaked/);
  assert.match(sh, /sun\.shadow\.normalBias = Math\.min\(1\.45, Math\.max\(0\.024, tex \* 0\.30\)\);/);
  assert.match(sh, /_aoRadSmooth/);

  const sscsBlock = pip.slice(pip.indexOf('const sscsPass ='), pip.indexOf('if (!CFG.fastMobile) {'));
  assert.match(sscsBlock, /float j = 0\.5;/);
  assert.doesNotMatch(sscsBlock, /gl_FragCoord\.xy/);
});

test('desktop tilt-shift uses full BokehPass pyramid, matched optical roll-off, and 8-tap micro-soften bridge', () => {
  const cap = read('src/core/capabilities.js');
  const pip = read('src/post/pipeline.js');
  const sh = read('src/loop/shadows-wind-aq.js');

  assert.match(cap, /bokehMode: mobileUltra \? 'off' : \(mobileLite \? 'lite' : 'full'\),/);
  assert.match(sh, /const bq = \(CFG\.mobileLite \|\| l >= 3\) \? 0\.5 : 1\.0;/);
  assert.match(pip, /this\.mode === 'lite' \? 0\.25 : 0\.38/);
  assert.match(pip, /this\.mode === 'lite' \? 240 : 480/);

  const scrimMatches = pip.match(/float scrimAt\(vec2 uv\)\{ float _s = smoothstep\(1\.0 - uTopH \* 1\.65, 1\.0, uv\.y\); return _s \* _s \* \(3\.0 - 2\.0 \* _s\); \}/g) || [];
  assert.equal(scrimMatches.length, 2, 'BokehPass and GRADE must share identical smooth scrimAt curve');
  assert.match(pip, /float rampM = max\(span \* 1\.18, 64\.0\);/);
  assert.match(pip, /float rampMB = max\(spanB \* 1\.18, 64\.0\);/);
  assert.match(pip, /pow\(t, 1\.45\)/);
  assert.match(pip, /pow\(tB, 1\.45\)/);
  assert.match(pip, /float mipK = uHasQtr > 0\.5 \? smoothstep\(2\.2, 8\.5, rad\) : 0\.0;/);
  assert.match(pip, /float fgAlpha = fgCoc > 0\.012 \? smoothstep\(0\.01, 0\.85, fgCov \/ max\(maxTapW, 1e-4\)\) \* smoothstep\(0\.01, 0\.28, fgCoc\) : 0\.0;/);
  assert.match(pip, /float mr = clamp\(cocPx \* 0\.34, 0\.15, 1\.65\);/);
  assert.match(pip, /\) \* 0\.15 \+ \(/);
  assert.match(pip, /\) \* 0\.10;/);
});
