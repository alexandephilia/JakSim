import test from 'node:test';
import assert from 'node:assert/strict';
import { SkyGB } from '../src/world/buildings/overview-skyline.js';
import { BLD_ALBEDO_GLSL } from '../src/world/buildings/building-albedo.js';

test('overview base finish carries measured ground contact without allocating a new vertex attribute or triangle', () => {
  const ring = [[0,0],[8,0],[8,6],[0,6]];
  const mesh = new SkyGB(32), flags = 1 | (5 << 3);
  for (const y0 of [0, 1.2, 8]) {
    mesh.addWalls(ring, y0, y0 + 3.8, 81, 33, 76, flags, 23, 90, 11);
    for (let i = mesh._cnt - 24; i < mesh._cnt; i++) {
      const packed = mesh.m[i * 4];
      assert.equal((packed & 64) !== 0, y0 === 0);
      assert.equal(packed & 63, flags, 'style, wall/roof and authored pigment must not change');
      assert.deepEqual([...mesh.c.slice(i * 3, i * 3 + 3)], [81, 33, 76]);
    }
  }
  assert.equal(mesh._cnt, 72);
});

test('porous clay patina lives only on the actual fired tile (never tarp, metal, glazed tile or flat decks)', () => {
  const body = BLD_ALBEDO_GLSL.split('void bldRoofSurf(')[1].split('float bldRoofGlint(')[0];
  const clayCalls = body.match(/bldClayPatina\(/g) || [];
  assert.equal(clayCalls.length, 2);
  assert.match(body, /pbrR = mix\(tp.a, 0.94, moss \* 0.55\);\s*bldClayPatina\(/);
  assert.match(body, /pbrR = tp.a;\s*bldClayPatina\(/);
  const age = BLD_ALBEDO_GLSL.split('void bldClayPatina(')[1].split('void bldElevationFinish(')[0];
  assert.match(age, /slopeM \* vec2\(/);
  assert.doesNotMatch(age, /texture\w*\(|uTime|uZoom|uHour|uRain|uWet/);
});


test('shared near/skyline shader never emits the GLSL ES reserved identifier that broke both programs on Metal', () => {
  const source = BLD_ALBEDO_GLSL.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  assert.doesNotMatch(source, /\bcast\b/, 'reserved GLSL token in shader code, not comments');
});
