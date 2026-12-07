import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { initMath } from '../src/core/math.js';
import { createAcousticGIS } from '../src/audio/acoustic-gis.js';
import { createSpatialFrustum, OFFSCREEN_HEAR } from '../src/audio/spatial-frustum.js';
import { computeAttenuation } from '../src/audio/acoustic-propagation.js';
import {
  VEH_TYPE_CODE, STATION_PA_PHRASES, isHeavyVehicle, vehicleTone, hornIdentity,
  localEventK, isMarketBuilding, planThunder, axleOffsets, axleJointCrossings, rollingLevel,
} from '../src/audio/source-rules.js';

const src = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

function listenerAt(zoom) {
  const W = 1600, H = 900, vh = 900 / zoom;
  globalThis.innerWidth = W; globalThis.innerHeight = H;
  const cam = new THREE.OrthographicCamera(-vh * W / H / 2, vh * W / H / 2, vh / 2, -vh / 2, 1, 20000);
  cam.position.set(0, 6500, 8000); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true);
  const frustum = createSpatialFrustum({ CAM: { cur: { x: 0, z: 0, yaw: 0, zoom } }, viewH: (z) => 900 / z, U: { uCel: { value: 0 } }, state: { cam } });
  return { frustum, frame: frustum.captureCamFrame(0) };
}

