import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolvePbrStyle } from '../src/core/pbr-styles.js';
import { dustWakeGLSL } from '../src/post/dust-wake.js';
import { meteorFieldGLSL } from '../src/post/meteor-field.js';

const src = path => readFileSync(new URL('../src/' + path + '.js', import.meta.url), 'utf8');

test('daylight presets survive invalid input and live changes without shared tint mutations', () => {
  const base = resolvePbrStyle();
  for (const id of [undefined, null, -1, 0, 4, 'constructor', 'bad']) assert.deepEqual(resolvePbrStyle(id), base);
  const styles = [1,2,3].map(resolvePbrStyle);
  for (const p of styles) {
    assert.deepEqual(resolvePbrStyle(String(p.id)), p);
    assert.ok(p.cavCvx < p.cavCcv && p.shDensity <= .58);
    assert.ok(Object.values(p).flat().every(Number.isFinite));
    p.shTint[0] = -1;
    assert.ok(resolvePbrStyle(p.id).shTint[0] > 0);
  }
  for (const key of ['kneeDay','agxHi','cavCvx']) assert.equal(new Set(styles.map(p => p[key])).size, 3);
});

test('architecture uses parallel view vectors in ortho across both LODs', () => {
  for (const path of ['engine/renderer','world/buildings/building-mat','world/buildings/overview-skyline']) {
    const shader = src(path);
    const uses = shader.match(/normalize\(vViewPosition\)/g);
    const corrected = shader.match(/isOrthographic \? vec3\(0\., 0\., 1\.\) : normalize\(vViewPosition\)/g);
    assert.ok(uses?.length && uses.length === corrected?.length, path);
  }
});

test('nuclear light follows feed and folds without entering density or condensation', () => {
  const motion = dustWakeGLSL.slice(dustWakeGLSL.indexOf('float travel ='), dustWakeGLSL.indexOf('float rim = pow(max(0., lit)'));
  assert.match(dustWakeGLSL, /float feedPhase = D\.y .*D\.x/);
  assert.match(dustWakeGLSL, /float heatMotion = uMushMotion \* \(1\. - domeHold0\)/);
  assert.match(motion, /heatMotion > .*mantle < .*sin\(feedPhase - arc/s);
  assert.doesNotMatch(motion, /\b(?:dens|sigma|mantle|d|wcap|T)\s*[*+/-]?=/);
  assert.match(dustWakeGLSL, /c \+= travel \* transmission/);
  assert.match(src('post/pipeline'), /uMushMotion: \{ value: ctx.REDUCED \? 0 : 1/);
});

test('nuclear skirt, fluid and fallback share a dark neutral to warm fine dust ramp', () => {
  const [,t0,t1,from,to] = dustWakeGLSL.match(/float cool = smoothstep\(([\d.]+), ([\d.]+), age\);\s+return mix\(vec3\(([^)]+)\), vec3\(([^)]+)\), cool\)/);
  const a=from.split(',').map(Number), b=to.split(',').map(Number);
  assert.ok(+t0 >= 4 && +t1 > +t0);
  assert.ok(Math.max(...a) < .1 && Math.max(...a)-Math.min(...a) < .02);
  assert.ok(b[0] > b[1] && b[1] > b[2] && b.every((v,i)=>v>a[i]));
  assert.match(dustWakeGLSL, /ash = burstDust\(curlTime, up\)/);
  assert.match(dustWakeGLSL, /skirtDust = burstDust\(age/);
  assert.match(meteorFieldGLSL, /info\.x == 1\. \? burstDust\(age/);
  assert.match(meteorFieldGLSL, /if \(info\.x == 1\.\) \{[^}]+dustAlbedo = mineral/);
});
