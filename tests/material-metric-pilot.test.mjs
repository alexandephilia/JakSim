import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { materialHasGroundContact, materialRoofMeters, materialWallMeters } from '../src/world/arch/material-metric.js';

const plus = (a, b, k = 1) => a.map((v, i) => v + k * b[i]);
const delta = (a, b) => a.map((x, i) => x - b[i]);
const close = (a, b) => a.forEach((value, i) => assert.ok(Math.abs(value - b[i]) < 1e-9, `${a} != ${b}`));

test('one metre of facade stays one metre at rotated negative diagonals and lifted sites', () => {
  for (const pivot of [[0, 0, 0], [-5300, 11.6, 6100]]) {
    for (const degrees of [0, 45, -45, 90, 135]) {
      const r = degrees * Math.PI / 180;
      const n = [Math.cos(r), 0, Math.sin(r)], u = [-n[2], 0, n[0]];
      const p0 = materialWallMeters(pivot, n);
      close(delta(materialWallMeters(plus(pivot, u), n), p0), [1, 0]);
      close(delta(materialWallMeters(plus(pivot, [0, 1, 0], 3), n), p0), [0, 3]);
    }
  }
  const n = [Math.SQRT1_2, 0, Math.SQRT1_2];
  const along = [-Math.SQRT1_2, 0, Math.SQRT1_2];
  assert.equal(along[0] + along[2], 0, 'old landmark projection collapses');
  close(materialWallMeters(along, n), [1, 0]);
});

test('pitched roof eave and downslope are independent unit axes; flat roofs retain XZ', () => {
  const base = [47, 12, -19];
  for (const bearing of [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2]) {
    for (const pitch of [12, 30, 55, 70]) {
      const a = pitch * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      const eave = [-Math.sin(bearing), 0, Math.cos(bearing)];
      const down = [Math.cos(bearing) * c, -s, Math.sin(bearing) * c];
      const n = [Math.cos(bearing) * s, c, Math.sin(bearing) * s];
      const p0 = materialRoofMeters(base, n);
      close(delta(materialRoofMeters(plus(base, eave), n), p0), [1, 0]);
      close(delta(materialRoofMeters(plus(base, down), n), p0), [0, 1]);
      close(materialRoofMeters(base, n.map(x => -x)), p0);
    }
  }
  close(materialRoofMeters(base, [0, 1, 0]), [47, -19]);
});

test('ground wear does not treat an elevated shell underside as a parcel base', () => {
  assert.equal(materialHasGroundContact(0), true);
  for (const minHeight of [0.15, 3.5, 20, -1, NaN]) {
    assert.equal(materialHasGroundContact(minHeight), false);
  }
});

test('actual shader patch installs only with materialPilot=1, preserving shell and LOD repeat values', () => {
  const capture = `
    globalThis.window = {location:{search:process.argv[1]}};
    const metric = await import('./src/world/arch/material-metric.js');
    const { initBuildingMat } = await import('./src/world/buildings/building-mat.js');
    const { ShaderLib } = await import('three');
    const shader = { ...ShaderLib.standard };
    const ctx = { hoverable() {}, rep: (s, a, b) => s.replace(a, b), patch: (m, key, edit) => { edit(shader); return m; } };
    initBuildingMat(ctx);
    ctx.buildingMat();
    console.log(JSON.stringify([metric.MATERIAL_METRIC_GLSL, shader.fragmentShader]));
  `;
  const shaderFor = query => JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', capture, query], { encoding: 'utf8' }));
  const [legacyMetric, legacy] = shaderFor('?materialPilot=0');
  const [pilotMetric, pilot] = shaderFor('?materialPilot=1');
  assert.equal(legacyMetric, '');
  assert.match(pilotMetric, /vec2 mmWallMeters\(vec3 worldPos, vec3 faceNormal\)/);
  assert.match(legacy, /exp\(-vWPos\.y \/ 6\.2\)/);
  assert.doesNotMatch(legacy, /_shellGroundContact/);
  assert.match(pilot, /_shellGroundContact = 1\.0 - step\(0\.001, abs\(vMeta\.w\)\)/);
  assert.match(pilot, /float splash = [^\n]+ \* _shellGroundContact;/);
  assert.match(pilot, /float aoW = [^\n]+ \* _plinthAO, _shellGroundContact\);/);
  for (const shader of [legacy, pilot]) assert.match(shader, /sampleWallPBRFilt\(vUvW \* 0\.72/);
  const lod = readFileSync(new URL('../src/world/buildings/overview-skyline.js', import.meta.url), 'utf8');
  assert.match(lod, /sampleWallPBRFilt\(vec2\(_hC, _y\) \* 0\.72/);
});
