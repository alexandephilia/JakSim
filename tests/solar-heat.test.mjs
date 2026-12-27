import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { computeSolarHeat, SOLAR_HEAT_WARP_MAX, SOLAR_HEAT_GLSL, SOLAR_CORE_HEAT_GLSL } from '../src/atmosphere/solar-heat.js';

const read = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const NOON = { day: 1, night: 0, rain: 0, stormDark: 0, midday: 1, sinE: 0.75 };

test('Solar heat: zero at night, in heavy rain and in dark storms', () => {
  assert.deepEqual(computeSolarHeat({ ...NOON, day: 0, night: 1, midday: 0, sinE: -0.4 }), { glow: 0, warp: 0 });
  const wet = computeSolarHeat({ ...NOON, rain: 1 });
  assert.equal(wet.glow, 0);
  assert.equal(wet.warp, 0);
  const storm = computeSolarHeat({ ...NOON, stormDark: 1 });
  assert.ok(storm.glow < computeSolarHeat(NOON).glow * 0.2);
});

test('Solar heat: clear noon glows hardest, low sun shimmers harder than high sun', () => {
  const noon = computeSolarHeat(NOON);
  assert.ok(noon.glow > 0.95 && noon.glow <= 1);
  const lowSun = computeSolarHeat({ ...NOON, midday: 0, sinE: 0.08 });
  const highSun = computeSolarHeat({ ...NOON, midday: 0, sinE: 0.6 });
  assert.ok(lowSun.warp > highSun.warp + 0.3, `low ${lowSun.warp} vs high ${highSun.warp}`);
  assert.ok(noon.glow > lowSun.glow);
});

test('Solar heat: bounded and monotonic in rain over a dense sweep', () => {
  let prev = Infinity;
  for (let i = 0; i <= 200; i++) {
    const rain = i / 200;
    for (const sinE of [-0.1, 0.0, 0.05, 0.12, 0.3, 0.6, 0.9]) {
      const h = computeSolarHeat({ ...NOON, rain, sinE, midday: sinE > 0.4 ? 1 : 0 });
      assert.ok(h.glow >= 0 && h.glow <= 1, `glow ${h.glow}`);
      assert.ok(h.warp >= 0 && h.warp <= SOLAR_HEAT_WARP_MAX, `warp ${h.warp}`);
      assert.ok(Number.isFinite(h.glow) && Number.isFinite(h.warp));
    }
    const w = computeSolarHeat({ ...NOON, rain }).warp;
    assert.ok(w <= prev + 1e-12);
    prev = w;
  }
});

test('Solar heat: GLSL warp is gated by strength and radius so the frame outside the plume is untouched', () => {
  assert.match(SOLAR_HEAT_GLSL, /if \(sh\.w < 0\.004 \|\| sh\.z < 1e-4\) return vec2\(0\.0\);/);
  assert.match(SOLAR_HEAT_GLSL, /if \(r > 7\.0\) return vec2\(0\.0\);/);
  assert.match(SOLAR_HEAT_GLSL, /\* sh\.w \* 0\.15 \* sh\.z/);
  assert.match(SOLAR_CORE_HEAT_GLSL, /uHeatK \* \(1\.9 \* _hotC/);
});

test('Solar heat: both sun orbs, GRADE and frame loop are wired to the single source', () => {
  const sky = read('src/atmosphere/sky-weather.js');
  const orr = read('src/atmosphere/celestial-orrery.js');
  const grade = read('src/post/pipeline.js');
  const fl = read('src/loop/frame-loop.js');
  assert.match(sky, /computeSolarHeat\(\{ day, night, rain: rn, stormDark: U\.uStormDark\.value \|\| 0, midday, sinE \}, _solarHeat\)/);
  for (const src of [sky, orr]) {
    assert.match(src, /uHeatK: U\.uSunHeatGlow/);
    assert.match(src, /\$\{SOLAR_CORE_HEAT_GLSL\}/);
  }
  assert.match(grade, /vec2 sunW = sunHeatOffset\(vUv, uSunHeat, uAsp, uTime\);/);
  assert.match(grade, /vec2 _fUv = clamp\(vUv \+ sunW \+ airOffset,/);
  for (const source of ['tFuseCloud', 'tFuseCloudPrev']) {
    assert.ok(grade.includes(`sampleCloudSmooth(${source}, _fUv, uFuseCloudTexel)`));
  }
  assert.match(grade, /sunHeatGlow\(vUv, uSunHeat, uAsp, uSunHeatG \* rW, uWarm\)/);
  /* Reduced motion keeps the static glow but kills the animated shimmer */
  assert.match(fl, /REDUCED \? 0 : U\.uSunHeatWarp\.value \* vis/);
  assert.match(fl, /_projSunHeat\(perspK, GRADE\.uniforms\.uSunHeat\.value\)/);
});
