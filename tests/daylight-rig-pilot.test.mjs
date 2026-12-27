import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sampleDaylightPilot } from '../src/atmosphere/daylight-pilot.js';

const neutral = {weight: 0, direct: 1, diffuse: 1, env: 1, skyBlend: 0};
const elevation = h => Math.sin((h - 6) * Math.PI / 12) * Math.cos(-.72);
const at = (h, wet = 0, cel = 0, sin = elevation(h)) => sampleDaylightPilot({}, h, sin, wet, cel);
test('compiled sky entry uses the profile only with an explicit opt-in; both direct and ambient uniforms follow native lights', () => {
  const s = readFileSync(new URL('../src/atmosphere/sky-weather.js', import.meta.url), 'utf8');
  assert.match(s, /get\('daylightPilot'\) === '1'/);
  assert.match(s, /if \(_daylightPilotOn\) sampleDaylightPilot\(_daylight, ENV.hour, sinE/);
  assert.match(s, /sunFlux \* sunFade \* _daylight.direct[\s\S]{0,150}uSunCol.value.copy\(sun.color\).multiplyScalar\(sun.intensity/);
  assert.match(s, /hemi.color.lerp\(dayHor, _daylight.skyBlend\)/);
  assert.match(s, /hemi.intensity = [^;]* \* _daylight.diffuse;/);
  assert.match(s, /uAmbCol.value.copy\(hemi.color\).multiplyScalar\([^;]* \* _daylight.diffuse\);/);
  assert.match(s, /scene.environmentIntensity = [^;]* \* _daylight.env;/);
});
test('clear morning, midday and afternoon sample different beam gains from the real shared sun elevation', () => {
  const am = at(8), noon = at(11.75), pm = at(15);
  assert.equal(am.weight, 1); assert.equal(pm.weight, 1); assert.equal(noon.weight, 1);
  assert.ok(.65 < am.direct && am.direct < pm.direct && pm.direct < noon.direct && noon.direct < .85);
  assert.ok(noon.diffuse > am.diffuse && noon.env < am.env);
  // Full-sun headroom is recovered by the beam; shadows are supported by diffuse,
  // never by reducing their opacity or raising screen-space exposure.
  for (const t of [am, noon, pm]) { assert.ok(t.diffuse > 1); assert.ok(t.skyBlend > 0); assert.ok(t.env <= 1); }
});
test('evening, night, high overcast, rain, and a low manual sun carry no calibration; no sticky coefficients after a scrub', () => {
  const scratch = at(12);
  assert.equal(sampleDaylightPilot(scratch, 20, -.5, 0, 0), scratch);
  assert.deepEqual(scratch, neutral);
  for (const h of [0, 6, 7, 15.6, 16, 18, 21, 24]) assert.deepEqual(at(h), neutral);
  for (const h of [8, 11.75, 15]) {
    for (const wet of [.38,.55,.88,1]) assert.deepEqual(at(h,wet), neutral);
    assert.deepEqual(at(h,0,1), neutral);
    assert.deepEqual(at(h,0,0,.03), neutral);
  }
});
test('clear/wet and time transitions are smooth with no frame-rate dependency', () => {
  let prior = at(8,0);
  for (let i = 1; i <= 1000; i++) {
    const now = at(8,i/1000);
    assert.ok(now.weight <= prior.weight && now.weight >= 0 && now.weight <= 1);
    assert.ok(Math.abs(now.direct - prior.direct) < .003); prior = now;
  }
  let prev = at(7.39);
  for (let m=1; m<=850; ++m) {
    const cur = at(7.39 + m/100);
    assert.ok(Math.abs(cur.weight - prev.weight) < .027);
    assert.ok(Math.abs(cur.direct - prev.direct) < .011); prev = cur;
  }
});
