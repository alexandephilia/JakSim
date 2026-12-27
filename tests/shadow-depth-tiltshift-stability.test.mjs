import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Matrix4, OrthographicCamera, Vector2, Vector3, Vector4 } from 'three';
import { setOrthoDepth } from '../src/post/pipeline.js';
import { focusPlaneGLSL } from '../src/post/focus-plane.js';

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
  assert.match(sh, /&& \(nowMs - \(SH\._lastPanBakeMs \|\| 0\)\) < 240\s*\n\s*&& insideBaked/);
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
  assert.match(pip, /this\.mode === 'lite' \? 0\.25 : 0\.44/);
  assert.match(pip, /this\.mode === 'lite' \? 240 : 640/);

  assert.equal(pip.split('${focusPlaneGLSL}').length, 3, 'prefilter and composite share a single optical model');
  assert.match(pip, /return focusCoc\(wp, uStr/);
  assert.match(pip, /signedCoc = focusCoc\(wpB, uStr/);
  assert.match(focusPlaneGLSL, /dot\(wp - uFocusPos, uFocusNorm\)/);
  assert.match(focusPlaneGLSL, /sign\(sd\) \* blur \* strength/);
  assert.doesNotMatch(focusPlaneGLSL.split('float focusCoc')[1], /scrim/, 'a screen gradient must not blur the focused subject');
  assert.match(pip, /float mipK = uHasQtr > 0\.5 \? smoothstep\(4\.5, 16\.0, rad\) : 0\.0;/);
  assert.match(pip, /float fgAlpha = fgCoc > 0\.012 \? smoothstep\(0\.01, 0\.85, fgCov \/ max\(maxTapW, 1e-4\)\) \* smoothstep\(0\.01, 0\.28, fgCoc\) : 0\.0;/);
  assert.match(pip, /float mr = clamp\(cocPx \* 0\.34, 0\.15, 1\.65\);/);
  assert.match(pip, /\) \* 0\.15 \+ \(/);
  assert.match(pip, /\) \* 0\.10;/);
});

test('desktop temporal stabilizer (zero-jitter TAAPass) reprojects Orthographic pan+zoom with zero depth disocclusion', () => {
  const cap = read('src/core/capabilities.js');
  const pip = read('src/post/pipeline.js');
  const fl = read('src/loop/frame-loop.js');

  assert.match(cap, /const useTaa = !fastMobile && !_qs\.has\('notaa'\);/);
  assert.match(cap, /const deskDprCap = T4\(0\.90, 0\.95, 1\.00, 1\.00\);/);
  assert.match(cap, /projectionJitter: false,/);
  assert.match(cap, /const anisotropy = mobileLite \? 4 : 8;/);
  assert.match(fl, /if \(GRADE\.uniforms\.uFxaaOn\) GRADE\.uniforms\.uFxaaOn\.value = useT \? 0\.0 : 1\.0;/);
  assert.match(fl, /const orthoAffine = \(!rot && !pAnim && ctx\.state\.cam\.isOrthographicCamera\) \? 1 : 0;/);
  assert.match(fl, /if \(taa\.res\.uniforms\.uOrthoAffine\) taa\.res\.uniforms\.uOrthoAffine\.value = orthoAffine;/);
  assert.match(pip, /uOrthoAffine: \{ value: 0 \}/);
  assert.match(pip, /const t = new TAAPass\(\); t\.setSize\(Math\.max\(1, Math\.round\(innerWidth \* CFG\.dpr\)\), Math\.max\(1, Math\.round\(innerHeight \* CFG\.dpr\)\)\); composer\.addPass\(t\); return t;/);
  assert.match(pip, /float dTol = max\(0\.0032, abs\(zStore\) \* 0\.018\);/);
  assert.match(pip, /float affineK = max\(uZoomVel, uOrthoAffine\);/);
  assert.match(pip, /uK: \{ value: 0\.0 \}/);

  const yaw = Math.PI / 4;
  const pitch = Math.atan(1 / Math.SQRT2);
  const off = new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).normalize();
  const vpPrev = new Matrix4();
  const vpCur = new Matrix4();
  const invCur = new Matrix4();
  const uRe = new Matrix4();

  for (const revZ of [false, true]) {
    const camPrev = new OrthographicCamera(-800, 800, 450, -450, 1200, 10400);
    const camCur = new OrthographicCamera(-800, 800, 450, -450, 1200, 10400);
    camPrev._reversedDepth = revZ;
    camCur._reversedDepth = revZ;

    camPrev.position.set(-450, 0, 420).addScaledVector(off, 9124);
    camPrev.lookAt(-450, 0, 420);
    camPrev.zoom = 1.5;
    camPrev.updateMatrixWorld();
    camPrev.updateProjectionMatrix();
    vpPrev.multiplyMatrices(camPrev.projectionMatrix, camPrev.matrixWorldInverse);

    camCur.position.set(-432, 0, 405).addScaledVector(off, 9124);
    camCur.lookAt(-432, 0, 405);
    camCur.zoom = 1.62;
    camCur.updateMatrixWorld();
    camCur.updateProjectionMatrix();
    vpCur.multiplyMatrices(camCur.projectionMatrix, camCur.matrixWorldInverse);

    uRe.multiplyMatrices(vpPrev, invCur.copy(vpCur).invert());

    const bldgPt = new Vector4(-440, 48, 412, 1);
    const clipPrev = bldgPt.clone().applyMatrix4(vpPrev);
    const clipCur = bldgPt.clone().applyMatrix4(vpCur);
    const prevUvX = (clipPrev.x / clipPrev.w) * 0.5 + 0.5;
    const prevUvY = (clipPrev.y / clipPrev.w) * 0.5 + 0.5;
    const prevRawZ = revZ ? (clipPrev.z / clipPrev.w) : ((clipPrev.z / clipPrev.w) * 0.5 + 0.5);

    const curUvX = (clipCur.x / clipCur.w) * 0.5 + 0.5;
    const curUvY = (clipCur.y / clipCur.w) * 0.5 + 0.5;
    const zN = revZ ? (clipCur.z / clipCur.w) : (clipCur.z / clipCur.w);
    const reproj = new Vector4(curUvX * 2 - 1, curUvY * 2 - 1, zN, 1).applyMatrix4(uRe);
    const puX = (reproj.x / reproj.w) * 0.5 + 0.5;
    const puY = (reproj.y / reproj.w) * 0.5 + 0.5;
    const expPrevRaw = revZ ? (reproj.z / reproj.w) : ((reproj.z / reproj.w) * 0.5 + 0.5);

    assert.ok(Math.abs(puX - prevUvX) < 1e-5, `revZ=${revZ} puX drift ${Math.abs(puX - prevUvX)}`);
    assert.ok(Math.abs(puY - prevUvY) < 1e-5, `revZ=${revZ} puY drift ${Math.abs(puY - prevUvY)}`);
    assert.ok(Math.abs(expPrevRaw - prevRawZ) < 1e-5, `revZ=${revZ} depth drift ${Math.abs(expPrevRaw - prevRawZ)}`);
  }
});
