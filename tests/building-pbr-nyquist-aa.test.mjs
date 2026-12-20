import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { resolvePbrStyle } from '../src/core/pbr-styles.js';

const read = (rel) => fs.readFileSync(path.resolve(rel), 'utf8');

test('1. building-albedo.js defines Nyquist PBR atlas filters and eliminates raw calls in bldRoofSurf', () => {
  const albedo = read('src/world/buildings/building-albedo.js');
  for (const sym of ['bldTileMean(', 'bldWallMean(', 'sampleTilePBRFilt(', 'sampleWallPBRFilt(']) {
    assert.ok(albedo.includes(sym), `missing ${sym} in building-albedo.js`);
  }
  const roofStart = albedo.indexOf('void bldRoofSurf(');
  const roofEnd = albedo.indexOf('float bldRoofGlint(');
  assert.ok(roofStart > 0 && roofEnd > roofStart);
  const roofBody = albedo.slice(roofStart, roofEnd);
  assert.equal(/\bsampleTilePBR\s*\(/.test(roofBody), false, 'bldRoofSurf must not make raw sampleTilePBR() calls');
  assert.equal(/\bsampleWallPBR\s*\(/.test(roofBody), false, 'bldRoofSurf must not make raw sampleWallPBR() calls');
  assert.ok(roofBody.includes('sampleTilePBRFilt(') && roofBody.includes('sampleWallPBRFilt('));
});

test('2. building-mat.js and overview-skyline.js use Nyquist wall sampling and matched roof AA/bump damping', () => {
  const bm = read('src/world/buildings/building-mat.js');
  const sky = read('src/world/buildings/overview-skyline.js');
  assert.ok(bm.includes('float roofNoiseAA = 1.0 - smoothstep(0.22, 0.65, fwW);'), 'building-mat.js roofNoiseAA must match overview-skyline.js');
  assert.equal(/\bsampleWallPBR\s*\(/.test(bm), false, 'building-mat.js must route all wall PBR reads through sampleWallPBRFilt');
  assert.ok(bm.includes('sampleWallPBRFilt('));
  assert.ok(bm.includes('float _fwBump = isRoof > 0.5 ? max(fwU, fwW) : fwU;'));
  assert.ok(bm.includes('dBump * bk * 7.5'));
  assert.equal(bm.includes('dBump * bk * 12.0'), false);
  assert.equal(/\bsampleWallPBR\s*\(/.test(sky), false, 'overview-skyline.js must route wall PBR reads through sampleWallPBRFilt');
  assert.ok(sky.includes('sampleWallPBRFilt('));
});

test('3. facade-modules.js and toolkit.js apply uniform-flow Nyquist rate filtering and remove 22x/26x bump spikes', () => {
  const fm = read('src/world/buildings/facade-modules.js');
  assert.ok(fm.includes('_mp1R') && fm.includes('_mp2R') && fm.includes('_wBR'), 'facade-modules.js must compute Nyquist derivative rates before branches');
  assert.ok(fm.includes('smoothstep(0.015, 0.060, _mp1R)'));
  assert.ok(fm.includes('smoothstep(0.015, 0.060, _wBR)'));

  const tk = read('src/world/landmarks/toolkit.js');
  assert.ok(tk.includes('_tRate') && tk.includes('_sRate') && tk.includes('_rRate') && tk.includes('_asUvRate') && tk.includes('_asRRate'));
  assert.ok(tk.includes('float _asBumpAA = 1.0 - smoothstep(0.07, 0.24, _asFw);'));
  assert.ok(tk.includes('normal = bumpN(-vViewPosition, normal, _asdB * _asRBk * 7.0, faceDirection);'));
  assert.equal(tk.includes('* tk * 26.0'), false, 'tileM must not keep 26x bump spike');
  assert.equal(tk.includes('* sk * 22.0'), false, 'stoneLM must not keep 22x bump spike');
  assert.equal(tk.includes('* rk * 22.0'), false, 'roofLM must not keep 22x bump spike');
  assert.equal(tk.includes('* _asRBk * 10.0'), false, '_archSolidMergedBase must not keep 10x bump spike');
});

test('4. DPR cap stays integer-aligned low (<= 1.00) and default depth cavity stays softened', () => {
  const cap = read('src/core/capabilities.js');
  assert.match(cap, /const deskDprCap = T4\(0\.75, 0\.80, 0\.82, 0\.85\)/, 'desktop DPR cap must stay soft low-DPR <= 0.85');

  const p3 = resolvePbrStyle(3);
  assert.ok(p3.cavCcv <= 0.11, `default cavCcv too strong for un-AA'd depth cavity: ${p3.cavCcv}`);
  assert.ok(p3.cavCvx <= 0.02, `default cavCvx too strong for un-AA'd depth cavity: ${p3.cavCvx}`);
  assert.ok(p3.cavCvx < p3.cavCcv);
});

test('5. renderer.js global PBR samplers and pipeline.js low-DPR FXAA-lite / cavity guards are locked', () => {
  const ren = read('src/engine/renderer.js');
  assert.ok(ren.includes('smoothstep(0.015, 0.060, rate)'), 'renderer.js sampleWallPBR must apply Nyquist derivative filter');
  assert.ok(ren.includes('smoothstep(0.013, 0.052, rate)'), 'renderer.js sampleTilePBR must apply Nyquist derivative filter');

  const pip = read('src/post/pipeline.js');
  assert.ok(pip.includes('smoothstep(0.12, 0.28, pxM)'), 'pipeline.js must tighten un-AAd depth cavity range');
  assert.ok(pip.includes('float edgeMin = max(0.020, lMax * 0.085);'), 'pipeline.js organic smoother edge threshold must match zero-MSAA tuning');
  assert.ok(pip.includes('float aaStrength = mix(0.84, 0.68,'), 'pipeline.js organic smoother strength must match zero-MSAA tuning');
});

test('6. roof Cell 3 flat decks stay monolithic with low-slope pitch routing and zero 4.2m checkerboard grids', () => {
  const ren = read('src/engine/renderer.js');
  const tk = read('src/world/landmarks/toolkit.js');
  const albedo = read('src/world/buildings/building-albedo.js');

  const deckStart = ren.indexOf('float archFlatDeckMod(');
  const deckEnd = ren.indexOf('vec3 archWallToneVar(', deckStart);
  assert.ok(deckStart > 0 && deckEnd > deckStart);
  const deckBody = ren.slice(deckStart, deckEnd);
  assert.doesNotMatch(deckBody, /xz\s*\/\s*4\.2/);
  assert.doesNotMatch(deckBody, /hash12\(\s*floor\(/);
  assert.match(deckBody, /xz\s*\/\s*9\.0/);

  assert.match(ren, /_uRoof > 0\.5\s*\?\s*sampleTilePBR\(vWPos\.xz \* 0\.13,\s*3\.0\)/);
  assert.match(ren, /vec4\(0\.499,\s*0\.500,\s*0\.921,\s*0\.721\)/);

  assert.match(tk, /1\.0 - smoothstep\(0\.992,\s*0\.998,\s*_asWN\.y\)/);
  assert.match(tk, /smoothstep\(0\.06,\s*0\.11,\s*_asSl\)/);
  assert.match(tk, /float _asWarmClay = step\(diffuseColor\.b \* 1\.38,\s*diffuseColor\.r\)/);
  assert.match(tk, /float _asFlatClay = step\(0\.992,\s*_asWN\.y\)/);
  assert.match(tk, /vec4\(0\.499,\s*0\.500,\s*0\.921,\s*0\.721\)/);

  const flatStart = albedo.indexOf('/* atap datar arsitektural v5:');
  assert.ok(flatStart > 0);
  const flatBody = albedo.slice(flatStart, albedo.indexOf('float bldRoofGlint(', flatStart));
  assert.doesNotMatch(flatBody, /bpos\.xz\s*\/\s*4\.2/);
  assert.doesNotMatch(flatBody, /hash12\(\s*floor\(/);
  assert.match(flatBody, /bpos\.xz\s*\/\s*9\.0/);
  assert.match(albedo, /return vec4\(0\.499,\s*0\.500,\s*0\.921,\s*0\.721\);/);
});
