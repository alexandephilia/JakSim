import test from 'node:test';
import assert from 'node:assert/strict';
import { dustWakeGLSL } from '../src/post/dust-wake.js';

function block(start, end) {
  const i = dustWakeGLSL.indexOf(start);
  const j = dustWakeGLSL.indexOf(end, i + start.length);
  assert.ok(i >= 0 && j > i, start);
  return dustWakeGLSL.slice(i, j);
}

test('head density and lighting share a mask above the full ground skirt', () => {
  const mask = block('float mushHeadWeight(', '\n}');
  assert.match(mask, /max\(1\.55\*a, capY-1\.14\*a\)/);
  assert.match(mask, /smoothstep\(start,start\+\.62\*a,h\) \* smoothstep\(\.18,\.9,roll\)/);
  const field = block('float mushField(', '\n}');
  assert.match(field, /head = mushHeadWeight\(h,capY,a,E\.y\)/);
  assert.match(field, /displacement = mix\(displacement,[^;]+,head\)/);
  const light = block('vec3 mushroom(', '\n}');
  assert.match(light, /mushHeadWeight\(y,C\.z,a,uMush\[id\+4\]\.y\) \* \(1\.-mantle\)/);
  assert.match(light, /mix\(shading,diffuse,head\)/);
});

test('mature head uses continuous rolling smoke in both crest phases and along the lip', () => {
  const fold = block('vec2 mushFold(', '\n}');
  const cap = block('if (head > 0.)', 'd -= big*displacement');
  assert.doesNotMatch(fold + cap, /mushPuff\(/);
  assert.match(cap, /mushFold\(crest0\//);
  assert.match(cap, /mushFold\(crest1\//);
  assert.match(cap, /mix\(center0,center1,fMix\)/);
  assert.match(cap, /mix\(fold,mushFold\(rimFlow\/scale\+seed,full\),outer\)/);
  assert.match(fold, /mushFbm\(uv,2\)/);
  assert.match(cap, /cauliHead\(/);
  assert.match(cap, /clamp\(\.22 \+ 1\.24 \* \(cf\.x - \.55\), -\.65, \.86\)/);
});

test('v3-B head-only cauliflower saves/restores shared globals and adds tower furnace glow', () => {
  const light = block('vec3 mushroom(', '\n}');
  assert.match(light, /float curCrease = gHeadCrease;/);
  assert.match(light, /gHeadCrease = curCrease;/);
  assert.match(light, /float headNdl = \.5;/);
  assert.match(light, /float isTower = /);
  const cauli = block('vec2 cauliDome(', '\n}');
  assert.match(cauli, /g \+ \.22 \+ \.56 \* cauliHash3/);
  assert.match(cauli, /1\. - d1 \* 1\.62/);
});

test('vortex caldera replaces anvil with saved glow state, guarded atan, and clamped form.w', () => {
  const field = block('float mushField(', '\n}');
  const light = block('vec3 mushroom(', '\n}');
  assert.doesNotMatch(dustWakeGLSL, /\bisAnv\b|\bisAnvS\b|\bisAnvM\b/);
  assert.match(field, /float vortexK = max\(0\., -form\.w\);/);
  assert.match(field, /r > 1e-3 \? atan\(q\.y, q\.x\) : 0\./);
  assert.match(field, /1\. - max\(0\., form\.w\)\*smoothstep/);
  assert.match(field, /if \(dRing < d\) \{[^}]*gVortexGlow = 0\.;/);
  assert.match(light, /float curVortexGlow = gVortexGlow;/);
  assert.match(light, /gVortexGlow = curVortexGlow;/);
  assert.match(light, /float isTower = \(1\. - isPyroS\) \* \(1\. - isVortexS\) \* rolledIn;/);
});