test('a hospital or police post named after its district is not a market; a named pasar is', () => {
  const raw = JSON.parse(gunzipSync(readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
  const { slab: [SX0, SZ0, SX1, SZ1], q } = raw[0];
  const m = {}; initMath(m);
  const wanted = new Set(['w492945012', 'w155115829']);
  const b = raw.filter((r) => r.k === 'b' && (wanted.has(r.id) || r.n === 'Pasar Mayestik')).map((r) => {
    const ring = Array.from({ length: r.r[0].length / 2 }, (_, i) => [r.r[0][2 * i] * q, r.r[0][2 * i + 1] * q]);
    return { ...r, _c: m.centroid(ring), _A: Math.abs(m.areaR(ring)) };
  });
  assert.equal(b.length, 3);
  const gis = createAcousticGIS({ SX0, SZ0, SW: SX1 - SX0, SD: SZ1 - SZ0, REC: { b } });
  assert.deepEqual(gis.staticEmitters.filter((e) => e.type === 'market').map((e) => e.name), ['Pasar Mayestik']);
  for (const bld of b) {
    const s = gis.sampleAt(...bld._c, null, 0, 0, 0.15, true);
    assert.equal(s.dominantCategory === 'traditional_market', bld.n === 'Pasar Mayestik', bld.n);
  }
  assert.equal(isMarketBuilding('apartments', 'Apartemen Pasar Baru Mansion'), false);
  assert.equal(isMarketBuilding('', 'ITC Roxy Mas'), true);
});

test('a source outside the picture is still heard, by distance; the picture only adds emphasis', () => {
  const street = listenerAt(18);
  const centre = { ...street.frustum.projectEntity(0, 1.2, 0, street.frame, 6, 0.95, {}) };
  const offScreen = { ...street.frustum.projectEntity(65, 1.2, 0, street.frame, 6, 0.95, {}) };
  assert.equal(offScreen.frustumVis, 0);
  assert.equal(centre.hear, 1);
  assert.equal(offScreen.hear, OFFSCREEN_HEAR);
  // Loudness across the screen edge follows distance without a step.
  let prev = Infinity;
  for (let x = 0; x <= 250; x += 5) {
    const pr = street.frustum.projectEntity(x, 1.2, 0, street.frame, 6, 0.95, {});
    const level = pr.hear * computeAttenuation(pr.dist3D, 'point_spherical', 46, 260);
    if (x > 0) assert.ok(level <= prev + 1e-9 && prev - level < 0.2, `step at ${x} m: ${prev} -> ${level}`);
    prev = level;
  }

  // A train consist 250 m to the side of a 267 m wide view keeps a level; it used to be 0.
  const corridor = listenerAt(6);
  const tr = corridor.frustum.projectEntity(250, 1.8, 0, corridor.frame, 20, 1.15, {});
  assert.ok(tr.hear * computeAttenuation(tr.dist3D, 'line_corridor', 142, 680) > 0.25);
});

test('thunder arrives at the speed of sound across the whole hearing range and rolls longer when far', () => {
  assert.ok(Math.abs(planThunder(3000).delay - 3000 / 343) < 1e-9);
  assert.ok(Math.abs(planThunder(3800).delay - 3800 / 343) < 1e-9);
  const near = planThunder(300), far = planThunder(3000), sheet = planThunder(3000, true);
  assert.ok(far.rollGain > near.rollGain && far.rollCount > near.rollCount && far.rollRate < near.rollRate);
  assert.ok(far.shelfDb > near.shelfDb && far.rollCutHz >= 240);
  assert.ok(sheet.rollCount === 1 && sheet.rollGain < far.rollGain);
});

test('a vehicle keeps its own engine and horn; classes differ; a coach is a heavy diesel', () => {
  assert.equal(VEH_TYPE_CODE.coach, 3);
  assert.ok(isHeavyVehicle('coach') && isHeavyVehicle('container') && !isHeavyVehicle('mikro'));
  assert.equal(vehicleTone('moto', 4711), vehicleTone('moto', 4711));
  assert.deepEqual(hornIdentity('car', 4711), hornIdentity('car', 4711));
  const tones = new Set(), horns = new Set();
  let mikro = 0, taxi = 0;
  for (let id = 1; id <= 400; id++) {
    const t = vehicleTone('moto', id);
    assert.ok(t >= -1 && t <= 1);
    tones.add(t.toFixed(2));
    const h = hornIdentity('moto', id);
    assert.ok(h.pitchMul > 0.91 && h.pitchMul < 1.09);
    horns.add(h.style + h.pitchMul.toFixed(2));
    mikro += vehicleTone('mikro', id); taxi += vehicleTone('taxi', id);
  }
  assert.ok(tones.size > 60 && horns.size > 30);
  assert.ok(taxi / 400 - mikro / 400 > 0.3);
  assert.equal(hornIdentity('coach', 9).family, 'heavy');
});

test('a city-wide CFD or Friday schedule is silent where none of its people are', () => {
  assert.equal(localEventK(1, 0), 0);
  assert.equal(localEventK(1, 0.5), 0.5);
  assert.equal(localEventK(0, 1), 0);
  const mixer = src('../src/audio/ambience-layers.js');
  const mkt = mixer.slice(mixer.indexOf('const mktK ='), mixer.indexOf('const mktTod ='));
  assert.ok(!mkt.includes('crowdInView'), 'passers-by must not raise the market recording');
});

test('the audio reads the traffic signal phases the simulation actually emits', () => {
  const sig = src('../src/sim/traffic.js');
  const body = sig.slice(sig.indexOf('const sigState = '), sig.indexOf('/* EXACT BUMPER GEOMETRY'));
  assert.ok(body.includes("'g'") && body.includes("'r'"));
  assert.ok(src('../src/audio/audio-engine.js').includes("prevSt === 'r' && stNow === 'g'"));
});

test('station speech starts at a sentence and stays inside the recording', () => {
  let end = 0;
  for (const [start, len] of STATION_PA_PHRASES) {
    assert.ok(start >= end && len > 2 && start + len <= 16.04);
    end = start + len;
  }
});

// Drive an 8-car train past a listener standing at track position 500 m and collect the hit times.
function passBy(speed, tick, dir = 1) {
  const offsets = axleOffsets(8, 20.5, 6.8), barLen = 12.5, listenerS = 500, out = [], hits = [];
  let h = dir > 0 ? 400 : 600;
  for (let t = tick; t < 60; t += tick) {
    const prev = h; h += dir * speed * tick;
    const tail = h - dir * (offsets[offsets.length - 1] + 1);
    const nearS = Math.min(Math.max(listenerS, Math.min(h, tail)), Math.max(h, tail));
    const n = axleJointCrossings(prev, h, dir, offsets, barLen, nearS, barLen, out);
    for (let k = 0; k < n; k++) if (out[k * 3 + 1] * barLen === listenerS) hits.push({ t: t - out[k * 3 + 2] / speed, axle: out[k * 3] });
  }
  return hits.sort((a, b) => a.t - b.t);
}

test('wheel-on-joint rhythm comes from the axles: two close hits per bogie, and it follows speed, not the tick', () => {
  const fast = passBy(16, 1 / 28);
  assert.deepEqual(fast.map((h) => h.axle), Array.from({ length: 32 }, (_, i) => i), 'each of the 32 axles strikes the joint once, front to back');
  const gaps = fast.slice(1).map((h, i) => (h.t - fast[i].t) * 16);
  const near = (a, b) => Math.abs(a - b) < 1e-6;
  for (let i = 0; i < gaps.length; i++) {
    const want = i % 4 === 0 || i % 4 === 2 ? 2.1 : i % 4 === 1 ? 11.5 : 4.8; // wheelbase, bogie to bogie, car to car
    assert.ok(near(gaps[i], want), `gap ${i}: ${gaps[i]} m, want ${want} m`);
  }
  // Same strikes at a 10 Hz control tick, and half the speed doubles every interval.
  const coarse = passBy(16, 0.1), slow = passBy(8, 1 / 28);
  assert.equal(coarse.length, 32);
  assert.ok(coarse.every((h, i) => Math.abs(h.t - fast[i].t) < 1e-6));
  assert.ok(slow.slice(1).every((h, i) => near((h.t - slow[i].t) * 8, gaps[i])));
  // A train running the other way strikes the same joint with all 32 axles too.
  assert.equal(passBy(16, 1 / 28, -1).length, 32);
  // A jump of the head (respawn, turn-back) produces no burst of hits.
  assert.equal(axleJointCrossings(100, 900, 1, axleOffsets(8, 20.5, 6.8), 12.5, 500, 7.5, []), 0);
});

test('a slow train rolls quietly instead of sounding like a slowed-down fast one', () => {
  assert.ok(rollingLevel(0.2) < rollingLevel(1) * 0.25);
  assert.ok(rollingLevel(0.5) < rollingLevel(1) * 0.5 && rollingLevel(1.25) > rollingLevel(1));
  const voice = src('../src/audio/spatial-entities.js');
  const rate = voice.slice(voice.indexOf('const railRate = moving'), voice.indexOf('v.railDeck.setRate(railRate'));
  assert.ok(rate.includes('0.84, 1.24'), 'the recording must not be pitched far from its recorded speed');
});
